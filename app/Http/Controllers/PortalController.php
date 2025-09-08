<?php

namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Group;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PortalController extends Controller
{
    public function index()
    {
        // Maybe pass series or groups for dropdowns:
        $allSeries = Series::orderBy('title')->get(['id','title','type']);
        $allGroups = Group::orderBy('name')->get(['id','name']);

        return Inertia::render('Portal/Index', [
            'seriesList' => $allSeries,
            'groupList'  => $allGroups,
        ]);
    }
}
