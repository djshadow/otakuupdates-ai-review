<?php

namespace App\Nova;

use Illuminate\Support\Facades\Storage;
use Laravel\Nova\Fields\Boolean;
use Laravel\Nova\Fields\Code;
use Laravel\Nova\Fields\Date;
use Laravel\Nova\Fields\HasMany;
use Laravel\Nova\Fields\ID;
use Laravel\Nova\Fields\Image;
use Laravel\Nova\Fields\Number;
use Laravel\Nova\Fields\Select;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Fields\Textarea;
use Laravel\Nova\Fields\BelongsTo;
use Laravel\Nova\Fields\BelongsToMany;
use Laravel\Nova\Http\Requests\NovaRequest;
use App\Nova\Actions\ApproveSeries;
use App\Nova\Actions\UnapproveSeries;
use App\Nova\Actions\SetSeriesType;
use App\Nova\Actions\FindReplaceTitle;

class Series extends Resource
{
    public static $model = \App\Models\Series::class;
    public static $title = 'title';
    public static $search = ['id', 'title', 'description'];

    public function fields(NovaRequest $request)
    {
        return [
            ID::make()->sortable(),

            BelongsTo::make('User')->hideWhenCreating()->hideWhenUpdating(),

            Text::make('Title')
                ->sortable()
                ->rules('required', 'max:255'),

            Textarea::make('Description')->alwaysShow(),

            Textarea::make('Associated Names')
                ->help('One per line or comma/semicolon separated.')
                ->hideFromIndex(),

            Select::make('Type')->options([
                'anime'          => 'Anime',
                'donghua'        => 'Donghua',
                'aeni'           => 'Aeni',
                'manga'          => 'Manga',
                'manhua'         => 'Manhua',
                'manhwa'         => 'Manhwa',
                'webnovel'       => 'Web Novel',
                'lightnovel'     => 'Light Novel',
                'publishednovel' => 'Published Novel',
                'kdrama'         => 'K-Drama',
                'jdrama'         => 'J-Drama',
                'cdrama'         => 'C-Drama',
            ])->rules('required'),

            Number::make('Rating')
                ->step(0.1)->min(0)->max(10)
                ->hideFromIndex(),

            Image::make('Image')
                ->disk('public')
                ->path('series')              // files go in storage/app/public/series
                ->prunable()
                ->creationRules('image','max:5120')
                ->updateRules('image','max:5120')
                // Ensure preview works regardless of how the path is stored
                ->thumbnail(fn () => $this->image_url ?: null)
                ->preview(fn () => $this->image_url ?: null),

            Date::make('Release Date')->nullable(),

            // ----- New metadata fields -----
            Text::make('Language')->nullable()->hideFromIndex(),

            Textarea::make('Authors')
                ->help('Comma/semicolon separated or one per line.')
                ->displayUsing(function ($value) {
                    return is_array($value) ? implode(', ', $value) : $value;
                })
                ->hideFromIndex(),

            Textarea::make('Artists')
                ->help('Comma/semicolon separated or one per line.')
                ->displayUsing(function ($value) {
                    return is_array($value) ? implode(', ', $value) : $value;
                })
                ->hideFromIndex(),

            Number::make('Year')
                ->min(1900)->max(intval(date('Y')) + 1)->step(1)
                ->nullable()
                ->hideFromIndex(),

            Text::make('Status In COO', 'status_in_coo')
                ->nullable()
                ->hideFromIndex(),

            Boolean::make('Licensed')
                ->trueValue(1)->falseValue(0)
                ->hideFromIndex(),

            Boolean::make('Completely Translated', 'completely_translated')
                ->trueValue(1)->falseValue(0)
                ->hideFromIndex(),

            // Replace text fields with relationship selectors:
            BelongsTo::make('Original Publisher', 'originalPublisher', \App\Nova\OriginalPublisher::class)
                ->nullable()
                ->searchable()
                ->help('Select the original publisher (in original language) for this series'),

            BelongsTo::make('English Publisher', 'englishPublisher', \App\Nova\EnglishPublisher::class)
                ->nullable()
                ->searchable()
                ->help('Select the English publisher/licensor for this series'),

            BelongsToMany::make('Original Producers', 'originalProducers', \App\Nova\OriginalProducer::class)
                ->searchable()
                ->help('Attach one or more original production companies/studios for this series'),

            BelongsToMany::make('English Producers', 'englishProducers', \App\Nova\EnglishProducer::class)
                ->searchable()
                ->help('Attach one or more English producers/licensors for this series'),

            // Clickable link without URL::clickable()
            Text::make('Source URL', 'source_url')
                ->rules('nullable', 'url')
                ->hideFromIndex()
                ->displayUsing(function ($value) {
                    if (!$value) return null;
                    $disp = mb_strlen($value) > 80 ? mb_substr($value, 0, 77) . '…' : $value;
                    return '<a href="'.e($value).'" target="_blank" rel="noopener">'.$disp.'</a>';
                })
                ->asHtml(),

            // Debug helpers
            Text::make('Image URL', fn () => $this->image_url)->onlyOnDetail(),

            Code::make('Image Gallery', 'image_gallery')
                ->language('json')
                ->resolveUsing(function ($value) {
                    if (is_string($value)) {
                        $decoded = json_decode($value, true);
                        if (json_last_error() === JSON_ERROR_NONE) {
                            return json_encode($decoded, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
                        }
                        return $value;
                    }
                    if (is_array($value) || is_object($value)) {
                        return json_encode($value, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
                    }
                    return null;
                })
                ->onlyOnDetail(),

            // ----- Relationships -----
            BelongsToMany::make('Groups'),
            BelongsToMany::make('Genres'),
            BelongsToMany::make('Tags'),
            HasMany::make('Chapters'),
            HasMany::make('Reviews'),

            Boolean::make('Approved')
            ->trueValue(1)
            ->falseValue(0)
            ->sortable()
            ->filterable()
            ->fillUsing(function ($request, $model, $attribute, $requestAttribute) {
                // When creating and the checkbox is omitted, default it to true.
                if ($request->isMethod('post') && ! $request->exists($attribute)) {
                    $model->$attribute = 1;
                    return;
                }

                // Otherwise, let Nova handle it normally.
                $model->$attribute = $request->boolean($requestAttribute);
            }),
        ];
    }

    public function actions(\Illuminate\Http\Request $request)
    {
        return [
            new ApproveSeries,
            new UnapproveSeries,
            new SetSeriesType,
            new FindReplaceTitle,
        ];
    }
}
