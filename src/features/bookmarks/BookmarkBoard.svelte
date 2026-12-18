<script lang="ts">
	import type { Card } from '@/core/schema';

	let { cards }: { cards: Card[] } = $props();

	// Phones show one card at a time behind tabs; wider screens show all of them side by side.
	let activeCard = $state(0);

	// Full class names, so that Tailwind can find them.
	const accents = [
		{ title: 'sm:text-tab1', tab: 'max-sm:bg-tab1', link: 'hover:bg-tab1' },
		{ title: 'sm:text-tab2', tab: 'max-sm:bg-tab2', link: 'hover:bg-tab2' },
		{ title: 'sm:text-tab3', tab: 'max-sm:bg-tab3', link: 'hover:bg-tab3' },
		{ title: 'sm:text-tab4', tab: 'max-sm:bg-tab4', link: 'hover:bg-tab4' }
	];
	const accent = (index: number) => accents[index % accents.length]!;
</script>

<div class="w-full">
	<div class="bg-base-200 flex gap-4 overflow-hidden rounded-t-xl max-sm:p-2 sm:bg-transparent">
		{#each cards as card, i (card.id)}
			<button
				class={['tab', accent(i).title, i === activeCard && ['max-sm:text-white', accent(i).tab]]}
				onmouseenter={() => (activeCard = i)}
				onclick={() => (activeCard = i)}
			>
				{card.name}
			</button>
		{/each}
	</div>

	<div class="flex items-start gap-4 overflow-hidden rounded-b-xl">
		{#each cards as card, i (card.id)}
			<div class={['content', i === activeCard ? 'flex' : 'hidden']}>
				{#each card.bookmarks as bookmark (bookmark.id)}
					<a class={['bookmark', accent(i).link]} href={bookmark.url}>{bookmark.label}</a>
				{/each}
			</div>
		{/each}
	</div>
</div>
