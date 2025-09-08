<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Symfony\Component\DomCrawler\Crawler;

class SelectorController extends Controller
{
    public function preview(Request $req)
    {
        $url = (string) $req->input('url');
        abort_unless($url, 422, 'Missing url');
        $html = Http::timeout(25)->get($url)->body();
        return response()->json(['html' => $html]);
    }

    public function test(Request $req)
    {
        $url    = (string) $req->input('url');
        $target = (string) ($req->input('target') ?: 'releases');
        $limit  = min(max((int) $req->input('limit', 10), 1), 20);
        $fields = (array) $req->input('fields_selectors', []);
        abort_unless($url, 422, 'Missing url');

        if ($target === 'series') {
            return $this->testSeries($url, $fields, $limit);
        }

        return $this->testReleases($url, $fields, $limit);
    }

    /* ----------------------------- Series test ----------------------------- */

    protected function testSeries(string $listUrl, array $fields, int $limit)
    {
        $c = $this->fetch($listUrl);

        $titleSel = trim((string)($fields['title'] ?? ''));
        $links = [];

        if ($titleSel !== '') {
            try {
                $c->filter($titleSel)->each(function (Crawler $n) use (&$links, $listUrl) {
                    $a = $n->matches('a') ? $n : $n->filter('a')->first();
                    if ($a->count()) {
                        $href = trim($a->attr('href') ?: '');
                        if ($href !== '') $links[] = $this->abs($listUrl, $href);
                    }
                });
            } catch (\Throwable $e) {}
        }

        if (empty($links)) $links[] = $listUrl;

        $items = [];
        foreach (array_slice($links, 0, $limit) as $detailUrl) {
            $items[] = $this->scrapeSeriesDetail($detailUrl, $fields);
        }

        return response()->json([
            'count' => count($links),
            'items' => $items,
        ]);
    }

    protected function scrapeSeriesDetail(string $detailUrl, array $fields): array
    {
        $c = $this->fetch($detailUrl);

        $getText = function (?string $sel) use ($c) {
            $sel = trim((string)$sel);
            if ($sel === '') return null;
            try { $n = $c->filter($sel)->first(); return $n->count() ? trim($n->text('')) : null; }
            catch (\Throwable $e) { return null; }
        };
        $getAllText = function (?string $sel) use ($c) {
            $sel = trim((string)$sel);
            if ($sel === '') return [];
            try {
                return array_values(array_filter(array_map(function ($n) {
                    return trim($n->textContent ?? '');
                }, iterator_to_array($c->filter($sel)->getIterator()))));
            } catch (\Throwable $e) { return []; }
        };
        $asBool = function (?string $v) {
            if ($v === null) return null;
            $t = Str::lower(trim($v));
            if ($t === '') return null;
            if (in_array($t, ['yes','true','y','1','licensed','completed','complete'])) return 1;
            if (in_array($t, ['no','false','n','0','unlicensed','ongoing','in progress'])) return 0;
            return null;
        };

        $title = $getText($fields['title'] ?? '') ?: (function() use ($c) {
            try { return trim($c->filter('title')->first()->text('')); } catch (\Throwable $e) { return null; }
        })();

        // image
        $imgUrl = null;
        $imgSel = trim((string)($fields['image'] ?? ''));
        if ($imgSel !== '') {
            try {
                $img = $c->filter($imgSel)->first();
                if ($img->count()) {
                    $src = $img->attr('src') ?: ($img->attr('data-src') ?: $img->attr('data-original'));
                    if ($src) $imgUrl = $this->abs($detailUrl, $src);
                }
            } catch (\Throwable $e) {}
        }

        $authors = $getAllText($fields['authors'] ?? '');
        if (empty($authors)) {
            $raw = $getText($fields['authors'] ?? '');
            if ($raw) $authors = preg_split('/[,;|\n]+/u', $raw) ?: [];
        }
        $artists = $getAllText($fields['artists'] ?? '');
        if (empty($artists)) {
            $raw = $getText($fields['artists'] ?? '');
            if ($raw) $artists = preg_split('/[,;|\n]+/u', $raw) ?: [];
        }

        $year = (int) preg_replace('/\D+/', '', (string)$getText($fields['year'] ?? ''));

        return [
            'title'                 => $title ?: '(untitled)',
            'url'                   => $detailUrl,
            'description'           => $getText($fields['description'] ?? ''),
            'associated_names'      => $getText($fields['associated_names'] ?? ''),
            'image'                 => $imgUrl,
            'type'                  => $getText($fields['type'] ?? ''),
            'language'              => $getText($fields['language'] ?? ''),
            'authors'               => array_values(array_filter(array_map('trim', $authors))),
            'artists'               => array_values(array_filter(array_map('trim', $artists))),
            'year'                  => $year ?: null,
            'status_in_coo'         => $getText($fields['status_in_coo'] ?? ''),
            'licensed'              => $asBool($getText($fields['licensed'] ?? '')),
            'completely_translated' => $asBool($getText($fields['completely_translated'] ?? '')),
            'original_publisher'    => $getText($fields['original_publisher'] ?? ''),
            'english_publisher'     => $getText($fields['english_publisher'] ?? ''),
            'original_producer'     => $getText($fields['original_producer'] ?? ''),
            'english_producer'      => $getText($fields['english_producer'] ?? ''),
            'genres'                => array_values(array_filter(array_map('trim', $getAllText($fields['genres'] ?? '')))),
            'tags'                  => array_values(array_filter(array_map('trim', $getAllText($fields['tags'] ?? '')))),
        ];
    }

