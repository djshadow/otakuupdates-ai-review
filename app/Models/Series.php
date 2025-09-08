<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;

class Series extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'title',
        'description',
        'associated_names',
        'type',
        'rating',
        'image',
        'image_gallery',
        'release_date',
        'approved',

        // ingest/dedupe
        'source_url',
        'source_url_hash',

        // rich metadata
        'language',
        'authors',
        'artists',
        'year',
        'status_in_coo',
        'licensed',
        'completely_translated',
        'original_publisher',
        'english_publisher',
        'original_producer',
        'english_producer',
    ];

    protected $casts = [
        'rating'                 => 'decimal:1',
        'image_gallery'          => 'array',
        'release_date'           => 'date',
        'licensed'               => 'boolean',
        'completely_translated'  => 'boolean',
        'year'                   => 'integer',
    ];

    // ---------------- Relations ----------------
    public function user()     { return $this->belongsTo(\App\Models\User::class); }
    public function chapters() { return $this->hasMany(\App\Models\Chapter::class); }
    public function genres()   { return $this->belongsToMany(Genre::class, 'genre_series'); }
    public function tags()     { return $this->belongsToMany(Tag::class, 'series_tag'); }
    public function reviews()  { return $this->hasMany(Review::class); }
    public function readers()
    {
        return $this->belongsToMany(User::class, 'reading_lists')
            ->withPivot('status')->withTimestamps();
    }
    public function groups()   { return $this->belongsToMany(Group::class, 'group_series'); }

    // ---------------- Hooks ----------------
    protected static function booted()
    {
        static::saving(function ($series) {
            // Slug
            if (empty($series->slug) && !empty($series->title)) {
                $series->slug = \Illuminate\Support\Str::slug($series->title);
            }

            // Hash
            if (!empty($series->source_url)) {
                $series->source_url_hash = sha1($series->source_url);
            }

            // Normalize stored image path: strip a leading "/storage/"
            if (is_string($series->image) && \Illuminate\Support\Str::startsWith($series->image, '/storage/')) {
                $series->image = ltrim(\Illuminate\Support\Str::after($series->image, '/storage/'), '/');
            }

            // IMPORTANT: DB columns are TEXT, not JSON.
            // Never convert to arrays here; instead, if any arrays slipped in, flatten to "a, b, c".
            $flattenCsv = function ($val) {
                if (is_array($val)) {
                    $flat = [];
                    $it = new \RecursiveIteratorIterator(new \RecursiveArrayIterator($val));
                    foreach ($it as $v) {
                        $v = trim((string)$v);
                        if ($v !== '') $flat[] = $v;
                    }
                    $flat = array_values(array_unique(array_filter($flat, fn ($x) => $x !== '')));
                    return $flat ? implode(', ', $flat) : null;
                }
                if ($val === null) return null;
                $s = preg_replace('/\s+/u', ' ', trim((string)$val));
                return $s === '' ? null : $s;
            };

            foreach (['authors', 'artists', 'associated_names', 'language', 'status_in_coo',
                    'original_publisher', 'english_publisher', 'original_producer', 'english_producer'] as $attr) {
                $series->{$attr} = $flattenCsv($series->{$attr});
            }

            // (Optional) normalize description/title a bit
            foreach (['title', 'description', 'type'] as $t) {
                if ($series->{$t} !== null) {
                    $series->{$t} = $flattenCsv($series->{$t});
                }
            }
        });
    }

    public function getRouteKeyName() { return 'slug'; }

    // Public URL for templates / Nova previews
    public function getImageUrlAttribute(): ?string
    {
        if (!$this->image) return null;

        // Already absolute?
        if (preg_match('#^https?://#i', $this->image)) {
            return $this->image;
        }

        // Legacy "/storage/..." in DB
        if (Str::startsWith($this->image, '/storage/')) {
            return $this->image;
        }

        // Normal case: relative path on 'public' disk
        // Use asset() helper to build a public URL for files stored on the "public" disk.
        return asset('storage/' . ltrim($this->image, '/'));
    }

    // --------------- Helpers ---------------
    protected static function splitPeople(string $text): array
    {
        $text  = str_replace(["\r\n", "\r"], "\n", $text);
        $parts = preg_split('/[,\n;]+/u', $text) ?: [];
        $parts = array_filter(array_map('trim', $parts));
        return array_values(array_unique($parts));
    }
}
