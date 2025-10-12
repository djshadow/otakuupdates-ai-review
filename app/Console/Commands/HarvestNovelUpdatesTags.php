<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Process;

class HarvestNovelUpdatesTags extends Command
{
    protected $signature = 'otaku:harvest-nu-tags
        {--out=storage/app/nu_tags.json : Output JSON path}
        {--headless=1 : 1=headless, 0=headful}
        {--ua= : Override User-Agent for Playwright context}';

    protected $description = 'Use Playwright (Chromium) to harvest NovelUpdates tags into a JSON file';

    public function handle()
    {
        $out = $this->option('out');
        $headless = $this->option('headless') ? 'true' : 'false';
        $ua = (string) $this->option('ua');

        $script = base_path('scripts/nu_tags_harvest.mjs');
        if (!file_exists($script)) {
            $this->error("Script not found: $script");
            return self::FAILURE;
        }

        $env = ['HEADLESS' => $headless];
        if ($ua) $env['NU_TAGS_UA'] = $ua;

        $result = Process::timeout(0)->env($env)->run(['node', $script, $out]);

        $this->output->write($result->output());
        if (! $result->successful()) {
            $this->error($result->errorOutput());
            return self::FAILURE;
        }

        $this->info("Harvest complete: {$out}");
        return self::SUCCESS;
    }
}
