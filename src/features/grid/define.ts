/**
 * What a widget tells the page about itself. Each folder in `src/widgets` exports one from
 * `widget.ts`; see docs/WIDGETS.md.
 */
import type { Component } from 'svelte';
import type { Orientation, Rect } from '@/core/schema';

/** The screen a default place is chosen for. */
export interface Screen {
	orientation: Orientation;
	cols: number;
	rows: number;
	/** The size of one cell in pixels, or 0 before the page has been measured. */
	cell: { width: number; height: number };
	/** The centred column the page's own widgets line up on. */
	column: { x: number; w: number };
}

/**
 * Every widget and settings component is given the id it is registered under. A component that has
 * no use for it need not declare it.
 */
export type WidgetComponent = Component<{ id: string }> | Component<Record<string, never>>;

export interface WidgetDefinition {
	/** The folder's name. Saved settings use it, so it must never change. */
	id: string;
	name: string;
	component: WidgetComponent;
	/** Shown under Settings, General. */
	settings?: WidgetComponent;
	/** Smallest and largest size, in cells. */
	size: { minW: number; maxW: number; minH: number; maxH: number };
	/** Where it starts. If that is taken, the first free space is used instead. */
	place: (screen: Screen) => Rect;
	/** Lower numbers are placed, and listed in Settings, first. */
	order: number;
}

export const defineWidget = (definition: WidgetDefinition) => definition;
