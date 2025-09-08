<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('chapters', function (Blueprint $t) {
            // Add url_hash used for uniqueness; keep original url TEXT intact.
            if (!Schema::hasColumn('chapters', 'url_hash')) {
                $t->char('url_hash', 40)->nullable()->after('url');
            }
        });

        // Backfill url_hash from existing rows
        DB::table('chapters')->whereNotNull('url')->orderBy('id')->chunkById(500, function ($rows) {
            foreach ($rows as $r) {
                DB::table('chapters')
                    ->where('id', $r->id)
                    ->update(['url_hash' => sha1((string)$r->url)]);
            }
        });

        Schema::table('chapters', function (Blueprint $t) {
            // Safe unique across (series_id, url_hash). Multiple NULL url_hash are allowed by MySQL.
            $t->unique(['series_id', 'url_hash'], 'chapters_series_urlhash_unique');

            // Fallback unique if URL missing: (series_id, title, date)
            // (title and date together should be sufficiently unique for “no URL” sources)
            $t->unique(['series_id', 'title', 'date'], 'chapters_series_title_date_unique');
        });
    }

    public function down(): void
    {
        Schema::table('chapters', function (Blueprint $t) {
            $t->dropUnique('chapters_series_urlhash_unique');
            $t->dropUnique('chapters_series_title_date_unique');
            $t->dropColumn('url_hash');
        });
    }
};
