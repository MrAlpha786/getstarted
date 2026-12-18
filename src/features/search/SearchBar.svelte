<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { hasBrowserSearch, runSearch } from '@/platform/search';
	import type { SearchEngine } from './engines';

	let { engine }: { engine: SearchEngine } = $props();

	let query = $state('');
	const isEmpty = $derived(query.trim() === '');
	const placeholder = $derived(`Search ${hasBrowserSearch() ? '' : engine.name}...`);

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!isEmpty) runSearch(query, engine);
	}
</script>

<form
	role="search"
	class="bg-base-200 focus-within:border-ring my-8 flex w-full flex-row items-center justify-between gap-4 rounded-xl border border-transparent p-3"
	onsubmit={submit}
>
	<!-- svelte-ignore a11y_autofocus -->
	<input
		autofocus
		id="search-bar-input"
		name="searchbar"
		type="text"
		{placeholder}
		class="text-base-content w-full focus:outline-0"
		bind:value={query}
		autocomplete="off"
		autocorrect="off"
		autocapitalize="off"
		spellcheck="false"
	/>

	{#if !isEmpty}
		<button type="button" onclick={() => (query = '')} aria-label="Clear Input">
			<X class="h-4 w-4 text-gray-400 hover:text-current" />
		</button>
	{/if}

	<button
		type="submit"
		class="text-gray-400 hover:text-current disabled:hover:text-gray-400"
		disabled={isEmpty}
		aria-label="Search"
	>
		<SearchIcon class="h-4 w-4" />
	</button>
</form>
