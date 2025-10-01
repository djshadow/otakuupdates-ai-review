<?php

namespace App\Providers;

use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        // Register observers
        if (class_exists(\App\Models\Chapter::class)) {
            \App\Models\Chapter::observe(\App\Observers\ChapterObserver::class);
        }
        if (class_exists(\App\Models\ReadingList::class)) {
            \App\Models\ReadingList::observe(\App\Observers\ReadingListObserver::class);
        }
        if (class_exists(\App\Models\Review::class)) {
            \App\Models\Review::observe(\App\Observers\ReviewObserver::class);
        }
    }
}
