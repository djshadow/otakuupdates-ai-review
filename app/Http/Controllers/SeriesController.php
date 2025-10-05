<?php

namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Genre;
use App\Models\Tag;
use App\Models\Review;
use App\Models\ReviewLike;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

/**
 * Controller for managing series CRUD actions and public listings.
 *
 * This class has been updated to correctly store uploaded cover images
 * into the Series model's `image` attribute.  The Nova configuration
 * expects the image to be stored on the `public` disk under the
 * `series/` directory, and the Series model includes an accessor
 * (`image_url`) to generate a public URL.  Previously this controller
 * wrote to a non‑existent `cover_image` attribute with a `/storage/` prefix,
 * which prevented locally uploaded images from showing on the front end.
 */
class SeriesController extends Controller
{
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('approved', true)
            ->select([
                'id','title','slug','type','image','description',
                'language','original_publisher','english_publisher',
            ])
            ->with(['genres:id,name,slug', 'tags:id,name,slug'])
            ->withAvg('reviews', 'rating')
            ->withCount(['chapters','readers','reviews']);

        // --- basic filters you already had ---
        if ($title = trim((string) $request->query('title'))) {
            $q->where('title', 'like', "%{$title}%");
        }
        if ($type = \App\Models\Series::normalizeType($request->query('type'))) {
            $q->where('type', $type);
        }

        // ---------------------------------------------------------------------
        // Genres include / exclude with AND / OR logic
        // ---------------------------------------------------------------------
        $genresLogic = strtolower((string) $request->query('genres_logic', 'and'));
        $genresInc   = array_values(array_filter(array_map('trim', explode(',', (string) $request->query('genres_inc', '')))));
        $genresExc   = array_values(array_filter(array_map('trim', explode(',', (string) $request->query('genres_exc', '')))));

        if ($genresInc) {
            if ($genresLogic === 'and') {
                // chain a whereHas for each slug (simple & performs well with indexes)
                foreach ($genresInc as $slug) {
                    $q->whereHas('genres', fn($sub) => $sub->where('genres.slug', $slug));
                }
            } else {
                // OR
                $q->whereHas('genres', fn($sub) => $sub->whereIn('genres.slug', $genresInc));
            }
        }
        if ($genresExc) {
            $q->whereDoesntHave('genres', fn($sub) => $sub->whereIn('genres.slug', $genresExc));
        }

        // ---------------------------------------------------------------------
        // Tags include / exclude with AND / OR logic
        // ---------------------------------------------------------------------
        $tagsLogic = strtolower((string) $request->query('tags_logic', 'or'));
        $tagsInc   = array_values(array_filter(array_map('trim', explode(',', (string) $request->query('tags_inc', '')))));
        $tagsExc   = array_values(array_filter(array_map('trim', explode(',', (string) $request->query('tags_exc', '')))));

        if ($tagsInc) {
            if ($tagsLogic === 'and') {
                foreach ($tagsInc as $slug) {
                    $q->whereHas('tags', fn($sub) => $sub->where('tags.slug', $slug));
                }
            } else {
                $q->whereHas('tags', fn($sub) => $sub->whereIn('tags.slug', $tagsInc));
            }
        }
        if ($tagsExc) {
            $q->whereDoesntHave('tags', fn($sub) => $sub->whereIn('tags.slug', $tagsExc));
        }

        // --- sorting similar to your earlier version (feel free to extend) ---
        $sort = (string) $request->query('sort', 'updated'); // updated|title|rating|readers
        $dir  = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';

        switch ($sort) {
            case 'title':
                $q->orderBy('title', $dir);
                break;
            case 'rating':
                $q->orderBy('reviews_avg_rating', $dir)->orderBy('title');
                break;
            case 'readers':
                $q->orderBy('readers_count', $dir)->orderBy('title');
                break;
            case 'updated':
            default:
                $q->orderByDesc('updated_at')->orderBy('title');
                break;
        }

        $seriesList = $q->paginate(30)->withQueryString();
        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        // send full lists so the UI can render searchable dropdowns / grids
        $genreOptions = Genre::orderBy('name')->get(['id','name','slug']);
        $tagOptions   = Tag::orderBy('name')->get(['id','name','slug']);

        return Inertia::render('Series/Finder', [
            'seriesList' => $seriesList,
            'filters'    => $request->only([
                'title','type',
                'genres_logic','genres_inc','genres_exc',
                'tags_logic','tags_inc','tags_exc',
                'sort','dir'
            ]),
            'genres'     => $genreOptions,
            'tags'       => $tagOptions,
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
        $series->user_id     = Auth::id();
        $series->approved    = false;
        $series->title       = $data['title'];
        $series->type        = $data['type'];
        $series->description = $data['description'] ?? null;

        // Save uploaded cover image into the Series model's `image` attribute.
        // We store only the relative path (without leading `/storage/`) so that
        // Series::getImageUrlAttribute() can generate the public URL correctly.
        if (!empty($data['cover_image'])) {
            $path = $request->file('cover_image')->store('series', 'public');
            $series->image = $path;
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
        $user     = Auth::user();
        $userRole = $user->role ?? null;
        $isMod    = $user && in_array($userRole, ['admin', 'moderator'], true);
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
                'id'         => $user->id,
                'name'       => $user->name,
                'isModerator' => $isMod,  // flag for frontend to show mod controls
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

        return Inertia::render('Series/Show', [
            'series'          => $series,
            'chapters'        => $series->chapters,
            'reviews'         => $reviews,      // reviews FIRST in UI
            'myReview'        => $myReview,     // if present, lock editor and show banner
            'userPivotStatus' => $userPivotStatus,
            'sort'            => $sort,
            'auth'            => ['user' => $authUserData],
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

        $series->title       = $data['title'];
        $series->type        = $data['type'];
        $series->description = $data['description'] ?? $series->description;

        // Update the cover image if one is provided.
        if (!empty($data['cover_image'])) {
            $path = $request->file('cover_image')->store('series', 'public');
            $series->image = $path;
        }

        $series->save();

        return redirect()->route('series.show', $series->id)
            ->with('success', 'Series updated!');
    }
}