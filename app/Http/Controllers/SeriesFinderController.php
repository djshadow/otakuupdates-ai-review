<?php
namespace App\Http\Controllers;

use App\Models\Series;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SeriesFinderController extends Controller
{
    public function index(Request $request)
    {
        $query = Series::query()->where('approved', true);

        // Title search
        if ($title = $request->query('title')) {
            $query->where('title', 'like', "%{$title}%");
        }

        // Type filter (e.g. anime, manga, drama, webnovel, etc.)
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        // Genres filter (expect comma‑separated slugs)
        if ($genres = $request->query('genres')) {
            $genreSlugs = explode(',', $genres);
            $query->whereHas('genres', function ($q) use ($genreSlugs) {
                $q->whereIn('slug', $genreSlugs);
            });
        }

        // Tags filter (comma‑separated slugs)
        if ($tags = $request->query('tags')) {
            $tagSlugs = explode(',', $tags);
            $query->whereHas('tags', function ($q) use ($tagSlugs) {
                $q->whereIn('slug', $tagSlugs);
            });
        }

        // Minimum rating filter
        if ($minRating = $request->query('min_rating')) {
            $query->withAvg('reviews', 'rating')->having('reviews_avg_rating', '>=', $minRating);
        }

        // Paginate and pass filters for Inertia
        $seriesList = $query->paginate(20)->withQueryString();

        return Inertia::render('Series/Finder', [
            'seriesList' => $seriesList,
            'filters'    => $request->only('title', 'type', 'genres', 'tags', 'min_rating'),
        ]);
    }
}
