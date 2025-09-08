<?php

namespace App\Services;

use App\Models\FeedSource;
use App\Models\Release;
use App\Models\Series;
use App\Models\Genre;
use App\Models\Tag;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Symfony\Component\DomCrawler\Crawler;

class SourceRunner
{
    /**
     * Import items and persist Releases (then Chapters) OR Series.
     */
    public function run(int $sourceId): int
    {
        $source = FeedSource::findOrFail($sourceId);
        if (!$source->active) return 0;

        $maxItems = (int) data_get($source->rules, 'max_items', 10);

        if (($source->target ?? 'releases') === 'series') {
            return $this->runSeries($source, $maxItems);
        }

        // ---------------- releases path (existing) ----------------
        $items = $source->kind === 'rss'
            ? $this->collectRss($source, $maxItems)
            : $this->collectHtml($source, $maxItems);

        $count = 0;
        foreach ($items as $it) {
            $url   = $it['url'];
            $title = $it['title'] ?: '(untitled)';
            $when  = $it['published_at']; // Carbon|string|null

            $release = Release::updateOrCreate(
                ['feed_source_id' => $source->id, 'url' => $url],
                [
                    'series_id'     => $source->series_id,
                    'group_id'      => $source->group_id,
                    'release_label' => $title,
                    'published_at'  => $when instanceof Carbon ? $when : ($when ?: null),
                    'status'        => $source->auto_approve ? 'approved' : 'pending',
                ]
            );

            try { app(\App\Services\ReleasePublisher::class)->publish($release); } catch (\Throwable $e) {}
            $count++;
        }

        $this->touchLastFetched($source);
        return $count;
    }

    /* =====================================================================
     | SERIES PIPELINE (multi-page list -> many details, batching + resume)
     * ===================================================================== */

    protected function runSeries(FeedSource $source, int $maxItems): int
    {
        $rules   = (array) ($source->rules ?? []);
        $fields  = (array) data_get($rules, 'fields_selectors', []);
        $rpm     = (int) ($source->rpm ?? 0);
        $delayMs = $rpm > 0 ? max(0, (int) ceil(60000 / $rpm)) : 0;

        // Batch per run (defaults to 50 if not set; you can set rules.batch_size in UI)
        $batchSize = (int) data_get($rules, 'batch_size', 50);
        if ($batchSize <= 0) $batchSize = 50;

        // Resume state
        $state  = (array) data_get($rules, 'crawl_state', []);
        $cursor = (int) ($state['cursor'] ?? 0);
        $seen   = (array) ($state['seen'] ?? []); // url-hashes processed

        // 1) collect entries
        $entries = $this->seriesCollectEntriesPaginated($source, $fields, $rules, max($batchSize * 4, $maxItems ?: 200), $delayMs);
        if (empty($entries)) return 0;

        $hash = fn($u) => sha1($u); // identity

        // 2) prioritize new items in the top window
        $topWindow = min($batchSize, count($entries));
        $topNew = [];
        for ($i = 0; $i < $topWindow; $i++) {
            $h = $hash($entries[$i]['url']);
            if (!isset($seen[$h])) $topNew[] = $entries[$i];
        }

        // 3) fill from cursor if needed
        $toProcess = $topNew;
        $processedFromCursor = 0;
        if (count($toProcess) < $batchSize) {
            $i = max(0, $cursor);
            while ($i < count($entries) && count($toProcess) < $batchSize) {
                $e = $entries[$i];
                $h = $hash($e['url']);
                if (!isset($seen[$h])) {
                    $dup = false;
                    foreach ($toProcess as $tp) { if ($tp['url'] === $e['url']) { $dup = true; break; } }
                    if (!$dup) {
                        $toProcess[] = $e;
                        $processedFromCursor++;
                    }
                }
                $i++;
            }
        }

        if (empty($toProcess)) {
            $this->touchLastFetched($source);
            return 0;
        }

        // 4) visit details & persist
        $createdOrUpdated = 0;
        foreach ($toProcess as $e) {
            try {
                $data = $this->seriesScrapeDetail($e['url'], $fields, $rules, $e['title']);
            } catch (\Throwable $ex) {
                continue; // skip on fetch error
            }

            if ($this->persistSeries($data, $source)) $createdOrUpdated++;

            $seen[$hash($e['url'])] = 1;
            if ($delayMs) usleep($delayMs * 1000);
        }

        // 5) update resume state
        if (empty($topNew) && $processedFromCursor > 0) {
            $cursor = min($cursor + $processedFromCursor, max(0, count($entries) - 1));
        }
        if (count($seen) > 10000) $seen = array_slice($seen, -8000, null, true);

        $rules['crawl_state'] = [
            'cursor'     => $cursor,
            'seen'       => $seen,
            'updated_at' => now()->toIso8601String(),
        ];
        $source->forceFill(['rules' => $rules])->saveQuietly();

        $this->touchLastFetched($source);
        return $createdOrUpdated;
    }

