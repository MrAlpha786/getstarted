<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { Button } from '$lib/components/ui/button';
	import { Switch } from '$lib/components/ui/switch';
	import { arrange } from '@/features/grid/arrange.svelte';
	import { getWidgets } from '@/features/grid/context';
	import { dependencyInfo, hasInfo } from '@/features/grid/dependencies';
	import { isActive, isEnabled, setEnabled } from '@/features/grid/enabled.svelte';
	import type { RegisteredWidget } from '@/features/grid/registry';
	import { settingsPanel } from './panel.svelte';
	import WidgetInfo from './WidgetInfo.svelte';

	const widgets = getWidgets();
	const open = $derived(widgets.find((widget) => widget.id === settingsPanel.widget));
	let error = $state('');
	const info = (widget: RegisteredWidget) =>
		dependencyInfo(widget, widgets, (id) => isActive(id, widgets));
	/** A widget has a page of its own when it has settings, or something to tell. */
	const hasPage = (widget: RegisteredWidget) => !!widget.settings || hasInfo(info(widget));

	async function toggle(id: string, enabled: boolean) {
		error = await setEnabled(id, enabled);
	}

	// Focus follows into a widget's page and back, for those using a keyboard.
	let returnTo: string | null = null;

	function back() {
		returnTo = settingsPanel.widget;
		settingsPanel.widget = null;
	}

	const focusOnReturn = (id: string) => (node: HTMLElement) => {
		if (returnTo !== id) return;
		returnTo = null;
		node.focus();
	};
</script>

{#snippet enableSwitch(widget: RegisteredWidget)}
	<Switch
		class="cursor-pointer"
		aria-label="Show {widget.name}"
		bind:checked={() => isEnabled(widget.id), (enabled) => toggle(widget.id, enabled)}
	/>
{/snippet}

<div class="grid gap-4">
	{#if open && hasPage(open)}
		<div class="flex items-center gap-2">
			<Button
				variant="ghost"
				size="icon"
				class="-ml-2 cursor-pointer"
				aria-label="Back to widgets"
				onclick={back}
				{@attach (node: HTMLElement) => node.focus()}
			>
				<ChevronLeft class="size-4" />
			</Button>
			<h3 class="flex-1 text-sm font-semibold">{open.name}</h3>
			{@render enableSwitch(open)}
		</div>
		{#if open.settings}
			<!-- The read-only sections come last, so they wait for the settings above them. -->
			{#await open.settings() then { default: Page }}
				<Page id={open.id} />
				<WidgetInfo info={info(open)} />
			{/await}
		{:else}
			<WidgetInfo info={info(open)} />
		{/if}
	{:else}
		<ul class="divide-y overflow-hidden rounded-xl border">
			{#each widgets as widget (widget.id)}
				<li class="flex min-h-12 items-center gap-3 pr-3">
					{#if hasPage(widget)}
						<button
							class="hover:bg-muted flex flex-1 cursor-pointer items-center justify-between gap-2 self-stretch border-r px-3 text-left text-sm focus-visible:-outline-offset-2"
							aria-label="{widget.name} settings"
							onclick={() => (settingsPanel.widget = widget.id)}
							{@attach focusOnReturn(widget.id)}
						>
							{widget.name}
							<ChevronRight class="text-muted-foreground size-4" />
						</button>
					{:else}
						<span class="flex-1 px-3 text-sm">{widget.name}</span>
					{/if}
					{@render enableSwitch(widget)}
				</li>
			{/each}
		</ul>

		<Button
			variant="outline"
			onclick={() => {
				settingsPanel.open = false;
				arrange.active = true;
			}}
		>
			Arrange widgets
		</Button>
	{/if}

	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
