<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { getWidgets } from '@/features/grid/context';
	import { applet, returnFocus } from './applet.svelte';

	const widgets = getWidgets();
	const widget = $derived(widgets.find((other) => other.id === applet.widget && other.applet));
	const app = $derived(widget?.appletStyle === 'app');
</script>

<!-- One dialog for every widget's applet, loaded the first time one is opened. -->
<Dialog.Root
	bind:open={
		() => !!widget,
		(open) => {
			if (!open) applet.widget = null;
		}
	}
>
	<Dialog.Content
		class={[
			'flex flex-col gap-0 p-0',
			app ? 'h-[min(44rem,92dvh)] sm:max-w-4xl' : 'h-[min(42rem,88dvh)] sm:max-w-2xl'
		]}
		data-applet={widget?.id}
		onCloseAutoFocus={(event) => {
			event.preventDefault();
			returnFocus();
		}}
	>
		{#if widget?.applet}
			{#if app}
				<Dialog.Title class="sr-only">{widget.name}</Dialog.Title>
				<Dialog.Description class="sr-only">{widget.name} in full.</Dialog.Description>
				<div class="min-h-0 flex-1 overflow-hidden rounded-[inherit]">
					{#await widget.applet() then { default: Applet }}
						<Applet id={widget.id} detail={applet.detail} />
					{/await}
				</div>
			{:else}
				<Dialog.Header class="shrink-0 px-5 pt-4 pr-12 pb-3 text-left">
					<Dialog.Title>{widget.name}</Dialog.Title>
					<Dialog.Description class="sr-only">{widget.name} in full.</Dialog.Description>
				</Dialog.Header>
				<div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
					{#await widget.applet() then { default: Applet }}
						<Applet id={widget.id} detail={applet.detail} />
					{/await}
				</div>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>
