<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $t) {
            // allow rating-only reviews
            if (!Schema::hasColumn('reviews','body')) {
                $t->longText('body')->nullable()->after('rating');
            } else {
                $t->longText('body')->nullable()->change();
            }
            // optional progress (e.g., v10c1, c129)
            if (!Schema::hasColumn('reviews','progress')) {
                $t->string('progress', 50)->nullable()->after('body');
            }
        });

        // if you had a legacy 'content' column, backfill into body once
        if (Schema::hasColumn('reviews','content') && Schema::hasColumn('reviews','body')) {
            DB::statement("UPDATE reviews SET body = COALESCE(body, content)");
        }

        // unique one-per-user-per-series
        Schema::table('reviews', function (Blueprint $t) {
            $indexes = DB::select("SHOW INDEX FROM reviews WHERE Key_name='reviews_series_user_unique'");
            if (!$indexes) {
                $t->unique(['series_id','user_id'], 'reviews_series_user_unique');
            }
        });
    }

    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $t) {
            $t->dropUnique('reviews_series_user_unique');
            // optional: $t->dropColumn(['progress']); // keep body
        });
    }
};
