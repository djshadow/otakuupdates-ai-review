<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Release;
use App\Models\Series;
use Illuminate\Http\Request;

class ItemCrudController extends Controller
{
    // ---------- SERIES ----------
    public function updateSeries(Request $request, Series $series)
    {
        // Validate only fields you want editable from the feed page
        $data = $request->validate([
            'title'                   => ['sometimes','string','max:255'],
            'description'             => ['nullable','string'],
            'associated_names'        => ['nullable','string'],
            'type'                    => ['nullable','in:anime,donghua,aeni,manga,manhua,manhwa,webnovel,lightnovel,publishednovel,kdrama,jdrama,cdrama'],
            'language'                => ['nullable','string','max:50'],
            'authors'                 => ['nullable','array'],
            'authors.*'               => ['string','max:255'],
            'artists'                 => ['nullable','array'],
            'artists.*'               => ['string','max:255'],
            'year'                    => ['nullable','integer','min:1800','max:2100'],
            'status_in_coo'           => ['nullable','string','max:100'],
            'licensed'                => ['nullable','boolean'],
            'completely_translated'   => ['nullable','boolean'],
            'original_publisher'      => ['nullable','string','max:255'],
            'english_publisher'       => ['nullable','string','max:255'],
            'original_producer'       => ['nullable','string','max:255'],
            'english_producer'        => ['nullable','string','max:255'],
            'image'                   => ['nullable','string','max:2048'], // keep as URL/path string
            'release_date'            => ['nullable','date'],
        ]);

        // Fill + save; casts on the model will handle arrays/bools/dates
        $series->fill($data)->save();

        return back()->with('success', 'Series updated.');
    }

    public function destroySeries(Series $series)
    {
        // If you want *hard* delete + clean junctions:
        $series->genres()->detach();
        $series->tags()->detach();
        $series->groups()->detach();

        // Be careful with these two — comment out if you don’t want cascade content deletion.
        $series->chapters()->delete();
        $series->reviews()->delete();

        $series->delete();

        return back()->with('success', 'Series deleted.');
    }

    // ---------- RELEASE (chapter feed item) ----------
    public function updateRelease(Request $request, Release $release)
    {
        $data = $request->validate([
            'release_label' => ['sometimes','string','max:255'],
            'published_at'  => ['nullable','date'],
            'status'        => ['nullable','in:pending,approved,rejected'],
            'series_id'     => ['nullable','exists:series,id'],
            'group_id'      => ['nullable','exists:groups,id'],
        ]);

        $release->update($data);

        return back()->with('success', 'Release updated.');
    }

    public function destroyRelease(Release $release)
    {
        $release->delete();
        return back()->with('success', 'Release deleted.');
    }
}
