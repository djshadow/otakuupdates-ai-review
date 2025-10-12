<?php

namespace App\Nova;

use App\Models\OriginalPublisher as Model;
use Laravel\Nova\Fields\ID;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Fields\HasMany;
use Laravel\Nova\Http\Requests\NovaRequest;

class OriginalPublisher extends Resource
{
    public static $model = Model::class;
    public static $title = 'name';
    public static $search = ['id','name','slug'];

    public function fields(NovaRequest $request)
    {
        return [
            ID::make()->sortable(),

            Text::make('Name')
                ->sortable()
                ->rules('required','max:255','unique:original_publishers,name,{{resourceId}}'),

            Text::make('Slug')
                ->sortable()
                ->rules('required','max:255','unique:original_publishers,slug,{{resourceId}}')
                ->hideWhenCreating()
                ->help('Generated from Name by default.'),

            HasMany::make('Series', 'series', Series::class),
        ];
    }
}
