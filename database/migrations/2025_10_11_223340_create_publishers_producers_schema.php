<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Publishers
        Schema::create('original_publishers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 255)->unique();
            $table->string('slug', 255)->unique();
            $table->timestamps();
        });

        Schema::create('english_publishers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 255)->unique();
            $table->string('slug', 255)->unique();
            $table->timestamps();
        });

        // Producers
        Schema::create('original_producers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 255)->unique();
            $table->string('slug', 255)->unique();
            $table->timestamps();
        });

        Schema::create('english_producers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 255)->unique();
            $table->string('slug', 255)->unique();
            $table->timestamps();
        });

        // FK columns on series for publishers (one-to-many)
        Schema::table('series', function (Blueprint $table) {
            $table->unsignedBigInteger('original_publisher_id')->nullable()->after('completely_translated');
            $table->unsignedBigInteger('english_publisher_id')->nullable()->after('original_publisher_id');

            $table->foreign('original_publisher_id')
                ->references('id')->on('original_publishers')
                ->nullOnDelete();

            $table->foreign('english_publisher_id')
                ->references('id')->on('english_publishers')
                ->nullOnDelete();
        });

        // Producer pivots (many-to-many)
        Schema::create('original_producer_series', function (Blueprint $table) {
            $table->unsignedBigInteger('series_id');
            $table->unsignedBigInteger('original_producer_id');
            $table->primary(['series_id','original_producer_id']);
            $table->foreign('series_id')->references('id')->on('series')->cascadeOnDelete();
            $table->foreign('original_producer_id')->references('id')->on('original_producers')->cascadeOnDelete();
        });

        Schema::create('english_producer_series', function (Blueprint $table) {
            $table->unsignedBigInteger('series_id');
            $table->unsignedBigInteger('english_producer_id');
            $table->primary(['series_id','english_producer_id']);
            $table->foreign('series_id')->references('id')->on('series')->cascadeOnDelete();
            $table->foreign('english_producer_id')->references('id')->on('english_producers')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('english_producer_series');
        Schema::dropIfExists('original_producer_series');

        Schema::table('series', function (Blueprint $table) {
            if (Schema::hasColumn('series','english_publisher_id')) {
                $table->dropForeign(['english_publisher_id']);
                $table->dropColumn('english_publisher_id');
            }
            if (Schema::hasColumn('series','original_publisher_id')) {
                $table->dropForeign(['original_publisher_id']);
                $table->dropColumn('original_publisher_id');
            }
        });

        Schema::dropIfExists('english_producers');
        Schema::dropIfExists('original_producers');
        Schema::dropIfExists('english_publishers');
        Schema::dropIfExists('original_publishers');
    }
};
