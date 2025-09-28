<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Series;
use App\Models\Chapter;
use App\Models\Group;
use App\Models\Review;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * UserProfileController
 *
 * Extends the basic profile view by loading additional information such
 * as lists created, lists followed, reviews, reading list progress,
 * contribution statistics and recent activities.  The controller
 * compiles this data into a structure consumed by the public profile
 * Inertia page.  If certain relationships (like lists) are not yet
 * implemented, they default to empty arrays.
 */
class UserProfileController extends Controller
{
    public function show(User $user)
    {
        // 1. Build the reading list grouped by status with rating & review details
        $readingListItems = $user->readingLists()->get();
        $detailedReadingLists = [];
        foreach ($readingListItems as $series) {
            $status = $series->pivot->status;
            // Fetch the user's review for this series, if any
            $review = Review::where('user_id', $user->id)
                ->where('series_id', $series->id)
                ->select('rating', 'body')
                ->first();
            $detailedReadingLists[$status][] = [
                'id'     => $series->id,
                'title'  => $series->title,
                'slug'   => $series->slug,
                'rating' => $review->rating ?? null,
                'review' => $review->body ?? null,
            ];
        }

        // 2. Compute contribution statistics
        $stats = [
            'added_series'   => Series::where('user_id', $user->id)->count(),
            'added_releases' => Chapter::where('user_id', $user->id)->count(),
            'added_groups'   => Group::where('user_id', $user->id)->count(),
            'series_edits'   => 0, // Edit tracking not implemented
            'series_reviews' => Review::where('user_id', $user->id)->count(),
            'series_ratings' => Review::where('user_id', $user->id)->whereNotNull('rating')->count(),
        ];

        // 3. Build recent activity logs (newest first)
        $activities = collect();
        // Series additions
        $recentSeries = Series::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->take(10)
            ->get();
        foreach ($recentSeries as $s) {
            $activities->push([
                'date'   => optional($s->created_at)->format('Y-m-d'),
                'action' => 'Added New Series',
                'detail' => $s->title,
            ]);
        }
        // Release additions
        $recentChapters = Chapter::where('user_id', $user->id)
            ->with('series')
            ->orderBy('created_at', 'desc')
            ->take(10)
            ->get();
        foreach ($recentChapters as $c) {
            $seriesTitle = $c->series ? $c->series->title : 'Unknown';
            $activities->push([
                'date'   => optional($c->created_at)->format('Y-m-d'),
                'action' => 'Added New Release',
                'detail' => $seriesTitle . ' c' . $c->chapter_number,
            ]);
        }
        // Group additions
        $recentGroups = Group::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->take(10)
            ->get();
        foreach ($recentGroups as $g) {
            $activities->push([
                'date'   => optional($g->created_at)->format('Y-m-d'),
                'action' => 'Added New Group',
                'detail' => $g->name,
            ]);
        }
        // Review additions
        $recentReviews = Review::where('user_id', $user->id)
            ->with('series')
            ->orderBy('created_at', 'desc')
            ->take(10)
            ->get();
        foreach ($recentReviews as $r) {
            $seriesTitle = $r->series ? $r->series->title : 'Unknown';
            $activities->push([
                'date'   => optional($r->created_at)->format('Y-m-d'),
                'action' => 'Added Review',
                'detail' => $seriesTitle,
            ]);
        }
        // Sort activities descending by date (newest first)
        $activities = $activities->sortByDesc('date')->values()->toArray();

        // 4. Gather user reviews for the Reviews tab
        $reviews = Review::where('user_id', $user->id)
            ->with('series')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($r) {
                return [
                    'id'          => $r->id,
                    'series_id'   => $r->series_id,
                    'series_title'=> optional($r->series)->title,
                    'series_slug' => optional($r->series)->slug,
                    'rating'      => $r->rating,
                    'content'     => $r->body,
                    'created_at'  => optional($r->created_at)->format('Y-m-d'),
                ];
            })
            ->toArray();

        // 5. Placeholder for lists created/following (not implemented)
        $listsCreated = [];
        $listFollowing = [];

        // 6. Compose the Inertia response
        return Inertia::render('PublicProfile', [
            'user' => [
                'id'        => $user->id,
                'name'      => $user->name,
                'avatar'    => $user->avatar,
                'join_date' => optional($user->created_at)->format('Y-m-d'),
                'rank'      => $user->rank ?? null,
            ],
            'readingLists' => $detailedReadingLists,
            'listsCreated' => $listsCreated,
            'listFollowing' => $listFollowing,
            'reviews' => $reviews,
            'stats' => $stats,
            'activities' => $activities,
        ]);
    }
}