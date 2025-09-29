<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * Class LatestSeriesController
 *
 * Provides a feed of the most recently added or updated series.  Users can
 * filter the feed by medium.  This page surfaces new content on the
 * platform, helping readers discover the latest releases across all
 * categories.
 */
class LatestSeriesController extends Controller
{
    /**
     * Display the latest series feed.
     */
    public function index(Request $request)
    {
        $query = Series::query()->where('approved', true);

        // Filter by type if provided
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        // Order by newest first (created_at descending).  We also order by
        // updated_at to show recently edited series higher.
        $query->orderByDesc('created_at')->orderByDesc('updated_at');

        $seriesList = $query
            ->select('id', 'title', 'slug', 'type', 'image', 'created_at')
            ->with(['genres:genres.id,name,slug', 'tags:tags.id,name,slug'])
            ->paginate(30)
            ->withQueryString();

        // Type options for filter
        $types = [
            'anime', 'donghua', 'aeni', 'manga', 'manhua', 'manhwa',
            'kdrama', 'jdrama', 'cdrama', 'lightnovel', 'publishednovel', 'novel',
        ];

        return Inertia::render('Series/Latest', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type'),
            'types'      => $types,
        ]);
    }
}