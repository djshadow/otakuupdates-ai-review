<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SeriesRankingController extends Controller
{
    /**
     * Ranked view by average rating with optional type and minimums.
     * Supports: type, min_reviews, min_readers, sort/dir.
     */
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('series.approved', 1)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id');

        if ($t = Series::normalizeType($request->query('type'))) {
            $q->where('series.type', $t);
        }

        // require an average rating
        $q->whereNotNull('sm.reviews_avg_rating');

        // optional thresholds
        if (($v = $request->query('min_reviews')) !== null && $v !== '') $q->where('sm.reviews_count', '>=', (int)$v);
        if (($v = $request->query('min_readers')) !== null && $v !== '') $q->where('sm.readers_count', '>=', (int)$v);

        // sorting
        $sort = (string)$request->query('sort', 'rating');
        $dir  = strtolower((string)$request->query('dir', 'desc'));
        $dir  = in_array($dir, ['asc','desc'], true) ? $dir : 'desc';

        switch ($sort) {
            case 'readers':
                $q->orderBy('sm.readers_count', $dir)->orderBy('sm.reviews_avg_rating','desc')->orderBy('series.title');
                break;
            case 'title':
                $q->orderBy('series.title', $dir);
                break;
            default: // rating
                $q->orderBy('sm.reviews_avg_rating', $dir)->orderBy('series.title');
        }

        $q->select([
            'series.id','series.title','series.slug','series.type','series.image',
            DB::raw('sm.reviews_avg_rating'),
            DB::raw('COALESCE(sm.readers_count,0) as readers_count'),
        ]);

        $seriesList = $q
            ->with(['genres:id,name,slug','tags:id,name,slug'])
            ->paginate(30)
            ->withQueryString();

        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        return Inertia::render('Series/Ranking', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type','min_reviews','min_readers','sort','dir'),
            'types'      => Series::TYPES,
        ]);
    }
}
