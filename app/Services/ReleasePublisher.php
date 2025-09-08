<?php

namespace App\Services;

use App\Models\Chapter;
use App\Models\Release;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ReleasePublisher
{
    /**
     * Create or update a Chapter from an approved Release.
     * Merge-by either key:
     *  - (series_id, url_hash) when URL present
     *  - else (series_id, title, date)
     */
    public function publish(Release $release): Chapter
    {
        if (!$release->series_id) {
            throw new \RuntimeException('Release must have a series_id to publish a chapter.');
        }

        $dateForChapter = $this->normalizeDate($release->published_at);
        $hash = $release->url ? sha1((string) $release->url) : null;

        // Try to find an existing chapter by url_hash first (if we have a URL)…
        $query = Chapter::where('series_id', $release->series_id);
        $existing = null;

        if ($hash) {
            $existing = (clone $query)->where('url_hash', $hash)->first();
        }

        // …otherwise (or if not found by hash) try by (title, date)
        if (!$existing) {
            // If your `chapters.date` is DATE, equality is fine; if it's DATETIME, use whereDate().
            $existing = (clone $query)
                ->where('title', $release->release_label)
                ->whereDate('date', Carbon::parse($dateForChapter)->toDateString())
                ->first();
        }

        $payload = [
            'group_id'      => $release->group_id,
            'title'         => $release->release_label,
            'date'          => $dateForChapter,                 // ensure set every time
            'url'           => $release->url,
            'url_hash'      => $hash,                           // may be null
            'chapter_number'=> $this->extractIntChapterNumber($release->release_label, (string)$release->url),
        ];

        // Clean nulls so we don't overwrite non-null with null unless intended
        $payload = array_filter(
            $payload,
            static fn($v) => !is_null($v)
        );

        if ($existing) {
            $existing->fill($payload)->save();
            return $existing;
        }

        // No existing row; create using the appropriate natural key
        $attrs = ['series_id' => $release->series_id] + (
            $hash
                ? ['url_hash' => $hash]                                   // URL present
                : ['title' => $release->release_label, 'date' => $dateForChapter] // fallback key
        );

        return Chapter::create($attrs + $payload);
    }

    protected function normalizeDate($value): string
    {
        // Store as date-string consistently; adjust if your column is DATETIME
        return $value ? Carbon::parse($value)->toDateString() : now()->toDateString();
    }

    protected function extractIntChapterNumber(string $title, string $url): ?int
    {
        $patterns = [
            '/\b(?:chapter|chap|ch\.?|c)\s*([0-9]+(?:\.[0-9]+)?)/i',
            '/\b([0-9]+(?:\.[0-9]+)?)\b(?!\.\w)/',
        ];
        foreach ($patterns as $re) {
            if (preg_match($re, $title, $m)) {
                return (int) floatval($m[1]);
            }
        }
        $urlPatterns = [
            '/(?:chapter|chap|ch|c)[-_\/ ]*([0-9]+(?:\.[0-9]+)?)/i',
            '/\/([0-9]+(?:\.[0-9]+)?)\/?$/',
        ];
        foreach ($urlPatterns as $re) {
            if (preg_match($re, $url, $m)) {
                return (int) floatval($m[1]);
            }
        }
        return null;
    }
}
