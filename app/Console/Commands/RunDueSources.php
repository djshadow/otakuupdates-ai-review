<?php

namespace App\Console\Commands;

use App\Jobs\ProcessFeedSource;
use App\Models\FeedSource;
use Illuminate\Console\Command;

class RunDueSources extends Command
{
    protected $signature = 'feeds:run-due {--inline : Run inline instead of queueing}';
    protected $description = 'Run all active feed sources that are due based on their interval';

    public function handle(): int
    {
        $now  = now();
        $all  = FeedSource::where('active', true)->get();

        $due = $all->filter(function ($s) use ($now) {
            $minutes = max(5, (int)($s->interval ?? 20));
            return !$s->last_fetched_at || $s->last_fetched_at->lte($now->copy()->subMinutes($minutes));
        });

        if ($due->isEmpty()) {
            $this->info('No sources due.');
            return self::SUCCESS;
        }

        $inline = (bool)$this->option('inline');
        $this->info("Running {$due->count()} due source(s) ".($inline ? 'inline' : 'via queue').'…');

        $count = 0;
        foreach ($due as $src) {
            if ($inline) {
                // Inline (useful locally)
                app(\App\Services\SourceRunner::class)->run($src->id);
            } else {
                // Queue (recommended in prod)
                ProcessFeedSource::dispatch($src->id, null);
            }
            $count++;
        }

        $this->info("Dispatched/ran {$count} source(s).");
        return self::SUCCESS;
    }
}
