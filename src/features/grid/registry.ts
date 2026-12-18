import type { Component } from 'svelte';
import type { WidgetComponent, WidgetDefinition } from './define';
import { GRID } from './layout';

/** A widget as the page renders it. */
export type RegisteredWidget = WidgetDefinition & { component: Component<{ id: string }> };

export interface SettingsEntry {
	/** The id of the widget the settings belong to. */
	id: string;
	component: Component<{ id: string }>;
	order: number;
}

// Handing `id` to a component that does not declare it does nothing.
const withId = (component: WidgetComponent) => component as Component<{ id: string }>;

const validId = /^[a-z0-9-]+$/;

function problem({ id, size }: WidgetDefinition) {
	const { minW, maxW, minH, maxH } = size;
	if (!validId.test(id)) return 'ids use a-z, 0-9 and -';
	if (![minW, maxW, minH, maxH].every((n) => Number.isInteger(n) && n > 0)) {
		return 'sizes are whole numbers of cells';
	}
	if (minW > maxW || minH > maxH) return 'the smallest size is larger than the largest';
	if (minW > GRID.portrait.cols) return `it cannot be wider than ${GRID.portrait.cols} cells`;
}

/** The one list of widgets the page shows. Whatever is wrong is left out and noted, not fatal. */
export function createRegistry() {
	const widgets = new Map<string, RegisteredWidget>();
	const settings = new Map<string, SettingsEntry>();
	const errors: string[] = [];
	const byOrder = <T extends { id: string; order: number }>(items: Iterable<T>) =>
		[...items].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

	function add(widget: WidgetDefinition) {
		const reason = widgets.has(widget.id) ? 'the id is already taken' : problem(widget);
		if (reason) {
			errors.push(`Widget "${widget.id}" was not registered: ${reason}.`);
			return;
		}
		widgets.set(widget.id, { ...widget, component: withId(widget.component) });
		if (widget.settings) {
			const { id, order } = widget;
			settings.set(id, { id, order, component: withId(widget.settings) });
		}
	}

	return {
		add,
		get widgets() {
			return byOrder(widgets.values());
		},
		get settings() {
			return byOrder(settings.values());
		},
		errors
	};
}
