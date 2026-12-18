<script lang="ts">
	import Cog from '@lucide/svelte/icons/cog';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Settings from '@lucide/svelte/icons/settings';
	import { DropdownMenu } from 'bits-ui';
	import { editor } from '@/features/editor/editor.svelte';
	import { settingsPanel } from '@/features/settings/panel.svelte';

	const item =
		'data-highlighted:bg-accent flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm outline-none';
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		aria-label="Menu"
		class={[
			'text-muted-foreground hover:text-foreground data-[state=open]:text-foreground short:sm:top-0 short:sm:right-0 short:sm:bottom-auto fixed top-[calc(var(--edge)-0.5rem)] right-[calc(var(--edge)-0.5rem)] cursor-pointer rounded-full p-2 transition sm:top-auto sm:right-6 sm:bottom-6',
			settingsPanel.open && 'invisible'
		]}
	>
		<Cog class="transition hover:rotate-45" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Portal>
		<DropdownMenu.Content
			side="top"
			align="end"
			sideOffset={8}
			class="bg-popover text-popover-foreground z-50 min-w-40 rounded-xl border p-1 shadow-lg"
			onCloseAutoFocus={(event) => settingsPanel.open && event.preventDefault()}
		>
			<DropdownMenu.Item class={item} onSelect={() => editor.start()}>
				<Pencil class="text-muted-foreground size-4" /> Edit mode
			</DropdownMenu.Item>
			<DropdownMenu.Item class={item} onSelect={() => (settingsPanel.open = true)}>
				<Settings class="text-muted-foreground size-4" /> Settings
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Portal>
</DropdownMenu.Root>
