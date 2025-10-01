<?php
namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RecommendationController extends Controller
{
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('approved', 1)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id');

        if ($type = trim((string)$request->query('type'))) {
            $q->where('series.type', $type);
        }

        $q->where('sm.readers_count', '>', 0)
          ->select(['series.id','series.title','series.slug','series.type','series.image','sm.readers_count','sm.reviews_avg_rating'])
          ->orderByDesc('sm.readers_count')
          ->orderByDesc('sm.reviews_avg_rating')
          ->orderBy('series.title');

        $seriesList = $q->paginate(30)->withQueryString();
        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        return Inertia::render('Series/Recommendations', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type'),
            'types'      => \App\Models\Series::TYPES,
        ]);
    }
}
