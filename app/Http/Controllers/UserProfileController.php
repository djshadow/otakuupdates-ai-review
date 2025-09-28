<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Series;
use App\Models\Chapter;
use App\Models\Group;
use App\Models\Review;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Schema;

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
                ->select('rating', 'body', 'progress')
                ->first();
            $reviewBody = $review && $review->body ? strip_tags($review->body) : null;
            $detailedReadingLists[$status][] = [
                'id'     => $series->id,
                'title'  => $series->title,
                'slug'   => $series->slug,
                'rating' => $review->rating ?? null,
                'review' => $reviewBody ?? null,
                // Capture progress (e.g. "v2", "c123") from the review if present
                'progress' => $review->progress ?? null,
            ];
        }

        // 2. Compute contribution statistics
        //
        // Not all tables may contain a `user_id` column.  For example, on
        // some deployments the `series`, `chapters` or `groups` tables
        // were created without a `user_id` field, which would cause a
        // database error when attempting to query on that column.  To
        // guard against this, each stat check is wrapped in a
        // Schema::hasColumn call.  If the column does not exist, the
        // corresponding count defaults to 0.  See migrations such as
        // 2025_03_11_091944_add_user_id_and_approved_to_groups.php for
        // columns that may be missing on older installs.
        $stats = [
            'added_series'   => Schema::hasColumn('series', 'user_id')
                ? Series::where('user_id', $user->id)->count()
                : 0,
            'added_releases' => Schema::hasColumn('chapters', 'user_id')
                ? Chapter::where('user_id', $user->id)->count()
                : 0,
            'added_groups'   => Schema::hasColumn('groups', 'user_id')
                ? Group::where('user_id', $user->id)->count()
                : 0,
            'series_edits'   => 0, // Edit tracking not implemented
            'series_reviews' => Review::where('user_id', $user->id)->count(),
            'series_ratings' => Review::where('user_id', $user->id)->whereNotNull('rating')->count(),
        ];

        // 3. Build recent activity logs (newest first)
        $activities = collect();
        // Series additions (only if the series table has a user_id column)
        if (Schema::hasColumn('series', 'user_id')) {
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
        }
        // Release additions (only if the chapters table has a user_id column)
        if (Schema::hasColumn('chapters', 'user_id')) {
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
        }
        // Group additions (only if the groups table has a user_id column)
        if (Schema::hasColumn('groups', 'user_id')) {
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
        }
        // Review additions (reviews table always has user_id)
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
                    'content'     => $r->body ? strip_tags($r->body) : null,
                    'created_at'  => optional($r->created_at)->format('Y-m-d'),
                ];
            })
            ->toArray();

        // 5. Placeholder for lists created/following (not implemented)
        $listsCreated = [];
        $listFollowing = [];

        // 6. Compose the Inertia response
        return Inertia::render('User/PublicProfile', [
            'user' => [
                'id'        => $user->id,
                'name'      => $user->name,
                'avatar'    => $user->avatar,
                'timezone'  => $user->timezone,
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