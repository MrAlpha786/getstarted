<script lang="ts">
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { widgetState } from '@/core/widget-state.svelte';
	import config from './config';

	const store = widgetState(config);
	let error = $state('');
</script>

<div class="grid gap-4">
	<div class="grid gap-2">
		<Label for="productivity-title">Title</Label>
		<Input
			id="productivity-title"
			autocomplete="off"
			maxlength={40}
			value={store.value.title}
			onchange={async (e) => (error = await store.save({ title: e.currentTarget.value }))}
		/>
	</div>
	<p class="text-muted-foreground text-xs">
		Notes are kept on this device and are part of the backup. The commands work on a checklist
		called To-do.
	</p>

	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
