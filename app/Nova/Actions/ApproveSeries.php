<?php

namespace App\Nova\Actions;

use App\Models\Series;
use Illuminate\Bus\Queueable;
use Illuminate\Support\Collection;
use Laravel\Nova\Actions\Action;
use Laravel\Nova\Fields\ActionFields;
use Laravel\Nova\Http\Requests\NovaRequest;

class ApproveSeries extends Action
{
    use Queueable;

    public $name = 'Approve Selected';

    public function handle(ActionFields $fields, Collection $models)
    {
        $ids = $models->pluck('id')->all();
        $updated = Series::whereIn('id', $ids)->update(['approved' => 1]);

        return $updated > 0
            ? Action::message("Approved {$updated} series.")
            : Action::danger('Nothing updated.');
    }

    public function fields(NovaRequest $request)
    {
        return [];
    }
}
