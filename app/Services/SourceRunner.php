<?php

namespace App\Services;

use App\Models\FeedSource;
use App\Models\Release;
use App\Models\Series;
use App\Models\Genre;
use App\Models\Tag;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Symfony\Component\DomCrawler\Crawler;

class SourceRunner
{
    public function run(int $sourceId): int
    {
        $source = FeedSource::findOrFail($sourceId);
        if (!$source->active) {
            Log::info('SourceRunner: source inactive, skipping', ['source_id' => $source->id]);
            return 0;
        }

        $rules    = (array) ($source->rules ?? []);
        $maxItems = (int) ($rules['max_items'] ?? 20);
        if ($maxItems <= 0) $maxItems = 20;

        Log::info('SourceRunner: start', [
            'source_id' => $source->id,
            'target'    => $source->target ?? 'releases',
            'max_items' => $maxItems,
            'kind'      => $source->kind,
            'url'       => $source->url,
        ]);

        if (($source->target ?? 'releases') === 'series') {
            $state        = (array) ($rules['crawl_state'] ?? []);
            $importedSoFar= (int) ($state['imported_total'] ?? 0);
            $desiredTotal = (int) ($rules['desired_total'] ?? 0);

            if ($desiredTotal > 0 && $importedSoFar >= $desiredTotal) {
                Log::info('SourceRunner: desired_total already reached', [
                    'source_id' => $source->id, 'imported_total' => $importedSoFar, 'desired_total' => $desiredTotal
                ]);
                if (!empty($rules['auto_pause_when_done'])) {
                    $source->forceFill(['active' => false])->saveQuietly();
                    Log::info('SourceRunner: auto-paused source after desired_total', ['source_id' => $source->id]);
                }
                $this->touchLastFetched($source);
                return 0;
            }

            try {
                $result = $this->runSeries($source, $maxItems);
                Log::info('SourceRunner: series run finished', ['source_id' => $source->id, 'imported_now' => $result]);
                return $result;
            } catch (\Throwable $e) {
                Log::error('SourceRunner: series run crashed', ['source_id' => $source->id, 'error' => $e->getMessage()]);
                return 0;
            }
        }

        try {
            $items = $source->kind === 'rss'
                ? $this->collectRss($source, $maxItems)
                : $this->collectHtml($source, $maxItems);

            Log::info('Releases: collected items', ['source_id' => $source->id, 'count' => count($items)]);

            $count = 0;
            foreach ($items as $it) {
                $url   = $it['url'];
                $title = $it['title'] ?: '(untitled)';
                $when  = $it['published_at'];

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

                try {
                    app(\App\Services\ReleasePublisher::class)->publish($release);
                } catch (\Throwable $e) {
                    Log::warning('Releases: publish failed', [
                        'source_id' => $source->id, 'url' => $url, 'error' => $e->getMessage()
                    ]);
                }

                $count++;
                if ($count >= $maxItems) break;
            }

            $this->touchLastFetched($source);
            Log::info('Releases: run summary', ['source_id' => $source->id, 'saved' => $count]);
            return $count;
        } catch (\Throwable $e) {
            Log::error('Releases: collection crashed', ['source_id' => $source->id, 'error' => $e->getMessage()]);
            $this->touchLastFetched($source);
            return 0;
        }
    }

    /* ===================================================================== */

