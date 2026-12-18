<script lang="ts">
	import ConfirmDialog from '@/components/ConfirmDialog.svelte';
	import { Button } from '$lib/components/ui/button';
	import { editor } from './editor.svelte';

	let confirmDiscard = $state(false);

	function cancel() {
		if (editor.isDirty) confirmDiscard = true;
		else editor.cancel();
	}

	function onKeydown(event: KeyboardEvent) {
		// Dialogs and drag and drop use Escape themselves.
		const busy = event.defaultPrevented || document.querySelector('[role="dialog"], li:focus');
		if (event.key === 'Escape' && !busy) cancel();
	}

	function onBeforeUnload(event: BeforeUnloadEvent) {
		if (editor.isDirty) event.preventDefault();
	}
</script>

<svelte:window onkeydown={onKeydown} onbeforeunload={onBeforeUnload} />

<!-- Takes the search box's place and size, so that nothing else on the page moves. -->
<div
	role="toolbar"
	aria-label="Editing"
	class="bg-box shadow-box topbar flex w-full items-center gap-2 rounded-xl pr-2 pl-4"
>
	<div class="min-w-0 flex-1 truncate">
		{#if editor.isDeleting}
			<span role="status" class="text-destructive font-medium">Release to delete</span>
		{:else if editor.saveError || Object.keys(editor.errors).length > 0}
			<span role="alert" class="text-destructive">
				{editor.saveError || Object.values(editor.errors)[0]}
			</span>
		{:else}
			<span class="font-medium">Editing your page</span>
			<span class="text-muted-foreground ml-2 text-sm max-sm:hidden">
				Drag a link out to delete
			</span>
		{/if}
	</div>
	<Button variant="ghost" size="sm" onclick={cancel}>Cancel</Button>
	<Button size="sm" onclick={() => editor.done()}>Done</Button>
</div>

<ConfirmDialog
	bind:open={confirmDiscard}
	title="Discard changes?"
	description="Your edits to this page will be lost."
	confirmText="Discard"
	cancelText="Keep editing"
	onConfirm={() => {
		confirmDiscard = false;
		editor.cancel();
	}}
	onCancel={() => (confirmDiscard = false)}
/>
