<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use App\Jobs\FetchSourceJob;
use App\Models\FeedSource;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Poll active sources based on their interval
Schedule::call(function () {
    $now = now();
    FeedSource::where('active', true)->get()->each(function ($src) use ($now) {
        $due = !$src->last_fetched_at || $src->last_fetched_at->lt($now->clone()->subMinutes($src->interval));
        if ($due) FetchSourceJob::dispatch($src);
    });
})->everyFiveMinutes();
