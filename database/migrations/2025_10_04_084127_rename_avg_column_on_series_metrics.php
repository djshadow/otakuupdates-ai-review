<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('series_metrics', function (Blueprint $table) {
            if (Schema::hasColumn('series_metrics', 'reviews_avg_rating') && !Schema::hasColumn('series_metrics', 'reviews_avg')) {
                $table->renameColumn('reviews_avg_rating', 'reviews_avg');
            }
            if (Schema::hasColumn('series_metrics', 'avg_rating') && !Schema::hasColumn('series_metrics', 'reviews_avg')) {
                $table->renameColumn('avg_rating', 'reviews_avg');
            }
        });
    }
    public function down(): void
    {
        // (Optional) reverse rename if you need to
    }
};
