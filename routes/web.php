<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\UserProfileController;   // for /user/{user}
use App\Http\Controllers\AccountSettingsController; // if you still want /account
use App\Http\Controllers\HomeController;
use App\Http\Controllers\SeriesController;
use App\Http\Controllers\GroupController;
use App\Http\Controllers\ChapterController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\ReviewLikeController;
use App\Http\Controllers\ReadingListController;
use App\Http\Controllers\PortalController;
use App\Http\Controllers\ProblemController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\FeedBrowserController;
use App\Http\Controllers\ExternalLinkController;
use App\Http\Controllers\Admin\FeedSourceController;
use App\Http\Controllers\Admin\ReleaseModerationController;
use App\Http\Controllers\Admin\SelectorController;  // <-- used for the preview endpoint
use App\Http\Controllers\Admin\SelectorPreviewController;

use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/*
|------------------------------------------------------------------------------
| Home Page using HomeController@index
|------------------------------------------------------------------------------
*/
Route::get('/', [HomeController::class, 'index'])->name('Home');

/*
|------------------------------------------------------------------------------
| Custom Authentication Routes
|------------------------------------------------------------------------------
*/
Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store']);
});

Route::get('/nova/login', fn () => redirect('/login'))->name('nova.login.fallback');

Route::get('/media/{path}', [\App\Http\Controllers\MediaController::class, 'show'])
    ->where('path', '.*')
    ->name('media.show');

/*
|------------------------------------------------------------------------------
| Admin-only Routes (example)
|------------------------------------------------------------------------------
*/
Route::middleware(['auth', 'role:admin'])->group(function () {
    Route::get('/admin/dashboard', function () {
        return Inertia::render('Admin/Dashboard');
    })->name('admin.dashboard');

    Route::post('/admin/series/{series}/approve', [SeriesController::class, 'approve'])
        ->name('series.approve');
});

/*
|------------------------------------------------------------------------------
| Admin area (auth required) + prefix + namespacing
|------------------------------------------------------------------------------
*/
Route::middleware(['auth', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/sources', [FeedSourceController::class,'index'])->name('sources.index');
    Route::get('/sources/create', [FeedSourceController::class,'create'])->name('sources.create');

    // IMPORTANT: {rssFeed} must match controller type-hint FeedSource $rssFeed
    Route::get('/sources/{rssFeed}/edit', [FeedSourceController::class,'edit'])->name('sources.edit');
    Route::post('/sources', [FeedSourceController::class,'store'])->name('sources.store');
    Route::put('/sources/{rssFeed}', [FeedSourceController::class,'update'])->name('sources.update');
    Route::delete('/sources/{rssFeed}', [FeedSourceController::class,'destroy'])->name('sources.destroy');
    Route::post('/sources/{rssFeed}/run', [FeedSourceController::class,'run'])->name('sources.run');

    // Items: parameter name must be {source} to bind FeedSource $source in items()
    Route::get('/sources/{source}/items', [FeedSourceController::class,'items'])->name('sources.items');

    // Visual preview endpoint stays the same
    Route::post('/selector/preview', [SelectorPreviewController::class, 'preview'])->name('selector.preview');
    Route::post('/selector/test', [SelectorPreviewController::class, 'test'])->name('selector.test');

    // Releases moderation (as you already had)
    Route::get('/releases',           [ReleaseModerationController::class,'index'])->name('releases.index');
    Route::get('/releases/pending',   [ReleaseModerationController::class,'pending'])->name('releases.pending');
    Route::post('/releases/{release}/approve',[ReleaseModerationController::class,'approve'])->name('releases.approve');
    Route::post('/releases/{release}/reject', [ReleaseModerationController::class,'reject'])->name('releases.reject');

    // lookups for async selects
    Route::get('/lookups/series', [\App\Http\Controllers\Admin\LookupController::class, 'series'])->name('admin.lookups.series');
    Route::get('/lookups/groups-by-series', [\App\Http\Controllers\Admin\LookupController::class, 'groupsBySeries'])->name('admin.lookups.groupsBySeries');

    // --- CRUD endpoints the feed pages can call directly ---
    Route::put   ('/items/series/{series}',   [\App\Http\Controllers\Admin\ItemCrudController::class, 'updateSeries'])->name('admin.items.series.update');
    Route::delete('/items/series/{series}',   [\App\Http\Controllers\Admin\ItemCrudController::class, 'destroySeries'])->name('admin.items.series.destroy');

    Route::put   ('/items/releases/{release}',[\App\Http\Controllers\Admin\ItemCrudController::class, 'updateRelease'])->name('admin.items.releases.update');
    Route::delete('/items/releases/{release}',[\App\Http\Controllers\Admin\ItemCrudController::class, 'destroyRelease'])->name('admin.items.releases.destroy');
});

/*
|------------------------------------------------------------------------------
| Auth & Dashboard
|------------------------------------------------------------------------------
*/
Route::middleware('auth')->group(function () {
    Route::get('/dashboard', function () {
        return Inertia::render('Dashboard');
    })->middleware('verified')->name('dashboard');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::patch('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.update.password');

    Route::post('/group/{group}/toggle-follow', [GroupController::class, 'toggleFollow'])
        ->name('group.toggleFollow');

    Route::post('/reviews/{review}/report', [ReviewController::class, 'report'])
        ->name('reviews.report');
});

