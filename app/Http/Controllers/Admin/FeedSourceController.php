<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessFeedSource;
use App\Models\FeedSource;
use App\Models\Group;
use App\Models\Release;
use App\Models\Series;
use App\Services\SourceRunner;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FeedSourceController extends Controller
{
    public function index()
    {
        $sources = FeedSource::orderByDesc('id')->paginate(25);

        return Inertia::render('Admin/Sources/Index', [
            'sources' => $sources,
        ]);
    }

    public function create()
    {
        return Inertia::render('Admin/Sources/Create', [
            'seriesOptions' => Series::orderBy('title')->get(['id','title']),
            'groupOptions'  => Group::orderBy('name')->get(['id','name']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        FeedSource::create($data);

        return redirect()->route('admin.sources.index')
            ->with('success', 'Source created.');
    }

    // NOTE: route param name MUST be {rssFeed} to match this signature (route below)
    public function edit(FeedSource $rssFeed)
    {
        if (is_string($rssFeed->rules) && $rssFeed->rules !== '') {
            $decoded = json_decode($rssFeed->rules, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $rssFeed->rules = $decoded;
            }
        }

        return Inertia::render('Admin/Sources/Edit', [
            'source'        => $rssFeed,
            'seriesOptions' => Series::orderBy('title')->get(['id','title']),
            'groupOptions'  => Group::orderBy('name')->get(['id','name']),
        ]);
    }

    public function update(Request $request, FeedSource $rssFeed)
    {
        $data = $this->validated($request);
        $rssFeed->update($data);

        return redirect()->route('admin.sources.index')
            ->with('success', 'Source updated.');
    }

    public function destroy(FeedSource $rssFeed)
    {
        $rssFeed->delete();

        return back()->with('success', 'Source deleted.');
    }

    // Items from this source (uses feed_source_id)
    // Route param MUST be {source} to bind here
    public function items(FeedSource $source)
    {
        $releases = Release::with(['series:id,title,slug,type', 'group:id,name,slug'])
            ->where('feed_source_id', $source->id)
            ->orderByDesc('id')
            ->paginate(50)
            ->withQueryString();

        return Inertia::render('Admin/Sources/Items', [
            'source'   => $source->only(['id','name','url']),
            'releases' => $releases,
        ]);
    }

    public function run(Request $request, FeedSource $rssFeed)
    {
        if (app()->environment('local')) {
            app(SourceRunner::class)->run($rssFeed->id);
            return back()->with('success', 'Source ran successfully.');
        }

        ProcessFeedSource::dispatch($rssFeed->id, optional($request->user())->id);
        return back()->with('success', 'Source queued to run.');
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'name'               => ['required','string','max:255'],
            'url'                => ['required','url'],
            'kind'               => ['required','in:rss,html'],
            'target'             => ['nullable','in:releases,series'], // NEW
            'content_type'       => ['required','in:novel,anime,manga,drama'],
            'selector'           => ['nullable','string'],
            'interval'           => ['nullable','integer','min:5','max:1440'],
            'active'             => ['boolean'],
            'backfill'           => ['boolean'],
            'paging_mode'        => ['nullable','in:,selector,template'],
            'next_link_selector' => ['nullable','string'],
            'page_url_template'  => ['nullable','string'],
            'backfill_max_pages' => ['nullable','integer','min:1','max:200'],
            'rpm'                => ['nullable','integer','min:1','max:600'],
            'rules'              => ['nullable','array'],
            'series_id'          => ['nullable','integer','exists:series,id'],
            'group_id'           => ['nullable','integer','exists:groups,id'],
            'auto_approve'       => ['boolean'],
        ]);

        $data['active']       = (bool)($data['active'] ?? false);
        $data['backfill']     = (bool)($data['backfill'] ?? false);
        $data['auto_approve'] = (bool)($data['auto_approve'] ?? false);
        $data['interval']     = (int)($data['interval'] ?? 20);
        $data['rpm']          = isset($data['rpm']) ? (int)$data['rpm'] : null;

        // default target to releases (chapters)
        $data['target']       = $data['target'] ?? 'releases';

        return $data;
    }
}
