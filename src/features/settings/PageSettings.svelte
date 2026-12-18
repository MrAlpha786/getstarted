<script lang="ts">
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { userConfig } from '@/core/config.svelte';
	import type { UserConfig } from '@/core/schema';
	import { saveSettings } from './save.svelte';
	import { validateSettings } from './validation';

	let error = $state('');

	async function rename(userName: string) {
		const config = { ...($state.snapshot(userConfig.value) as UserConfig), userName };
		// An empty name is refused rather than saved.
		error = Object.values(validateSettings(config))[0] ?? (await saveSettings({ userName }));
	}
</script>

<div class="grid gap-2">
	<Label for="user-name">Your name</Label>
	<Input
		id="user-name"
		autocomplete="off"
		value={userConfig.value.userName}
		onchange={(e) => rename(e.currentTarget.value)}
	/>
	{#if error}
		<p role="alert" class="text-destructive text-sm">{error}</p>
	{/if}
</div>
