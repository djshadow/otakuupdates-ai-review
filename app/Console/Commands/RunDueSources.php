<?php

// app/Console/Commands/RunDueSources.php

namespace App\Console\Commands;

use App\Jobs\ProcessFeedSource;
use App\Models\FeedSource;
use Illuminate\Console\Command;

class RunDueSources extends Command
{
    protected $signature   = 'feeds:run-due {--inline : Run inline instead of queueing}';
    protected $description = 'Run all active feed sources that are due based on their interval';

    public function handle(): int
    {
        $now = now();
        $active = FeedSource::where('active', true)->get();

        $due = $active->filter(function ($src) use ($now) {
            $minutes = max(5, (int)($src->interval ?? 20)); // minimum 5 mins
            return !$src->last_fetched_at
                || $src->last_fetched_at->lte($now->copy()->subMinutes($minutes));
        });

        if ($due->isEmpty()) {
            $this->info('No sources due.');
            return self::SUCCESS;
        }

        $inline = (bool)$this->option('inline');
        $this->info("Running {$due->count()} due source(s) ".($inline ? 'inline' : 'via queue').'...');

        foreach ($due as $src) {
            if ($inline) {
                app(\App\Services\SourceRunner::class)->run($src->id);
            } else {
                ProcessFeedSource::dispatch($src->id);
            }
        }

        $this->info("Dispatched/ran {$due->count()} source(s).");
        return self::SUCCESS;
    }
}
