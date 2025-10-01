<?php

namespace App\Observers;

use App\Jobs\RecomputeSeriesMetrics;
use App\Models\Review;

class ReviewObserver
{
    public function created(Review $r): void
    {
        RecomputeSeriesMetrics::dispatch($r->series_id);
    }
    public function updated(Review $r): void
    {
        RecomputeSeriesMetrics::dispatch($r->series_id);
    }
    public function deleted(Review $r): void
    {
        RecomputeSeriesMetrics::dispatch($r->series_id);
    }
}
