import { defineConfig, devices } from '@playwright/test';

// Tests run against the production build, which is what gets published.
export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
	use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
	expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.001 } },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: 'pnpm exec vite preview --port 4173 --strictPort',
		url: 'http://localhost:4173',
		reuseExistingServer: false
	}
});
