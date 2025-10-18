<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class HtmlFetcher
{
    /**
     * Fetch HTML for a URL.
     *
     * Options:
     *  - render_js (bool) : use renderer
     *  - preview   (bool) : lightweight admin preview (blocks heavy assets)
     *  - timeout   (int)  : seconds (8..90)
     *  - wait_for  (string) CSS selector to await (renderer)
     *  - wait_timeout (int) ms for wait_for (renderer)
     *  - page_js   (string) JS function body `(function(){ ... })` to run (renderer)
     *  - dismiss_popups (bool) default true
     */
    public function fetch(string $url, array $opts = []): array
    {
        $render     = (bool)($opts['render_js'] ?? false);
        $preview    = (bool)($opts['preview']   ?? false);
        $timeoutSec = (int) ($opts['timeout']   ?? 25);
        $timeoutSec = max(8, min(90, $timeoutSec));

        $ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

        // 1) Playwright renderer
        if ($render && ($api = env('RENDERER_URL'))) {
            try {
                $payload = [
                    'url'             => $url,
                    'timeout'         => $timeoutSec * 1000,
                    'referer'         => $this->guessReferer($url),
                    'headers'         => ['Accept-Language' => 'en-US,en;q=0.9'],
                    'preview'         => $preview,
                    'blockAssets'     => $preview ? true : false,
                    'waitFor'         => (string)($opts['wait_for'] ?? ''),
                    'waitForTimeout'  => (int)   ($opts['wait_timeout'] ?? ($opts['wait_timeout_ms'] ?? 10000)),
                    'pageJs'          => (string)($opts['page_js'] ?? ''),
                    'dismissPopups'   => array_key_exists('dismiss_popups', $opts) ? (bool)$opts['dismiss_popups'] : true,
                ];

                $res = Http::timeout($timeoutSec)
                    ->acceptJson()
                    ->post(rtrim($api, '/').'/render', $payload);

                if ($res->ok() && ($res->json('ok') === true)) {
                    return [
                        'ok'       => true,
                        'html'     => (string) ($res->json('html') ?? ''),
                        'status'   => (int) ($res->json('status') ?? 200),
                        'rendered' => true,
                        'final'    => $res->json('finalUrl') ?? null,
                        'logs'     => $res->json('logs') ?? [],
                    ];
                }

                // If preview attempt failed with 403/captcha, retry once full-fat
                $statusBody = (int) ($res->json('status') ?? $res->status());
                $captcha = (bool) ($res->json('captcha') ?? false);
                if (($preview && ($statusBody === 403 || $captcha))) {
                    $payload['preview'] = false;
                    $payload['blockAssets'] = false;
                    $res2 = Http::timeout(min($timeoutSec + 10, 90))
                        ->acceptJson()
                        ->post(rtrim($api, '/').'/render', $payload);

                    if ($res2->ok() && ($res2->json('ok') === true)) {
                        return [
                            'ok'       => true,
                            'html'     => (string) ($res2->json('html') ?? ''),
                            'status'   => (int) ($res2->json('status') ?? 200),
                            'rendered' => true,
                            'final'    => $res2->json('finalUrl') ?? null,
                            'logs'     => $res2->json('logs') ?? [],
                        ];
                    }

                    return [
                        'ok'     => false,
                        'status' => (int) ($res2->json('status') ?? $res2->status()),
                        'error'  => 'Renderer 403 / captcha',
                        'logs'   => $res2->json('logs') ?? [],
                    ];
                }

                return [
                    'ok'     => false,
                    'status' => $statusBody ?: $res->status(),
                    'error'  => 'Renderer error',
                    'logs'   => $res->json('logs') ?? [],
                ];
            } catch (\Throwable $e) {
                Log::warning('HtmlFetcher: renderer unreachable, falling back', ['url' => $url, 'err' => $e->getMessage()]);
                // fall through
            }
        }

        // 2) Browsershot fallback (if installed)
        if ($render) {
            try {
                if (class_exists(\Spatie\Browsershot\Browsershot::class)) {
                    $html = $this->renderWithBrowsershot($url, $timeoutSec, $ua);
                    if ($html !== '') {
                        return ['ok'=>true, 'html'=>$html, 'status'=>200, 'rendered'=>true];
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('HtmlFetcher: Browsershot failed', ['url'=>$url, 'err'=>$e->getMessage()]);
            }
        }

        // 3) Plain HTTP
        try {
            $res = Http::withHeaders([
                    'User-Agent'      => $ua,
                    'Accept'          => 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                    'Accept-Language' => 'en-US,en;q=0.9',
                    'Referer'         => $this->originOf($url) ?? 'https://www.google.com/',
                ])
                ->timeout($timeoutSec)
                ->retry(1, 300)
                ->get($url);

            if (!$res->successful()) {
                return ['ok'=>false, 'status'=>$res->status(), 'error'=>'HTTP '.$res->status()];
            }
            return ['ok'=>true, 'html'=>$res->body(), 'status'=>$res->status(), 'rendered'=>false];
        } catch (\Throwable $e) {
            return ['ok'=>false, 'status'=>0, 'error'=>$e->getMessage()];
        }
    }

    protected function renderWithBrowsershot(string $url, int $timeoutSec, string $ua): string
    {
        $shot = \Spatie\Browsershot\Browsershot::url($url)
            ->userAgent($ua)
            ->addChromiumArguments(['--no-sandbox','--disable-dev-shm-usage'])
            ->setDelay(0)
            ->timeout($timeoutSec * 1000)
            ->waitUntilNetworkIdle()
            ->dismissDialogs()
            ->setOption('acceptInsecureCerts', true)
            ->windowSize(1200, 2000);

        $nodeModules = base_path('node_modules');
        if (is_dir($nodeModules)) $shot->setNodeModulePath($nodeModules);
        if ($node = $this->resolveNodeBinary()) $shot->setNodeBinary($node);
        if ($chrome = env('BROWSERSHOT_CHROMIUM_PATH')) $shot->setChromePath($chrome);

        return (string)$shot->content();
    }

    protected function resolveNodeBinary(): ?string
    {
        $candidates = [
            env('BROWSERSHOT_NODE_BINARY'),
            '/usr/bin/node','/usr/local/bin/node',
            trim(@shell_exec('which node') ?? ''),
        ];
        foreach ($candidates as $p) {
            if ($p && is_file($p) && is_executable($p)) return $p;
        }
        return null;
    }

    protected function originOf(string $url): ?string
    {
        $p = @parse_url($url);
        if (!$p || empty($p['scheme']) || empty($p['host'])) return null;
        return $p['scheme'].'://'.$p['host'];
    }

    protected function guessReferer(string $url): ?string
    {
        $p = @parse_url($url);
        if (!$p || empty($p['host'])) return null;
        $scheme = $p['scheme'] ?? 'https';
        return $scheme.'://'.$p['host'].'/';
    }
}
