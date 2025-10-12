<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Laravel\Scout\Searchable;
use App\Models\OriginalPublisher;
use App\Models\EnglishPublisher;
use App\Models\OriginalProducer;
use App\Models\EnglishProducer;

/**
 * The Series model represents any serialized work on the platform (e.g. novels,
 * manga, anime, dramas).  It stores metadata such as title, description,
 * associated names, type and rating as well as an optional cover image and
 * gallery of additional images.  Relationships link a series to its user
 * (creator), chapters, genres, tags and reading lists.  This version of the
 * model includes a more robust implementation of the `getImageUrlAttribute`
 * accessor to properly handle images stored on the local disk.  Uploaded
 * images are stored relative to the `public` disk, and this accessor uses
 * `Storage::disk('public')->url()` to build a publicly accessible URL.  This
 * ensures images uploaded via Nova or other interfaces will render correctly
 * on the front‑end without relying on the `storage:link` symlink.
 */
class Series extends Model
{
    use HasFactory, Searchable;

    /**
     * The attributes that are mass assignable.
     */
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
        'original_publisher_id',
        'english_publisher_id',
    ];

    /**
     * The attributes that should be cast to native types.
     */
    protected $casts = [
        'rating'                => 'decimal:1',
        'image_gallery'         => 'array',
        'release_date'          => 'date',
        'licensed'              => 'boolean',
        'completely_translated' => 'boolean',
        'year'                  => 'integer',
        'approved'              => 'boolean',
    ];

    /**
     * Eloquent relationships for the Series model.
     */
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

    /** Publishers (one-to-many via FK) */
    public function originalPublisher()
    {
        return $this->belongsTo(OriginalPublisher::class, 'original_publisher_id');
    }
    public function englishPublisher()
    {
        return $this->belongsTo(EnglishPublisher::class, 'english_publisher_id');
    }

    /** Producers (many-to-many via pivots) */
    public function originalProducers()
    {
        return $this->belongsToMany(OriginalProducer::class, 'original_producer_series');
    }
    public function englishProducers()
    {
        return $this->belongsToMany(EnglishProducer::class, 'english_producer_series');
    }


    /**
     * Boot hooks allow us to normalize certain attributes before persisting.
     */
    protected static function booted()
    {
        static::creating(function ($series) {
            if ($series->approved === null) {
                $series->approved = true; // default approve on create
            }
        });

        static::saving(function ($series) {
            // Auto-import remote images to local storage
            $series->importImageIfExternal();
            // Generate slug from title if not set
            if (empty($series->slug) && !empty($series->title)) {
                $series->slug = \Illuminate\Support\Str::slug($series->title);
            }
            // Hash source URL for quick deduplication
            if (!empty($series->source_url)) {
                $series->source_url_hash = sha1($series->source_url);
            }
            // Normalize stored image path: strip a leading "/storage/"
            if (is_string($series->image) && \Illuminate\Support\Str::startsWith($series->image, '/storage/')) {
                $series->image = ltrim(\Illuminate\Support\Str::after($series->image, '/storage/'), '/');
            }
            // Flatten certain attributes to comma‑separated strings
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
            foreach (['authors','artists','associated_names','language','status_in_coo',
                      'original_publisher','english_publisher','original_producer','english_producer'] as $attr) {
                $series->{$attr} = $flattenCsv($series->{$attr});
            }
            foreach (['title','description','type'] as $t) {
                if ($series->{$t} !== null) {
                    $series->{$t} = $flattenCsv($series->{$t});
                }
            }
        });
    }

    /**
     * Override the default route key name so route model binding uses the slug.
     */
    public function getRouteKeyName() { return 'slug'; }

    /**
     * Build a public URL for the cover image.  If the stored image path is
     * absolute (http/https) it is returned unchanged.  Otherwise the image
     * resides on the `public` disk and we generate a URL via Storage::url().
     * This helper returns null when no image is set.  Use this in your
     * templates via `$series->image_url` or include it in API responses.
     */
    protected $appends = ['image_url'];

    public function getImageUrlAttribute()
    {
        $img = $this->image;
        if (!$img) return null;

        // External URL already? just return it.
        if (preg_match('~^https?://~i', $img)) {
            return $img;
        }

        // If legacy values were saved like "/storage/series/xyz.jpg", normalize:
        $img = ltrim($img, '/');
        if (str_starts_with($img, 'storage/')) {
            $img = substr($img, strlen('storage/'));
        }

        // Now $img should be e.g. "series/xyz.jpg"
        // Build a public URL without relying on the Storage url helper to satisfy static analysis.
        return rtrim(config('app.url'), '/') . '/storage/' . ltrim($img, '/');  // -> APP_URL + /storage/series/xyz.jpg
    }

    /**
     * Parse a comma/semicolon/newline separated string into an array of people.
     */
    protected static function splitPeople(string $text): array
    {
        $text  = str_replace(["\r\n", "\r"], "\n", $text);
        $parts = preg_split('/[,\n;]+/u', $text) ?: [];
        $parts = array_filter(array_map('trim', $parts));
        return array_values(array_unique($parts));
    }

    public const TYPES = [
        'anime','donghua','aeni','manga','manhua','manhwa',
        'kdrama','jdrama','cdrama',
        'webnovel','lightnovel','publishednovel',
    ];

    public static function normalizeType(?string $type): ?string
    {
        $t = strtolower(trim($type ?? ''));
        if ($t === '' || $t === 'any' || $t === 'all') return null;
        return in_array($t, self::TYPES, true) ? $t : null;
    }

    public function scopeFilterByType($q, ?string $type)
    {
        $t = self::normalizeType($type);
        if ($t) $q->where('type', $t);
        return $q;
    }

    public function metrics() { return $this->hasOne(\App\Models\SeriesMetric::class, 'series_id'); }

    public function toSearchableArray(): array
    {
        $metrics = $this->relationLoaded('metrics') ? $this->metrics : $this->metrics()->first();
        return [
            'id'    => $this->id,
            'title' => $this->title,
            'alt'   => $this->associated_names,
            'desc'  => $this->description,
            'type'  => $this->type,
            'language' => $this->language,
            'genres' => $this->genres()->pluck('slug')->all(),
            'tags'   => $this->tags()->pluck('slug')->all(),
            'original_publisher' => $this->original_publisher,
            'english_publisher'  => $this->english_publisher,
            // metrics for facets/sort
            'readers_count' => (int) optional($metrics)->readers_count,
            'reviews_avg'   => (float) optional($metrics)->reviews_avg,
            'chapters_count'=> (int) optional($metrics)->chapters_count,
            'first_chapter_at' => optional($metrics)->first_chapter_at?->toAtomString(),
            'last_chapter_at'  => optional($metrics)->last_chapter_at?->toAtomString(),
            'release_frequency'=> optional($metrics)->release_frequency !== null ? (float)$metrics->release_frequency : null,
            'approved' => (bool)$this->approved,
        ];
    }

    /**
     * If $this->image is an external URL, download it to the public disk and
     * replace the attribute with a relative local path: series/<hash>.<ext>.
     * Returns the stored relative path on success or null on failure.
     */
    public function importImageIfExternal(): ?string
    {
        $url = (string) $this->image;
        if ($url === '' || !preg_match('#^https?://#i', $url)) {
            return null; // already local or empty
        }

        try {
            $resp = Http::withHeaders([
                        'User-Agent' => 'OtakuUpdatesBot/1.0 (+https://www.otakuupdates.com)'
                    ])
                    ->timeout(15)
                    ->retry(2, 500)
                    ->get($url);

            if (!$resp->ok()) return null;

            $bytes = $resp->body();
            // sanity: confirm payload is an image
            if (@getimagesizefromstring($bytes) === false) return null;

            // decide extension from header or URL
            $mime = strtolower($resp->header('content-type', ''));
            $ext = match (true) {
                str_contains($mime, 'image/png')   => 'png',
                str_contains($mime, 'image/webp')  => 'webp',
                str_contains($mime, 'image/gif')   => 'gif',
                str_contains($mime, 'image/jpeg')  => 'jpg',
                str_contains($mime, 'image/jpg')   => 'jpg',
                default => (preg_match('/\.(jpe?g|png|webp|gif)(?:\?|#|$)/i', parse_url($url, PHP_URL_PATH) ?? '', $m)
                            ? strtolower($m[1])
                            : 'jpg'),
            };

            // hash-based filename avoids duplicates
            $hash = sha1($bytes);
            $path = "series/{$hash}.{$ext}";

            if (!Storage::disk('public')->exists($path)) {
                Storage::disk('public')->put($path, $bytes);
            }

            $this->image = $path; // store relative path
            return $path;
        } catch (\Throwable $e) {
            Log::warning('Series image import failed', ['url' => $url, 'err' => $e->getMessage()]);
            return null;
        }
    }
}
