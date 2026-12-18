<script lang="ts">
	import { userConfig } from '@/core/config.svelte';
	import { hasBrowserSearch } from '@/platform/search';
	import IconSettings from './IconSettings.svelte';
	import PageSettings from './PageSettings.svelte';
	import { saveSettings } from './save.svelte';
	import SearchEngineField from './SearchEngineField.svelte';

	let saveError = $state('');

	async function setSearchEngine(searchEngine: string) {
		saveError = await saveSettings({ searchEngine });
	}
</script>

<div class="grid gap-6">
	<PageSettings />
	<IconSettings />

	{#if hasBrowserSearch()}
		<p class="text-sm">Search uses your browser's default search engine.</p>
	{:else}
		<SearchEngineField
			bind:value={() => userConfig.value.searchEngine, setSearchEngine}
			error={saveError}
		/>
	{/if}

	<p class="text-muted-foreground text-sm">
		Hold an icon to drag it: to a new place, or to the bottom of the screen to delete it.
	</p>
</div>
