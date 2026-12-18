import { describe, expect, it } from 'vitest';
import defaultConfig from '@/core/defaults';
import { upgradeConfig } from '@/core/migrations';
import type { Rect } from '@/core/schema';
import { defineWidget, isBackground, type ComponentLoader } from '@/features/grid/define';
import type { RegisteredGridWidget } from '@/features/grid/registry';
import {
	fit,
	GRID,
	isFree,
	makeRoom,
	placeWidgets,
	resize,
	screenFor
} from '@/features/grid/layout';
import { registry } from '@/widgets/registry';

const widgets = registry.widgets.filter(
	(widget): widget is RegisteredGridWidget => !isBackground(widget)
);
const orientations = ['landscape', 'portrait'] as const;
const named = (id: string) => widgets.find((widget) => widget.id === id)!;

const extra = (id: string, place: Rect, size = { minW: 2, maxW: 4, minH: 2, maxH: 4 }) =>
	defineWidget({
		id,
		name: id,
		component: (() => new Promise(() => {})) as ComponentLoader,
		size,
		place: () => place,
		order: 99
	});

describe('installed widgets', () => {
	it('have a default place inside their limits, clear of each other', () => {
		for (const orientation of orientations) {
			for (const width of [0, 288, 500, 708, 1248, 1888, 3808]) {
				for (const height of [0, 288, 328, 688, 768, 2128]) {
					const rects = placeWidgets(widgets, undefined, screenFor(orientation, width, height));
					for (const widget of widgets) {
						const rect = rects[widget.id];
						if (!rect) continue;
						expect(fit(widget, rect, orientation)).toEqual(rect);
						expect(isFree(rects, widget.id, rect)).toBe(true);
					}
					// The page's own widgets always have room.
					for (const id of ['greeting', 'search', 'bookmarks']) expect(rects[id]).toBeDefined();
				}
			}
		}
	});
});

describe('widget layout', () => {
	const screen = screenFor('landscape', 1248, 688);

	it('keeps a widget between its smallest and largest size, and on the grid', () => {
		const rect = fit(named('search'), { x: 99, y: -3, w: 1, h: 50 }, 'portrait');
		expect(rect).toEqual({ x: 4, y: 0, w: 4, h: 3 });
	});

	it('resizes one side and leaves the opposite one', () => {
		const start = { x: 4, y: 8, w: 8, h: 8 };
		const bookmarks = named('bookmarks');
		expect(resize(bookmarks, start, 'left', 99, 'landscape')).toMatchObject({ x: 8, w: 4 });
		expect(resize(bookmarks, start, 'top', -99, 'landscape')).toMatchObject({ y: 2, h: 14 });
		expect(resize(bookmarks, start, 'right', 99, 'landscape').x + 12).toBe(GRID.landscape.cols);
	});

	it('uses saved places for their orientation only', () => {
		const greeting = { x: 0, y: 0, w: 4, h: 2 };
		const layout = { greeting: { layout: { landscape: greeting } } };
		expect(placeWidgets(widgets, layout, screen).greeting).toEqual(greeting);
		const tall = screenFor('portrait', 358, 768);
		expect(placeWidgets(widgets, layout, tall).greeting).not.toEqual(greeting);
	});

	it('gives a new widget free space without moving saved ones', () => {
		const search = { x: 0, y: 0, w: 4, h: 2 };
		const added = extra('added', search);
		const rects = placeWidgets(
			[...widgets, added],
			{ search: { layout: { landscape: search } } },
			screen
		);
		expect(rects.search).toEqual(search);
		expect(isFree(rects, 'added', rects.added!)).toBe(true);
	});

	it('does not put a returning widget over one moved into its place', () => {
		const rect = { x: 0, y: 0, w: 4, h: 2 };
		const at = { layout: { landscape: rect } };
		const rects = placeWidgets(widgets, { greeting: at, search: at }, screen);
		expect(rects.greeting).toEqual(rect);
		expect(isFree(rects, 'search', rects.search!)).toBe(true);
	});

	it('moves others out of the way, and puts them back once it has passed', () => {
		const size = { minW: 2, maxW: 4, minH: 2, maxH: 4 };
		const rect = (x: number, y: number) => ({ x, y, w: 2, h: 2 });
		const two = [extra('a', rect(0, 0), size), extra('b', rect(0, 4), size)];
		const start = { a: rect(0, 0), b: rect(0, 4) };

		const over = makeRoom(two, start, 'a', rect(0, 4), 'landscape')!;
		expect(over.a).toEqual(rect(0, 4));
		expect(over.b).not.toEqual(rect(0, 4));
		expect(isFree(over, 'b', over.b!)).toBe(true);

		expect(makeRoom(two, start, 'a', rect(0, 10), 'landscape')).toEqual({
			a: rect(0, 10),
			b: rect(0, 4)
		});
	});

	it('refuses a move that would leave another with nowhere to go', () => {
		const size = { minW: 16, maxW: 16, minH: 10, maxH: 10 };
		const half = (y: number) => ({ x: 0, y, w: 16, h: 10 });
		const halves = [extra('a', half(0), size), extra('b', half(10), size)];
		const start = { a: half(0), b: half(10) };
		expect(makeRoom(halves, start, 'a', half(5), 'landscape')).toBeNull();
		// Changing places works.
		expect(makeRoom(halves, start, 'a', half(10), 'landscape')?.b).toEqual(half(0));
	});

	it('leaves out a widget there is no room for', () => {
		const huge = { minW: 16, maxW: 16, minH: 20, maxH: 20 };
		const added = extra('huge', { x: 0, y: 0, w: 16, h: 20 }, huge);
		expect(placeWidgets([...widgets, added], undefined, screen).huge).toBeUndefined();
	});

	it('keeps places with each widget, also from before widgets had their own entry', () => {
		const rect = { x: 0, y: 1, w: 8, h: 2 };
		const { version, colorScheme } = defaultConfig;
		const old = {
			version,
			colorScheme,
			migrationId: 30250820,
			cards: [],
			layout: { portrait: { search: rect } }
		};
		const moved = upgradeConfig(old, '1.0.0')!.config;
		expect(moved.widgets.search?.layout).toEqual({ portrait: rect });
		expect(upgradeConfig(moved, '1.0.0')?.config).toEqual(moved);

		const broken = structuredClone(moved);
		broken.widgets.search!.layout = { portrait: 5 } as never;
		const kept = upgradeConfig(broken, '1.0.0')!.config;
		expect(kept.widgets.search).toEqual({ config: { engine: 'google' } });
	});

	it('keeps the entry of a widget that is not installed', () => {
		const config = structuredClone(defaultConfig);
		config.widgets.gone = { config: { text: 'kept' } };
		expect(upgradeConfig(config, '1.0.0')?.config.widgets.gone).toEqual(config.widgets.gone);
	});
});
