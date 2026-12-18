<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { userConfig } from '@/core/config.svelte';
	import type { Orientation, Rect, UserConfig } from '@/core/schema';
	import { arrange } from './arrange.svelte';
	import type { RegisteredGridWidget } from './registry';
	import {
		fit,
		GRID,
		makeRoom,
		placeWidgets,
		resize,
		samePlaces,
		screenFor,
		type Rects,
		type Side
	} from './layout';

	let { widgets }: { widgets: RegisteredGridWidget[] } = $props();

	let innerWidth = $state(0);
	let innerHeight = $state(0);
	let width = $state(0);
	let height = $state(0);
	const orientation = $derived<Orientation>(innerHeight > innerWidth ? 'portrait' : 'landscape');
	const grid = $derived(GRID[orientation]);

	const screen = $derived(screenFor(orientation, width, height));
	const saved = $derived(placeWidgets(widgets, userConfig.value.widgets, screen));
	// Changes made while arranging, kept until Done.
	let draft = $state<Rects | null>(null);
	/** Set by Reset: this orientation goes back to following the screen's size. */
	let reset = $state(false);
	let error = $state('');
	/** The one widget showing its handles. */
	let selected = $state<string | null>(null);
	const rects = $derived((arrange.active && draft) || saved);

	// The bar stays out of the way of a widget moved to the top.
	const barAtBottom = $derived(Object.values(rects).some((rect) => rect.y < 3));

	const sides: Side[] = ['left', 'right', 'top', 'bottom'];

	/** Where everything was when the widget now being moved was picked up. */
	let pickedUp: { id: string; rects: Rects; recorded: boolean } | null = null;

	/**
	 * The layouts to return to, one for each drop or Reset, however many cells it went through.
	 */
	let history = $state.raw<{ rects: Rects; draft: Rects | null; reset: boolean }[]>([]);

	const remember = () => (history = [...history, { rects, draft, reset }]);

	function pickUp(id: string) {
		pickedUp = { id, rects, recorded: false };
	}

	/** Back where it started is not a step. */
	function forgetUnchanged() {
		const last = history.at(-1);
		if (!pickedUp?.recorded || !last || !samePlaces(last.rects, rects)) return;
		({ draft, reset } = last);
		history = history.slice(0, -1);
		pickedUp.recorded = false;
	}

	function drop() {
		gesture = null;
		forgetUnchanged();
	}

	function undo() {
		const last = history.at(-1);
		if (!last) return;
		({ draft, reset } = last);
		history = history.slice(0, -1);
		pickedUp = null;
		gesture = null;
	}

	function onWindowKey(event: KeyboardEvent) {
		if (!arrange.active) return;
		if (event.key === 'Escape') return close();
		if (event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey) && !event.shiftKey) {
			event.preventDefault();
			undo();
		}
	}

	function set(id: string, rect: Rect) {
		// From the keyboard, a widget is held until another one is moved.
		if (pickedUp?.id !== id) pickUp(id);
		const next = makeRoom(widgets, pickedUp!.rects, id, rect, orientation);
		if (!next || samePlaces(next, rects)) return;
		if (!pickedUp!.recorded) {
			remember();
			pickedUp!.recorded = true;
		}
		draft = next;
		reset = false;
		// A drag is judged when it is let go; keys move one step at a time.
		if (!gesture) forgetUnchanged();
	}

	let gesture: {
		widget: RegisteredGridWidget;
		side?: Side;
		x: number;
		y: number;
		start: Rect;
	} | null = null;

	function grab(event: PointerEvent, widget: RegisteredGridWidget, side?: Side) {
		if (event.button !== 0) return;
		event.stopPropagation();
		selected = widget.id;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		const start = rects[widget.id]!;
		pickUp(widget.id);
		gesture = { widget, side, x: event.clientX, y: event.clientY, start };
	}

	function pull(event: PointerEvent) {
		if (!gesture) return;
		const { widget, side, start } = gesture;
		const { id } = widget;
		const across = Math.round((event.clientX - gesture.x) / (width / grid.cols));
		const down = Math.round((event.clientY - gesture.y) / (height / grid.rows));
		if (!side)
			set(id, fit(widget, { ...start, x: start.x + across, y: start.y + down }, orientation));
		else {
			const cells = side === 'left' || side === 'right' ? across : down;
			set(id, resize(widget, start, side, cells, orientation));
		}
	}

	// Arrows move the focused widget; with Shift they resize it from its right and bottom.
	function onKeydown(event: KeyboardEvent, widget: RegisteredGridWidget) {
		const step = {
			ArrowLeft: [-1, 0],
			ArrowRight: [1, 0],
			ArrowUp: [0, -1],
			ArrowDown: [0, 1]
		}[event.key];
		if (!step) return;
		event.preventDefault();
		const [across, down] = step as [number, number];
		const { id } = widget;
		const rect = rects[id]!;
		if (!event.shiftKey) {
			set(id, fit(widget, { ...rect, x: rect.x + across, y: rect.y + down }, orientation));
		} else if (across) set(id, resize(widget, rect, 'right', across, orientation));
		else set(id, resize(widget, rect, 'bottom', down, orientation));
	}

	function close() {
		arrange.active = false;
		draft = null;
		reset = false;
		selected = null;
		pickedUp = null;
		history = [];
		error = '';
	}

	async function done() {
		if (!draft) return close();
		const config = $state.snapshot(userConfig.value) as UserConfig;
		// A widget without room, or not installed, keeps its place for when it returns.
		const places = $state.snapshot(draft) as Rects;
		for (const [id, entry] of Object.entries(config.widgets)) {
			if (reset) delete entry.layout?.[orientation];
			else if (places[id]) entry.layout = { ...entry.layout, [orientation]: places[id] };
		}
		try {
			await userConfig.save(config);
			close();
		} catch (reason) {
			error = `Could not save: ${(reason as Error).message}`;
		}
	}

	function restore() {
		// Shown straight away, saved on Done.
		remember();
		draft = placeWidgets(widgets, undefined, screen);
		reset = true;
		pickedUp = null;
	}

	const place = ({ x, y, w, h }: Rect) =>
		`left:${(x / grid.cols) * 100}%;top:${(y / grid.rows) * 100}%;` +
		`width:${(w / grid.cols) * 100}%;height:${(h / grid.rows) * 100}%`;

	// Turning the screen while arranging starts again from that orientation's layout.
	$effect(() => {
		void orientation;
		draft = null;
		reset = false;
		pickedUp = null;
		history = [];
	});
