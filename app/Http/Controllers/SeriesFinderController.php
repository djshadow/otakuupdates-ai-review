<?php
namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SeriesFinderController extends Controller
{
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('approved', 1)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id');

        // Basic filters
        if ($title = trim((string)$request->query('title'))) {
            $q->where('series.title', 'like', "%{$title}%");
        }
        if ($type = trim((string)$request->query('type'))) {
            $q->where('series.type', $type);
        }

        // Genres (comma-separated slugs)
        if ($genres = trim((string)$request->query('genres'))) {
            $slugs = array_filter(array_map('trim', explode(',', $genres)));
            if ($slugs) {
                $q->whereExists(function ($sub) use ($slugs) {
                    $sub->from('genre_series')
                        ->join('genres', 'genres.id', '=', 'genre_series.genre_id')
                        ->whereColumn('genre_series.series_id', 'series.id')
                        ->whereIn('genres.slug', $slugs);
                });
            }
        }

        // Tags (comma-separated slugs)
        if ($tags = trim((string)$request->query('tags'))) {
            $slugs = array_filter(array_map('trim', explode(',', $tags)));
            if ($slugs) {
                $q->whereExists(function ($sub) use ($slugs) {
                    $sub->from('series_tag')
                        ->join('tags', 'tags.id', '=', 'series_tag.tag_id')
                        ->whereColumn('series_tag.series_id', 'series.id')
                        ->whereIn('tags.slug', $slugs);
                });
            }
        }

        // Min rating (use sm.reviews_avg_rating)
        if (($min = $request->query('min_rating')) !== null && $min !== '') {
            $q->where('sm.reviews_avg_rating', '>=', (float)$min);
        }

        // Sorting — support several keys
        $sort = $request->query('sort', 'relevance');
        $dir  = strtolower($request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';

        switch ($sort) {
            case 'title':
                $q->orderBy('series.title', $dir);
                break;
            case 'rating':
                $q->orderBy('sm.reviews_avg_rating', $dir)->orderBy('series.title');
                break;
            case 'readers':
                $q->orderBy('sm.readers_count', $dir)->orderBy('series.title');
                break;
            case 'last_updated':
                $q->orderBy('sm.last_chapter_at', $dir)->orderBy('series.title');
                break;
            default: // relevance (title as a safe default)
                $q->orderBy('series.title');
                break;
        }

        $q->select([
            'series.id','series.title','series.slug','series.type','series.image',
            'series.description','series.language','series.original_publisher','series.english_publisher',
            DB::raw('COALESCE(sm.chapters_count,0) as chapters_count'),
            DB::raw('COALESCE(sm.readers_count,0)  as readers_count'),
            DB::raw('COALESCE(sm.reviews_count,0)  as reviews_count'),
            DB::raw('sm.reviews_avg_rating'),
            DB::raw('sm.first_chapter_at'),
            DB::raw('sm.last_chapter_at'),
            DB::raw('sm.release_frequency'),
        ]);

        $seriesList = $q->paginate(30)->withQueryString();
        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        // You probably already load $genres/$tags elsewhere; if not, add here.
        $genresAll = \App\Models\Genre::orderBy('name')->get(['id','name','slug']);
        $tagsAll   = \App\Models\Tag::orderBy('name')->get(['id','name','slug']);

        return Inertia::render('Series/Finder', [
            'seriesList' => $seriesList,
            'filters'    => $request->only(['title','type','genres','tags','min_rating','sort','dir']),
            'genres'     => $genresAll,
            'tags'       => $tagsAll,
        ]);
    }
}
