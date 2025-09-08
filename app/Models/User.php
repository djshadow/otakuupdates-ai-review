<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;
use Illuminate\Support\Str;
use App\Models\Series;

class User extends Authenticatable
{
    use HasFactory, Notifiable, HasRoles;

    protected $fillable = [
        'name',
        'email',
        'password',
        'avatar',
        'timezone',
        'date_format',
        'alerts_enabled',
        'privacy_settings',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'alerts_enabled'    => 'boolean',
        'privacy_settings'  => 'array',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Reading list for this user (pivot: reading_lists).
     */
    public function readingLists()
    {
        return $this->belongsToMany(\App\Models\Series::class, 'reading_lists', 'user_id', 'series_id')
            ->withPivot('status')
            ->withTimestamps();
    }

    /**
     * Optional alias so existing code calling readingList() keeps working.
     */
    public function readingList()
    {
        return $this->readingLists();
    }

    public function followedGroups()
    {
        return $this->belongsToMany(\App\Models\Group::class, 'group_user', 'user_id', 'group_id');
    }

    // Ensure a default avatar is returned if none is set.
    public function getAvatarAttribute($value)
    {
        return $value ?: asset('images/default-avatar.png');
    }

    // Add this accessor so that if no slug is stored, it returns a slugified name.
    public function getSlugAttribute($value)
    {
        return $value ?: Str::slug($this->name);
    }
}
