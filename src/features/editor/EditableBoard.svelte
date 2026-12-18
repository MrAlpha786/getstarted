<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import Plus from '@lucide/svelte/icons/plus';
	import { flip } from 'svelte/animate';
	import { dndzone, SOURCES, TRIGGERS, type DndEvent } from 'svelte-dnd-action';
	import type { Bookmark, Card } from '@/core/schema';
	import { accent } from '@/features/bookmarks/accents';
	import BookmarkDialog from './BookmarkDialog.svelte';
	import type { BookmarkInput } from './bookmark-input';
	import { editor } from './editor.svelte';

	let { cards }: { cards: Card[] } = $props();

	const flipDurationMs = 150;
	// Shown on hover or keyboard focus, and always on touch screens.
	const moveButton =
		'text-muted-foreground hover:text-foreground hover:bg-muted rounded p-1 disabled:invisible pointer-fine:opacity-0 pointer-fine:group-hover/card:opacity-100 pointer-fine:focus-visible:opacity-100';
	let activeCard = $state(0);
	const rows = $derived(Math.max(1, ...cards.map((card) => card.bookmarks.length)));

	let dialog = $state({
		open: false,
		cardIndex: 0,
		id: null as number | null,
		initial: { label: '', url: '' } as BookmarkInput
	});

	function openDialog(cardIndex: number, bookmark?: Bookmark) {
		dialog = {
			open: true,
			cardIndex,
			id: bookmark?.id ?? null,
			initial: { label: bookmark?.label ?? '', url: bookmark?.url ?? '' }
		};
	}

	function applyDialog(value: BookmarkInput, target: number) {
		const from = cards[dialog.cardIndex]!;
		const to = cards[target]!;
		const index = from.bookmarks.findIndex((b) => b.id === dialog.id);

		if (index < 0) to.bookmarks.push({ id: editor.newId(), ...value });
		else if (from === to) from.bookmarks[index] = { id: dialog.id!, ...value };
		else {
			from.bookmarks.splice(index, 1);
			to.bookmarks.push({ id: dialog.id!, ...value });
		}
		activeCard = target;
	}

	const remove = (card: Card, id: number) =>
		(card.bookmarks = card.bookmarks.filter((b) => b.id !== id));

	// Dragging a bookmark out of every list and letting go deletes it.
	function onConsider(card: Card, event: CustomEvent<DndEvent<Bookmark>>) {
		const { trigger } = event.detail.info;
		if (trigger === TRIGGERS.DRAGGED_LEFT_ALL) editor.isDeleting = true;
		else if (trigger === TRIGGERS.DRAGGED_ENTERED) editor.isDeleting = false;
		card.bookmarks = event.detail.items;
	}

	function onFinalize(card: Card, event: CustomEvent<DndEvent<Bookmark>>) {
		const { items, info } = event.detail;
		editor.isDeleting = false;
		const droppedOutside =
			info.source === SOURCES.POINTER && info.trigger === TRIGGERS.DROPPED_OUTSIDE_OF_ANY;
		// Typed as a string, but it is the item's own id, which is a number here.
		const dragged = String(info.id);
		card.bookmarks = droppedOutside ? items.filter((b) => String(b.id) !== dragged) : items;
	}

	function onItemKeydown(event: KeyboardEvent, card: Card, id: number) {
		if (event.key === 'Delete' || event.key === 'Backspace') remove(card, id);
	}

	function moveCard(index: number, step: -1 | 1) {
		const target = index + step;
		[cards[index], cards[target]] = [cards[target]!, cards[index]!];
		activeCard = target;
	}
</script>

<!-- One box with tabs on phones, one box per card on wider screens, like the board itself. -->
<div
	class="max-sm:bg-box max-sm:shadow-box flex min-h-0 w-full flex-col max-sm:gap-2 max-sm:rounded-xl max-sm:p-2"
