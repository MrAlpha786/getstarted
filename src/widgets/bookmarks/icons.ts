import { cachedValue } from '@/platform/storage';

/**
 * A bookmark's icon comes from Chrome's own favicon cache where there is one (the Chrome
 * extension), and otherwise from the site itself, at the usual addresses. No online icon service
 * learns what is bookmarked. What is found is remembered for a week, so a new tab does not look
 * again.
 */
export interface Icon {
	src: string;
	/** Drawn to fill its whole square, like a phone app icon, rather than to sit on a background. */
	full: boolean;
}

interface Entry {
	/** Missing when no icon was found. */
	icon?: Icon;
	at: number;
}

// Usually the sharpest first. The last is the one nearly every site has, often only 16 or 32px.
const PATHS = [
	'/apple-touch-icon.png',
	'/favicon.svg',
	'/android-chrome-192x192.png',
	'/favicon-192x192.png',
	'/apple-touch-icon-precomposed.png',
	'/favicon-96x96.png',
	'/favicon.ico'
];

/** Sharp enough for the largest icon size on a high-density screen: stop looking. */
const SHARP = 96;
/** How long an icon, or the lack of one, is remembered. */
const KEEP = 7 * 24 * 60 * 60 * 1000;
// Safe to lose, so it is not part of the user's settings.
const CACHE = 'siteIcons';

const chromeExtension = location.protocol === 'chrome-extension:';

const stored = cachedValue<Record<string, Entry>>(CACHE);
/** Undefined while the bookmarks are not on the page. */
let cache: Record<string, Entry> | undefined;

const isFresh = ({ at }: Entry) => Date.now() - at < KEEP;

/** To be done before the icons are shown, so that they are there from the first moment. */
export async function loadIcons() {
	let all: Record<string, Entry> = {};
	try {
		all = (await stored.get()) ?? {};
	} catch {
		// Unreadable only means looking again.
	}
	// Offline, an old icon is better than none.
	cache = Object.fromEntries(
		Object.entries(all).filter(([, entry]) => isFresh(entry) || !navigator.onLine)
	);
}

let unsaved: Record<string, Entry> | undefined;
let writing = false;

// Many icons arrive at once: one write at a time, each with all that is known by then.
async function save() {
	unsaved = cache;
	if (writing) return;
	writing = true;
	while (unsaved) {
		const next = unsaved;
		unsaved = undefined;
		// A full or blocked storage only means looking again next time.
		await stored.set(next).catch(() => {});
	}
	writing = false;
}

const load = (src: string) =>
	new Promise<HTMLImageElement | null>((resolve) => {
		const image = new Image();
		image.referrerPolicy = 'no-referrer';
		image.onload = () => resolve(image);
		image.onerror = () => resolve(null);
		image.src = src;
	});

// An image the page still holds is shown again without another request.
const held = new Map<string, HTMLImageElement>();

async function hold(src: string) {
	if (held.has(src)) return;
	const image = await load(src);
	if (image) held.set(src, image);
}

/** Chrome's picture for a page, as data that can be stored. */
async function fromChromeCache(pageUrl: string) {
	const image = await load(`/_favicon/?pageUrl=${encodeURIComponent(pageUrl)}&size=128`);
	if (!image) return '';
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 128;
	canvas.getContext('2d')?.drawImage(image, 0, 0, 128, 128);
	return canvas.toDataURL();
}

// Chrome answers with a globe for a page it has no icon for, so learn what that looks like.
let globe: Promise<string> | undefined;

async function askChrome(url: string): Promise<Icon | undefined> {
	if (!chromeExtension) return;
	const [src, blank] = await Promise.all([
		fromChromeCache(url),
		(globe ??= fromChromeCache('https://no-icon.invalid/'))
	]);
	if (src && src !== blank) return { src, full: false };
}

async function askSite(url: string): Promise<Icon | undefined> {
	const { origin } = new URL(url);
	let best: Icon | undefined;
	let bestWidth = 0;
	for (const path of PATHS) {
		const image = await load(origin + path);
		if (!image) continue;
		// A vector image is sharp at any size, whatever width it declares.
		const width = path.endsWith('.svg') ? SHARP : image.naturalWidth;
		if (width > bestWidth) {
			bestWidth = width;
			best = { src: origin + path, full: /apple-touch|android-chrome|192x192/.test(path) };
			held.set(best.src, image);
		}
		if (width >= SHARP) break;
	}
	return best;
}

async function search(url: string) {
	const before = cache?.[url];
	let icon = await askChrome(url);
	// Asking Chrome costs nothing, but a site that had no icon is left alone for a while.
	if (!icon && before && !before.icon) return undefined;
	icon ??= await askSite(url);
	// Being offline says nothing about the site.
	if (cache && (icon || navigator.onLine)) {
		cache[url] = { icon, at: Date.now() };
		void save();
	}
	return icon;
}

const searches = new Map<string, Promise<Icon | undefined>>();

const isWeb = (url: string) => URL.canParse(url) && new URL(url).protocol.startsWith('http');

/** The remembered icon, and whether to look for one. */
export function knownIcon(url: string) {
	const entry = cache?.[url];
	if (entry?.icon) void hold(entry.icon.src);
	// Chrome may have learnt a missing icon since, from a visit to the site.
	return { icon: entry?.icon, look: !entry || (!entry.icon && chromeExtension) };
}

export function findIcon(url: string): Promise<Icon | undefined> {
	if (!isWeb(url)) return Promise.resolve(undefined);
	let found = searches.get(url);
	if (!found) searches.set(url, (found = search(url)));
	return found;
}

/** For a remembered icon that no longer loads. */
export function forgetIcon(url: string) {
	searches.delete(url);
	if (!cache) return;
	delete cache[url];
	void save();
}

/** Lets go of the images and lookups held in memory. What was found stays in storage. */
export function releaseIcons() {
	held.clear();
	searches.clear();
	cache = undefined;
}
