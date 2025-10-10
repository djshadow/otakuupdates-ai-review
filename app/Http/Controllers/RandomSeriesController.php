<?php

namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Genre;
use App\Models\Tag;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RandomSeriesController extends Controller
{
    /**
     * Random Series (NU-style) with checkbox grids + tag chips.
     *
     * Query keys (short like NU):
     *   st   : CSV of series types (multi)                e.g. "novel,lightnovel"
     *   gl   : CSV of genre slugs to INCLUDE (multi)
     *   gx   : CSV of genre slugs to EXCLUDE (multi)
     *   gm   : genre mode 'and' (default) or 'or' for include set
     *   tl   : CSV of tag slugs to INCLUDE (multi, OR)
     *   tx   : CSV of tag slugs to EXCLUDE (multi)
     *   lg   : CSV of languages (partial match, OR)
     *   ss   : CSV of statuses (partial match, OR)  (ribbons)
     *   r    : cache-buster (ignored)
     */
    public function index(Request $request)
    {
        // ---- read inputs (CSV -> array) ----
        $types      = $this->csv($request->query('st', ''));
        $genresInc  = $this->csv($request->query('gl', ''));
        $genresExc  = $this->csv($request->query('gx', ''));
        $genreMode  = strtolower((string) $request->query('gm', 'and')) === 'or' ? 'or' : 'and';
        $tagsInc    = $this->csv($request->query('tl', ''));
        $tagsExc    = $this->csv($request->query('tx', ''));
        $langs      = $this->csv($request->query('lg', ''));
        $statuses   = $this->csv($request->query('ss', ''));

        // ---- base query with aggregates we display ----
        $base = Series::query()
            ->where('approved', true)
            ->select('id','title','slug','type','image','description','language','status_in_coo')
            ->with(['genres:id,name,slug', 'tags:id,name,slug'])
            ->withCount(['readers','reviews'])
            ->withAvg('reviews','rating');

        // Types (multi)
        if (!empty($types)) {
            $base->whereIn('type', $types);
        }

        // Languages (partial OR)
        if (!empty($langs)) {
            $base->where(function ($q) use ($langs) {
                foreach ($langs as $l) {
                    $q->orWhere('language', 'like', "%{$l}%");
                }
            });
        }

        // Status ribbons (partial OR)
        if (!empty($statuses)) {
            $base->where(function ($q) use ($statuses) {
                foreach ($statuses as $s) {
                    $q->orWhere('status_in_coo', 'like', "%{$s}%");
                }
            });
        }

        // Genres include (AND/OR)
        if (!empty($genresInc)) {
            if ($genreMode === 'and') {
                foreach ($genresInc as $slug) {
                    $base->whereHas('genres', fn($g) => $g->where('genres.slug', $slug));
                }
            } else {
                $base->whereHas('genres', fn($g) => $g->whereIn('genres.slug', $genresInc));
            }
        }
        // Genres exclude (any)
        if (!empty($genresExc)) {
            $base->whereDoesntHave('genres', fn($g) => $g->whereIn('genres.slug', $genresExc));
        }

        // Tags include (OR) + exclude
        if (!empty($tagsInc)) {
            $base->whereHas('tags', fn($t) => $t->whereIn('tags.slug', $tagsInc));
        }
        if (!empty($tagsExc)) {
            $base->whereDoesntHave('tags', fn($t) => $t->whereIn('tags.slug', $tagsExc));
        }

        // ---- pick one at random via random offset (no RAND()) ----
        $count  = (clone $base)->count();
        $series = null;

        if ($count > 0) {
            $offset = random_int(0, max(0, $count - 1));
            $series = (clone $base)->skip($offset)->take(1)->first();
            if ($series) $series->append('image_url');
        }

        // Options for grids/chips
        return Inertia::render('Series/Random', [
            'series'    => $series,
            'filters'   => [
                'st' => implode(',', $types),
                'gl' => implode(',', $genresInc),
                'gx' => implode(',', $genresExc),
                'gm' => $genreMode,
                'tl' => implode(',', $tagsInc),
                'tx' => implode(',', $tagsExc),
                'lg' => implode(',', $langs),
                'ss' => implode(',', $statuses),
            ],
            'types'     => Series::TYPES,
            'genres'    => Genre::orderBy('name')->get(['id','name','slug']),
            'tags'      => Tag::orderBy('name')->get(['id','name','slug']),
            'languages' => ['Chinese','Japanese','Korean','Indonesian','Filipino','Khmer','Thai','Vietnamese','Malaysian'],
            'statuses'  => ['Completed','Ongoing','Hiatus','Dropped'],
        ]);
    }

    private function csv(?string $v): array
    {
        $v = trim((string) $v);
        if ($v === '') return [];
        $parts = preg_split('/[,\|]+/u', $v) ?: [];
        $parts = array_values(array_unique(array_filter(array_map('trim', $parts))));
        return $parts;
    }
}
