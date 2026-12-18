import { upgradeConfig } from '@/core/migrations';
import type { UserConfig } from '@/core/schema';

/** The exported settings file is `{ version, config }`. */
export const serializeSettings = (config: UserConfig, appVersion: string) =>
	JSON.stringify({ version: appVersion, config });

export type ParseResult =
	{ ok: true; config: UserConfig; dropped: number } | { ok: false; error: string };

const invalid: ParseResult = { ok: false, error: 'Invalid settings file.' };

/** Reads a file exported by this or any earlier version, or a bare settings object. */
export function parseSettings(text: string, appVersion: string): ParseResult {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		return invalid;
	}
	if (!data || typeof data !== 'object') return invalid;

	const { version, config = data } = data as { version?: unknown; config?: unknown };
	// Every older version can be read; only a newer one may hold things we do not know about.
	const major = (value: string) => Number(value.split('.')[0]);
	if (typeof version === 'string' && major(version) > major(appVersion)) {
		return {
			ok: false,
			error: `Settings file is from a newer version (v${major(version)}). Update the app to import it.`
		};
	}

	const upgraded = upgradeConfig(config, appVersion);
	if (!upgraded) return invalid;

	return { ok: true, config: upgraded.config, dropped: upgraded.dropped };
}
