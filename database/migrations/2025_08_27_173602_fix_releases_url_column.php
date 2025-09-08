<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Add url if missing
        if (!Schema::hasColumn('releases', 'url')) {
            Schema::table('releases', function (Blueprint $t) {
                $t->string('url')->nullable()->after('release_label');
            });
        }

        // Add published_at if missing (newer code uses it)
        if (!Schema::hasColumn('releases', 'published_at')) {
            Schema::table('releases', function (Blueprint $t) {
                $t->timestamp('published_at')->nullable()->after('url');
            });
        }

        // Add status if missing (your moderation UI needs it)
        if (!Schema::hasColumn('releases', 'status')) {
            Schema::table('releases', function (Blueprint $t) {
                $t->enum('status', ['pending','approved','rejected'])->default('pending')->after('published_at');
            });
        }

        // If the old 'link' column exists, backfill url from it (only where url is NULL)
        if (Schema::hasColumn('releases', 'url') && Schema::hasColumn('releases', 'link')) {
            DB::statement('UPDATE releases SET url = link WHERE url IS NULL AND link IS NOT NULL');
        }

        // Ensure unique index on (feed_source_id, url)
        try {
            Schema::table('releases', function (Blueprint $t) {
                $t->unique(['feed_source_id', 'url'], 'releases_feed_source_url_unique');
            });
        } catch (\Throwable $e) {
            // index already exists — ignore
        }
    }

    public function down(): void
    {
        // Safe down: do nothing (we won’t drop columns in case other code relies on them)
    }
};
