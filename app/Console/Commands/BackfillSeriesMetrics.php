<?php

namespace App\Console\Commands;

use App\Models\Series;
use App\Services\SeriesMetricsService;
use Illuminate\Console\Command;

class BackfillSeriesMetrics extends Command
{
    protected $signature = 'series:metrics-backfill {--queue : Dispatch to queue instead of inline}';
    protected $description = 'Compute or refresh series_metrics for all series';

    public function handle(SeriesMetricsService $svc): int
    {
        $queue = (bool) $this->option('queue');

        $bar = $this->output->createProgressBar(Series::count());
        $bar->start();

        Series::select('id')->chunkById(100, function ($chunk) use ($svc, $queue, $bar) {
            foreach ($chunk as $row) {
                if ($queue) {
                    \App\Jobs\RecomputeSeriesMetrics::dispatch($row->id);
                } else {
                    $svc->recompute($row->id);
                }
                $bar->advance();
            }
        });

        $bar->finish();
        $this->newLine();
        $this->info('Done.');
        return self::SUCCESS;
    }
}
