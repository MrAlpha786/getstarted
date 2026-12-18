<script lang="ts">
	import { Label } from '$lib/components/ui/label';
	import * as Select from '$lib/components/ui/select';
	import { widgetState } from '@/core/widget-state.svelte';
	import { hasBrowserSearch } from '@/platform/search';
	import config from './config';
	import { getSearchEngine, searchEngines } from './engines';

	const store = widgetState(config);
	let error = $state('');

	async function setEngine(engine: string) {
		error = await store.save({ engine });
	}
</script>

{#if hasBrowserSearch()}
	<p class="text-sm">Search uses your browser's default search engine.</p>
{:else}
	<div class="grid w-full gap-2">
		<Label for="search-engine">Default Search Engine</Label>
		<Select.Root
			name="search-engine"
			type="single"
			bind:value={() => store.value.engine, setEngine}
		>
			<Select.Trigger id="search-engine" class="w-full" aria-invalid={!!error}>
				{getSearchEngine(store.value.engine).name}
			</Select.Trigger>
			<Select.Content>
				{#each searchEngines as engine (engine.id)}
					<Select.Item value={engine.id} label={engine.name}>{engine.name}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
		{#if error}
			<p role="alert" class="text-destructive text-sm">{error}</p>
		{/if}
	</div>
{/if}
