<script lang="ts">
	import { Label } from '$lib/components/ui/label';
	import * as Select from '$lib/components/ui/select';
	import { getSearchEngine, searchEngines } from '@/features/search/engines';

	let { value = $bindable(), error }: { value: string; error?: string } = $props();
</script>

<div class="grid w-full gap-2">
	<Label for="search-engine">Default Search Engine</Label>
	<Select.Root name="search-engine" type="single" bind:value>
		<Select.Trigger id="search-engine" class="w-full" aria-invalid={!!error}>
			{getSearchEngine(value).name}
		</Select.Trigger>
		<Select.Content>
			{#each searchEngines as engine (engine.id)}
				<Select.Item value={engine.id} label={engine.name}>{engine.name}</Select.Item>
			{/each}
		</Select.Content>
	</Select.Root>
	{#if error}
		<p class="text-sm text-red-500">{error}</p>
	{/if}
</div>
