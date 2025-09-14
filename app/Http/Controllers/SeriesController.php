<?php

namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Review;
use App\Models\ReviewLike;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class SeriesController extends Controller
{
    public function index(Request $request)
    {
        $query = Series::query();

        // Public listing: only approved
        $query->where('approved', true);

        // Search
        if ($search = $request->input('search')) {
            $query->where('title', 'like', "%{$search}%");
        }

        // Type filter
        if ($type = $request->input('type')) {
            $query->where('type', $type);
        }

        // Sort: popular (readers_count)
        if ($request->input('sort') === 'popular') {
            $query->withCount('readers')->orderBy('readers_count', 'desc');
        }

        // Sort: rating (avg review rating)
        if ($request->input('sort') === 'rating') {
            $query->withAvg('reviews', 'rating')->orderBy('reviews_avg_rating', 'desc');
        }

        $series = $query->paginate(20);

        return Inertia::render('Series/Index', [
            'seriesList' => $series,
            'filters'    => $request->only('search', 'type', 'sort'),
        ]);
    }

    public function approve(Series $series)
    {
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
        $series->user_id    = Auth::id();
        $series->approved   = false;
        $series->title      = $data['title'];
        $series->type       = $data['type'];
        $series->description= $data['description'] ?? null;

        if (!empty($data['cover_image'])) {
            $path = $request->file('cover_image')->store('covers', 'public');
            $series->cover_image = '/storage/' . $path;
        }

        $series->save();

        return back()->with('success', 'Series created successfully, pending approval!');
    }

    public function show(Series $series, Request $request)
    {
        // ---- FIX: define $sort once, always ----
        $sort = $request->query('sort', 'date'); // allowed: 'date' | 'likes'
        if (!in_array($sort, ['date', 'likes'], true)) {
            $sort = 'date';
        }

        // Load related data for the page
        $series->load([
            'chapters' => function ($q) {
                // If you have status/approved on chapters, apply here.
                $q->with('group')->latest('date');
            },
            'genres',
            'tags',
        ]);

        // Build reviews with like counts and sorting
        $reviewsQuery = Review::with(['user'])
            ->withCount('likes')
            ->where('series_id', $series->id);

        if ($sort === 'likes') {
            $reviewsQuery->orderByDesc('likes_count')->orderByDesc('created_at');
        } else {
            $reviewsQuery->orderByDesc('created_at');
        }

        $reviews = $reviewsQuery->get();

        // Mark which reviews current user liked
        $userId = Auth::id();
        $likedIds = [];
        if ($userId) {
            $likedIds = ReviewLike::where('user_id', $userId)
                ->whereIn('review_id', $reviews->pluck('id'))
                ->pluck('review_id')
                ->all();
        }

        $reviews->transform(function ($r) use ($likedIds) {
            $r->liked_by_me = in_array($r->id, $likedIds, true);
            return $r;
        });

        // viewer's existing review (if any)
    $myReview = $userId
        ? \App\Models\Review::where('series_id', $series->id)->where('user_id', $userId)->first()
        : null;

        // Attach sorted/augmented reviews onto the series relation for the frontend
        $series->setRelation('reviews', $reviews);

        // Compute & expose average rating for the header widget
        $avg = round((float) $reviews->avg('rating'), 1);
        $series->setAttribute('avg_rating', $avg);
        if (empty($series->rating)) {
            $series->setAttribute('rating', $avg);
        }

        // Reading list pivot status for this user (if any)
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

        $user = Auth::user();

        return Inertia::render('Series/Show', [
            'series'          => $series,
            'chapters'        => $series->chapters,
            'reviews'         => $reviews,     // reviews FIRST in UI, per your request
            'myReview'        => $myReview,    // if present, lock editor and show banner
            'userPivotStatus' => $userPivotStatus,
            'sort'            => $sort,
            'auth'            => ['user' => $user ? ['id' => $user->id, 'name' => $user->name] : null], // used by frontend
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
        $series->type  = $data['type'];
        $series->description = $data['description'] ?? $series->description;

        if (!empty($data['cover_image'])) {
            $path = $request->file('cover_image')->store('covers', 'public');
            $series->cover_image = '/storage/' . $path;
        }

        $series->save();

        return redirect()->route('series.show', $series->id)->with('success', 'Series updated!');
    }
}
