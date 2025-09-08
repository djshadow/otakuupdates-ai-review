<?php

namespace App\Nova\Filters;

use Illuminate\Http\Request;
use Laravel\Nova\Filters\Filter;

class MonitorStatus extends Filter
{
    public $name = 'Status';

    public function apply(Request $request, $query, $value)
    {
        return match ($value) {
            'running' => $query->whereNull('finished_at')->where('is_failed', 0),
            'failed'  => $query->where('is_failed', 1),
            'ok'      => $query->where('is_finished', 1)->where('is_failed', 0),
            default   => $query,
        };
    }

    public function options(Request $request)
    {
        return [
            'Running' => 'running',
            'Failed'  => 'failed',
            'Succeeded' => 'ok',
        ];
    }
}
