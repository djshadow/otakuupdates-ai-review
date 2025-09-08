<?php

// app/Support/HttpThrottle.php
namespace App\Support;

use Illuminate\Support\Facades\Cache;

class HttpThrottle
{
    /**
     * Throttle requests per host. Prefer Redis (Cache::throttle).
     * @param string $host
     * @param int $rpm Requests per minute
     * @param \Closure $fn
     */
    public static function forHost(string $host, int $rpm, \Closure $fn)
    {
        $key = 'host:throttle:'.$host;
        // If throttle() available (Redis), use it:
        if (method_exists(Cache::getStore(), 'lock')) {
            return Cache::throttle($key)->allow($rpm)->every(60)->then(
                fn() => $fn(),
                fn() => usleep(250000) && self::forHost($host, $rpm, $fn) // retry after 250ms
            );
        }
        // Fallback: naive sleep-based limiter
        static $last = [];
        $now = microtime(true);
        $window = 60.0 / max(1,$rpm);
        if (isset($last[$key]) && $now - $last[$key] < $window) {
            usleep((int)(($window - ($now - $last[$key]))*1e6));
        }
        $last[$key] = microtime(true);
        return $fn();
    }
}
