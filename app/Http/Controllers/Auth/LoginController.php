<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class LoginController extends Controller
{
    // GET /login
    public function create(Request $request)
    {
        // If a redirect query parameter exists, prefer it; otherwise, use previous URL
        $redirect = $request->query('redirect');
        if ($redirect && $redirect !== route('login') && $redirect !== route('register')) {
            $request->session()->put('url.intended', $redirect);
        } else {
            $prev = url()->previous();
            if (!in_array($prev, [route('login'), route('register')], true)) {
                $request->session()->put('url.intended', $prev);
            }
        }

        // Render the Inertia page
        return Inertia::render('Auth/Login', [
            // optional: pass it down if you want to read from props instead of location.search
            'redirect' => $request->session()->get('url.intended', route('Home')),
        ]);
    }

    // POST /login
    public function store(Request $request)
    {
        $credentials = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required'],
        ]);

        if (Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            $request->session()->regenerate();

            // Priority: explicit form field -> previously intended -> Home
            $fromForm = $request->input('redirect');
            $fromIntended = $request->session()->pull('url.intended');

            $target = $fromForm ?: $fromIntended ?: route('Home');

            // Prevent loops back to login/register
            if (in_array($target, [route('login'), route('register')], true)) {
                $target = route('Home');
            }

            return redirect()->to($target);
        }

        return back()->withErrors([
            'email' => 'The provided credentials do not match our records.',
        ]);
    }

    public function destroy(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect(route('Home'));
    }
}