    /**
     * Crawl listing pages and collect entries (url + title) in encounter order.
     */
    protected function seriesCollectEntriesPaginated(
        FeedSource $source,
        array $fields,
        array $rules,
        int $maxEntries,
        int $delayMs
    ): array {
        $startUrl = $source->url;
        $paging   = (string) ($source->paging_mode ?? '');
        $nextSel  = (string) ($source->next_link_selector ?? '');
        $pageTpl  = (string) ($source->page_url_template ?? '');
        $maxPages = (int) ($source->backfill_max_pages ?? 1);

        $collected = [];
        $seenPages = [];
        $queue     = [$startUrl];
        $page      = 0;

        while (!empty($queue) && $page < max(1, $maxPages) && count($collected) < $maxEntries) {
            $url = array_shift($queue);
            if (!$url || isset($seenPages[$url])) { $page++; continue; }
            $seenPages[$url] = true;

            $crawler = $this->fetchCrawler($url, $rules);

            $found = $this->extractListEntries($crawler, $url, $fields, $rules, $maxEntries - count($collected));
            // Guard with include/exclude rules
            $found = array_values(array_filter($found, fn($e) => $this->urlPassesRules($e['url'] ?? '', $rules)));

            foreach ($found as $e) {
                $u = $e['url'];
                $already = false;
                foreach ($collected as $c) { if ($c['url'] === $u) { $already = true; break; } }
                if (!$already) $collected[] = $e;
                if (count($collected) >= $maxEntries) break;
            }

            // Next page
            if (count($collected) < $maxEntries) {
                if ($paging === 'selector' && $nextSel) {
                    try {
                        $n = $crawler->filter($nextSel)->first();
                        if ($n->count()) {
                            $href = $n->attr('href') ?: $n->attr('data-href');
                            if ($href) $queue[] = $this->absolutize($url, $href);
                        }
                    } catch (\Throwable $e) {}
                } elseif ($paging === 'template' && $pageTpl) {
                    $queue[] = $this->absolutize($url, str_replace(['{page}','{i}'], (string)($page + 2), $pageTpl));
                }
            }

            $page++;
            if ($delayMs) usleep($delayMs * 1000);
        }

        return $collected;
    }

