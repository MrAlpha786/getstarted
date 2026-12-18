import { defineWidget } from '@/features/grid/define';
import Greeting from './Greeting.svelte';
import Settings from './Settings.svelte';

export default defineWidget({
	id: 'greeting',
	name: 'Greeting',
	component: Greeting,
	settings: Settings,
	size: { minW: 4, maxW: 16, minH: 2, maxH: 4 },
	// A fifth of the way down the screen.
	place: ({ column }) => ({ ...column, y: 4, h: 2 }),
	order: 10
});
