<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';

	let {
		open = $bindable(),
		title = 'Are you sure?',
		description = '',
		confirmText = 'Confirm',
		cancelText = 'Cancel',
		onConfirm = () => (open = false),
		onCancel
	}: {
		open?: boolean;
		title?: string;
		description?: string;
		confirmText?: string;
		cancelText?: string;
		onConfirm: (e: Event) => void;
		onCancel?: (e: Event) => void;
	} = $props();

	let confirmButton = $state<HTMLElement | null>(null);
</script>

<Dialog.Root {open} onOpenChange={(val) => (open = val)}>
	<Dialog.Content
		onOpenAutoFocus={(e) => {
			e.preventDefault();
			confirmButton?.focus();
		}}
		class="sm:max-w-md"
	>
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
			{#if description}
				<Dialog.Description>{description}</Dialog.Description>
			{/if}
		</Dialog.Header>

		<Dialog.Footer class="mt-4 flex justify-end gap-2">
			{#if onCancel && cancelText}
				<Button variant="ghost" onclick={onCancel}>{cancelText}</Button>
			{/if}
			<Button bind:ref={confirmButton} onclick={onConfirm}>{confirmText}</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
