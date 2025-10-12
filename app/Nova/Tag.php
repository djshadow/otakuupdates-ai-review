<?php

namespace App\Nova;

use Laravel\Nova\Fields\ID;
use Laravel\Nova\Fields\Boolean;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Fields\Textarea;
use Laravel\Nova\Http\Requests\NovaRequest;

class Tag extends Resource
{
    public static $model = \App\Models\Tag::class;
    public static $title = 'name';
    public static $search = [
        'id', 'name', 'slug', 'description',
    ];

    public function fields(NovaRequest $request)
    {
        return [
            ID::make()->sortable(),

            Text::make('Name')
                ->sortable()
                ->rules('required', 'max:255'),

            Text::make('Slug')
                ->sortable()
                ->rules('required', 'max:255')
                ->hideWhenCreating() // Optionally hide slug so it's auto-generated
                ->help('Leave blank to auto-generate from name.'),

            Textarea::make('Description')
                ->alwaysShow()
                ->rules('nullable'),
            Boolean::make('Custom', 'is_custom')
            ->withMeta(['value' => true])     // default checked when creating
            ->help('Custom tags are kept during NU sync purges.'),
        ];
    }
}