    protected function runSeries(FeedSource $source, int $maxItems): int
    {
        $rules   = (array) ($source->rules ?? []);
        $fields  = (array) data_get($rules, 'fields_selectors', []);

        $rpm     = (int) ($source->rpm ?? 0);
        $delayMs = $rpm > 0 ? (int) ceil(60000 / $rpm) : 0;

        $batchSize = (int) data_get($rules, 'batch_size', 50);
        if ($batchSize <= 0) $batchSize = 50;
        $perRun = (int) min($batchSize, max(1, $maxItems));

        // ---- new paging batch controls
        $pagesPerBatch   = max(1, (int) data_get($rules, 'pages_per_batch', 50));
        $rescanFirst     = (bool) data_get($rules, 'rescan_first_window', true);
        $estPerPage      = max(1, (int) data_get($rules, 'estimate_per_page', 25)); // NU ≈25
        $maxTotalPages   = max(1, (int) ($source->backfill_max_pages ?? 1)); // set this high for large sites

        $state           = (array) data_get($rules, 'crawl_state', []);
        $cursor          = (int) ($state['cursor'] ?? 0);
        $seen            = (array) ($state['seen'] ?? []);
        $importedSoFar   = (int) ($state['imported_total'] ?? 0);
        $batchStart      = (int) max(1, (int) ($state['batch_start'] ?? 1)); // 1-based start page for the moving window

        $desiredTotal    = (int) ($rules['desired_total'] ?? 0);
        if ($desiredTotal > 0) {
            $remaining = max(0, $desiredTotal - $importedSoFar);
            $perRun = (int) min($perRun, $remaining);
            if ($perRun <= 0) { $this->touchLastFetched($source); return 0; }
        }

        Log::info('Series: run params', [
            'source_id' => $source->id,
            'per_run'   => $perRun,
            'rpm'       => $rpm,
            'pages_per_batch' => $pagesPerBatch,
            'batch_start'     => $batchStart,
            'rescan_first'    => $rescanFirst,
            'max_total_pages' => $maxTotalPages,
        ]);

        // compute how many entries to collect for a page batch (don’t rely on max_items)
        $entriesCapPerBatch = min(100000, $pagesPerBatch * $estPerPage);

        $hash = fn ($url) => sha1($url);
        $succeeded = 0;

        // Step A: always re-scan 1..pagesPerBatch for newly appeared items (fast delta on the hottest pages)
        if ($rescanFirst) {
            $entries = $this->seriesCollectEntriesPaginated(
                $source, $fields, $rules, $entriesCapPerBatch, $delayMs,
                /*startPage*/ 1,
                /*limitPages*/ $pagesPerBatch
            );

            $succeeded += $this->processEntriesList($entries, $perRun, $seen, $hash, $fields, $rules, $source, $delayMs);
            if ($succeeded > 0) {
                // Found new stuff in the hot window; keep batch_start at 1 so next run re-checks early pages again
                $rules['crawl_state'] = [
                    'cursor'         => 0,
                    'seen'           => $seen,
                    'updated_at'     => now()->toIso8601String(),
                    'imported_total' => (int) ($importedSoFar + $succeeded),
                    'batch_start'    => 1,
                ];
                $source->forceFill(['rules' => $rules])->saveQuietly();
                $this->touchLastFetched($source);
                Log::info('Series: run summary', [
                    'source_id' => $source->id,
                    'attempted' => min(count($entries), $perRun),
                    'succeeded' => $succeeded,
                    'batch_start' => 1,
                    'imported_total' => $rules['crawl_state']['imported_total'],
                ]);
                return $succeeded;
            }
        }

        // Step B: nothing new on the first window; walk the next batch window
        $entries = $this->seriesCollectEntriesPaginated(
            $source, $fields, $rules, $entriesCapPerBatch, $delayMs,
            /*startPage*/ $batchStart,
            /*limitPages*/ $pagesPerBatch
        );

        $newHere = $this->processEntriesList($entries, $perRun, $seen, $hash, $fields, $rules, $source, $delayMs);
        $succeeded += $newHere;

        // advance window only if we didn't find new in this batch (so we keep sweeping until we find something)
        if ($newHere === 0) {
            $batchStart += $pagesPerBatch;
            if ($batchStart > $maxTotalPages) $batchStart = 1; // wrap
        }

        // Persist crawl_state
        $rules['crawl_state'] = [
            'cursor'         => 0,
            'seen'           => (count($seen) > 10000) ? array_slice($seen, -8000, null, true) : $seen,
            'updated_at'     => now()->toIso8601String(),
            'imported_total' => (int) ($importedSoFar + $succeeded),
            'batch_start'    => $batchStart,
        ];
        $source->forceFill(['rules' => $rules])->saveQuietly();
        $this->touchLastFetched($source);

        // auto-pause on desired_total
        $desiredTotal = (int) ($rules['desired_total'] ?? 0);
        if ($desiredTotal > 0 && $rules['crawl_state']['imported_total'] >= $desiredTotal) {
            if (!empty($rules['auto_pause_when_done'])) {
                $source->forceFill(['active' => false])->saveQuietly();
                Log::info('Series: desired_total reached, auto-paused', [
                    'source_id' => $source->id,
                    'imported_total' => $rules['crawl_state']['imported_total'],
                ]);
            }
        }

        Log::info('Series: run summary', [
            'source_id' => $source->id,
            'attempted' => min(count($entries), $perRun),
            'succeeded' => $succeeded,
            'batch_start' => $batchStart,
            'imported_total' => $rules['crawl_state']['imported_total'],
        ]);

        return $succeeded;
    }

