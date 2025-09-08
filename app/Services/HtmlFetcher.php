<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class HtmlFetcher
{
    public function fetch(string $url, array $opts = []): array
    {
        $render      = (bool)($opts['render_js'] ?? false);
        $preview     = (bool)($opts['preview']   ?? false); // set true for the UI preview/test calls
        $timeoutSec  = (int)($opts['timeout']    ?? 25);
        $ua          = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

        // 1) Try local puppeteer render API
        if ($render && ($api = env('RENDERER_URL'))) {
            try {
                $payload = [
                    'url'                => $url,
                    'timeout'            => $timeoutSec * 1000,
                    'userAgent'          => $ua,
                    'acceptLanguage'     => 'en-US,en;q=0.9',
                    'clickConsent'       => true,
                    'challengeTimeoutMs' => min($preview ? 8000 : 30000, $timeoutSec * 1000),
                    'referer'            => $this->guessReferer($url),
                    'retryOn403'         => true,
                ];

                if ($preview) {
                    // fast path for preview/test in the admin UI
                    $payload += [
                        'fastMode'    => true,
                        'reuse'       => true,                        // reuse page per origin (faster subsequent loads)
                        'blockAssets' => ['image','media','font'],     // cut weight for quick DOM
                    ];
                }

                $res = Http::timeout($timeoutSec)->post(rtrim($api, '/').'/render', $payload);

                // Success path
                if ($res->ok() && ($res->json('ok') === true)) {
                    return [
                        'ok'       => true,
                        'html'     => (string) ($res->json('html') ?? ''),
                        'status'   => (int) ($res->json('status') ?? 200),
                        'rendered' => true,
                    ];
                }

                // Renderer explicitly reported captcha/anti-bot
                if ($res->status() === 403 && $res->json('captcha') === true) {
                    return [
                        'ok'     => false,
                        'status' => 403,
                        'error'  => 'Captcha/anti-bot challenge ('.$res->json('kind', 'unknown').')',
                        'logs'   => $res->json('logs') ?? [],
                    ];
                }

                // Any other renderer error — propagate status + some logs
                $bodyStatus = (int) ($res->json('status') ?? $res->status());
                return [
                    'ok'     => false,
                    'status' => $bodyStatus ?: $res->status(),
                    'error'  => 'Renderer '.$res->status().' (downstream)',
                    'logs'   => $res->json('logs') ?? [],
                ];
            } catch (\Throwable $e) {
                // renderer unreachable / timeout — fall through
                report($e);
            }
        }

        // 2) Try Browsershot (if installed)
        if ($render) {
            try {
                if (class_exists(\Spatie\Browsershot\Browsershot::class)) {
                    $html = $this->renderWithBrowsershot($url, $timeoutSec, $ua);
                    if ($html !== '') {
                        return ['ok'=>true, 'html'=>$html, 'status'=>200, 'rendered'=>true];
                    }
                }
            } catch (\Throwable $e) { report($e); }
        }

        // 3) Plain HTTP fallback
        try {
            $res = Http::withHeaders([
                    'User-Agent'      => $ua,
                    'Accept'          => 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                    'Accept-Language' => 'en-US,en;q=0.9',
                    'Referer'         => $this->originOf($url) ?? 'https://google.com/',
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
