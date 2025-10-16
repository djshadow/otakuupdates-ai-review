<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Str;
use App\Models\Series;
use App\Models\Group;
use Illuminate\Support\Facades\Schema;

class SearchController extends Controller
{
    public function suggest(Request $r)
    {
        $q     = trim((string) $r->input('q', ''));
        $kind  = $r->input('kind', 'series'); // 'series' | 'group'
        $type  = $r->input('type');           // 'anime'|'manga'|'novel'|'drama'
        $limit = min(10, max(1, (int) $r->input('limit', 8)));

        if ($q === '') {
            return response()->json(['items' => []]);
        }

        /* -------------------- GROUPS -------------------- */
        if ($kind === 'group') {
            // build a safe select list for groups
            $gCols = ['id', 'slug', 'name'];
            if (Schema::hasColumn('groups', 'avatar')) {
                $gCols[] = 'avatar';
            } elseif (Schema::hasColumn('groups', 'image')) {
                $gCols[] = 'image';
            } elseif (Schema::hasColumn('groups', 'logo')) {
                $gCols[] = 'logo';
            }

            $rows = Group::query()
                ->when(Schema::hasColumn('groups', 'approved'), fn ($x) => $x->where('approved', 1))
                ->where('name', 'like', "%{$q}%")
                ->orderByRaw('name LIKE ? DESC', [$q . '%']) // prefix matches first
                ->orderBy('name')
                ->limit($limit)
                ->get($gCols);

            $items = $rows->map(function ($g) {
                // try common image fields in order
                $raw = $g->avatar ?? $g->image ?? $g->logo ?? null;

                return [
                    'id'        => $g->id,
                    'slug'      => $g->slug,
                    'title'     => $g->name,
                    'image_url' => $this->toImageUrl($raw),
                    'scope'     => 'group',
                ];
            });

            return response()->json(['items' => $items]);
        }

        /* -------------------- SERIES -------------------- */

        // Build a safe select list for series
        $sCols = ['id', 'title', 'slug', 'type'];
        // add whichever image-ish columns actually exist on your DB
        foreach (['image_url', 'image_path', 'cover', 'image'] as $col) {
            if (Schema::hasColumn('series', $col)) {
                $sCols[] = $col;
            }
        }

        $rows = Series::query()
            ->select($sCols)
            ->when($this->mapSeriesTypes($type), function ($qq, $types) {
                $qq->whereIn('type', $types);
            })
            ->where(function ($qq) use ($q) {
                $qq->where('title', 'LIKE', '%' . $q . '%');
                if (Schema::hasColumn('series', 'associated_names')) {
                    $qq->orWhere('associated_names', 'LIKE', '%' . $q . '%');
                }
            })
            ->orderByRaw('CASE WHEN title LIKE ? THEN 0 ELSE 1 END', [$q . '%'])
            ->limit($limit)
            ->get();

        $items = $rows->map(function ($s) {
            // Prefer existing fields in a sensible order
            $raw = $s->image_url
                ?? $s->image_path
                ?? $s->cover
                ?? $s->image
                ?? null;

            return [
                'id'        => $s->id,
                'slug'      => $s->slug,
                'title'     => $s->title,
                'type'      => $s->type,
                'image_url' => $this->toImageUrl($raw),
                'scope'     => 'series',
            ];
        });

        return response()->json(['items' => $items]);
    }

    private function mapSeriesTypes(?string $t): ?array
    {
        if (!$t) return null;
        $t = Str::of($t)->lower()->toString();

        return match ($t) {
            'anime'  => ['anime', 'donghua', 'aeni'],
            'manga'  => ['manga', 'manhua', 'manhwa'],
            'novel'  => ['webnovel', 'lightnovel', 'publishednovel', 'novel'],
            'drama'  => ['kdrama', 'cdrama', 'jdrama', 'drama'],
            default  => null,
        };
    }

    /**
     * Turn any stored path into an absolute, browser-usable URL.
     * Leaves absolute (http/https/data/blob) and root ("/...") paths alone.
     * Uses asset() for relative public paths like "images/cover.jpg" or "storage/...".
     */
    private function toImageUrl(?string $path): ?string
    {
        if (!$path) return null;
        $path = trim($path);
        if ($path === '') return null;

        if (Str::startsWith($path, ['http://', 'https://', 'data:', 'blob:', '/'])) {
            return $path;
        }
        return asset(ltrim($path, '/'));
    }
}
