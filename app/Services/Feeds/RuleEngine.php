<?php

// app/Services/Feeds/RuleEngine.php
namespace App\Services\Feeds;

class RuleEngine
{
    /**
     * Apply include/exclude filters; clean title; alias map to canonical series name.
     * Returns null if excluded.
     */
    public function apply(?array $rules, array $item): ?array
    {
        if (!$rules) return $item;
        $title = $item['title'] ?? '';

        // Include
        if (!empty($rules['include']) && @preg_match('~'.$rules['include'].'~ui', $title) !== 1) {
            return null;
        }
        // Exclude
        if (!empty($rules['exclude']) && @preg_match('~'.$rules['exclude'].'~ui', $title) === 1) {
            return null;
        }
        // Title clean
        if (!empty($rules['title_clean'])) {
            $title = @preg_replace('~'.$rules['title_clean'].'~ui', '', $title) ?? $title;
            $title = trim(preg_replace('/\s+/', ' ', $title));
            $item['title'] = $title;
        }
        // Series alias (exact or regex keys)
        if (!empty($rules['aliases']) && is_array($rules['aliases']) && !empty($item['series'])) {
            foreach ($rules['aliases'] as $pat => $canon) {
                if (@preg_match('~'.$pat.'~ui', $item['series'])) {
                    $item['series'] = $canon;
                    break;
                }
            }
        }
        return $item;
    }
}
