<?php

namespace App\Nova\Actions;

use App\Models\Series;
use Illuminate\Bus\Queueable;
use Illuminate\Support\Collection;
use Laravel\Nova\Actions\Action;
use Laravel\Nova\Fields\ActionFields;
use Laravel\Nova\Http\Requests\NovaRequest;

class UnapproveSeries extends Action
{
    use Queueable;

    public $name = 'Unapprove Selected';

    public function handle(ActionFields $fields, Collection $models)
    {
        $ids = $models->pluck('id')->all();
        $updated = Series::whereIn('id', $ids)->update(['approved' => 0]);

        return $updated > 0
            ? Action::message("Unapproved {$updated} series.")
            : Action::danger('Nothing updated.');
    }
    public function fields(NovaRequest $request)
    {
        return [];
    }
}
