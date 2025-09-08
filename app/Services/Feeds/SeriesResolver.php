<?php

// app/Services/Feeds/SeriesResolver.php
namespace App\Services\Feeds;

use App\Models\Series;
use Illuminate\Support\Str;

class SeriesResolver
{
    /** Find by slug or title; create (minimal) if not exists */
    public function resolve(?string $seriesName, string $contentType): ?Series
    {
        if (!$seriesName) return null;

        $slug = Str::slug($seriesName);
        $normalizedType = TypeNormalizer::normalize($contentType);

        return Series::firstOrCreate(
            ['slug'=>$slug],
            ['title'=>$seriesName, 'type'=>$normalizedType, 'status'=>'ongoing']
        );
    }
}
