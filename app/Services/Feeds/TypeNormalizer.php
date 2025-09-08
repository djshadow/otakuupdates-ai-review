<?php

// app/Services/Feeds/TypeNormalizer.php
namespace App\Services\Feeds;

class TypeNormalizer
{
    public static function normalize(string $type): string
    {
        $t = strtolower($type);
        if (in_array($t, ['anime','donghua','aeni'])) return 'anime';
        if (in_array($t, ['manga','manhwa','manhua'])) return 'manga';
        if (in_array($t, ['webnovel','publishednovel','lightnovel'])) return 'novel';
        if (in_array($t, ['kdrama','jdrama','cdrama'])) return 'drama';
        return $t;
    }
}
