<script lang="ts">
	import { Label } from '$lib/components/ui/label';
	import { Switch } from '$lib/components/ui/switch';
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import { widgetState } from '@/core/widget-state.svelte';
	import config, { type Clock } from './config';
	import Face from './Face.svelte';
	import { faces, fonts, hourFormats } from './options';
	import { MOST_ON_PAGE } from './zones';

	const store = widgetState(config);
	let error = $state('');
	// Samples show one fixed, well balanced time.
	const sample = new Date(2026, 0, 5, 10, 8, 30);

	async function save(changes: Partial<Clock>) {
		error = await store.save(changes);
	}

	const choice = 'aria-pressed:border-foreground cursor-pointer rounded-lg border p-1 text-xs';
</script>

<div class="grid gap-4">
	<h3 class="text-sm font-semibold">Style</h3>
	<div class="-mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Clock style">
		{#each faces as face (face.id)}
			<button
				type="button"
				class={[choice, 'grid gap-1']}
				aria-label={face.name}
				aria-pressed={store.value.face === face.id}
				onclick={() => save({ face: face.id })}
			>
				<span class="[container-type:size] pointer-events-none block h-14" aria-hidden="true">
					<Face clock={{ ...store.value, face: face.id, date: false }} time={sample} />
				</span>
				{face.name}
			</button>
		{/each}
	</div>

	<h3 class="text-sm font-semibold">Font</h3>
	<div class="-mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Font">
		{#each fonts as font (font.id)}
			<button
				type="button"
				class={[choice, 'grid gap-1 py-2']}
				aria-label={font.name}
				aria-pressed={store.value.font === font.id}
				onclick={() => save({ font: font.id })}
			>
				<span class="text-xl leading-none" style:font-family={font.family} aria-hidden="true">
					10:08
				</span>
				{font.name}
			</button>
		{/each}
	</div>

	<h3 class="text-sm font-semibold">Hours</h3>
	<ToggleGroup.Root
		type="single"
		variant="outline"
		bind:value={
			() => store.value.hours, (hours) => hours && save({ hours: hours as Clock['hours'] })
		}
		aria-label="Hours"
		class="-mt-2 grid w-full grid-cols-3"
	>
		{#each hourFormats as format (format.id)}
			<ToggleGroup.Item value={format.id}>{format.name}</ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>

	<h3 class="text-sm font-semibold">Clocks on the page</h3>
	<ToggleGroup.Root
		type="single"
		variant="outline"
		bind:value={() => String(store.value.shown), (shown) => shown && save({ shown: Number(shown) })}
		aria-label="Clocks on the page"
		class="-mt-2 grid w-full grid-cols-3"
	>
		{#each { length: MOST_ON_PAGE }, index (index)}
			<ToggleGroup.Item value={String(index + 1)}>{index + 1}</ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>
	<p class="text-muted-foreground -mt-2 text-xs">
		The first is your own time. The others are world clocks, which you add and order in the clock's
		applet: click the clock to open it. The page never shows more than {MOST_ON_PAGE}.
	</p>

	{#each [{ key: 'seconds', name: 'Seconds' }, { key: 'date', name: 'Date' }] as const as option (option.key)}
		<div class="flex items-center justify-between">
			<Label for="clock-{option.key}">{option.name}</Label>
			<Switch
				id="clock-{option.key}"
				class="cursor-pointer"
				bind:checked={() => store.value[option.key], (on) => save({ [option.key]: on })}
			/>
		</div>
	{/each}

	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
