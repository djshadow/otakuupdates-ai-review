<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $t) {
            // Add progress if missing
            if (!Schema::hasColumn('reviews', 'progress')) {
                $t->string('progress', 50)->nullable()->after('rating');
            }
            // Add body if missing (use longText to be generous)
            if (!Schema::hasColumn('reviews', 'body')) {
                $t->longText('body')->nullable()->after('progress');
            }
        });

        // If legacy 'content' exists but 'body' is empty, copy it over
        if (Schema::hasColumn('reviews', 'content') && Schema::hasColumn('reviews', 'body')) {
            DB::table('reviews')
                ->whereNull('body')
                ->whereNotNull('content')
                ->update(['body' => DB::raw('content')]);

            // Optional: drop legacy column to avoid future confusion
            Schema::table('reviews', function (Blueprint $t) {
                $t->dropColumn('content');
            });
        }
    }

    public function down(): void
    {
        // If you had content before, you could re-create it, but usually no need.
        Schema::table('reviews', function (Blueprint $t) {
            if (Schema::hasColumn('reviews', 'body')) {
                $t->dropColumn('body');
            }
            if (Schema::hasColumn('reviews', 'progress')) {
                $t->dropColumn('progress');
            }
        });
    }
};
