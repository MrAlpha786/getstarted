<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import X from '@lucide/svelte/icons/x';
	import { mount, onDestroy, tick, unmount } from 'svelte';
	import { flip } from 'svelte/animate';
	import { dndzone, SOURCES, TRIGGERS, type DndEvent } from 'svelte-dnd-action';
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button';
	import * as Carousel from '$lib/components/ui/carousel';
	import { Toaster } from '$lib/components/ui/sonner';
	import type { CarouselAPI } from '$lib/components/ui/carousel/context';
	import { widgetState } from '@/core/widget-state.svelte';
	import type { BookmarkInput } from './bookmark-input';
	import {
		addBookmark,
		changeBookmark,
		inOrder,
		removeBookmark,
		restoreBookmark,
		setOrder
	} from './changes';
	import config from './config';
	import Favicon from './Favicon.svelte';
	import { releaseIcons } from './icons';
	import type { Bookmark, Card } from './model';

	const store = widgetState(config);
	const cards = $derived(store.value.cards);

	const flipDurationMs = 150;
	/** How long to hold an icon before it is picked up. */
	const HOLD = 350;
	/** The delete area's height at the bottom of the screen: as much of this as the grid leaves. */
	const DELETE_AREA = { min: 88, max: 112 };
	/** The "add" tile. It is an item of the list, which the drag library requires. */
	const ADD = 'add';
	/** Until a tile has been measured. */
	const FIRST_ROWS = 2;
	/** Space between tiles, and the height of the page dots, in pixels. */
	const GAP = 4;
	const DOTS = 20;

	type Tile = { id: string; bookmark?: Bookmark };

	// How many tiles a page holds follows from the room there is.
	let width = $state(0);
	let height = $state(0);
	let tileHeight = $state(0);
	const perRow = $derived(
		width < 420
			? Math.min(Math.max(Math.floor(width / 70), 2), 4)
			: Math.min(Math.floor((width + GAP) / (76 + GAP)), 8)
	);
	// As many rows as the widget's height holds, so that a taller widget shows more icons.
	const rows = $derived(
		tileHeight ? Math.max(Math.floor((height - DOTS + GAP) / (tileHeight + GAP)), 1) : FIRST_ROWS
	);

	function paginate(all: Tile[], size: number) {
		const count = Math.max(Math.ceil(all.length / size), 1);
		return Array.from({ length: count }, (_, i) => all.slice(i * size, (i + 1) * size));
	}

	// What is on screen. A drag changes it before anything is saved.
	const stored = () => paginate([...inOrder(cards), { id: ADD }], perRow * rows);
	let pages = $derived(stored());

	/** Every bookmark's key, in the order on screen. */
	const keys = () =>
		pages
			.flat()
			.filter((tile) => tile.id !== ADD)
			.map((tile) => tile.id);

	let api = $state<CarouselAPI>();
	let current = $state(0);
	let root = $state<HTMLElement>();

	function setApi(value: CarouselAPI | undefined) {
		api = value;
		const select = () => (current = value?.selectedScrollSnap() ?? 0);
		value?.on('select', select).on('reInit', select);
	}

	let dragging = $state(false);
	let overDelete = $state(false);
	/** The icon held with the mouse, lifted to show that it can be moved. */
	let lifted = $state<string | null>(null);
	let innerHeight = $state(0);
	let deleteArea = $state(DELETE_AREA.max);
	let dialog = $state({
		open: false,
		key: null as string | null,
		initial: { label: '', url: '' } as BookmarkInput
	});

	// The latest press on an icon, to tell a tap from a hold and from a drag.
	let press = { x: 0, y: 0, at: 0, touch: false, moved: false };
	let holding: ReturnType<typeof setTimeout>;

	// Loaded the first time it is opened, then kept.
	let editorUsed = $state(false);

	onDestroy(() => {
		clearTimeout(holding);
		clearInterval(turning);
		releaseIcons();
	});

	/*
	 * Messages belong to the bookmarks, so they are loaded and removed with them. Put on the body:
	 * inside a widget's box they could not sit at the bottom of the screen. Raised, so that they do
	 * not cover the settings button.
	 */
	function messages() {
		const toaster = mount(Toaster, {
			target: document.body,
			props: { position: 'bottom-center', offset: { bottom: 72 }, mobileOffset: { bottom: 72 } }
		});
		return () => void unmount(toaster);
	}

	function openDialog(tile?: Tile) {
		editorUsed = true;
		dialog = {
			open: true,
			key: tile?.id ?? null,
			initial: { label: tile?.bookmark?.label ?? '', url: tile?.bookmark?.url ?? '' }
		};
	}

	/** Returns whether the change was saved. */
	async function save(change: (cards: Card[]) => void) {
		const { cards } = store.copy();
		change(cards);
		const error = await store.save({ cards });
		if (!error) return true;
		pages = stored();
		toast.error(error);
		return false;
	}

	async function submit(value: BookmarkInput) {
		const { key } = dialog;
		if (key !== null) return void save((next) => changeBookmark(next, key, value));
		if (!(await save((next) => addBookmark(next, value)))) return;
		// Show the page it landed on.
		await tick();
		api?.reInit();
		api?.scrollTo(pages.length - 1);
	}

	// Deleting is immediate, and can be taken back from the message that follows.
	async function remove(key: string) {
		let removed: ReturnType<typeof removeBookmark> = null;
		if (!(await save((next) => (removed = removeBookmark(next, key)))) || !removed) return;
		const gone: NonNullable<ReturnType<typeof removeBookmark>> = removed;
		toast(`Deleted ${gone.bookmark.label}`, {
			action: { label: 'Undo', onClick: () => save((next) => restoreBookmark(next, gone)) }
		});
	}

	function onPress(event: PointerEvent, key: string) {
		if (event.button !== 0 || (event.target as Element).closest('[data-pencil]')) return;
		const touch = event.pointerType === 'touch';
		press = { x: event.clientX, y: event.clientY, at: Date.now(), touch, moved: false };
		// A touch hold is picked up by the drag library itself.
		if (!touch) holding = setTimeout(() => (lifted = key), HOLD);
	}

	/*
	 * The drag library keeps the carousel from seeing presses on icons, so pages are turned here:
	 * by a swipe (with the mouse, only beside the icons, where it cannot mean a drag), by the
	 * wheel, and by holding a dragged icon past either side.
	 */
	let swipe: { x: number; y: number } | null = null;
	let wheeled = 0;
	let edge = 0;
	let turning: ReturnType<typeof setInterval>;

	const turn = (step: number) => api?.scrollTo(current + step);

	function onSwipeStart(event: PointerEvent) {
		const onIcon = (event.target as Element).closest('.tile');
		swipe =
			event.pointerType === 'touch' || !onIcon ? { x: event.clientX, y: event.clientY } : null;
	}

	function onWheel(event: WheelEvent) {
		const { deltaX, deltaY } = event;
		const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
		if (Math.abs(delta) < 10 || Date.now() - wheeled < 400) return;
		wheeled = Date.now();
		turn(Math.sign(delta));
	}

	function turnAtEdge(next: number) {
		if (next === edge) return;
		edge = next;
		clearInterval(turning);
		if (next) turning = setInterval(() => turn(next), 600);
	}

	function release(event: PointerEvent) {
		clearTimeout(holding);
		lifted = null;
		if (!swipe || dragging || event.type === 'pointercancel') return;
		const x = event.clientX - swipe.x;
		if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(event.clientY - swipe.y)) turn(-Math.sign(x));
		swipe = null;
	}

	function track(event: MouseEvent | TouchEvent) {
		const point = 'touches' in event ? event.touches[0] : event;
		if (!point) return;
		if (Math.hypot(point.clientX - press.x, point.clientY - press.y) > 8) press.moved = true;
		if (!dragging || !root) return;
		overDelete = point.clientY > innerHeight - deleteArea;
		const { left, right } = root.getBoundingClientRect();
		const side = point.clientX < left + 12 ? -1 : point.clientX > right - 12 ? 1 : 0;
		turnAtEdge(overDelete ? 0 : side);
	}

	/*
	 * A hold or a drag must not also open the link. Listened for on the window, because a held
	 * element is moved out of the app, where the usual event handlers no longer hear it.
	 */
	function onClick(event: MouseEvent) {
		if (!(event.target as Element).closest('a.tile-link')) return;
		const fromKeyboard = event.detail === 0;
		if (!fromKeyboard && (press.moved || Date.now() - press.at >= HOLD)) event.preventDefault();
	}

	function startDrag() {
		if (dragging) return;
		// Kept clear of the grid where possible, so that moving into the last row is not deleting.
		const free = innerHeight - (root?.getBoundingClientRect().bottom ?? 0);
		deleteArea = Math.min(Math.max(free, DELETE_AREA.min), DELETE_AREA.max);
		dragging = true;
		clearTimeout(holding);
		lifted = null;
	}

	const setPage = (page: number, items: Tile[]) =>
		(pages = pages.map((tiles, i) => (i === page ? items : tiles)));

	function onConsider(page: number, event: CustomEvent<DndEvent<Tile>>) {
		startDrag();
		setPage(page, event.detail.items);
	}

	function onFinalize(page: number, event: CustomEvent<DndEvent<Tile>>) {
		const { info, items } = event.detail;
		const pointerDrag = info.source === SOURCES.POINTER;
		const toDelete = pointerDrag && overDelete;
		setPage(page, items);
		// Moved to another page: that page's event finishes the job.
		if (info.trigger === TRIGGERS.DROPPED_INTO_ANOTHER) return;
		dragging = false;
		turnAtEdge(0);

		// The other page of a move reports in first, so wait for both before reading the order.
		queueMicrotask(() => {
			overDelete = false;
			// Touch has no hover, so holding an icon and letting go is how to edit it.
			if (pointerDrag && press.touch && !press.moved) {
				return openDialog(pages.flat().find((t) => t.id === info.id));
			}
			if (toDelete) {
				pages = pages.map((tiles) => tiles.filter((t) => t.id !== info.id));
				return void remove(info.id);
			}
			const order = keys();
			void save((next) => setOrder(next, order));
		});
	}

	async function onKeydown(event: KeyboardEvent, key: string) {
		if (event.key === 'Delete') return void remove(key);
		const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
		const order = keys();
		const index = order.indexOf(key);
		const target = index + (step ?? 0);
		if (!event.shiftKey || !step || !order[target]) return;
		event.preventDefault();
		[order[index], order[target]] = [order[target]!, order[index]!];
		await save((next) => setOrder(next, order));
		// The icon may have gone to another page, and lost the focus on the way.
		await tick();
		root?.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus();
	}

	/** The "add" tile stays where it is. */
	function noDrag(node: HTMLElement) {
		// Before the library's own listeners on the same element.
		const stop = (event: Event) => event.stopImmediatePropagation();
		node.addEventListener('mousedown', stop);
		node.addEventListener('touchstart', stop, { passive: true });
		return () => {
			node.removeEventListener('mousedown', stop);
			node.removeEventListener('touchstart', stop);
		};
	}

	function measure(node: HTMLElement) {
		const observer = new ResizeObserver(() => (tileHeight = node.offsetHeight || tileHeight));
		observer.observe(node);
		return () => observer.disconnect();
	}

	// The dragged copy hangs outside the page, so it has to bring its shape and size along.
	function dressCopy(copy?: HTMLElement) {
		const page = document.querySelector<HTMLElement>('.pager');
		if (!copy || !page) return;
		copy.dataset.iconShape = page.dataset.iconShape;
		copy.style.setProperty('--icon', getComputedStyle(page).getPropertyValue('--icon'));
		copy.classList.add('tile-lifted');
		// Only the icon and its name travel.
		copy.querySelector('[data-pencil]')?.remove();
		Object.assign(copy.style, { border: '0', outline: 'none', boxShadow: 'none' });
	}
