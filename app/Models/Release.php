<?php

// app/Models/Release.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Release extends Model
{

    protected $fillable = [
        'feed_source_id','series_id','group_id',
        'release_label','link','external_url','external_id',
        'release_date','status','url','published_at','approved_at'
    ];

    protected $casts = [
        'approved_at'  => 'datetime',
        'published_at' => 'datetime',
    ];

    public function source() { return $this->belongsTo(FeedSource::class,'feed_source_id'); }
    public function series() { return $this->belongsTo(Series::class); }
    public function group()  { return $this->belongsTo(Group::class); }
}
