<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('series', function (Blueprint $table) {
            if (!Schema::hasColumn('series', 'source_url')) {
                $table->string('source_url')->nullable()->after('title');
            }
            if (!Schema::hasColumn('series', 'url_hash')) {
                // 40 = sha1
                $table->string('url_hash', 40)->nullable()->unique()->after('source_url');
            }
        });
    }

    public function down(): void
    {
        Schema::table('series', function (Blueprint $table) {
            if (Schema::hasColumn('series', 'url_hash')) {
                $table->dropUnique(['url_hash']);
                $table->dropColumn('url_hash');
            }
            if (Schema::hasColumn('series', 'source_url')) {
                $table->dropColumn('source_url');
            }
        });
    }
};
