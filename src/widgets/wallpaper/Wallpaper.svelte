<script lang="ts">
	import { onDestroy } from 'svelte';
	import { widgetState } from '@/core/widget-state.svelte';
	import config from './config';
	import Layer from './Layer.svelte';
	import { getPicture, watchPicture } from './picture';
	import { preview } from './preview.svelte';

	const store = widgetState(config);
	const wallpaper = $derived({ ...store.value, ...preview.values });
	const usesPicture = $derived(wallpaper.kind === 'image');

	let picture = $state<string | null>(null);
	onDestroy(watchPicture((next) => (picture = next)));

	// Held in memory only while it is showing.
	$effect(() => {
		if (usesPicture) void getPicture().then((stored) => (picture = stored));
		else picture = null;
	});
</script>

<Layer {wallpaper} {picture} />
