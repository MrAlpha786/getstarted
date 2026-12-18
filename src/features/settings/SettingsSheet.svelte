<script lang="ts">
	import Cog from '@lucide/svelte/icons/cog';
	import * as Sheet from '$lib/components/ui/sheet';
	import * as Tabs from '$lib/components/ui/tabs';
	import ConfirmDialog from '@/components/ConfirmDialog.svelte';
	import { userConfig } from '@/core/config.svelte';
	import type { UserConfig } from '@/core/schema';
	import AboutPanel from './AboutPanel.svelte';
	import ImportExport from './ImportExport.svelte';
	import SettingsForm from './SettingsForm.svelte';
	import ThemePicker from './ThemePicker.svelte';
	import { validateSettings, type FieldErrors } from './validation';

	const savedCopy = () => $state.snapshot(userConfig.value) as UserConfig;

	let open = $state(false);
	let confirmClose = $state(false);
	// The form edits a draft; nothing changes until it is saved.
	let draft = $state<UserConfig>(savedCopy());
	let errors = $state<FieldErrors>({});
	let saveError = $state('');

	const isDirty = () => JSON.stringify(draft) !== JSON.stringify(userConfig.value);

	function reset() {
		draft = savedCopy();
		errors = {};
		saveError = '';
	}

	function onOpenChange(next: boolean) {
		if (next) reset();
		else if (isDirty()) {
			open = true;
			confirmClose = true;
		}
	}

	async function store(config: UserConfig) {
		try {
			await userConfig.save(config);
			saveError = '';
			return true;
		} catch (error) {
			saveError = `Could not save your settings: ${(error as Error).message}`;
			return false;
		}
	}

	async function save() {
		errors = validateSettings(draft);
		if (Object.keys(errors).length > 0) return;
		if (await store($state.snapshot(draft) as UserConfig)) open = false;
	}

	async function importConfig(config: UserConfig) {
		const saved = await store(config);
		if (saved) reset();
		return saved;
	}
</script>

<Sheet.Root bind:open {onOpenChange}>
	<Sheet.Trigger aria-label="Open Settings" class="fixed right-4 bottom-4 md:right-8 md:bottom-8">
		<Cog class="text-gray-400 transition hover:rotate-45 hover:text-current" />
	</Sheet.Trigger>
	<Sheet.Content
		onCloseAutoFocus={(event) => {
			event.preventDefault();
			document.getElementById('search-bar-input')?.focus();
		}}
		class="w-full overflow-auto sm:max-w-full! lg:max-w-3/4!"
	>
		<Tabs.Root value="settings" class="mt-4 w-full">
			<Tabs.List class="mx-auto min-w-40">
				<Tabs.Trigger value="settings">Settings</Tabs.Trigger>
				<Tabs.Trigger value="about">About</Tabs.Trigger>
			</Tabs.List>
			<Tabs.Content value="settings">
				<Sheet.Header>
					<Sheet.Title>Edit GetStarted</Sheet.Title>
					<Sheet.Description>
						Customize your GetStarted experience. Adjust settings to personalize the app according
						to your preferences.
					</Sheet.Description>
				</Sheet.Header>

				<div class="grid gap-2 px-4">
					<ImportExport onImport={importConfig} />
					<span class="text-sm leading-none font-medium">Theme</span>
					<ThemePicker />
				</div>
				<SettingsForm bind:draft {errors} onSave={save} />
				{#if saveError}
					<p role="alert" class="px-4 text-sm text-red-500">{saveError}</p>
				{/if}
			</Tabs.Content>
			<Tabs.Content value="about">
				<AboutPanel />
			</Tabs.Content>
		</Tabs.Root>
	</Sheet.Content>
</Sheet.Root>

<ConfirmDialog
	bind:open={confirmClose}
	title="Discard or save changes?"
	description="You have unsaved changes. Do you want to save them before leaving?"
	confirmText="Save Changes"
	cancelText="Discard"
	onConfirm={() => {
		confirmClose = false;
		void save();
	}}
	onCancel={() => {
		reset();
		confirmClose = false;
		open = false;
	}}
/>
