/**
 * What a widget tells the page about itself. Each folder in `src/widgets` exports one from
 * `widget.ts`; see docs/WIDGETS.md.
 */
import type { Component } from 'svelte';
import type { Orientation, Rect } from '@/core/schema';
import type { Command } from '@/features/commandline/define';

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
 * Loads a component when it is first needed, so that a widget that is switched off costs no memory:
 * `() => import('./Note.svelte')`. Every component is given the id of its widget, and need not
 * declare it.
 */
export type ComponentLoader = () => Promise<{
	default:
		| Component<{ id: string }>
		| Component<{ id: string; detail?: string | null }>
		| Component<Record<string, never>>;
}>;

interface Widget {
	/** The folder's name. Saved settings use it, so it must never change. */
	id: string;
	name: string;
	component: ComponentLoader;
	/**
	 * Its larger view, shown in a dialog over the page. A widget with one stays simple on the page,
	 * and the applet holds the rest; the widget opens it with `opens` and `OpenButton` from
	 * `@/features/applet` (docs/WIDGETS.md). To the user it is an applet; to the code it is still
	 * this widget, with more to it.
	 */
	applet?: ComponentLoader;
	/**
	 * How the applet's dialog looks: `page` (the default) has the widget's name above the applet;
	 * `app` is wide, with nothing above, for an applet that is a small app with its own layout.
	 */
	appletStyle?: 'page' | 'app';
	/** The widget's own page, opened from the list under Settings, Widgets. */
	settings?: ComponentLoader;
	/**
	 * Other widgets build on it: Settings, Widgets says what goes with it when it is switched off.
	 */
	core?: boolean;
	/**
	 * Ids of widgets it cannot do without. While one of them is off, or is not installed, this one
	 * is off as well, and comes back, with its place and settings, when they do.
	 */
	requires?: string[];
	/** What it adds to the command line, while it is on: `/name ...` (docs/WIDGETS.md). */
	commands?: Command[];
	/** Lower numbers are placed, and listed in Settings, first. */
	order: number;
}

/** A widget that takes a place on the grid. */
export interface GridWidget extends Widget {
	/** Smallest and largest size, in cells. */
	size: { minW: number; maxW: number; minH: number; maxH: number };
	/** Where it starts. If that is taken, the first free space is used instead. */
	place: (screen: Screen) => Rect;
}

/** A widget that covers the whole screen, behind the others. It is never moved or resized. */
export interface BackgroundWidget extends Widget {
	background: true;
}

export type WidgetDefinition = GridWidget | BackgroundWidget;

export const isBackground = <T extends object>(widget: T): widget is T & { background: true } =>
	'background' in widget;

export const defineWidget = <T extends WidgetDefinition>(definition: T) => definition;
