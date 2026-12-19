import type { Component } from 'svelte';
import {
	isBackground,
	type BackgroundWidget,
	type ComponentLoader,
	type GridWidget,
	type WidgetDefinition
} from './define';
import { GRID } from './layout';

/** A widget as the page renders it. */
export type RegisteredWidget = RegisteredGridWidget | RegisteredBackgroundWidget;
export type RegisteredGridWidget = Loaded<GridWidget>;
export type RegisteredBackgroundWidget = Loaded<BackgroundWidget>;

type Loaded<T> = Omit<T, 'component' | 'settings' | 'applet'> & {
	component: Loader;
	settings?: Loader;
	applet?: Loader;
};

type Loader = () => Promise<{ default: Component<{ id: string; detail?: string | null }> }>;

// Handing `id` to a component that does not declare it does nothing.
const withId = (load: ComponentLoader) => load as Loader;

const validId = /^[a-z0-9-]+$/;

function problem(widget: WidgetDefinition) {
	if (!validId.test(widget.id)) return 'ids use a-z, 0-9 and -';
	if (widget.requires?.includes(widget.id)) return 'it cannot require itself';
	if (isBackground(widget)) return;
	const { minW, maxW, minH, maxH } = widget.size;
	if (![minW, maxW, minH, maxH].every((n) => Number.isInteger(n) && n > 0)) {
		return 'sizes are whole numbers of cells';
	}
	if (minW > maxW || minH > maxH) return 'the smallest size is larger than the largest';
	if (minW > GRID.portrait.cols) return `it cannot be wider than ${GRID.portrait.cols} cells`;
}

/** The one list of widgets the page shows. Whatever is wrong is left out and noted, not fatal. */
export function createRegistry() {
	const widgets = new Map<string, RegisteredWidget>();
	const errors: string[] = [];
	const byOrder = <T extends { id: string; order: number }>(items: Iterable<T>) =>
		[...items].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

	function add(widget: WidgetDefinition) {
		const reason = widgets.has(widget.id) ? 'the id is already taken' : problem(widget);
		if (reason) {
			errors.push(`Widget "${widget.id}" was not registered: ${reason}.`);
			return;
		}
		widgets.set(widget.id, {
			...widget,
			component: withId(widget.component),
			settings: widget.settings && withId(widget.settings),
			applet: widget.applet && withId(widget.applet)
		} as RegisteredWidget);
	}

	return {
		add,
		get widgets() {
			return byOrder(widgets.values());
		},
		errors
	};
}
