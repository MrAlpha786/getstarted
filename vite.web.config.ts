/** Builds the same page as a normal website / PWA, deployed to GitHub Pages. */
import path from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { alias, define } from './vite.shared.ts';

const root = import.meta.dirname;

export default defineConfig({
	root: path.resolve(root, 'src/entrypoints/newtab'),
	publicDir: path.resolve(root, 'public'),
	base: './',
	plugins: [svelte({ configFile: path.resolve(root, 'svelte.config.js') }), tailwindcss()],
	resolve: { alias },
	define,
	build: { outDir: path.resolve(root, 'dist/web'), emptyOutDir: true }
});
