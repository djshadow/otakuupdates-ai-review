<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1) Add temp text columns
        Schema::table('series', function (Blueprint $t) {
            if (!Schema::hasColumn('series', 'authors_csv')) {
                $t->longText('authors_csv')->nullable()->after('language');
            }
            if (!Schema::hasColumn('series', 'artists_csv')) {
                $t->longText('artists_csv')->nullable()->after('authors_csv');
            }
            if (!Schema::hasColumn('series', 'associated_names_csv')) {
                $t->longText('associated_names_csv')->nullable()->after('artists_csv');
            }
        });

        // 2) Copy + normalize JSON/arrays -> CSV strings INTO THE TEMP TEXT COLUMNS
        DB::table('series')
            ->select('id', 'authors', 'artists', 'associated_names')
            ->orderBy('id')
            ->chunkById(500, function ($rows) {
                foreach ($rows as $row) {
                    $update = [
                        'authors_csv'           => $this->toCsv($row->authors),
                        'artists_csv'           => $this->toCsv($row->artists),
                        'associated_names_csv'  => $this->toCsv($row->associated_names),
                    ];
                    DB::table('series')->where('id', $row->id)->update($update);
                }
            });

        // 3) Drop old JSON columns (if present) and rename *_csv -> original names
        //    Use raw SQL to avoid requiring doctrine/dbal.
        //    First drop columns if they exist.
        $columns = $this->listColumns('series');

        if (in_array('authors', $columns, true)) {
            DB::statement('ALTER TABLE `series` DROP COLUMN `authors`');
        }
        if (in_array('artists', $columns, true)) {
            DB::statement('ALTER TABLE `series` DROP COLUMN `artists`');
        }
        if (in_array('associated_names', $columns, true)) {
            DB::statement('ALTER TABLE `series` DROP COLUMN `associated_names`');
        }

        // 4) Rename the text columns back to the original names
        DB::statement('ALTER TABLE `series`
            CHANGE `authors_csv` `authors` LONGTEXT NULL,
            CHANGE `artists_csv` `artists` LONGTEXT NULL,
            CHANGE `associated_names_csv` `associated_names` LONGTEXT NULL
        ');
    }

    public function down(): void
    {
        // No-op: one-way conversion
    }

    /** Convert JSON/array/delimited strings into "a, b, c" or null (UTF-8 safe) */
    private function toCsv($val): ?string
    {
        if ($val === null || $val === '') return null;

        // If it's already an array (from casts), use it.
        if (is_array($val)) {
            $arr = $val;
        } else {
            $s = (string)$val;

            // Try JSON decode
            $arr = null;
            if ($s !== '' && ($s[0] === '[' || $s[0] === '{')) {
                $decoded = json_decode($s, true);
                if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                    // If associative, keep values; otherwise use list
                    $arr = array_values($decoded);
                }
            }

            // Fallback: split on common delimiters/newlines
            if ($arr === null) {
                $arr = preg_split('/[;,|]\s*|\R/u', $s) ?: [];
            }
        }

        // Clean + de-dup
        $arr = array_values(array_filter(
            array_map(fn($x) => trim((string)$x), $arr),
            fn($x) => $x !== ''
        ));
        $arr = array_unique($arr);

        return $arr ? implode(', ', $arr) : null;
    }

    /** Get current column names for a table (MySQL). */
    private function listColumns(string $table): array
    {
        $names = [];
        foreach (DB::select('SHOW COLUMNS FROM `'.$table.'`') as $col) {
            $names[] = $col->Field ?? $col->field ?? null;
        }
        return array_filter($names);
    }
};
