<?php

// database/migrations/2025_08_01_000001_create_feed_sources_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::create('feed_sources', function (Blueprint $table) {
      $table->id();
      $table->string('name');
      $table->string('url');
      $table->enum('kind', ['rss','html'])->default('html');
      $table->enum('content_type', ['anime','manga','novel','drama'])->default('novel');
      $table->integer('interval')->default(20);
      $table->boolean('active')->default(true);
      $table->boolean('backfill')->default(false);
      $table->integer('rpm')->nullable();
      $table->string('selector')->nullable();      // article container
      $table->json('rules')->nullable();           // includes fields_selectors + regex rules
      $table->enum('paging_mode', ['', 'selector','template'])->default('');
      $table->string('next_link_selector')->nullable();
      $table->string('page_url_template')->nullable();
      $table->integer('backfill_max_pages')->default(5);
      $table->timestamps();
  });
  }
  public function down(): void { Schema::dropIfExists('feed_sources'); }
};
