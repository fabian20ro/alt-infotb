import { withPwa } from '@vite-pwa/sveltekit';
import adapter from '@sveltejs/adapter-static';
import { defineConfig, loadEnv } from 'vite';
import type { Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, sep } from 'node:path';
import { createHandler } from './shared-api/src/index.js';

/** Adapt Node HTTP to the shared proxy contract; policy/auth live in one place. */
function stbProxy(appId: string | undefined, appKey: string | undefined): Plugin {
	let handle: ReturnType<typeof createHandler> | undefined;
	return {
		name: 'stb-proxy',
		configureServer(server) {
			server.middlewares.use('/stb-api', async (req, res) => {
				if (!appId || !appKey) {
					res.writeHead(503, { 'content-type': 'text/plain' });
					res.end('STB dev proxy credentials are not configured');
					return;
				}
				try {
					handle ??= createHandler(
						{ STB_APP_ID: appId, STB_APP_KEY: appKey, ALLOWED_ORIGINS: [] },
						{ clock: { now: Date.now }, logger: console }
					);
					const response = await handle(new Request(`http://localhost${req.url ?? '/'}`, {
						method: req.method,
						headers: { Origin: req.headers.origin ?? 'http://localhost' }
					}));
					const body = Buffer.from(await response.arrayBuffer());
					const headers = new Headers(response.headers);
					// Fetch already decoded the body; Node must frame these bytes anew.
					headers.delete('content-encoding');
					headers.delete('content-length');
					headers.delete('transfer-encoding');
					res.writeHead(response.status, Object.fromEntries(headers));
					res.end(body);
				} catch {
					res.writeHead(502, { 'content-type': 'text/plain' });
					res.end('STB proxy error: Internal Server Error');
				}
			});
		}
	};
}

export default defineConfig(({ mode }) => {
	const offlinePreview = mode === 'offline-preview';
	const shellVersion = process.env.OFFLINE_SHELL_VERSION ?? String(Date.now());
	const define = { __OFFLINE_SHELL_VERSION__: JSON.stringify(offlinePreview ? shellVersion : '') };
	const env = loadEnv(mode, process.cwd(), 'STB_');
	const appId = env.STB_APP_ID;
	const appKey = env.STB_APP_KEY;

	if (!appId || !appKey) {
		console.warn(
			'Warning: STB_APP_ID and/or STB_APP_KEY not set. ' +
				'The dev proxy will not be able to authenticate with the STB API. ' +
				'Copy .env.example to .env and fill in the credentials.'
		);
	}

	return {
		define,
		// Component browser fixtures are development-only; never part of the deployed routes.
		server: mode === 'test' ? { fs: { allow: ['./e2e'] } } : undefined,
		plugins: [
			{
				name: 'offline-preview-config',
				resolveId(id) { if (id === 'virtual:offline-preview-config') return '\0offline-preview-config'; },
				load(id) {
					if (id !== '\0offline-preview-config') return;
					if (!offlinePreview) return 'export default null';
					const config = JSON.parse(readFileSync('.offline-preview/config.json', 'utf8'));
					return `export default ${JSON.stringify(config)}`;
				}
			},
			stbProxy(appId, appKey),
			withPwa({
				adapter: adapter(offlinePreview ? { pages: 'build-offline', assets: 'build-offline' } : {}),
				alias: { '$lib': 'src/lib' },
				// The layout owns registration. Kit's module worker would replace
				// the classic PWA worker at the same scope on every page load.
				serviceWorker: { register: false },
				files: { serviceWorker: 'src/kit-service-worker' },
				paths: { base: process.argv.includes('dev') ? '' : '/alt-infotb' }
			}, {
				registerType: offlinePreview ? 'prompt' : 'autoUpdate',
				strategies: 'buildSW',
				injectRegister: null,
				...(offlinePreview ? { maximumFileSizeToCacheInBytes: 8 * 1024 ** 2 } : {}),
				buildSW: offlinePreview ? {
					swSrc: 'src/service-worker-offline.ts',
					define,
					globPatterns: ['client/**/*.{js,mjs,css,ico,svg,png,woff,woff2,json,webmanifest}', 'prerendered/pages/index.html'],
					// A custom transform replaces Kit's URL mapping. Hash emitted bytes before
					// mapping the single prerendered page and client assets to their public URLs.
					manifestTransforms: [entries => {
						const root = resolve('.svelte-kit/output');
						return { manifest: entries.map(entry => {
							const file = resolve(root, entry.url);
							if (!file.startsWith(`${root}${sep}`)) throw new Error('Offline shell asset outside build');
							const integrity = `sha256-${createHash('sha256').update(readFileSync(file)).digest('base64')}`;
							const url = entry.url === 'prerendered/pages/index.html' ? '/alt-infotb/' : entry.url.replace(/^client\//, '');
							return { ...entry, url, integrity };
						}) };
					}]
				} : { swSrc: 'src/service-worker.ts', globPatterns: [] },
				manifest: {
					name: offlinePreview ? 'Alt InfoTB — Offline preview' : 'Alt InfoTB',
					short_name: offlinePreview ? 'InfoTB Preview' : 'AltInfoTB',
					description: 'Real-time transit arrivals for București — bus, tram, trolleybus',
					start_url: '/alt-infotb/',
					scope: '/alt-infotb/',
					display: 'standalone',
					orientation: 'portrait-primary',
					categories: ['travel', 'utilities'],
					background_color: '#1a1a2e',
					theme_color: '#1a1a2e',
					lang: 'ro',
					icons: [
						{
							src: '/alt-infotb/icons/icon-180x180.png',
							sizes: '180x180',
							type: 'image/png'
						},
						{
							src: '/alt-infotb/icons/icon-192x192.png',
							sizes: '192x192',
							type: 'image/png'
						},
						{
							src: '/alt-infotb/icons/icon-512x512.png',
							sizes: '512x512',
							type: 'image/png'
						},
						{
							src: '/alt-infotb/icons/icon-512x512.png',
							sizes: '512x512',
							type: 'image/png',
							purpose: 'maskable'
						}
					]
				}
			})
		]
	};
});
