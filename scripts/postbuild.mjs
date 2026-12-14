#!/usr/bin/env node
/**
 * Runs after `react-router build`:
 *
 * 1. Copies build/client to dist/ (the folder Nginx serves).
 * 2. Keeps the pre-rendered homepage as dist/home.html and makes dist/index.html
 *    the client-only shell. Admin URLs and any URL without its own HTML file then
 *    fall back to a shell that renders the right route, under both the old and the
 *    new Nginx config. The new config serves home.html for "/".
 * 3. Writes dist/robots.txt (from public/robots.txt, with admin paths filled in)
 *    and dist/sitemap.xml (from the pre-rendered pages).
 */
import { execSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SITE_URL = 'https://gameonfitness.in';
const root = process.cwd();
const client = join(root, 'build', 'client');
const dist = join(root, 'dist');

if (!existsSync(join(client, 'index.html')) || !existsSync(join(client, '__spa-fallback.html'))) {
  console.error('postbuild: build/client/index.html or __spa-fallback.html missing; run react-router build first.');
  process.exit(1);
}

rmSync(dist, { recursive: true, force: true });
cpSync(client, dist, { recursive: true });
renameSync(join(dist, 'index.html'), join(dist, 'home.html'));
renameSync(join(dist, '__spa-fallback.html'), join(dist, 'index.html'));

// --- robots.txt -------------------------------------------------------------
const adminSource = readFileSync(join(root, 'src', 'admin', 'paths.ts'), 'utf8');
const adminPrefixes = [...adminSource.matchAll(/'(\/[a-z-]+)'/g)].map((m) => m[1]);
if (adminPrefixes.length < 5) {
  console.error('postbuild: could not read ADMIN_PREFIXES from src/admin/paths.ts');
  process.exit(1);
}
const robotsTemplate = readFileSync(join(root, 'public', 'robots.txt'), 'utf8');
const disallow = [...adminPrefixes, '/success'].map((p) => `Disallow: ${p}`).join('\n');
writeFileSync(join(dist, 'robots.txt'), robotsTemplate.replaceAll('# {{ADMIN_DISALLOW}}', disallow));

// --- sitemap.xml ------------------------------------------------------------
function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? htmlFiles(full) : name.endsWith('.html') ? [full] : [];
  });
}

const paths = htmlFiles(dist)
  .map((file) => relative(dist, file).split(sep).join('/'))
  .filter((file) => file === 'home.html' || file.endsWith('/index.html'))
  .map((file) => (file === 'home.html' ? '/' : `/${file.replace(/\/index\.html$/, '')}`))
  .filter((path) => path !== '/404')
  .sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));

let lastmod;
try {
  lastmod = execSync('git log -1 --format=%cs', { encoding: 'utf8' }).trim();
} catch {
  lastmod = '';
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) lastmod = new Date().toISOString().slice(0, 10);

const priority = (path) => (path === '/' ? '1.0' : path.startsWith('/gyms') ? '0.9' : '0.6');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (path) =>
      `  <url><loc>${SITE_URL}${path}</loc><lastmod>${lastmod}</lastmod><priority>${priority(path)}</priority></url>`,
  )
  .join('\n')}
</urlset>
`;
writeFileSync(join(dist, 'sitemap.xml'), sitemap);

console.log(`postbuild: dist/ ready with ${paths.length} pre-rendered pages, robots.txt and sitemap.xml`);
