<?php

namespace App\Http\Controllers;

use App\Models\Genre;
use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * Class GenreController
 *
 * Handles listing of all genres and showing a specific genre with its
 * associated series.  Each genre page supports filtering by medium and
 * paginated results.  Genre descriptions are displayed on the show
 * page to provide additional context.
 */
class GenreController extends Controller
{
    /**
     * Display a list of all genres with series counts.
     */
    public function index()
    {
        // Load genres with a count of associated series.  The relation
        // between Genre and Series is defined in the Genre model (belongsToMany).
        $genres = Genre::query()
            ->withCount('series')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'description']);

        return Inertia::render('Genres/Index', [
            'genres' => $genres,
        ]);
    }

    /**
     * Show a particular genre and list its series.
     */
    public function show(Request $request, $slug)
    {
        $genre = Genre::where('slug', $slug)->firstOrFail();

        $query = Series::query()->where('approved', true)
            ->whereHas('genres', function ($q) use ($genre) {
                $q->where('genres.id', $genre->id);
            });

        // Filter by type if provided
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        $query->with(['genres:genres.id,name,slug', 'tags:tags.id,name,slug']);

        // Order alphabetically by title
        $query->orderBy('title');

        $seriesList = $query
            ->select('id', 'title', 'slug', 'type', 'image')
            ->paginate(30)
            ->withQueryString();

        $types = [
            'anime', 'donghua', 'aeni', 'manga', 'manhua', 'manhwa',
            'kdrama', 'jdrama', 'cdrama', 'lightnovel', 'publishednovel', 'novel',
        ];

        return Inertia::render('Genres/Show', [
            'genre'     => $genre->only('id', 'name', 'slug', 'description'),
            'seriesList' => $seriesList,
            'filters'    => $request->only('type'),
            'types'      => $types,
        ]);
    }
}