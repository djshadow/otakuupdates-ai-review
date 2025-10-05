<?php

namespace App\Jobs;

use App\Models\Series;
use Illuminate\Bus\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;

class UpdateSeriesMetrics implements ShouldQueue
{
    use Dispatchable, Queueable;

    public function __construct(public int $seriesId) {}

    public function handle(): void
    {
        $sid = $this->seriesId;

        $chaptersCount = DB::table('chapters')->where('series_id', $sid)->count();
        $readersCount  = DB::table('reading_lists')->where('series_id', $sid)->count();
        $reviewsCount  = DB::table('reviews')->where('series_id', $sid)->count();
        $avgRating     = DB::table('reviews')->where('series_id', $sid)->avg('rating');

        $first = DB::table('chapters')->where('series_id', $sid)->min('created_at');
        $last  = DB::table('chapters')->where('series_id', $sid)->max('created_at');

        $releaseFrequency = null;
        if ($chaptersCount > 1 && $first && $last) {
            $days = (strtotime((string)$last) - strtotime((string)$first)) / 86400;
            $releaseFrequency = $days / max(1, ($chaptersCount - 1));
        }

        DB::table('series_metrics')->updateOrInsert(
            ['series_id' => $sid],
            [
                'chapters_count'     => $chaptersCount,
                'readers_count'      => $readersCount,
                'reviews_count'      => $reviewsCount,
                'reviews_avg_rating' => $avgRating,
                'first_chapter_at'   => $first,
                'last_chapter_at'    => $last,
                'release_frequency'  => $releaseFrequency,
                'updated_at'         => now(),
                'created_at'         => now(),
            ]
        );
    }
}
