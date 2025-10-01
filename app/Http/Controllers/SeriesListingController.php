<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SeriesListingController extends Controller
{
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('approved', 1)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id');

        if ($title = trim((string)($request->query('title') ?? $request->query('q')))) {
            $q->where('series.title','like',"%{$title}%");
        }
        if ($type = trim((string)$request->query('type'))) {
            $q->where('series.type', $type);
        }
        if ($letter = $request->query('letter')) {
            if ($letter === '0-9') {
                $q->whereRaw('LEFT(series.title,1) REGEXP "^[0-9]"');
            } else {
                $q->whereRaw('UPPER(LEFT(series.title,1)) = ?', [strtoupper($letter)]);
            }
        }

        $q->select([
            'series.id','series.title','series.slug','series.type','series.image',
            'sm.readers_count','sm.reviews_avg_rating','sm.last_chapter_at',
        ])
        ->orderBy('series.title');

        $seriesList = $q->paginate(30)->withQueryString();
        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        return Inertia::render('Series/Listing', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type','title','q','letter'),
            'types'      => \App\Models\Series::TYPES,
            'letters'    => array_merge(['0-9'], range('A','Z')),
        ]);
    }
}
