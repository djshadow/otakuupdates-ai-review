<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class Tag extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'slug', 'description'];

    protected static function booted()
    {
        // Normalize slug always
        static::saving(function ($tag) {
            $tag->name = trim((string)$tag->name);
            $slug = Str::slug($tag->slug ?: $tag->name);
            $tag->slug = Str::limit($slug ?: ('tag-'.($tag->id ?? uniqid())), 191, '');
        });

        // Guard against accidental non-NU junk unless it's explicitly marked custom
        static::creating(function ($tag) {
            // Allow if this is a custom tag explicitly created by you
            if ($tag->is_custom) {
                return true;
            }
            // Allow if this slug already exists as an official NU tag (rare edge case)
            $existsNu = DB::table('tags')
                ->where('slug', $tag->slug)
                ->where('is_from_nu', true)
                ->exists();

            if (! $existsNu) {
                // Block accidental creation (e.g., from free-text importers)
                Log::warning('Blocked non-NU tag creation (not marked custom)', [
                    'name' => $tag->name, 'slug' => $tag->slug
                ]);
                return false;
            }
            return true;
        });
    }

}
