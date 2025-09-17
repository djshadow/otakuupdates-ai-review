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
        // Preserve ?redirect= into session so store() can honor it even if JS doesn't
        $redirect = $request->query('redirect');
        if ($redirect && $redirect !== route('login') && $redirect !== route('register')) {
            $request->session()->put('url.intended', $redirect);
        }

        return Inertia::render('Auth/Register', [
            // optional prop
            'redirect' => $redirect,
        ]);
    }

    /**
     * Handle an incoming registration request.
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:' . User::class,
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => Hash::make($request->password),
        ]);

        // If you use Spatie roles:
        if (method_exists($user, 'assignRole')) {
            $user->assignRole('user');
        }

        event(new Registered($user));

        Auth::login($user);

        // Honor redirect: explicit field -> intended -> Home
        $fromForm = $request->input('redirect');
        $fromIntended = $request->session()->pull('url.intended');
        $target = $fromForm ?: $fromIntended ?: route('Home');

        if (in_array($target, [route('login'), route('register')], true)) {
            $target = route('Home');
        }

        return redirect()->to($target);
    }
}
