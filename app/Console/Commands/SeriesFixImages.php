<?php

namespace App\Console\Commands;

use App\Models\Series;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class SeriesFixImages extends Command
{
    protected $signature = 'series:fix-images {--limit=0 : Max rows to process} {--only-remote : Only process images starting with http(s)}';
    protected $description = 'Download/import remote cover images to local storage for existing series.';

    public function handle(): int
    {
        $limit = (int)$this->option('limit');
        $onlyRemote = (bool)$this->option('only-remote');

        $q = Series::query();
        if ($onlyRemote) {
            $q->where('image', 'REGEXP', '^https?://');
        } else {
            // include obvious placeholders
            $q->where(function ($qq) {
                $qq->where('image', 'REGEXP', '^https?://')
                   ->orWhere('image', '?')
                   ->orWhere('image', '#');
            });
        }

        $count = 0;
        $q->orderBy('id')->chunkById(100, function ($chunk) use (&$count, $limit) {
            foreach ($chunk as $s) {
                if ($limit && $count >= $limit) return false;

                $before = $s->image;
                $path = $s->importImageIfExternal();
                if ($path) {
                    $s->saveQuietly();
                    $this->info("Imported #{$s->id} {$s->title} -> {$path}");
                }
                $count++;
            }
        });

        $this->info("Done. Processed {$count} rows.");
        return 0;
    }
}
