<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Illuminate\Support\Str;

class AccountSettingsController extends Controller
{
    public function index()
    {
        $user = Auth::user();

        return Inertia::render('Account/Settings', [
            'user' => [
                'id'             => $user->id,
                'name'           => $user->name,
                'email'          => $user->email,
                'avatar'         => $user->avatar,
                'timezone'       => $user->timezone,
                'date_format'    => $user->date_format,
                'alerts_enabled' => $user->alerts_enabled,
                'privacy_settings' => $user->privacy_settings ?? [],
            ],
        ]);
    }

    // Update general info: name, timezone, date_format, alerts, privacy
    public function updateSettings(Request $request)
    {
        $user = Auth::user();

        $data = $request->validate([
            'name'            => 'required|string|max:255',
            'timezone'        => 'nullable|string|max:100',
            'date_format'     => 'nullable|string|max:100',
            'alerts_enabled'  => 'boolean',
            'privacy_settings'=> 'nullable|array',
        ]);

        // If not provided, default to existing or set it
        $user->update([
            'name'            => $data['name'],
            'timezone'        => $data['timezone'] ?? $user->timezone,
            'date_format'     => $data['date_format'] ?? $user->date_format,
            'alerts_enabled'  => $data['alerts_enabled'] ?? true,
            'privacy_settings'=> $data['privacy_settings'] ?? $user->privacy_settings,
        ]);

        return back()->with('success', 'Settings updated!');
    }

    // Update password
    public function updatePassword(Request $request)
    {
        $user = Auth::user();

        $data = $request->validate([
            'current_password' => 'required',
            'new_password' => 'required|confirmed|min:8',
        ]);

        // Check current password
        if (! Hash::check($data['current_password'], $user->password)) {
            return back()->withErrors(['current_password' => 'Incorrect current password']);
        }

        // Update password
        $user->password = Hash::make($data['new_password']);
        $user->save();

        return back()->with('success', 'Password changed successfully!');
    }

    // Update avatar
    public function updateAvatar(Request $request)
    {
        $user = Auth::user();

        $data = $request->validate([
            'avatar' => 'required|image|max:2048',
        ]);

        // Upload
        $path = $request->file('avatar')->store('avatars', 'public');
        $user->avatar = '/storage/' . $path;
        $user->save();

        return back()->with('success', 'Avatar updated!');
    }
}
