<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('series_lists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id'); // author of the list
            $table->string('title');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('series_list_series', function (Blueprint $table) {
            $table->foreignId('series_list_id')->constrained('series_lists')->cascadeOnDelete();
            $table->foreignId('series_id')->constrained('series')->cascadeOnDelete();
            $table->primary(['series_list_id', 'series_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('series_list_series');
        Schema::dropIfExists('series_lists');
    }
};
