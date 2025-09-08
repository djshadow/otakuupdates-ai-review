<?php

namespace App\Jobs;

use App\Models\FeedSource;
use App\Models\Group;
use App\Models\Release;
use App\Services\Feeds\HtmlFetcher;
use App\Services\Feeds\RuleEngine;
use App\Services\Feeds\SeriesResolver;
use App\Services\Feeds\TitleParser;
use App\Services\Feeds\TypeNormalizer;
use App\Support\HttpThrottle;
use Illuminate\Support\Facades\Http;
use Symfony\Component\DomCrawler\Crawler;

class BackfillSourceJob extends BaseMonitoredJob
{
    public $tries = 5;
    public $backoff = [10, 30, 60, 120, 300];

    public function __construct(
        public FeedSource $source,
        public int $page = 2,
        public int $processedPages = 0
    ) {
        $this->queueData([
            'source_id' => $source->id,
            'name'      => $source->name,
            'url'       => $source->url,
            'mode'      => $source->paging_mode,
            'page'      => $page,
        ]);
    }

    public function getQueueMonitorName(): string
    {
        return 'Backfill: ' . ($this->source->name ?? $this->source->url) . " (p{$this->page})";
    }

    public function handle(HtmlFetcher $html, TitleParser $parser, SeriesResolver $resolver, RuleEngine $rules)
    {
        if ($this->source->kind !== 'html') {
            $this->queueProgress(100);
            return;
        }

        $max = max(1, $this->source->backfill_max_pages);
        if ($this->processedPages >= $max) {
            $this->queueData(['stopped' => 'reached max pages']);
            $this->queueProgress(100);
            return;
        }

        $this->queueProgress(5);

        $host = parse_url($this->source->url, PHP_URL_HOST) ?? 'unknown-host';
        $rpm  = $this->source->rpm ?: 60;

        HttpThrottle::forHost($host, $rpm, function () use ($parser,$resolver,$rules,$max) {
            $this->queueProgress(10);

            $contentType = TypeNormalizer::normalize($this->source->content_type);
            $groupHost   = parse_url($this->source->url, PHP_URL_HOST) ?: null;
            $group       = $groupHost ? Group::firstOrCreate(['slug'=>str($groupHost)->slug()], ['name'=>$groupHost]) : null;

            $currentUrl = $this->resolveCurrentPageUrl();
            if (!$currentUrl) {
                $this->queueData(['error' => 'Could not resolve current page URL']);
                $this->queueProgress(100);
                return;
            }

            $this->queueData(['current_page_url' => $currentUrl]);
            $res = Http::get($currentUrl);
            if (!$res->ok()) {
                $this->queueData(['error_http' => $res->status()]);
                $this->queueProgress(100);
                return;
            }

            $crawler = new Crawler($res->body());

            // Extract items with same selector
            $items = [];
            $selector = $this->source->selector ?? 'article, .post, li';
            $crawler->filter($selector)->each(function($node) use (&$items) {
                $title = trim($node->text());
                $href  = $node->filter('a')->count() ? $node->filter('a')->first()->attr('href') : '';
                $items[] = ['title'=>$title, 'link'=>$href, 'date'=>null];
            });

            $this->queueData(['items_count' => count($items)]);
            $this->queueProgress(30);

            $total = max(1, count($items));
            $done = 0;

            foreach ($items as $it) {
                $meta = $parser->parse($it['title'] ?? '');
                $row  = ['title'=>$meta['label'] ?? $it['title'] ?? '', 'series'=>$meta['series'] ?? null];

                $row = $rules->apply($this->source->rules, $row);
                if ($row !== null) {
                    $series = $resolver->resolve($row['series'], $contentType);

                    Release::firstOrCreate(
                        ['feed_source_id'=>$this->source->id, 'url'=>$it['link']],
                        [
                            'series_id'     => $series?->id,
                            'group_id'      => $group?->id,
                            'release_label' => $row['title'] ?: 'Untitled',
                            'published_at'  => now(),
                            'status'        => $series ? 'approved' : 'pending',
                            'approved_at'   => $series ? now() : null,
                        ]
                    );
                }

                $done++;
                $this->queueProgress(30 + intval($done / $total * 50)); // 30 → 80
            }

            // Find next page and re-dispatch if within limit
            $this->queueProgress(85);
            if ($next = $this->findNextUrl($crawler)) {
                if (($this->processedPages + 1) < $max) {
                    dispatch(new BackfillSourceJob(
                        $this->source,
                        $this->page + 1,
                        $this->processedPages + 1
                    ))->onQueue($this->queue ?? null);
                    $this->queueData(['queued_next_page' => $this->page + 1]);
                }
            }

            $this->queueProgress(100);
        });
    }

    protected function resolveCurrentPageUrl(): ?string
    {
        return match ($this->source->paging_mode) {
            'template' => $this->buildTemplateUrl(),
            'selector' => $this->page === 2 ? $this->source->url : $this->buildSelectorChainUrl(),
            default    => null
        };
    }

    protected function buildTemplateUrl(): ?string
    {
        if (!$this->source->page_url_template) return null;
        return str_replace('{page}', (string)$this->page, $this->source->page_url_template);
    }

    protected function buildSelectorChainUrl(): ?string
    {
        if (!$this->source->next_link_selector) return null;

        $current = $this->source->url;
        for ($i=2; $i <= $this->page; $i++) {
            $res = Http::get($current);
            if (!$res->ok()) return null;
            $crawler = new Crawler($res->body());
            $node = $crawler->filter($this->source->next_link_selector);
            if (!$node->count()) return null;
            $href = $node->first()->attr('href');
            if (!$href) return null;
            $current = $this->absolutize($current, $href);
        }
        return $current;
    }

    protected function findNextUrl(Crawler $crawler): ?string
    {
        if ($this->source->paging_mode === 'template') {
            return ($this->processedPages + 1) < max(1,$this->source->backfill_max_pages)
                ? $this->buildTemplateUrl()
                : null;
        }
        if ($this->source->paging_mode === 'selector' && $this->source->next_link_selector) {
            $node = $crawler->filter($this->source->next_link_selector);
            if ($node->count()) {
                $href = $node->first()->attr('href');
                return $this->absolutize($this->source->url, $href);
            }
        }
        return null;
    }

    protected function absolutize(string $base, string $href): string
    {
        if (str_starts_with($href, 'http://') || str_starts_with($href, 'https://')) return $href;
        $parts = parse_url($base);
        $root  = "{$parts['scheme']}://{$parts['host']}";
        if (isset($parts['port'])) $root .= ":{$parts['port']}";
        if (str_starts_with($href, '/')) return $root.$href;
        $path = rtrim(dirname($parts['path'] ?? '/'), '/');
        return $root.$path.'/'.$href;
    }
}
