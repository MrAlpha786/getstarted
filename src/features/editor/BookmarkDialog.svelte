<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Select from '$lib/components/ui/select';
	import { parseBookmarkInput, type BookmarkInput } from './bookmark-input';

	let {
		open = $bindable(),
		isNew,
		initial,
		cardIndex,
		cardNames,
		onSubmit,
		onDelete
	}: {
		open: boolean;
		isNew: boolean;
		initial: BookmarkInput;
		cardIndex: number;
		cardNames: string[];
		onSubmit: (value: BookmarkInput, cardIndex: number) => void;
		onDelete: () => void;
	} = $props();

	let form = $state<BookmarkInput>({ label: '', url: '' });
	let card = $state('0');
	let errors = $state<Partial<BookmarkInput>>({});

	// Fill the fields each time the dialog opens.
	$effect(() => {
		if (!open) return;
		untrack(() => {
			form = { ...initial };
			card = String(cardIndex);
			errors = {};
		});
	});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const result = parseBookmarkInput(form);
		if (!result.ok) {
			errors = result.errors;
			return;
		}
		onSubmit(result.value, Number(card));
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[calc(100dvh-1rem)] overflow-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{isNew ? 'Add bookmark' : 'Edit bookmark'}</Dialog.Title>
			<Dialog.Description class="sr-only">Set the address, name and card.</Dialog.Description>
		</Dialog.Header>

		<form class="grid gap-4" onsubmit={submit} novalidate>
			<div class="grid gap-2">
				<Label for="bookmark-url">Address</Label>
				<Input
					id="bookmark-url"
					type="url"
					placeholder="example.com"
					autocomplete="off"
					bind:value={form.url}
					aria-invalid={!!errors.url}
				/>
				{#if errors.url}<p class="text-destructive text-sm">{errors.url}</p>{/if}
			</div>

			<div class="grid gap-2">
				<Label for="bookmark-label">Name</Label>
				<Input
					id="bookmark-label"
					placeholder="Taken from the address if empty"
					autocomplete="off"
					bind:value={form.label}
					aria-invalid={!!errors.label}
				/>
				{#if errors.label}<p class="text-destructive text-sm">{errors.label}</p>{/if}
			</div>

			<div class="grid gap-2">
				<Label for="bookmark-card">Card</Label>
				<Select.Root type="single" bind:value={card}>
					<Select.Trigger id="bookmark-card" class="w-full">
						{cardNames[Number(card)]}
					</Select.Trigger>
					<Select.Content>
						{#each cardNames as name, i (i)}
							<Select.Item value={String(i)} label={name}>{name}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			<Dialog.Footer>
				{#if !isNew}
					<Button
						variant="ghost"
						class="text-destructive hover:text-destructive sm:mr-auto"
						onclick={() => {
							onDelete();
							open = false;
						}}
					>
						Delete
					</Button>
				{/if}
				<Button variant="ghost" onclick={() => (open = false)}>Cancel</Button>
				<Button type="submit">{isNew ? 'Add' : 'Apply'}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
