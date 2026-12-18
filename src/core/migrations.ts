/**
 * Turns settings from any release into the current shape. Used both for what is in storage and for
 * imported files, so anything that was once accepted keeps working.
 *
 * Formats seen so far, none of which may stop loading:
 * - v0.0.x to v0.2.x: no `version` and no `migrationId`
 * - v0.3.0: the same, exported as `{ version, config }`
 * - later 0.3 builds: `version` and `migrationId`
 * - the unreleased `overhaul` branch: `schemaVersion: 1`, otherwise like v0.2
 */
import { z } from 'zod/v4';
import { searchEngines } from '@/features/search/engines';
import { bookmarkSchema, themeSettingSchema, userConfigSchema, type UserConfig } from './schema';

type Data = Record<string, unknown>;

interface Migration {
	/** Increasing number; data with a lower `migrationId` gets this migration. */
	id: number;
	/** Gets data in the shape of its own time, before the repairs below. */
	up: (data: Data) => Data;
}

// For changes of shape, such as a renamed field. Append at the end; never edit released ones.
// A new optional field needs no migration: give it a default in the schema.
const migrations: Migration[] = [{ id: 30250820, up: (data) => data }];

export const latestMigrationId = migrations.at(-1)!.id;

export interface Upgrade {
	config: UserConfig;
	/** The data predates the latest migration. */
	outdated: boolean;
	/** Bookmarks that could not be kept, because their address is unusable. */
	dropped: number;
}

const isObject = (value: unknown): value is Data =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : '');

/** Keeps ids that are usable, and replaces missing or repeated ones, which would break lists. */
function uniqueIds<T extends { id: unknown }>(items: T[]): (T & { id: number })[] {
	const numbers = items.map((item) => (text(item.id) ? Number(item.id) : item.id));
	let next = Math.max(0, ...numbers.filter((id): id is number => Number.isFinite(id)));
	const used = new Set<number>();
	return items.map((item, index) => {
		let id = numbers[index] as number;
		if (!Number.isFinite(id) || used.has(id)) id = ++next;
		used.add(id);
		return { ...item, id };
	});
}

/** An address as close to the stored one as possible, or '' when there is nothing to open. */
function repairUrl(value: unknown) {
	const url = text(value).trim();
	// Anything that was accepted before is kept exactly as it is.
	if (z.url().safeParse(url).success) return url;
	const withScheme = `https://${url}`;
	return url && !/\s/.test(url) && z.url().safeParse(withScheme).success ? withScheme : '';
}

function nameFromUrl(url: string) {
	const host = URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : '';
	return host.split('.')[0] || url;
}

function repairBookmarks(value: unknown) {
	const items = Array.isArray(value) ? value : [];
	const kept = items.filter(isObject).flatMap((item) => {
		const url = repairUrl(item.url);
		return url
			? [{ id: item.id, url, label: text(item.label) || nameFromUrl(url), position: item.position }]
			: [];
	});
	return { bookmarks: uniqueIds(kept), dropped: items.length - kept.length };
}

/** Returns null when the data is not a settings object at all. */
export function upgradeConfig(input: unknown, appVersion: string): Upgrade | null {
	if (!isObject(input) || !Array.isArray(input.cards)) return null;

	const from = typeof input.migrationId === 'number' ? input.migrationId : 0;
	const pending = migrations.filter((migration) => migration.id > from);
	const data = pending.reduce((current, migration) => migration.up(current), input);

	let dropped = 0;
	const cards = uniqueIds(
		(data.cards as unknown[]).filter(isObject).map((card, index) => {
			const result = repairBookmarks(card.bookmarks);
			dropped += result.dropped;
			return {
				id: card.id,
				name: text(card.name) || `Card ${index + 1}`,
				bookmarks: result.bookmarks.map((b) => bookmarkSchema.parse(b))
			};
		})
	);

	const engine = text(data.searchEngine).toLowerCase();
	const theme = themeSettingSchema.safeParse(data.theme);
	const result = userConfigSchema.safeParse({
		...data,
		version: pending.length ? appVersion : text(data.version),
		migrationId: Math.max(from, latestMigrationId),
		userName: text(data.userName) || 'User',
		searchEngine: searchEngines.some((e) => e.id === engine) ? engine : searchEngines[0]!.id,
		theme: theme.success ? theme.data : 'system',
		// The default look was called Gruvbox during development, though only inspired by it.
		colorScheme: text(data.colorScheme).replace(/^gruvbox$/, 'classic') || undefined,
		customEngines: Array.isArray(data.customEngines) ? data.customEngines : undefined,
		cards
	});

	return result.success ? { config: result.data, outdated: pending.length > 0, dropped } : null;
}
