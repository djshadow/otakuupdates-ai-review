<?php

namespace App\Services;

use Symfony\Component\Process\Process;

class StealthRenderer
{
    public function render(string $url, array $headers = [], int $timeout = 25, array $cookies = []): array
    {
        $node   = env('BROWSERSHOT_NODE_PATH') ?: trim((string)@shell_exec('command -v node'));
        $script = base_path('resources/js/stealth-renderer.mjs');

        if (!is_file($script)) {
            return ['ok' => false, 'status' => 0, 'error' => 'stealth script missing'];
        }
        if (!$node) {
            return ['ok' => false, 'status' => 0, 'error' => 'node not found'];
        }

        $payload = json_encode([
            'url'     => $url,
            'headers' => $headers,
            'timeout' => $timeout * 1000,
            'cookies' => $cookies,
        ], JSON_UNESCAPED_SLASHES);

        $proc = new Process([$node, $script, $payload], base_path(), null, null, $timeout + 10);
        $proc->run();

        if (!$proc->isSuccessful()) {
            $err = $proc->getErrorOutput() ?: $proc->getOutput();
            return ['ok' => false, 'status' => 0, 'error' => 'stealth: '.$err];
        }

        $out = @json_decode($proc->getOutput(), true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            return ['ok' => false, 'status' => 0, 'error' => 'stealth: bad JSON'];
        }
        return $out;
    }
}