    protected function seriesCollectEntriesPaginated(
        FeedSource $source,
        array $fields,
        array $rules,
        int $maxEntries,
        int $delayMs,
        int $startPage = 1,
        ?int $limitPages = null
    ): array {
        $startUrl = $source->url;
        $paging   = (string) ($source->paging_mode ?? '');
        $nextSel  = (string) ($source->next_link_selector ?? '');
        $pageTpl  = (string) ($source->page_url_template ?? '');
        $maxPages = (int) ($source->backfill_max_pages ?? 1);

        $collected = [];
        $seenPages = [];
        $pagesDone = 0;
        $targetPages = $limitPages ? max(1, $limitPages) : $maxPages;

        // Preferred path: template paging lets us jump straight to any page window
        if ($paging === 'template' && $pageTpl) {
            $end = min($startPage + $targetPages - 1, max(1, $maxPages));
            for ($p = $startPage; $p <= $end; $p++) {
                $url = $this->absolutize($startUrl, str_replace(['{page}','{i}'], (string)$p, $pageTpl));
                if (isset($seenPages[$url])) continue;
                $seenPages[$url] = true;

                try {
                    $crawler = $this->fetchCrawler($url, $rules);
                } catch (\Throwable $e) {
                    Log::warning('Series list page fetch failed', ['source_id' => $source->id, 'page' => $p, 'url' => $url, 'error' => $e->getMessage()]);
                    if ($delayMs) usleep($delayMs * 1000);
                    continue;
                }

                $found = $this->extractListEntries($crawler, $url, $fields, $rules, $maxEntries - count($collected));
                $found = array_values(array_filter($found, fn ($e) => $this->urlPassesRules(($e['url'] ?? ''), $rules)));

                foreach ($found as $e) {
                    $u = $e['url'] ?? '';
                    if ($u === '') continue;
                    $dup = false;
                    foreach ($collected as $c) { if ($c['url'] === $u) { $dup = true; break; } }
                    if (!$dup) $collected[] = $e;
                    if (count($collected) >= $maxEntries) break;
                }

                Log::info('Series list page parsed', [
                    'source_id'   => $source->id,
                    'page'        => $p,
                    'url'         => $url,
                    'entries_now' => count($found),
                    'total'       => count($collected),
                    'next'        => ($p < $end) ? str_replace(['{page}','{i}'], (string)($p+1), $pageTpl) : null,
                ]);

                $pagesDone++;
                if (count($collected) >= $maxEntries) break;
                if ($delayMs) usleep($delayMs * 1000);
            }

            return $collected;
        }

        // Fallback (selector/unknown): start from the base and walk "next" links, skipping until we reach startPage
        $url = $startUrl;
        $currentPage = 1;
        while ($currentPage < $startPage && $currentPage < $maxPages) {
            try {
                $crawler = $this->fetchCrawler($url, $rules);
                $n = $crawler->filter($nextSel)->first();
                if (!$n->count()) break;
                $href = $n->attr('href') ?: $n->attr('data-href');
                if (!$href) break;
                $url = $this->absolutize($url, $href);
                $currentPage++;
            } catch (\Throwable $e) { break; }
            if ($delayMs) usleep($delayMs * 1000);
        }

        // Now collect the batch
        while ($pagesDone < $targetPages && $currentPage <= $maxPages && count($collected) < $maxEntries) {
            try {
                $crawler = $this->fetchCrawler($url, $rules);
            } catch (\Throwable $e) {
                Log::warning('Series list page fetch failed', ['source_id' => $source->id, 'page' => $currentPage, 'url' => $url, 'error' => $e->getMessage()]);
                break;
            }

            $found = $this->extractListEntries($crawler, $url, $fields, $rules, $maxEntries - count($collected));
            $found = array_values(array_filter($found, fn ($e) => $this->urlPassesRules(($e['url'] ?? ''), $rules)));
            foreach ($found as $e) {
                $u = $e['url'] ?? '';
                if ($u === '') continue;
                $dup = false;
                foreach ($collected as $c) { if ($c['url'] === $u) { $dup = true; break; } }
                if (!$dup) $collected[] = $e;
                if (count($collected) >= $maxEntries) break;
            }

            Log::info('Series list page parsed', [
                'source_id'   => $source->id,
                'page'        => $currentPage,
                'url'         => $url,
                'entries_now' => count($found),
                'total'       => count($collected),
            ]);

            // move to next
            try {
                $n = $crawler->filter($nextSel)->first();
                if (!$n->count()) break;
                $href = $n->attr('href') ?: $n->attr('data-href');
                if (!$href) break;
                $url = $this->absolutize($url, $href);
            } catch (\Throwable $e) { break; }

            $currentPage++;
            $pagesDone++;
            if ($delayMs) usleep($delayMs * 1000);
        }

        return $collected;
    }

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

