<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfileRequest;
use App\Http\Requests\UpdatePasswordRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class ProfileController extends Controller
{
    public function edit()
    {
        // The currently authenticated user
        $user = Auth::user();

        // Return an Inertia page (Profile/Edit.jsx) with the user's data
        return Inertia::render('profile/Edit', [
            'user' => [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'avatar'     => $user->avatar,
                'date_format'=> $user->date_format,
                'timezone'   => $user->timezone,
                // etc. if you have more fields
            ],
        ]);
    }

    public function update(UpdateProfileRequest $request)
    {
        $user = Auth::user();

        // Example: user can update name, date_format, timezone
        $user->name        = $request->name;
        $user->date_format = $request->date_format;
        $user->timezone    = $request->timezone;

        // If an avatar file was uploaded
        if ($request->hasFile('avatar')) {
            $path = $request->file('avatar')->store('avatars', 'public');
            $user->avatar = '/storage/'.$path;
        }

        $user->save();

        return back()->with('success', 'Profile updated.');
    }

    public function updatePassword(UpdatePasswordRequest $request)
    {
        $user = Auth::user();

        // If you want to confirm old password:
        // if (! Hash::check($request->current_password, $user->password)) {
        //     return back()->withErrors(['current_password' => 'Incorrect password.']);
        // }

        $user->password = Hash::make($request->new_password);
        $user->save();

        return back()->with('success', 'Password updated.');
    }

    public function destroy(Request $request)
    {
        // If you allow user to delete their account
        $user = Auth::user();
        $user->delete();

        // Log them out, redirect, etc.
        return redirect('/')->with('success', 'Account deleted.');
    }
}
