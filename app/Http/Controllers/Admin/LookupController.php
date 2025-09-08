<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Series;
use App\Models\Group;
use App\Models\Release;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LookupController extends Controller
{
    /**
     * Series lookup for admin filters.
     * Normalizes type by lowercasing and removing spaces/hyphens/underscores,
     * and compares against aliases (e.g., "novel" matches "webnovel", "light novel", etc.).
     */
    public function series(Request $request)
    {
        $q    = trim((string) $request->get('q', ''));
        $type = strtolower(trim((string) $request->get('content_type', '')));

        // Always use series.type in your schema
        $expr = "REPLACE(REPLACE(REPLACE(LOWER(TRIM(`type`)), ' ', ''), '-', ''), '_', '')";

        $terms     = $type ? $this->typeAliases($type) : [];
        $normTerms = array_map([$this, 'normalizeToken'], $terms);

        $rows = Series::query()
            ->select(['id', 'title', DB::raw('`type` as content_type')])
            ->when($q, fn ($qb) => $qb->where('title', 'like', "%{$q}%"))
            ->when($type, function ($qb) use ($expr, $normTerms) {
                $qb->where(function ($w) use ($expr, $normTerms) {
                    foreach ($normTerms as $t) {
                        $w->orWhereRaw("{$expr} = ?", [$t]);
                    }
                });
            })
            ->orderBy('title')
            ->limit(50)
            ->get();

        return response()->json($rows);
    }

    /**
     * Groups that have releases for a given series.
     */
    public function groupsBySeries(Request $request)
    {
        $seriesId = (int) $request->get('series_id');

        $groupIds = Release::query()
            ->where('series_id', $seriesId)
            ->whereNotNull('group_id')
            ->distinct()
            ->pluck('group_id')
            ->filter()
            ->values();

        if ($groupIds->isEmpty()) {
            return response()->json([]);
        }

        $rows = Group::query()
            ->select('id', 'name')
            ->whereIn('id', $groupIds)
            ->orderBy('name')
            ->get();

        return response()->json($rows);
    }

    // ---- helpers ----

    private function normalizeToken(string $x): string
    {
        return str_replace([' ', '-', '_'], '', strtolower($x));
    }

    private function typeAliases(string $base): array
    {
        // Map coarse UI types to stored variants. Equality uses normalized tokens.
        $map = [
            'novel' => ['novel', 'webnovel', 'web novel', 'lightnovel', 'light novel', 'publishednovel', 'published novel'],
            'manga' => ['manga', 'manhwa', 'manhua'],
            'anime' => ['anime', 'donghua', 'aeni'],
            'drama' => ['drama', 'kdrama', 'jdrama', 'cdrama', 'live action', 'live-action'],
        ];
        return $map[$base] ?? [$base];
    }
}
