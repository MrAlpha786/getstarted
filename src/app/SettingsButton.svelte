<script lang="ts">
	import Cog from '@lucide/svelte/icons/cog';
	import { Button } from '$lib/components/ui/button';
	import { settingsPanel } from '@/features/settings/panel.svelte';
</script>

<Button
	variant="ghost"
	size="icon"
	aria-label="Settings"
	class={[
		'text-muted-foreground short:sm:right-[calc(var(--edge)-0.5rem)] short:sm:bottom-[calc(var(--edge)-0.5rem)] fixed right-[calc(var(--edge)-0.5rem)] bottom-[calc(var(--edge)-0.5rem)] size-10 cursor-pointer rounded-full sm:right-6 sm:bottom-6',
		settingsPanel.open && 'invisible'
	].join(' ')}
	onclick={() => (settingsPanel.open = true)}
>
	<Cog class="size-6" />
</Button>
