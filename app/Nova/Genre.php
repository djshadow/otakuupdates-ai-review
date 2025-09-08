<?php

namespace App\Nova;

use Laravel\Nova\Fields\ID;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Fields\Textarea;
use Laravel\Nova\Http\Requests\NovaRequest;

class Genre extends Resource
{
    public static $model = \App\Models\Genre::class;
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
                ->hideWhenCreating(), // Optionally hide slug so it's auto-generated

            Textarea::make('Description')
                ->alwaysShow()
                ->rules('nullable'),
        ];
    }
}
