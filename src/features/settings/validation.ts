import { userConfigSchema, type UserConfig } from '@/core/schema';

/** Error messages keyed by field path, for example `cards.0.bookmarks.1.url`. */
export type FieldErrors = Record<string, string>;

export function validateSettings(config: UserConfig): FieldErrors {
	const result = userConfigSchema.safeParse(config);
	if (result.success) return {};
	return Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));
}
