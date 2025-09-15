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

        // Hide auto-hidden reviews for normal users
        $user = Auth::user();
        // Determine moderator/admin status without relying on undefined hasRole() helper.
        // If your User model uses a different approach (e.g. roles relation or is_admin flag),
        // adjust the check below accordingly.
        $userRole = $user->role ?? null;
        $isMod = $user && in_array($userRole, ['admin', 'moderator'], true);
        if (!$isMod) {
            $reviewsQuery->where('hidden', false);
        }

        if ($sort === 'likes') {
            $reviewsQuery->orderByDesc('likes_count')->orderByDesc('created_at');
        } else {
            $reviewsQuery->orderByDesc('created_at');
        }

        // Paginate the reviews (e.g. 10 per page)
        $reviews = $reviewsQuery->paginate(10)->withQueryString();  // keep sort query string during pagination

        // Mark liked_by_me for current user
        if ($user) {
            $likedIds = ReviewLike::where('user_id', $user->id)
                                ->whereIn('review_id', $reviews->pluck('id'))
                                ->pluck('review_id')->all();
            foreach ($reviews as $rev) {
                $rev->liked_by_me = in_array($rev->id, $likedIds);
            }
        }

        // If moderator, include report counts and report details
        if ($isMod) {
            $reviews->load('reports.user');
            // Alternatively: $reviewsQuery->withCount('reports') before paginate to get $rev->reports_count
        }

        // Pass data to Inertia
        $series->load([
            'chapters' => function ($q) {
                // If you have status/approved on chapters, apply here.
                $q->with('group')->latest('date');
            },
            'genres',
            'tags',
        ]);
        $avg = round((float) $reviews->avg('rating'), 1);
        $series->setAttribute('avg_rating', $avg);
        if (empty($series->rating)) {
            $series->setAttribute('rating', $avg);
        }
        $myReview = $user 
            ? Review::where('series_id', $series->id)->where('user_id', $user->id)->first() 
            : null;

        // Include an auth user info with mod flag
        $authUserData = null;
        if ($user) {
            $authUserData = [
                'id'   => $user->id,
                'name' => $user->name,
                'isModerator' => $isMod  // flag for frontend to show mod controls
            ];
        }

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
