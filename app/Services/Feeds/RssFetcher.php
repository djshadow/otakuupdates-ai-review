<?php

// app/Services/Feeds/RssFetcher.php
namespace App\Services\Feeds;

use Illuminate\Support\Facades\Http;

class RssFetcher
{
    public function fetch(string $url): array
    {
        $res = Http::accept('application/rss+xml, application/xml, text/xml, */*')->get($url);
        if (!$res->ok()) return [];

        $xml = @simplexml_load_string($res->body());
        if (!$xml || !isset($xml->channel->item)) return [];

        $out = [];
        foreach ($xml->channel->item as $it) {
            $out[] = [
                'title' => (string)($it->title ?? ''),
                'link'  => (string)($it->link ?? ''),
                'date'  => (string)($it->pubDate ?? ''),
            ];
        }
        return $out;
    }
}