    /* ---------------------------- Releases test ---------------------------- */

    protected function testReleases(string $url, array $fields, int $limit)
    {
        $c = $this->fetch($url);
        $items = [];

        $container = trim((string)($fields['container'] ?? ''));
        $link      = trim((string)($fields['link'] ?? ''));
        $titleSel  = trim((string)($fields['title'] ?? ''));
        $dateSel   = trim((string)($fields['date'] ?? ''));
        $authorSel = trim((string)($fields['author'] ?? ''));

        if ($container && $link) {
            try {
                $c->filter($container)->each(function (Crawler $card) use (&$items, $url, $link, $titleSel, $dateSel, $authorSel, $limit) {
                    if (count($items) >= $limit) return;
                    $a = $card->filter($link)->first();
                    if (!$a->count()) return;

                    $href = trim($a->attr('href') ?: '');
                    if ($href === '') return;

                    $titleNode = $titleSel ? $card->filter($titleSel)->first() : $a;
                    $dateNode  = $dateSel  ? $card->filter($dateSel)->first()  : null;
                    $authNode  = $authorSel? $card->filter($authorSel)->first(): null;

                    $items[] = [
                        'title' => trim($titleNode?->text('') ?? ''),
                        'url'   => $this->abs($url, $href),
                        'date'  => $dateNode && $dateNode->count() ? trim($dateNode->text('')) : null,
                        'author'=> $authNode && $authNode->count() ? trim($authNode->text('')) : null,
                    ];
                });
            } catch (\Throwable $e) {}
        } elseif ($titleSel) {
            try {
                $c->filter($titleSel)->each(function (Crawler $t) use (&$items, $url, $limit) {
                    if (count($items) >= $limit) return;
                    $a = $t->matches('a') ? $t : $t->filter('a')->first();
                    if (!$a->count()) return;
                    $href = trim($a->attr('href') ?: '');
                    if ($href === '') return;

                    $items[] = [
                        'title' => trim($t->text('') ?: $a->text('')),
                        'url'   => $this->abs($url, $href),
                    ];
                });
            } catch (\Throwable $e) {}
        }

        return response()->json([
            'count' => count($items),
            'items' => array_slice($items, 0, $limit),
        ]);
    }

    /* -------------------------------- utils -------------------------------- */

    protected function fetch(string $url): Crawler
    {
        $res = Http::withUserAgent('OtakuUpdatesBot/1.0 (+https://otakuupdates.com)')->timeout(25)->get($url);
        abort_unless($res->successful(), 400, 'Fetch failed for preview/test');
        return new Crawler($res->body(), $url);
    }

    protected function abs(string $base, string $val): string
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
}
