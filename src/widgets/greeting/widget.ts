import { defineWidget } from '@/features/grid/define';

export default defineWidget({
	id: 'greeting',
	name: 'Greeting',
	component: () => import('./Greeting.svelte'),
	settings: () => import('./Settings.svelte'),
	size: { minW: 4, maxW: 16, minH: 2, maxH: 4 },
	// A fifth of the way down the screen.
	place: ({ column }) => ({ ...column, y: 4, h: 2 }),
	order: 10
});
