<?php

namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * Class SeriesListingController
 *
 * Provides an alphabetised listing of all approved series across every
 * medium (anime, manga, drama, novels, etc.).  Users can filter the
 * listing by title, by the first letter of the title, or by type.  The
 * controller returns a paginated list of series together with filter
 * metadata to the corresponding Inertia page.  The page allows the
 * visitor to quickly browse or search for a series without using the
 * advanced finder.
 */
class SeriesListingController extends Controller
{
    /**
     * Display a paginated list of approved series with optional filters.
     */
    public function index(Request $request)
    {
        $query = Series::query()->where('approved', true);

        // Filter by search term in title
        if ($title = $request->query('title')) {
            $query->where('title', 'like', "%{$title}%");
        }

        // Filter by type (exact match)
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        // Filter by first letter of the title (case insensitive).  When the
        // letter is "0-9" we select titles starting with a digit.
        if ($letter = $request->query('letter')) {
            if ($letter === '0-9') {
                $query->whereRaw('LEFT(title, 1) REGEXP "^[0-9]"');
            } else {
                $query->whereRaw('LEFT(title, 1) = ?', [$letter]);
            }
        }

        // Order alphabetically by title
        $query->orderBy('title');

        $seriesList = $query
            ->select('id', 'title', 'slug', 'type', 'image')
            ->with(['genres:genres.id,name,slug', 'tags:tags.id,name,slug'])
            ->paginate(30)
            ->withQueryString();

        // Define the available types.  These mirror the options used
        // elsewhere in the application.  Feel free to extend this array
        // when new types are introduced.
        $types = [
            'anime', 'donghua', 'aeni', 'manga', 'manhua', 'manhwa',
            'kdrama', 'jdrama', 'cdrama', 'lightnovel', 'publishednovel', 'novel',
        ];

        // Generate the list of letters for the A‑Z filter bar.  Include a
        // special "0-9" entry for numeric titles.
        $letters = array_merge(['0-9'], range('A', 'Z'));

        return Inertia::render('Series/Listing', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('title', 'type', 'letter'),
            'types'      => $types,
            'letters'    => $letters,
        ]);
    }
}