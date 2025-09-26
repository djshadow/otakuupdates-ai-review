<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up()
    {
        Schema::table('reading_lists', function (Blueprint $table) {
            // Modify the status column to include 'on_hold'
            $table->enum('status', [
                'reading', 'plan_to_read', 'watching', 'plan_to_watch',
                'on_hold', 'completed', 'dropped',
            ])->change();
        });
    }

    public function down()
    {
        // Rollback to the previous definition if needed
        Schema::table('reading_lists', function (Blueprint $table) {
            $table->enum('status', [
                'reading', 'plan_to_read', 'watching', 'plan_to_watch',
                'completed', 'dropped',
            ])->change();
        });
    }
};