    /**
     * From a listing page, extract entries: ['url' => abs, 'title' => listing text].
     * Title is ALWAYS taken from the listing node/anchor to preserve exact text.
     */
    protected function extractListEntries(
        Crawler $crawler,
        string $pageUrl,
        array $fields,
        array $rules,
        int $room
    ): array {
        $out = [];
        $mode     = (string) data_get($rules, 'builder_mode', 'auto');
        $cont     = trim((string)($fields['container'] ?? ''));
        $link     = trim((string)($fields['link'] ?? ''));
        $titleSel = trim((string)($fields['title'] ?? ''));

        if ($mode === 'manual' && $cont !== '') {
            try {
                $crawler->filter($cont)->each(function (Crawler $card) use (&$out, $pageUrl, $link, $titleSel, $room, $rules) {
                    if (count($out) >= $room) return;

                    $a = null;
                    if ($link !== '') { try { $a = $card->filter($link)->first(); } catch (\Throwable $e) {} }
                    if (!$a || !$a->count()) { try { $a = $card->filter('a')->first(); } catch (\Throwable $e) {} }
                    if (!$a || !$a->count()) return;

                    $href = trim($a->attr('href') ?? '');
                    if ($href === '') return;
                    $abs  = $this->absolutize($pageUrl, $href);
                    if (!$this->urlPassesRules($abs, $rules)) return;

                    $title = '';
                    if ($titleSel !== '') {
                        try {
                            $t = $card->filter($titleSel)->first();
                            if ($t->count()) $title = trim($t->text(''));
                        } catch (\Throwable $e) {}
                    }
                    if ($title === '') {
                        try { $title = trim($a->text('')); } catch (\Throwable $e) {}
                    }
                    if ($title === '') return;

                    $out[] = ['url' => $abs, 'title' => $title];
                });
            } catch (\Throwable $e) {}
        } elseif ($titleSel !== '') {
            try {
                $crawler->filter($titleSel)->each(function (Crawler $el) use (&$out, $pageUrl, $room, $rules) {
                    if (count($out) >= $room) return;

                    $a = $el->matches('a') ? $el : (function(Crawler $el){
                        try { return $el->filter('a')->first(); } catch (\Throwable $e) { return null; }
                    })($el);
                    if (!$a || !$a->count()) return;

                    $href  = trim($a->attr('href') ?? '');
                    if ($href === '') return;
                    $abs   = $this->absolutize($pageUrl, $href);
                    if (!$this->urlPassesRules($abs, $rules)) return;

                    $title = trim($el->text('') ?: $a->text(''));
                    if ($title === '') return;

                    $out[] = ['url' => $abs, 'title' => $title];
                });
            } catch (\Throwable $e) {}
        }

        if (empty($out)) $out[] = ['url' => $pageUrl, 'title' => ''];
        return array_slice($out, 0, $room);
    }

