<script lang="ts">
	import { userConfig } from '@/core/config.svelte';
	import { applet } from '@/features/applet/applet.svelte';
	import { settingsPanel } from '@/features/settings/panel.svelte';
	import { applyScheme, preview } from '@/features/theme/scheme.svelte';
	import { activeScheme } from '@/features/theme/schemes';
	import { arrange } from '@/features/grid/arrange.svelte';
	import { setWidgets } from '@/features/grid/context';
	import { isBackground } from '@/features/grid/define';
	import { isActive } from '@/features/grid/enabled.svelte';
	import type { RegisteredBackgroundWidget, RegisteredGridWidget } from '@/features/grid/registry';
	import WidgetGrid from '@/features/grid/WidgetGrid.svelte';
	import { registry } from '@/widgets/registry';
	import SettingsButton from './SettingsButton.svelte';

	setWidgets(registry.widgets);
	const enabled = $derived(
		registry.widgets.filter((widget) => isActive(widget.id, registry.widgets))
	);
	const backgrounds = $derived(
		enabled.filter((widget): widget is RegisteredBackgroundWidget => isBackground(widget))
	);
	const onGrid = $derived(
		enabled.filter((widget): widget is RegisteredGridWidget => !isBackground(widget))
	);

	$effect(() => {
		const { colorScheme, customScheme } = userConfig.value;
		applyScheme(preview.scheme ?? activeScheme(colorScheme, customScheme));
	});
</script>

{#each backgrounds as widget (widget.id)}
	<div
		class="pointer-events-none fixed inset-0 -z-10"
		data-background={widget.id}
		aria-hidden="true"
	>
		{#await widget.component() then { default: Widget }}
			<Widget id={widget.id} />
		{/await}
	</div>
{/each}

<!-- The open settings bar takes its own space, so it covers none of the page. -->
<div
	class={[
		'page',
		settingsPanel.open &&
			'with-settings side:pr-[calc(16rem+var(--edge))] lg:pr-[calc(20rem+var(--edge))]!'
	]}
>
	<main id="container" class="h-full w-full p-(--edge)">
		<WidgetGrid widgets={onGrid} />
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

{#if applet.widget}
	<!-- Loaded on first use, like the settings bar. -->
	{#await import('@/features/applet/AppletDialog.svelte') then { default: AppletDialog }}
		<AppletDialog />
	{/await}
{/if}
