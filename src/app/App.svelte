<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import { userConfig } from '@/core/config.svelte';
	import BookmarkBoard from '@/features/bookmarks/BookmarkBoard.svelte';
	import EditableBoard from '@/features/editor/EditableBoard.svelte';
	import { editor } from '@/features/editor/editor.svelte';
	import EditBar from '@/features/editor/EditBar.svelte';
	import { getSearchEngine } from '@/features/search/engines';
	import SearchBar from '@/features/search/SearchBar.svelte';
	import { settingsPanel } from '@/features/settings/panel.svelte';
	import SettingsPanel from '@/features/settings/SettingsPanel.svelte';
	import { applyScheme, preview } from '@/features/theme/scheme.svelte';
	import { activeScheme } from '@/features/theme/schemes';
	import { theme } from '@/features/theme/theme.svelte';
	import PageMenu from './PageMenu.svelte';

	$effect(() => {
		const { colorScheme, customScheme } = userConfig.value;
		applyScheme(preview.scheme ?? activeScheme(colorScheme, customScheme));
	});
</script>

<!-- The open settings bar takes its own space, so it covers none of the page. -->
<div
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
			{#if editor.draft}
				<label
					class="bg-box shadow-box inline-flex cursor-text items-center gap-2 rounded-full px-4"
				>
					<input
						class="field-sizing-content max-w-[min(15rem,50vw)] min-w-12 bg-transparent text-center outline-none"
						aria-label="Your name"
						aria-invalid={!!editor.errors.userName}
						bind:value={editor.draft.userName}
					/>
					<Pencil class="text-muted-foreground size-5" />
				</label>
			{:else}
				<button
					class="text-base-100 bg-base-content max-w-[70%] cursor-pointer truncate rounded-full px-4 align-bottom"
					onclick={() => theme.toggle()}
					aria-label="Theme Toggle"
				>
					{userConfig.value.userName}
				</button>
			{/if}
		</h1>

		{#if editor.draft}
			<EditBar />
		{:else}
			<SearchBar engine={getSearchEngine(userConfig.value.searchEngine)} />
		{/if}

		<!-- Takes what is left of the screen; the cards scroll inside it when that is not enough. -->
		<div class="board-area flex min-h-0 flex-col">
			{#if editor.draft}
				<EditableBoard cards={editor.draft.cards} />
			{:else}
				<BookmarkBoard cards={userConfig.value.cards} />
				<PageMenu />
			{/if}
		</div>
	</main>
</div>

{#if settingsPanel.open}
	<SettingsPanel />
{/if}
