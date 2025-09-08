<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateChaptersTable extends Migration
{
    public function up(): void
    {
        Schema::create('chapters', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('series_id');
            $table->unsignedBigInteger('group_id')->nullable();

            // Basic chapter info
            $table->string('title')->nullable();

            // You currently store integer chapter numbers; we’ll respect that.
            // (If you want 12.5 etc, later we can change this to decimal(8,3).)
            $table->integer('chapter_number')->nullable();

            // You already have a `date` column; ReleasePublisher will map
            // Release.published_at (timestamp) to this as a DATE (Y-m-d).
            $table->date('date')->nullable();

            // External reading URL
            $table->text('url')->nullable();

            $table->timestamps();

            // FKs
            $table->foreign('series_id')->references('id')->on('series')->onDelete('cascade');
            $table->foreign('group_id')->references('id')->on('groups')->onDelete('set null');

            // Helpful indexes
            $table->index(['series_id', 'chapter_number']);
            $table->index(['series_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('chapters');
    }
}