</script>

<svelte:window bind:innerWidth bind:innerHeight onkeydown={onWindowKey} />

{#snippet broken(name: string)}
	<p class="text-muted-foreground text-center text-sm">{name} could not load.</p>
{/snippet}

<div class="relative h-full w-full" bind:clientWidth={width} bind:clientHeight={height}>
	{#if arrange.active}
		<svg
			data-dots
			class="text-foreground/30 pointer-events-none absolute inset-0 h-full w-full overflow-visible"
			aria-hidden="true"
		>
			{#each { length: grid.rows + 1 }, row (row)}
				{#each { length: grid.cols + 1 }, col (col)}
					<circle
						cx="{(col / grid.cols) * 100}%"
						cy="{(row / grid.rows) * 100}%"
						r="1.5"
						fill="currentColor"
					/>
				{/each}
			{/each}
		</svg>
	{/if}

	{#each widgets.filter((widget) => rects[widget.id]) as widget (widget.id)}
		{@const id = widget.id}
		<div
			class={[
				'absolute',
				selected === id && 'z-10',
				// The others glide out of the way; the one in hand follows at once.
				draft &&
					selected !== id &&
					'transition-[left,top,width,height] duration-150 motion-reduce:transition-none'
			]}
			data-widget={id}
			style={place(rects[id]!)}
		>
			<div class="widget" inert={arrange.active}>
				<!-- A widget that fails must not take the rest of the page with it. -->
				<svelte:boundary onerror={(reason) => console.error(reason)}>
					{#await widget.component() then { default: Widget }}
						<Widget {id} />
					{:catch}
						{@render broken(widget.name)}
					{/await}
					{#snippet failed()}
						{@render broken(widget.name)}
					{/snippet}
				</svelte:boundary>
			</div>

			{#if arrange.active}
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
				<div
					class="border-foreground/60 focus-visible:border-foreground focus-visible:bg-foreground/5 absolute inset-0 cursor-move touch-none rounded-xl border-2 outline-none"
					role="group"
					tabindex="0"
					aria-label="{widget.name} widget. Arrows move it, Shift and arrows resize it."
					onpointerdown={(event) => grab(event, widget)}
					onpointermove={pull}
					onpointerup={drop}
					onpointercancel={drop}
					onkeydown={(event) => onKeydown(event, widget)}
					onfocus={() => (selected = id)}
				>
					{#each selected === id ? sides : [] as side (side)}
						<span
							class="widget-handle"
							data-side={side}
							aria-hidden="true"
							onpointerdown={(event) => grab(event, widget, side)}
						></span>
					{/each}
				</div>
			{/if}
		</div>
	{/each}
</div>

{#if arrange.active}
	<div
		role="toolbar"
		aria-label="Arrange widgets"
		class={[
			'bg-box shadow-box fixed left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-xl p-1',
			barAtBottom ? 'bottom-(--edge)' : 'top-(--edge)'
		]}
	>
		{#if error}
			<span role="alert" class="text-destructive px-2 text-sm">{error}</span>
		{/if}
		<Button variant="ghost" size="sm" disabled={history.length === 0} onclick={undo}>Undo</Button>
		<Button variant="ghost" size="sm" onclick={restore}>Reset</Button>
		<Button variant="ghost" size="sm" onclick={close}>Cancel</Button>
		<Button size="sm" onclick={done}>Done</Button>
	</div>
{/if}