    /**
     * Scrape details from the detail page, but KEEP the listing title.
     */
    protected function seriesScrapeDetail(string $detailUrl, array $fields, array $rules = [], ?string $seedTitle = null): array
    {
        $c = $this->fetchCrawler($detailUrl, $rules);

        $txt = function (?string $sel) use ($c) {
            $sel = trim((string)$sel);
            if ($sel === '') return null;
            try { $n = $c->filter($sel)->first(); return $n->count() ? trim($n->text('')) : null; }
            catch (\Throwable $e) { return null; }
        };
        $all = function (?string $sel) use ($c) {
            $sel = trim((string)$sel);
            if ($sel === '') return [];
            try { return array_values(array_filter($c->filter($sel)->each(fn($n)=>trim($n->text(''))))); }
            catch (\Throwable $e) { return []; }
        };
        $asBool = function (?string $v) {
            if ($v === null) return null;
            $t = Str::lower(trim($v));
            if ($t === '') return null;
            if (in_array($t, ['yes','true','y','1','licensed','complete','completed','finished'])) return 1;
            if (in_array($t, ['no','false','n','0','unlicensed','incomplete','ongoing'])) return 0;
            return null;
        };

        $title = $seedTitle ?: '(untitled)';

        // image: selector or "selector@attr"
        $img = null;
        $imgSel = trim((string)($fields['image'] ?? ''));
        if ($imgSel !== '') {
            $attr = null; $sel = $imgSel;
            if (str_contains($imgSel, '@')) { [$sel,$attr] = array_map('trim', explode('@',$imgSel,2)); }
            try {
                $node = $c->filter($sel)->first();
                if ($node->count()) {
                    $src = $attr ? ($node->attr($attr) ?: null)
                                 : ($node->attr('src') ?: ($node->attr('data-src') ?: $node->attr('data-original')));
                    if ($src) $img = $this->absolutize($detailUrl, $src);
                }
            } catch (\Throwable $e) {}
        }

        // YEAR
        $year = (int) preg_replace('/\D+/', '', (string)$txt($fields['year'] ?? ''));

        // robust lists
        $authors = $this->explodeAndNormalize($all($fields['authors'] ?? ''));
        if (empty($authors)) $authors = $this->splitTextList($txt($fields['authors'] ?? ''));

        $artists = $this->explodeAndNormalize($all($fields['artists'] ?? ''));
        if (empty($artists)) $artists = $this->splitTextList($txt($fields['artists'] ?? ''));

        $genres = $this->explodeAndNormalize($all($fields['genres'] ?? ''));
        if (empty($genres)) $genres = $this->splitTextList($txt($fields['genres'] ?? ''));

        $tags = $this->explodeAndNormalize($all($fields['tags'] ?? ''));
        if (empty($tags)) $tags = $this->splitTextList($txt($fields['tags'] ?? ''));

        return [
            'title'                 => $title,
            'source_url'            => $detailUrl,
            'description'           => $txt($fields['description'] ?? '') ?: null,
            'associated_names'      => $txt($fields['associated_names'] ?? '') ?: null,
            'image'                 => $img,
            'type'                  => $txt($fields['type'] ?? '') ?: null,
            'language'              => $txt($fields['language'] ?? '') ?: null,
            'authors'               => $authors ?: null,
            'artists'               => $artists ?: null,
            'year'                  => $year ?: null,
            'status_in_coo'         => $txt($fields['status_in_coo'] ?? '') ?: null,
            'licensed'              => $asBool($txt($fields['licensed'] ?? '')),
            'completely_translated' => $asBool($txt($fields['completely_translated'] ?? '')),
            'original_publisher'    => $txt($fields['original_publisher'] ?? '') ?: null,
            'english_publisher'     => $txt($fields['english_publisher'] ?? '') ?: null,
            'original_producer'     => $txt($fields['original_producer'] ?? '') ?: null,
            'english_producer'      => $txt($fields['english_producer'] ?? '') ?: null,
            'genres'                => $genres,
            'tags'                  => $tags,
        ];
    }

    protected function persistSeries(array $data, FeedSource $source): bool
    {
        $normalizedType = $this->normaliseType($data['type'] ?? null, $source->content_type ?? null);

        // arrays coming from scraping:
        $genreNames = (array) ($data['genres'] ?? []);
        $tagNames   = (array) ($data['tags']   ?? []);

        $hash = !empty($data['source_url']) ? sha1($data['source_url']) : null;

        // --- FIX: hard-default booleans to 0/1 (never null) ---
        $licensed = (int) ((bool) ($data['licensed'] ?? false));                 // 0 if missing
        $completely_translated = (int) ((bool) ($data['completely_translated'] ?? false));

        // Normalize strings (ensure no arrays leak through)
        $title = $this->toStr($data['title'] ?? '(untitled)');

        $payload = [
            'title'                 => $title,
            'slug'                  => $this->makeSlug($title ?? 'untitled'),
            'description'           => $this->toStr($data['description'] ?? null),
            'associated_names'      => $this->csv($data['associated_names'] ?? null),
            'type'                  => $this->toStr($normalizedType),
            'language'              => $this->toStr($data['language'] ?? null),
            'authors'               => $this->csv($data['authors'] ?? null),
            'artists'               => $this->csv($data['artists'] ?? null),
            'year'                  => $this->sanitizeYear($data['year'] ?? null),
            'status_in_coo'         => $this->toStr($data['status_in_coo'] ?? null),

            // --- FIXED: never null ---
            'licensed'              => $licensed,
            'completely_translated' => $completely_translated,

            'original_publisher'    => $this->toStr($data['original_publisher'] ?? null),
            'english_publisher'     => $this->toStr($data['english_publisher'] ?? null),
            'original_producer'     => $this->toStr($data['original_producer'] ?? null),
            'english_producer'      => $this->toStr($data['english_producer'] ?? null),
            'image'                 => $this->toStr($data['image'] ?? null),
            'source_url'            => $this->toStr($data['source_url'] ?? null),
            'source_url_hash'       => $hash,
        ];

        // Keep the scalar guard; booleans are already 0/1
        $payload = $this->sanitizePayload($payload);

        return DB::transaction(function () use ($payload, $hash, $genreNames, $tagNames) {
            $series = Series::updateOrCreate(
                $hash ? ['source_url_hash' => $hash] : ['title' => $payload['title']],
                $payload
            );

            if (!empty($genreNames)) {
                $genreIds = $this->syncByName(Genre::class, $genreNames);
                $series->genres()->syncWithoutDetaching($genreIds);
            }
            if (!empty($tagNames)) {
                $tagIds = $this->syncByName(Tag::class, $tagNames);
                $series->tags()->syncWithoutDetaching($tagIds);
            }

            return true;
        });
    }

