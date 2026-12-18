<!-- One clock, sized to the box around it: the widget, or a small sample in the settings. -->
<script lang="ts">
	import Analog from './Analog.svelte';
	import type { Clock } from './config';
	import './fonts';
	import { fonts } from './options';
	import { dateText, inWords, parts } from './time';

	let { clock, time }: { clock: Clock; time: Date } = $props();

	const font = $derived(fonts.find((f) => f.id === clock.font)!);
	const now = $derived(parts(time, clock.hours));
	const digits = $derived([now.hour, now.minute, ...(clock.seconds ? [now.second] : [])]);
	const words = $derived(inWords(time));
	const label = $derived(`${now.hour}:${now.minute} ${now.period}`.trim());

	/** The share of the box's height left for the time. */
	const room = $derived(clock.date ? 0.72 : 0.96);
	/** A font size filling the height, unless that is wider than the box. */
	const size = (heightShare: number, characters: number) =>
		`min(${heightShare * room * 100}cqh, ${96 / (characters * font.width)}cqw)`;
	// Colons and AM or PM take room as well.
	const length = $derived(digits.join(':').length + (now.period ? 1.5 : 0));
</script>

<div
	class="flex h-full w-full flex-col items-center justify-center leading-none tabular-nums"
	style:font-family={font.family}
	data-face={clock.face}
	role="timer"
	aria-label={label}
>
	{#if clock.face === 'analog'}
		<div class="min-h-0" style:height="{room * 100}cqh" style:width="min(100cqw, {room * 100}cqh)">
			<Analog {time} seconds={clock.seconds} family={font.family} />
		</div>
	{:else if clock.face === 'words'}
		<p
			class="max-w-full text-center text-balance first-letter:uppercase"
			style:font-size="min({room * 40}cqh, {Math.min(
				96 / (words.length * font.width * 0.55),
				12
			)}cqw)"
			style:line-height="1.15"
		>
			{words}
		</p>
	{:else if clock.face === 'stacked'}
		<div class="text-center font-bold" style:font-size={size(0.5, 2)} style:line-height="0.95">
			<div>{now.hour}</div>
			<div class="text-muted-foreground">{now.minute}</div>
		</div>
	{:else if clock.face === 'flip'}
		<div
			class="flex items-center gap-[0.12em] font-bold"
			style:font-size={size(0.75, length * 1.25)}
		>
			{#each digits as digit, i (i)}
				<span class="bg-box shadow-box relative rounded-[0.18em] px-[0.14em] py-[0.12em]">
					{digit}
					<span class="bg-base-100 absolute inset-x-0 top-1/2 h-px"></span>
				</span>
			{/each}
			{#if now.period}<span class="text-[0.3em]">{now.period}</span>{/if}
		</div>
	{:else}
		<div
			class="flex items-baseline font-bold whitespace-nowrap"
			style:font-size={size(0.9, length)}
		>
			{digits.join(':')}
			{#if now.period}<span class="ml-[0.2em] text-[0.35em]">{now.period}</span>{/if}
		</div>
	{/if}

	{#if clock.date}
		<p
			class="text-muted-foreground mt-[3cqh] max-w-full truncate"
			style:font-size="clamp(0.625rem, 14cqh, min(1.5rem, 6cqw))"
		>
			{dateText(time)}
		</p>
	{/if}
</div>
