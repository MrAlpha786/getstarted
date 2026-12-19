<!-- The clocks in full: the local one and every world clock kept, and a way to add more. -->
<script lang="ts">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import Plus from '@lucide/svelte/icons/plus';
	import X from '@lucide/svelte/icons/x';
	import { Input } from '$lib/components/ui/input';
	import { tick } from '@/core/tick';
	import { widgetState } from '@/core/widget-state.svelte';
	import config from './config';
	import { daysAhead, dayWord, zoneTime } from './time';
	import { cityOf, findZones, localZone, MOST_ON_PAGE, MOST_ZONES, regionOf } from './zones';

	const store = widgetState(config);
	const clock = $derived(store.value);
	const zones = $derived(clock.zones);

	let time = $state(new Date());
	$effect(() => tick(false, (now) => (time = now)));

	let query = $state('');
	let error = $state('');
	const found = $derived(findZones(query).filter((zone) => !zones.includes(zone)));

	async function save(next: string[]) {
		error = await store.save({ zones: next });
		return !error;
	}

	async function add(zone: string) {
		if (await save([...zones, zone])) query = '';
	}

	const remove = (zone: string) => save(zones.filter((other) => other !== zone));

	function move(index: number, step: number) {
		const next = [...zones];
		[next[index], next[index + step]] = [next[index + step]!, next[index]!];
		return save(next);
	}

	/** Whether the page shows the clock, which it does for the local one and the first few. */
	const onPage = (index: number) => index < clock.shown - 1;
	const button =
		'text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer rounded p-1 disabled:cursor-default disabled:hover:text-muted-foreground';
</script>

{#snippet when(zone: string)}
	{@const word = dayWord(daysAhead(time, zone))}
	{#if word}<span class="text-muted-foreground ml-1 text-xs font-normal">{word}</span>{/if}
{/snippet}

<div class="grid gap-5">
	<ul class="divide-y rounded-xl border" aria-label="Clocks">
		<li class="flex items-center gap-3 px-3 py-2.5">
			<div class="min-w-0 flex-1">
				<div class="truncate text-sm font-medium">{cityOf(localZone())}</div>
				<div class="text-muted-foreground text-xs">Your time</div>
			</div>
			<span class="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-[11px]">
				On the page
			</span>
			<span class="w-20 text-right text-lg font-semibold tabular-nums">
				{zoneTime(time, localZone(), clock.hours)}
			</span>
		</li>
		{#each zones as zone, index (zone)}
			<li class="flex items-center gap-3 py-2.5 pr-2 pl-3">
				<div class="min-w-0 flex-1">
					<div class="truncate text-sm font-medium">{cityOf(zone)}</div>
					<div class="text-muted-foreground truncate text-xs">{regionOf(zone)}</div>
				</div>
				{#if onPage(index)}
					<span class="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-[11px]">
						On the page
					</span>
				{/if}
				<span class="w-20 text-right text-lg font-semibold tabular-nums">
					{zoneTime(time, zone, clock.hours)}
					<span class="block text-xs font-normal">{@render when(zone)}</span>
				</span>
				<div class="flex">
					<button
						class={button}
						aria-label="Move {cityOf(zone)} up"
						disabled={index === 0}
						onclick={() => move(index, -1)}
					>
						<ArrowUp class="size-3.5" />
					</button>
					<button
						class={button}
						aria-label="Move {cityOf(zone)} down"
						disabled={index === zones.length - 1}
						onclick={() => move(index, 1)}
					>
						<ArrowDown class="size-3.5" />
					</button>
					<button class={button} aria-label="Remove {cityOf(zone)}" onclick={() => remove(zone)}>
						<X class="size-3.5" />
					</button>
				</div>
			</li>
		{/each}
	</ul>

	<p class="text-muted-foreground -mt-3 text-xs">
		The page shows {clock.shown}
		{clock.shown === 1 ? 'clock' : 'clocks'} of at most {MOST_ON_PAGE} (the clock's settings). Move a
		clock up to show it there.
	</p>

	<div class="grid gap-2">
		<h3 class="text-sm font-semibold">Add a clock</h3>
		{#if zones.length >= MOST_ZONES}
			<p class="text-muted-foreground text-sm">That is as many as can be kept ({MOST_ZONES}).</p>
		{:else}
			<Input
				placeholder="A city or time zone, such as Tokyo"
				aria-label="Find a time zone"
				autocomplete="off"
				bind:value={query}
			/>
			{#if found.length > 0}
				<ul class="divide-y rounded-xl border" aria-label="Time zones">
					{#each found as zone (zone)}
						<li>
							<button
								class="hover:bg-muted flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm first:rounded-t-xl last:rounded-b-xl"
								onclick={() => add(zone)}
							>
								<Plus class="text-muted-foreground size-3.5 shrink-0" />
								<span class="min-w-0 flex-1 truncate">
									{cityOf(zone)}
									<span class="text-muted-foreground text-xs">{regionOf(zone)}</span>
								</span>
								<span class="text-muted-foreground text-xs tabular-nums">
									{zoneTime(time, zone, clock.hours)}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			{:else if query.trim()}
				<p class="text-muted-foreground text-sm">No time zone fits that.</p>
			{/if}
		{/if}
		{#if error}
			<p role="alert" class="text-destructive text-sm">{error}</p>
		{/if}
	</div>
</div>
