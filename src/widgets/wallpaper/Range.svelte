<script lang="ts">
	import { Slider } from '$lib/components/ui/slider';

	let {
		label,
		value,
		max = 100,
		unit = '%',
		onMove,
		onDone
	}: {
		label: string;
		value: number;
		max?: number;
		unit?: string;
		onMove: (value: number) => void;
		onDone: (value: number) => void;
	} = $props();
</script>

<div class="grid gap-2">
	<div class="flex justify-between text-sm">
		<span class="font-semibold">{label}</span>
		<span class="text-muted-foreground">{value}{unit}</span>
	</div>
	<Slider
		type="single"
		thumbLabel={label}
		{max}
		step={1}
		bind:value={() => value, onMove}
		onValueCommit={onDone}
		class="cursor-pointer"
	/>
</div>
