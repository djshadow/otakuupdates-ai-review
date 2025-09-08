<?php

namespace App\Http\Controllers;

use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ReviewController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'series_id' => 'required|exists:series,id',
            'rating' => 'required|integer|min:0|max:5',
            'body' => 'required|string|min:10',
        ]);

        $review = new Review();
        $review->series_id = $data['series_id'];
        $review->user_id = Auth::id();
        $review->rating = $data['rating'];
        $review->body = $data['body'];
        $review->save();

        return redirect()->route('series.show', $data['series_id'])
            ->with('success', 'Review posted!');
    }
}
