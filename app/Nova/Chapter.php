<?php

namespace App\Nova;

use Laravel\Nova\Fields\ID;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Fields\Number;
use Laravel\Nova\Fields\URL;
use Laravel\Nova\Fields\Date;
use Laravel\Nova\Fields\BelongsTo;
use Laravel\Nova\Http\Requests\NovaRequest;

class Chapter extends Resource
{
    /**
     * The model the resource corresponds to.
     *
     * @var string
     */
    public static $model = \App\Models\Chapter::class;

    /**
     * The single value that should be used to represent the resource when being displayed.
     *
     * @var string
     */
    public static $title = 'title';

    /**
     * The columns that should be searched.
     *
     * @var array
     */
    public static $search = [
        'id', 'title', 'chapter_number'
    ];

    /**
     * Get the fields displayed by the resource.
     *
     * @param  \Laravel\Nova\Http\Requests\NovaRequest  $request
     * @return array
     */
    public function fields(NovaRequest $request)
    {
        return [
            ID::make()->sortable(),

            BelongsTo::make('Series')
                ->sortable()
                ->rules('required'),
            
            BelongsTo::make('Group')->nullable(),
            
            Text::make('Title')
                ->sortable()
                ->rules('required', 'max:255'),
            
            Number::make('Chapter Number')
                ->sortable()
                ->rules('nullable', 'integer'),
            
            URL::make('URL')
                ->rules('nullable', 'url'),

            Date::make('Date')
                ->rules('nullable', 'date'),
        ];
    }
}
