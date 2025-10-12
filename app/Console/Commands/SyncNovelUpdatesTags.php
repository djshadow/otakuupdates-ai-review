<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Str;
use GuzzleHttp\Client;
use Symfony\Component\DomCrawler\Crawler;
use App\Models\Tag;
use Illuminate\Support\Facades\DB;

class SyncNovelUpdatesTags extends Command
{
    protected $signature = 'otaku:sync-nu-tags 
        {--purge-unused : Delete non-NU tags that are not attached to any series}
        {--force-purge : Detach & delete non-NU tags even if attached}
        {--dry-run : Show what would change without writing}
        {--from-dir= : Directory of saved NU list-tags HTML files (pg-1.html, pg-2.html, ...)}
        {--from-json= : Path to JSON file { "slug": "Name", ... } }
        {--cookie= : Cookie header value from your browser (overrides .env)}
        {--ua= : User-Agent header (overrides .env)}';

    protected $description = 'Sync tags with NovelUpdates list-tags (live with browser cookie, or offline sources)';

    public function handle()
    {
        $dry   = (bool)$this->option('dry-run');
        $purge = (bool)$this->option('purge-unused');
        $force = (bool)$this->option('force-purge');

        $fromDir  = $this->option('from-dir');
        $fromJson = $this->option('from-json');

        if ($fromJson) {
            $this->info("Loading tags from JSON: {$fromJson}");
            $tags = $this->loadFromJson($fromJson);
        } elseif ($fromDir) {
            $this->info("Loading tags from directory: {$fromDir}");
            $tags = $this->loadFromDir($fromDir);
        } else {
            $this->info('Fetching NovelUpdates tags (live)…');
            $tags = $this->fetchAllTagsLive();
        }

        $this->info('Found '.count($tags).' tags.');

        // Upsert names by slug
        $existing = Tag::query()->get(['id','slug','name'])->keyBy('slug');
        $toInsert = [];
        $toUpdate = 0;

        foreach ($tags as $slug => $name) {
            $slug = Str::slug($slug);
            $name = trim($name);
            if (!$slug || !$name) continue;

            if (!isset($existing[$slug])) {
                $toInsert[] = [
                    'name'       => $name,
                    'slug'       => $slug,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            } else {
                $t = $existing[$slug];
                if ($t->name !== $name) {
                    $toUpdate++;
                    if (!$dry) {
                        $t->name = $name;
                        $t->save();
                    }
                }
            }
        }

        if ($toInsert) {
            $this->info('Will insert '.count($toInsert).' new tags.');
            if (!$dry) {
                Tag::query()->upsert($toInsert, ['slug'], ['name','updated_at']);
            }
        }
        if ($toUpdate) {
            $this->info("Updated {$toUpdate} tag names to match NU.");
        }

        // Mark which slugs are NU (does not touch is_custom)
        if (!$dry) {
            DB::table('tags')->update(['is_from_nu' => false]);
            if (!empty($tags)) {
                DB::table('tags')->whereIn('slug', array_keys($tags))->update(['is_from_nu' => true]);
            }
        }

        // Purge phase: only non-NU tags
        if ($purge || $force) {
            $nonNu = \App\Models\Tag::query()
                ->where('is_from_nu', false)
                ->where('is_custom', false)   // <-- keep custom
                ->get();

            $this->warn('Non-NU (non-custom) tags found: '.$nonNu->count());

            foreach ($nonNu as $t) {
                $usage = DB::table('series_tag')->where('tag_id', $t->id)->count();

                if ($usage === 0) {
                    $this->line("- deleting unused tag: {$t->name} ({$t->slug})");
                    if (!$dry) $t->delete();
                } elseif ($force) {
                    $this->line("- FORCE: detaching & deleting: {$t->name} ({$t->slug}) [{$usage} uses]");
                    if (!$dry) {
                        DB::table('series_tag')->where('tag_id', $t->id)->delete();
                        $t->delete();
                    }
                } else {
                    $this->line("- keeping (in use): {$t->name} ({$t->slug}) [{$usage} uses]");
                }
            }
        }

        $this->info('Done.');
        return self::SUCCESS;
    }

    /** LIVE fetch using your browser cookie/UA to pass Cloudflare */
    private function fetchAllTagsLive(): array
    {
        // CLI overrides .env
        $uaOpt     = (string) $this->option('ua');
        $cookieOpt = (string) $this->option('cookie');

        $ua     = $uaOpt ?: env('NU_TAGS_UA', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36');
        $cookie = $cookieOpt ?: env('NU_TAGS_COOKIE', '');

        $headers = [
            'User-Agent'      => $ua,
            'Accept'          => 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language' => 'en-US,en;q=0.9',
            'Referer'         => 'https://www.novelupdates.com/',
            'Cache-Control'   => 'no-cache',
            'Pragma'          => 'no-cache',
        ];
        if ($cookie) {
            $headers['Cookie'] = $cookie; // your legit browser session cookies
        } else {
            $this->warn('No cookie provided. Cloudflare may block the request. Use --cookie="cf_clearance=...; __cf_bm=...; ..."');
        }

        $client = new Client([
            'timeout'     => 25,
            'http_errors' => false,
            'headers'     => $headers,
        ]);

        $tags = [];

        $first = $client->get('https://www.novelupdates.com/list-tags/');
        $code  = $first->getStatusCode();
        if ($code !== 200) {
            $this->warn("Blocked (status {$code}). Provide a fresh cookie via --cookie or NU_TAGS_COOKIE in .env.");
            return [];
        }

        $html = (string) $first->getBody();
        $tags = $this->extractTagsFromPage($html);
        $last = $this->detectLastPage($html) ?? 1;

        $sleep = fn(int $ms) => usleep($ms * 1000);

        for ($pg = 2; $pg <= $last; $pg++) {
            $resp = $client->get("https://www.novelupdates.com/list-tags/?pg={$pg}&st=1");
            $code = $resp->getStatusCode();
            if ($code !== 200) {
                $this->warn("Stopped at page {$pg} (status {$code}). Your cookie likely expired; refresh it and rerun.");
                break;
            }
            $html = (string) $resp->getBody();
            $pageTags = $this->extractTagsFromPage($html);
            $tags = $tags + $pageTags;

            $sleep(random_int(600, 1100)); // polite rate limit
        }

        return $tags;
    }

    /** Directory fallback: pg-1.html, pg-2.html, ... */
    private function loadFromDir(string $dir): array
    {
        $dir = rtrim($dir, '/');
        $tags = [];
        for ($pg = 1; ; $pg++) {
            $file = "{$dir}/pg-{$pg}.html";
            if (!is_file($file)) break;
            $html = file_get_contents($file) ?: '';
            $tags += $this->extractTagsFromPage($html);
        }
        return $tags;
    }

    /** JSON fallback: {"slug":"Name", ...} or [{"slug":"...","name":"..."}] */
    private function loadFromJson(string $path): array
    {
        $raw = json_decode(file_get_contents($path) ?: '[]', true);
        $out = [];
        if (is_array($raw)) {
            if (array_is_list($raw)) {
                foreach ($raw as $row) {
                    if (!empty($row['slug']) && !empty($row['name'])) {
                        $out[Str::slug($row['slug'])] = trim($row['name']);
                    }
                }
            } else {
                foreach ($raw as $slug => $name) {
                    if ($slug && $name) $out[Str::slug($slug)] = trim($name);
                }
            }
        }
        return $out;
    }

    /** Parse [slug => name] from one page */
    private function extractTagsFromPage(string $html): array
    {
        $crawler = new Crawler($html);
        $out = [];
        $crawler->filter('a[href*="/stag/"]')->each(function (Crawler $a) use (&$out) {
            $href = $a->attr('href') ?? '';
            if (!preg_match('#/stag/([^/]+)/?#i', $href, $m)) return;
            $slug = strtolower($m[1]);
            $name = trim(preg_replace('/\s*\(\d+\)\s*$/', '', $a->text('')));
            if ($slug !== '' && $name !== '') $out[$slug] = $name;
        });
        return $out;
    }

    /** Read last page from pagination links on first page */
    private function detectLastPage(string $html): ?int
    {
        if (preg_match_all('#\?pg=(\d+)#', $html, $m)) {
            $nums = array_map('intval', $m[1]);
            if ($nums) return max($nums);
        }
        return null;
    }
}
