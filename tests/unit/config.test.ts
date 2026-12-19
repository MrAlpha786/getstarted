import { describe, expect, it } from 'vitest';
import defaultConfig from '@/core/defaults';
import { latestMigrationId, upgradeConfig } from '@/core/migrations';
import { schemeSchema, userConfigSchema, type UserConfig } from '@/core/schema';
import { parseSettings, serializeSettings } from '@/features/settings/transfer';
import { activeScheme, schemeCss, schemes } from '@/features/theme/schemes';
import type { Card } from '@/widgets/bookmarks/model';
import { getSearchEngine, searchEngines } from '@/widgets/search/engines';
import saved from '../fixtures/settings-v0.3.0.json' with { type: 'json' };
import pkg from '../../package.json' with { type: 'json' };

const copy = () => structuredClone(defaultConfig);

const cardsOf = (config: UserConfig) =>
	(config.widgets.bookmarks!.config as { cards: Card[] }).cards;

describe('settings validation', () => {
	it('accepts the defaults', () => {
		expect(userConfigSchema.safeParse(defaultConfig).success).toBe(true);
	});

	it('reports each invalid field by its path, from the widget that owns it', () => {
		const config = copy();
		config.widgets.greeting!.config = { name: '' };
		config.widgets.search!.config = { engine: 'nope' };
		cardsOf(config)[1]!.bookmarks[0]!.url = 'not a url';

		const result = userConfigSchema.safeParse(config);

		expect(result.error?.issues.map((issue) => issue.path.join('.')).sort()).toEqual([
			'widgets.bookmarks.config.cards.1.bookmarks.0.url',
			'widgets.greeting.config.name',
			'widgets.search.config.engine'
		]);
	});
});

describe('search engines', () => {
	it('falls back to Google for an unknown id', () => {
		expect(getSearchEngine('unknown').id).toBe('google');
		expect(searchEngines.map((e) => e.id)).toContain('duckduckgo');
	});
});

describe('settings from every earlier version', () => {
	// The first releases stored neither of these.
	const v02 = { ...saved, version: undefined, migrationId: undefined };
	const formats = {
		'v0.0 to v0.2, without any version': v02,
		'the v0.3.0 export': { version: '0.3.0', config: v02 },
		'a later 0.3 export': { version: '0.3.0', config: saved },
		'the overhaul branch': { ...v02, schemaVersion: 1 }
	};

	it('takes the app version from package.json', () => {
		expect(defaultConfig.version).toBe(pkg.version);
	});

	it.each(Object.entries(formats))('keeps everything from %s', (_, file) => {
		const result = parseSettings(JSON.stringify(file), pkg.version);
		expect(result).toMatchObject({
			ok: true,
			dropped: 0,
			config: {
				widgets: {
					greeting: { config: { name: saved.userName, messages: [] } },
					search: { config: { engine: saved.searchEngine } },
					bookmarks: { config: { cards: saved.cards } }
				},
				colorScheme: 'classic',
				migrationId: latestMigrationId
			}
		});
	});

	it('still reads them after the app reaches a new major version', () => {
		const file = JSON.stringify({ version: '0.3.0', config: v02 });
		expect(parseSettings(file, '2.0.0').ok).toBe(true);
	});

	it('repairs what it can instead of rejecting the file', () => {
		const damaged = {
			searchEngine: 'Bing',
			theme: 'blue',
			cards: [
				{
					bookmarks: [
						{ id: 1, url: 'google.com' },
						{ id: 1, label: 'same id', url: 'https://example.com' },
						{ id: '7', label: 'text id', url: 'about:blank' },
						{ label: 'no address', url: '' },
						'junk'
					]
				},
				{ id: 0, name: 'Empty' }
			]
		};
		const result = upgradeConfig(damaged, pkg.version)!;
		expect(result.dropped).toBe(2);
		expect(result.config.theme).toBeUndefined();
		expect(result.config.widgets.greeting?.config).toMatchObject({ name: 'User' });
		expect(result.config.widgets.search?.config).toEqual({ engine: 'bing' });
		expect(cardsOf(result.config)).toMatchObject([
			{
				name: 'Card 1',
				bookmarks: [
					{ id: 1, label: 'google', url: 'https://google.com' },
					{ id: 8, label: 'same id', url: 'https://example.com' },
					{ id: 7, label: 'text id', url: 'about:blank' }
				]
			},
			{ name: 'Empty', bookmarks: [] }
		]);
		expect(new Set(cardsOf(result.config).map((c) => c.id)).size).toBe(2);
	});

	it('changes nothing the second time', () => {
		const once = upgradeConfig(v02, pkg.version)!;
		expect(once.outdated).toBe(true);
		expect(upgradeConfig(once.config, pkg.version)).toEqual({ ...once, outdated: false });
	});

	it('exports every widget in the one file', () => {
		const file = JSON.parse(serializeSettings(copy(), pkg.version));
		expect(Object.keys(file.config.widgets).sort()).toEqual([
			'bookmarks',
			'clock',
			'greeting',
			'productivity',
			'search',
			'wallpaper'
		]);
	});

	it('carries a widget’s files beside the settings', () => {
		const files = { wallpaper: 'data:image/png;base64,AAAA' };
		const exported = serializeSettings(copy(), pkg.version, files);
		expect(parseSettings(exported, pkg.version)).toMatchObject({ ok: true, files });
	});

	it('imports its own export unchanged', () => {
		const exported = parseSettings(serializeSettings(copy(), pkg.version), pkg.version);
		expect(exported).toEqual({ ok: true, config: copy(), dropped: 0 });
	});

	it.each([
		['text that is not JSON', 'nonsense'],
		['something without widgets or bookmark cards', '{"config":{"userName":"x"}}'],
		['a newer major version', JSON.stringify({ version: '99.0.0', config: saved })]
	])('rejects %s', (_, text) => {
		expect(parseSettings(text, pkg.version).ok).toBe(false);
	});
});

