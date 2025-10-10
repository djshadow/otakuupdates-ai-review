<?php

namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Genre;
use App\Models\Tag;
use App\Models\Group;
use App\Models\Review;
use App\Models\ReviewLike;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class SeriesController extends Controller
{
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('approved', true)
            ->select([
                'id','title','slug','type','image','description',
                'language','original_publisher','english_publisher',
                'created_at','updated_at',
            ])
            ->with(['genres:id,name,slug', 'tags:id,name,slug'])
            ->withAvg('reviews', 'rating')
            ->withCount(['chapters','readers','reviews']);

        // -------------------------------
        // Title / "contains"
        // -------------------------------
        $title = trim((string)($request->query('title') ?? $request->query('contains') ?? ''));
        if ($title !== '') {
            $q->where('title', 'like', "%{$title}%");
        }

        // -------------------------------
        // TYPE: multi-select (?types=a,b,...) + compat (?type= / ?st=)
        // -------------------------------
        $typesCsv = (string)($request->query('types') ?? '');
        $types = array_values(array_filter(array_map(
            fn ($t) => \App\Models\Series::normalizeType($t),
            array_map('trim', explode(',', $typesCsv))
        )));
        $singleType = \App\Models\Series::normalizeType(
            $request->query('type') ?? $request->query('st')
        );

        if ($types) {
            $q->whereIn('type', $types);
        } elseif ($singleType) {
            $q->where('type', $singleType);
        }

        // -------------------------------
        // LANGUAGE: multi-select (?languages=JP,KR,EN)
        // -------------------------------
        $languagesCsv = (string)($request->query('languages') ?? $request->query('language') ?? '');
        $languages = array_values(array_filter(array_map('trim', explode(',', $languagesCsv))));
        if ($languages) {
            $q->whereIn('language', $languages);
        }

        // -------------------------------
        // GENRES: tri-state include/exclude + AND/OR
        // Accept both: genres_logic|genre_mode, genres_inc|genres_include, genres_exc|genres_exclude
        // -------------------------------
        $genresLogic = strtolower((string)($request->query('genres_logic') ?? $request->query('genre_mode') ?? 'and'));
        $genresInc   = array_values(array_filter(array_map('trim', explode(',', (string)(
            $request->query('genres_inc') ?? $request->query('genres_include') ?? ''
        )))));
        $genresExc   = array_values(array_filter(array_map('trim', explode(',', (string)(
            $request->query('genres_exc') ?? $request->query('genres_exclude') ?? ''
        )))));

        if ($genresInc) {
            if ($genresLogic === 'and') {
                foreach ($genresInc as $slug) {
                    $q->whereHas('genres', fn($sub) => $sub->where('genres.slug', $slug));
                }
            } else {
                $q->whereHas('genres', fn($sub) => $sub->whereIn('genres.slug', $genresInc));
            }
        }
        if ($genresExc) {
            $q->whereDoesntHave('genres', fn($sub) => $sub->whereIn('genres.slug', $genresExc));
        }

        // -------------------------------
        // TAGS: tri-state include/exclude + AND/OR (same dual-key support)
        // -------------------------------
        $tagsLogic = strtolower((string)($request->query('tags_logic') ?? $request->query('tag_mode') ?? 'or'));
        $tagsInc   = array_values(array_filter(array_map('trim', explode(',', (string)(
            $request->query('tags_inc') ?? $request->query('tags_include') ?? ''
        )))));
        $tagsExc   = array_values(array_filter(array_map('trim', explode(',', (string)(
            $request->query('tags_exc') ?? $request->query('tags_exclude') ?? ''
        )))));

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

        // -------------------------------
        // SORT: NU-style keys + previous names
        // -------------------------------
        $order = strtolower((string)($request->query('order') ?? $request->query('dir') ?? 'desc'));
        $order = $order === 'asc' ? 'asc' : 'desc';

        $sortKey = (string)($request->query('sort') ?? 'sdate'); // NU default "last updated"
        $map = [
            // NU-style keys
            'sdate'   => ['updated_at', null],
            'title'   => ['title', null],
            'rate'    => ['reviews_avg_rating', 'title'],
            'ch'      => ['chapters_count', 'title'],
            'readers' => ['readers_count', 'title'],
            'reviews' => ['reviews_count', 'title'],
            'cdate'   => ['created_at', null],
            // Back-compat
            'updated' => ['updated_at', null],
            'rating'  => ['reviews_avg_rating', 'title'],
        ];
        if (!isset($map[$sortKey])) {
            $sortKey = 'sdate';
        }
        [$primaryCol, $secondaryCol] = $map[$sortKey];
        $q->orderBy($primaryCol, $order);
        if ($secondaryCol) {
            $q->orderBy($secondaryCol, 'asc');
        }

        // -------------------------------
        // Build result
        // -------------------------------
        $seriesList = $q->paginate(30)->withQueryString();
        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        // Options for UI
        $genreOptions = Genre::orderBy('name')->get(['id','name','slug']);
        $tagOptions   = Tag::orderBy('name')->get(['id','name','slug']);
        $groupOptions = Group::orderBy('name')->get(['id','name','slug']);
        $languageOptions = Series::query()
            ->whereNotNull('language')->where('language', '!=', '')
            ->select('language')->distinct()->orderBy('language')->pluck('language');

        $sortables = [
            ['label' => 'Last Updated', 'value' => 'last_updated', 'nu' => 'sdate'],
            ['label' => 'Title',        'value' => 'title',        'nu' => 'title'],
            ['label' => 'Rating',       'value' => 'rating',       'nu' => 'rate'],
            ['label' => 'Chapters',     'value' => 'chapters',     'nu' => 'ch'],
            ['label' => 'Readers',      'value' => 'readers',      'nu' => 'readers'],
            ['label' => 'Reviews',      'value' => 'reviews',      'nu' => 'reviews'],
            ['label' => 'Created',      'value' => 'created',      'nu' => 'cdate'],
        ];

        return Inertia::render('Series/Finder', [
            'seriesList' => $seriesList,
            'filters'    => [
                'title'        => $title,
                'types'        => implode(',', $types),
                'type'         => $singleType, // compat for older UI
                'languages'    => implode(',', $languages),
                'genres_logic' => $genresLogic,
                'genres_inc'   => implode(',', $genresInc),
                'genres_exc'   => implode(',', $genresExc),
                'tags_logic'   => $tagsLogic,
                'tags_inc'     => implode(',', $tagsInc),
                'tags_exc'     => implode(',', $tagsExc),
                'sort'         => $sortKey,
                'dir'          => $order,
            ],
            'genres'     => $genreOptions,
            'tags'       => $tagOptions,
            'groups'     => $groupOptions,
            'types'      => \App\Models\Series::TYPES,
            'languages'  => $languageOptions,
            'sortables'  => array_map(fn ($s) => ['label' => $s['label'], 'value' => $s['value']], $sortables),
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
            'image_url'   => 'nullable|url',
            'cover_image' => 'nullable|image|max:2048',
        ]);

        $series = new Series();
        $series->user_id     = Auth::id();
        $series->approved    = false;
        $series->title       = $data['title'];
        $series->type        = $data['type'];
        $series->description = $data['description'] ?? null;

        if ($request->filled('image_url')) {
            $series->image = (string) $request->string('image_url');
            $series->importImageIfExternal(); // download & set local path
        } elseif ($request->hasFile('cover_image')) {
            $series->image = $request->file('cover_image')->store('series', 'public');
        }

        $series->save();

        return back()->with('success', 'Series created successfully, pending approval!');
    }

    public function show(Series $series, Request $request)
    {
        $sort = $request->query('sort', 'date'); // 'date' | 'likes'
        if (!in_array($sort, ['date', 'likes'], true)) {
            $sort = 'date';
        }

        $series->load([
            'chapters' => function ($q) {
                $q->with('group')->latest('date');
            },
            'genres',
            'tags',
        ]);

        $reviewsQuery = Review::with(['user'])
            ->withCount('likes')
            ->where('series_id', $series->id);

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

        $reviews = $reviewsQuery->paginate(10)->withQueryString();

        if ($user) {
            $likedIds = ReviewLike::where('user_id', $user->id)
                ->whereIn('review_id', $reviews->pluck('id'))
                ->pluck('review_id')->all();
            foreach ($reviews as $rev) {
                $rev->liked_by_me = in_array($rev->id, $likedIds);
            }
        }

        if ($isMod) {
            $reviews->load('reports.user');
        }

        $series->setRelation('reviews', $reviews);

        $avg = round((float) $reviews->avg('rating'), 1);
        $series->setAttribute('avg_rating', $avg);
        if (empty($series->rating)) {
            $series->setAttribute('rating', $avg);
        }

        $userPivotStatus = null;
        if (Auth::check()) {
            $pivot = Auth::user()->readingLists()->where('series_id', $series->id)->first();
            if ($pivot) {
                $userPivotStatus = $pivot->pivot->status;
            }
        }

        $authUserData = $user ? [
            'id'          => $user->id,
            'name'        => $user->name,
            'isModerator' => $isMod,
        ] : null;

        return Inertia::render('Series/Show', [
            'series'          => $series,
            'chapters'        => $series->chapters,
            'reviews'         => $reviews,
            'myReview'        => $user
                ? Review::where('series_id', $series->id)->where('user_id', $user->id)->first()
                : null,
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
            'image_url'   => 'nullable|url',
            'cover_image' => 'nullable|image|max:2048',
        ]);

        $series->title       = $data['title'];
        $series->type        = $data['type'];
        $series->description = $data['description'] ?? $series->description;

        if ($request->filled('image_url')) {
            $series->image = (string) $request->string('image_url');
            $series->importImageIfExternal();
        } elseif ($request->hasFile('cover_image')) {
            $series->image = $request->file('cover_image')->store('series', 'public');
        }

        $series->save();

        return redirect()->route('series.show', $series->id)
            ->with('success', 'Series updated!');
    }
}
