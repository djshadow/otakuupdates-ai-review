<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('series', function (Blueprint $table) {
            foreach (['original_publisher','english_publisher','original_producer','english_producer'] as $col) {
                if (Schema::hasColumn('series', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }

    public function down(): void
    {
        Schema::table('series', function (Blueprint $table) {
            // re-create as nullable strings (for rollback)
            $table->string('original_publisher')->nullable();
            $table->string('english_publisher')->nullable();
            $table->string('original_producer')->nullable();
            $table->string('english_producer')->nullable();
        });
    }
};
