<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;

class SeriesController extends Controller
{
    public function index(Request $request)
    {
        $query = Series::query();

        // Only show approved to non-admin or non-owner
        // if you want everyone to see only approved ones:
        $query->where('approved', true);

        // Searching by title
        if ($search = $request->input('search')) {
            $query->where('title', 'like', "%{$search}%");
        }

        // Filter by type (novel, manga, drama, anime)
        if ($type = $request->input('type')) {
            $query->where('type', $type);
        }

        // Sorting by 'popular' using readers count
        if ($request->input('sort') === 'popular') {
            $query->withCount('readers')->orderBy('readers_count', 'desc');
        }

        // Sorting by rating using average review rating
        if ($request->input('sort') === 'rating') {
            $query->withAvg('reviews', 'rating')
                  ->orderBy('reviews_avg_rating', 'desc');
        }

        $series = $query->paginate(20);

        return Inertia::render('Series/Index', [
            'seriesList' => $series,
            'filters'    => $request->only('search', 'type', 'sort'),
        ]);
    }

    public function approve(Series $series)
    {
        // Since we're in role:admin, we can do anything
        $series->approved = true;
        $series->save();

        return back()->with('success', 'Series approved successfully!');
    }

    public function create()
    {
        return Inertia::render('Series/Create');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title'       => 'required|string|max:255',
            'type'        => 'required|in:webnovel,publishednovel,lightnovel,manga,manhwa,manhua,anime,donghua,aeni,kdrama,jdrama,cdrama',
            'description' => 'nullable|string',
            'cover_image' => 'nullable|image|max:2048',
        ]);

        $series = new Series();
        $series->user_id = Auth::id();         // store who created this
        $series->approved = false;            // requires admin approval
        $series->title = $data['title'];
        $series->type = $data['type'];
        $series->description = $data['description'] ?? null;

        if (!empty($data['cover_image'])) {
            $path = $request->file('cover_image')->store('covers', 'public');
            $series->cover_image = '/storage/' . $path;
        }

        $series->save();

        return back()->with('success', 'Series created successfully, pending approval!');
    }

    public function show(Series $series)
    {
        if (\Illuminate\Support\Facades\Auth::id() === $series->user_id) {
            $series->load(['chapters.group', 'reviews', 'genres', 'tags']);
        } else {
            $series->load(['chapters' => function($q) {
                // Remove the non-existent approved column
                $q->with('group');

                // If you have a chapters.status column instead, use:
                // $q->where('status', 'approved')->with('group');
            }]);
        }

        // Optionally, if your series has additional custom fields (associated_names, image_gallery, etc.)
        // they should be available as attributes (or via accessors).

        // Determine the user's reading list status for this series.
        $userPivotStatus = null;
        if (Auth::check()) {
            $pivot = Auth::user()
                ->readingLists()
                ->where('series_id', $series->id)
                ->first();
            if ($pivot) {
                $userPivotStatus = $pivot->pivot->status;
            }
        }

        return Inertia::render('Series/Show', [
            'series'          => $series,
            'chapters'        => $series->chapters, // Alternatively, you can rely on series.chapters
            'userPivotStatus' => $userPivotStatus,
        ]);
    }

    public function edit(Series $series)
    {
        return Inertia::render('Series/Edit', [
            'series' => $series,
        ]);
    }

    public function update(Request $request, Series $series)
    {
        $data = $request->validate([
            'title'       => 'required|max:255',
            'type'        => 'required|in:webnovel,publishednovel,lightnovel,manga,manhwa,manhua,anime,donghua,aeni,kdrama,jdrama,cdrama',
            'description' => 'nullable',
            'cover_image' => 'nullable|image|max:2048',
        ]);

        $series->title = $data['title'];
        $series->type = $data['type'];
        $series->description = $data['description'] ?? $series->description;

        if (!empty($data['cover_image'])) {
            $path = $request->file('cover_image')->store('covers', 'public');
            $series->cover_image = '/storage/' . $path;
        }

        $series->save();

        return redirect()->route('series.show', $series->id)
                         ->with('success', 'Series updated!');
    }
}
