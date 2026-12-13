import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
const directory = process.argv[2] ?? 'build-offline';
const worker = await readFile(path.join(directory, 'service-worker-offline.js'), 'utf8');
const html = await readFile(path.join(directory, 'index.html'), 'utf8');
assert(!html.includes('service-worker.js'), 'Kit must not auto-register the production worker in preview');
assert(!worker.includes('service-worker.js'), 'Preview must not precache a second service worker');
assert(worker.includes('OFFLINE_SHELL_STATUS'), 'Preview must compile the preview worker, not rename the production worker');
assert(!worker.includes('__WB_MANIFEST'), 'Precache manifest must be injected');
const assets = (await readdir(path.join(directory, '_app/immutable'), { recursive: true })).filter(file => /\.(?:m?js|css)$/.test(file));
assert(assets.some(file => /maplibre-gl-worker.*\.mjs$/.test(file)), 'Preview must contain the renderer worker');
for (const file of assets) assert(worker.includes(path.basename(file)), `Preview shell omits offline asset: ${file}`);
// A manifest with URLs but no integrity values builds, yet cannot repair an offline shell.
for (const file of ['index.html', ...assets.map(asset => path.join('_app/immutable', asset))]) {
	const bytes = await readFile(path.join(directory, file));
	const integrity = `sha256-${createHash('sha256').update(bytes).digest('base64')}`;
	assert(worker.includes(integrity), `Missing preview shell integrity for ${file}`);
}
console.log(`Verified preview worker identity and integrity for HTML and ${assets.length} immutable JS/MJS/CSS assets`);
