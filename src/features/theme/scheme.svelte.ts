import type { Scheme } from '@/core/schema';
import { schemeCss } from './schemes';

/** Colours being tried out in the settings, shown before they are saved. */
export const preview = $state<{ scheme: Scheme | null }>({ scheme: null });

export function applyScheme(scheme: Scheme) {
	let style = document.getElementById('color-scheme');
	if (!style) {
		style = document.head.appendChild(document.createElement('style'));
		style.id = 'color-scheme';
	}
	style.textContent = schemeCss(scheme);
}
