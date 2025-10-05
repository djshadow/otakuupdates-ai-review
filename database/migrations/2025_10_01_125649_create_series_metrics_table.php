<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('series_metrics', function (Blueprint $table) {
            $table->unsignedBigInteger('series_id')->primary();
            $table->unsignedInteger('readers_count')->default(0);
            $table->unsignedInteger('reviews_count')->default(0);
            $table->decimal('reviews_avg', 3, 2)->nullable();
            $table->unsignedInteger('chapters_count')->default(0);
            $table->timestamp('first_chapter_at')->nullable();
            $table->timestamp('last_chapter_at')->nullable();
            $table->decimal('release_frequency', 8, 3)->nullable(); // days per release
            $table->timestamps();

            $table->foreign('series_id')->references('id')->on('series')->onDelete('cascade');
        });
    }
    public function down(): void {
        Schema::dropIfExists('series_metrics');
    }
};
