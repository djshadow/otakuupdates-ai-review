<?php

namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Genre;
use App\Models\Tag;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RandomSeriesController extends Controller
{
    /**
     * Show a single random, approved series (NU-style), with simple filters.
     * Query params:
     *   st=series type (anime|manga|manhwa|...); empty => any
     *   g = genre slug or id
     *   t = tag slug or id
     *   lang = partial match on language ("Japanese", "Korean", ...)
     *   status = optional translation status/series status text partial ("Completed", etc.)
     *   r = cache-buster (ignored)
     */
    public function index(Request $request)
    {
        $type   = trim((string) $request->query('st', ''));
        $gParam = trim((string) $request->query('g', ''));   // genre slug or id
        $tParam = trim((string) $request->query('t', ''));   // tag slug or id
        $lang   = trim((string) $request->query('lang', ''));
        $status = trim((string) $request->query('status', ''));

        // Build a filterable base (approved only)
        $base = Series::query()
            ->where('approved', true)
            ->when($type !== '', fn($q) => $q->where('type', $type))
            ->when($lang !== '', fn($q)   => $q->where('language', 'like', "%{$lang}%"))
            ->when($status !== '', fn($q) => $q->where('status_in_coo', 'like', "%{$status}%"))
            ->when($gParam !== '', function ($q) use ($gParam) {
                $isId = ctype_digit($gParam);
                $q->whereHas('genres', function ($w) use ($gParam, $isId) {
                    $isId ? $w->where('genres.id', (int) $gParam)
                          : $w->where('genres.slug', $gParam);
                });
            })
            ->when($tParam !== '', function ($q) use ($tParam) {
                $isId = ctype_digit($tParam);
                $q->whereHas('tags', function ($w) use ($tParam, $isId) {
                    $isId ? $w->where('tags.id', (int) $tParam)
                          : $w->where('tags.slug', $tParam);
                });
            })
            // eager bits we want to display
            ->with(['genres:id,name,slug', 'tags:id,name,slug'])
            // aggregates shown on the card
            ->withCount(['readers', 'reviews'])
            ->withAvg('reviews', 'rating');

        // Count candidates, pick a random offset, fetch one row
        $count = (clone $base)->count();
        $series = null;

        if ($count > 0) {
            $offset = random_int(0, max(0, $count - 1));
            $series = (clone $base)
                ->select('id','title','slug','type','image','description','language','status_in_coo')
                ->skip($offset)->take(1)->first();
            if ($series) {
                $series->append('image_url');
            }
        }

        // Dropdown data for the filter panel (Bootstrap)
        return Inertia::render('Series/Random', [
            'series'  => $series,
            'filters' => [
                'st'     => $type,
                'g'      => $gParam,
                't'      => $tParam,
                'lang'   => $lang,
                'status' => $status,
            ],
            'types'   => Series::TYPES,
            'genres'  => Genre::orderBy('name')->get(['id','name','slug']),
            'tags'    => Tag::orderBy('name')->get(['id','name','slug']),
            // language pills as you showed in the screenshot
            'languages' => ['Chinese','Japanese','Korean','Indonesian','Filipino','Khmer','Thai','Vietnamese','Malaysian'],
            'statuses'  => ['Completed','Ongoing','Hiatus','Dropped'], // tailor to your data
        ]);
    }
}
