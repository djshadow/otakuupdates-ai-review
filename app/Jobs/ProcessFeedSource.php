<?php

// app/Jobs/ProcessFeedSource.php

namespace App\Jobs;

use App\Services\SourceRunner;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class ProcessFeedSource implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $sourceId;

    public function __construct(int $sourceId)
    {
        $this->sourceId = $sourceId;
        $this->onQueue('feeds'); // optional: a dedicated queue
    }

    public function handle(SourceRunner $runner): void
    {
        $runner->run($this->sourceId);
    }
}
