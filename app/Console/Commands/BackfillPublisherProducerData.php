<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use App\Models\Series;
use App\Models\OriginalPublisher;
use App\Models\EnglishPublisher;
use App\Models\OriginalProducer;
use App\Models\EnglishProducer;

class BackfillPublisherProducerData extends Command
{
    protected $signature = 'otaku:backfill-publisher-producer';
    protected $description = 'Backfill new publisher/producer tables and link to Series from legacy text columns';

    public function handle()
    {
        $this->info('Collecting distinct names...');

        $origPubs   = [];
        $engPubs    = [];
        $origProds  = [];
        $engProds   = [];

        // Gather distinct values from legacy string columns
        Series::query()
            ->select('original_publisher','english_publisher','original_producer','english_producer')
            ->chunk(500, function ($chunk) use (&$origPubs, &$engPubs, &$origProds, &$engProds) {
                foreach ($chunk as $s) {
                    if ($s->original_publisher) {
                        $origPubs[] = trim($s->original_publisher);
                    }
                    if ($s->english_publisher) {
                        $engPubs[] = trim($s->english_publisher);
                    }
                    if ($s->original_producer) {
                        foreach (preg_split('/[;,]+/', $s->original_producer) as $n) {
                            $n = trim($n);
                            if ($n !== '') $origProds[] = $n;
                        }
                    }
                    if ($s->english_producer) {
                        foreach (preg_split('/[;,]+/', $s->english_producer) as $n) {
                            $n = trim($n);
                            if ($n !== '') $engProds[] = $n;
                        }
                    }
                }
            });

        $origPubs   = array_values(array_unique(array_filter($origPubs)));
        $engPubs    = array_values(array_unique(array_filter($engPubs)));
        $origProds  = array_values(array_unique(array_filter($origProds)));
        $engProds   = array_values(array_unique(array_filter($engProds)));

        $this->info('Seeding publishers...');
        foreach ($origPubs as $name) {
            OriginalPublisher::firstOrCreate(['name' => $name], ['slug' => Str::slug($name)]);
        }
        foreach ($engPubs as $name) {
            EnglishPublisher::firstOrCreate(['name' => $name], ['slug' => Str::slug($name)]);
        }

        $this->info('Seeding producers...');
        foreach ($origProds as $name) {
            OriginalProducer::firstOrCreate(['name' => $name], ['slug' => Str::slug($name)]);
        }
        foreach ($engProds as $name) {
            EnglishProducer::firstOrCreate(['name' => $name], ['slug' => Str::slug($name)]);
        }

        $this->info('Updating Series publisher foreign keys (bulk)...');
        // MySQL-friendly bulk update; if you use Postgres, switch to a subquery-based update.
        DB::statement("
            UPDATE series s
            LEFT JOIN original_publishers op ON op.name = s.original_publisher
            LEFT JOIN english_publishers  ep ON ep.name = s.english_publisher
            SET s.original_publisher_id = op.id,
                s.english_publisher_id  = ep.id
        ");

        $this->info('Attaching producers to Series...');
        // No withTrashed() — just iterate visible rows
        Series::query()
            ->select('id','original_producer','english_producer')
            ->orderBy('id')
            ->chunk(300, function ($chunk) {
                foreach ($chunk as $s) {
                    // Original producers
                    if ($s->original_producer) {
                        $names = array_values(array_unique(array_filter(array_map('trim',
                            preg_split('/[;,]+/', $s->original_producer)
                        ))));
                        if ($names) {
                            $ids = OriginalProducer::whereIn('name', $names)->pluck('id')->all();
                            if ($ids) $s->originalProducers()->syncWithoutDetaching($ids);
                        }
                    }
                    // English producers
                    if ($s->english_producer) {
                        $names = array_values(array_unique(array_filter(array_map('trim',
                            preg_split('/[;,]+/', $s->english_producer)
                        ))));
                        if ($names) {
                            $ids = EnglishProducer::whereIn('name', $names)->pluck('id')->all();
                            if ($ids) $s->englishProducers()->syncWithoutDetaching($ids);
                        }
                    }
                }
            });

        $this->info('Backfill complete.');
        return self::SUCCESS;
    }
}
