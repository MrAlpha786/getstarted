<script lang="ts">
	import Monitor from '@lucide/svelte/icons/monitor';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { RadioGroup } from 'bits-ui';
	import * as Select from '$lib/components/ui/select';
	import { userConfig } from '@/core/config.svelte';
	import type { Palette, Scheme, ThemeSetting } from '@/core/schema';
	import { saveSettings } from '@/features/settings/save.svelte';
	import { preview } from './scheme.svelte';
	import { activeScheme, schemes } from './schemes';
	import { theme } from './theme.svelte';

	let error = $state('');
	let justPicked = false;

	const modes = [
		{ value: 'system', label: 'System', icon: Monitor },
		{ value: 'light', label: 'Light', icon: Sun },
		{ value: 'dark', label: 'Dark', icon: Moon }
	];

	const selected = $derived(userConfig.value.colorScheme);
	const mode = $derived(theme.resolved);
	// What the custom scheme looks like now, or what it would start as.
	const custom = $derived(
		preview.scheme ?? userConfig.value.customScheme ?? activeScheme(selected)
	);
	const tiles = $derived([...schemes, { ...custom, id: 'custom', name: 'Custom' }]);

	const fields = $derived([
		{ label: 'Background', get: (p: Palette) => p.background, set: 'background' as const },
		{ label: 'Boxes', get: (p: Palette) => p.box, set: 'box' as const },
		{ label: 'Text', get: (p: Palette) => p.text, set: 'text' as const },
		...userConfig.value.cards.slice(0, 4).map((card, i) => ({
			label: card.name,
			get: (p: Palette) => p.accents[i]!,
			set: i
		}))
	]);

	const copy = (scheme: Scheme) =>
		structuredClone({ light: $state.snapshot(scheme.light), dark: $state.snapshot(scheme.dark) });

	// The color pickers open below the schemes, so bring them into view.
	function reveal(node: HTMLElement) {
		if (justPicked) node.scrollIntoView({ block: 'nearest' });
		justPicked = false;
	}

	async function select(id: string) {
		justPicked = id === 'custom';
		error = await saveSettings(
			id === 'custom' ? { colorScheme: id, customScheme: copy(custom) } : { colorScheme: id }
		);
	}

	function withColor(field: 'background' | 'box' | 'text' | number, value: string) {
		const next = copy(custom);
		if (typeof field === 'number') next[mode].accents[field] = value;
		else next[mode][field] = value;
		return next;
	}

	// Picking sends many `input` events: show each one, but store only the final `change`.
	async function commit(customScheme: Scheme) {
		preview.scheme = customScheme;
		error = await saveSettings({ customScheme });
		preview.scheme = null;
	}
</script>

<div class="grid gap-4">
	<RadioGroup.Root
		bind:value={() => theme.setting, (value) => theme.set(value as ThemeSetting)}
		orientation="horizontal"
		aria-label="Mode"
		class="bg-muted grid grid-cols-3 gap-1 rounded-xl p-1"
	>
		{#each modes as option (option.value)}
			<RadioGroup.Item
				value={option.value}
				class="text-muted-foreground data-[state=checked]:bg-box data-[state=checked]:text-foreground data-[state=checked]:shadow-box flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium"
			>
				<option.icon class="size-4" />
				{option.label}
			</RadioGroup.Item>
		{/each}
	</RadioGroup.Root>

	<p class="text-muted-foreground text-sm" aria-live="polite">
		{mode === 'light' ? 'Light' : 'Dark'} colors{theme.setting === 'system'
			? ', following your system'
			: ''}
	</p>

	<RadioGroup.Root
		bind:value={() => selected, select}
		aria-label="Color scheme"
		class="grid grid-cols-3 gap-2.5"
	>
		{#each tiles as tile (tile.id)}
			{@const colors = tile[mode]}
			<RadioGroup.Item value={tile.id} class="group grid gap-1.5 text-sm">
				<span
					class="group-data-[state=checked]:ring-foreground group-data-[state=checked]:ring-offset-background rounded-xl border p-1.5 group-data-[state=checked]:ring-2 group-data-[state=checked]:ring-offset-2"
					style:background={colors.background}
				>
					<span
						class="shadow-box flex h-9 items-center justify-center gap-1 rounded-lg"
						style:background={colors.box}
					>
						{#each colors.accents as accent, i (i)}
							<span class="size-2.5 rounded-full" style:background={accent}></span>
						{/each}
					</span>
				</span>
				<span class="text-muted-foreground group-data-[state=checked]:text-foreground">
					{tile.name}
				</span>
			</RadioGroup.Item>
		{/each}
	</RadioGroup.Root>

	{#if selected === 'custom'}
		<div {@attach reveal} class="grid gap-4 border-t pt-4">
			<h3 class="text-sm font-semibold">Your {mode} colors</h3>

			<div class="grid grid-cols-2 gap-3">
				{#each fields as field (field.set)}
					<label class="flex items-center gap-2 text-sm">
						<input
							type="color"
							class="h-8 w-10 shrink-0 cursor-pointer rounded border bg-transparent p-0.5"
							value={field.get(custom[mode])}
							oninput={(e) => (preview.scheme = withColor(field.set, e.currentTarget.value))}
							onchange={(e) => commit(withColor(field.set, e.currentTarget.value))}
						/>
						<span class="truncate">{field.label}</span>
					</label>
				{/each}
			</div>

			<Select.Root
				type="single"
				value=""
				onValueChange={(id) => id && commit(copy(activeScheme(id)))}
			>
				<Select.Trigger class="w-full" aria-label="Start again from a scheme">
					Start again from a scheme…
				</Select.Trigger>
				<Select.Content>
					{#each schemes as scheme (scheme.id)}
						<Select.Item value={scheme.id} label={scheme.name}>{scheme.name}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
	{/if}

	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
