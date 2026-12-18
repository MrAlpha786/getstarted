export function isFirefox(): boolean {
	return (
		typeof window !== 'undefined' &&
		typeof window.browser !== 'undefined' &&
		typeof window.browser.runtime !== 'undefined'
	);
}

export function isChrome(): boolean {
	return (
		typeof window !== 'undefined' &&
		typeof window.chrome !== 'undefined' &&
		typeof chrome.runtime !== 'undefined' &&
		typeof chrome.runtime.id !== 'undefined'
	);
}

/**
 * True when the browser's own default search can be used (the installed Chrome extension).
 * Don't infer this from isFirefox(): Chrome also defines `browser` inside extensions.
 */
export function hasBrowserSearch(): boolean {
	return typeof window !== 'undefined' && !!window.chrome?.search?.query;
}
