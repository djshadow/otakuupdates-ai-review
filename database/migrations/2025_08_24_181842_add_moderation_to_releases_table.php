<?php

// database/migrations/2025_08_23_000001_add_moderation_to_releases_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('releases', function (Blueprint $table) {
            // who ingested it
            if (!Schema::hasColumn('releases', 'feed_source_id')) {
                $table->foreignId('feed_source_id')
                      ->nullable()
                      ->after('group_id')
                      ->constrained('feed_sources')
                      ->nullOnDelete();
            }

            // moderation status
            if (!Schema::hasColumn('releases', 'status')) {
                $table->string('status')->default('pending')->after('release_date');
                $table->index(['status', 'created_at'], 'releases_status_created_idx');
            }
        });

        // OPTIONAL: mark existing rows as approved so your list isn't empty
        // (Skip this if you truly want old rows to show as pending.)
        if (Schema::hasColumn('releases', 'status')) {
            DB::table('releases')->whereNull('status')->orWhere('status','')->update(['status' => 'approved']);
        }
    }

    public function down(): void
    {
        Schema::table('releases', function (Blueprint $table) {
            if (Schema::hasColumn('releases', 'feed_source_id')) {
                $table->dropConstrainedForeignId('feed_source_id');
            }
            if (Schema::hasColumn('releases', 'status')) {
                $table->dropIndex('releases_status_created_idx');
                $table->dropColumn('status');
            }
        });
    }
};
