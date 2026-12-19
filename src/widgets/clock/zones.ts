/** Plain TypeScript, as the clock's `config.ts` reads it. */

/** The clocks the page shows, the local one counting as the first. */
export const MOST_ON_PAGE = 3;
/** The world clocks that can be kept, in the applet. */
export const MOST_ZONES = 12;

export function isZone(zone: unknown): zone is string {
	if (typeof zone !== 'string' || !zone) return false;
	try {
		new Intl.DateTimeFormat(undefined, { timeZone: zone });
		return true;
	} catch {
		return false;
	}
}

/** The zones that are real, once each, and no more than can be kept. */
export function validZones(value: unknown): string[] {
	const zones = Array.isArray(value) ? (value as unknown[]).filter(isZone) : [];
	return [...new Set(zones)].slice(0, MOST_ZONES);
}

export const localZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone;

/** `America/New_York` is New York. */
export const cityOf = (zone: string) => (zone.split('/').at(-1) ?? zone).replaceAll('_', ' ');

/** `America/Argentina/Buenos_Aires` is Argentina, for telling places of one name apart. */
export const regionOf = (zone: string) =>
	zone.split('/').slice(0, -1).join(' / ').replaceAll('_', ' ');

// For browsers that cannot list the zones themselves.
const common = [
	'Africa/Cairo', 'Africa/Johannesburg', 'Africa/Lagos', 'Africa/Nairobi',
	'America/Anchorage', 'America/Bogota', 'America/Chicago', 'America/Denver',
	'America/Halifax', 'America/Los_Angeles', 'America/Mexico_City', 'America/New_York',
	'America/Sao_Paulo', 'America/Toronto', 'America/Vancouver',
	'Asia/Bangkok', 'Asia/Dhaka', 'Asia/Dubai', 'Asia/Hong_Kong', 'Asia/Jakarta',
	'Asia/Karachi', 'Asia/Kolkata', 'Asia/Manila', 'Asia/Seoul', 'Asia/Shanghai',
	'Asia/Singapore', 'Asia/Tehran', 'Asia/Tokyo',
	'Atlantic/Reykjavik', 'Australia/Perth', 'Australia/Sydney',
	'Europe/Amsterdam', 'Europe/Berlin', 'Europe/Istanbul', 'Europe/London', 'Europe/Madrid',
	'Europe/Moscow', 'Europe/Paris', 'Europe/Rome', 'Europe/Stockholm',
	'Pacific/Auckland', 'Pacific/Honolulu', 'UTC'
]; // prettier-ignore

/** Every zone the browser knows. */
export function allZones(): string[] {
	const list = (Intl as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
	const zones = list ? list.call(Intl, 'timeZone') : common;
	return zones.includes('UTC') ? zones : [...zones, 'UTC'];
}

/** The zones that fit what was typed, such as `tok` or `new york`, those starting so first. */
export function findZones(query: string, zones = allZones(), limit = 8) {
	const typed = query.trim().toLowerCase().replaceAll('_', ' ').replace(/\s+/g, ' ');
	if (!typed) return [];
	const named = (zone: string) => zone.toLowerCase().replaceAll('_', ' ');
	const found = zones.filter((zone) => named(zone).includes(typed));
	const starts = (zone: string) => (cityOf(zone).toLowerCase().startsWith(typed) ? 0 : 1);
	return found.sort((a, b) => starts(a) - starts(b) || a.localeCompare(b)).slice(0, limit);
}
