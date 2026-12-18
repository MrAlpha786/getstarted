import { describe, expect, it } from 'vitest';
import defaultConfig from '@/core/defaults';
import { migrate, needsMigration } from '@/core/migrations';
import { schemeSchema, userConfigSchema } from '@/core/schema';
import { getSearchEngine, searchEngines } from '@/features/search/engines';
import { parseSettings, serializeSettings } from '@/features/settings/transfer';
import { activeScheme, schemeCss, schemes, textOn } from '@/features/theme/schemes';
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

describe('color schemes', () => {
	it('has at least ten valid built-in schemes, Gruvbox first', () => {
		expect(schemes.length).toBeGreaterThanOrEqual(10);
		expect(new Set(schemes.map((s) => s.id)).size).toBe(schemes.length);
		for (const scheme of schemes) expect(schemeSchema.safeParse(scheme).success).toBe(true);
		expect(schemes[0]?.id).toBe(defaultConfig.colorScheme);
	});

	it('uses the custom scheme when chosen, and falls back to the default', () => {
		const custom = structuredClone(schemes[2]!);
		expect(activeScheme('custom', custom)).toBe(custom);
		expect(activeScheme('custom')).toBe(schemes[0]);
		expect(activeScheme('no-such-scheme')).toBe(schemes[0]);
		expect(schemeCss(custom)).toContain(`--box:${custom.light.box}`);
	});

	it('picks readable text for an accent', () => {
		expect(textOn('#d79921')).toBe('#ffffff');
		expect(textOn('#ffd866')).toBe('#111111');
	});

	it('keeps a custom scheme through export and import, and rejects bad colors', () => {
		const { light, dark } = schemes[2]!;
		const config = { ...copy(), colorScheme: 'custom', customScheme: { light, dark } };
		const result = parseSettings(serializeSettings(config, pkg.version), pkg.version);
		expect(result).toEqual({ ok: true, config });

		config.customScheme = { light: { ...light, box: 'red;}body{display:none' }, dark };
		expect(parseSettings(serializeSettings(config, pkg.version), pkg.version).ok).toBe(false);
	});
});