// Moderator-only actions
Route::middleware(['auth', 'role:admin|moderator'])->group(function () {
    Route::post('/reviews/{review}/hide',   [ReviewController::class, 'hide'])->name('reviews.hide');
    Route::post('/reviews/{review}/unhide', [ReviewController::class, 'unhide'])->name('reviews.unhide');
});

/*
|------------------------------------------------------------------------------
| Additional Custom Routes from Old Project
|------------------------------------------------------------------------------
*/
// NOTE: Changed from /users/... to /user/... and renamed route to user.show
Route::get('/user/{user}/{slug?}', [UserProfileController::class, 'show'])->name('user.show');

Route::get('/review-guidelines', function () {
    return Inertia::render('Static/ReviewGuidelines');
})->name('review.guidelines');

/*
   SERIES
*/
Route::get('/series', [SeriesController::class, 'index'])->name('series.index');
Route::get('/series/create', [SeriesController::class, 'create'])
    ->middleware('auth')
    ->name('series.create');
Route::post('/series', [SeriesController::class, 'store'])
    ->middleware('auth')
    ->name('series.store');
Route::get('/series/{series}', [SeriesController::class, 'show'])
    ->name('series.show');
Route::get('/series/{series}/edit', [SeriesController::class, 'edit'])
    ->middleware('auth')
    ->name('series.edit');
Route::post('/series/{series}', [SeriesController::class, 'update'])
    ->middleware('auth')
    ->name('series.update');
// allow rating without writing a review
Route::post('/series/{series}/rate', [ReviewController::class, 'rate'])
    ->middleware('auth')
    ->name('reviews.rate');

/*
   GROUPS
*/
Route::get('/groupslist', [GroupController::class, 'index'])->name('group.index');
Route::get('/group/create', [GroupController::class, 'create'])
    ->middleware('auth')
    ->name('group.create');
Route::post('/group', [GroupController::class, 'store'])
    ->middleware('auth')
    ->name('group.store');
Route::get('/group/{group}', [GroupController::class, 'show'])
    ->name('group.show');
Route::get('/group/{group}/edit', [GroupController::class, 'edit'])
    ->middleware('auth')
    ->name('group.edit');
Route::post('/group/{group}', [GroupController::class, 'update'])
    ->middleware('auth')
    ->name('group.update');

/*
   CHAPTERS
*/
Route::get('/chapters/create/{series}', [ChapterController::class, 'create'])
    ->middleware('auth')
    ->name('chapters.create');
Route::post('/chapters', [ChapterController::class, 'store'])
    ->middleware('auth')
    ->name('chapters.store');

// Short external redirect
Route::get('/extok/{code}', [ExternalLinkController::class, 'redirect'])->name('extok');

/*
   REVIEWS
*/
Route::middleware('auth')->group(function () {
    Route::post('/reviews', [ReviewController::class, 'store'])
        ->name('reviews.store');
    Route::put('/reviews/{review}', [ReviewController::class, 'update'])
        ->name('reviews.update');
    Route::delete('/reviews/{review}', [ReviewController::class, 'destroy'])
        ->name('reviews.destroy');
    Route::post('/reviews/{review}/like', [ReviewController::class, 'toggleLike'])
        ->name('reviews.like');
});

/*
   READING LIST
*/
Route::post('/reading-list', [ReadingListController::class, 'store'])
    ->middleware('auth')
    ->name('reading-list.store');
Route::post('/reading-list/update', [ReadingListController::class, 'update'])
    ->middleware('auth')
    ->name('reading-list.update');

/*
   Translation Group Portal
*/
Route::middleware('auth')->group(function () {
    Route::get('/translation-group-portal', [PortalController::class, 'index'])
        ->name('portal.index');

    Route::post('/portal/series', [SeriesController::class, 'store'])->name('portal.series.store');
    Route::post('/portal/group',  [GroupController::class, 'store'])->name('portal.group.store');
    Route::post('/portal/chapter',[ChapterController::class, 'store'])->name('portal.chapter.store');
    Route::post('/portal/problems',[ProblemController::class, 'store'])->name('portal.problems.store');
});

/*
|------------------------------------------------------------------------------
| Account Settings (optional separate section)
|------------------------------------------------------------------------------
*/
Route::middleware('auth')->group(function () {
    Route::get('/account', [AccountSettingsController::class, 'index'])
        ->name('account.settings');
    Route::post('/account', [AccountSettingsController::class, 'updateSettings'])
        ->name('account.update');
    Route::post('/account/password', [AccountSettingsController::class, 'updatePassword'])
        ->name('account.password.update');
    Route::post('/account/avatar', [AccountSettingsController::class, 'updateAvatar'])
        ->name('account.avatar.update');
});

/*
|------------------------------------------------------------------------------
| Breeze / Fortify auth routes
|------------------------------------------------------------------------------
*/
require __DIR__.'/auth.php';