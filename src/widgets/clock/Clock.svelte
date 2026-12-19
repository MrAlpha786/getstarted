<script lang="ts">
	import { tick } from '@/core/tick';
	import { widgetState } from '@/core/widget-state.svelte';
	import { opens } from '@/features/applet/applet.svelte';
	import OpenButton from '@/features/applet/OpenButton.svelte';
	import config from './config';
	import Face from './Face.svelte';
	import { fonts } from './options';
	import { zoneTime } from './time';
	import { cityOf } from './zones';

	let { id }: { id: string } = $props();

	const store = widgetState(config);
	const clock = $derived(store.value);
	// The page shows up to three clocks, the local one first. The rest are in the applet.
	const others = $derived(clock.zones.slice(0, clock.shown - 1));
	const font = $derived(fonts.find((f) => f.id === clock.font)!);
	// Words and whole minutes need no tick each second.
	const everySecond = $derived(clock.seconds && clock.face !== 'words');

	let time = $state(new Date());
	$effect(() => tick(everySecond, (now) => (time = now)));
</script>

<!-- A click anywhere on the clock opens the applet, which keeps the other clocks. -->
<div class="group/clock relative h-full w-full cursor-pointer" {@attach opens(id)}>
	{#if others.length > 0}
		<div class="flex h-full w-full flex-col">
			<!-- The clock sizes itself to its own box, so that it leaves room for the others. -->
			<div class="[container-type:size] min-h-0 flex-1"><Face {clock} {time} /></div>
			<ul
				class="text-muted-foreground flex shrink-0 flex-wrap justify-center gap-x-5 gap-y-0.5 pt-1 text-xs tabular-nums"
				style:font-family={font.family}
				aria-label="Other clocks"
			>
				{#each others as zone (zone)}
					<li>
						{cityOf(zone)}
						<span class="text-foreground font-semibold">{zoneTime(time, zone, clock.hours)}</span>
					</li>
				{/each}
			</ul>
		</div>
	{:else}
		<Face {clock} {time} />
	{/if}
	<!-- Faint at rest, so that it is known to open more, and clear when the pointer is near. -->
	<OpenButton
		{id}
		label="Open clocks"
		class="absolute top-0 right-0 opacity-40 group-hover/clock:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-70"
	/>
</div>
