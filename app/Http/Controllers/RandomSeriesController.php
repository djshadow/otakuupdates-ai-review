<?php
namespace App\Http\Controllers;

use App\Models\Series;
use Inertia\Inertia;

class RandomSeriesController extends Controller
{
    public function show()
    {
        // Only choose approved series
        $series = Series::where('approved', true)
            ->inRandomOrder()
            ->firstOrFail();

        // You could redirect to the series page directly
        return redirect()->route('series.show', $series->id);

        // OR: render a custom page that displays the series info
        // return Inertia::render('Series/Random', [
        //     'series' => $series,
        // ]);
    }
}
