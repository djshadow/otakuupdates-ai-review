<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Laravel\Scout\Searchable;
use App\Models\OriginalPublisher;
use App\Models\EnglishPublisher;
use App\Models\OriginalProducer;
use App\Models\EnglishProducer;

class Series extends Model
{
    use HasFactory, Searchable;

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

        // new FKs
        'original_publisher_id',
        'english_publisher_id',
    ];

    protected $casts = [
        'rating'                => 'decimal:1',
        'image_gallery'         => 'array',
        'release_date'          => 'date',
        'licensed'              => 'boolean',
        'completely_translated' => 'boolean',
        'year'                  => 'integer',
        'approved'              => 'boolean',
    ];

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

    protected static function booted()
    {
        static::creating(function ($series) {
            if ($series->approved === null) {
                $series->approved = true;
            }
        });

        static::saving(function ($series) {
            // Pull remote image locally if needed
            $series->importImageIfExternal();

            // Slug + source hash hygiene
            if (empty($series->slug) && !empty($series->title)) {
                $series->slug = \Illuminate\Support\Str::slug($series->title);
            }
            if (!empty($series->source_url)) {
                $series->source_url_hash = sha1($series->source_url);
            }

            // Normalize stored image path: strip a leading "/storage/"
            if (is_string($series->image) && \Illuminate\Support\Str::startsWith($series->image, '/storage/')) {
                $series->image = ltrim(\Illuminate\Support\Str::after($series->image, '/storage/'), '/');
            }

            // Flatten common text attributes, but **do NOT** touch the removed legacy columns.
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

            foreach (['authors','artists','associated_names','language','status_in_coo'] as $attr) {
                if (array_key_exists($attr, $series->getAttributes())) {
                    $series->{$attr} = $flattenCsv($series->{$attr});
                }
            }
            foreach (['title','description','type'] as $t) {
                if ($series->{$t} !== null) {
                    $series->{$t} = $flattenCsv($series->{$t});
                }
            }
        });
    }

    public function getRouteKeyName() { return 'slug'; }

    protected $appends = ['image_url'];

    public function getImageUrlAttribute()
    {
        $img = $this->image;
        if (!$img) return null;

        if (preg_match('~^https?://~i', $img)) {
            return $img;
        }

        $img = ltrim($img, '/');
        if (str_starts_with($img, 'storage/')) {
            $img = substr($img, strlen('storage/'));
        }

        return rtrim(config('app.url'), '/') . '/storage/' . ltrim($img, '/');
    }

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

            // Use FK relations for publisher names (legacy text cols are gone)
            'original_publisher' => optional($this->originalPublisher)->name,
            'english_publisher'  => optional($this->englishPublisher)->name,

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

    public function importImageIfExternal(): ?string
    {
        $url = (string) $this->image;
        if ($url === '' || !preg_match('#^https?://#i', $url)) {
            return null;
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
            if (@getimagesizefromstring($bytes) === false) return null;

            $mime = strtolower($resp->header('content-type', ''));
            $ext = match (true) {
                str_contains($mime, 'image/png')   => 'png',
                str_contains($mime, 'image/webp')  => 'webp',
                str_contains($mime, 'image/gif')   => 'gif',
                str_contains($mime, 'image/jpeg'), str_contains($mime, 'image/jpg') => 'jpg',
                default => (preg_match('/\.(jpe?g|png|webp|gif)(?:\?|#|$)/i', parse_url($url, PHP_URL_PATH) ?? '', $m)
                            ? strtolower($m[1])
                            : 'jpg'),
            };

            $hash = sha1($bytes);
            $path = "series/{$hash}.{$ext}";

            if (!Storage::disk('public')->exists($path)) {
                Storage::disk('public')->put($path, $bytes);
            }

            $this->image = $path;
            return $path;
        } catch (\Throwable $e) {
            Log::warning('Series image import failed', ['url' => $url, 'err' => $e->getMessage()]);
            return null;
        }
    }
}
