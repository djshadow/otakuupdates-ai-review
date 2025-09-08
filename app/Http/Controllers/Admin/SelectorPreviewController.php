<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\HtmlFetcher;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\DomCrawler\Crawler;

class SelectorPreviewController extends Controller
{
    public function preview(Request $request)
    {
        $data = $request->validate([
            'url'       => ['required','url'],
            'render_js' => ['sometimes','boolean'],
        ]);

        // Fast path for the admin preview iframe:
        // - enables renderer fastMode + page reuse + asset blocking
        $fetch = app(HtmlFetcher::class)->fetch($data['url'], [
            'render_js' => (bool)($data['render_js'] ?? false),
            'timeout'   => 20,
            'preview'   => true,   // <— important
        ]);

        if (!$fetch['ok']) {
            return response()->json(['message' => 'Could not fetch: '.$fetch['error']], 422);
        }

        // Strip scripts for safe iframe preview
        $html = preg_replace('#<script\b[^<]*(?:(?!</script>)<[^<]*)*</script>#i', '', $fetch['html'] ?? '');
        $dom  = new \DOMDocument();
        libxml_use_internal_errors(true);
        $dom->loadHTML($html);

        $url = $data['url'];
        $htmlEl = $dom->getElementsByTagName('html')->item(0) ?: $dom->appendChild($dom->createElement('html'));
        $head   = $dom->getElementsByTagName('head')->item(0);
        if (!$head) { $head = $dom->createElement('head'); $htmlEl->insertBefore($head, $htmlEl->firstChild); }

        // Ensure <base href="..."> so relative links resolve in the iframe
        $hasBase = false;
        foreach ($head->getElementsByTagName('base') as $b) { $hasBase = true; break; }
        if (!$hasBase) {
            $base = $dom->createElement('base');
            $base->setAttribute('href', $url);
            $head->appendChild($base);
        }

        // Neutralize anchors (we use data-ouhref for picking)
        foreach ($dom->getElementsByTagName('a') as $a) {
            if ($a->hasAttribute('href')) {
                $a->setAttribute('data-ouhref', $a->getAttribute('href'));
                $a->setAttribute('href', 'javascript:void(0)');
            }
        }

        return response()->json(['html' => $dom->saveHTML()]);
    }

    public function test(Request $request)
    {
        $data = $request->validate([
            'url'              => ['required','url'],
            'builder_mode'     => ['required','in:auto,manual'],
            'fields_selectors' => ['required','array'],
            'target'           => ['sometimes','in:releases,series'],
            'limit'            => ['sometimes','integer','min:1','max:50'],
            'render_js'        => ['sometimes','boolean'],
        ]);

        $url    = $data['url'];
        $mode   = $data['builder_mode'];
        $fs     = $data['fields_selectors'] ?? [];
        $target = $data['target'] ?? 'releases';
        $limit  = min(max((int)($data['limit'] ?? 10), 1), 50);

        // Also use fast path here so server “Test fetch” feels snappy
        $fetch = app(HtmlFetcher::class)->fetch($url, [
            'render_js' => (bool)($data['render_js'] ?? false),
            'timeout'   => 25,
            'preview'   => true,   // <— enables fastMode + reuse + asset blocking
        ]);

        if (!$fetch['ok']) {
            return response()->json(['message' => 'Could not fetch: '.$fetch['error']], 422);
        }

        $crawler = new Crawler($fetch['html'] ?? '', $url);

        $items = [];
        $total = 0;

        $titleSel = trim((string)($fs['title'] ?? ''));
        $contSel  = trim((string)($fs['container'] ?? ''));
        $linkSel  = trim((string)($fs['link'] ?? ''));
        $dateSel  = trim((string)($fs['date'] ?? ''));
        $authSel  = trim((string)($fs['author'] ?? ''));

        $seriesKeys = [
            'description','image','type','associated_names','language','authors','artists',
            'year','status_in_coo','licensed','completely_translated',
            'original_publisher','english_publisher','original_producer','english_producer',
            'genres','tags',
        ];
        $sSel = [];
        foreach ($seriesKeys as $k) $sSel[$k] = trim((string)($fs[$k] ?? ''));

        if ($mode === 'manual' && $contSel !== '') {
            $nodes = $crawler->filter($contSel);
            $total = $nodes->count();

            $nodes->each(function (Crawler $cont) use (&$items, $limit, $url, $linkSel, $titleSel, $dateSel, $authSel, $target, $sSel) {
                if (count($items) >= $limit) return;

                $a = null;
                if ($linkSel !== '') { try { $a = $cont->filter($linkSel)->first(); } catch (\Throwable $e) {} }
                if (!$a || $a->count() === 0) { try { $a = $cont->filter('a')->first(); } catch (\Throwable $e) {} }
                if (!$a || $a->count() === 0) return;

                $href = $a->attr('href') ?? '';
                if (!$href) return;
                $href = $this->resolveUrl($url, $href);

                $title = '';
                if ($titleSel !== '') { try { $title = trim($cont->filter($titleSel)->first()->text('')); } catch (\Throwable $e) {} }
                if ($title === '') { try { $title = trim($a->text('')); } catch (\Throwable $e) {} }

                if ($target === 'series') {
                    $item = ['title' => $title, 'url' => (string)$href];

                    if ($sSel['description'] !== '') $item['description'] = $this->extractVal($cont, $sSel['description']);
                    if ($sSel['image'] !== '') {
                        $img = $this->extractVal($cont, $sSel['image']);
                        $item['image'] = $img ? $this->resolveUrl($url, $img) : null;
                    }
                    foreach (['type','language','status_in_coo','original_publisher','english_publisher','original_producer','english_producer'] as $k) {
                        if ($sSel[$k] !== '') $item[$k] = $this->extractVal($cont, $sSel[$k]) ?? '';
                    }
                    foreach (['associated_names','authors','artists','genres','tags'] as $k) {
                        if ($sSel[$k] !== '') {
                            $raw = $this->extractVal($cont, $sSel[$k]);
                            $item[$k] = $this->splitList($raw);
                        }
                    }
                    if ($sSel['year'] !== '') {
                        $raw = $this->extractVal($cont, $sSel['year']);
                        $item['year'] = $this->parseYear($raw);
                    }
                    foreach (['licensed','completely_translated'] as $k) {
                        if ($sSel[$k] !== '') {
                            $raw = $this->extractVal($cont, $sSel[$k]);
                            $item[$k] = $this->toBool($raw);
                        }
                    }
                    $items[] = $item;
                } else {
                    $date = '';
                    if ($dateSel !== '') { try { $date = trim($cont->filter($dateSel)->first()->text('')); } catch (\Throwable $e) {} }
                    $author = '';
                    if ($authSel !== '') { try { $author = trim($cont->filter($authSel)->first()->text('')); } catch (\Throwable $e) {} }

                    $items[] = ['title'=>$title,'url'=>(string)$href,'date'=>$date,'author'=>$author];
                }
            });
        } elseif ($mode === 'auto' && $titleSel !== '') {
            $nodes = $crawler->filter($titleSel);
            $total = $nodes->count();

            $nodes->each(function (Crawler $el) use (&$items, $limit, $url, $target) {
                if (count($items) >= $limit) return;

                $a = $el->matches('a') ? $el : (function(Crawler $el){
                    try { return $el->filter('a')->first(); } catch (\Throwable $e) { return null; }
                })($el);
                if (!$a || $a->count() === 0) return;

                $href = $a->attr('href') ?? '';
                if (!$href) return;
                $href = $this->resolveUrl($url, $href);

                $title = trim($el->text('') ?: $a->text(''));

                if ($target === 'series') {
                    $items[] = ['title'=>$title,'url'=>(string)$href,'type'=>'','description'=>'','image'=>null];
                } else {
                    $items[] = ['title'=>$title,'url'=>(string)$href,'date'=>'','author'=>''];
                }
            });
        }

        return response()->json(['count'=>$total,'items'=>array_slice($items,0,$limit)]);
    }

