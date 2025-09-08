<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class LoginController extends Controller
{
    // Show login page (GET /login)
    public function create(Request $request)
    {
        // If a redirect query parameter exists, use it; otherwise, fallback to the previous URL
        if ($request->has('redirect') && $request->input('redirect') !== route('login')) {
            session(['url.intended' => $request->input('redirect')]);
        } elseif (!session()->has('url.intended') || in_array(url()->previous(), [route('login'), route('register')])) {
            session(['url.intended' => url()->previous()]);
        }
        return Inertia::render('Auth/login');
    }

    // Handle login form (POST /login)
    public function store(Request $request)
    {
        $credentials = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required'],
        ]);

        if (Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            $request->session()->regenerate();
            // If a redirect parameter is provided, use it; otherwise, fallback to home.
            $redirectUrl = $request->input('redirect', route('Home'));
            // Clear the intended URL so Fortify doesn't override your choice.
            $request->session()->forget('url.intended');
            return redirect($redirectUrl);
        }

        return back()->withErrors([
            'email' => 'The provided credentials do not match our records.',
        ]);
    }

    // Logout method remains unchanged…
    public function destroy(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect(route('Home'));
    }
}
