<script lang="ts">
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Select from '$lib/components/ui/select';
	import { Switch } from '$lib/components/ui/switch';
	import { widgetState } from '@/core/widget-state.svelte';
	import config from './config';
	import { sorts, type Sort } from './list';

	const store = widgetState(config);
	let error = $state('');

	const switches = [
		{ key: 'addAtTop', name: 'Add new tasks at the top' },
		{ key: 'doneLast', name: 'Move finished tasks down' }
	] as const;
</script>

<div class="grid gap-4">
	<div class="grid gap-2">
		<Label for="todo-title">Title</Label>
		<Input
			id="todo-title"
			autocomplete="off"
			maxlength={40}
			value={store.value.title}
			onchange={async (e) => (error = await store.save({ title: e.currentTarget.value }))}
		/>
	</div>

	<div class="grid gap-2">
		<Label for="todo-sort">Order of tasks</Label>
		<Select.Root
			name="todo-sort"
			type="single"
			bind:value={
				() => store.value.sort,
				(sort) => sort && store.save({ sort: sort as Sort }).then((message) => (error = message))
			}
		>
			<Select.Trigger id="todo-sort" class="w-full">
				{sorts.find((sort) => sort.id === store.value.sort)?.name}
			</Select.Trigger>
			<Select.Content>
				{#each sorts as sort (sort.id)}
					<Select.Item value={sort.id} label={sort.name}>{sort.name}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
		{#if store.value.sort === 'due'}
			<p class="text-muted-foreground text-xs">
				The soonest first, and tasks with no date last. Dragging is off.
			</p>
		{/if}
	</div>

	{#each switches as option (option.key)}
		<div class="flex items-center justify-between gap-2">
			<Label for="todo-{option.key}">{option.name}</Label>
			<Switch
				id="todo-{option.key}"
				class="cursor-pointer"
				bind:checked={
					() => store.value[option.key],
					(on) => store.save({ [option.key]: on }).then((message) => (error = message))
				}
			/>
		</div>
	{/each}

	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