    /* -------------------- Scalars & normalizers -------------------- */

    /** Convert anything to a clean display string (joins arrays, drops noise). */
    protected function toStr($val): ?string
    {
        // Flatten recursively
        if (is_array($val)) {
            $flat = [];
            $it = new \RecursiveIteratorIterator(new \RecursiveArrayIterator($val));
            foreach ($it as $v) {
                $v = $this->cleanScalarString($v);
                if ($v !== null) $flat[] = $v;
            }
            $flat = array_values(array_filter($flat, fn($s) => $s !== ''));
            if (!$flat) return null;
            $s = implode(', ', $flat);
            return $s !== '' ? $s : null;
        }

        if (is_object($val)) $val = (string)$val;
        return $this->cleanScalarString($val);
    }

    /** Accept array OR delimited string; normalize to "a, b, c". */
    protected function csv($val): ?string
    {
        if (is_array($val)) return $this->toStr($val);

        $s = $this->cleanScalarString($val);
        if ($s === null) return null;

        $parts = preg_split('/[;,|\/·•]\s*|\R/u', $s) ?: [];
        $parts = array_map(fn($x) => $this->cleanScalarString($x), $parts);
        $parts = array_values(array_filter($parts, fn($x) => $x !== null && $x !== '' && !$this->isNoiseToken($x)));

        return $parts ? implode(', ', $parts) : null;
    }

    /** Ensure payload contains only scalars acceptable by PDO (string|int|null). */
    protected function sanitizePayload(array $payload): array
    {
        foreach ($payload as $k => $v) {
            if ($k === 'year') {
                $payload[$k] = $this->sanitizeYear($v);
                continue;
            }
            if (in_array($k, ['licensed','completely_translated'], true)) {
                $payload[$k] = ($v === null) ? null : (int)((bool)$v);
                continue;
            }

            // Force everything else to clean string or null
            $payload[$k] = $this->toStr($v);
        }

        return $payload;
    }

    protected function sanitizeYear($v): ?int
    {
        if (is_array($v)) {
            $it = new \RecursiveIteratorIterator(new \RecursiveArrayIterator($v));
            foreach ($it as $x) {
                $n = (int) preg_replace('/\D+/', '', (string)$x);
                if ($n > 0) return $n;
            }
            return null;
        }
        $n = (int) preg_replace('/\D+/', '', (string)$v);
        return $n > 0 ? $n : null;
    }

    /**
     * Safer name sync: trims, normalizes whitespace, skips absurd/boilerplate tokens.
     */
    protected function syncByName(string $modelClass, array $names): array
    {
        $ids = [];
        foreach ($names as $name) {
            $name = trim((string)$name);
            if ($name === '' || $this->isNoiseToken($name)) continue;
            if (mb_strlen($name) > 80) continue;

            $name = preg_replace('/\s+/u', ' ', $name);

            $rec = $modelClass::firstOrCreate(['name' => $name]);
            $ids[] = $rec->getKey();
        }
        return array_values(array_unique($ids));
    }

