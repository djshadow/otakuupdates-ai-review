<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Problem extends Model
{
    protected $fillable = [
        'user_id', 'subject', 'description',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
