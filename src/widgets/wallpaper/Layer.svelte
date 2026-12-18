<!-- One wallpaper, filling its box: the screen, or a small sample in the settings. -->
<script lang="ts">
	import { theme } from '@/features/theme/theme.svelte';
	import type { Wallpaper } from './config';
	import { artworks, patternMask, patterns } from './drawings';
	import { scales, swatches } from './options';

	let { wallpaper, picture = null }: { wallpaper: Wallpaper; picture?: string | null } = $props();

	const color = $derived(
		swatches.find((swatch) => swatch.id === wallpaper.color)?.[theme.resolved] ?? wallpaper.color
	);
	const pattern = $derived(patterns.find((p) => p.id === wallpaper.pattern)!);
	const art = $derived(artworks.find((a) => a.id === wallpaper.art)!);
	const tile = $derived(pattern.size * scales.find((s) => s.id === wallpaper.scale)!.factor);
	const mask = $derived(patternMask(pattern.body, pattern.size));
</script>

<div class="relative h-full w-full overflow-hidden">
	{#if wallpaper.kind === 'color'}
		<div class="h-full w-full" data-layer="color" style:background-color={color}></div>
	{:else if wallpaper.kind === 'pattern'}
		<div
			class="bg-base-content h-full w-full"
			data-layer="pattern"
			style:opacity={(wallpaper.strength / 100) * 0.4}
			style:mask-image={mask}
			style:mask-size="{tile}px"
		></div>
	{:else if wallpaper.kind === 'art'}
		<svg
			class="text-base-content h-full w-full"
			data-layer="art"
			style:opacity={(wallpaper.strength / 100) * 0.3}
			viewBox="0 0 1600 900"
			preserveAspectRatio="xMidYMid slice"
			fill="currentColor"
		>
			<!-- Our own drawings, never anything from the settings. -->
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html art.body}
		</svg>
	{:else if wallpaper.kind === 'image' && picture}
		<!-- A little larger when blurred, as the blur fades the edges. -->
		<img
			class="absolute h-full w-full object-cover"
			data-layer="image"
			style:filter={wallpaper.blur ? `blur(${wallpaper.blur}px)` : null}
			style:scale={wallpaper.blur ? 1 + wallpaper.blur / 200 : null}
			src={picture}
			alt=""
		/>
		<div class="bg-base-100 absolute inset-0" style:opacity={wallpaper.veil / 100}></div>
	{/if}
</div>
