<script lang="ts">
	import { tick } from '@/core/tick';
	import { widgetState } from '@/core/widget-state.svelte';
	import { theme } from '@/features/theme/theme.svelte';
	import config from './config';
	import { greeting } from './greet';

	const store = widgetState(config);

	let now = $state(new Date());
	$effect(() => tick(false, (time) => (now = time)));

	const message = $derived(greeting(store.value, now));
	const parts = $derived(message.split('{name}'));
	// Smaller for longer ones, so that they stay on the line.
	const length = $derived(message.replace('{name}', store.value.name).length);
</script>

<h1 class="w-full shrink-0 truncate text-center font-bold" style:--length={Math.max(length, 10)}>
	{#each parts as part, i (i)}
		{#if i > 0}
			<button
				class="text-base-100 bg-base-content max-w-[70%] cursor-pointer truncate rounded-full px-[0.45em] align-bottom"
				onclick={() => theme.toggle()}
				aria-label="{store.value.name}. Theme Toggle"
			>
				{store.value.name}
			</button>
		{/if}
		{part}
	{/each}
</h1>

<style>
	/* Sized by the widget's box, so it grows as the widget does. */
	h1 {
		font-size: clamp(1rem, min(52cqh, 170cqw / var(--length)), 4.5rem);
		line-height: 1.2;
	}
</style>
