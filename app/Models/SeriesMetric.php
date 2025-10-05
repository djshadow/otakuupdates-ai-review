<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SeriesMetric extends Model
{
    protected $table = 'series_metrics';
    protected $primaryKey = 'series_id';
    public $incrementing = false;

    protected $fillable = [
        'series_id','readers_count','reviews_count','reviews_avg','chapters_count',
        'first_chapter_at','last_chapter_at','release_frequency',
    ];

    protected $casts = [
        'reviews_avg'       => 'decimal:2',
        'release_frequency' => 'decimal:3',
        'first_chapter_at'  => 'datetime',
        'last_chapter_at'   => 'datetime',
    ];

    public function series() { return $this->belongsTo(Series::class); }
}
