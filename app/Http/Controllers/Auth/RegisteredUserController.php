<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    /**
     * Show the registration form
     */
    public function create(Request $request): Response
    {
        // Propagate a safe redirect if present so we can send them back after sign-up.
        $redirect = $request->query('redirect');
        if ($this->isSafeRedirect($redirect)) {
            $request->session()->put('auth.redirect', $redirect);
        }

        return Inertia::render('Auth/Register', [
            'redirect' => $request->session()->get('auth.redirect'),
        ]);
    }

    /**
     * Handle an incoming registration request.
    */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|string|lowercase|email|max:255|unique:' . User::class,
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => Hash::make($request->password),
        ]);

        // Assign the "user" role (Spatie)
        $user->assignRole('user');

        event(new Registered($user));

        Auth::login($user);

        // 1) If we have a safe redirect, honor it
        $explicit = $request->input('redirect') ?: $request->session()->pull('auth.redirect');
        if ($this->isSafeRedirect($explicit)) {
            return redirect()->to($explicit);
        }

        // 2) Otherwise intended or Home
        return redirect()->intended(route('Home'));
    }

    protected function isSafeRedirect($url): bool
    {
        if (!$url || !is_string($url)) return false;
        if (!str_starts_with($url, '/')) return false;
        if (str_starts_with($url, '//')) return false;
        if (preg_match('#%0d|%0a#i', $url)) return false;
        if (in_array($url, ['/login', '/register', '/nova/login'])) return false;
        return true;
    }
}
