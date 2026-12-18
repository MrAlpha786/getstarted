<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { parseBookmarkInput, type BookmarkInput } from './bookmark-input';

	let {
		open = $bindable(),
		isNew,
		initial,
		onSubmit,
		onDelete
	}: {
		open: boolean;
		isNew: boolean;
		initial: BookmarkInput;
		onSubmit: (value: BookmarkInput) => void;
		onDelete: () => void;
	} = $props();

	let form = $state<BookmarkInput>({ label: '', url: '' });
	let errors = $state<Partial<BookmarkInput>>({});

	// Fill the fields each time the dialog opens.
	$effect(() => {
		if (!open) return;
		untrack(() => {
			form = { ...initial };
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
		onSubmit(result.value);
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[calc(100dvh-1rem)] overflow-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{isNew ? 'Add bookmark' : 'Edit bookmark'}</Dialog.Title>
			<Dialog.Description class="sr-only">Set the address and name.</Dialog.Description>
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
