<?php

namespace App\Http\Controllers;

use App\Models\Tag;
use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * Class TagController
 *
 * Handles listing of all tags and displaying series associated with a
 * particular tag.  Because the Tag model does not define a direct
 * relationship to Series, counts and lookups are performed via
 * queries on the pivot table.  Each tag page supports filtering by
 * medium and paginated results.
 */
class TagController extends Controller
{
    /**
     * Display all tags with series counts.
     */
    public function index()
    {
        $tags = Tag::orderBy('name')->get(['id', 'name', 'slug', 'description']);

        // Compute series count for each tag.  Without a defined relation on
        // the Tag model we manually count using a whereHas on Series.
        $tags = $tags->map(function ($tag) {
            $count = Series::where('approved', true)
                ->whereHas('tags', function ($q) use ($tag) {
                    $q->where('tags.id', $tag->id);
                })
                ->count();
            $tag->series_count = $count;
            return $tag;
        });

        return Inertia::render('Tags/Index', [
            'tags' => $tags,
        ]);
    }

    /**
     * Show a tag and list associated series.
     */
    public function show(Request $request, $slug)
    {
        $tag = Tag::where('slug', $slug)->firstOrFail();

        $query = Series::query()->where('approved', true)
            ->whereHas('tags', function ($q) use ($tag) {
                $q->where('tags.id', $tag->id);
            });

        // Filter by type if provided
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        $query->with(['genres:genres.id,name,slug', 'tags:tags.id,name,slug']);
        $query->orderBy('title');

        $seriesList = $query
            ->select('id', 'title', 'slug', 'type', 'image')
            ->paginate(30)
            ->withQueryString();

        $types = [
            'anime', 'donghua', 'aeni', 'manga', 'manhua', 'manhwa',
            'kdrama', 'jdrama', 'cdrama', 'lightnovel', 'publishednovel', 'novel',
        ];

        return Inertia::render('Tags/Show', [
            'tag'       => $tag->only('id', 'name', 'slug', 'description'),
            'seriesList' => $seriesList,
            'filters'    => $request->only('type'),
            'types'      => $types,
        ]);
    }
}