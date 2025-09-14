<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $t) {
            // allow rating-only reviews
            $t->text('body')->nullable()->change();

            // progress like "v10c1" (if not already present)
            if (!Schema::hasColumn('reviews', 'progress')) {
                $t->string('progress', 50)->nullable()->after('rating');
            }
        });

        Schema::table('reviews', function (Blueprint $t) {
            // one review per user per series
            if (!collect(Schema::getIndexes('reviews'))->pluck('name')->contains('reviews_series_user_unique')) {
                $t->unique(['series_id', 'user_id'], 'reviews_series_user_unique');
            }
        });
    }

    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $t) {
            // drop unique; we won't force body non-null again to avoid data loss
            $t->dropUnique('reviews_series_user_unique');
        });
    }
};
