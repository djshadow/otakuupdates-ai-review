<?php
namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Genre;
use App\Models\Tag;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RandomSeriesController extends Controller
{
    public function index(Request $request)
    {
        $type  = trim((string)$request->query('type',''));
        $genre = trim((string)$request->query('genre',''));
        $tag   = trim((string)$request->query('tag',''));

        $base = Series::query()
            ->where('approved', 1)
            ->leftJoin('series_metrics as sm', 'sm.series_id', '=', 'series.id')
            ->with(['genres:id,name,slug','tags:id,name,slug'])
            ->select(['series.*','sm.readers_count','sm.reviews_avg_rating']);

        $applyGenre = function($q) use ($genre) {
            if ($genre === '') return;
            $q->whereExists(function($sub) use ($genre) {
                $sub->from('genre_series')
                    ->join('genres','genres.id','=','genre_series.genre_id')
                    ->whereColumn('genre_series.series_id','series.id')
                    ->when(ctype_digit($genre),
                        fn($qq)=>$qq->where('genres.id',(int)$genre),
                        fn($qq)=>$qq->where('genres.slug',$genre)
                    );
            });
        };
        $applyTag = function($q) use ($tag) {
            if ($tag === '') return;
            $q->whereExists(function($sub) use ($tag) {
                $sub->from('series_tag')
                    ->join('tags','tags.id','=','series_tag.tag_id')
                    ->whereColumn('series_tag.series_id','series.id')
                    ->when(ctype_digit($tag),
                        fn($qq)=>$qq->where('tags.id',(int)$tag),
                        fn($qq)=>$qq->where('tags.slug',$tag)
                    );
            });
        };

        $filtered = (clone $base);
        if ($type !== '') $filtered->where('series.type',$type);
        $applyGenre($filtered);
        $applyTag($filtered);

        $series = (clone $filtered)->inRandomOrder()->first()
            ?? (clone $base)->when($type !== '', fn($q)=>$q->where('series.type',$type))->inRandomOrder()->first()
            ?? (clone $base)->inRandomOrder()->first();

        if ($series) $series->append('image_url');

        return Inertia::render('Series/Random', [
            'series'  => $series,
            'filters' => ['type'=>$type,'genre'=>$genre,'tag'=>$tag],
            'types'   => \App\Models\Series::TYPES,
            'genres'  => Genre::orderBy('name')->get(['id','name','slug']),
            'tags'    => Tag::orderBy('name')->get(['id','name','slug']),
        ]);
    }
}
