<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Series;

class ReadingListController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'series_id' => 'required|exists:series,id',
            'status'    => 'required|string',
        ]);

        $series = Series::findOrFail($data['series_id']);

        // Allow any of the statuses present in the pivot table
        $allowed = $this->allowedStatusesForType($series->type);

        if (!in_array($data['status'], $allowed)) {
            return back()->withErrors([
                'status' => 'Invalid status for this series type.',
            ]);
        }

        $user = Auth::user();
        $user->readingList()->syncWithoutDetaching([
            $series->id => ['status' => $data['status']],
        ]);

        return back()->with('success', 'Reading/Watching list updated!');
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'series_id' => 'required|exists:series,id',
        ]);

        $series = Series::findOrFail($data['series_id']);
        $user   = Auth::user();
        $user->readingList()->detach($series->id);

        return back()->with('success', 'Series removed from reading list!');
    }

    /**
     * Return all valid statuses regardless of series type.
     */
    private function allowedStatusesForType($type)
    {
        // Accept all statuses defined in the reading_lists table
        return [
            'reading', 'plan_to_read', 'watching', 'plan_to_watch',
            'on_hold', 'completed', 'dropped',
        ];
    }
}
