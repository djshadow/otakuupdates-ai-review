<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Use SQL so we don't require doctrine/dbal for change()
        // Adjust types safely for MySQL/MariaDB.
        // If your engine isn't MySQL/MariaDB, swap for the appropriate SQL.

        // Ensure boolean columns are NOT NULL with default 0
        DB::statement("ALTER TABLE `series` MODIFY `licensed` TINYINT(1) NOT NULL DEFAULT 0");
        DB::statement("ALTER TABLE `series` MODIFY `completely_translated` TINYINT(1) NOT NULL DEFAULT 0");

        // Ensure type cannot be NULL and has a sane default
        // (won't change existing values)
        DB::statement("ALTER TABLE `series` MODIFY `type` VARCHAR(50) NOT NULL DEFAULT 'webnovel'");
    }

    public function down(): void
    {
        // Revert to nullable/no default if you prefer
        DB::statement("ALTER TABLE `series` MODIFY `licensed` TINYINT(1) NOT NULL DEFAULT 0");
        DB::statement("ALTER TABLE `series` MODIFY `completely_translated` TINYINT(1) NOT NULL DEFAULT 0");
        DB::statement("ALTER TABLE `series` MODIFY `type` VARCHAR(50) NOT NULL DEFAULT 'webnovel'");
    }
};
