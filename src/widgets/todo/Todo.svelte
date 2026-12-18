<script lang="ts">
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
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
	import {
		addTask,
		changeTask,
		dueText,
		LONGEST,
		reorder,
		showTasks,
		type Filter,
		type Task
	} from './list';
	import { getTasks, setTasks, watchTasks } from './store';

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
	let shown = $derived(showTasks(tasks, filter, options.value.doneLast));
	const open = $derived(tasks.filter((task) => !task.done).length);
	const finished = $derived(tasks.length - open);

	/** Shown at once, and taken back if it cannot be stored. */
	async function save(next: Task[]) {
		const before = tasks;
		tasks = next;
		try {
			await setTasks(next);
			return true;
		} catch {
			tasks = before;
			toast.error('Could not save. The list may be full: clear some finished tasks.');
			return false;
		}
	}

	async function add(event: SubmitEvent) {
		event.preventDefault();
		const text = draft;
		if (!loaded || !text.trim()) return;
		draft = '';
		if (filter === 'done') filter = 'all';
		if (!(await save(addTask(tasks, text, options.value.addAtTop)))) draft = text;
	}

	function removeWithUndo(gone: (task: Task) => boolean, message: string) {
		const before = tasks;
		void save(tasks.filter((task) => !gone(task))).then((saved) => {
			if (!saved) return;
			toast(message, { action: { label: 'Undo', onClick: () => save(before) } });
		});
	}

	function remove(task: Task) {
		editing = null;
		removeWithUndo((other) => other.id === task.id, `Deleted ${task.text}`);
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
			void save(changeTask(tasks, task.id, { text, due }));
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
		document.getElementById('task-text')?.focus();
	}

	function onDrag(event: CustomEvent<DndEvent<Task>>) {
		shown = event.detail.items;
	}

	function onDrop(event: CustomEvent<DndEvent<Task>>) {
		shown = event.detail.items;
		void save(
			reorder(
				tasks,
				shown.map((task) => task.id)
			)
		);
	}

	const small = 'text-muted-foreground hover:text-foreground cursor-pointer rounded p-0.5';
	// Shown on hover, and always where there is no hover.
	const quiet =
		'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100';
</script>

<div class="h-full w-full px-3" {@attach messages}>
	<section class="todo bg-box flex h-full flex-col rounded-xl" aria-label={options.value.title}>
		<header class="flex shrink-0 items-baseline justify-between gap-2 px-3 pt-2">
			<h2 class="truncate text-sm font-semibold">{options.value.title}</h2>
			<span class="text-muted-foreground shrink-0 text-xs">{open} left</span>
		</header>

		<form class="shrink-0 px-3 py-1" onsubmit={add}>
			<input
				class="placeholder:text-muted-foreground w-full border-b py-1 text-sm outline-none"
				aria-label="New task"
				placeholder="Add a task"
				maxlength={LONGEST}
				autocomplete="off"
				bind:value={draft}
			/>
		</form>

		<ul
			class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1"
			aria-label="Tasks"
			use:dragHandleZone={{ items: shown, type: 'tasks', flipDurationMs, dropTargetStyle: {} }}
			onconsider={onDrag}
			onfinalize={onDrop}
		>
			{#each shown as task (task.id)}
				<li
					class="group flex items-center gap-1 py-0.5"
					animate:flip={{ duration: flipDurationMs }}
				>
					<span use:dragHandle class={[small, quiet, 'cursor-grab']} aria-label="Move {task.text}">
						<GripVertical class="size-3.5" />
					</span>
					<Checkbox
						class="cursor-pointer"
						aria-label="Done: {task.text}"
						bind:checked={() => task.done, (done) => save(changeTask(tasks, task.id, { done }))}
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
								class="w-full border-b text-sm outline-none"
								aria-label="Task"
								value={task.text}
								maxlength={LONGEST}
								onkeydown={onEditKey}
							/>
							<input
								name="due"
								type="date"
								class="text-muted-foreground min-w-0 flex-1 bg-transparent text-xs"
								aria-label="Due date"
								value={task.due ?? ''}
								onkeydown={onEditKey}
							/>
							<button type="button" class={small} aria-label="Delete" onclick={() => remove(task)}>
								<Trash class="size-3.5" />
							</button>
							<button class="sr-only">Save</button>
						</form>
					{:else}
						<button
							class="min-w-0 flex-1 cursor-pointer px-1 text-left text-sm"
							onclick={() => edit(task.id)}
						>
							<span class={['block truncate', task.done && 'text-muted-foreground line-through']}>
								{task.text}
							</span>
							{#if task.due}
								{@const due = dueText(task.due)}
								<span
									class={[
										'flex items-center gap-1 text-xs',
										due.late && !task.done ? 'text-destructive' : 'text-muted-foreground'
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
							onclick={() => save(changeTask(tasks, task.id, { important: !task.important }))}
						>
							<Star class={['size-3.5', task.important && 'fill-current']} />
						</button>
					{/if}
				</li>
			{/each}
		</ul>

		{#if loaded && shown.length === 0}
			<p class="text-muted-foreground pointer-events-none -mt-1 shrink-0 pb-3 text-center text-xs">
				{filter === 'done' ? 'Nothing finished yet' : 'Nothing to do'}
			</p>
		{/if}

		<footer class="flex shrink-0 flex-wrap items-center gap-x-1 px-2 pb-2 text-xs">
			{#each filters as choice (choice.id)}
				<button
					class={[small, 'px-1.5', filter === choice.id && 'text-foreground font-semibold']}
					aria-pressed={filter === choice.id}
					onclick={() => (filter = choice.id)}
				>
					{choice.name}
				</button>
			{/each}
			{#if finished > 0}
				<button
					class={[small, 'ml-auto px-1.5']}
					onclick={() => removeWithUndo((task) => task.done, `Cleared ${finished} finished`)}
				>
					Clear finished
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
