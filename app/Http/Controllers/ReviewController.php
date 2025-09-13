<?php

namespace App\Http\Controllers;

use App\Models\Review;
use App\Models\ReviewLike;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
class ReviewController extends Controller

{
    use AuthorizesRequests;

    public function store(Request $request)

    {
        $data = $request->validate([
            'series_id' => 'required|exists:series,id',
            'rating'    => 'required|integer|min:1|max:5',
            'progress'  => 'nullable|string|max:50',
            'body'      => 'required|string|min:10',
        ]);

        $review = new Review();
        $review->series_id = $data['series_id'];
        $review->user_id   = Auth::id();
        $review->rating    = $data['rating'];
        $review->progress  = $data['progress'] ?? null;
        $review->body      = $data['body'];
        $review->save();

        // back to series page
        return redirect()->route('series.show', $data['series_id'])
            ->with('success', 'Review posted!');
    }

    public function update(Request $request, Review $review)
    {
        $this->authorize('update', $review); // optional if you add a policy

        $data = $request->validate([
            'rating'   => 'required|integer|min:1|max:5',
            'progress' => 'nullable|string|max:50',
            'body'     => 'required|string|min:10',
        ]);

        $review->update($data);

        return back()->with('success', 'Review updated!');
    }

    public function destroy(Review $review)
    {
        $this->authorize('delete', $review); // optional if you add a policy
        $review->delete();

        return back()->with('success', 'Review deleted.');
    }

    public function toggleLike(Review $review)
    {
        $userId = Auth::id();

        $like = ReviewLike::where('review_id', $review->id)
            ->where('user_id', $userId)
            ->first();

        if ($like) {
            $like->delete();
        } else {
            ReviewLike::create([
                'review_id' => $review->id,
                'user_id'   => $userId,
            ]);
        }

        return back();
    }
}
