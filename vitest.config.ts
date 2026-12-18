import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';
import { alias, define } from './vite.shared.ts';

export default defineConfig({
	plugins: [svelte()],
	resolve: { alias, conditions: ['browser'] },
	define,
	test: {
		environment: 'jsdom',
		include: ['tests/unit/**/*.test.ts'],
		unstubGlobals: true,
		// Lets `vi.resetModules` re-evaluate WXT's `browser` object after it has been stubbed.
		server: { deps: { inline: ['wxt', '@wxt-dev/browser'] } }
	}
});
