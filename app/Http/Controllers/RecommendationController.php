<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * Class RecommendationController
 *
 * Surfaces personalised and trending recommendations.  This page
 * displays series that are currently popular among readers by counting
 * how many users have added a series to their reading lists.  The list
 * can be filtered by medium.  Series are ordered by descending
 * `readers_count` and then by average rating.  If a series has no
 * readers yet it will not appear in this list.  The intention of
 * recommendations is to highlight what other readers are enjoying.
 */
class RecommendationController extends Controller
{
    /**
     * Display a list of recommended series.
     */
    public function index(Request $request)
    {
        $query = Series::query()->where('approved', true);

        // Filter by type (medium) if provided
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        // Count how many users have this series in their reading list
        $query->withCount('readers');

        // Also compute the average rating for additional context
        $query->withAvg('reviews', 'rating');

        // Only include series with at least one reader
        $query->where('readers_count', '>', 0);

        // Order by number of readers desc, then by average rating desc, then by title
        $query->orderByDesc('readers_count');
        $query->orderByDesc('reviews_avg_rating');
        $query->orderBy('title');

        $seriesList = $query
            ->select('id', 'title', 'slug', 'type', 'image')
            ->with(['genres:genres.id,name,slug', 'tags:tags.id,name,slug'])
            ->paginate(30)
            ->withQueryString();

        $types = [
            'anime', 'donghua', 'aeni', 'manga', 'manhua', 'manhwa',
            'kdrama', 'jdrama', 'cdrama', 'lightnovel', 'publishednovel', 'novel',
        ];

        return Inertia::render('Series/Recommendations', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type'),
            'types'      => $types,
        ]);
    }
}