<?php

namespace App\Nova\Actions;

use App\Models\Series;
use Illuminate\Bus\Queueable;
use Illuminate\Support\Collection;
use Laravel\Nova\Actions\Action;
use Laravel\Nova\Fields\ActionFields;
use Laravel\Nova\Fields\Select;
use Laravel\Nova\Http\Requests\NovaRequest;

class SetSeriesType extends Action
{
    use Queueable;

    public $name = 'Set Type…';

    public function handle(ActionFields $fields, Collection $models)
    {
        $type = $fields->type ?: null;
        if (!$type) {
            return Action::danger('Please choose a type.');
        }

        $ids = $models->pluck('id')->all();
        $updated = Series::whereIn('id', $ids)->update(['type' => $type]);

        return $updated > 0
            ? Action::message("Updated type for {$updated} series.")
            : Action::danger('Nothing updated.');
    }

    public function fields(NovaRequest $request)
    {
        $opts = array_combine(Series::TYPES, Series::TYPES);

        return [
            Select::make('Type', 'type')
                ->options($opts)
                ->displayUsingLabels()
                ->rules('required'),
        ];
    }
}
