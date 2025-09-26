<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class UserProfileController extends Controller
{
    public function show(User $user)
    {
        // Load the user's reading list and group by status
        $readingListItems = $user->readingLists()->get();
        $readingLists = $readingListItems
            ->groupBy(function ($series) {
                return $series->pivot->status;
            })
            ->map(function ($group) {
                return $group->map(function ($series) {
                    return [
                        'id'    => $series->id,
                        'title' => $series->title,
                        'slug'  => $series->slug,
                    ];
                })->values();
            })->toArray();

        return Inertia::render('Users/PublicProfile', [
            'user' => [
                'id'       => $user->id,
                'name'     => $user->name,
                'avatar'   => $user->avatar,
                'timezone' => $user->timezone,
                // Add more public user info here if needed
            ],
            'readingLists' => $readingLists,
        ]);
    }
}
