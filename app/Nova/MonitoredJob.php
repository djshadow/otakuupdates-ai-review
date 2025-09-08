<?php

namespace App\Nova;

use App\Support\NovaNullModel;
use Illuminate\Http\Request; // <-- important: Nova’s base method uses Illuminate\Http\Request
use Laravel\Nova\Fields\Boolean;
use Laravel\Nova\Fields\Code;
use Laravel\Nova\Fields\DateTime;
use Laravel\Nova\Fields\ID;
use Laravel\Nova\Fields\Number;
use Laravel\Nova\Fields\Text;
use Laravel\Nova\Http\Requests\NovaRequest;
use Laravel\Nova\Resource;

class MonitoredJob extends Resource
{
    /**
     * Keep as a string so it won’t be resolved at parse time.
     */
    public static $model = 'romanzipp\\QueueMonitor\\Models\\MonitoredJob';

    public static $title = 'job_id';

    public static $search = ['id', 'job_id', 'name', 'queue'];

    public static function label()
    {
        return 'Queue Monitor';
    }

    /**
     * Nova will call newModel() during authorization. Guard it.
     */
    public static function newModel()
    {
        $class = static::$model;

        if (! class_exists($class)) {
            // Return a harmless stub so Nova’s internals don’t fatal.
            return new NovaNullModel();
        }

        return new $class;
    }

    /**
     * Must match Nova base signature.
     */
    public static function availableForNavigation(Request $request)
    {
        return class_exists(static::$model);
    }

    public function fields(NovaRequest $request)
    {
        return [
            ID::make()->sortable(),

            Text::make('Job ID', 'job_id')->sortable()->copyable(),
            Text::make('Name', 'name')->sortable(),
            Text::make('Queue', 'queue')->sortable(),

            Number::make('Progress', 'progress')->min(0)->max(100)->sortable(),
            Number::make('Attempts', 'attempts')->sortable(),

            Boolean::make('Succeeded', 'is_finished')->trueValue(1)->falseValue(0),
            Boolean::make('Failed', 'is_failed')->trueValue(1)->falseValue(0),

            DateTime::make('Started', 'started_at')->sortable(),
            DateTime::make('Finished', 'finished_at')->sortable(),

            Number::make('Time (s)', function () {
                if ($this->started_at && $this->finished_at) {
                    return $this->finished_at->diffInSeconds($this->started_at);
                }
                return null;
            })->onlyOnIndex()->sortable(),

            Code::make('Exception', 'exception')->json()->onlyOnDetail(),
            Code::make('Data', 'data')->json()->onlyOnDetail(),
        ];
    }
}
