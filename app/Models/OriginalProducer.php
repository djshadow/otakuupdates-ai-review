<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Str;

class OriginalProducer extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'slug'];

    public function series()
    {
        return $this->belongsToMany(Series::class, 'original_producer_series');
    }

    protected static function booted()
    {
        static::creating(function ($m) {
            if (!$m->slug) $m->slug = Str::slug($m->name);
        });
    }
}
