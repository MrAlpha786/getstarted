import { describe, expect, it } from 'vitest';
import { defineWidget, type ComponentLoader, type GridWidget } from '@/features/grid/define';
import { createRegistry } from '@/features/grid/registry';
import { widgetConfigs } from '@/widgets/configs';
import { registry } from '@/widgets/registry';

const component = (() => new Promise(() => {})) as ComponentLoader;
const widget = (id: string, changes: Partial<GridWidget> = {}) =>
	defineWidget({
		id,
		name: id,
		component,
		size: { minW: 2, maxW: 4, minH: 2, maxH: 4 },
		place: () => ({ x: 0, y: 0, w: 2, h: 2 }),
		order: 1,
		...changes
	});

describe('widget registry', () => {
	it('registers every folder in src/widgets, each with its settings declared', () => {
		const folders = Object.keys(import.meta.glob('../../src/widgets/*/widget.ts'));
		const ids = folders.map((path) => path.split('/').at(-2)!).sort();
		expect(registry.errors).toEqual([]);
		expect(registry.widgets.map((w) => w.id).sort()).toEqual(ids);
		expect(widgetConfigs.map((c) => c.id).sort()).toEqual(ids);
		for (const { schema, defaults } of widgetConfigs) {
			expect(schema.safeParse(defaults).success).toBe(true);
		}
	});

	it('asks a background widget for no size', () => {
		const list = createRegistry();
		list.add(defineWidget({ id: 'sky', name: 'Sky', background: true, component, order: 1 }));
		expect(list.errors).toEqual([]);
	});

	it('carries a widget’s applet and how it looks, and loads it only when asked', async () => {
		const list = createRegistry();
		let loaded = 0;
		const applet = (() => {
			loaded++;
			return Promise.resolve({ default: (() => {}) as never });
		}) as ComponentLoader;
		list.add(widget('notes', { applet, appletStyle: 'app' }));
		list.add(widget('plain'));
		const [notes, plain] = list.widgets;
		expect(notes?.appletStyle).toBe('app');
		expect(plain?.applet).toBeUndefined();
		expect(loaded).toBe(0);
		await notes!.applet!();
		expect(loaded).toBe(1);
		// The clock and productivity have one.
		const ids = registry.widgets.filter((w) => w.applet).map((w) => w.id);
		expect(ids.sort()).toEqual(['clock', 'productivity']);
	});

	it('leaves out what is wrong and keeps the rest', () => {
		const list = createRegistry();
		list.add(widget('clock'));
		list.add(widget('clock'));
		list.add(widget('Bad Id'));
		list.add(widget('wide', { size: { minW: 9, maxW: 9, minH: 1, maxH: 1 } }));
		list.add(widget('upside', { size: { minW: 3, maxW: 2, minH: 1, maxH: 1 } }));
		expect(list.widgets.map((w) => w.id)).toEqual(['clock']);
		expect(list.errors).toHaveLength(4);
	});
});
