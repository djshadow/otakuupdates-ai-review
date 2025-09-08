<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('series', function (Blueprint $table) {
            // For deduping from feeds
            if (!Schema::hasColumn('series', 'source_url')) {
                $table->string('source_url')->nullable()->after('release_date');
            }
            if (!Schema::hasColumn('series', 'source_url_hash')) {
                $table->char('source_url_hash', 40)->nullable()->index()->after('source_url');
            }

            // New metadata
            if (!Schema::hasColumn('series', 'language')) {
                $table->string('language', 64)->nullable()->after('type');
            }
            if (!Schema::hasColumn('series', 'authors')) {
                $table->json('authors')->nullable()->after('language');
            }
            if (!Schema::hasColumn('series', 'artists')) {
                $table->json('artists')->nullable()->after('authors');
            }
            if (!Schema::hasColumn('series', 'year')) {
                $table->unsignedSmallInteger('year')->nullable()->after('artists');
            }
            if (!Schema::hasColumn('series', 'status_in_coo')) {
                $table->string('status_in_coo', 64)->nullable()->after('year'); // e.g. Ongoing/Completed
            }
            if (!Schema::hasColumn('series', 'licensed')) {
                $table->boolean('licensed')->default(false)->after('status_in_coo');
            }
            if (!Schema::hasColumn('series', 'completely_translated')) {
                $table->boolean('completely_translated')->default(false)->after('licensed');
            }
            if (!Schema::hasColumn('series', 'original_publisher')) {
                $table->string('original_publisher')->nullable()->after('completely_translated');
            }
            if (!Schema::hasColumn('series', 'english_publisher')) {
                $table->string('english_publisher')->nullable()->after('original_publisher');
            }
            if (!Schema::hasColumn('series', 'original_producer')) {
                $table->string('original_producer')->nullable()->after('english_publisher');
            }
            if (!Schema::hasColumn('series', 'english_producer')) {
                $table->string('english_producer')->nullable()->after('original_producer');
            }
        });
    }

    public function down(): void
    {
        Schema::table('series', function (Blueprint $table) {
            // You can drop selectively if needed
            $cols = [
                'source_url','source_url_hash','language','authors','artists','year',
                'status_in_coo','licensed','completely_translated',
                'original_publisher','english_publisher','original_producer','english_producer',
            ];
            foreach ($cols as $c) {
                if (Schema::hasColumn('series', $c)) $table->dropColumn($c);
            }
        });
    }
};
