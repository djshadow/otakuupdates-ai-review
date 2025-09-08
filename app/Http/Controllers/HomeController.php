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
        // Get the latest 4 groups (you can adjust the limit as needed)
        $groups = Group::orderBy('created_at', 'desc')->limit(4)->get();

        // Get the latest 8 series (adjust the limit as needed)
        $series = Series::orderBy('created_at', 'desc')->limit(3)->get();

        // We do the grouping in PHP
        $seriesByType = [
            'anime' => $series->whereIn('type', ['anime','donghua','aeni'])->values(),
            'manga' => $series->whereIn('type', ['manga','manhwa','manhua'])->values(),
            'novel' => $series->whereIn('type', ['webnovel','publishednovel','lightnovel'])->values(),
            'drama' => $series->whereIn('type', ['kdrama','jdrama','cdrama'])->values(),
        ];

        // Get latest 10 chapters (adjust as needed)
        $chapters = \App\Models\Chapter::with('series')
        ->orderBy('created_at', 'desc')
        ->take(10)
        ->get();

        $chapters = collect();
        if (Schema::hasTable('chapters')) {
            $chapters = \App\Models\Chapter::with('series')
                ->orderBy('created_at', 'desc')
                ->take(10)
                ->get();
        }

        return Inertia::render('Home', [
            'groups'       => $groups,
            'seriesByType' => $seriesByType,
            'chapters'     => $chapters,
        ]);
    }
}
