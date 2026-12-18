import { browser } from 'wxt/browser';

export interface SearchEngine {
	id: string;
	name: string;
	url: string;
}

/**
 * True when the browser's own default search can be used (the Chrome extension, which has the
 * `search` permission). Elsewhere the user picks a search engine in the settings.
 */
export const hasBrowserSearch = () => !!browser?.search?.query;

export function runSearch(query: string, engine: SearchEngine) {
	if (hasBrowserSearch()) void browser.search.query({ text: query });
	else window.location.assign(engine.url + encodeURIComponent(query));
}
