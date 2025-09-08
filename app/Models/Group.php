<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Group extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'website',
        'user_id',
        'approved',
    ];

    public function getRouteKeyName() {
        return 'slug';
    }

    // If you want the group user (creator)
    public function user()
    {
        return $this->belongsTo(\App\Models\User::class);
    }

    public function chapters() {
        return $this->hasMany(Chapter::class);
    }

    public function series() {
        return $this->belongsToMany(Series::class, 'group_series');
    }

    // Add the many-to-many relationship with users (followers)
    public function followers() {
        return $this->belongsToMany(\App\Models\User::class, 'group_user', 'group_id', 'user_id');
    }

    protected static function booted()
    {
        static::saving(function ($group) {
            if (empty($group->slug)) {
                $group->slug = Str::slug($group->name);
            }
        });
    }
    
    // If groups do NOT have reviews, DO NOT load them in controllers.
}
