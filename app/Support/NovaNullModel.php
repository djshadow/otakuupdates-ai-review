<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;

/**
 * Minimal Eloquent model so Nova can instantiate something
 * without touching a real table or package class.
 */
class NovaNullModel extends Model
{
    protected $table = '___nova_null';
    public $timestamps = false;
    protected $guarded = [];
}
