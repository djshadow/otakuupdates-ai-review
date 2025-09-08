<?php

// app/Services/Feeds/HtmlFetcher.php
namespace App\Services\Feeds;

use Illuminate\Support\Facades\Http;
use Symfony\Component\DomCrawler\Crawler;

class HtmlFetcher
{
    /**
     * @param string $selector CSS selector for item container (each should contain <a>)
     */
    public function fetch(string $url, string $selector): array
    {
        $res = Http::get($url);
        if (!$res->ok()) return [];

        $crawler = new Crawler($res->body());
        $items = [];
        $crawler->filter($selector)->each(function($node) use (&$items) {
            $title = trim($node->text());
            $linkNode = $node->filter('a')->count() ? $node->filter('a')->first() : null;
            $href = $linkNode?->attr('href') ?? '';
            $items[] = ['title'=>$title, 'link'=>$href, 'date'=>null];
        });
        return $items;
    }
}
