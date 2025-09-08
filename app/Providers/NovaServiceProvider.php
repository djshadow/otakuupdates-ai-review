<?php

namespace App\Providers;

//use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
//use Laravel\Fortify\Features;
use Laravel\Nova\Nova;
use Laravel\Nova\NovaApplicationServiceProvider;

class NovaServiceProvider extends NovaApplicationServiceProvider
{
    /**
     * Bootstrap any application services.
     */
    public function boot()
    {
        parent::boot();

        // This is invoked for every Nova request AFTER the user is either 
        // determined to be logged in or not. If they're not logged in, 
        // they see /nova/login. If they are logged in, we check the gate:
        Nova::auth(function ($request) {
            Log::info('Nova::auth is called with user: '.optional($request->user())->email);

            // If not logged in, let them see the Nova login
            if (!$request->user()) {
                return true;
            }

            // If user is logged in but not admin => 403
            if (!Gate::check('viewNova', [$request->user()])) {
                abort(403, 'You are not authorized to access Nova.');
            }

            // If admin => pass
            return true;
        });
    }

    /**
     * Register the configurations for Laravel Fortify.
     */
    //protected function fortify(): void
    //{
    //    Nova::fortify()
    //        ->features([
    //            Features::updatePasswords(),
                // Features::emailVerification(),
                // Features::twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true]),
    //        ])
    //        ->register();
    //}

    /**
     * Register the Nova routes.
     */
    protected function routes(): void
    {
        Nova::routes()
            ->withAuthenticationRoutes()
            ->withPasswordResetRoutes()
            ->withoutEmailVerificationRoutes()
            ->register();
    }

    /**
     * Register the Nova gate.
     *
     * This gate determines who can access Nova in non-local environments.
     */
    protected function gate()
    {
        Gate::define('viewNova', function ($user) {
            return $user->hasRole('admin');
        });
    }

    /**
     * Get the dashboards that should be listed in the Nova sidebar.
     *
     * @return array<int, \Laravel\Nova\Dashboard>
     */
    protected function dashboards(): array
    {
        return [
            new \App\Nova\Dashboards\Main,
        ];
    }

    /**
     * Get the tools that should be listed in the Nova sidebar.
     *
     * @return array<int, \Laravel\Nova\Tool>
     */
    public function tools(): array
    {
        return [];
    }

    /**
     * Register any application services.
     */
    public function register(): void
    {
        parent::register();

        //
    }
}
