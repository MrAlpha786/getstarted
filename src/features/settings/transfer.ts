import { upgradeConfig } from '@/core/migrations';
import type { UserConfig } from '@/core/schema';
import { isObject } from '@/core/widget-config';

/** The exported settings file is `{ version, config }`, with `files` when a widget has some. */
export const serializeSettings = (
	config: UserConfig,
	appVersion: string,
	files: Record<string, unknown> = {}
) =>
	JSON.stringify({
		version: appVersion,
		config,
		...(Object.keys(files).length > 0 && { files })
	});

export type ParseResult =
	| { ok: true; config: UserConfig; dropped: number; files?: Record<string, unknown> }
	| { ok: false; error: string };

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

	const {
		version,
		config = data,
		files
	} = data as { version?: unknown; config?: unknown; files?: unknown };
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

	return {
		ok: true,
		config: upgraded.config,
		dropped: upgraded.dropped,
		...(isObject(files) && { files })
	};
}
