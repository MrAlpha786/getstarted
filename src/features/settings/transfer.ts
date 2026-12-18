import { migrate, needsMigration } from '@/core/migrations';
import { userConfigSchema, type UserConfig } from '@/core/schema';

/** The exported settings file is `{ version, config }`. */
export const serializeSettings = (config: UserConfig, appVersion: string) =>
	JSON.stringify({ version: appVersion, config });

export type ParseResult = { ok: true; config: UserConfig } | { ok: false; error: string };

const invalid: ParseResult = { ok: false, error: 'Invalid settings file.' };

/** Reads an exported file, or a bare settings object, and validates it. */
export function parseSettings(text: string, appVersion: string): ParseResult {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		return invalid;
	}
	if (!data || typeof data !== 'object') return invalid;

	const { version, config = data } = data as { version?: unknown; config?: unknown };
	const major = (value: string) => value.split('.')[0];
	if (typeof version === 'string' && major(version) !== major(appVersion)) {
		return {
			ok: false,
			error: `Settings file is from an incompatible version. Imported version: v${major(version)}, your app version: v${major(appVersion)}`
		};
	}

	const result = userConfigSchema.safeParse(config);
	if (!result.success) return invalid;

	const parsed = result.data;
	return {
		ok: true,
		config: needsMigration(parsed) ? migrate(parsed, appVersion) : parsed
	};
}
