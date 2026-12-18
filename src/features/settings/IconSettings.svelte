<script lang="ts">
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import { userConfig } from '@/core/config.svelte';
	import { iconShapes, iconSizes, type UserConfig } from '@/core/schema';
	import { saveSettings } from './save.svelte';

	let error = $state('');

	async function save(changes: Partial<UserConfig>) {
		error = await saveSettings(changes);
	}
</script>

<div class="grid gap-3">
	<h3 class="text-sm font-semibold">Icon shape</h3>
	<!-- A choice cannot be switched off, so an empty value is ignored. -->
	<ToggleGroup.Root
		type="single"
		variant="outline"
		spacing={2}
		bind:value={
			() => userConfig.value.iconShape,
			(value) => value && save({ iconShape: value as UserConfig['iconShape'] })
		}
		aria-label="Icon shape"
		class="grid w-full grid-cols-3"
	>
		{#each iconShapes as shape (shape)}
			<ToggleGroup.Item value={shape} class="h-auto flex-col gap-1.5 py-2 text-xs capitalize">
				<span class="shape-sample" data-icon-shape={shape}>
					<span class="tile-icon bg-foreground/25"></span>
				</span>
				{shape}
			</ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>

	<h3 class="text-sm font-semibold">Icon size</h3>
	<ToggleGroup.Root
		type="single"
		variant="outline"
		bind:value={
			() => userConfig.value.iconSize,
			(value) => value && save({ iconSize: value as UserConfig['iconSize'] })
		}
		aria-label="Icon size"
		class="grid w-full grid-cols-3"
	>
		{#each iconSizes as size (size)}
			<ToggleGroup.Item value={size} class="capitalize">{size}</ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>

	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
