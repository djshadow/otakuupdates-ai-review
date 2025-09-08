<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('releases', function (Blueprint $table) {
            if (!Schema::hasColumn('releases', 'approved_at')) {
                $table->timestamp('approved_at')->nullable()->after('status');
                $table->index('approved_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('releases', function (Blueprint $table) {
            if (Schema::hasColumn('releases', 'approved_at')) {
                $table->dropIndex(['approved_at']);
                $table->dropColumn('approved_at');
            }
        });
    }
};
