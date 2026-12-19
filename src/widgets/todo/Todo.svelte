<script lang="ts">
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import CornerDownLeft from '@lucide/svelte/icons/corner-down-left';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import ListChecks from '@lucide/svelte/icons/list-checks';
	import Plus from '@lucide/svelte/icons/plus';
	import Star from '@lucide/svelte/icons/star';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { onDestroy, tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { dragHandle, dragHandleZone, type DndEvent } from 'svelte-dnd-action';
	import { toast } from 'svelte-sonner';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import { messages } from '@/components/messages';
	import { widgetState } from '@/core/widget-state.svelte';
	import config from './config';
	import * as actions from './actions';
	import { dueText, LONGEST, numbered, showTasks, type Filter, type Task } from './list';
	import { getTasks, watchTasks } from './store';

	const flipDurationMs = 150;
	const filters: { id: Filter; name: string }[] = [
		{ id: 'all', name: 'All' },
		{ id: 'open', name: 'Open' },
		{ id: 'done', name: 'Finished' }
	];

	const options = widgetState(config);

	let tasks = $state.raw<Task[]>([]);
	let loaded = $state(false);
	let draft = $state('');
	let filter = $state<Filter>('all');
	let editing = $state<string | null>(null);

	onDestroy(watchTasks((next) => (tasks = next)));
	void getTasks().then((stored) => {
		tasks = stored;
		loaded = true;
	});

	// What is on screen. A drag changes it before anything is saved.
	const manual = $derived(options.value.sort === 'manual');
	let shown = $derived(showTasks(tasks, filter, options.value.doneLast, options.value.sort));
	// What the commands call each task, shown beside it.
	const numbers = $derived(
		new Map(
			numbered(tasks, options.value.doneLast, options.value.sort).map((task, index) => [
				task.id,
				index + 1
			])
		)
	);
	const open = $derived(tasks.filter((task) => !task.done).length);
	const finished = $derived(tasks.length - open);

	/**
	 * What the buttons do is in actions.ts, as it is for the commands. A change shows at once and is
	 * taken back, with a message, if it cannot be stored.
	 */
	async function attempt(run: () => Promise<unknown>) {
		try {
			await run();
			return true;
		} catch (error) {
			toast.error((error as Error).message);
			return false;
		}
	}

	async function add(event: SubmitEvent) {
		event.preventDefault();
		const text = draft;
		if (!loaded || !text.trim()) return;
		draft = '';
		if (filter === 'done') filter = 'all';
		if (!(await attempt(() => actions.add(text)))) draft = text;
	}

	function remove(task: Task) {
		editing = null;
		void attempt(() => actions.remove(task.id));
	}

	function finishEdit(event: SubmitEvent | FocusEvent, task: Task) {
		event.preventDefault();
		if (editing !== task.id) return;
		const form = event.currentTarget as HTMLFormElement;
		// Moving between the fields of the same task is not leaving it.
		if ('relatedTarget' in event && form.contains(event.relatedTarget as Node | null)) return;
		editing = null;
		const data = new FormData(form);
		const text = String(data.get('text')).trim().slice(0, LONGEST);
		if (!text) return remove(task);
		const due = String(data.get('due')) || undefined;
		if (text !== task.text || due !== task.due) {
			void attempt(() => actions.update(task.id, { text, due }));
		}
	}

	function onEditKey(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		// Not also for the settings bar.
		event.preventDefault();
		editing = null;
	}

	async function edit(id: string) {
		editing = id;
		await tick();
		const field = document.getElementById('task-text');
		field?.focus();
		// The whole row, with its date and Delete, must be in view, not only the text.
		field?.closest('li')?.scrollIntoView({ block: 'nearest' });
	}

	function onDrag(event: CustomEvent<DndEvent<Task>>) {
		shown = event.detail.items;
	}

	function onDrop(event: CustomEvent<DndEvent<Task>>) {
		shown = event.detail.items;
		const ids = shown.map((task) => task.id);
		void attempt(() => actions.move(ids));
	}

	const small = 'text-muted-foreground hover:text-foreground cursor-pointer rounded p-0.5';
	// Shown on hover, and always where there is no hover.
	const quiet =
		'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100';
</script>

<div class="h-full w-full px-3" {@attach messages}>
	<section class="todo bg-box flex h-full flex-col rounded-xl" aria-label={options.value.title}>
		<header class="shrink-0 px-3.5 pt-3">
			<div class="flex items-center justify-between gap-2">
				<h2 class="truncate text-sm font-semibold">{options.value.title}</h2>
				<span
					class="bg-muted text-muted-foreground shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
				>
					{open} left
				</span>
			</div>
			{#if tasks.length > 0}
				<div
					class="bg-muted mt-2 h-1 overflow-hidden rounded-full"
					role="progressbar"
					aria-label="Tasks finished"
					aria-valuemin={0}
					aria-valuemax={tasks.length}
					aria-valuenow={finished}
				>
					<div
						class="bg-foreground/70 h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
						style:width="{(finished / tasks.length) * 100}%"
					></div>
				</div>
			{/if}
		</header>

		<!-- A field, not a heading: it has a box, an icon and a button, so it asks to be typed in. -->
		<form class="shrink-0 px-3 pt-2.5 pb-1.5" onsubmit={add}>
			<div
				class="bg-muted/70 focus-within:border-foreground/30 focus-within:bg-muted flex items-center gap-2 rounded-lg border border-transparent px-2.5 py-1.5 transition-colors"
			>
				<Plus class="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
				<input
					class="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none"
					aria-label="New task"
					placeholder="Add a task"
					maxlength={LONGEST}
					autocomplete="off"
					bind:value={draft}
				/>
				{#if draft.trim()}
					<button
						class="text-muted-foreground hover:text-foreground cursor-pointer rounded p-0.5"
						aria-label="Add task"
					>
						<CornerDownLeft class="size-3.5" />
					</button>
				{/if}
			</div>
		</form>

		<div class="relative min-h-0 flex-1">
			<ul
				class="h-full overflow-x-hidden overflow-y-auto px-2 py-0.5"
				aria-label="Tasks"
				use:dragHandleZone={{
					items: shown,
					type: 'tasks',
					flipDurationMs,
					dropTargetStyle: {},
					// Sorted by due date, the order is not the user's to rearrange.
					dragDisabled: !manual
				}}
				onconsider={onDrag}
				onfinalize={onDrop}
			>
				{#each shown as task (task.id)}
					<li
						class="group before:text-muted-foreground/70 hover:bg-muted/60 focus-within:bg-muted/60 flex items-center gap-1.5 rounded-lg px-1 py-1.5 transition-colors before:order-0 before:min-w-[1.5ch] before:text-right before:text-[10px] before:tabular-nums before:content-[attr(data-number)]"
						data-number={numbers.get(task.id)}
						animate:flip={{ duration: flipDurationMs }}
					>
						{#if manual}
							<span
								use:dragHandle
								class={[small, quiet, '-order-2 cursor-grab']}
								aria-label="Move {task.text}"
							>
								<GripVertical class="size-3.5" />
							</span>
						{/if}
						<Checkbox
							class="-order-1 cursor-pointer"
							aria-label="Done: {task.text}"
							bind:checked={
								() => task.done, (done) => attempt(() => actions.update(task.id, { done }))
							}
						/>

						{#if editing === task.id}
							<form
								class="flex min-w-0 flex-1 flex-wrap items-center gap-1"
								onsubmit={(event) => finishEdit(event, task)}
								onfocusout={(event) => finishEdit(event, task)}
							>
								<input
									id="task-text"
									name="text"
									class="bg-background focus:ring-foreground/30 w-full rounded-md px-2 py-1 text-sm ring-1 ring-transparent outline-none"
									aria-label="Task"
									value={task.text}
									maxlength={LONGEST}
									onkeydown={onEditKey}
								/>
								<input
									name="due"
									type="date"
									class="bg-background text-muted-foreground min-w-0 flex-1 basis-24 rounded-md px-2 py-0.5 text-xs"
									aria-label="Due date"
									value={task.due ?? ''}
									onkeydown={onEditKey}
								/>
								<button
									type="button"
									class={small}
									aria-label="Delete"
									onclick={() => remove(task)}
								>
									<Trash class="size-3.5" />
								</button>
								<button class="sr-only">Save</button>
							</form>
						{:else}
							<button
								class="min-w-0 flex-1 cursor-pointer px-1 text-left text-sm"
								onclick={() => edit(task.id)}
							>
								<!-- Long tasks wrap to two lines, rather than hiding what they say. -->
								<span
									class={[
										'line-clamp-2 break-words',
										task.done && 'text-muted-foreground line-through'
									]}
								>
									{task.text}
								</span>
								{#if task.due}
									{@const due = dueText(task.due)}
									<span
										class={[
											'mt-0.5 inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[11px]',
											due.late && !task.done
												? 'bg-destructive/10 text-destructive'
												: 'bg-muted text-muted-foreground'
										]}
									>
										<CalendarDays class="size-3" />
										{due.text}
									</span>
								{/if}
							</button>
							<button
								class={[small, !task.important && quiet, task.important && 'text-foreground']}
								aria-label="Important: {task.text}"
								aria-pressed={task.important}
								onclick={() =>
									attempt(() => actions.update(task.id, { important: !task.important }))}
							>
								<Star class={['size-3.5', task.important && 'fill-current']} />
							</button>
						{/if}
					</li>
				{/each}
			</ul>

			{#if loaded && shown.length === 0}
				<div
					class="text-muted-foreground pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4 text-center text-xs"
				>
					<ListChecks class="size-5 opacity-60" aria-hidden="true" />
					<p>{filter === 'done' ? 'Nothing finished yet' : 'Nothing to do'}</p>
				</div>
			{/if}
		</div>

		<footer
			class="flex shrink-0 flex-wrap items-center justify-between gap-x-1 gap-y-1 px-3 pt-1.5 pb-3 text-xs"
		>
			<div class="bg-muted flex rounded-lg p-0.5" role="group" aria-label="Show">
				{#each filters as choice (choice.id)}
					<button
						class={[
							'cursor-pointer rounded-md px-1.5 py-0.5 font-medium transition-colors',
							filter === choice.id
								? 'bg-box text-foreground shadow-sm'
								: 'text-muted-foreground hover:text-foreground'
						]}
						aria-pressed={filter === choice.id}
						onclick={() => (filter = choice.id)}
					>
						{choice.name}
					</button>
				{/each}
			</div>
			{#if finished > 0}
				<button
					class="text-muted-foreground hover:text-foreground cursor-pointer rounded-md px-1.5 py-1"
					aria-label="Clear finished"
					title="Clear finished"
					onclick={() => attempt(actions.clearFinished)}
				>
					<!-- Short, so that it fits beside the filters in a narrow box. -->
					<span aria-hidden="true">Clear</span>
				</button>
			{/if}
		</footer>
	</section>
</div>

<style>
	/* A short box keeps its room for the tasks. */
	@container (max-height: 8rem) {
		header,
		footer {
			display: none;
		}
	}
</style>
