<?php

namespace App\Nova;

use App\Models\EnglishProducer as Model;
use Laravel\Nova\Fields\ID;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Fields\BelongsToMany;
use Laravel\Nova\Http\Requests\NovaRequest;

class EnglishProducer extends Resource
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
                ->rules('required','max:255','unique:english_producers,name,{{resourceId}}'),

            Text::make('Slug')
                ->sortable()
                ->rules('required','max:255','unique:english_producers,slug,{{resourceId}}')
                ->hideWhenCreating(),

            BelongsToMany::make('Series', 'series', Series::class),
        ];
    }
}
