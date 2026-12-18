<script lang="ts">
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { widgetState } from '@/core/widget-state.svelte';
	import config from './config';

	const store = widgetState(config);
	let error = $state('');
</script>

<div class="grid gap-2">
	<Label for="user-name">Your name</Label>
	<Input
		id="user-name"
		autocomplete="off"
		value={store.value.name}
		onchange={async (e) => (error = await store.save({ name: e.currentTarget.value }))}
	/>
	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
