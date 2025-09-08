<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('feed_sources', function (Blueprint $t) {
            if (!Schema::hasColumn('feed_sources', 'last_fetched_at')) {
                $t->timestamp('last_fetched_at')->nullable()->after('rpm');
            }
        });
    }
    public function down(): void {
        Schema::table('feed_sources', function (Blueprint $t) {
            if (Schema::hasColumn('feed_sources', 'last_fetched_at')) {
                $t->dropColumn('last_fetched_at');
            }
        });
    }
};
