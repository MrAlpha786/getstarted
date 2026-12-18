<script lang="ts">
	import type { Card } from '@/core/schema';
	import { accent } from './accents';

	let { cards }: { cards: Card[] } = $props();

	// Phones show one card at a time behind tabs; wider screens show all of them side by side.
	let activeCard = $state(0);
	const rows = $derived(Math.max(1, ...cards.map((card) => card.bookmarks.length)));
</script>

<!-- One box with tabs on phones, one box per card on wider screens. -->
<div
	class="max-sm:bg-box max-sm:shadow-box flex min-h-0 w-full flex-col max-sm:gap-2 max-sm:rounded-xl max-sm:p-2"
>
	<div class="flex shrink-0 gap-2 sm:hidden">
		{#each cards as card, i (card.id)}
			<button
				class={['tab', i === activeCard && accent(i).tab]}
				onmouseenter={() => (activeCard = i)}
				onclick={() => (activeCard = i)}
			>
				{card.name}
			</button>
		{/each}
	</div>

	<div class="short:text-sm flex min-h-0 gap-(--edge)" style:--rows={rows}>
		{#each cards as card, i (card.id)}
			<section
				aria-label={card.name}
				class={[
					'sm:bg-box sm:shadow-box flex min-h-0 w-full min-w-0 flex-col rounded-xl sm:p-2',
					i !== activeCard && 'max-sm:hidden'
				]}
			>
				<h2 class={['card-title max-sm:hidden', accent(i).title]}>{card.name}</h2>
				<div class="content">
					<div class="links">
						{#each card.bookmarks as bookmark (bookmark.id)}
							<a class={['bookmark', accent(i).link]} href={bookmark.url}>{bookmark.label}</a>
						{/each}
					</div>
				</div>
			</section>
		{/each}
	</div>
</div>
