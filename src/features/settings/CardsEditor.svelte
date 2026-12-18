<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Tabs from '$lib/components/ui/tabs';
	import type { Card } from '@/core/schema';
	import BookmarkList from './BookmarkList.svelte';
	import { firstInvalidCard, type FieldErrors } from './validation';

	let { cards = $bindable(), errors }: { cards: Card[]; errors: FieldErrors } = $props();

	let activeTab = $state('0');

	// Show the card that failed validation.
	$effect(() => {
		const invalid = firstInvalidCard(errors);
		if (invalid !== undefined) activeTab = String(invalid);
	});

	const addBookmark = (card: Card) => card.bookmarks.push({ id: Date.now(), label: '', url: '' });
</script>

<Tabs.Root bind:value={activeTab} class="mt-2 rounded-lg border p-2 shadow-xs">
	<Tabs.List class="w-full">
		{#each cards as card, i (card.id)}
			<Tabs.Trigger value={String(i)}>{card.name || `Card ${i + 1}`}</Tabs.Trigger>
		{/each}
	</Tabs.List>

	{#each cards as card, i (card.id)}
		<Tabs.Content value={String(i)}>
			<div class="mb-2 grid w-full gap-2">
				<Input
					name="cardname"
					aria-label="Card name"
					bind:value={card.name}
					aria-invalid={!!errors[`cards.${i}.name`]}
				/>
				{#if errors[`cards.${i}.name`]}
					<p class="text-sm text-red-500">{errors[`cards.${i}.name`]}</p>
				{/if}
			</div>

			<BookmarkList
				bind:items={card.bookmarks}
				{errors}
				errorPath={`cards.${i}.bookmarks`}
				class="bg-input/70 mt-2 space-y-1 rounded-lg p-2"
			/>

			<Button variant="secondary" onclick={() => addBookmark(card)} class="mt-2 w-full">
				<Plus class="size-4" /> Add Bookmark
			</Button>
		</Tabs.Content>
	{/each}
</Tabs.Root>
