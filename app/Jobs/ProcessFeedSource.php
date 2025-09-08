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
    public ?int $triggeredBy;

    public function __construct(int $sourceId, ?int $triggeredBy = null)
    {
        $this->sourceId    = $sourceId;
        $this->triggeredBy = $triggeredBy;
        // $this->onQueue('feeds'); // optional
    }

    public function handle(SourceRunner $runner): void
    {
        $runner->run($this->sourceId);
    }
}
