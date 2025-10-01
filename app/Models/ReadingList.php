<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReadingList extends Model
{
    protected $table = 'reading_lists';
    public $timestamps = true;
    protected $fillable = ['user_id','series_id','status'];
}
