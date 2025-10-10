<?php

namespace App\Console\Commands;

use App\Models\Series;
use Illuminate\Console\Command;

class ImportSeriesImages extends Command
{
    protected $signature = 'series:import-images {--limit=0 : Max rows to process}';
    protected $description = 'Download external Series images into local storage and update the image field.';

    public function handle(): int
    {
        $limit = (int) $this->option('limit');
        $count = 0;

        Series::where('image', 'REGEXP', '^(http|https)://')
            ->orderBy('id')
            ->chunkById(200, function ($chunk) use (&$count, $limit) {
                foreach ($chunk as $s) {
                    if ($limit && $count >= $limit) return false;
                    $old = $s->image;
                    if ($s->importImageIfExternal()) {
                        $s->saveQuietly();
                        $this->info("Imported #{$s->id}: {$old} -> {$s->image}");
                        $count++;
                    }
                }
            });

        $this->info("Done. Imported {$count} images.");
        return self::SUCCESS;
    }
}
