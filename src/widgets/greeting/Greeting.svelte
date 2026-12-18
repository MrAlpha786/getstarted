<script lang="ts">
	import { widgetState } from '@/core/widget-state.svelte';
	import { theme } from '@/features/theme/theme.svelte';
	import config from './config';

	const store = widgetState(config);
</script>

<h1 class="w-full shrink-0 truncate text-center font-bold">
	Hi,
	<button
		class="text-base-100 bg-base-content max-w-[70%] cursor-pointer truncate rounded-full px-[0.45em] align-bottom"
		onclick={() => theme.toggle()}
		aria-label="Theme Toggle"
	>
		{store.value.name}
	</button>
</h1>

<style>
	/* Sized by the widget's box, so it grows as the widget does. */
	h1 {
		font-size: clamp(1.25rem, min(52cqh, 10cqw), 4.5rem);
		line-height: 1.2;
	}
</style>
