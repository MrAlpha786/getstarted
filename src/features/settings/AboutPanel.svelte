<script lang="ts">
	import AtSign from '@lucide/svelte/icons/at-sign';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Globe from '@lucide/svelte/icons/globe';
	import * as Collapsible from '$lib/components/ui/collapsible';
	import support_me from '@/assets/images/support_me_on_kofi_dark.webp';
	import Twitter from '@/components/icons/Twitter.svelte';
	import license from '../../../LICENSE?raw';

	const version = import.meta.env.APP_VERSION;

	const links = [
		{ icon: Globe, text: 'mfaizan.com', href: 'https://mfaizan.com' },
		{ icon: Twitter, text: '@mfaizanx', href: 'https://x.com/mfaizanx' },
		{ icon: AtSign, text: 'findme@mfaizan.com', href: 'mailto:findme@mfaizan.com' }
	];
</script>

<div class="grid gap-5 text-sm">
	<header class="flex items-center gap-4">
		<img src="./icon/android-chrome-192x192.png" alt="" class="size-16 rounded-2xl" />
		<div>
			<h3 class="font-logo text-2xl">GetStarted</h3>
			<p class="text-muted-foreground">Version {version}</p>
		</div>
	</header>

	<p>
		A fast, minimal startpage by Muhammad Faizan. Your data stays in your browser and syncs through
		its own sync: no accounts, no tracking, no ads.
	</p>

	<ul class="divide-y rounded-xl border">
		{#each links as link (link.href)}
			<li>
				<a class="hover:bg-muted flex items-center gap-3 px-4 py-2.5" href={link.href}>
					<link.icon class="text-muted-foreground size-4" />
					{link.text}
				</a>
			</li>
		{/each}
	</ul>

	<a
		href="https://ko-fi.com/mfaizanx/tip"
		target="_blank"
		rel="noreferrer"
		class="justify-self-start"
	>
		<img src={support_me} alt="Support me on Ko-fi" class="h-9" />
	</a>

	<Collapsible.Root>
		<Collapsible.Trigger
			class="text-muted-foreground inline-flex cursor-pointer items-center gap-1"
		>
			MIT License <ChevronDown class="size-4" />
		</Collapsible.Trigger>
		<Collapsible.Content>
			<pre
				class="bg-muted mt-2 max-h-48 overflow-auto rounded-lg p-3 text-xs whitespace-pre-wrap">{license}</pre>
		</Collapsible.Content>
	</Collapsible.Root>
</div>
