/** Settings used by the extension build (wxt.config.ts), the web build and the unit tests. */
import path from 'node:path';
import pkg from './package.json' with { type: 'json' };

export const alias = {
	$lib: path.resolve(import.meta.dirname, 'src/lib'),
	'@': path.resolve(import.meta.dirname, 'src')
};

export const define = {
	'import.meta.env.APP_VERSION': JSON.stringify(pkg.version)
};
