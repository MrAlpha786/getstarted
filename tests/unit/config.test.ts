import { describe, expect, it } from 'vitest';
import defaultConfig from '@/core/defaults';
import { migrate, needsMigration } from '@/core/migrations';
import { userConfigSchema } from '@/core/schema';
import { getSearchEngine, searchEngines } from '@/features/search/engines';
import { parseSettings, serializeSettings } from '@/features/settings/transfer';
import { firstInvalidCard, validateSettings } from '@/features/settings/validation';
import saved from '../fixtures/settings-v0.3.0.json' with { type: 'json' };
import pkg from '../../package.json' with { type: 'json' };

const copy = () => structuredClone(defaultConfig);

describe('settings validation', () => {
	it('accepts the defaults and data saved by v0.3.0', () => {
		expect(userConfigSchema.safeParse(defaultConfig).success).toBe(true);
		expect(userConfigSchema.safeParse(saved).success).toBe(true);
	});

	it('reports each invalid field by its path', () => {
		const config = copy();
		config.userName = '';
		config.searchEngine = 'nope';
		config.cards[1]!.bookmarks[0]!.url = 'not a url';

		const errors = validateSettings(config);

		expect(errors).toMatchObject({
			userName: 'Username is required',
			searchEngine: expect.any(String),
			'cards.1.bookmarks.0.url': 'Must be a valid URL'
		});
		expect(firstInvalidCard(errors)).toBe(1);
		expect(validateSettings(copy())).toEqual({});
	});
});

describe('search engines', () => {
	it('falls back to Google for an unknown id', () => {
		expect(getSearchEngine('unknown').id).toBe('google');
		expect(searchEngines.map((e) => e.id)).toContain('duckduckgo');
	});
});

describe('migration and import', () => {
	it('takes the app version from package.json', () => {
		expect(defaultConfig.version).toBe(pkg.version);
	});

	it('migrates old settings without losing user data', () => {
		const old = { ...copy(), migrationId: 0, userName: 'Ada' };
		expect(needsMigration(old)).toBe(true);
		const migrated = migrate(old, pkg.version);
		expect(migrated.userName).toBe('Ada');
		expect(migrated.migrationId).toBe(defaultConfig.migrationId);
		expect(needsMigration(migrated)).toBe(false);
	});

	it('leaves settings from a newer version alone', () => {
		expect(needsMigration({ ...copy(), migrationId: 99999999 })).toBe(false);
	});

	it('imports an export, a v0.3.0 file and a bare settings object', () => {
		const exported = parseSettings(serializeSettings(copy(), pkg.version), pkg.version);
		expect(exported).toEqual({ ok: true, config: copy() });
		const old = parseSettings(JSON.stringify({ version: '0.3.0', config: saved }), pkg.version);
		expect(old).toMatchObject({ ok: true, config: { userName: 'Returning User' } });
		expect(parseSettings(JSON.stringify(saved), pkg.version).ok).toBe(true);
	});

	it.each([
		['text that is not JSON', 'nonsense'],
		['settings with missing fields', '{"config":{"userName":"x"}}'],
		['another major version', JSON.stringify({ version: '99.0.0', config: saved })]
	])('rejects %s', (_, text) => {
		expect(parseSettings(text, pkg.version).ok).toBe(false);
	});
});
