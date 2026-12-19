<!--
	What the page shows of the notes: the latest ones, by title, with the start of their text or how
	far a checklist is. A click on one opens it in the app, and so does one anywhere else on the box.
-->
<script lang="ts">
	import Pin from '@lucide/svelte/icons/pin';
	import Plus from '@lucide/svelte/icons/plus';
	import SquarePen from '@lucide/svelte/icons/square-pen';
	import { toast } from 'svelte-sonner';
	import { messages } from '@/components/messages';
	import { widgetState } from '@/core/widget-state.svelte';
	import { openApplet, opens } from '@/features/applet/applet.svelte';
	import OpenButton from '@/features/applet/OpenButton.svelte';
	import * as actions from './actions';
	import config from './config';
	import { arranged, summary, titleOf } from './list';
	import { useNotes } from './note-list.svelte';

	let { id }: { id: string } = $props();

	const options = widgetState(config);
	const list = useNotes();
	const shown = $derived(arranged(list.notes));

	async function start() {
		try {
			const note = await actions.create('text');
			openApplet(id, note.id);
		} catch (error) {
			toast.error((error as Error).message);
		}
	}
</script>

<div class="h-full w-full px-3" {@attach messages}>
	<section
		class="productivity bg-box hover:ring-foreground/15 flex h-full cursor-pointer flex-col rounded-xl ring-1 ring-transparent transition-shadow"
		aria-label={options.value.title}
		{@attach opens(id)}
	>
		<header class="flex shrink-0 items-center justify-between gap-2 px-3.5 pt-3 pb-1.5">
			<h2 class="truncate text-sm font-semibold">{options.value.title}</h2>
			<div class="-mr-1.5 flex items-center">
				<button
					type="button"
					class="text-muted-foreground/70 hover:text-foreground focus-visible:text-foreground cursor-pointer rounded p-1 transition-colors"
					aria-label="New note"
					title="New note"
					onclick={start}
				>
					<Plus class="size-4" />
				</button>
				<OpenButton {id} label="Open {options.value.title}" />
			</div>
		</header>

		<ul class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1.5 pb-2" aria-label="Notes">
			{#each shown as note (note.id)}
				<li>
					<button
						type="button"
						class="hover:bg-muted/70 focus-visible:bg-muted/70 block w-full cursor-pointer rounded-lg px-2 py-1.5 text-left transition-colors"
						onclick={() => openApplet(id, note.id)}
					>
						<span class="flex items-center gap-1.5">
							<span class="truncate text-sm font-medium">{titleOf(note)}</span>
							{#if note.pinned}
								<Pin class="text-muted-foreground size-3 shrink-0" aria-label="Pinned" />
							{/if}
						</span>
						<span class="text-muted-foreground block truncate text-xs">{summary(note)}</span>
					</button>
				</li>
			{/each}
		</ul>

		{#if list.loaded && shown.length === 0}
			<div
				class="text-muted-foreground flex flex-1 flex-col items-center justify-center gap-2 px-4 pb-4 text-center text-xs"
			>
				<SquarePen class="size-5 opacity-60" aria-hidden="true" />
				<p>No notes yet</p>
				<button
					type="button"
					class="text-foreground hover:bg-muted cursor-pointer rounded-md px-2 py-1 font-medium"
					onclick={start}
				>
					Write one
				</button>
			</div>
		{/if}
	</section>
</div>

<style>
	/* A short box keeps its room for the notes. */
	@container (max-height: 8rem) {
		header {
			display: none;
		}
	}
</style>
