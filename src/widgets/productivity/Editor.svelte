<!-- One note, written in place: what is typed is saved a moment after, and when leaving it. -->
<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Pin from '@lucide/svelte/icons/pin';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash from '@lucide/svelte/icons/trash-2';
	import X from '@lucide/svelte/icons/x';
	import { onDestroy, tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as actions from './actions';
	import {
		MOST_BODY,
		MOST_ITEM,
		MOST_TITLE,
		newId,
		progress,
		when,
		type Item,
		type Note
	} from './list';

	let { note, onback, ondelete }: { note: Note; onback: () => void; ondelete: () => void } =
		$props();

	// What is on the screen. It follows the stored note, except while there is something not saved.
	// svelte-ignore state_referenced_locally
	let title = $state(note.title);
	// svelte-ignore state_referenced_locally
	let body = $state(note.body);
	// svelte-ignore state_referenced_locally
	let items = $state<Item[]>(structuredClone($state.snapshot(note.items)));
	let dirty = false;
	let discarded = false;
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		// Read, so that a change made elsewhere, or an undo, shows.
		void note.updated;
		if (dirty) return;
		title = note.title;
		body = note.body;
		items = structuredClone($state.snapshot(note.items));
	});

	/** `leaving` also drops the items left blank. */
	async function flush(leaving = false) {
		clearTimeout(timer);
		if (leaving && note.kind === 'list' && items.some((item) => !item.text.trim())) dirty = true;
		if (!dirty) return;
		dirty = false;
		try {
			await actions.update(note.id, {
				title,
				...(note.kind === 'text'
					? { body }
					: { items: $state.snapshot(items).filter((item) => !leaving || item.text.trim()) })
			});
		} catch (error) {
			toast.error((error as Error).message);
		}
	}

	function changed(now = false) {
		dirty = true;
		clearTimeout(timer);
		if (now) void flush();
		else timer = setTimeout(() => void flush(), 600);
	}

	onDestroy(() => {
		void flush(true);
		// A note left with nothing in it is not kept.
		const empty = !title.trim() && !body.trim() && !items.some((item) => item.text.trim());
		if (empty && !discarded) void actions.discard(note.id).catch(() => {});
	});

	const progressNow = $derived(progress({ ...note, items }));
	const ticked = $derived(items.filter((item) => item.done).length);

	async function addItem(after = items.length - 1) {
		const item: Item = { id: newId(), text: '', done: false };
		items.splice(after + 1, 0, item);
		await tick();
		document.getElementById(`item-${item.id}`)?.focus();
	}

	async function onItemKey(event: KeyboardEvent, index: number) {
		const input = event.currentTarget as HTMLInputElement;
		if (event.key === 'Enter') {
			event.preventDefault();
			if (input.value.trim()) await addItem(index);
		} else if (event.key === 'Backspace' && input.value === '') {
			event.preventDefault();
			removeItem(index);
			await tick();
			const previous = items[index - 1];
			if (previous) document.getElementById(`item-${previous.id}`)?.focus();
		}
	}

	function removeItem(index: number) {
		items.splice(index, 1);
		changed();
	}

	async function clearTicked() {
		await flush();
		try {
			await actions.clearTicked(note.id);
		} catch (error) {
			toast.error((error as Error).message);
		}
	}

	async function pin() {
		try {
			await actions.update(note.id, { pinned: !note.pinned });
		} catch (error) {
			toast.error((error as Error).message);
		}
	}

	async function remove() {
		dirty = false;
		discarded = true;
		clearTimeout(timer);
		ondelete();
		try {
			await actions.remove(note.id);
		} catch (error) {
			toast.error((error as Error).message);
		}
	}

	// Ready to write in a new note, but not on touch screens, where that brings up the keyboard.
	const focusNew = (node: HTMLElement) => {
		if (!note.title && matchMedia('(pointer: fine)').matches) node.focus();
	};

	const small =
		'text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer rounded-md p-1.5 transition-colors';
</script>