describe('color schemes', () => {
	it('has at least ten valid built-in schemes, Classic first', () => {
		expect(schemes.length).toBeGreaterThanOrEqual(10);
		expect(new Set(schemes.map((s) => s.id)).size).toBe(schemes.length);
		for (const scheme of schemes) expect(schemeSchema.safeParse(scheme).success).toBe(true);
		expect(schemes[0]?.id).toBe(defaultConfig.colorScheme);
	});

	it('uses the custom scheme when chosen, and falls back to the default', () => {
		const custom = structuredClone(schemes[3]!);
		expect(activeScheme('custom', custom)).toBe(custom);
		expect(activeScheme('custom')).toBe(schemes[0]);
		expect(activeScheme('no-such-scheme')).toBe(schemes[0]);
		expect(schemeCss(custom)).toContain(`--box:${custom.light.box}`);
	});

	// Nothing but colour sets the search box apart from the page.
	it('has boxes that stand out from the page in every scheme', () => {
		const lightness = (hex: string) => {
			const [r, g, b] = [1, 3, 5].map((i) => {
				const c = parseInt(hex.slice(i, i + 2), 16) / 255;
				return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
			});
			return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05;
		};
		for (const { id, light, dark } of schemes) {
			expect(lightness(light.box) / lightness(light.background), id).toBeGreaterThanOrEqual(1.15);
			expect(lightness(dark.box) / lightness(dark.background), id).toBeGreaterThanOrEqual(1.25);
		}
	});

	it('keeps a custom scheme through export and import, and rejects bad colors', () => {
		const { light, dark } = schemes[3]!;
		const config = { ...copy(), colorScheme: 'custom', customScheme: { light, dark } };
		const result = parseSettings(serializeSettings(config, pkg.version), pkg.version);
		expect(result).toEqual({ ok: true, config, dropped: 0 });

		config.customScheme = { light: { ...light, box: 'red;}body{display:none' }, dark };
		expect(parseSettings(serializeSettings(config, pkg.version), pkg.version).ok).toBe(false);
	});
});
