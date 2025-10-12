<?php

namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Genre;
use App\Models\Tag;
use App\Models\OriginalPublisher;
use App\Models\EnglishPublisher;
use App\Models\OriginalProducer;
use App\Models\EnglishProducer;
use App\Models\Group;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SeriesFinderController extends Controller
{
    public function index(Request $request)
    {
        // ---------- read & normalize inputs ----------
        $sf = $request->query('sf'); // carry-through

        // short key for series type
        $rawType = $request->query('st', $request->query('type', $request->query('nt', '')));

        // NU-like sort keys
        $nuSort  = strtolower((string) $request->query('sort', ''));   // sdate|title|rate|ch|readers|reviews|cdate
        $nuOrder = strtolower((string) $request->query('order', ''));  // asc|desc
        $sortMap = [
            'sdate'   => 'last_updated',
            'title'   => 'title',
            'rate'    => 'rating',
            'ch'      => 'chapters',
            'readers' => 'readers',
            'reviews' => 'reviews',
            'cdate'   => 'created',
        ];
        $sortBy  = $sortMap[$nuSort] ?? (string) $request->query('sort_by', 'last_updated');
        $sortDir = in_array($nuOrder, ['asc','desc'], true)
            ? $nuOrder
            : (strtolower((string) $request->query('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc');

        // long keys still supported
        $title        = trim((string) ($request->query('title') ?? $request->query('contains') ?? ''));
        $type         = (string) $rawType;

        $languages    = $this->csvToArray($request->query('languages', ''));

        $groupsInc    = $this->csvToArray($request->query('groups_include', ''));
        $groupsExc    = $this->csvToArray($request->query('groups_exclude', ''));

        $pubOrigInc   = $this->csvToArray($request->query('publisher_original_include', ''));
        $pubOrigExc   = $this->csvToArray($request->query('publisher_original_exclude', ''));
        $pubEngInc    = $this->csvToArray($request->query('publisher_english_include', ''));
        $pubEngExc    = $this->csvToArray($request->query('publisher_english_exclude', ''));

        $genresInc    = $this->csvToArray($request->query('genres_include', ''));
        $genresExc    = $this->csvToArray($request->query('genres_exclude', ''));
        $genreMode    = strtolower((string) $request->query('genre_mode', 'and')) === 'or' ? 'or' : 'and';

        $tagsInc      = $this->csvToArray($request->query('tags_include', ''));
        $tagsExc      = $this->csvToArray($request->query('tags_exclude', ''));
        $tagMode      = strtolower((string) $request->query('tag_mode', 'or')) === 'and' ? 'and' : 'or';

        $chaptersMin  = $this->toIntOrNull($request->query('chapters_min'));
        $reviewsMin   = $this->toIntOrNull($request->query('reviews_min'));
        $ratingsMin   = $this->toIntOrNull($request->query('ratings_min'));
        $readersMin   = $this->toIntOrNull($request->query('readers_min'));
        $ratingMin    = $this->toFloatOrNull($request->query('rating_min'));
        $freqMax      = $this->toFloatOrNull($request->query('release_freq_max'));
        $firstDateMin = $this->toDateOrNull($request->query('first_release_min'));
        $lastDateMin  = $this->toDateOrNull($request->query('last_release_min'));
        // ---------- end normalize inputs ----------

        // ---------- base query ----------
        $q = Series::query()
            ->where('approved', true)
            ->filterByType($type)
            ->select('id','title','slug','type','image','description','language')
            ->with([
                'genres:genres.id,name,slug',
                'tags:tags.id,name,slug',
                'originalPublisher:id,name,slug',
                'englishPublisher:id,name,slug',
            ])
            ->withCount(['chapters','readers','reviews'])
            ->withAvg('reviews','rating')
            ->withMin('chapters','created_at') // -> chapters_min_created_at
            ->withMax('chapters','created_at'); // -> chapters_max_created_at

        // ---------- calculated fields (release frequency) ----------
        $releaseRaw = <<<SQL
        CASE
            WHEN (
                SELECT COUNT(*)
                FROM chapters
                WHERE series.id = chapters.series_id
            ) <= 1 THEN NULL
            ELSE
                DATEDIFF(
                    (SELECT MAX(c.created_at) FROM chapters c WHERE c.series_id = series.id),
                    (SELECT MIN(c2.created_at) FROM chapters c2 WHERE c2.series_id = series.id)
                ) / NULLIF(
                    (SELECT COUNT(*) FROM chapters c3 WHERE c3.series_id = series.id) - 1, 0
                )
        END
        SQL;
        $q->selectRaw("$releaseRaw AS release_frequency");

        // ---------- simple text / contains ----------
        if ($title !== '') {
            $q->where('title', 'like', "%{$title}%");
        }

        // ---------- language contains (ANY match) ----------
        if ($languages) {
            $q->where(function ($sub) use ($languages) {
                foreach ($languages as $lang) {
                    $sub->orWhere('language', 'like', "%{$lang}%");
                }
            });
        }

        // ---------- publishers (use relationships; legacy columns removed) ----------
        // helper to build name/slug match in relation scope
        $relMatch = function ($w, array $vals) {
            $w->where(function ($x) use ($vals) {
                // exact slug OR partial name
                $x->whereIn('slug', $vals);
                foreach ($vals as $v) {
                    $x->orWhere('name', 'like', "%{$v}%");
                }
            });
        };

        if ($pubOrigInc) {
            $q->whereHas('originalPublisher', fn($w) => $relMatch($w, $pubOrigInc));
        }
        if ($pubOrigExc) {
            $q->whereDoesntHave('originalPublisher', fn($w) => $relMatch($w, $pubOrigExc));
        }
        if ($pubEngInc) {
            $q->whereHas('englishPublisher', fn($w) => $relMatch($w, $pubEngInc));
        }
        if ($pubEngExc) {
            $q->whereDoesntHave('englishPublisher', fn($w) => $relMatch($w, $pubEngExc));
        }

        // ---------- groups (scanlator/producer) ----------
        if ($groupsInc) {
            $q->whereHas('groups', function ($w) use ($groupsInc) {
                $w->where(function ($x) use ($groupsInc) {
                    foreach ($groupsInc as $g) {
                        $x->orWhere('groups.slug', $g)
                          ->orWhere('groups.name', 'like', "%{$g}%");
                    }
                });
            });
        }
        if ($groupsExc) {
            $q->whereDoesntHave('groups', function ($w) use ($groupsExc) {
                $w->where(function ($x) use ($groupsExc) {
                    foreach ($groupsExc as $g) {
                        $x->orWhere('groups.slug', $g)
                          ->orWhere('groups.name', 'like', "%{$g}%");
                    }
                });
            });
        }

        // ---------- genres include/exclude with AND/OR ----------
        if ($genresInc) {
            if ($genreMode === 'and') {
                foreach ($genresInc as $slug) {
                    $q->whereHas('genres', fn($g) => $g->where('genres.slug', $slug));
                }
            } else {
                $q->whereHas('genres', fn($g) => $g->whereIn('genres.slug', $genresInc));
            }
        }
        if ($genresExc) {
            $q->whereDoesntHave('genres', fn($g) => $g->whereIn('genres.slug', $genresExc));
        }

        // ---------- tags include/exclude with AND/OR ----------
        if ($tagsInc) {
            if ($tagMode === 'and') {
                foreach ($tagsInc as $slug) {
                    $q->whereHas('tags', fn($t) => $t->where('tags.slug', $slug));
                }
            } else {
                $q->whereHas('tags', fn($t) => $t->whereIn('tags.slug', $tagsInc));
            }
        }
        if ($tagsExc) {
            $q->whereDoesntHave('tags', fn($t) => $t->whereIn('tags.slug', $tagsExc));
        }

        // ---------- numeric / date thresholds (HAVING on aggregates) ----------
        if ($chaptersMin !== null) {
            $q->having('chapters_count', '>=', $chaptersMin);
        }
        if ($reviewsMin !== null) {
            $q->having('reviews_count', '>=', $reviewsMin);
        }
        if ($ratingsMin !== null) {
            $q->withCount(['reviews as ratings_count' => fn($r) => $r->whereNotNull('rating')]);
            $q->having('ratings_count', '>=', $ratingsMin);
        }
        if ($readersMin !== null) {
            $q->having('readers_count', '>=', $readersMin);
        }
        if ($ratingMin !== null) {
            $q->having('reviews_avg_rating', '>=', $ratingMin);
        }
        if ($freqMax !== null) {
            $q->havingRaw('release_frequency <= ?', [$freqMax]);
        }
        if ($firstDateMin !== null) {
            $q->having('chapters_min_created_at', '>=', $firstDateMin);
        }
        if ($lastDateMin !== null) {
            $q->having('chapters_max_created_at', '>=', $lastDateMin);
        }

        // ---------- sorting ----------
        switch ($sortBy) {
            case 'readers':
                $q->orderBy('readers_count', $sortDir)->orderBy('title');
                break;
            case 'reviews':
                $q->orderBy('reviews_count', $sortDir)->orderBy('title');
                break;
            case 'rating':
                $q->orderBy('reviews_avg_rating', $sortDir)->orderBy('title');
                break;
            case 'chapters':
                $q->orderBy('chapters_count', $sortDir)->orderBy('title');
                break;
            case 'created':
                $q->orderBy('created_at', $sortDir);
                break;
            case 'title':
                $q->orderBy('title', $sortDir);
                break;
            case 'last_updated':
            default:
                $q->orderBy('chapters_max_created_at', $sortDir)->orderBy('title');
                break;
        }

        $seriesList = $q->paginate(30)->withQueryString();
        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        // option lists for typeaheads
        $languageOptions   = ['Chinese','Japanese','Korean','Indonesian','Filipino','Khmer','Thai','Vietnamese','Malaysian'];
        $groupOptions      = Group::orderBy('name')->get(['id','name','slug']);
        $publishersOriginal = OriginalPublisher::orderBy('name')->pluck('name')->all();
        $publishersEnglish  = EnglishPublisher::orderBy('name')->pluck('name')->all();
        $producersOriginal  = OriginalProducer::orderBy('name')->pluck('name')->all();
        $producersEnglish   = EnglishProducer::orderBy('name')->pluck('name')->all();

        return Inertia::render('Series/Finder', [
            'seriesList' => $seriesList,
            'filters' => $request->only([
                'sf','st','sort','order',
                'title','contains','type','languages','groups_include','groups_exclude',
                'publisher_original_include','publisher_original_exclude',
                'publisher_english_include','publisher_english_exclude',
                'genres_include','genres_exclude','genre_mode',
                'tags_include','tags_exclude','tag_mode',
                'chapters_min','reviews_min','ratings_min','readers_min','rating_min',
                'release_freq_max','first_release_min','last_release_min',
                'sort_by','sort_dir',
            ]),
            'types'      => \App\Models\Series::TYPES,
            'genres'     => Genre::orderBy('name')->get(['id','name','slug']),
            'tags'       => Tag::orderBy('name')->get(['id','name','slug']),
            'languages'  => $languageOptions,
            'groups'             => $groupOptions,
            'publishersOriginal' => $publishersOriginal,
            'publishersEnglish'  => $publishersEnglish,
            'producersOriginal'  => $producersOriginal,
            'producersEnglish'   => $producersEnglish,
            'readingListOptions' => ['Reading','Completed','Dropped','Plan to Read'],
            'sortables'  => [
                ['value'=>'last_updated','label'=>'Last Updated'],
                ['value'=>'readers','label'=>'Readers'],
                ['value'=>'reviews','label'=>'Reviews'],
                ['value'=>'rating','label'=>'Rating'],
                ['value'=>'chapters','label'=>'Chapters'],
                ['value'=>'title','label'=>'Title'],
                ['value'=>'created','label'=>'Created'],
            ],
        ]);
    }

    // ---------- helpers ----------
    private function csvToArray(?string $v): array
    {
        $v = trim((string) $v);
        if ($v === '') return [];
        $parts = preg_split('/[,\|]+/u', $v) ?: [];
        $parts = array_map(fn($x) => trim($x), $parts);
        $parts = array_values(array_filter(array_unique($parts)));
        return $parts;
    }

    private function toIntOrNull($v): ?int
    {
        if ($v === null || $v === '') return null;
        return (int) $v;
    }

    private function toFloatOrNull($v): ?float
    {
        if ($v === null || $v === '') return null;
        return (float) $v;
    }

    private function toDateOrNull($v): ?string
    {
        if ($v === null || trim($v) === '') return null;
        return date('Y-m-d', strtotime($v));
    }
}
