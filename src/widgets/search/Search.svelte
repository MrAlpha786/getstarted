<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { toast } from 'svelte-sonner';
	import { messages } from '@/components/messages';
	import { widgetState } from '@/core/widget-state.svelte';
	import { collectCommands, execute } from '@/features/commandline/commands';
	import { usage, type RegisteredCommand } from '@/features/commandline/define';
	import { getWidgets } from '@/features/grid/context';
	import { complete, suggest } from '@/features/commandline/suggest';
	import { isActive } from '@/features/grid/enabled.svelte';
	import { hasBrowserSearch, runSearch } from '@/platform/search';
	import config from './config';
	import { getSearchEngine } from './engines';

	const store = widgetState(config);
	const engine = $derived(getSearchEngine(store.value.engine));

	let query = $state('');
	const isEmpty = $derived(query.trim() === '');
	const placeholder = $derived(`Search ${hasBrowserSearch() ? '' : engine.name}...`);

	// Only the widgets that are on offer their commands.
	const widgets = getWidgets();
	const commands = $derived(
		collectCommands(widgets.filter((widget) => isActive(widget.id, widgets))).commands
	);
	let busy = $state(false);

	// The list under the box: the commands the line could become, and then how to use it.
	let dismissed = $state(false);
	/** The suggestion picked with the arrows, or -1. */
	let picked = $state(-1);
	const suggestions = $derived(dismissed ? null : suggest(query, commands));
	const names = $derived(suggestions?.kind === 'names' ? suggestions.commands : []);
	const pickedId = $derived(names[picked]?.id);
	// Ids have a colon, which an element's id may hold.
	const optionId = (id: string) => `command-${id}`;

	function type() {
		dismissed = false;
		picked = -1;
	}

	function take(command: RegisteredCommand) {
		query = complete(command);
		type();
		document.getElementById('search-bar-input')?.focus();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.isComposing) return;
		if (event.key === 'Escape' && suggestions) {
			// Not also for the settings bar.
			event.preventDefault();
			dismissed = true;
		} else if (names.length > 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
			event.preventDefault();
			const last = names.length - 1;
			if (event.key === 'ArrowDown') picked = picked >= last ? 0 : picked + 1;
			else picked = picked <= 0 ? last : picked - 1;
		} else if (
			names.length > 0 &&
			((event.key === 'Tab' && !event.shiftKey) || (event.key === 'Enter' && picked >= 0))
		) {
			event.preventDefault();
			// Tab alone takes the only match. Among several, it first picks the best, and then takes it.
			if (event.key === 'Tab' && picked < 0 && names.length > 1) picked = 0;
			else take(names[Math.max(picked, 0)]!);
		}
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		// One line at a time: two commands must not read the same list and overwrite each other.
		if (isEmpty || busy) return;
		busy = true;
		const line = query;
		try {
			const outcome = await execute(line, commands);
			if (outcome.kind === 'search') runSearch(outcome.query, engine);
			else if (outcome.kind === 'failed') toast.error(outcome.message);
			else {
				// Unless typing went on meanwhile.
				if (query === line) query = '';
				if (outcome.message) toast(outcome.message);
			}
		} finally {
			busy = false;
		}
	}
</script>

<div class="relative w-full">
	<form
		role="search"
		class="bg-box topbar flex w-full flex-row items-center justify-between gap-4 rounded-xl px-4"
		onsubmit={submit}
		aria-busy={busy}
		{@attach messages}
	>
		<!-- svelte-ignore a11y_autofocus -->
		<input
			autofocus
			id="search-bar-input"
			name="searchbar"
			type="text"
			{placeholder}
			class="text-base-content w-full focus:outline-0"
			bind:value={query}
			oninput={type}
			onkeydown={onKeydown}
			role="combobox"
			aria-expanded={names.length > 0}
			aria-controls="command-suggestions"
			aria-autocomplete="list"
			aria-activedescendant={pickedId ? optionId(pickedId) : undefined}
			autocomplete="off"
			autocorrect="off"
			autocapitalize="off"
			spellcheck="false"
		/>

		{#if !isEmpty}
			<button
				type="button"
				onclick={() => {
					query = '';
					type();
				}}
				aria-label="Clear Input"
			>
				<X class="text-muted-foreground hover:text-foreground h-4 w-4" />
			</button>
		{/if}

		<button
			type="submit"
			class="text-muted-foreground hover:text-foreground disabled:hover:text-muted-foreground"
			disabled={isEmpty || busy}
			aria-label="Search"
		>
			<SearchIcon class="h-4 w-4" />
		</button>
	</form>

	{#if suggestions}
		<div
			class="suggestions bg-box shadow-box absolute top-full right-0 left-0 mt-1 rounded-xl p-1 text-sm"
		>
			{#if suggestions.kind === 'names'}
				<ul id="command-suggestions" role="listbox" aria-label="Commands">
					{#each suggestions.commands as command, index (command.id)}
						<!-- The keyboard works through the input; this is for the pointer. -->
						<!-- svelte-ignore a11y_click_events_have_key_events -->
						<li
							id={optionId(command.id)}
							role="option"
							aria-selected={index === picked}
							class={[
								'flex cursor-pointer items-baseline gap-2 rounded-lg px-3 py-1.5',
								index === picked ? 'bg-muted' : 'hover:bg-muted'
							]}
							onmousedown={(event) => event.preventDefault()}
							onclick={() => take(command)}
						>
							<span class="shrink-0 font-medium">{usage(command)}</span>
							<span class="text-muted-foreground truncate">{command.description}</span>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="flex items-baseline gap-2 px-3 py-1.5">
					<span class="shrink-0 font-medium">{usage(suggestions.command)}</span>
					<span class="text-muted-foreground truncate">{suggestions.command.description}</span>
				</p>
			{/if}
		</div>
	{/if}
</div>
