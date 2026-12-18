<script lang="ts">
	import { userConfig } from '@/core/config.svelte';
	import BookmarkBoard from '@/features/bookmarks/BookmarkBoard.svelte';
	import { getSearchEngine } from '@/features/search/engines';
	import SearchBar from '@/features/search/SearchBar.svelte';
	import SettingsSheet from '@/features/settings/SettingsSheet.svelte';
	import { theme } from '@/features/theme/theme.svelte';
</script>

<main id="container" class="mx-auto flex h-full w-[90%] max-w-[50rem] flex-col pt-[20vh]">
	<h1 class="mb-4 text-center text-4xl font-bold">
		Hi,
		<button
			class="text-base-100 bg-base-content cursor-pointer rounded-full px-4"
			onclick={() => theme.toggle()}
			aria-label="Theme Toggle"
		>
			{userConfig.value.userName}
		</button>
	</h1>

	<SearchBar engine={getSearchEngine(userConfig.value.searchEngine)} />
	<BookmarkBoard cards={userConfig.value.cards} />
	<SettingsSheet />
</main>
