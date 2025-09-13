<?php

namespace App\Http\Controllers;

use App\Models\Review;
use App\Models\ReviewLike;
use Illuminate\Support\Facades\Auth;

class ReviewLikeController extends Controller
{
    public function toggle(Review $review)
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

        return back();
    }
}
