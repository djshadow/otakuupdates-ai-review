<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\Chapter;
use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;

class GroupController extends Controller
{
    public function index()
    {
        $q = Group::query();

        // Only filter by approved if the column exists
        if (Schema::hasColumn('groups', 'approved')) {
            $q->where('approved', true);
        }

        $groups = $q->orderBy('name')  // or title if that's your column
                    ->paginate(60)     // more groups per page feels nicer for an A–Z list
                    ->withQueryString();

        return Inertia::render('Group/Index', [
            'GroupList' => $groups,
        ]);
    }

    public function create()
    {
        return Inertia::render('Group/Create');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title'       => 'required|string|max:255',
            'type'        => 'required|in:webnovel,publishednovel,lightnovel,manga,manhwa,manhua,anime,donghua,aeni,kdrama,jdrama,cdrama',
            'description' => 'nullable|string',
            'cover_image' => 'nullable|image|max:2048',
        ]);

        $group = new Group();
        $group->user_id = Auth::id();
        $group->approved = false;
        $group->title = $data['title'];
        $group->type = $data['type'];
        $group->description = $data['description'] ?? null;

        if (!empty($data['cover_image'])) {
            $path = $request->file('cover_image')->store('covers', 'public');
            $group->cover_image = '/storage/' . $path;
        }

        $group->save();

        return back()->with('success', 'Group created successfully, pending approval!');
    }

    public function show(Group $group)
    {
        // Followers (guard columns)
        $userCols = ['users.id','users.name'];
        if (Schema::hasColumn('users','slug'))   $userCols[] = 'users.slug';
        if (Schema::hasColumn('users','avatar')) $userCols[] = 'users.avatar';
        if (Schema::hasColumn('users','profile_photo_path')) $userCols[] = 'users.profile_photo_path';

        $followers = $group->followers()
            ->select($userCols)
            ->take(24)
            ->get()
            ->map(function ($u) {
                $avatar = $u->avatar ?? $u->profile_photo_path ?? null;
                if ($avatar && !preg_match('~^https?://~i', $avatar)) {
                    $avatar = asset(ltrim($avatar, '/'));
                }
                return [
                    'id'     => $u->id,
                    'name'   => $u->name,
                    'slug'   => Schema::hasColumn('users','slug') ? $u->slug : null,
                    'avatar' => $avatar,
                ];
            });

        // Series this group worked on
        $seriesList = Series::select('id','slug','title')
            ->whereHas('chapters', fn($q) => $q->where('group_id', $group->id))
            ->orderBy('title')
            ->get()
            ->map(fn($s) => [
                'id'    => $s->id,
                'slug'  => $s->slug,
                'title' => $s->title,
                'url'   => route('series.show', $s->slug),
            ]);

        // Releases/chapters for the group (adjust to your model if needed)
        $totalReleases = Chapter::where('group_id', $group->id)->count();

        $releases = Chapter::with(['series:id,slug,title'])
            ->where('group_id', $group->id)
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->limit(1000)
            ->get()
            ->map(function ($c) use ($group) {
                return [
                    'id'    => $c->id,
                    'date'  => optional($c->date)->toDateString() ?? optional($c->created_at)->toDateString(),
                    'series'=> [
                        'slug'  => $c->series?->slug,
                        'title' => $c->series?->title,
                    ],
                    'group' => [
                        'slug' => $group->slug,
                        'name' => $group->name ?? $group->title,
                    ],
                    'chapter_number' => $c->chapter_number,
                    'chapter_title'  => $c->title,
                    'url'            => $c->url,
                    'url_hash'       => $c->url_hash ?? null,
                ];
            });

        return Inertia::render('Group/Show', [
            'Group' => [
                'id'              => $group->id,
                'slug'            => $group->slug,
                'name'            => $group->name ?? $group->title,
                'website'         => $group->website,
                'avatar'          => $group->avatar ?? $group->image ?? $group->logo,
                'total_releases'  => $totalReleases,
                'followers'       => $followers,
                'series'          => $seriesList,
                'releases'        => $releases,
                'user_can_follow' => Auth::check(),
                'is_following'    => Auth::check()
                    ? $group->followers()->where('user_id', Auth::id())->exists()
                    : false,
            ],
        ]);
    }

    public function edit(Group $group)
    {
        return Inertia::render('Group/Edit', [
            'Group' => $group,
        ]);
    }

    public function update(Request $request, Group $group)
    {
        $data = $request->validate([
            'title'       => 'required|max:255',
            'type'        => 'required|in:webnovel,publishednovel,lightnovel,manga,manhwa,manhua,anime,donghua,aeni,kdrama,jdrama,cdrama',
            'description' => 'nullable',
            'cover_image' => 'nullable|image|max:2048',
        ]);

        $group->title = $data['title'];
        $group->type = $data['type'];
        $group->description = $data['description'] ?? $group->description;

        if (!empty($data['cover_image'])) {
            $path = $request->file('cover_image')->store('covers', 'public');
            $group->cover_image = '/storage/' . $path;
        }

        $group->save();

        return redirect()->route('Group.show', $group->id)
                         ->with('success', 'Group updated!');
    }

    public function toggleFollow(Request $request, Group $group)
    {
        if (!Auth::check()) {
            abort(401, 'Not authenticated');
        }

        if ($group->followers()->where('user_id', Auth::id())->exists()) {
            // Unfollow
            $group->followers()->detach(Auth::id());
            $isFollowing = false;
        } else {
            // Follow
            $group->followers()->attach(Auth::id());
            $isFollowing = true;
        }

        // Reload followers so we can return the updated list if desired
        $followers = $group->followers()->get();

        return response()->json([
            'success'      => true,
            'is_following' => $isFollowing,
            'followers'    => $followers,
        ]);
    }
}
