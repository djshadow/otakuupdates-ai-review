<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class LatestSeriesController extends Controller
{
    /**
     * Latest feed. Sort by newest created or latest chapter update.
     * Supports: type, sort=created|updated, dir.
     */
    public function index(Request $request)
    {
        $q = Series::query()
            ->where('series.approved', 1)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id');

        if ($t = Series::normalizeType($request->query('type'))) {
            $q->where('series.type', $t);
        }

        $sort = (string)$request->query('sort', 'created'); // created|updated
        $dir  = strtolower((string)$request->query('dir', $sort === 'created' ? 'desc' : 'desc'));
        $dir  = in_array($dir, ['asc','desc'], true) ? $dir : 'desc';

        if ($sort === 'updated') {
            $q->orderBy('sm.last_chapter_at', $dir)->orderBy('series.title');
        } else {
            $q->orderBy('series.created_at', $dir)->orderBy('series.title');
        }

        $q->select([
            'series.id','series.title','series.slug','series.type','series.image',
            'series.created_at',
            DB::raw('sm.last_chapter_at'),
        ]);

        $seriesList = $q
            ->with(['genres:id,name,slug','tags:id,name,slug'])
            ->paginate(30)
            ->withQueryString();

        $seriesList->getCollection()->each(fn($s) => $s->append('image_url'));

        return Inertia::render('Series/Latest', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('type','sort','dir'),
            'types'      => Series::TYPES,
        ]);
    }
}
