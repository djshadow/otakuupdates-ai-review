<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Only create the metrics table. Do NOT add indexes to other tables here.
        if (!Schema::hasTable('series_metrics')) {
            Schema::create('series_metrics', function (Blueprint $t) {
                $t->unsignedBigInteger('series_id')->primary();

                $t->unsignedInteger('chapters_count')->default(0);
                $t->unsignedInteger('readers_count')->default(0);
                $t->unsignedInteger('reviews_count')->default(0);

                $t->decimal('reviews_avg_rating', 3, 2)->nullable();
                $t->timestamp('first_chapter_at')->nullable();
                $t->timestamp('last_chapter_at')->nullable();
                $t->decimal('release_frequency', 8, 3)->nullable(); // avg days between releases

                $t->timestamps();

                $t->foreign('series_id')
                    ->references('id')->on('series')
                    ->onDelete('cascade');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('series_metrics');
    }
};
