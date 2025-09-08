<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('series', function (Blueprint $table) {
            // Core / commonly used
            if (!Schema::hasColumn('series', 'rating')) {
                $table->decimal('rating', 3, 1)->default(0.0);
            }
            if (!Schema::hasColumn('series', 'release_date')) {
                $table->date('release_date')->nullable();
            }
            if (!Schema::hasColumn('series', 'approved')) {
                $table->boolean('approved')->default(false);
            }
            if (!Schema::hasColumn('series', 'slug')) {
                $table->string('slug')->nullable(); // we'll backfill below
            }

            // Extended series metadata
            if (!Schema::hasColumn('series', 'language')) {
                $table->string('language')->nullable();
            }
            if (!Schema::hasColumn('series', 'authors')) {
                $table->text('authors')->nullable();   // comma-separated or JSON by your choice
            }
            if (!Schema::hasColumn('series', 'artists')) {
                $table->text('artists')->nullable();
            }
            if (!Schema::hasColumn('series', 'year')) {
                $table->integer('year')->nullable();
            }
            if (!Schema::hasColumn('series', 'status_in_coo')) {
                $table->string('status_in_coo')->nullable();  // e.g. Ongoing, Completed
            }
            if (!Schema::hasColumn('series', 'licensed')) {
                $table->boolean('licensed')->default(false);
            }
            if (!Schema::hasColumn('series', 'completely_translated')) {
                $table->boolean('completely_translated')->default(false);
            }
            if (!Schema::hasColumn('series', 'original_publisher')) {
                $table->string('original_publisher')->nullable();
            }
            if (!Schema::hasColumn('series', 'english_publisher')) {
                $table->string('english_publisher')->nullable();
            }
            if (!Schema::hasColumn('series', 'original_producer')) {
                $table->string('original_producer')->nullable();
            }
            if (!Schema::hasColumn('series', 'english_producer')) {
                $table->string('english_producer')->nullable();
            }
            if (!Schema::hasColumn('series', 'source_url')) {
                $table->string('source_url')->nullable();
            }
        });

        // Backfill slug if needed (very simple uniqueness)
        if (Schema::hasColumn('series', 'slug')) {
            DB::table('series')
                ->whereNull('slug')
                ->orWhere('slug', '')
                ->orderBy('id')
                ->chunkById(500, function ($rows) {
                    foreach ($rows as $row) {
                        $base = Str::slug($row->title ?: 'series-'.$row->id);
                        $slug = $base;
                        $i = 2;
                        while (DB::table('series')->where('slug', $slug)->where('id', '!=', $row->id)->exists()) {
                            $slug = $base.'-'.$i++;
                        }
                        DB::table('series')->where('id', $row->id)->update(['slug' => $slug]);
                    }
                });
        }
    }

    public function down(): void
    {
        Schema::table('series', function (Blueprint $table) {
            foreach ([
                'rating','release_date','approved','slug',
                'language','authors','artists','year','status_in_coo',
                'licensed','completely_translated',
                'original_publisher','english_publisher',
                'original_producer','english_producer',
                'source_url',
            ] as $col) {
                if (Schema::hasColumn('series', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
