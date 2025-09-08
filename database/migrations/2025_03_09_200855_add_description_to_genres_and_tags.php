<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddDescriptionToGenresAndTags extends Migration
{
    public function up(): void
    {
        // Add description to genres table
        Schema::table('genres', function (Blueprint $table) {
            $table->text('description')->nullable()->after('slug');
        });

        // Add description to tags table
        Schema::table('tags', function (Blueprint $table) {
            $table->text('description')->nullable()->after('slug');
        });
    }

    public function down(): void
    {
        Schema::table('genres', function (Blueprint $table) {
            $table->dropColumn('description');
        });

        Schema::table('tags', function (Blueprint $table) {
            $table->dropColumn('description');
        });
    }
}
