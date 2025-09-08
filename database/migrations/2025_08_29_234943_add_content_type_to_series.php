<?php

// database/migrations/2025_08_30_000001_add_content_type_to_series.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('series', function (Blueprint $table) {
            if (!Schema::hasColumn('series', 'content_type')) {
                $table->string('content_type', 20)->nullable()->after('title'); // novel|manga|anime|drama
                $table->index('content_type');
            }
        });
    }
    public function down(): void
    {
        Schema::table('series', function (Blueprint $table) {
            if (Schema::hasColumn('series', 'content_type')) {
                $table->dropIndex(['content_type']);
                $table->dropColumn('content_type');
            }
        });
    }
};