    /** Reject obvious boilerplate/placeholder tokens and normalize trivial placeholders. */
    protected function isNoiseToken(string $x): bool
    {
        $t = mb_strtolower(trim($x));
        if ($t === '') return true;
        if (in_array($t, ['n', 'a', 'n/a', '?', '—', '-', 'na'], true)) return true;
        if (mb_strlen($t) < 2) return true;
        if (preg_match('/\b(advertisements?|latest release|tags? list|more lists|request tag|loading\.*|read more|show more|[[]tags hidden[]])\b/i', $t)) {
            return true;
        }
        return false;
    }

    /** Normalize a single scalar-ish value to a string or null and drop placeholders. */
    protected function cleanScalarString($val): ?string
    {
        if ($val === null) return null;
        if (is_array($val) || is_object($val)) return $this->toStr($val);

        $s = trim((string)$val);

        // Treat common placeholders as null
        $lower = mb_strtolower($s);
        if ($s === '' || in_array($lower, ['n/a', '?', '—', '-', 'na'], true)) return null;

        // Collapse internal whitespace
        $s = preg_replace('/\s+/u', ' ', $s);

        return $this->isNoiseToken($s) ? null : $s;
    }

    /* ---------------------------------------------------------------------
     | RSS & HTML (releases)
     * --------------------------------------------------------------------- */

    protected function collectRss(FeedSource $source, int $maxItems): array
    {
        $res = Http::withHeaders(['User-Agent' => 'Mozilla/5.0'])->timeout(25)->get($source->url);
        if (!$res->successful()) throw new \RuntimeException("RSS fetch failed: HTTP {$res->status()}");

        $xml = @simplexml_load_string($res->body());
        if (!$xml) throw new \RuntimeException('Invalid RSS/Atom XML.');

        $items = [];
        if (isset($xml->channel->item)) foreach ($xml->channel->item as $it) $items[] = $it;
        elseif (isset($xml->entry))   foreach ($xml->entry as $it)         $items[] = $it;

        $out = [];
        foreach ($items as $it) {
            if (count($out) >= $maxItems) break;

            $title = trim((string)($it->title ?? ''));
            $link  = trim((string)($it->link ?? ($it->guid ?? '')));
            if ($link === '' && isset($it->link['href'])) $link = trim((string)$it->link['href']);
            if ($link === '' || $title === '') continue;

            $dateRaw = (string)($it->pubDate ?? ($it->updated ?? ($it->published ?? '')));
            $when    = $this->parseDate($dateRaw);

            $out[] = ['title'=>$title,'url'=>$link,'published_at'=>$when,'raw_date'=>$dateRaw ?: null];
        }

        return $out;
    }

    protected function collectHtml(FeedSource $source, int $maxItems): array
    {
        $rules  = (array) ($source->rules ?? []);
        $fields = (array) ($rules['fields_selectors'] ?? []);

        $collected = [];
        $visited   = [];
        $toFetch   = [$source->url];
        $maxPages  = (int) ($source->backfill_max_pages ?? 1);
        $paging    = (string) ($source->paging_mode ?? '');
        $nextSel   = (string) ($source->next_link_selector ?? '');
        $pageTpl   = (string) ($source->page_url_template ?? '');

        for ($page = 0; $page < $maxPages && !empty($toFetch) && count($collected) < $maxItems; $page++) {
            $url = array_shift($toFetch);
            if (!$url || isset($visited[$url])) continue;
            $visited[$url] = true;

            $crawler = $this->fetchCrawler($url, $rules);

            $found = $this->extractItemsFromCrawler($crawler, $url, $fields, $rules, $maxItems - count($collected));
            $collected = array_merge($collected, $found);

            if (count($collected) >= $maxItems) break;

            if ($paging === 'selector' && $nextSel) {
                try {
                    $node = $crawler->filter($nextSel)->first();
                    if ($node->count()) {
                        $href = $node->attr('href') ?: $node->attr('data-href');
                        if ($href) $toFetch[] = $this->absolutize($url, $href);
                    }
                } catch (\Throwable $e) {}
            } elseif ($paging === 'template' && $pageTpl) {
                $next = str_replace(['{page}', '{i}'], (string)($page + 2), $pageTpl);
                $toFetch[] = $this->absolutize($url, $next);
            }
        }

        return array_slice($collected, 0, $maxItems);
    }

