<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Review extends Model
{
    use HasFactory;

    protected $fillable = [
        'series_id',
        'user_id',
        'rating',
        'progress', // e.g. "v10c1"
        'body',     // <-- use 'body' to match your migration
    ];

    public function series()
    {
        return $this->belongsTo(Series::class);
    }

    public function user()
    {
        return $this->belongsTo(\App\Models\User::class);
    }

    public function likes()
    {
        return $this->hasMany(ReviewLike::class);
    }

    public function reports() {
        return $this->hasMany(\App\Models\ReviewReport::class);
    }
}
