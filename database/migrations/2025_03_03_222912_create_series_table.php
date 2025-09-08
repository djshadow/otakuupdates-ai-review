<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('series', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->string('title'); // Use this as series title (or series_name)
            $table->text('description')->nullable();
            $table->text('associated_names')->nullable();
            $table->string('type'); // e.g. novel, manga, anime, drama
            $table->decimal('rating', 3, 1)->default(0.0);
            $table->json('image')->nullable();
            $table->json('image_gallery')->nullable();
            $table->date('release_date')->nullable();

            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('series');
    }
};