>
	<p class="sr-only">
		Drag bookmarks to rearrange them, or drag one out of the lists to delete it. The Delete key also
		removes the focused bookmark.
	</p>
	<!-- Phones show one card at a time, so they need tabs here too. -->
	<div class="flex shrink-0 gap-2 sm:hidden">
		{#each cards as card, i (card.id)}
			<button class={['tab', i === activeCard && accent(i).tab]} onclick={() => (activeCard = i)}>
				{card.name || `Card ${i + 1}`}
			</button>
		{/each}
	</div>

	<div class="short:text-sm flex min-h-0 gap-(--edge)" style:--rows={rows}>
		{#each cards as card, i (card.id)}
			<section
				aria-label={card.name}
				class={[
					'group/card sm:bg-box sm:shadow-box min-h-0 w-full min-w-0 flex-col rounded-xl sm:flex sm:p-2',
					i === activeCard ? 'flex' : 'hidden'
				]}
				animate:flip={{ duration: flipDurationMs }}
			>
				<header class="short:h-8 flex h-10 shrink-0 items-center">
					<button
						class={moveButton}
						disabled={i === 0}
						onclick={() => moveCard(i, -1)}
						aria-label="Move {card.name} left"
					>
						<ChevronLeft class="size-4" />
					</button>
					<input
						class={[
							'focus:bg-muted max-sm:bg-muted min-w-0 flex-1 rounded-md bg-transparent py-1 text-center sm:text-xl',
							accent(i).title,
							editor.errors[`cards.${i}.name`] && 'border-destructive border'
						]}
						aria-label="Card name"
						aria-invalid={!!editor.errors[`cards.${i}.name`]}
						bind:value={card.name}
					/>
					<button
						class={moveButton}
						disabled={i === cards.length - 1}
						onclick={() => moveCard(i, 1)}
						aria-label="Move {card.name} right"
					>
						<ChevronRight class="size-4" />
					</button>
				</header>

				<ul
					class="short:gap-0.5 relative flex min-h-6 shrink grow-0 basis-[calc(min(var(--rows),7)*var(--row))] flex-col gap-1 overflow-auto rounded-lg"
					aria-label="{card.name} bookmarks"
					use:dndzone={{
						items: card.bookmarks,
						type: 'bookmark',
						flipDurationMs,
						delayTouchStart: 200,
						dropTargetStyle: { outline: '2px solid var(--ring)' }
					}}
					onconsider={(event) => onConsider(card, event)}
					onfinalize={(event) => onFinalize(card, event)}
				>
					{#each card.bookmarks as bookmark (bookmark.id)}
						<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
						<li
							class="bg-background hover:border-ring flex h-[calc(var(--row)-0.25rem)] shrink-0 cursor-grab items-center gap-1 rounded-lg border pr-2 pl-1 shadow-xs active:cursor-grabbing"
							aria-label={bookmark.label}
							animate:flip={{ duration: flipDurationMs }}
							onclick={() => openDialog(i, bookmark)}
							onkeydown={(event) => onItemKeydown(event, card, bookmark.id)}
						>
							<GripVertical class="text-muted-foreground size-4 shrink-0" />
							<span class="min-w-0 flex-1 truncate">{bookmark.label}</span>
							<!-- Appears for keyboard users; Enter on the row itself picks it up. -->
							<button class="text-muted-foreground sr-only text-xs underline focus:not-sr-only">
								Edit {bookmark.label}
							</button>
						</li>
					{/each}
				</ul>

				<button
					class="hover:bg-muted text-muted-foreground hover:text-foreground short:mt-0 short:p-0.5 mt-1 flex w-full shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg p-1.5 text-sm"
					onclick={() => openDialog(i)}
					aria-label="Add bookmark to {card.name}"
				>
					<Plus class="size-4" /> Add
				</button>
			</section>
		{/each}
	</div>
</div>

<BookmarkDialog
	bind:open={dialog.open}
	isNew={dialog.id === null}
	initial={dialog.initial}
	cardIndex={dialog.cardIndex}
	cardNames={cards.map((card, i) => card.name || `Card ${i + 1}`)}
	onSubmit={applyDialog}
	onDelete={() => remove(cards[dialog.cardIndex]!, dialog.id!)}
/>
