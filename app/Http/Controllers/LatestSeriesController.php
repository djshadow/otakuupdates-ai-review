<?php
namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

class LatestSeriesController extends Controller
{
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('approved', 1)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id');

        if ($type = trim((string)$request->query('type'))) {
            $q->where('series.type', $type);
        }

        $q->select(['series.id','series.title','series.slug','series.type','series.image','series.created_at','sm.last_chapter_at'])
          ->orderByDesc('series.created_at')
          ->orderByDesc('series.updated_at');

        $seriesList = $q->paginate(30)->withQueryString();
        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        return Inertia::render('Series/Latest', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type'),
            'types'      => \App\Models\Series::TYPES,
        ]);
    }
}
