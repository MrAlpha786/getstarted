<script lang="ts">
	let { time, seconds, family }: { time: Date; seconds: boolean; family: string } = $props();

	const second = $derived(time.getSeconds() * 6);
	const minute = $derived(time.getMinutes() * 6 + second / 60);
	const hour = $derived((time.getHours() % 12) * 30 + minute / 12);
</script>

<svg viewBox="0 0 100 100" class="h-full w-full" fill="currentColor" aria-hidden="true">
	<circle cx="50" cy="50" r="49" class="fill-box" />
	{#each { length: 12 }, i (i)}
		{#if i % 3}
			<rect
				x="49.6"
				y="5"
				width="0.8"
				height="5"
				opacity="0.45"
				transform="rotate({i * 30} 50 50)"
			/>
		{/if}
	{/each}
	{#each [12, 3, 6, 9] as n, i (n)}
		<text
			x={[50, 89, 50, 11][i]}
			y={[11, 50, 89, 50][i]}
			text-anchor="middle"
			dominant-baseline="central"
			font-size="10"
			style:font-family={family}
		>
			{n}
		</text>
	{/each}
	<rect x="48.4" y="26" width="3.2" height="28" rx="1.6" transform="rotate({hour} 50 50)" />
	<rect x="49" y="12" width="2" height="42" rx="1" transform="rotate({minute} 50 50)" />
	{#if seconds}
		<rect
			x="49.6"
			y="10"
			width="0.8"
			height="48"
			opacity="0.6"
			transform="rotate({second} 50 50)"
		/>
	{/if}
	<circle cx="50" cy="50" r="2.6" />
</svg>
