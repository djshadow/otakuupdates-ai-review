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
            ->where('approved', true)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id')
            ->select([
                'series.id','series.title','series.slug','series.type','series.image',
                'sm.reviews_avg','sm.readers_count','sm.last_chapter_at'
            ])
            ->with(['genres:id,name,slug','tags:id,name,slug']);

        // Filters
        $title = trim((string) $request->query('title', ''));
        $type  = trim((string) $request->query('type', ''));
        $letter= $request->query('letter');

        if ($title !== '') {
            $q->where('series.title', 'like', "%{$title}%");
        }
        if ($type !== '' && $type !== 'any' && $type !== 'all') {
            $q->where('series.type', $type);
        }
        if ($letter) {
            if ($letter === '0-9') {
                $q->whereRaw('LEFT(series.title,1) REGEXP "^[0-9]"');
            } else {
                $q->whereRaw('UPPER(LEFT(series.title,1)) = ?', [strtoupper($letter)]);
            }
        }

        // Sort (A–Z primary; allow “last updated” toggle)
        $sort = $request->query('sort', 'title_asc');
        switch ($sort) {
            case 'last_update_desc':
                $q->orderBy('sm.last_chapter_at', 'desc')->orderBy('series.title'); break;
            case 'last_update_asc':
                $q->orderBy('sm.last_chapter_at', 'asc')->orderBy('series.title'); break;
            case 'title_desc':
                $q->orderBy('series.title','desc'); break;
            case 'title_asc':
            default:
                $q->orderBy('series.title','asc'); break;
        }

        $seriesList = $q->paginate(30)->withQueryString();
        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        return Inertia::render('Series/Listing', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type','title','letter','sort'),
            'types'      => \App\Models\Series::TYPES,
            'letters'    => array_merge(['0-9'], range('A','Z')),
        ]);
    }
}
