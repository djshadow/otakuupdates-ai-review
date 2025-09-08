<?php

// database/migrations/2025_08_01_000002_create_releases_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::create('releases', function (Blueprint $t) {
      $t->id();
      $t->foreignId('feed_source_id')->constrained('feed_sources')->cascadeOnDelete();
      $t->foreignId('series_id')->nullable()->constrained()->nullOnDelete();
      $t->foreignId('group_id')->nullable()->constrained()->nullOnDelete();
      $t->string('release_label');                       // e.g. "PMG c101"
      $t->string('url');                                 // original post url
      $t->timestamp('published_at')->nullable();
      $t->enum('status', ['pending','approved','rejected'])->default('pending');
      $t->timestamp('approved_at')->nullable();
      $t->timestamps();
      $t->unique(['feed_source_id','url']);              // de-dup per source
      $t->index(['status','published_at']);
    });
  }
  public function down(): void { Schema::dropIfExists('releases'); }
};
