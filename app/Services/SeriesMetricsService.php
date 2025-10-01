<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class SeriesMetricsService
{
    /**
     * Recompute and upsert metrics for a single series.
     */
    public function recompute(int $seriesId): void
    {
        // Chapters aggregate
        $ch = DB::table('chapters')
            ->selectRaw('COUNT(*) as chapters_count, MIN(created_at) as first_at, MAX(created_at) as last_at')
            ->where('series_id', $seriesId)
            ->first();

        $chaptersCount = (int) ($ch->chapters_count ?? 0);
        $firstAt       = $ch->first_at ?? null;
        $lastAt        = $ch->last_at ?? null;

        // Readers aggregate (distinct users on reading_lists)
        $readers = DB::table('reading_lists')
            ->where('series_id', $seriesId)
            ->distinct('user_id')
            ->count('user_id');

        // Reviews aggregate
        $rv = DB::table('reviews')
            ->selectRaw('COUNT(*) as cnt, AVG(rating) as avg_rating')
            ->where('series_id', $seriesId)
            ->first();

        $reviewsCount  = (int) ($rv->cnt ?? 0);
        $avgRating     = $rv->avg_rating !== null ? round((float)$rv->avg_rating, 2) : null;

        // Release frequency = average days between releases (if >1 chapter)
        $releaseFreq = null;
        if ($chaptersCount > 1 && $firstAt && $lastAt) {
            // DATEDIFF(last, first) / (chapters - 1)
            $days = (strtotime($lastAt) - strtotime($firstAt)) / 86400;
            if ($chaptersCount - 1 > 0) {
                $releaseFreq = round($days / ($chaptersCount - 1), 3);
            }
        }

        DB::table('series_metrics')->upsert([
            [
                'series_id'          => $seriesId,
                'chapters_count'     => $chaptersCount,
                'readers_count'      => (int) $readers,
                'reviews_count'      => $reviewsCount,
                'reviews_avg_rating' => $avgRating,
                'first_chapter_at'   => $firstAt,
                'last_chapter_at'    => $lastAt,
                'release_frequency'  => $releaseFreq,
                'updated_at'         => now(),
                'created_at'         => now(),
            ]
        ], ['series_id'], [
            'chapters_count','readers_count','reviews_count','reviews_avg_rating',
            'first_chapter_at','last_chapter_at','release_frequency','updated_at'
        ]);
    }
}