    protected function fetchCrawler(string $url, array $rules = []): Crawler
    {
        $renderJs = (bool) data_get($rules, 'render_js', false);

        $fetch = app(\App\Services\HtmlFetcher::class)->fetch($url, [
            'render_js' => $renderJs,
            'timeout'   => 25,
        ]);

        if (!($fetch['ok'] ?? false) || !($fetch['html'] ?? null)) {
            $status = $fetch['status'] ?? 0;
            $err    = $fetch['error'] ?? 'Unknown error';
            throw new \RuntimeException("HTML fetch failed ($status): $err for $url");
        }

        return new Crawler($fetch['html'], $url);
    }

    protected function extractItemsFromCrawler(
        Crawler $crawler,
        string $pageUrl,
        array $fields,
        array $rules,
        int $room
    ): array {
        $out = [];

        if (!empty($fields['container']) && !empty($fields['link'])) {
            $crawler->filter($fields['container'])->each(function (Crawler $c) use (&$out, $pageUrl, $fields, $room) {
                if (count($out) >= $room) return;
                $a = $c->filter($fields['link'])->first();
                if ($a->count() === 0) return;

                $href  = $a->attr('href') ?: '';
                $title = trim($a->text(''));

                if (!empty($fields['title'])) {
                    try { $t = $c->filter($fields['title'])->first(); if ($t->count()) $title = trim($t->text('')) ?: $title; }
                    catch (\Throwable $e) {}
                }

                if ($href === '') return;
                $href = $this->absolutize($pageUrl, $href);

                $when = null;
                if (!empty($fields['date'])) {
                    try {
                        $d = $c->filter($fields['date'])->first();
                        if ($d->count()) {
                            $dateText = trim($d->attr('datetime') ?: $d->text(''));
                            $when = $this->parseDate($dateText);
                        }
                    } catch (\Throwable $e) {}
                }
                if (!$when) {
                    try {
                        $t = $c->filter('time[datetime]')->first();
                        if ($t->count()) $when = $this->parseDate($t->attr('datetime') ?: $t->text(''));
                    } catch (\Throwable $e) {}
                }

                $out[] = ['title'=>$title,'url'=>$href,'published_at'=>$when,'raw_date'=>null];
            });

            return array_slice($out, 0, $room);
        }

        if ((data_get($rules, 'builder_mode') ?? null) === 'auto' && !empty($fields['title'])) {
            $crawler->filter($fields['title'])->each(function (Crawler $el) use (&$out, $pageUrl, $room) {
                if (count($out) >= $room) return;

                $linkNode = $el->matches('a') ? $el : $el->filter('a');
                if ($linkNode->count() === 0) return;

                $href  = $linkNode->first()->attr('href') ?: '';
                $title = trim($el->text('') ?: $linkNode->first()->text(''));

                if ($href === '') return;
                $href = $this->absolutize($pageUrl, $href);

                $out[] = ['title'=>$title,'url'=>$href,'published_at'=>null,'raw_date'=>null];
            });

            return array_slice($out, 0, $room);
        }

        return $out;
    }

    /* --------------------------- helpers --------------------------- */

    protected function parseDate(?string $s): ?Carbon
    {
        if (!$s) return null;
        $s = trim($s);
        if ($s === '') return null;
        try { return Carbon::parse($s); } catch (\Throwable $e) { return null; }
    }

