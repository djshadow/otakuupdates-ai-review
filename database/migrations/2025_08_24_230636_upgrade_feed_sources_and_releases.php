<?php

// database/migrations/2025_08_23_000001_upgrade_feed_sources_and_releases.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        if (Schema::hasTable('feed_sources')) {
            Schema::table('feed_sources', function (Blueprint $table) {
                if (!Schema::hasColumn('feed_sources', 'series_id')) {
                    $table->foreignId('series_id')->nullable()->constrained('series')->nullOnDelete();
                }
                if (!Schema::hasColumn('feed_sources', 'group_id')) {
                    $table->foreignId('group_id')->nullable()->constrained('groups')->nullOnDelete();
                }
                if (!Schema::hasColumn('feed_sources', 'auto_approve')) {
                    $table->boolean('auto_approve')->default(false);
                }
            });
        }

        if (Schema::hasTable('releases')) {
            Schema::table('releases', function (Blueprint $table) {
                if (!Schema::hasColumn('releases', 'feed_source_id')) {
                    $table->foreignId('feed_source_id')->nullable()->constrained('feed_sources')->nullOnDelete()->after('id');
                }
                if (!Schema::hasColumn('releases', 'external_url')) {
                    $table->text('external_url')->nullable()->after('link');
                }
                if (!Schema::hasColumn('releases', 'external_id')) {
                    $table->string('external_id', 191)->nullable()->after('external_url')->index();
                }
                // ensure status exists (you added earlier, but just in case)
                if (!Schema::hasColumn('releases', 'status')) {
                    $table->string('status', 20)->default('pending')->index();
                }
            });
        }
    }

    public function down(): void {
        Schema::table('feed_sources', function (Blueprint $table) {
            if (Schema::hasColumn('feed_sources', 'series_id')) $table->dropConstrainedForeignId('series_id');
            if (Schema::hasColumn('feed_sources', 'group_id'))  $table->dropConstrainedForeignId('group_id');
            if (Schema::hasColumn('feed_sources', 'auto_approve')) $table->dropColumn('auto_approve');
        });
        Schema::table('releases', function (Blueprint $table) {
            if (Schema::hasColumn('releases', 'feed_source_id')) $table->dropConstrainedForeignId('feed_source_id');
            if (Schema::hasColumn('releases', 'external_url'))   $table->dropColumn('external_url');
            if (Schema::hasColumn('releases', 'external_id'))    $table->dropColumn('external_id');
        });
    }
};
