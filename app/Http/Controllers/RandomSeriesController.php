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
     * Show one random approved series on the page (like NU Random Novel).
     * Supports filters: type, genre (slug or id), tag (slug or id).
     */
    public function index(Request $request)
    {
        $typeParam  = trim((string) $request->query('type', ''));
        $genreParam = trim((string) $request->query('genre', '')); // slug or id
        $tagParam   = trim((string) $request->query('tag', ''));   // slug or id

        // Base query: approved only, with helpful aggregates
        $base = Series::query()
            ->where('approved', true)
            ->with(['genres:id,name,slug', 'tags:id,name,slug'])
            ->withAvg('reviews', 'rating')
            ->withCount('readers');

        // Helper to add flexible genre filter (slug or id)
        $applyGenre = function ($q) use ($genreParam) {
            if ($genreParam === '') return;
            $isId = ctype_digit($genreParam);
            $q->whereHas('genres', function ($sub) use ($genreParam, $isId) {
                $isId
                    ? $sub->where('genres.id', (int) $genreParam)
                    : $sub->where('genres.slug', $genreParam);
            });
        };
        // Helper to add flexible tag filter (slug or id)
        $applyTag = function ($q) use ($tagParam) {
            if ($tagParam === '') return;
            $isId = ctype_digit($tagParam);
            $q->whereHas('tags', function ($sub) use ($tagParam, $isId) {
                $isId
                    ? $sub->where('tags.id', (int) $tagParam)
                    : $sub->where('tags.slug', $tagParam);
            });
        };

        // Build the fully filtered query
        $filtered = (clone $base);
        if ($typeParam !== '') {
            $filtered->where('type', $typeParam);
        }
        $applyGenre($filtered);
        $applyTag($filtered);

        // Try in order: full filters -> relax tag/genre -> relax type -> any approved
        $explain = null;

        $series = (clone $filtered)->inRandomOrder()->first();
        if (!$series) {
            $explain = 'No match with current filters; relaxing genre/tag.';
            $semi = (clone $base);
            if ($typeParam !== '') {
                $semi->where('type', $typeParam);
            }
            $series = $semi->inRandomOrder()->first();
        }
        if (!$series) {
            $explain = 'No match for type either; showing any approved series.';
            $series = (clone $base)->inRandomOrder()->first();
        }

        if ($series) {
            $series->append('image_url');
        }

        // Provide options for nice selects on the front end
        $types = [
            'anime','donghua','aeni','manga','manhua','manhwa',
            'kdrama','jdrama','cdrama','lightnovel','publishednovel','novel',
        ];
        $genreOptions = Genre::orderBy('name')->get(['id','name','slug']);
        $tagOptions   = Tag::orderBy('name')->get(['id','name','slug']);

        return Inertia::render('Series/Random', [
            'series'  => $series, // may be null -> front-end shows friendly message
            'filters' => [
                'type'  => $typeParam,
                'genre' => $genreParam,
                'tag'   => $tagParam,
            ],
            'types'   => $types,
            'genres'  => $genreOptions,
            'tags'    => $tagOptions,
            'debug'   => $explain,
        ]);
    }
}
