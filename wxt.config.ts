import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';
import { alias, define } from './vite.shared.ts';

// https://wxt.dev/api/config.html
export default defineConfig({
	srcDir: 'src',
	modules: ['@wxt-dev/module-svelte'],
	alias: { $lib: alias.$lib },
	vite: () => ({ plugins: [tailwindcss()], define }),
	zip: {
		name: 'GetStarted',
		artifactTemplate: 'GetStarted-v{{packageVersion}}-{{browser}}.zip',
		sourcesTemplate: 'GetStarted-v{{packageVersion}}-sources.zip',
		// Firefox reviewers get the sources; leave out what the build does not need.
		excludeSources: [
			'asset/**',
			'artifacts/**',
			'tests/**',
			'dist/**',
			'test-results/**',
			'playwright-report/**'
		]
	},
	manifest: ({ browser }) => ({
		name: 'GetStarted - Minimal & Fast Startpage',
		short_name: 'GetStarted',
		description: 'Minimal & fast startpage for your browser.',
		author: 'Muhammad Faizan' as never,
		icons: {
			16: 'icon/favicon-16x16.png',
			32: 'icon/favicon-32x32.png',
			192: 'icon/android-chrome-192x192.png',
			512: 'icon/android-chrome-512x512.png'
		},
		action: { default_title: 'GetStarted' },
		permissions: browser === 'chrome' ? ['storage', 'search', 'favicon'] : ['storage'],
		...(browser === 'firefox' && {
			// The add-on id must never change, or updates and synced settings are lost.
			browser_specific_settings: { gecko: { id: 'getstarted@mfaizan.com' } },
			developer: { name: 'Muhammad Faizan', url: 'https://mfaizan.com' }
		})
	})
});