</script>

<svelte:window
	bind:innerHeight
	onclickcapture={onClick}
	onmousemove={track}
	ontouchmove={track}
	onpointerup={release}
	onpointercancel={release}
/>

<div
	{@attach messages}
	bind:this={root}
	bind:clientWidth={width}
	bind:clientHeight={height}
	class="pager flex min-h-0 w-full flex-1 flex-col overflow-hidden"
	data-icon-shape={store.value.iconShape}
	data-icon-size={store.value.iconSize}
	role="group"
	aria-label="Bookmarks"
	style:--per-row={perRow}
	onpointerdown={onSwipeStart}
	onwheel={onWheel}
>
	<p class="sr-only">
		Hold an icon to drag it to a new place, past a side to reach another page, or to the bottom of
		the screen to delete it. With the keyboard, Shift and the arrow keys move it and Delete removes
		it.
	</p>

	<Carousel.Root {setApi} opts={{ watchDrag: false }} class="shrink-0">
		<Carousel.Content class="ms-0">
			{#each pages as tiles, page (page)}
				<Carousel.Item class="ps-0">
					<ul
						class={['tiles', pages.length === 1 && 'justify-center']}
						style:height="{rows * (tileHeight + GAP) - GAP}px"
						aria-label="Bookmarks, page {page + 1}"
						use:dndzone={{
							items: tiles,
							flipDurationMs,
							delayTouchStart: HOLD,
							// The links are the tab stops, not the list or its items.
							zoneTabIndex: -1,
							zoneItemTabIndex: -1,
							dropTargetStyle: {},
							transformDraggedElement: dressCopy
						}}
						onconsider={(event) => onConsider(page, event)}
						onfinalize={(event) => onFinalize(page, event)}
					>
						{#each tiles as tile, index (tile.id)}
							{@const bookmark = tile.bookmark}
							<li
								class={['tile group relative', lifted === tile.id && 'tile-lifted']}
								animate:flip={{ duration: flipDurationMs }}
								onpointerdown={(event) => bookmark && onPress(event, tile.id)}
								oncontextmenu={(event) => press.touch && event.preventDefault()}
								{@attach page === 0 && index === 0 && measure}
								{@attach !bookmark && noDrag}
							>
								{#if bookmark}
									<a
										class="tile-link"
										data-key={tile.id}
										href={bookmark.url}
										draggable="false"
										onkeydown={(event) => onKeydown(event, tile.id)}
									>
										{#key bookmark.url}
											<Favicon url={bookmark.url} label={bookmark.label} />
										{/key}
										<span class="tile-label">{bookmark.label}</span>
									</a>
									<!-- On touch screens there is no hover: hold the icon and let go instead. -->
									<Button
										variant="outline"
										size="icon"
										data-pencil
										class="absolute top-0 right-0 size-6 cursor-pointer rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:hidden"
										aria-label="Edit {bookmark.label}"
										onclick={() => openDialog(tile)}
									>
										<Pencil class="size-3" />
									</Button>
								{:else}
									<!-- Built like any other tile, so that it sits in the grid as one of them. -->
									<button
										class="tile-link cursor-pointer hover:opacity-80"
										aria-label="Add bookmark"
										onclick={() => openDialog()}
									>
										<span class="tile-icon" data-kind="letter">
											<Plus class="size-1/2" />
										</span>
										<span class="tile-label">Add</span>
									</button>
								{/if}
							</li>
						{/each}
					</ul>
				</Carousel.Item>
			{/each}
		</Carousel.Content>
	</Carousel.Root>

	<div class="flex h-5 shrink-0 items-center justify-center">
		{#if pages.length > 1}
			{#each { length: pages.length }, page (page)}
				<button
					class="group/dot cursor-pointer p-1"
					aria-label="Page {page + 1}"
					aria-current={page === current}
					onclick={() => api?.scrollTo(page)}
				>
					<span
						class="bg-foreground/25 group-aria-[current=true]/dot:bg-foreground block h-1.5 w-1.5 rounded-full transition-all group-aria-[current=true]/dot:w-4"
					></span>
				</button>
			{/each}
		{/if}
	</div>
</div>

{#if dragging}
	<div
		class="delete-overlay"
		data-over={overDelete}
		style:--delete-area="{deleteArea}px"
		aria-hidden="true"
	>
		<span class="delete-cross"><X class="size-5" /></span>
	</div>
{/if}

{#if editorUsed}
	{#await import('./BookmarkDialog.svelte') then { default: BookmarkDialog }}
		<BookmarkDialog
			bind:open={dialog.open}
			isNew={dialog.key === null}
			initial={dialog.initial}
			onSubmit={submit}
			onDelete={() => remove(dialog.key!)}
		/>
	{/await}
{/if}
