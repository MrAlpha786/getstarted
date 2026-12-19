<script lang="ts">
	import Maximize2 from '@lucide/svelte/icons/maximize-2';
	import { openApplet } from './applet.svelte';

	/** The small corner button that tells the user a widget has more to it, and is the way in by keyboard. */
	let {
		id,
		label,
		class: className = ''
	}: { id: string; label: string; class?: string } = $props();
</script>

<button
	type="button"
	class={[
		'text-muted-foreground/70 hover:text-foreground focus-visible:text-foreground cursor-pointer rounded p-1.5 transition-colors',
		className
	]}
	aria-label={label}
	title={label}
	onclick={() => openApplet(id)}
>
	<Maximize2 class="size-3.5" />
</button>
