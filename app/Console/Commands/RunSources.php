<?php

// app/Console/Commands/RunSources.php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\FeedSource;
use App\Services\SourceRunner;

class RunSources extends Command
{
    protected $signature = 'sources:run {--id=}';
    protected $description = 'Run SourceRunner for one or all active feed sources';

    public function handle(SourceRunner $runner)
    {
        $id = $this->option('id');
        if ($id) {
            $runner->run((int)$id);
            return 0;
        }

        FeedSource::query()->where('active', 1)->orderBy('id')->chunk(50, function ($chunk) use ($runner) {
            foreach ($chunk as $src) {
                $runner->run($src->id);
            }
        });

        return 0;
    }
}
