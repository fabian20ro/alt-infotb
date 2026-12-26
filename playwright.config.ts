import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './e2e',
	testIgnore: /(?:map-(?:cache|no-key|parity)|offline-maps)\.spec\.ts/,
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 1,
	workers: 1,
	reporter: 'html',
	use: {
		baseURL: 'http://localhost:5173',
		trace: 'on-first-retry',
		screenshot: 'only-on-failure'
	},
	projects: [
		{
			name: 'Desktop Chrome',
			use: { ...devices['Desktop Chrome'] }
		},
		{
			name: 'Mobile Chrome',
			use: { ...devices['Pixel 5'] }
		},
		{
			name: 'Mobile Safari',
			use: { ...devices['iPhone 13'], viewport: { width: 393, height: 742 } }
		}
	],
	webServer: {
		// Let Vite release its project lock before the next browser suite starts.
		gracefulShutdown: { signal: 'SIGINT', timeout: 5000 },
		command: 'npm run dev -- --mode test',
		env: { VITE_CARTO_API_KEY: 'map-interaction-test-key' },
		url: 'http://localhost:5173',
		reuseExistingServer: !process.env.CI
	}
});
