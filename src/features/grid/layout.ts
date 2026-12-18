import type { Orientation, Rect, WidgetEntry } from '@/core/schema';
import type { Screen, GridWidget } from './define';

/*
 * The screen is a grid of cells, and each widget covers a rectangle of them. Cells stretch with
 * the screen, so a layout always fits. Wide and tall screens keep separate layouts.
 */

export const GRID: Record<Orientation, { cols: number; rows: number }> = {
	landscape: { cols: 16, rows: 20 },
	portrait: { cols: 8, rows: 20 }
};

/** Where each widget is, by id. A widget that found no room is missing. */
export type Rects = Record<string, Rect>;

/** The width the page's column has always had, in pixels. */
const COLUMN = 800;

export function screenFor(orientation: Orientation, gridWidth: number, gridHeight: number): Screen {
	const { cols, rows } = GRID[orientation];
	const cell = { width: gridWidth / cols, height: gridHeight / rows };
	// An even number of columns, so that it can sit exactly in the middle.
	const wanted = gridWidth > 0 ? Math.round(COLUMN / cell.width / 2) * 2 : cols;
	const w = orientation === 'portrait' ? cols : Math.min(Math.max(wanted, 6), cols - 2);
	return { orientation, cols, rows, cell, column: { x: (cols - w) / 2, w } };
}

const between = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** The nearest rectangle within the widget's limits and the grid. */
export function fit(widget: GridWidget, rect: Rect, orientation: Orientation): Rect {
	const { cols, rows } = GRID[orientation];
	const { minW, maxW, minH, maxH } = widget.size;
	const w = between(rect.w, Math.min(minW, cols), Math.min(maxW, cols));
	const h = between(rect.h, Math.min(minH, rows), Math.min(maxH, rows));
	return { x: between(rect.x, 0, cols - w), y: between(rect.y, 0, rows - h), w, h };
}

export const overlaps = (a: Rect, b: Rect) =>
	a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Whether the widget can take this place without covering another. */
export const isFree = (rects: Rects, id: string, rect: Rect) =>
	Object.entries(rects).every(([other, taken]) => other === id || !overlaps(taken, rect));

/** The first place, from the top, with room for the widget at its smallest. */
function firstFree(widget: GridWidget, rects: Rects, orientation: Orientation) {
	const { cols, rows } = GRID[orientation];
	const { minW: w, minH: h } = widget.size;
	for (let y = 0; y + h <= rows; y++) {
		for (let x = 0; x + w <= cols; x++) {
			if (isFree(rects, widget.id, { x, y, w, h })) return { x, y, w, h };
		}
	}
}

/** The free place closest to where the widget was, at its size there or else its smallest. */
function nearestFree(widget: GridWidget, from: Rect, rects: Rects, orientation: Orientation) {
	const { cols, rows } = GRID[orientation];
	const { minW, minH } = widget.size;
	for (const { w, h } of [from, { w: Math.min(minW, cols), h: Math.min(minH, rows) }]) {
		let best: Rect | undefined;
		let shortest = Infinity;
		for (let y = 0; y + h <= rows; y++) {
			for (let x = 0; x + w <= cols; x++) {
				const distance = (x - from.x) ** 2 + (y - from.y) ** 2;
				const rect = { x, y, w, h };
				if (distance < shortest && isFree(rects, widget.id, rect)) {
					best = rect;
					shortest = distance;
				}
			}
		}
		if (best) return best;
	}
}

/**
 * Puts a widget in a new place, and moves those in the way to the closest free one. `start` is
 * where everything was when the widget was picked up: working from it each time, the others go
 * back once it has passed. Returns null if one of them would have nowhere to go.
 */
export function makeRoom(
	widgets: GridWidget[],
	start: Rects,
	id: string,
	rect: Rect,
	orientation: Orientation
): Rects | null {
	const rects: Rects = { [id]: rect };
	const inTheWay: GridWidget[] = [];
	for (const widget of widgets) {
		const at = start[widget.id];
		if (!at || widget.id === id) continue;
		if (overlaps(at, rect)) inTheWay.push(widget);
		else rects[widget.id] = at;
	}
	for (const widget of inTheWay) {
		const place = nearestFree(widget, start[widget.id]!, rects, orientation);
		if (!place) return null;
		rects[widget.id] = place;
	}
	return rects;
}

export const samePlaces = (a: Rects, b: Rects) =>
	Object.keys(a).length === Object.keys(b).length &&
	Object.entries(a).every(([id, r]) => {
		const s = b[id];
		return !!s && r.x === s.x && r.y === s.y && r.w === s.w && r.h === s.h;
	});

export type Side = 'left' | 'right' | 'top' | 'bottom';

/** Pulls one side by a number of cells, leaving the opposite side where it is. */
export function resize(
	widget: GridWidget,
	rect: Rect,
	side: Side,
	cells: number,
	orientation: Orientation
): Rect {
	const { cols, rows } = GRID[orientation];
	const { minW, maxW, minH, maxH } = widget.size;
	let { x, y, w, h } = rect;
	if (side === 'right') w = between(w + cells, minW, Math.min(maxW, cols - x));
	if (side === 'bottom') h = between(h + cells, minH, Math.min(maxH, rows - y));
	if (side === 'left') {
		const right = x + w;
		w = between(w - cells, minW, Math.min(maxW, right));
		x = right - w;
	}
	if (side === 'top') {
		const bottom = y + h;
		h = between(h - cells, minH, Math.min(maxH, bottom));
		y = bottom - h;
	}
	return { x, y, w, h };
}

/**
 * The saved places for this screen's orientation. Widgets without one, such as newly added ones,
 * take their default or else the first free space, and never displace a saved one.
 */
export function placeWidgets(
	widgets: GridWidget[],
	entries: Record<string, WidgetEntry> | undefined,
	screen: Screen
): Rects {
	const { orientation } = screen;
	const rects: Rects = {};
	for (const widget of widgets) {
		const rect = entries?.[widget.id]?.layout?.[orientation];
		if (!rect) continue;
		// Another may have been moved here while this one was switched off.
		const saved = fit(widget, rect, orientation);
		if (isFree(rects, widget.id, saved)) rects[widget.id] = saved;
	}
	for (const widget of widgets) {
		if (rects[widget.id]) continue;
		const wanted = fit(widget, widget.place(screen), orientation);
		const rect = isFree(rects, widget.id, wanted) ? wanted : firstFree(widget, rects, orientation);
		if (rect) rects[widget.id] = rect;
	}
	return rects;
}
