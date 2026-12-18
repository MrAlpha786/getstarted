<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import Upload from '@lucide/svelte/icons/upload';
	import { Button } from '$lib/components/ui/button';
	import { userConfig } from '@/core/config.svelte';
	import { exportFiles, importFiles } from '@/core/widget-files';
	import { theme } from '@/features/theme/theme.svelte';
	import { parseSettings, serializeSettings } from './transfer';

	const version = import.meta.env.APP_VERSION;
	const fileName = `getstarted-settings-v${version}.json`;

	let status = $state({ ok: true, message: '' });
	let fileInput: HTMLInputElement;

	async function exportSettings() {
		const config = { ...userConfig.value, theme: theme.setting };
		const blob = new Blob([serializeSettings(config, version, await exportFiles())], {
			type: 'application/json'
		});
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = fileName;
		link.click();
		URL.revokeObjectURL(link.href);
	}

	async function importSettings() {
		const file = fileInput.files?.[0];
		if (!file) return;

		const result = parseSettings(await file.text(), version);
		fileInput.value = ''; // Allow picking the same file again.
		if (!result.ok) {
			status = { ok: false, message: result.error };
			return;
		}
		try {
			// First the files, so that they are there when the widgets see the new settings.
			await importFiles(result.files ?? {});
			await userConfig.save(result.config);
			if (result.config.theme) theme.set(result.config.theme);
			const skipped = result.dropped
				? ` Skipped ${result.dropped} bookmark(s) without a usable address.`
				: '';
			status = { ok: true, message: `Settings imported from ${file.name}.${skipped}` };
		} catch (error) {
			status = { ok: false, message: `Could not save: ${(error as Error).message}` };
		}
	}
</script>

<div class="grid gap-4">
	<div class="grid justify-items-start gap-3 rounded-xl border p-4">
		<div>
			<h3 class="text-sm font-semibold">Export</h3>
			<p class="text-muted-foreground text-sm">Download your name, bookmarks and settings.</p>
		</div>
		<Button variant="outline" onclick={exportSettings}>
			<Download class="size-4" /> Export
		</Button>
	</div>

	<div class="grid justify-items-start gap-3 rounded-xl border p-4">
		<div>
			<h3 class="text-sm font-semibold">Import</h3>
			<p class="text-muted-foreground text-sm">Replaces everything with the file's contents.</p>
		</div>
		<Button variant="outline" onclick={() => fileInput.click()}>
			<Upload class="size-4" /> Import
		</Button>
		<input
			bind:this={fileInput}
			type="file"
			accept="application/json"
			class="hidden"
			onchange={importSettings}
		/>
	</div>

	{#if status.message}
		<p role="status" class={['text-sm', !status.ok && 'text-destructive']}>{status.message}</p>
	{/if}
</div>
