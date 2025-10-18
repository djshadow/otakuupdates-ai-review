<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// database/migrations/2025_10_15_000000_add_slug_to_users.php
return new class extends Migration {
    public function up() {
        Schema::table('users', function (Blueprint $t) {
            $t->string('slug')->nullable()->unique()->after('name');
        });
        // optional backfill
        DB::table('users')->whereNull('slug')->orderBy('id')->chunkById(500, function ($rows) {
            foreach ($rows as $u) {
                $base = Str::slug($u->name) ?: 'user-'.$u->id;
                $slug = $base; $i = 1;
                while (DB::table('users')->where('slug',$slug)->exists()) $slug = $base.'-'.$i++;
                DB::table('users')->where('id',$u->id)->update(['slug'=>$slug]);
            }
        });
    }
    public function down() {
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('slug'));
    }
};

