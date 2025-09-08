<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('feed_sources', function (Blueprint $table) {
            if (!Schema::hasColumn('feed_sources', 'target')) {
                $table->enum('target', ['releases','series'])->default('releases')->after('kind');
            }
        });
    }

    public function down(): void
    {
        Schema::table('feed_sources', function (Blueprint $table) {
            if (Schema::hasColumn('feed_sources', 'target')) {
                $table->dropColumn('target');
            }
        });
    }
};
