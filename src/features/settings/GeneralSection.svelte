<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { arrange } from '@/features/grid/arrange.svelte';
	import { getWidgetSettings } from '@/features/grid/context';
	import { settingsPanel } from './panel.svelte';

	const settings = getWidgetSettings();
</script>

<div class="grid gap-6">
	<Button
		variant="outline"
		onclick={() => {
			settingsPanel.open = false;
			arrange.active = true;
		}}
	>
		Arrange widgets
	</Button>

	<!-- Widgets bring their own settings. -->
	{#each settings as entry (entry.id)}
		<entry.component id={entry.id} />
	{/each}
</div>
