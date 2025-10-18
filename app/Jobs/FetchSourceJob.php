<?php

namespace App\Jobs;

use App\Models\FeedSource;
use App\Models\Group;
use App\Models\Release;
use App\Services\Feeds\HtmlFetcher;
use App\Services\Feeds\RuleEngine;
use App\Services\Feeds\RssFetcher;
use App\Services\Feeds\SeriesResolver;
use App\Services\Feeds\TitleParser;
use App\Services\Feeds\TypeNormalizer;
use App\Support\HttpThrottle;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Throwable;

class FetchSourceJob extends BaseMonitoredJob
{
    /** @var int */
    public $tries = 5;

    /** @var array<int,int> progressive backoff seconds */
    public $backoff = [10, 30, 60, 120, 300];

    public function __construct(public FeedSource $source)
    {
        // Helpful metadata in the monitor row
        if (method_exists($this, 'queueData')) {
            $this->queueData([
                'source_id' => $source->id,
                'name'      => $source->name,
                'kind'      => $source->kind,
                'url'       => $source->url,
            ]);
        }
    }

    public function getQueueMonitorName(): string
    {
        return 'Fetch: ' . ($this->source->name ?? $this->source->url);
    }

    public function handle(
        RssFetcher $rss,
        HtmlFetcher $html,
        TitleParser $parser,
        SeriesResolver $resolver,
        RuleEngine $rules
    ): void {
        if (method_exists($this, 'queueProgress')) {
            $this->queueProgress(1);
        }

        $host = parse_url($this->source->url, PHP_URL_HOST) ?? 'unknown-host';
        $rpm  = (int) ($this->source->rpm ?: 60); // default 60 rpm

        HttpThrottle::forHost($host, $rpm, function () use ($rss, $html, $parser, $resolver, $rules) {
            if (method_exists($this, 'queueProgress')) {
                $this->queueProgress(10);
            }

            $items = match ($this->source->kind) {
                'rss'  => $rss->fetch($this->source->url),
                'html' => $html->fetch($this->source->url, $this->source->selector ?? 'article, .post, li'),
                default => [], // be safe if misconfigured
            };

            if (method_exists($this, 'queueData')) {
                $this->queueData(['items_count' => count($items)]);
            }
            if (method_exists($this, 'queueProgress')) {
                $this->queueProgress(30);
            }

            $contentType = TypeNormalizer::normalize($this->source->content_type);
            $host  = parse_url($this->source->url, PHP_URL_HOST) ?: null;
            $group = $host ? Group::firstOrCreate(['slug' => str($host)->slug()], ['name' => $host]) : null;

            $total     = max(1, count($items));
            $processed = 0;

            foreach ($items as $it) {
                $meta = $parser->parse($it['title'] ?? '');
                $row  = [
                    'title'  => $meta['label']  ?? ($it['title'] ?? ''),
                    'series' => $meta['series'] ?? null,
                ];

                // apply rules; skip if excluded
                $row = $rules->apply($this->source->rules, $row);
                if ($row === null) {
                    $processed++;
                    if (method_exists($this, 'queueProgress')) {
                        $this->queueProgress(30 + (int) ($processed / $total * 50)); // 30 → 80
                    }
                    continue;
                }

                // resolve series (after aliasing)
                $series = $resolver->resolve($row['series'], $contentType);

                Release::firstOrCreate(
                    ['feed_source_id' => $this->source->id, 'url' => $it['link']],
                    [
                        'series_id'     => $series?->id,
                        'group_id'      => $group?->id,
                        'release_label' => $row['title'] ?: 'Untitled',
                        'published_at'  => !empty($it['date']) ? Carbon::parse($it['date']) : now(),
                        'status'        => $series ? 'approved' : 'pending',
                        'approved_at'   => $series ? now() : null,
                    ]
                );

                $processed++;
                if (method_exists($this, 'queueProgress')) {
                    $this->queueProgress(30 + (int) ($processed / $total * 50)); // 30 → 80
                }
            }

            $this->source->update(['last_fetched_at' => now()]);
            if (method_exists($this, 'queueProgress')) {
                $this->queueProgress(90);
            }

            // enqueue backfill if enabled and HTML
            if ($this->source->backfill && $this->source->kind === 'html') {
                dispatch(new BackfillSourceJob($this->source, 2))->onQueue($this->queue ?? null);
            }

            if (method_exists($this, 'queueProgress')) {
                $this->queueProgress(100);
            }
        });
    }

    public function failed(Throwable $e): void
    {
        // Call the monitor hook only if your BaseMonitoredJob actually provides it
        if (is_callable([$this, 'queueFailed'])) {
            try {
                call_user_func([$this, 'queueFailed'], $e);
            } catch (Throwable $ignore) {}
        }

        Log::error('FetchSourceJob failed', [
            'source_id' => $this->source->id ?? null,
            'url'       => $this->source->url ?? null,
            'attempts'  => method_exists($this, 'attempts') ? $this->attempts() : null,
            'job_id'    => optional($this->job)->getJobId(),
            'error'     => $e->getMessage(),
        ]);
    }
}
