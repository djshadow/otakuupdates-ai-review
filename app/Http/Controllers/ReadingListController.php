<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Series;

class ReadingListController extends Controller
{
    /**
     * Attach or update a series in the user's list with the appropriate status.
     * For novel/manga => reading / plan_to_read / completed / dropped
     * For drama/anime => watching / plan_to_watch / completed / dropped
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'series_id' => 'required|exists:series,id',
            'status'    => 'required|string',
        ]);

        $series = Series::findOrFail($data['series_id']);

        // Determine allowed statuses based on series->type
        $allowed = $this->allowedStatusesForType($series->type);

        if (!in_array($data['status'], $allowed)) {
            return back()->withErrors([
                'status' => 'Invalid status for this series type.',
            ]);
        }

        // Attach or update pivot
        $user = Auth::user();
        $user->readingList()->syncWithoutDetaching([
            $series->id => ['status' => $data['status']],
        ]);

        return back()->with('success', 'Reading/Watching list updated!');
    }

    /**
     * Detach a series from the user's reading list.
     */
    public function update(Request $request)
    {
        $data = $request->validate([
            'series_id' => 'required|exists:series,id',
        ]);

        $series = Series::findOrFail($data['series_id']);
        $user = Auth::user();
        $user->readingList()->detach($series->id);

        return back()->with('success', 'Series removed from reading list!');
    }

    /**
     * Return the allowed statuses for the given series type.
     */
    private function allowedStatusesForType($type)
    {
        // If it's novel or manga, we allow reading-based statuses
        if (in_array($type, ['novel','manga'])) {
            return ['reading', 'plan_to_read', 'completed', 'dropped'];
        }

        // If it's anime or drama, we allow watching-based statuses
        if (in_array($type, ['anime','drama'])) {
            return ['watching', 'plan_to_watch', 'completed', 'dropped'];
        }

        // Fallback (or add more logic if you have other types)
        return ['reading','completed','dropped'];
    }
}
