<!--
	The notes as an app: the list on the left, with search, and the note being written on the right.
	On a narrow screen one of them at a time.
-->
<script lang="ts">
	import ListChecks from '@lucide/svelte/icons/list-checks';
	import Pin from '@lucide/svelte/icons/pin';
	import Plus from '@lucide/svelte/icons/plus';
	import Search from '@lucide/svelte/icons/search';
	import SquarePen from '@lucide/svelte/icons/square-pen';
	import { tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { messages } from '@/components/messages';
	import * as actions from './actions';
	import Editor from './Editor.svelte';
	import { findNotes, summary, titleOf, when, type Kind } from './list';
	import { useNotes } from './note-list.svelte';

	let { detail = null }: { detail?: string | null } = $props();

	const list = useNotes();
	let query = $state('');
	let search = $state<HTMLInputElement>();
	// svelte-ignore state_referenced_locally
	let selected = $state<string | null>(detail);
	// Narrow screens show the list or the note: the note when one was asked for.
	// svelte-ignore state_referenced_locally
	let reading = $state(detail !== null);

	const found = $derived(findNotes(list.notes, query));
	const active = $derived(list.notes.find((note) => note.id === selected) ?? found[0]);
	const pinned = $derived(found.filter((note) => note.pinned));
	const others = $derived(found.filter((note) => !note.pinned));

	async function create(kind: Kind) {
		try {
			const note = await actions.create(kind);
			query = '';
			selected = note.id;
			reading = true;
		} catch (error) {
			toast.error((error as Error).message);
		}
	}

	function choose(id: string) {
		selected = id;
		reading = true;
	}

	const small =
		'text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer rounded-md p-1.5 transition-colors';
</script>

{#snippet row(note: (typeof found)[number])}
	<li>
		<button
			type="button"
			class={[
				'block w-full cursor-pointer rounded-lg px-3 py-2 text-left transition-colors',
				active?.id === note.id ? 'bg-muted' : 'hover:bg-muted/60'
			]}
			aria-current={active?.id === note.id ? 'true' : undefined}
			onclick={() => choose(note.id)}
		>
			<span class="flex items-baseline justify-between gap-2">
				<span class="truncate text-sm font-medium">{titleOf(note)}</span>
				<span class="text-muted-foreground shrink-0 text-[11px]">{when(note.updated)}</span>
			</span>
			<span class="text-muted-foreground flex items-center gap-1 text-xs">
				{#if note.kind === 'list'}<ListChecks class="size-3 shrink-0" aria-hidden="true" />{/if}
				<span class="truncate">{summary(note)}</span>
			</span>
		</button>
	</li>
{/snippet}

<div class="flex h-full min-h-0" {@attach messages}>
	<aside
		class={[
			'bg-muted/30 flex w-full shrink-0 flex-col border-r md:w-72',
			reading && 'max-md:hidden'
		]}
		aria-label="All notes"
	>
		<div class="flex shrink-0 items-center gap-1 px-3 pt-3 pb-2 max-md:pr-12">
			<h2 class="flex-1 px-1 text-base font-semibold">Notes</h2>
			<button
				class={small}
				aria-label="New checklist"
				title="New checklist"
				onclick={() => create('list')}
			>
				<ListChecks class="size-4" />
			</button>
			<button class={small} aria-label="New note" title="New note" onclick={() => create('text')}>
				<SquarePen class="size-4" />
			</button>
		</div>
		<div class="shrink-0 px-3 pb-2">
			<label
				class="bg-muted/80 focus-within:bg-muted flex items-center gap-2 rounded-lg px-2.5 py-1.5"
			>
				<Search class="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
				<input
					class="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none"
					type="search"
					aria-label="Search notes"
					placeholder="Search"
					autocomplete="off"
					bind:value={query}
					bind:this={search}
				/>
			</label>
		</div>

		<div class="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
			{#if pinned.length > 0}
				<h3
					class="text-muted-foreground flex items-center gap-1 px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide uppercase"
				>
					<Pin class="size-3" aria-hidden="true" /> Pinned
				</h3>
				<ul aria-label="Pinned notes">
					{#each pinned as note (note.id)}{@render row(note)}{/each}
				</ul>
			{/if}
			{#if others.length > 0}
				{#if pinned.length > 0}
					<h3
						class="text-muted-foreground px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wide uppercase"
					>
						Notes
					</h3>
				{/if}
				<ul aria-label="Notes">
					{#each others as note (note.id)}{@render row(note)}{/each}
				</ul>
			{/if}
			{#if list.loaded && found.length === 0}
				<p class="text-muted-foreground px-3 py-8 text-center text-sm">
					{query ? 'No notes match' : 'No notes yet'}
				</p>
			{/if}
		</div>
	</aside>

	<section class={['min-w-0 flex-1', !reading && 'max-md:hidden']} aria-label="Note">
		{#if active}
			{#key active.id}
				<Editor
					note={active}
					onback={() => (reading = false)}
					ondelete={async () => {
						reading = false;
						await tick();
						// The button that was pressed is gone: focus goes to the list.
						search?.focus();
					}}
				/>
			{/key}
		{:else if list.loaded}
			<div
				class="text-muted-foreground flex h-full flex-col items-center justify-center gap-3 text-sm"
			>
				<SquarePen class="size-8 opacity-50" aria-hidden="true" />
				<p>Nothing here yet</p>
				<button
					class="bg-foreground text-background inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium"
					onclick={() => create('text')}
				>
					<Plus class="size-4" /> New note
				</button>
			</div>
		{/if}
	</section>
</div>
