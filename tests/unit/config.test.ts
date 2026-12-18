import { describe, expect, it } from 'vitest';
import defaultConfig from '$lib/config/default-config';
import { getSearchEngineById, supportedEngines } from '$lib/constants/search-engines';
import { setNestedErrorWithIndexKeys } from '$lib/forms/user-config/util';
import { UserConfigSchema } from '$lib/schemas/user-config';
import { tryImportUserConfig } from '$lib/utils/importUserConfig';
import { checkPendingMigrations, migrateUserConfig } from '$lib/utils/migrateUserConfig';
import pkg from '../../package.json' with { type: 'json' };

const copy = () => structuredClone(defaultConfig);

describe('settings validation', () => {
	it('accepts the default settings', () => {
		expect(UserConfigSchema.safeParse(defaultConfig).success).toBe(true);
	});

	it('reports each invalid field with its path and message', () => {
		const config = copy();
		config.userName = '';
		config.searchEngine = 'nope';
		config.cards[1].bookmarks[0].url = 'not a url';

		const result = UserConfigSchema.safeParse(config);
		const errors = {};
		for (const issue of result.error?.issues ?? []) {
			setNestedErrorWithIndexKeys(errors, issue.path as (string | number)[], issue.message);
		}

		expect(errors).toMatchObject({
			userName: 'Username is required',
			searchEngine: expect.any(String),
			cards: { 1: { bookmarks: { 0: { url: 'Must be a valid URL' } } } }
		});
	});
});

describe('search engines', () => {
	it('falls back to Google for an unknown id', () => {
		expect(getSearchEngineById('unknown').id).toBe('google');
		expect(supportedEngines.map((e) => e.id)).toContain('duckduckgo');
	});
});

describe('migration and import', () => {
	it('takes the app version from package.json', () => {
		expect(defaultConfig.version).toBe(pkg.version);
	});

	it('migrates old settings without losing user data', () => {
		const old = { ...copy(), migrationId: 0, userName: 'Ada' };
		expect(checkPendingMigrations(old)).toBe(true);
		const migrated = migrateUserConfig(old);
		expect(migrated.userName).toBe('Ada');
		expect(migrated.migrationId).toBe(defaultConfig.migrationId);
		expect(checkPendingMigrations(migrated)).toBe(false);
	});

	it('imports both the wrapped and the bare file format', () => {
		const wrapped = tryImportUserConfig({ version: pkg.version, config: copy() }, pkg.version);
		expect(wrapped.success).toBe(true);
		expect(tryImportUserConfig(copy(), pkg.version).success).toBe(true);
	});

	it('rejects another major version and non-settings input', () => {
		expect(tryImportUserConfig({ version: '99.0.0', config: copy() }, pkg.version).success).toBe(
			false
		);
		expect(tryImportUserConfig({ config: 'text' }, pkg.version).success).toBe(false);
	});
});
