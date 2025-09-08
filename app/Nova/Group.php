<?php

namespace App\Nova;

use Laravel\Nova\Fields\ID;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Fields\Trix;
use Laravel\Nova\Fields\BelongsToMany;
use Illuminate\Http\Request;

class Group extends Resource
{
    public static $model = \App\Models\Group::class;

    public static $title = 'name';

    public static $search = [
        'id', 'name',
    ];

    public function fields(Request $request)
    {
        return [
            ID::make()->sortable(),
            Text::make('Name')
                ->sortable()
                ->rules('required', 'max:255'),
            Trix::make('Description')->nullable(),
            Text::make('Website')
                ->sortable()
                ->rules('nullable', 'max:255'),
            BelongsToMany::make('Series'),
        ];
    }
}
