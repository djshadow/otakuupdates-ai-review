<?php

namespace App\Observers;

use App\Jobs\RecomputeSeriesMetrics;
use App\Models\ReadingList;

class ReadingListObserver
{
    public function created(ReadingList $rl): void
    {
        RecomputeSeriesMetrics::dispatch($rl->series_id);
    }
    public function updated(ReadingList $rl): void
    {
        RecomputeSeriesMetrics::dispatch($rl->series_id);
    }
    public function deleted(ReadingList $rl): void
    {
        RecomputeSeriesMetrics::dispatch($rl->series_id);
    }
}
