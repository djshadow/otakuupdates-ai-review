<?php

namespace App\Http\Controllers;

use App\Models\Series;
use App\Models\Review;
use App\Models\ReviewLike;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;

class ReviewController extends Controller
{
    use AuthorizesRequests;

    /**
     * Create or update a full review (rating + optional progress/body).
     * One review per user per series is enforced at DB level and here by upsert.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'series_id' => 'required|exists:series,id',
            'rating'    => 'required|integer|min:1|max:5',
            'progress'  => 'nullable|string|max:50',
            'body'      => 'nullable|string|min:10', // nullable now
        ]);

        $series = Series::findOrFail($data['series_id']);

        // Upsert the user's single review for this series
        $review = Review::firstOrNew([
            'series_id' => $series->id,
            'user_id'   => Auth::id(),
        ]);

        $review->rating   = $data['rating'];
        $review->progress = $data['progress'] ?? $review->progress;
        $review->body     = array_key_exists('body', $data) ? $data['body'] : $review->body;
        $review->save();

        return to_route('series.show', $series)->with('success', 'Review saved!');
    }

    public function update(Request $request, Review $review)
    {
        $this->authorize('update', $review);

        $data = $request->validate([
            'rating'   => 'required|integer|min:1|max:5',
            'progress' => 'nullable|string|max:50',
            'body'     => 'nullable|string|min:10',
        ]);

        $review->update($data);

        return to_route('series.show', $review->series)->with('success', 'Review updated!');
    }

    public function destroy(Review $review)
    {
        $this->authorize('delete', $review);

        $series = $review->series;
        $review->delete();

        return to_route('series.show', $series)->with('success', 'Review deleted.');
    }

    /**
     * Rating-only endpoint. Users can rate a series without a written review.
     * POST /series/{series}/rate  body: { rating: 1..5 }
     */
    public function rate(Request $request, Series $series)
    {
        $payload = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
        ]);

        $review = Review::firstOrNew([
            'series_id' => $series->id,
            'user_id'   => Auth::id(),
        ]);

        $review->rating = $payload['rating'];
        // do not touch body/progress here
        $review->save();

        return to_route('series.show', $series)->with('success', 'Rating saved!');
    }

    public function toggleLike(Review $review)
    {
        $userId = Auth::id();

        $existing = ReviewLike::where('review_id', $review->id)
            ->where('user_id', $userId)
            ->first();

        if ($existing) {
            $existing->delete();
        } else {
            ReviewLike::create([
                'review_id' => $review->id,
                'user_id'   => $userId,
            ]);
        }

        return to_route('series.show', $review->series);
    }
}
