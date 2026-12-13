// Build exactly the same public artifact locally and in GitHub Pages.
// Source files are validated before the generated _site directory is replaced.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildPortfolio } from './build-portfolio.mjs';

const root = realpathSync(resolve(import.meta.dirname, '..'));
const destination = resolve(root, '_site');
const shell = ['index.html', 'work.html', '404.html', 'styles.css', 'theme.js', 'script.js', 'favicon.svg', 'robots.txt', 'third-party-notices.html', 'THIRD_PARTY_NOTICES.txt', '.nojekyll'];
const directories = ['assets', 'demos', 'licenses'];
const files = [];
function collect(path) {
  const stat = lstatSync(path);
  if (stat.isSymbolicLink()) throw new Error(`Publication source must not be a symlink: ${relative(root, path)}`);
  const name = relative(root, path).split(sep).join('/');
  // Full-resolution triptych from the retired scroll homepage. The article uses the 30 saved clouds.
  if (/^assets\/portfolio\/spatial\/(?:surface-(?:viewer|data)\.js|portal\.(?:js|css))$/.test(name)) return;
  // Rare Errors is retired from the portfolio; retain the source and reproduction scripts.
  if (/^assets\/portfolio\/(?:rare-errors(?:$|-)|study\.(?:css|js)$)/.test(name)) return;
  if (stat.isDirectory()) {
    for (const child of readdirSync(path).sort()) collect(join(path, child));
  } else if (stat.isFile()) {
    // Withheld from public promotion at Jason's request, 17 October 2026.
    if (['assets/portfolio/research-20261015/eeg-normalization.png',
         'assets/portfolio/research-20261015/eeg-summary.csv'].includes(name)) return;
    files.push(path);
  }
}
for (const name of [...shell, ...directories]) collect(join(root, name));
const manifest = {};
let bytes = 0;
function recordFile(name, content) {
  if (Object.hasOwn(manifest, name)) throw new Error(`Duplicate publication file: ${name}`);
  bytes += content.byteLength;
  manifest[name] = { bytes: content.byteLength, sha256: createHash('sha256').update(content).digest('hex') };
}
for (const path of files) {
  const name = relative(root, path).split(sep).join('/');
  if (/\.(?:modes\.bin|map|nii(?:\.gz)?|mgz|mgh|dcm|gii|trk|bval|bvec)$/i.test(name) ||
      /(?:^|\/)[^/]*(?:cv|resume)[^/]*\.pdf$/i.test(name)) {
    throw new Error(`Prohibited publication file: ${name}`);
  }
  recordFile(name, readFileSync(path));
}
const sitemapSource = join(root, 'sitemap.xml');
if (!lstatSync(sitemapSource).isFile()) throw new Error('The source sitemap must be a regular file');
const generated = buildPortfolio(readFileSync(sitemapSource, 'utf8'));
for (const [name, content] of generated) recordFile(name, Buffer.from(content));
// Audited fly geometry and local renderer are loaded only when their view is opened.
// Keep a bounded budget while allowing the losslessly packed public FlyBody asset.
if (bytes >= 40 * 1024 * 1024) throw new Error(`Publication artifact exceeds 40 MiB: ${bytes} bytes`);

// Only this exact, generated child directory may be removed. Never follow a link.
if (relative(root, destination) !== '_site') throw new Error('Unsafe artifact destination');
if (existsSync(destination)) {
  if (lstatSync(destination).isSymbolicLink() || realpathSync(destination) !== destination) throw new Error('Artifact destination is redirected');
  rmSync(destination, { recursive: true });
}
mkdirSync(destination);
for (const path of files) {
  const name = relative(root, path);
  const target = join(destination, name);
  mkdirSync(resolve(target, '..'), { recursive: true });
  cpSync(path, target);
}
for (const [name, content] of generated) {
  const target = join(destination, name);
  mkdirSync(resolve(target, '..'), { recursive: true });
  writeFileSync(target, content);
}
// Detect a concurrent source write or failed copy before accepting the candidate.
for (const [name, receipt] of Object.entries(manifest)) {
  const copied = readFileSync(join(destination, name));
  if (createHash('sha256').update(copied).digest('hex') !== receipt.sha256) throw new Error(`Artifact changed during assembly: ${name}`);
}
execFileSync(process.execPath, [join(root, 'scripts/check-links.mjs'), destination], { stdio: 'inherit' });
mkdirSync(join(root, 'output'), { recursive: true });
const count = Object.keys(manifest).length;
writeFileSync(join(root, 'output/release-manifest.json'), JSON.stringify({ files: count, bytes, manifest }, null, 2) + '\n');
console.log(`Built ${count} public files (${bytes.toLocaleString('en-GB')} bytes) in ${destination}`);
