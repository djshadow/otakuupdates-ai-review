<?php

namespace App\Http\Controllers;

use App\Models\Chapter;
use App\Models\Series;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ChapterController extends Controller
{
    public function create(Series $series)
    {
        // Show form for adding a chapter to the given series
        return Inertia::render('Chapters/Create', [
            'series' => $series
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'series_id' => 'required|exists:series,id',
            'group_id' => 'nullable|exists:groups,id',
            'title' => 'nullable|string|max:255',
            'chapter_number' => 'nullable|integer',
            'url' => 'nullable|url',
        ]);
    
        // Find the series
        $series = Series::findOrFail($data['series_id']);
    
        // Create a new chapter
        $chapter = new Chapter();
        $chapter->fill($data);
    
        // The user who created this chapter
        $chapter->user_id = Auth::id();
    
        // If the current user is the series owner, auto-approve
        if ($series->user_id === Auth::id()) {
            $chapter->approved = true;
        } else {
            // Otherwise, must be approved by admin
            $chapter->approved = false;
        }
    
        $chapter->save();
    
        return back()->with('success', 'Chapter created! Pending approval if not owner.');
    }
}
