<?php

// app/Services/Feeds/TitleParser.php
namespace App\Services\Feeds;

class TitleParser
{
    /**
     * Return ['series' => string|null, 'chapter' => string|null, 'label' => string]
     */
    public function parse(string $title): array
    {
        $label = trim($title);

        // Try bracket prefix: [Series] c123 / v1c3 etc
        if (preg_match('/^\s*\[([^\]]+)\]\s*(.+)$/u', $title, $m)) {
            $series = trim($m[1]);
            return ['series'=>$series, 'chapter'=>$m[2] ?? null, 'label'=>$label];
        }

        // Try "Series - Chapter 123" or "Series c123" style
        if (preg_match('/^(.*?)[\s\-:–]+(ch(?:apter)?\.?\s*\d+.*)$/i', $title, $m)) {
            return ['series'=>trim($m[1]), 'chapter'=>trim($m[2]), 'label'=>$label];
        }

        // Last resort: try "V1C23" inside
        if (preg_match('/(v\d+\s*)?c(?:h(?:apter)?)?\.?\s*\d+/i', $title, $m)) {
            return ['series'=>null, 'chapter'=>trim($m[0]), 'label'=>$label];
        }

        return ['series'=>null, 'chapter'=>null, 'label'=>$label];
    }
}
