<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1) Ensure the column exists; if not, add it with default true.
        if (! Schema::hasColumn('series', 'approved')) {
            Schema::table('series', function (Blueprint $table) {
                $table->boolean('approved')->default(true)->index()->after('release_date');
            });
        } else {
            // 2) Backfill NULLs to true (1)
            DB::table('series')->whereNull('approved')->update(['approved' => 1]);

            // 3) Ensure default is true and column is indexed
            Schema::table('series', function (Blueprint $table) {
                $table->boolean('approved')->default(true)->index()->change();
            });
        }
    }

    public function down(): void
    {
        // If you want to keep the column but remove the default, you can relax it here.
        // (We typically don't drop the column in down() for safety.)
        Schema::table('series', function (Blueprint $table) {
            $table->boolean('approved')->default(null)->change();
        });
    }
};
