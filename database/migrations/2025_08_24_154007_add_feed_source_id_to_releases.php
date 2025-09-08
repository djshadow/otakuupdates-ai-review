<?php

// database/migrations/xxxx_xx_xx_add_feed_source_id_to_releases.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::table('releases', function (Blueprint $table) {
      $table->foreignId('feed_source_id')->nullable()->constrained('feed_sources')->nullOnDelete();
      $table->string('status')->default('pending'); // or enum
    });
  }
  public function down(): void {
    Schema::table('releases', function (Blueprint $table) {
      $table->dropConstrainedForeignId('feed_source_id');
      $table->dropColumn('status');
    });
  }
};
