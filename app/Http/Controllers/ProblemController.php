<?php

namespace App\Http\Controllers;

use App\Models\Problem;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;

class ProblemController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'subject' => 'nullable|string|max:255',
            'description' => 'required|string',
        ]);

        Problem::create([
            'user_id' => Auth::id(),
            'subject' => $data['subject'] ?? '',
            'description' => $data['description'],
        ]);

        return back()->with('success', 'Problem reported successfully!');
    }
}
