#!/usr/bin/env node
import puppeteer from 'puppeteer-extra';
import Stealth from 'puppeteer-extra-plugin-stealth';
puppeteer.use(Stealth());

const arg = process.argv[2] || '{}';
const cfg = JSON.parse(arg);
const url = cfg.url;
const timeout = cfg.timeout || 25000;
const headers = cfg.headers || {};
const cookies = cfg.cookies || [];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

(async () => {
  try {
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage'],
    });
    const page = await browser.newPage();
    await page.setUserAgent(UA);
    await page.setExtraHTTPHeaders({
      'Accept': headers['Accept'] || 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': headers['Accept-Language'] || 'en-US,en;q=0.9',
    });
    await page.setViewport({ width: 1366, height: 768 });
    if (cookies.length) await page.setCookie(...cookies);

    await page.goto(url, { waitUntil: 'networkidle2', timeout });
    await page.waitForTimeout(2000);
    const html = await page.evaluate(() => document.documentElement.outerHTML);

    await browser.close();
    console.log(JSON.stringify({ ok: true, status: 200, html }));
  } catch (e) {
    console.log(JSON.stringify({ ok: false, status: 0, error: String(e && e.message || e) }));
  }
})();