                    $a = $el->matches('a') ? $el : (function (Crawler $el) {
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

    protected function seriesScrapeDetail(string $detailUrl, array $fields, array $rules = [], ?string $seedTitle = null): array
    {
        $c = $this->fetchCrawler($detailUrl, $rules);

        $txt = function (?string $sel) use ($c) {
            $sel = trim((string) $sel);
            if ($sel === '') return null;
            try { $n = $c->filter($sel)->first(); return $n->count() ? trim($n->text('')) : null; }
            catch (\Throwable $e) { return null; }
        };
        $all = function (?string $sel) use ($c) {
            $sel = trim((string) $sel);
            if ($sel === '') return [];
            try { $nodes = $c->filter($sel); } catch (\Throwable $e) { return []; }
            if ($nodes->count() === 0) return [];

            if ($nodes->count() > 1) {
                $items = $nodes->each(fn ($n) => trim($n->text('')));
                return array_values(array_filter($items));
            }

            $node = $nodes->first();
            try {
                $childSelector = 'a, li, .tag, .chip, .badge, .label, .genre, .item, span[itemprop="genre"], span[property="genre"]';
                $childs = $node->filter($childSelector);
                if ($childs->count() > 1) {
                    $items = $childs->each(fn ($n) => trim($n->text('')));
                    return array_values(array_filter($items));
                }
            } catch (\Throwable $e) {}

            $raw = trim($node->text(''));
            if ($raw === '') return [];
            $parts = preg_split('/\s*[;,|\/·•]\s*|\R|\s{2,}/u', $raw, -1, PREG_SPLIT_NO_EMPTY);
            $parts = array_map('trim', $parts);
            $parts = array_filter($parts, fn ($v) => $v !== '');

            return array_values(array_unique($parts));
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

        $img = null;
        $imgSel = trim((string) ($fields['image'] ?? ''));
        if ($imgSel !== '') {
            $attr = null; $sel = $imgSel;
            if (str_contains($imgSel, '@')) { [$sel, $attr] = array_map('trim', explode('@', $imgSel, 2)); }
            try {
                $node = $c->filter($sel)->first();
                if ($node->count()) {
                    $src = $attr ? ($node->attr($attr) ?: null)
                                 : ($node->attr('src') ?: ($node->attr('data-src') ?: $node->attr('data-original')));
                    if ($src) $img = $this->absolutize($detailUrl, $src);
                }
            } catch (\Throwable $e) {}
        }

        $year = (int) preg_replace('/\D+/', '', (string) $txt($fields['year'] ?? ''));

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
            // Keep as strings here; we translate them to IDs (or pivots) in persistSeries()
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

        $genreNames = (array) ($data['genres'] ?? []);
        $tagNames   = (array) ($data['tags']   ?? []);

        $hash      = !empty($data['source_url']) ? sha1($data['source_url']) : null;
        $rawTitle  = $this->toStr($data['title'] ?? '(untitled)');
        $title     = $this->clamp($rawTitle ?: '(untitled)', 255);         // clamp to column limit
        $slugInput = $title ?: 'untitled';

        $payload = [
            'title'                 => $title,
            'slug'                  => $this->makeSlug($slugInput, 160),    // predictable, safe slug length
            'description'           => $this->toStr($data['description'] ?? null),
            'associated_names'      => $this->csv($data['associated_names'] ?? null),
            'type'                  => $this->toStr($normalizedType),
            'language'              => $this->toStr($data['language'] ?? null),
            'authors'               => $this->csv($data['authors'] ?? null),
            'artists'               => $this->csv($data['artists'] ?? null),
            'year'                  => $this->sanitizeYearStrict($data['year'] ?? null), // strict 4-digit, range checked
            'status_in_coo'         => $this->toStr($data['status_in_coo'] ?? null),
            'licensed'              => (int) ((bool) ($data['licensed'] ?? false)),
            'completely_translated' => (int) ((bool) ($data['completely_translated'] ?? false)),
            'image'                 => $this->toStr($data['image'] ?? null),
            'source_url'            => $this->toStr($data['source_url'] ?? null),
            'source_url_hash'       => $hash,
        ];

        $seriesTable = (new \App\Models\Series)->getTable();

        // Map publisher names => *_publisher_id FKs (if schema present)
        if (Schema::hasColumn($seriesTable, 'original_publisher_id') && Schema::hasTable('original_publishers')) {
            $name = $this->toStr($data['original_publisher'] ?? null);
            if ($name) {
                $id = $this->upsertByName('original_publishers', $name);
                if ($id) $payload['original_publisher_id'] = $id;
            }
        }
        if (Schema::hasColumn($seriesTable, 'english_publisher_id') && Schema::hasTable('english_publishers')) {
            $name = $this->toStr($data['english_publisher'] ?? null);
            if ($name) {
                $id = $this->upsertByName('english_publishers', $name);
                if ($id) $payload['english_publisher_id'] = $id;
            }
        }

        // Only keep real table columns
        $payload = $this->sanitizePayload($payload);
        $payload = $this->filterByTableColumns($seriesTable, $payload);

        Log::info('Series: payload columns', [
            'source_id' => $source->id,
            'columns'   => array_keys($payload),
        ]);

        // ---- Upsert + relations; return the series id from the transaction
        $seriesId = DB::transaction(function () use (
            $seriesTable, $payload, $hash, $genreNames, $tagNames, $data, $source
        ) {
            $now = now();

            $uniqueCol = Schema::hasColumn($seriesTable, 'source_url_hash') ? 'source_url_hash' : 'slug';
            $uniqueVal = $payload[$uniqueCol] ?? null;
            if (!$uniqueVal) {
                $uniqueCol = 'slug';
                $uniqueVal = $payload['slug'];
            }

            $exists = DB::table($seriesTable)->where($uniqueCol, $uniqueVal)->exists();

            if ($exists) {
                DB::table($seriesTable)->where($uniqueCol, $uniqueVal)->update(array_merge($payload, ['updated_at' => $now]));
            } else {
                DB::table($seriesTable)->insert(array_merge($payload, [
                    'created_at' => $now,
                    'updated_at' => $now,
                ]));
            }

            // Get id to attach relations
            $seriesId = (int) DB::table($seriesTable)->where($uniqueCol, $uniqueVal)->value('id');
            if (!$seriesId) {
                throw new \RuntimeException('Series row not found after upsert.');
            }

            // Genres (create allowed)
            if (!empty($genreNames)) {
                $genreIds = $this->syncByName(\App\Models\Genre::class, $genreNames);
                $series = \App\Models\Series::withoutEvents(fn () => \App\Models\Series::find($seriesId));
                if ($series) $series->genres()->syncWithoutDetaching($genreIds);
            }

            // Tags — by default do NOT create for NovelUpdates-style sources.
            // You can override with rules.allow_tag_create = true
            $allowTagCreate = (bool) data_get($source->rules ?? [], 'allow_tag_create', false);
            if (!empty($tagNames)) {
                $this->attachTags($seriesId, $tagNames, $allowTagCreate);
            }

            // Producers via pivot tables (DB-level upserts)
            $origList = is_array($data['original_producer'] ?? null)
                ? $this->explodeAndNormalize($data['original_producer'])
                : $this->splitTextList($this->toStr($data['original_producer'] ?? null));

            $engList  = is_array($data['english_producer'] ?? null)
                ? $this->explodeAndNormalize($data['english_producer'])
                : $this->splitTextList($this->toStr($data['english_producer'] ?? null));

            if ($origList && Schema::hasTable('original_producers') && Schema::hasTable('original_producer_series')) {
                $ids = [];
                foreach ($origList as $name) {
                    $id = $this->upsertByName('original_producers', $name);
                    if ($id) $ids[] = $id;
                }
                $this->attachPivots('original_producer_series', 'series_id', 'original_producer_id', $seriesId, $ids);
            }

            if ($engList && Schema::hasTable('english_producers') && Schema::hasTable('english_producer_series')) {
                $ids = [];
                foreach ($engList as $name) {
                    $id = $this->upsertByName('english_producers', $name);
                    if ($id) $ids[] = $id;
                }
                $this->attachPivots('english_producer_series', 'series_id', 'english_producer_id', $seriesId, $ids);
            }

            return $seriesId;
        });

        // ---- Post-upsert: import cover image if external (events didn't fire above)
        if ($seriesId) {
            try {
                $series = \App\Models\Series::withoutEvents(fn () => \App\Models\Series::find($seriesId));
                if ($series) {
                    $before = $series->image;
                    $savedPath = $series->importImageIfExternal(); // returns local path or null
                    if ($savedPath) {
                        $series->forceFill(['image' => $series->image])->saveQuietly();
                        Log::info('Series: post-upsert image imported', [
                            'series_id' => $seriesId,
                            'from'      => $before,
                            'to'        => $savedPath,
                        ]);
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('Series: post-upsert image import failed', [
                    'series_id' => $seriesId,
                    'err'       => $e->getMessage(),
                ]);
            }
        }

        return (bool) $seriesId;
    }

    /* -------------------- Scalars & normalizers -------------------- */

    protected function clamp(?string $s, int $len = 255): ?string
    {
        if ($s === null) return null;
        return mb_substr($s, 0, $len);
    }

    protected function toStr($val): ?string
    {
        if (is_array($val)) {
            $flat = [];
            $it = new \RecursiveIteratorIterator(new \RecursiveArrayIterator($val));
            foreach ($it as $v) {
                $v = $this->cleanScalarString($v);
                if ($v !== null) $flat[] = $v;
            }
            $flat = array_values(array_filter($flat, fn ($s) => $s !== ''));
            if (!$flat) return null;
            $s = implode(', ', $flat);
            return $s !== '' ? $s : null;
        }

        if (is_object($val)) $val = (string) $val;
        return $this->cleanScalarString($val);
    }

    protected function csv($val): ?string
    {
        if (is_array($val)) return $this->toStr($val);

        $s = $this->cleanScalarString($val);
        if ($s === null) return null;

        $parts = preg_split('/[;,|\/·•]\s*|\R/u', $s) ?: [];
        $parts = array_map(fn ($x) => $this->cleanScalarString($x), $parts);
        $parts = array_values(array_filter($parts, fn ($x) => $x !== null && $x !== '' && !$this->isNoiseToken($x)));

        return $parts ? implode(', ', $parts) : null;
    }

    protected function sanitizePayload(array $payload): array
    {
        foreach ($payload as $k => $v) {
            if ($k === 'year') {
                $payload[$k] = $this->sanitizeYearStrict($v);
                continue;
            }
            if (in_array($k, ['licensed', 'completely_translated'], true)) {
                $payload[$k] = ($v === null) ? null : (int) ((bool) $v);
                continue;
            }
            if (str_ends_with($k, '_id')) {
                $payload[$k] = $v === null ? null : (int) $v;
                continue;
            }
            $payload[$k] = $this->toStr($v);
        }

        return $payload;
    }

    // NEW: strict 4-digit year in a sane range
    protected function sanitizeYearStrict($raw): ?int
    {
        if ($raw === null) return null;

        if (is_array($raw)) {
            $it = new \RecursiveIteratorIterator(new \RecursiveArrayIterator($raw));
            foreach ($it as $x) {
                $d = preg_replace('/\D+/', '', (string)$x);
                if (strlen($d) >= 4) {
                    $y = (int) substr($d, 0, 4);
                    if ($y >= 1800 && $y <= 2100) return $y;
                }
            }
            return null;
        }

        $digits = preg_replace('/\D+/', '', (string)$raw);
        if (strlen($digits) >= 4) $digits = substr($digits, 0, 4);
        if ($digits === '') return null;
        $y = (int)$digits;
        return ($y >= 1800 && $y <= 2100) ? $y : null;
    }

    protected function syncByName(string $modelClass, array $names): array
    {
        $ids = [];
        foreach ($names as $name) {
            $name = trim((string) $name);
            if ($name === '' || $this->isNoiseToken($name)) continue;
            if (mb_strlen($name) > 80) continue;

            $name = preg_replace('/\s+/u', ' ', $name);

            $rec = $modelClass::firstOrCreate(['name' => $name]);
            $ids[] = $rec->getKey();
        }
        return array_values(array_unique($ids));
    }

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

    protected function cleanScalarString($val): ?string
    {
        if ($val === null) return null;
        if (is_array($val) || is_object($val)) return $this->toStr($val);

        $s = trim((string) $val);

        $lower = mb_strtolower($s);
        if ($s === '' || in_array($lower, ['n/a', '?', '—', '-', 'na'], true)) return null;

        $s = preg_replace('/\s+/u', ' ', $s);

        return $this->isNoiseToken($s) ? null : $s;
    }

    /* --------------------------------------------------------------------- */

    protected function collectRss(FeedSource $source, int $maxItems): array
    {
        $res = \Illuminate\Support\Facades\Http::withHeaders(['User-Agent' => 'Mozilla/5.0'])->timeout(25)->get($source->url);
        if (!$res->successful()) throw new \RuntimeException("RSS fetch failed: HTTP {$res->status()}");

        $xml = @simplexml_load_string($res->body());
        if (!$xml) throw new \RuntimeException('Invalid RSS/Atom XML.');

        $items = [];
        if (isset($xml->channel->item)) foreach ($xml->channel->item as $it) $items[] = $it;
        elseif (isset($xml->entry))   foreach ($xml->entry as $it)         $items[] = $it;

        $out = [];
        foreach ($items as $it) {
            if (count($out) >= $maxItems) break;

            $title = trim((string) ($it->title ?? ''));
            $link  = trim((string) ($it->link ?? ($it->guid ?? '')));
            if ($link === '' && isset($it->link['href'])) $link = trim((string) $it->link['href']);
            if ($link === '' || $title === '') continue;

            $dateRaw = (string) ($it->pubDate ?? ($it->updated ?? ($it->published ?? '')));
            $when    = $this->parseDate($dateRaw);

            $out[] = ['title' => $title, 'url' => $link, 'published_at' => $when, 'raw_date' => $dateRaw ?: null];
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
                $next = str_replace(['{page}', '{i}'], (string) ($page + 2), $pageTpl);
                $toFetch[] = $this->absolutize($url, $next);
            }
        }

        return array_slice($collected, 0, $maxItems);
    }

    protected function fetchCrawler(string $url, array $rules = []): Crawler
    {
        $renderJs = (bool) data_get($rules, 'render_js', false);

        $fetch = app(\App\Services\HtmlFetcher::class)->fetch($url, [
            'render_js'         => $renderJs,
            'timeout'           => (int) data_get($rules, 'timeout', 25),
            // NEW: pass-through to the renderer
            'wait_for'          => (string) data_get($rules, 'wait_for_selector', ''),
            'wait_timeout_ms'   => (int) data_get($rules, 'wait_for_timeout', 10000),
            'page_js'           => (string) data_get($rules, 'page_js', ''),    // the helper
            'dismiss_popups'    => (bool)  data_get($rules, 'dismiss_popups', true), // use built-in default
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
                    try {
                        $t = $c->filter($fields['title'])->first();
                        if ($t->count()) $title = trim($t->text('')) ?: $title;
                    } catch (\Throwable $e) {}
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

                $out[] = ['title' => $title, 'url' => $href, 'published_at' => $when, 'raw_date' => null];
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

                $out[] = ['title' => $title, 'url' => $href, 'published_at' => null, 'raw_date' => null];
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
            return $scheme . ':' . $val;
        }
        $p = parse_url($base);
        $host = ($p['scheme'] ?? 'https') . '://' . ($p['host'] ?? '');
        if (Str::startsWith($val, '/')) return $host . $val;
        $path = rtrim(dirname($p['path'] ?? '/'), '/');
        return $host . $path . '/' . $val;
    }

    protected function normaliseType(?string $scraped, ?string $fallbackContentType): string
    {
        $map = [
            'novel' => 'webnovel', 'webnovel' => 'webnovel',
            'light' => 'lightnovel', 'lightnovel' => 'lightnovel',
            'anime' => 'anime', 'manga' => 'manga',
            'manhua' => 'manhua', 'manhwa' => 'manhwa',
            'drama' => 'cdrama', 'kdrama' => 'kdrama', 'jdrama' => 'jdrama', 'cdrama' => 'cdrama',
        ];

        $cand = preg_replace('/[^a-z]/', '', Str::lower(trim((string) $scraped)));
        if (isset($map[$cand])) return $map[$cand];

        $fb = preg_replace('/[^a-z]/', '', Str::lower(trim((string) $fallbackContentType)));
        if (isset($map[$fb])) return $map[$fb];

        return 'webnovel';
    }

    protected function touchLastFetched(FeedSource $source): void
    {
        try {
            if (Schema::hasColumn('feed_sources', 'last_fetched_at')) {
                $source->forceFill(['last_fetched_at' => now()])->saveQuietly();
            }
        } catch (\Throwable $e) {}
    }

    protected function splitTextList(?string $s): array
    {
        if ($s === null) return [];
        $parts = preg_split('/[;,|\/·•]\s*|\R|\s{2,}/u', $s) ?: [];
        $parts = array_map(fn ($x) => trim($x), $parts);
        $parts = array_filter($parts, fn ($x) => $x !== '' && !$this->isNoiseToken($x) && mb_strlen($x) <= 80);
        $uniq = [];
        foreach ($parts as $p) {
            $k = mb_strtolower(preg_replace('/\s+/u', ' ', $p));
            $uniq[$k] = $p;
        }
        return array_values($uniq);
    }

    protected function explodeAndNormalize(array $nodeTexts): array
    {
        $all = [];
        foreach ($nodeTexts as $t) {
            $t = trim((string) $t);
            if ($t === '' || $this->isNoiseToken($t)) continue;
            foreach ($this->splitTextList($t) as $tok) $all[] = $tok;
        }
        $uniq = [];
        foreach ($all as $p) {
            $k = mb_strtolower(preg_replace('/\s+/u', ' ', $p));
            $uniq[$k] = $p;
        }
        return array_values($uniq);
    }

    // Updated: supports specifying max length
    protected function makeSlug(string $title, int $len = 160): string
    {
        $slug = Str::slug(mb_substr($title, 0, 300));
        if ($slug === '') $slug = 'untitled';
        return mb_substr($slug, 0, $len);
    }

    protected function urlPassesRules(string $url, array $rules): bool
    {
        $include = trim((string) ($rules['include'] ?? ''));
        $exclude = trim((string) ($rules['exclude'] ?? ''));

        if ($include !== '' && !@preg_match('~' . $include . '~i', $url)) return false;
        if ($exclude !== '' &&  @preg_match('~' . $exclude . '~i', $url)) return false;

        return true;
    }

    /* ===================== Helpers for publishers/producers ===================== */

    protected function filterByTableColumns(string $table, array $payload): array
    {
        try {
            $cols = Schema::getColumnListing($table);
        } catch (\Throwable $e) {
            return $payload;
        }
        if (!$cols) return $payload;
        return array_intersect_key($payload, array_flip($cols));
    }

    /** Insert-or-return id by name into a {name,slug} table */
    protected function upsertByName(string $table, string $name): ?int
    {
        $name = trim($name);
        if ($name === '') return null;

        $existing = DB::table($table)->where('name', $name)->value('id');
        if ($existing) return (int)$existing;

        $base = Str::slug(mb_substr($name, 0, 140));
        $slug = $base !== '' ? $base : 'item';
        $i = 2;
        while (DB::table($table)->where('slug', $slug)->exists()) {
            $slug = $base . '-' . $i++;
        }

        $id = DB::table($table)->insertGetId([
            'name'       => $name,
            'slug'       => $slug,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return (int)$id;
    }

    /** Attach many-to-many rows; filters out invalid IDs and avoids dupes */
    protected function attachPivots(string $pivotTable, string $leftKey, string $rightKey, int $leftId, array $rightIds): void
    {
        $rightIds = array_values(array_unique(array_filter(
            $rightIds,
            fn($v) => is_int($v) && $v > 0
        )));
        if (!$rightIds) return;

        $rows = array_map(fn($rid) => [$leftKey => $leftId, $rightKey => $rid], $rightIds);
        try {
            DB::table($pivotTable)->upsert($rows, [$leftKey, $rightKey], []);
        } catch (\Throwable $e) {
            foreach ($rows as $r) {
                try { DB::table($pivotTable)->insertOrIgnore($r); } catch (\Throwable $ignored) {}
            }
        }
    }

    /* ===================== Tags: resolve, don’t break pivots ===================== */

    protected function tagSoftSlug(string $name): string
    {
        $ascii = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name);
        $s = strtolower($ascii ?: $name);
        $s = preg_replace('/[^a-z0-9]+/', '', $s);
        return mb_substr($s ?: 'tag', 0, 191);
    }

    /**
     * Find a Tag ID by slug/name; optionally create when allowed.
     * Returns null when blocked/not found and creation is disallowed.
     */
    protected function getTagId(string $name, bool $allowCreate = false): ?int
    {
        $name = trim($name);
        if ($name === '') return null;

        $slug = $this->tagSoftSlug($name);

        // prefer slug match
        $row = DB::table('tags')->where('slug', $slug)->first();
        if ($row) return (int)$row->id;

        // then exact name
        $row = DB::table('tags')->where('name', $name)->first();
        if ($row) return (int)$row->id;

        if (!$allowCreate) {
            Log::warning('Blocked non-NU tag creation (not marked custom)', ['name' => $name, 'slug' => $slug]);
            return null;
        }

        try {
            return (int) DB::table('tags')->insertGetId([
                'name'       => $name,
                'slug'       => $slug,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable $e) {
            // Duplicate in a race? fetch again
            $row = DB::table('tags')->where('slug', $slug)->first();
            return $row ? (int)$row->id : null;
        }
    }

    /**
     * Resolve an array of tag names to unique positive IDs.
     */
    protected function resolveTagIds(array $names, bool $allowCreate = false): array
    {
        $ids = [];
        foreach ($names as $n) {
            $id = $this->getTagId((string)$n, $allowCreate);
            if (is_int($id) && $id > 0) $ids[] = $id;
        }
        return array_values(array_unique($ids));
    }

    protected function attachTags(int $seriesId, array $tagNames, bool $allowCreate = false): void
    {
        $ids = $this->resolveTagIds($tagNames, $allowCreate);
        if (!$ids) return; // prevents '' -> tag_id errors
        $this->attachPivots('series_tag', 'series_id', 'tag_id', $seriesId, $ids);
    }

    protected function slugify(string $name): string
    {
        $slug = Str::slug(mb_substr($name, 0, 190));
        return $slug !== '' ? $slug : sha1($name);
    }


    /**
     * Take a collected list, pick up to $perRun unseen items, scrape + persist.
     * Returns #succeeded; mutates $seen.
     */
    protected function processEntriesList(array $entries, int $perRun, array &$seen, callable $hash,
        array $fields, array $rules, FeedSource $source, int $delayMs): int
    {
        if (empty($entries)) return 0;

        // pick unseen up to $perRun
        $toProcess = [];
        foreach ($entries as $e) {
            $u = $e['url'] ?? '';
            if ($u === '') continue;
            if (!isset($seen[$hash($u)])) {
                $toProcess[] = $e;
                if (count($toProcess) >= $perRun) break;
            }
        }
        if (empty($toProcess)) return 0;

        $ok = 0;
        foreach ($toProcess as $entry) {
            try {
                $data = $this->seriesScrapeDetail($entry['url'], $fields, $rules, $entry['title'] ?? null);
                if ($this->persistSeries($data, $source)) {
                    $ok++;
                    Log::info('Series: saved', ['source_id' => $source->id, 'url' => $entry['url'], 'title' => $entry['title'] ?? '']);
                }
                $seen[$hash($entry['url'])] = 1;
            } catch (\Throwable $ex) {
                Log::warning('Series scrape failed', [
                    'source_id' => $source->id,
                    'url'       => $entry['url'],
                    'error'     => $ex->getMessage(),
                ]);
            }
            if ($delayMs) usleep($delayMs * 1000);
        }
        return $ok;
    }

}
