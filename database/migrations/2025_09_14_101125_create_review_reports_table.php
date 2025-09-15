<?php

// database/migrations/2025_xx_xx_create_review_reports_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('review_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('review_id')->constrained('reviews')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('reason', 255);
            $table->timestamps();
            $table->unique(['review_id', 'user_id']);  // each user can report a given review only once
        });
    }

    public function down(): void {
        Schema::dropIfExists('review_reports');
    }
};
