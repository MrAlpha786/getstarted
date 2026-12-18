<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import type { UserConfig } from '@/core/schema';
	import { hasBrowserSearch } from '@/platform/search';
	import CardsEditor from './CardsEditor.svelte';
	import SearchEngineField from './SearchEngineField.svelte';
	import type { FieldErrors } from './validation';

	let {
		draft = $bindable(),
		errors,
		onSave
	}: { draft: UserConfig; errors: FieldErrors; onSave: () => void } = $props();

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onSave();
	}
</script>

<form class="grid w-full gap-4 p-4" onsubmit={submit} novalidate>
	<div class="flex w-full items-start gap-4 max-sm:flex-col">
		<div class="grid w-full gap-2">
			<Label for="username">Username</Label>
			<Input
				id="username"
				name="username"
				autocomplete="username"
				bind:value={draft.userName}
				aria-invalid={!!errors.userName}
			/>
			{#if errors.userName}
				<p class="text-sm text-red-500">{errors.userName}</p>
			{/if}
		</div>
		{#if !hasBrowserSearch()}
			<SearchEngineField bind:value={draft.searchEngine} error={errors.searchEngine} />
		{/if}
	</div>

	<CardsEditor bind:cards={draft.cards} {errors} />

	<Button type="submit" class="mt-4">Save Changes</Button>
</form>
