import { defineWidget } from '@/features/grid/define';

export default defineWidget({
	id: 'clock',
	name: 'Clock',
	component: () => import('./Clock.svelte'),
	// The world clocks: the page shows up to three, and the applet keeps the rest.
	applet: () => import('./Applet.svelte'),
	settings: () => import('./Settings.svelte'),
	size: { minW: 3, maxW: 16, minH: 2, maxH: 12 },
	// Above the greeting, in the space the page leaves at the top.
	place: ({ column }) => ({ ...column, y: 1, h: 3 }),
	order: 5
});
