<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reading_lists', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('series_id');

            // We allow all possible statuses
            // (We'll rely on the UI or validation logic to pick the right ones.)
            $table->enum('status', [
                'reading',
                'plan_to_read',
                'watching',
                'plan_to_watch',
                'completed',
                'dropped'
            ])->default('reading');

            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('series_id')->references('id')->on('series')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reading_lists');
    }
};