    protected function absolutize(string $base, string $val): string
    {
        $val = trim($val);
        if ($val === '' || Str::startsWith($val, ['http://','https://','data:','javascript:'])) return $val;
        if (Str::startsWith($val, '//')) {
            $scheme = parse_url($base, PHP_URL_SCHEME) ?: 'https';
            return $scheme.':'.$val;
        }
        $p = parse_url($base);
        $host = ($p['scheme'] ?? 'https').'://'.($p['host'] ?? '');
        if (Str::startsWith($val, '/')) return $host.$val;
        $path = rtrim(dirname($p['path'] ?? '/'), '/');
        return $host.$path.'/'.$val;
    }

    /** Map anything to one of your allowed series types; never null. */
    protected function normaliseType(?string $scraped, ?string $fallbackContentType): string
    {
        $map = [
            'novel' => 'webnovel', 'webnovel'=>'webnovel',
            'light'=>'lightnovel', 'lightnovel'=>'lightnovel',
            'anime'=>'anime', 'manga'=>'manga',
            'manhua'=>'manhua', 'manhwa'=>'manhwa',
            'drama'=>'cdrama','kdrama'=>'kdrama','jdrama'=>'jdrama','cdrama'=>'cdrama',
        ];

        $cand = preg_replace('/[^a-z]/', '', Str::lower(trim((string)$scraped)));
        if (isset($map[$cand])) return $map[$cand];

        $fb = preg_replace('/[^a-z]/', '', Str::lower(trim((string)$fallbackContentType)));
        if (isset($map[$fb])) return $map[$fb];

        return 'webnovel';
    }

    protected function touchLastFetched(FeedSource $source): void
    {
        try {
            if (\Schema::hasColumn('feed_sources', 'last_fetched_at')) {
                $source->forceFill(['last_fetched_at' => now()])->saveQuietly();
            }
        } catch (\Throwable $e) {}
    }

    /**
     * Split a delimited string into tokens. Handles commas, semicolons, pipes, slashes,
     * bullets and newlines. Trims and drops empties, short/long noise & boilerplate.
     */
    protected function splitTextList(?string $s): array
    {
        if ($s === null) return [];
        $parts = preg_split('/[;,|\/·•]\s*|\R/u', $s) ?: [];
        $parts = array_map(fn($x) => trim($x), $parts);
        $parts = array_filter($parts, fn($x) => $x !== '' && !$this->isNoiseToken($x) && mb_strlen($x) <= 80);
        // De-dup case-insensitively
        $uniq = [];
        foreach ($parts as $p) {
            $k = mb_strtolower(preg_replace('/\s+/u', ' ', $p));
            $uniq[$k] = $p;
        }
        return array_values($uniq);
    }

    /** Split + normalize an array of node texts (each may itself contain delimited lists). */
    protected function explodeAndNormalize(array $nodeTexts): array
    {
        $all = [];
        foreach ($nodeTexts as $t) {
            $t = trim((string)$t);
            if ($t === '' || $this->isNoiseToken($t)) continue;
            foreach ($this->splitTextList($t) as $tok) $all[] = $tok;
        }
        // De-dup again
        $uniq = [];
        foreach ($all as $p) {
            $k = mb_strtolower(preg_replace('/\s+/u', ' ', $p));
            $uniq[$k] = $p;
        }
        return array_values($uniq);
    }

    /** Safe slug generator with conservative length. */
    protected function makeSlug(string $title): string
    {
        $slug = Str::slug(mb_substr($title, 0, 140));
        if ($slug === '') $slug = 'untitled';
        return mb_substr($slug, 0, 180);
    }

    /** Include/exclude regex guard for list URLs. */
    protected function urlPassesRules(string $url, array $rules): bool
    {
        $include = trim((string)($rules['include'] ?? ''));
        $exclude = trim((string)($rules['exclude'] ?? ''));

        if ($include !== '' && !@preg_match('~'.$include.'~i', $url)) return false;
        if ($exclude !== '' &&  @preg_match('~'.$exclude.'~i', $url)) return false;

        return true;
    }

}
