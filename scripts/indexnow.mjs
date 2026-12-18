#!/usr/bin/env node
/**
 * Notifies IndexNow (Bing, Yandex, Seznam, Naver; Bing feeds ChatGPT search and
 * Copilot) that the URLs in dist/sitemap.xml changed. Run after each deploy.
 * Never fails the deploy: errors are logged and the script exits 0.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const HOST = 'gameonfitness.in';
const dist = join(process.cwd(), 'dist');

try {
  const keyFile = readdirSync(dist).find((name) => /^[a-f0-9]{32}\.txt$/.test(name));
  if (!keyFile) throw new Error('IndexNow key file (32 hex chars .txt) not found in dist/');
  const key = keyFile.replace('.txt', '');
  const urlList = [...readFileSync(join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList }),
  });
  console.log(`IndexNow: submitted ${urlList.length} URLs, HTTP ${res.status}`);
} catch (error) {
  console.warn(`IndexNow: skipped (${error instanceof Error ? error.message : error})`);
}
