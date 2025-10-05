<?php

namespace App\Console\Commands;

use App\Models\Series;
use App\Models\SeriesMetric;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class RebuildSeriesMetrics extends Command
{
    protected $signature = 'series:rebuild-metrics {--chunk=500}';
    protected $description = 'Recompute series_metrics from existing chapters, reading_lists, and reviews.';

    public function handle(): int
    {
        $chunk = (int)$this->option('chunk');

        Series::query()->select('id')->orderBy('id')->chunk($chunk, function ($batch) {
            $seriesIds = $batch->pluck('id')->all();

            // Chapters aggregation
            $chap = DB::table('chapters')
                ->select('series_id',
                    DB::raw('COUNT(*) as chapters_count'),
                    DB::raw('MIN(created_at) as first_chapter_at'),
                    DB::raw('MAX(created_at) as last_chapter_at'))
                ->whereIn('series_id', $seriesIds)
                ->groupBy('series_id')
                ->get()->keyBy('series_id');

            // Readers aggregation (distinct readers per series)
            $readers = DB::table('reading_lists')
                ->select('series_id', DB::raw('COUNT(DISTINCT user_id) as readers_count'))
                ->whereIn('series_id', $seriesIds)
                ->groupBy('series_id')
                ->get()->keyBy('series_id');

            // Reviews aggregation
            $rev = DB::table('reviews')
                ->select('series_id',
                    DB::raw('COUNT(*) as reviews_count'),
                    DB::raw('AVG(rating) as reviews_avg'))
                ->whereIn('series_id', $seriesIds)
                ->groupBy('series_id')
                ->get()->keyBy('series_id');

            foreach ($seriesIds as $sid) {
                $c = $chap[$sid] ?? null;
                $r = $readers[$sid] ?? null;
                $v = $rev[$sid] ?? null;

                $chaptersCount   = $c?->chapters_count ?? 0;
                $firstAt         = $c?->first_chapter_at;
                $lastAt          = $c?->last_chapter_at;

                // release frequency: days per release across span
                $releaseFreq = null;
                if ($chaptersCount > 1 && $firstAt && $lastAt) {
                    $days = max(0, (strtotime($lastAt) - strtotime($firstAt)) / 86400);
                    $releaseFreq = ($chaptersCount > 1)
                        ? ($days / max(1, $chaptersCount - 1))
                        : null;
                }

                SeriesMetric::updateOrCreate(
                    ['series_id' => $sid],
                    [
                        'readers_count'    => $r?->readers_count ?? 0,
                        'reviews_count'    => $v?->reviews_count ?? 0,
                        'reviews_avg'      => $v?->reviews_avg,
                        'chapters_count'   => $chaptersCount,
                        'first_chapter_at' => $firstAt,
                        'last_chapter_at'  => $lastAt,
                        'release_frequency'=> $releaseFreq,
                    ]
                );
            }
        });

        $this->info('series_metrics rebuilt.');
        return Command::SUCCESS;
    }
}
