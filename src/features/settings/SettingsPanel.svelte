<script lang="ts">
	import HardDriveDownload from '@lucide/svelte/icons/hard-drive-download';
	import Info from '@lucide/svelte/icons/info';
	import Palette from '@lucide/svelte/icons/palette';
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import X from '@lucide/svelte/icons/x';
	import { Tabs } from 'bits-ui';
	import ThemeSection from '@/features/theme/ThemeSection.svelte';
	import AboutPanel from './AboutPanel.svelte';
	import BackupSection from './BackupSection.svelte';
	import GeneralSection from './GeneralSection.svelte';
	import { settingsPanel } from './panel.svelte';

	const sections = [
		{ id: 'theme', title: 'Theme', icon: Palette, content: ThemeSection },
		{ id: 'general', title: 'General', icon: SlidersHorizontal, content: GeneralSection },
		{ id: 'backup', title: 'Backup', icon: HardDriveDownload, content: BackupSection },
		{ id: 'about', title: 'About', icon: Info, content: AboutPanel }
	];

	function close() {
		settingsPanel.open = false;
		// Not on touch screens, where focusing the search box brings up the keyboard.
		if (matchMedia('(pointer: fine)').matches) {
			requestAnimationFrame(() => document.getElementById('search-bar-input')?.focus());
		}
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && !e.defaultPrevented && close()} />

<!-- Not a dialog: the page stays visible and usable, so every change can be seen on it. -->
<aside
	aria-label="Settings"
	class="bg-box shadow-box side:inset-x-auto side:top-(--edge) side:h-auto side:w-64 side:right-(--edge) fixed inset-x-(--edge) bottom-(--edge) z-40 flex h-[calc(46dvh-var(--edge))] flex-col rounded-xl lg:w-80!"
>
	<header class="short:pt-2 flex shrink-0 items-center justify-between px-4 pt-4 pb-2">
		<h2 class="text-lg font-semibold">Settings</h2>
		<button
			class="text-muted-foreground hover:text-foreground hover:bg-muted -my-2 -mr-2 cursor-pointer rounded-md p-2"
			aria-label="Close settings"
			onclick={close}
			{@attach (node) => node.focus()}
		>
			<X class="size-4" />
		</button>
	</header>

	<Tabs.Root bind:value={settingsPanel.section} class="flex min-h-0 flex-1 flex-col">
		<Tabs.List class="mx-4 grid shrink-0 grid-cols-4 border-b">
			{#each sections as section (section.id)}
				<Tabs.Trigger
					value={section.id}
					class="text-muted-foreground hover:text-foreground data-[state=active]:border-foreground data-[state=active]:text-foreground short:py-1 short:gap-0.5 -mb-px grid cursor-pointer justify-items-center gap-1 border-b-2 border-transparent py-2 text-xs font-medium"
				>
					<section.icon class="size-4" />
					{section.title}
				</Tabs.Trigger>
			{/each}
		</Tabs.List>

		{#each sections as section (section.id)}
			<Tabs.Content value={section.id} class="short:p-3 min-h-0 flex-1 overflow-auto p-4">
				<section.content />
			</Tabs.Content>
		{/each}
	</Tabs.Root>
</aside>