<div class="flex h-full min-h-0 flex-col">
	<div class="flex shrink-0 items-center gap-1 px-4 pt-3 pr-14">
		<button class={[small, 'md:hidden']} aria-label="Back to notes" onclick={onback}>
			<ArrowLeft class="size-4" />
		</button>
		<span class="text-muted-foreground flex-1 truncate px-1 text-xs">
			{note.updated ? `Edited ${when(note.updated)}` : ''}
		</span>
		<button
			class={[small, note.pinned && 'text-foreground']}
			aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
			aria-pressed={note.pinned}
			title={note.pinned ? 'Unpin' : 'Pin to the top'}
			onclick={pin}
		>
			<Pin class={['size-4', note.pinned && 'fill-current']} />
		</button>
		<button class={small} aria-label="Delete note" title="Delete" onclick={remove}>
			<Trash class="size-4" />
		</button>
	</div>

	<div class="flex min-h-0 flex-1 flex-col px-6 pt-2 pb-4">
		<input
			class="placeholder:text-muted-foreground/60 w-full shrink-0 bg-transparent py-1 text-2xl font-semibold tracking-tight outline-none"
			aria-label="Title"
			placeholder={note.kind === 'list' ? 'Checklist' : 'Title'}
			maxlength={MOST_TITLE}
			autocomplete="off"
			bind:value={title}
			oninput={() => changed()}
			onkeydown={(event) => {
				if (event.key === 'Enter') {
					event.preventDefault();
					const next = document.querySelector<HTMLElement>('[data-editor-field]');
					next?.focus();
				}
			}}
			{@attach focusNew}
		/>

		{#if note.kind === 'text'}
			<div class="mt-2 min-h-0 flex-1 overflow-y-auto">
				<textarea
					data-editor-field
					class="placeholder:text-muted-foreground/60 field-sizing-content min-h-full w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none"
					aria-label="Text"
					placeholder="Start writing"
					maxlength={MOST_BODY}
					bind:value={body}
					oninput={() => changed()}></textarea>
			</div>
		{:else}
			<div class="text-muted-foreground mt-1 flex shrink-0 items-center gap-3 text-xs">
				{#if items.length > 0}
					<span>{progressNow.done} of {progressNow.total} done</span>
					<div class="bg-muted h-1 max-w-40 flex-1 overflow-hidden rounded-full">
						<div
							class="bg-foreground/70 h-full rounded-full transition-all"
							style:width="{progressNow.total ? (progressNow.done / progressNow.total) * 100 : 0}%"
						></div>
					</div>
				{/if}
				{#if ticked > 0}
					<button
						class="hover:text-foreground ml-auto cursor-pointer rounded px-1.5 py-0.5"
						onclick={clearTicked}
					>
						Clear finished
					</button>
				{/if}
			</div>
			<ul class="mt-2 min-h-0 flex-1 overflow-y-auto" aria-label="Items">
				{#each items as item, index (item.id)}
					<li class="group flex items-center gap-2.5 rounded-md py-1">
						<Checkbox
							class="cursor-pointer"
							aria-label="Done: {item.text}"
							bind:checked={
								() => item.done,
								(done) => {
									item.done = done;
									changed(true);
								}
							}
						/>
						<input
							id="item-{item.id}"
							data-editor-field={index === 0 ? '' : undefined}
							class={[
								'min-w-0 flex-1 bg-transparent text-[15px] outline-none',
								item.done && 'text-muted-foreground line-through'
							]}
							aria-label="Item {index + 1}"
							maxlength={MOST_ITEM}
							autocomplete="off"
							bind:value={item.text}
							oninput={() => changed()}
							onkeydown={(event) => onItemKey(event, index)}
						/>
						<button
							class="text-muted-foreground hover:text-foreground cursor-pointer rounded p-0.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
							aria-label="Remove item {index + 1}"
							onclick={() => removeItem(index)}
						>
							<X class="size-3.5" />
						</button>
					</li>
				{/each}
				<li>
					<button
						class="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2.5 py-1.5 text-sm"
						onclick={() => addItem()}
					>
						<Plus class="size-4" /> Add item
					</button>
				</li>
			</ul>
		{/if}
	</div>
</div>