    /* helpers */

    private function resolveUrl(string $base, string $rel): string
    {
        $rel = trim($rel ?? '');
        if ($rel === '' || Str::startsWith($rel, ['data:','javascript:'])) return $rel;
        if (preg_match('#^https?://#i', $rel)) return $rel;
        if (Str::startsWith($rel, '//')) {
            $scheme = parse_url($base, PHP_URL_SCHEME) ?: 'https';
            return $scheme . ':' . $rel;
        }
        $parts = parse_url($base);
        $host  = ($parts['scheme'] ?? 'https').'://'.($parts['host'] ?? '');
        if (Str::startsWith($rel, '/')) return $host.$rel;
        $path  = rtrim(dirname($parts['path'] ?? '/'), '/');
        return $host.$path.'/'.$rel;
    }

    /** Supports "selector" and "selector@attr" */
    private function extractVal(Crawler $node, string $selector): ?string
    {
        $selector = trim($selector);
        if ($selector === '') return null;

        $attr = null;
        if (str_contains($selector, '@')) {
            [$selector, $attr] = explode('@', $selector, 2);
            $attr = trim($attr);
        }

        try {
            $el = $node->filter($selector)->first();
            if ($el->count() === 0) return null;
            return $attr ? trim((string)$el->attr($attr)) : trim((string)$el->text(''));
        } catch (\Throwable $e) {
            return null;
        }
    }

    private function splitList(?string $s): ?array
    {
        if (!$s) return null;
        $parts = preg_split('/[;,|]\s*|\R/u', $s) ?: [];
        $parts = array_values(array_filter(array_map('trim', $parts), fn($x)=>$x!==''));
        return $parts ?: null;
    }

    private function toBool(?string $s): ?bool
    {
        if ($s === null) return null;
        $t = strtolower(trim($s));
        if ($t === '') return null;
        if (in_array($t, ['yes','y','true','1','licensed','complete','completed','finished'], true)) return true;
        if (in_array($t, ['no','n','false','0','unlicensed','incomplete','ongoing'], true)) return false;
        return null;
    }

    private function parseYear(?string $s): ?int
    {
        if (!$s) return null;
        $n = (int) preg_replace('/\D+/', '', $s);
        return $n > 0 ? $n : null;
    }
}
