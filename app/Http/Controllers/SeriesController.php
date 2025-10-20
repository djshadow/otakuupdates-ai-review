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
            ->withAvg('reviews', 'rating')     // alias: reviews_avg_rating
            ->withCount(['chapters','readers','reviews']);

        /* -------------------------------
         * Title / Contains
         * ------------------------------- */
        $title = trim((string)($request->query('title') ?? $request->query('q') ?? $request->query('contains') ?? ''));
        if ($title !== '') {
            $q->where('title', 'like', "%{$title}%");
        }

        /* -------------------------------
         * Letter filter (?letter=A or ?letter=0-9)
         * ------------------------------- */
        $letter = strtoupper((string) $request->query('letter', ''));
        if ($letter !== '') {
            if ($letter === '0-9') {
                // portable numeric start without REGEXP
                $q->where(function ($w) {
                    foreach (range(0, 9) as $d) {
                        $w->orWhere('title', 'like', "{$d}%");
                    }
                });
            } else {
                $q->where('title', 'like', "{$letter}%");
            }
        }

        /* -------------------------------
         * TYPE: multi-select (?types=a,b,...) + compat (?type= / ?st=)
         * ------------------------------- */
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

        /* -------------------------------
         * LANGUAGE (?languages=JP,KR,EN)
         * ------------------------------- */
        $languagesCsv = (string)($request->query('languages') ?? $request->query('language') ?? '');
        $languages = array_values(array_filter(array_map('trim', explode(',', $languagesCsv))));
        if ($languages) {
            $q->whereIn('language', $languages);
        }

        /* -------------------------------
         * GENRES include/exclude + AND/OR
         * ------------------------------- */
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

        /* -------------------------------
         * TAGS include/exclude + AND/OR
         * ------------------------------- */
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

        /* -------------------------------
         * SORT: accept both UI (sort_by/sort_dir) and NU (sort/dir|order)
         * ------------------------------- */
        $uiToCols = [
            'last_updated' => ['updated_at', null],
            'title'        => ['title', null],
            'rating'       => ['reviews_avg_rating', 'title'],
            'chapters'     => ['chapters_count', 'title'],
            'readers'      => ['readers_count', 'title'],
            'reviews'      => ['reviews_count', 'title'],
            'created'      => ['created_at', null],
        ];
        $uiToNu = [
            'last_updated' => 'sdate',
            'title'        => 'title',
            'rating'       => 'rate',
            'chapters'     => 'ch',
            'readers'      => 'readers',
            'reviews'      => 'reviews',
            'created'      => 'cdate',
        ];
        $nuToCols = [
            'sdate'   => ['updated_at', null],
            'title'   => ['title', null],
            'rate'    => ['reviews_avg_rating', 'title'],
            'ch'      => ['chapters_count', 'title'],
            'readers' => ['readers_count', 'title'],
            'reviews' => ['reviews_count', 'title'],
            'cdate'   => ['created_at', null],
            // back-compat
            'updated' => ['updated_at', null],
            'rating'  => ['reviews_avg_rating', 'title'],
        ];
        $nuToUi = array_flip($uiToNu);

        // direction: prefer UI key, then NU keys
        $dirFromUi = strtolower((string)$request->query('sort_dir', ''));
        $dirFromNu = strtolower((string)($request->query('order') ?? $request->query('dir') ?? ''));
        $order = in_array($dirFromUi, ['asc','desc'], true)
            ? $dirFromUi
            : (in_array($dirFromNu, ['asc','desc'], true) ? $dirFromNu : 'desc');

        // key: prefer UI key, then NU key
        $uiKey = (string)$request->query('sort_by', '');
        $nuKey = (string)$request->query('sort', '');

        if ($uiKey !== '' && isset($uiToCols[$uiKey])) {
            [$primaryCol, $secondaryCol] = $uiToCols[$uiKey];
            $chosenUi = $uiKey;
            $chosenNu = $uiToNu[$uiKey];
        } else {
            $nuKey = isset($nuToCols[$nuKey]) ? $nuKey : 'sdate';
            [$primaryCol, $secondaryCol] = $nuToCols[$nuKey];
            $chosenNu = $nuKey;
            $chosenUi = $nuToUi[$nuKey] ?? 'last_updated';
        }

        $q->orderBy($primaryCol, $order);
        if ($secondaryCol) {
            $q->orderBy($secondaryCol, 'asc');
        }

        /* -------------------------------
         * Build result
         * ------------------------------- */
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

        // A-Z + 0-9 for the UI letters bar
        $letters = array_merge(range('A','Z'), ['0-9']);

        return Inertia::render('Series/Finder', [
            'seriesList' => $seriesList,
            'filters'    => [
                'title'        => $title,
                'q'            => $title,
                'letter'       => $letter,
                'types'        => implode(',', $types),
                'type'         => $singleType,
                'languages'    => implode(',', $languages),
                'genres_logic' => $genresLogic,
                'genres_inc'   => implode(',', $genresInc),
                'genres_exc'   => implode(',', $genresExc),
                'tags_logic'   => $tagsLogic,
                'tags_inc'     => implode(',', $tagsInc),
                'tags_exc'     => implode(',', $tagsExc),

                // expose BOTH styles so the client can initialize either way
                'sort'         => $chosenNu,
                'dir'          => $order,
                'sort_by'      => $chosenUi,
                'sort_dir'     => $order,
            ],
            'genres'     => $genreOptions,
            'tags'       => $tagOptions,
            'groups'     => $groupOptions,
            'types'      => \App\Models\Series::TYPES,
            'languages'  => $languageOptions,
            'sortables'  => array_map(fn ($s) => ['label' => $s['label'], 'value' => $s['value']], $sortables),
            'letters'    => $letters,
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
            // Use the Series->readers() relation to find the current user's pivot row
            $pivot = $series->readers()->where('user_id', Auth::id())->first();
            if ($pivot && isset($pivot->pivot)) {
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
