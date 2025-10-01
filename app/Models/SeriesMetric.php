<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SeriesMetric extends Model
{
    protected $table = 'series_metrics';
    protected $primaryKey = 'series_id';
    public $incrementing = false;

    protected $fillable = [
        'series_id',
        'chapters_count',
        'readers_count',
        'reviews_count',
        'reviews_avg_rating',
        'first_chapter_at',
        'last_chapter_at',
        'release_frequency',
    ];

    protected $casts = [
        'chapters_count'     => 'integer',
        'readers_count'      => 'integer',
        'reviews_count'      => 'integer',
        'reviews_avg_rating' => 'decimal:2',
        'first_chapter_at'   => 'datetime',
        'last_chapter_at'    => 'datetime',
        'release_frequency'  => 'decimal:3',
    ];

    public function series()
    {
        return $this->belongsTo(Series::class, 'series_id');
    }
}
