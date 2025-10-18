<?php
// app/Support/HttpThrottle.php
namespace App\Support;

use Closure;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Redis;

class HttpThrottle
{
    /**
     * Throttle requests per host to ~$rpm requests/minute.
     * Prefers Redis (distributed), with safe fallbacks.
     */
    public static function forHost(string $host, int $rpm, Closure $fn)
    {
        $rpm = max(1, (int) $rpm);
        $key = 'throttle:host:' . strtolower($host);

        // 1) Best: Redis duration limiter (atomic, cross-process)
        if (self::redisAvailable()) {
            return Redis::throttle($key)
                ->allow($rpm)->every(60)
                ->block(5) // wait up to 5s for a slot
                ->then(
                    function () use ($fn) {
                        return $fn();
                    },
                    function () use ($host, $rpm, $fn) {
                        usleep(random_int(150, 450) * 1000);
                        return self::forHost($host, $rpm, $fn);
                    }
                );
        }

        // 2) OK: cache-based counter window (works with db/file caches, heavier)
        $store = Cache::getStore();
        if (method_exists($store, 'add') && method_exists($store, 'increment')) {
            $countKey = $key . ':count';
            $tsKey    = $key . ':ts';
            $now      = time();

            // Start / roll the 60s window
            Cache::add($tsKey, $now, 60);
            $start = (int) ($store->get($tsKey, $now));
            if (($now - $start) >= 60) {
                $store->put($tsKey, $now, 60);
                $store->put($countKey, 0, 60);
            }

            $count = (int) $store->increment($countKey, 1);
            if ($count <= $rpm) {
                return $fn();
            }

            // Too many in this window — wait until it rolls
            $sleepSec = max(0.1, 60 - ($now - $start) + 0.05);
            usleep((int) ($sleepSec * 1e6));
            return self::forHost($host, $rpm, $fn);
        }

        // 3) Fallback: process-local pacing (best effort)
        static $lastAt = [];
        $spacing = 60.0 / $rpm;
        $t = microtime(true);
        if (isset($lastAt[$key])) {
            $delta = $t - $lastAt[$key];
            if ($delta < $spacing) {
                $jitter = random_int(10, 80) / 1000;
                usleep((int) (($spacing - $delta + $jitter) * 1e6));
            }
        }
        $lastAt[$key] = microtime(true);
        return $fn();
    }

    protected static function redisAvailable(): bool
    {
        try {
            // If PhpRedis/predis is configured, this will succeed
            Redis::connection()->client('PING');
            return true;
        } catch (\Throwable $e) {
            return false;
        }
    }
}
