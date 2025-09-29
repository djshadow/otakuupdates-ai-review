<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * Class SeriesRankingController
 *
 * Presents a ranked view of approved series based on their average review
 * rating.  Users can optionally filter the ranking by medium (e.g. anime,
 * manga, novels, drama).  The ranking is computed by selecting the
 * average rating from the reviews relation and ordering the results
 * descending.  Series without any reviews are omitted from the ranking.
 */
class SeriesRankingController extends Controller
{
    /**
     * Display a ranked list of series.
     */
    public function index(Request $request)
    {
        $query = Series::query()->where('approved', true);

        // Filter by type (medium)
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        // Compute the average rating via the reviews relationship.  Only
        // include series that have at least one review to avoid nulls.  If
        // no minimum rating filter is specified, the average may be null; in
        // that case we exclude the series from the results by using whereNotNull.
        $query->withAvg('reviews', 'rating');
        $query->whereNotNull('reviews_avg_rating');

        // Sort by descending average rating and then by title for ties
        $query->orderByDesc('reviews_avg_rating')->orderBy('title');

        $seriesList = $query
            ->select('id', 'title', 'slug', 'type', 'image')
            ->with(['genres:genres.id,name,slug', 'tags:tags.id,name,slug'])
            ->paginate(30)
            ->withQueryString();

        // Provide the same list of types used in other pages for the filter
        $types = [
            'anime', 'donghua', 'aeni', 'manga', 'manhua', 'manhwa',
            'kdrama', 'jdrama', 'cdrama', 'lightnovel', 'publishednovel', 'novel',
        ];

        return Inertia::render('Series/Ranking', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type'),
            'types'      => $types,
        ]);
    }
}