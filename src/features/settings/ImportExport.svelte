<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import Plus from '@lucide/svelte/icons/plus';
	import { Button } from '$lib/components/ui/button';
	import ConfirmDialog from '@/components/ConfirmDialog.svelte';
	import { userConfig } from '@/core/config.svelte';
	import type { UserConfig } from '@/core/schema';
	import { parseSettings, serializeSettings } from './transfer';

	let { onImport }: { onImport: (config: UserConfig) => Promise<boolean> } = $props();

	const version = import.meta.env.APP_VERSION;
	const fileName = `getstarted-settings-v${version}.json`;

	function exportSettings() {
		const blob = new Blob([serializeSettings(userConfig.value, version)], {
			type: 'application/json'
		});
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = fileName;
		link.click();
		URL.revokeObjectURL(link.href);
	}

	let dialog = $state({ open: false, title: '', message: '' });
	const showDialog = (title: string, message: string) => (dialog = { open: true, title, message });

	async function importSettings(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		const result = parseSettings(await file.text(), version);
		input.value = ''; // Allow picking the same file again.
		if (!result.ok) showDialog('Import Error', result.error);
		else if (await onImport(result.config)) {
			showDialog('Import Successful', `Settings imported successfully from ${file.name}.`);
		}
	}
</script>

<span class="text-sm leading-none font-medium">Import/Export Settings</span>
<div class="flex w-full flex-col gap-4 sm:flex-row">
	<Button onclick={exportSettings} variant="outline" class="w-full flex-1">
		<Download class="h-4 w-4" />
		<span>Export Settings</span>
	</Button>
	<Button variant="outline" class="relative w-full flex-1">
		<Plus class="h-4 w-4" />
		<span>Import Settings</span>
		<input
			type="file"
			accept="application/json"
			onchange={importSettings}
			class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
		/>
	</Button>
</div>
<span class="text-muted-foreground mb-2 text-xs">
	Exported file: <code>{fileName}</code>
</span>

<ConfirmDialog
	bind:open={dialog.open}
	title={dialog.title}
	description={dialog.message}
	confirmText="OK"
	onConfirm={() => (dialog.open = false)}
/>
