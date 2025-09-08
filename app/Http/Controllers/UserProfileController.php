<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class UserProfileController extends Controller
{
    public function show(User $user)
    {
        // Example eager loading relationships
        // $user->load('series', 'reviews', 'readingList');
        // For now, we do a minimal approach

        // We might also filter out private data if privacy settings are set
        return Inertia::render('Users/PublicProfile', [
            'user' => [
                'id'      => $user->id,
                'name'    => $user->name,
                'avatar'  => $user->avatar,
                'timezone'=> $user->timezone,
                // Show more if allowed by user privacy
            ],
            // If you want to pass series or reviews, do so here
            // 'series' => $user->series,
            // 'reviews'=> $user->reviews,
        ]);
    }
}
