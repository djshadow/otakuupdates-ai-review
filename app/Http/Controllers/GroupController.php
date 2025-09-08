<?php

namespace App\Http\Controllers;

use App\Models\Group;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;

class GroupController extends Controller
{
    public function index()
    {
        // Only show approved groups
        $groups = Group::where('approved', true)
        ->orderBy('created_at', 'desc')
        ->paginate(20);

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
        // Load relationships: chapters (or releases), series, and followers.
        $group->load(['chapters', 'series', 'followers']);

        // Determine if the current user can follow and if they're already following.
        $group->user_can_follow = Auth::check();
        $group->is_following = Auth::check()
            ? $group->followers()->where('user_id', Auth::id())->exists()
            : false;

        return Inertia::render('Group/Show', [
            'Group' => $group,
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
