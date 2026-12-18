<script lang="ts">
	import { userConfig } from '@/core/config.svelte';
	import { settingsPanel } from '@/features/settings/panel.svelte';
	import { applyScheme, preview } from '@/features/theme/scheme.svelte';
	import { activeScheme } from '@/features/theme/schemes';
	import { arrange } from '@/features/grid/arrange.svelte';
	import { setWidgets } from '@/features/grid/context';
	import { isEnabled } from '@/features/grid/enabled.svelte';
	import WidgetGrid from '@/features/grid/WidgetGrid.svelte';
	import { registry } from '@/widgets/registry';
	import SettingsButton from './SettingsButton.svelte';

	setWidgets(registry.widgets);
	const enabled = $derived(registry.widgets.filter((widget) => isEnabled(widget.id)));

	$effect(() => {
		const { colorScheme, customScheme } = userConfig.value;
		applyScheme(preview.scheme ?? activeScheme(colorScheme, customScheme));
	});
</script>

<!-- The open settings bar takes its own space, so it covers none of the page. -->
<div
	class={[
		'page',
		settingsPanel.open &&
			'with-settings side:pr-[calc(16rem+var(--edge))] lg:pr-[calc(20rem+var(--edge))]!'
	]}
>
	<main id="container" class="h-full w-full p-(--edge)">
		<WidgetGrid widgets={enabled} />
	</main>
	{#if !arrange.active}
		<SettingsButton />
	{/if}
</div>

{#if settingsPanel.open}
	<!-- Loaded on first use: most new tabs never open it. -->
	{#await import('@/features/settings/SettingsPanel.svelte') then { default: SettingsPanel }}
		<SettingsPanel />
	{/await}
{/if}
