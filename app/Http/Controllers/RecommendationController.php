<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RecommendationController extends Controller
{
    /**
     * Trending/Recommended by readers_count (then rating).
     * Supports: type, min_readers, min_rating, sort/dir.
     */
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('series.approved', 1)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id');

        if ($t = Series::normalizeType($request->query('type'))) {
            $q->where('series.type', $t);
        }

        // default threshold: at least 1 reader
        $minReaders = (int)($request->query('min_readers') ?? 1);
        $q->where('sm.readers_count', '>=', $minReaders);

        if (($v = $request->query('min_rating')) !== null && $v !== '') {
            $q->where('sm.reviews_avg_rating', '>=', (float)$v);
        }

        $sort = (string)$request->query('sort', 'readers');
        $dir  = strtolower((string)$request->query('dir', 'desc'));
        $dir  = in_array($dir, ['asc','desc'], true) ? $dir : 'desc';

        switch ($sort) {
            case 'rating':
                $q->orderBy('sm.reviews_avg_rating', $dir)->orderBy('sm.readers_count','desc')->orderBy('series.title');
                break;
            case 'title':
                $q->orderBy('series.title', $dir);
                break;
            default: // readers
                $q->orderBy('sm.readers_count', $dir)->orderBy('sm.reviews_avg_rating','desc')->orderBy('series.title');
        }

        $q->select([
            'series.id','series.title','series.slug','series.type','series.image',
            DB::raw('COALESCE(sm.readers_count,0) as readers_count'),
            DB::raw('sm.reviews_avg_rating'),
        ]);

        $seriesList = $q
            ->with(['genres:id,name,slug','tags:id,name,slug'])
            ->paginate(30)
            ->withQueryString();

        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        return Inertia::render('Series/Recommendations', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type','min_readers','min_rating','sort','dir'),
            'types'      => Series::TYPES,
        ]);
    }
}
