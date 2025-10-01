<?php

namespace App\Observers;

use App\Jobs\RecomputeSeriesMetrics;
use App\Models\Chapter;

class ChapterObserver
{
    public function created(Chapter $chapter): void
    {
        RecomputeSeriesMetrics::dispatch($chapter->series_id);
    }
    public function updated(Chapter $chapter): void
    {
        RecomputeSeriesMetrics::dispatch($chapter->series_id);
    }
    public function deleted(Chapter $chapter): void
    {
        RecomputeSeriesMetrics::dispatch($chapter->series_id);
    }
}
