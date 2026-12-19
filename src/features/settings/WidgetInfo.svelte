<script lang="ts">
	import { Separator } from '$lib/components/ui/separator';
	import type { DependencyInfo } from '@/features/grid/dependencies';

	let { info }: { info: DependencyInfo } = $props();
	const { commands, commandLine, requires, neededBy } = $derived(info);
</script>

<!-- Read-only: what the widget adds, needs and what needs it. Nothing here can be changed. -->
{#snippet heading(text: string)}
	<Separator />
	<h4 class="text-sm font-semibold">{text}</h4>
{/snippet}

{#if commands.length > 0}
	<section class="grid gap-2" aria-label="Commands">
		{@render heading('Commands')}
		{#if !commandLine.on}
			<p class="text-muted-foreground text-xs">
				Off while {commandLine.name} is off: they are typed in its box.
			</p>
		{/if}
		<ul class={['grid gap-1.5 text-sm', !commandLine.on && 'opacity-60']}>
			{#each commands as command (command.usage)}
				<li>
					<span class="font-medium break-words">{command.usage}</span>
					<span class="text-muted-foreground block text-xs">{command.description}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if requires.length > 0}
	<section class="grid gap-2" aria-label="Needs">
		{@render heading('Needs')}
		<ul class="grid gap-1 text-sm">
			{#each requires as other (other.name)}
				<li class="flex justify-between gap-2">
					{other.name}
					<span class="text-muted-foreground text-xs">{other.on ? 'On' : 'Off'}</span>
				</li>
			{/each}
		</ul>
		<p class="text-muted-foreground text-xs">This widget is off while any of these is off.</p>
	</section>
{/if}

{#if neededBy.length > 0}
	<section class="grid gap-2" aria-label="Needed by">
		{@render heading('Needed by')}
		<ul class="grid gap-1 text-sm">
			{#each neededBy as other (other.name)}
				<li class="flex justify-between gap-2">
					{other.name}
					<span class="text-muted-foreground text-xs">
						{other.effect === 'off' ? 'Goes off with it' : 'Its commands go quiet'}
					</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}
