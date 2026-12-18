<script lang="ts">
	import { Toaster } from '$lib/components/ui/sonner';
	import { userConfig } from '@/core/config.svelte';
	import { settingsPanel } from '@/features/settings/panel.svelte';
	import SettingsPanel from '@/features/settings/SettingsPanel.svelte';
	import { applyScheme, preview } from '@/features/theme/scheme.svelte';
	import { activeScheme } from '@/features/theme/schemes';
	import { arrange } from '@/features/grid/arrange.svelte';
	import { setWidgetSettings } from '@/features/grid/context';
	import WidgetGrid from '@/features/grid/WidgetGrid.svelte';
	import { registry } from '@/widgets/registry';
	import SettingsButton from './SettingsButton.svelte';

	setWidgetSettings(registry.settings);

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
		<WidgetGrid widgets={registry.widgets} />
	</main>
	{#if !arrange.active}
		<SettingsButton />
	{/if}
</div>

{#if settingsPanel.open}
	<SettingsPanel />
{/if}

<!-- Raised, so that it does not cover the settings button. -->
<Toaster position="bottom-center" offset={{ bottom: 72 }} mobileOffset={{ bottom: 72 }} />
