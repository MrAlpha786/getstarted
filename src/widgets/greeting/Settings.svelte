<script lang="ts">
	import Trash from '@lucide/svelte/icons/trash-2';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Switch } from '$lib/components/ui/switch';
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import { widgetState } from '@/core/widget-state.svelte';
	import config, { LONGEST_MESSAGE, MOST_MESSAGES, type Greeting } from './config';

	const store = widgetState(config);
	let error = $state('');

	// Monday first, numbered as dates are.
	const week = [1, 2, 3, 4, 5, 6, 0].map((day) => {
		const date = new Date(2026, 0, 4 + day);
		return {
			value: String(day),
			short: date.toLocaleDateString(undefined, { weekday: 'narrow' }),
			name: date.toLocaleDateString(undefined, { weekday: 'long' })
		};
	});

	let text = $state('');
	let days = $state<string[]>([]);
	let from = $state('');
	let to = $state('');

	const switches = [
		{ key: 'byTime', name: 'Greet by the time of day' },
		{ key: 'byDay', name: 'Greet Fridays and weekends' }
	] as const;

	async function save(changes: Partial<Greeting>) {
		error = await store.save(changes);
		return !error;
	}

	async function add(event: SubmitEvent) {
		event.preventDefault();
		if (!text.trim()) return;
		if (!from !== !to) {
			error = 'Give both times, or neither.';
			return;
		}
		const message = {
			text: text.trim(),
			days: days.map(Number),
			...(from && { from, to })
		};
		if (await save({ messages: [...store.copy().messages, message] })) {
			text = from = to = '';
			days = [];
		}
	}

	function when(message: Greeting['messages'][number]) {
		const named = week.filter((day) => message.days.includes(Number(day.value)));
		const on = named.length ? named.map((day) => day.name.slice(0, 3)).join(', ') : 'Every day';
		return message.from && message.to ? `${on}, ${message.from} to ${message.to}` : on;
	}
</script>

<div class="grid gap-4">
	<div class="grid gap-2">
		<Label for="user-name">Your name</Label>
		<Input
			id="user-name"
			autocomplete="off"
			value={store.value.name}
			onchange={(e) => save({ name: e.currentTarget.value })}
		/>
	</div>

	{#each switches as option (option.key)}
		<div class="flex items-center justify-between gap-2">
			<Label for="greeting-{option.key}">{option.name}</Label>
			<Switch
				id="greeting-{option.key}"
				class="cursor-pointer"
				bind:checked={() => store.value[option.key], (on) => save({ [option.key]: on })}
			/>
		</div>
	{/each}

	<h3 class="text-sm font-semibold">Your messages</h3>
	{#if store.value.messages.length > 0}
		<ul class="-mt-2 divide-y rounded-xl border" aria-label="Your messages">
			{#each store.value.messages as message, index (index)}
				<li class="flex items-center gap-2 py-1 pr-1 pl-3">
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm">{message.text}</p>
						<p class="text-muted-foreground text-xs">{when(message)}</p>
					</div>
					<Button
						variant="ghost"
						size="icon"
						class="cursor-pointer"
						aria-label="Remove {message.text}"
						onclick={() => save({ messages: store.copy().messages.filter((_, i) => i !== index) })}
					>
						<Trash class="size-4" />
					</Button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if store.value.messages.length < MOST_MESSAGES}
		<form class="-mt-2 grid gap-2" onsubmit={add}>
			<Input
				aria-label="Message"
				placeholder="Time to focus, {'{name}'}"
				maxlength={LONGEST_MESSAGE}
				autocomplete="off"
				bind:value={text}
			/>
			<ToggleGroup.Root
				type="multiple"
				variant="outline"
				bind:value={days}
				aria-label="Days"
				class="grid w-full grid-cols-7"
			>
				{#each week as day (day.value)}
					<ToggleGroup.Item value={day.value} aria-label={day.name} class="min-w-0 px-0">
						{day.short}
					</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
			<div class="grid grid-cols-2 gap-2">
				<Label class="grid gap-1 text-xs">From<Input type="time" bind:value={from} /></Label>
				<Label class="grid gap-1 text-xs">To<Input type="time" bind:value={to} /></Label>
			</div>
			<Button type="submit" variant="outline" disabled={!text.trim()}>Add message</Button>
		</form>
		<p class="text-muted-foreground text-xs">
			Write {'{name}'} where your name should go. With no days or times, it always shows.
		</p>
	{/if}

	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
