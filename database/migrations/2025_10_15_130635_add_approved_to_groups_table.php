<?php

// database/migrations/xxxx_xx_xx_xxxxxx_add_approved_to_groups_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('groups', function (Blueprint $table) {
            if (!Schema::hasColumn('groups', 'approved')) {
                $table->boolean('approved')->default(true)->index();
            }
        });
    }
    public function down(): void {
        Schema::table('groups', function (Blueprint $table) {
            if (Schema::hasColumn('groups', 'approved')) {
                $table->dropColumn('approved');
            }
        });
    }
};

