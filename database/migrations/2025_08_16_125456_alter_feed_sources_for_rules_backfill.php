<?php

// database/migrations/2025_08_02_000003_alter_feed_sources_for_rules_backfill.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::table('feed_sources', function (Blueprint $t) {
      // Rules as JSON (regex/patterns/aliases)
      $t->json('rules')->nullable(); // { "include": "...", "exclude": "...", "title_clean": "...", "series_from_title": "...", "aliases": {"^PMG$":"Peerless Martial God"} }

      // Backfill and pagination config
      $t->enum('paging_mode', ['selector','template'])->nullable(); // how to find older pages
      $t->string('next_link_selector')->nullable();                 // CSS (when paging_mode = selector)
      $t->string('page_url_template')->nullable();                  // e.g. https://site.com/archive/page/{page}
      $t->unsignedInteger('backfill_max_pages')->default(5);

      // Optional per-host rate limit override (requests per minute)
      $t->unsignedInteger('rpm')->nullable(); // null => use global default
    });
  }
  public function down(): void {
    Schema::table('feed_sources', function (Blueprint $t) {
      $t->dropColumn(['rules','paging_mode','next_link_selector','page_url_template','backfill_max_pages','rpm']);
    });
  }
};
