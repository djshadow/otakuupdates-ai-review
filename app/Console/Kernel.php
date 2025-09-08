<?php

namespace App\Console;

use App\Console\Commands\RunDueSources;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * Register artisan commands that aren't auto-discovered.
     */
    protected $commands = [
        RunDueSources::class,
    ];

    /**
     * Define your scheduled tasks.
     */
    protected function schedule(Schedule $schedule): void
    {
        // Check every minute which sources are due and run/queue them.
        $schedule->command('feeds:run-due')
            ->everyMinute()
            ->withoutOverlapping(); // prevents overlapping if a run takes > 1 min
    }

    /**
     * Register the commands for the application.
     */
    protected function commands(): void
    {
        // Load any other commands in app/Console/Commands
        $this->load(__DIR__.'/Commands');

        // Keeps Laravel's default route-based console commands (if any)
        require base_path('routes/console.php');
    }
}
