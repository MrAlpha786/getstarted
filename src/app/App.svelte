<script lang="ts">
	import { Toaster } from '$lib/components/ui/sonner';
	import { userConfig } from '@/core/config.svelte';
	import BookmarkBoard from '@/features/bookmarks/BookmarkBoard.svelte';
	import { getSearchEngine } from '@/features/search/engines';
	import SearchBar from '@/features/search/SearchBar.svelte';
	import { settingsPanel } from '@/features/settings/panel.svelte';
	import SettingsPanel from '@/features/settings/SettingsPanel.svelte';
	import { applyScheme, preview } from '@/features/theme/scheme.svelte';
	import { activeScheme } from '@/features/theme/schemes';
	import { theme } from '@/features/theme/theme.svelte';
	import SettingsButton from './SettingsButton.svelte';

	$effect(() => {
		const { colorScheme, customScheme } = userConfig.value;
		applyScheme(preview.scheme ?? activeScheme(colorScheme, customScheme));
	});
</script>

<!-- The open settings bar takes its own space, so it covers none of the page. -->
<div
	data-icon-shape={userConfig.value.iconShape}
	data-icon-size={userConfig.value.iconSize}
	class={[
		'page',
		settingsPanel.open &&
			'with-settings side:pr-[calc(16rem+var(--edge))] lg:pr-[calc(20rem+var(--edge))]!'
	]}
>
	<main id="container" class="mx-auto flex h-full w-[90%] max-w-[50rem] flex-col">
		<div class="h-[calc(var(--page-h)*0.2)] shrink-0"></div>
		<h1 class="greeting shrink-0 truncate text-center font-bold">
			Hi,
			<button
				class="text-base-100 bg-base-content max-w-[70%] cursor-pointer truncate rounded-full px-4 align-bottom"
				onclick={() => theme.toggle()}
				aria-label="Theme Toggle"
			>
				{userConfig.value.userName}
			</button>
		</h1>

		<SearchBar engine={getSearchEngine(userConfig.value.searchEngine)} />

		<!-- Takes what is left of the screen; the icons scroll inside it when that is not enough. -->
		<div class="board-area flex min-h-0 flex-1 flex-col">
			<BookmarkBoard cards={userConfig.value.cards} />
			<SettingsButton />
		</div>
	</main>
</div>

{#if settingsPanel.open}
	<SettingsPanel />
{/if}

<!-- Raised, so that it does not cover the settings button. -->
<Toaster position="bottom-center" offset={{ bottom: 72 }} mobileOffset={{ bottom: 72 }} />
