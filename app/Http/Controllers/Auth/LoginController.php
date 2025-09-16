<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class LoginController extends Controller
{
    /**
     * Show login page (GET /login)
     * Accepts an optional ?redirect=/path-you-want-after-login (relative only).
     */
    public function create(Request $request)
    {
        // If a safe redirect is provided, store it in session so the login form can keep it.
        $redirect = $request->query('redirect');
        if ($this->isSafeRedirect($redirect)) {
            // Save it in session so the form can include it as a hidden input if needed
            $request->session()->put('auth.redirect', $redirect);
        } else {
            // Otherwise try to remember the previous (safe) URL once (except login/register)
            $prev = url()->previous();
            // Convert absolute previous (http://...) to a relative path if it's your own host
            $prevPath = parse_url($prev, PHP_URL_PATH);
            if ($this->isSafeRedirect($prevPath) && !in_array($prevPath, ['/login', '/register', '/nova/login'])) {
                $request->session()->put('auth.redirect', $prevPath);
            }
        }

        return Inertia::render('Auth/Login', [
            // Pass it down so your form can put it in a hidden field too
            'redirect' => $request->session()->get('auth.redirect'),
        ]);
    }

    /**
     * Handle login form (POST /login)
     */
    public function store(Request $request)
    {
        $credentials = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required'],
        ]);

        if (Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            $request->session()->regenerate();

            // 1) Honor an explicit safe redirect param (from form or query)
            $explicit = $request->input('redirect') ?: $request->session()->pull('auth.redirect');
            if ($this->isSafeRedirect($explicit)) {
                return redirect()->to($explicit);
            }

            // 2) Otherwise use Laravel's intended URL, fallback to Home
            return redirect()->intended(route('Home'));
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

    /**
     * Only allow relative paths within this app, not full URLs.
     */
    protected function isSafeRedirect($url): bool
    {
        if (!$url || !is_string($url)) return false;

        // Must start with a single slash, not //, and not contain CR/LF
        if (!str_starts_with($url, '/')) return false;
        if (str_starts_with($url, '//')) return false;
        if (preg_match('#%0d|%0a#i', $url)) return false;

        // Disallow redirecting to login/registration pages themselves to avoid loops
        if (in_array($url, ['/login', '/register', '/nova/login'])) return false;

        // Looks safe
        return true;
        // NOTE: If you run the app in a subfolder, you can further check allowed prefixes here.
    }
}
