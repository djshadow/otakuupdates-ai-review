<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('genres', 'slug')) {
            Schema::table('genres', function (Blueprint $table) {
                $table->string('slug')->nullable()->index()->after('name');
            });
        }

        if (!Schema::hasColumn('tags', 'slug')) {
            Schema::table('tags', function (Blueprint $table) {
                $table->string('slug')->nullable()->index()->after('name');
            });
        }

        // Backfill slugs for existing rows
        $backfill = function (string $table) {
            $rows = DB::table($table)->select('id', 'name', 'slug')->get();
            foreach ($rows as $r) {
                if ($r->slug !== null && $r->slug !== '') continue;
                $slug = Str::slug($r->name);
                if ($slug === '') $slug = 'item-'.Str::random(8);
                DB::table($table)->where('id', $r->id)->update(['slug' => $slug]);
            }
        };

        $backfill('genres');
        $backfill('tags');
    }

    public function down(): void
    {
        if (Schema::hasColumn('genres', 'slug')) {
            Schema::table('genres', function (Blueprint $table) {
                $table->dropColumn('slug');
            });
        }
        if (Schema::hasColumn('tags', 'slug')) {
            Schema::table('tags', function (Blueprint $table) {
                $table->dropColumn('slug');
            });
        }
    }
};
