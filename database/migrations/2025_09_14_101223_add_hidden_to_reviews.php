<?php

// database/migrations/2025_xx_xx_add_hidden_to_reviews.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('reviews', function (Blueprint $table) {
            $table->boolean('hidden')->default(false)->after('body');
        });
    }
    public function down(): void {
        Schema::table('reviews', function (Blueprint $table) {
            $table->dropColumn('hidden');
        });
    }
};
