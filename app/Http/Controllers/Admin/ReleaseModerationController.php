<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\ReleasePublisher;
use App\Models\Release;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;
use Inertia\Inertia;

class ReleaseModerationController extends Controller
{
    public function index(Request $request)
    {
        $filters = [
            'status'       => $request->input('status', 'pending'),
            'series_id'    => $request->integer('series_id') ?: null,
            'group_id'     => $request->integer('group_id') ?: null,
            'content_type' => $request->input('content_type') ?: null, // 'novel','manga','anime','drama'
            'q'            => trim((string) $request->input('q', '')),
            'from'         => $request->input('from') ?: null,
            'to'           => $request->input('to') ?: null,
            'sort'         => $request->input('sort', 'new'),
            'per_page'     => min(max((int) $request->input('per_page', 50), 10), 200),
        ];

        // Always use series.type. We'll normalize it in SQL.
        $exprSeriesType = "REPLACE(REPLACE(REPLACE(LOWER(TRIM(`type`)), ' ', ''), '-', ''), '_', '')";

        $query = Release::query()
            ->with([
                // include type if you want to show it in the table (optional)
                'series:id,slug,title,type',
                'group:id,slug,name',
                'source:id,name',
            ])
            ->when($filters['status'] && $filters['status'] !== 'all',
                fn ($qb) => $qb->where('status', $filters['status']))
            ->when($filters['series_id'],
                fn ($qb, $sid) => $qb->where('series_id', $sid))
            ->when($filters['group_id'],
                fn ($qb, $gid) => $qb->where('group_id', $gid))
            // Type filter via series.type (normalized)
            ->when($filters['content_type'], function ($qb) use ($filters, $exprSeriesType) {
                $normTerms = array_map([$this, 'normalizeToken'], $this->typeAliases($this->normalizeType($filters['content_type'])));
                $qb->whereHas('series', function ($sq) use ($exprSeriesType, $normTerms) {
                    $sq->where(function ($w) use ($exprSeriesType, $normTerms) {
                        foreach ($normTerms as $t) {
                            $w->orWhereRaw("{$exprSeriesType} = ?", [$t]);
                        }
                    });
                });
            })
            ->when($filters['q'], function ($qb) use ($filters) {
                $q = $filters['q'];
                $qb->where(function ($w) use ($q) {
                    $w->where('release_label', 'like', "%{$q}%")
                      ->orWhere('url', 'like', "%{$q}%");
                });
            })
            ->when($filters['from'], fn ($qb, $d) => $qb->whereDate('created_at', '>=', $d))
            ->when($filters['to'],   fn ($qb, $d) => $qb->whereDate('created_at', '<=', $d))
            ->orderByRaw($filters['sort'] === 'old'
                ? 'IFNULL(published_at, created_at) ASC'
                : 'IFNULL(published_at, created_at) DESC');

        $releases = $query->paginate($filters['per_page'])->withQueryString();

        // counts for header pills
        $counts = Release::selectRaw('status, COUNT(*) as c')->groupBy('status')->pluck('c', 'status');
        $summary = [
            'pending'  => (int) ($counts['pending'] ?? 0),
            'approved' => (int) ($counts['approved'] ?? 0),
            'rejected' => (int) ($counts['rejected'] ?? 0),
            'total'    => (int) Release::count(),
        ];

        return Inertia::render('Admin/Releases/Index', [
            'title'       => 'Moderate Releases',
            'releases'    => $releases,
            'filter'      => null,
            'filters'     => $filters,
            'counts'      => $summary,
            'typeColumn'  => 'type', // for UI info/debug if you need it
        ]);
    }

    public function pending(Request $request)
    {
        $request->merge(['status' => 'pending']);
        return $this->index($request);
    }

    public function approve(Release $release)
    {
        try {
            DB::transaction(function () use ($release) {
                $release->update([
                    'status'      => 'approved',
                    'approved_at' => now(),
                ]);

                app(ReleasePublisher::class)->publish($release);
            });
        } catch (QueryException $e) {
            return back()->with('error', 'Publish failed due to an existing chapter with the same title/date. The release was not approved.');
        } catch (\Throwable $e) {
            return back()->with('error', 'Publish failed: ' . $e->getMessage());
        }

        return back()->with('success', 'Release approved and published to chapters.');
    }

    public function reject(Release $release)
    {
        $release->update(['status' => 'rejected']);
        return back()->with('success', 'Release rejected.');
    }

    // ---- helpers ----

    private function normalizeType(?string $x): string
    {
        return strtolower(trim((string) $x));
    }

    private function normalizeToken(string $x): string
    {
        // lower + strip spaces, hyphens, underscores
        return str_replace([' ', '-', '_'], '', strtolower($x));
    }

    /**
     * Map coarse UI types to stored variants.
     */
    private function typeAliases(string $base): array
    {
        $map = [
            'novel' => ['novel', 'webnovel', 'web novel', 'lightnovel', 'light novel', 'publishednovel', 'published novel'],
            'manga' => ['manga', 'manhwa', 'manhua'],
            'anime' => ['anime', 'donghua', 'aeni'],
            'drama' => ['drama', 'kdrama', 'jdrama', 'cdrama', 'live action', 'live-action'],
        ];
        return $map[$base] ?? [$base];
    }
}
