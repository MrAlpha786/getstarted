import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
// Browsers take only numbers as a version: a suffix, as in 0.4.0-alpha.1, goes in `version_name`.
const [numbers] = version.split('-');

// Store identity and permissions. A change here needs a deliberate decision.
const targets = [
	{ browser: 'chrome', permissions: ['storage', 'search', 'favicon'] },
	{ browser: 'firefox', permissions: ['storage'] },
	{ browser: 'safari', permissions: ['storage'] }
];

// The builds share .wxt/, so they must not run at the same time.
test.describe.configure({ mode: 'default' });

for (const { browser, permissions } of targets) {
	test(`packages a ${browser} zip with the expected manifest`, () => {
		// Chrome is already built by `test:e2e`, and the extension test is using it.
		if (browser !== 'chrome') execSync(`pnpm exec wxt zip -b ${browser} --mv3`);
		const manifest = JSON.parse(
			readFileSync(`.output/${browser}-mv3/manifest.json`, 'utf8')
		) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

		expect(manifest).toMatchObject({
			manifest_version: 3,
			name: 'GetStarted - Minimal & Fast Startpage',
			version: numbers,
			...(version !== numbers && browser === 'chrome' && { version_name: version }),
			permissions
		});
		expect(existsSync(`.output/${browser}-mv3/${manifest.chrome_url_overrides.newtab}`)).toBe(true);
		if (browser === 'firefox') {
			expect(manifest.browser_specific_settings.gecko.id).toBe('getstarted@mfaizan.com');
		}
		if (browser !== 'chrome') {
			expect(existsSync(`.output/GetStarted-v${version}-${browser}.zip`)).toBe(true);
		}
	});
}
