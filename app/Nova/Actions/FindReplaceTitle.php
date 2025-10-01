<?php

namespace App\Nova\Actions;

use App\Models\Series;
use Illuminate\Bus\Queueable;
use Illuminate\Support\Collection;
use Laravel\Nova\Actions\Action;
use Laravel\Nova\Fields\ActionFields;
use Laravel\Nova\Fields\Boolean;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Http\Requests\NovaRequest;

class FindReplaceTitle extends Action
{
    use Queueable;

    public $name = 'Find & Replace in Title';

    public function handle(ActionFields $fields, Collection $models)
    {
        $find = (string) $fields->find;
        $replace = (string) $fields->replace;
        $caseSensitive = (bool) $fields->case_sensitive;

        if ($find === '') {
            return Action::danger('Find text cannot be empty.');
        }

        $updated = 0;
        /** @var Series $series */
        foreach ($models as $series) {
            $old = $series->title ?? '';
            $new = $caseSensitive
                ? str_replace($find, $replace, $old)
                : str_ireplace($find, $replace, $old);

            if ($new !== $old) {
                $series->title = $new;
                $series->save();
                $updated++;
            }
        }

        return $updated > 0
            ? Action::message("Updated titles for {$updated} series.")
            : Action::danger('No titles changed.');
    }

    public function fields(NovaRequest $request)
    {
        return [
            Text::make('Find', 'find')->rules('required'),
            Text::make('Replace With', 'replace')->nullable(),
            Boolean::make('Case Sensitive', 'case_sensitive')->default(false),
        ];
    }
}
