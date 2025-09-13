<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Schema;

class HomeController extends Controller
{
    public function index()
    {
        // Latest groups
        $groups = Group::orderByDesc('created_at')->limit(4)->get(['id','slug','name','created_at']);

        // Latest series (then split by type in PHP just like before)
        $series = Series::orderByDesc('created_at')->limit(3)->get(['id','slug','title','type','created_at']);
        $seriesByType = [
            'anime' => $series->whereIn('type', ['anime','donghua','aeni'])->values(),
            'manga' => $series->whereIn('type', ['manga','manhwa','manhua'])->values(),
            'novel' => $series->whereIn('type', ['webnovel','publishednovel','lightnovel'])->values(),
            'drama' => $series->whereIn('type', ['kdrama','jdrama','cdrama'])->values(),
        ];

        // Latest chapters with relations (this is the important part)
        $chapters = collect();
        if (Schema::hasTable('chapters')) {
            $chapters = \App\Models\Chapter::query()
                ->with([
                    'series:id,slug,title',
                    'group:id,slug,name',
                ])
                // Prefer the content date, then created_at as a tie-breaker
                ->orderByDesc('date')
                ->orderByDesc('id')
                ->limit(50) // adjust as you like
                ->get([
                    'id','series_id','group_id',
                    'title','chapter_number',
                    'url','url_hash',
                    'date','created_at',
                ]);
        }

        return Inertia::render('Home', [
            'groups'       => $groups,
            'seriesByType' => $seriesByType,
            'chapters'     => $chapters,
        ]);
    }
}
