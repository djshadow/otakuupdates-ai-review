<?php

// app/Models/FeedSource.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class FeedSource extends Model
{
    use HasFactory;

    protected $table = 'feed_sources';

    protected $fillable = [
        'name','url','kind','target','content_type','selector','interval','active','backfill',
        'paging_mode','next_link_selector','page_url_template','backfill_max_pages','rpm',
        'rules','series_id','group_id','auto_approve',
    ];

    protected $casts = [
        'rules'        => 'array',   // <— IMPORTANT
        'active'       => 'boolean',
        'backfill'     => 'boolean',
        'auto_approve' => 'boolean',
        'interval'     => 'integer',
        'rpm'          => 'integer',
        'series_id'    => 'integer',
        'group_id'     => 'integer',
        'last_fetched_at' => 'datetime',
    ];

    public function series() { return $this->belongsTo(Series::class); }
    public function group()  { return $this->belongsTo(Group::class); }
    public function releases() { return $this->hasMany(Release::class); }
}
