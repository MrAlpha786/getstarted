<script lang="ts">
	import Upload from '@lucide/svelte/icons/upload';
	import { onDestroy } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { widgetState } from '@/core/widget-state.svelte';
	import config, { type Wallpaper } from './config';
	import { artworks, patterns } from './drawings';
	import Layer from './Layer.svelte';
	import { kinds, scales, swatches } from './options';
	import { getPicture, setPicture, shrink, watchPicture } from './picture';
	import { preview } from './preview.svelte';
	import Range from './Range.svelte';

	const store = widgetState(config);
	const wallpaper = $derived({ ...store.value, ...preview.values });

	let error = $state('');
	let picture = $state<string | null>(null);
	let fileInput = $state<HTMLInputElement>();

	void getPicture().then((stored) => (picture = stored));
	onDestroy(watchPicture((next) => (picture = next)));
	onDestroy(() => (preview.values = {}));

	async function save(changes: Partial<Wallpaper>) {
		error = await store.save(changes);
		preview.values = {};
	}

	const move = (changes: Partial<Wallpaper>) =>
		(preview.values = { ...preview.values, ...changes });

	async function pick() {
		const file = fileInput?.files?.[0];
		if (!file) return;
		fileInput!.value = '';
		try {
			await setPicture(await shrink(file));
			await save({ kind: 'image' });
		} catch {
			error = 'That picture could not be used. Try a smaller JPEG or PNG.';
		}
	}

	async function removePicture() {
		await setPicture(null);
		await save({ kind: 'none' });
	}

	const choice = 'cursor-pointer rounded-lg border p-1 text-xs aria-pressed:border-foreground';
</script>

{#snippet sample(changes: Partial<Wallpaper>, name: string, chosen: boolean)}
	<button
		type="button"
		class={[choice, 'grid gap-1']}
		aria-pressed={chosen}
		onclick={() => save(changes)}
	>
		<span class="bg-base-100 block h-10 overflow-hidden rounded-md">
			<Layer wallpaper={{ ...wallpaper, strength: 100, scale: 'small', ...changes }} />
		</span>
		{name}
	</button>
{/snippet}

<div class="grid gap-4">
	<div class="grid grid-cols-3 gap-2" role="group" aria-label="Kind of wallpaper">
		{#each kinds as kind (kind.id)}
			<button
				type="button"
				class={[choice, 'py-2']}
				aria-pressed={wallpaper.kind === kind.id}
				onclick={() => save({ kind: kind.id })}
			>
				{kind.name}
			</button>
		{/each}
	</div>

	{#if wallpaper.kind === 'color'}
		<div class="grid grid-cols-3 gap-2" role="group" aria-label="Colors">
			{#each swatches as swatch (swatch.id)}
				{@render sample({ color: swatch.id }, swatch.name, wallpaper.color === swatch.id)}
			{/each}
		</div>
		<label class="flex items-center justify-between text-sm">
			Your own color
			<input
				type="color"
				class="h-8 w-12 cursor-pointer"
				value={wallpaper.color.startsWith('#') ? wallpaper.color : '#808080'}
				onchange={(e) => save({ color: e.currentTarget.value })}
			/>
		</label>
	{:else if wallpaper.kind === 'pattern'}
		<div class="grid grid-cols-3 gap-2" role="group" aria-label="Patterns">
			{#each patterns as pattern (pattern.id)}
				{@render sample({ pattern: pattern.id }, pattern.name, wallpaper.pattern === pattern.id)}
			{/each}
		</div>
		<div class="grid grid-cols-3 gap-2" role="group" aria-label="Pattern size">
			{#each scales as scale (scale.id)}
				<button
					type="button"
					class={[choice, 'py-2']}
					aria-pressed={wallpaper.scale === scale.id}
					onclick={() => save({ scale: scale.id })}
				>
					{scale.name}
				</button>
			{/each}
		</div>
	{:else if wallpaper.kind === 'art'}
		<div class="grid grid-cols-2 gap-2" role="group" aria-label="Artwork">
			{#each artworks as art (art.id)}
				{@render sample({ art: art.id }, art.name, wallpaper.art === art.id)}
			{/each}
		</div>
	{:else if wallpaper.kind === 'image'}
		{#if picture}
			<img class="h-24 w-full rounded-lg border object-cover" src={picture} alt="Your wallpaper" />
		{/if}
		<div class="flex gap-2">
			<Button variant="outline" class="flex-1" onclick={() => fileInput?.click()}>
				<Upload class="size-4" />
				{picture ? 'Change picture' : 'Choose a picture'}
			</Button>
			{#if picture}
				<Button variant="ghost" onclick={removePicture}>Remove</Button>
			{/if}
		</div>
		<input bind:this={fileInput} type="file" accept="image/*" class="hidden" onchange={pick} />
		<p class="text-muted-foreground text-sm">
			It stays on this device, and is included when you export.
		</p>
		<Range
			label="Veil"
			value={wallpaper.veil}
			max={90}
			onMove={(veil) => move({ veil })}
			onDone={(veil) => save({ veil })}
		/>
		<Range
			label="Blur"
			value={wallpaper.blur}
			max={20}
			unit="px"
			onMove={(blur) => move({ blur })}
			onDone={(blur) => save({ blur })}
		/>
	{/if}

	{#if wallpaper.kind === 'pattern' || wallpaper.kind === 'art'}
		<Range
			label="Strength"
			value={wallpaper.strength}
			onMove={(strength) => move({ strength })}
			onDone={(strength) => save({ strength })}
		/>
	{/if}

	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
