<script lang="ts">
	import { widgetState } from '@/core/widget-state.svelte';
	import config from './config';
	import Face from './Face.svelte';
	import { tick } from './time';

	const store = widgetState(config);
	const clock = $derived(store.value);
	// Words and whole minutes need no tick each second.
	const everySecond = $derived(clock.seconds && clock.face !== 'words');

	let time = $state(new Date());
	$effect(() => tick(everySecond, (now) => (time = now)));
</script>

<Face {clock} {time} />
