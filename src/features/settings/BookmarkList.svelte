<script lang="ts">
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { flip } from 'svelte/animate';
	import type { ClassValue } from 'svelte/elements';
	import { dragHandle, dragHandleZone } from 'svelte-dnd-action';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import type { Bookmark } from '@/core/schema';
	import type { FieldErrors } from './validation';

	let {
		items = $bindable(),
		errors,
		errorPath,
		class: className = ''
	}: { items: Bookmark[]; errors: FieldErrors; errorPath: string; class?: ClassValue } = $props();

	const flipDurationMs = 100;

	function handleSort(event: CustomEvent<{ items: Bookmark[] }>) {
		items = event.detail.items;
	}

	// Known issue: reordering with the keyboard does not work yet.
</script>

<div
	class={className}
	use:dragHandleZone={{ items, flipDurationMs, delayTouchStart: 300 }}
	onconsider={handleSort}
	onfinalize={handleSort}
>
	{#each items as item, i (item.id)}
		<div
			animate:flip={{ duration: flipDurationMs }}
			class="bg-base-100 flex items-center rounded-lg border p-1 shadow-sm"
		>
			<!-- Drag Handle -->
			<button type="button" use:dragHandle aria-label="drag-handle for {item.label}" class="p-2">
				<GripVertical class="size-4" />
			</button>

			<!-- Inputs -->
			<div class="flex w-full items-start justify-stretch gap-1 max-sm:flex-col">
				<!-- Label -->
				<div class="grid w-full gap-2 sm:w-1/3">
					<Input
						name="bookmark-label"
						class="bg-base-200 mr-2 h-8"
						bind:value={item.label}
						aria-label="Bookmark name"
						aria-invalid={!!errors[`${errorPath}.${i}.label`]}
					/>
					{#if errors[`${errorPath}.${i}.label`]}
						<p class="text-sm text-red-500">{errors[`${errorPath}.${i}.label`]}</p>
					{/if}
				</div>

				<!-- URL -->
				<div class="grid w-full gap-2 sm:w-2/3">
					<Input
						name="bookmark-url"
						class="bg-base-200 h-8 "
						bind:value={item.url}
						aria-label="Bookmark URL"
						aria-invalid={!!errors[`${errorPath}.${i}.url`]}
					/>
					{#if errors[`${errorPath}.${i}.url`]}
						<p class="text-sm text-red-500">{errors[`${errorPath}.${i}.url`]}</p>
					{/if}
				</div>
			</div>

			<!-- Delete Button -->
			<Button
				variant="ghost"
				size="sm"
				aria-label="Delete {item.label}"
				onclick={() => {
					items = items.filter((other) => other.id !== item.id);
				}}
			>
				<Trash2 />
			</Button>
		</div>
	{/each}
</div>
