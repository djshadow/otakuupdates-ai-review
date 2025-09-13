<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Ensure "content" exists; backfill from "body" if present.
        Schema::table('reviews', function (Blueprint $table) {
            if (!Schema::hasColumn('reviews', 'content')) {
                $table->text('content')->nullable()->after('rating');
            }
            if (!Schema::hasIndex('reviews', 'reviews_series_id_index')) {
                $table->index('series_id');
            }
            if (!Schema::hasIndex('reviews', 'reviews_user_id_index')) {
                $table->index('user_id');
            }
        });

        if (Schema::hasColumn('reviews', 'body')) {
            // Backfill content from body
            DB::table('reviews')->whereNull('content')->update([
                'content' => DB::raw('body')
            ]);
            // Drop old column
            Schema::table('reviews', function (Blueprint $table) {
                $table->dropColumn('body');
            });
        }

        // Deduplicate (series_id, user_id) keeping the newest row
        $dupes = DB::table('reviews')
            ->select('series_id', 'user_id', DB::raw('COUNT(*) as c'))
            ->groupBy('series_id', 'user_id')
            ->having('c', '>', 1)
            ->get();

        foreach ($dupes as $d) {
            $ids = DB::table('reviews')
                ->where('series_id', $d->series_id)
                ->where('user_id', $d->user_id)
                ->orderByDesc('id')
                ->skip(1)
                ->take(PHP_INT_MAX)
                ->pluck('id');

            if ($ids->isNotEmpty()) {
                DB::table('reviews')->whereIn('id', $ids)->delete();
            }
        }

        // Enforce one review per user per series
        Schema::table('reviews', function (Blueprint $table) {
            $table->unique(['series_id', 'user_id'], 'reviews_series_user_unique');
        });
    }

    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            if (Schema::hasColumn('reviews', 'content') && !Schema::hasColumn('reviews', 'body')) {
                $table->text('body')->nullable()->after('rating');
            }
        });

        if (Schema::hasColumn('reviews', 'content')) {
            DB::table('reviews')->whereNull('body')->update([
                'body' => DB::raw('content')
            ]);
        }

        Schema::table('reviews', function (Blueprint $table) {
            if (Schema::hasColumn('reviews', 'content')) {
                $table->dropColumn('content');
            }
            $table->dropUnique('reviews_series_user_unique');
        });
    }
};
