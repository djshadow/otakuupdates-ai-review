<?php

namespace App\Jobs;

use App\Services\SeriesMetricsService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class RecomputeSeriesMetrics implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $seriesId;

    public function __construct(int $seriesId)
    {
        $this->seriesId = $seriesId;
    }

    public function handle(SeriesMetricsService $svc): void
    {
        $svc->recompute($this->seriesId);
    }
}
