<script lang="ts">
	import { untrack } from 'svelte';
	import { findIcon, forgetIcon, knownIcon } from './icons';

	let { url, label }: { url: string; label: string } = $props();

	// The parent keys this component by address, so `url` does not change while it lives.
	const known = untrack(() => knownIcon(url));
	let icon = $state(known.icon);
	let retried = false;

	async function look() {
		icon = await findIcon(untrack(() => url));
	}
	if (known.look) void look();

	function failed() {
		// Offline, the icon is probably fine: keep it for next time.
		const gone = navigator.onLine;
		icon = undefined;
		if (retried || !gone) return;
		retried = true;
		forgetIcon(url);
		void look();
	}
</script>

<!-- The first letter stands in while looking, and for sites without a usable icon. -->
<span class="tile-icon" data-kind={icon ? (icon.full ? 'full' : 'mark') : 'letter'}>
	{#if icon}
		<img src={icon.src} alt="" draggable="false" referrerpolicy="no-referrer" onerror={failed} />
	{:else}
		<span aria-hidden="true">{label.slice(0, 1)}</span>
	{/if}
</span>
