// database/migrations/2025_01_01_000000_update_feed_sources_for_scheduler.php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('feed_sources', function (Blueprint $table) {
            if (!Schema::hasColumn('feed_sources', 'target'))             $table->string('target')->default('releases')->index();
            if (!Schema::hasColumn('feed_sources', 'content_type'))       $table->string('content_type')->default('novel');
            if (!Schema::hasColumn('feed_sources', 'interval'))           $table->unsignedInteger('interval')->default(20);
            if (!Schema::hasColumn('feed_sources', 'rpm'))                $table->unsignedInteger('rpm')->nullable();
            if (!Schema::hasColumn('feed_sources', 'active'))             $table->boolean('active')->default(true)->index();
            if (!Schema::hasColumn('feed_sources', 'backfill'))           $table->boolean('backfill')->default(false);
            if (!Schema::hasColumn('feed_sources', 'series_id'))          $table->unsignedBigInteger('series_id')->nullable()->index();
            if (!Schema::hasColumn('feed_sources', 'group_id'))           $table->unsignedBigInteger('group_id')->nullable()->index();
            if (!Schema::hasColumn('feed_sources', 'auto_approve'))       $table->boolean('auto_approve')->default(false);
            if (!Schema::hasColumn('feed_sources', 'rules'))              $table->json('rules')->nullable();
            if (!Schema::hasColumn('feed_sources', 'selector'))           $table->string('selector')->nullable();

            if (!Schema::hasColumn('feed_sources', 'paging_mode'))        $table->string('paging_mode')->nullable(); // '', selector, template
            if (!Schema::hasColumn('feed_sources', 'next_link_selector')) $table->string('next_link_selector')->nullable();
            if (!Schema::hasColumn('feed_sources', 'page_url_template'))  $table->string('page_url_template')->nullable();
            if (!Schema::hasColumn('feed_sources', 'backfill_max_pages')) $table->unsignedInteger('backfill_max_pages')->default(1);

            if (!Schema::hasColumn('feed_sources', 'last_fetched_at'))    $table->timestamp('last_fetched_at')->nullable()->index();
        });
    }

    public function down(): void
    {
        // No-op safe down (or drop the columns if you want).
    }
};
