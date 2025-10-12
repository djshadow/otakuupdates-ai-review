<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        // 1) Change column type/nullable WITHOUT adding an extra (duplicate) index.
        Schema::table('tags', function (Blueprint $table) {
            // no ->index() here
            $table->string('slug', 191)->nullable()->change();
        });

        // 2) Normalize & de-dup slugs
        DB::transaction(function () {
            // Collect already-used slugs in memory to avoid collisions in one pass
            $used = [];

            DB::table('tags')->select('id', 'name', 'slug')->orderBy('id')
                ->chunkById(500, function ($rows) use (&$used) {
                    foreach ($rows as $r) {
                        $slug = trim((string)$r->slug);

                        if ($slug === '') {
                            $slug = Str::slug((string)$r->name);
                        }
                        if ($slug === '') {
                            // still empty? fallback
                            $slug = 'tag-' . $r->id;
                        }

                        // base part capped to leave room for suffix
                        $base = Str::limit($slug, 180, '');
                        $candidate = $base;
                        $i = 2;

                        // check both our in-memory set and DB for collisions
                        while (
                            isset($used[$candidate]) ||
                            DB::table('tags')->where('slug', $candidate)->where('id', '<>', $r->id)->exists()
                        ) {
                            $candidate = Str::limit($base, 180, '') . '-' . $i;
                            $i++;
                        }

                        $used[$candidate] = true;

                        if ($candidate !== $r->slug) {
                            DB::table('tags')->where('id', $r->id)->update(['slug' => $candidate]);
                        }
                    }
                });
        });

        // 3) Add UNIQUE index if it does not already exist
        if (! $this->indexExists('tags', 'tags_slug_unique')) {
            DB::statement('ALTER TABLE `tags` ADD UNIQUE `tags_slug_unique` (`slug`)');
        }
    }

    public function down(): void
    {
        // Drop the unique index if it exists (leave any regular index alone)
        if ($this->indexExists('tags', 'tags_slug_unique')) {
            DB::statement('ALTER TABLE `tags` DROP INDEX `tags_slug_unique`');
        }
    }

    private function indexExists(string $table, string $index): bool
    {
        $row = DB::selectOne(
            "SELECT COUNT(1) AS c
             FROM information_schema.statistics
             WHERE table_schema = DATABASE()
               AND table_name = ?
               AND index_name = ?",
            [$table, $index]
        );
        return (int)($row->c ?? 0) > 0;
    }
};
