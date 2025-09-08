<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Chapter extends Model
{
    use HasFactory;

    protected $fillable = [
        'series_id',
        'group_id',
        'title',
        'chapter_number',
        'url',
        'date',
        'user_id',
        'approved',
    ];

    protected $casts = [
        'date' => 'date',
    ];

    public function series()
    {
        return $this->belongsTo(\App\Models\Series::class);
    }

    public function group()
    {
        return $this->belongsTo(Group::class);
    }

    public function user()
    {
        return $this->belongsTo(\App\Models\User::class);
    }
}
