import { defineWidget } from '@/features/grid/define';

export default defineWidget({
	id: 'todo',
	name: 'To-do list',
	component: () => import('./Todo.svelte'),
	settings: () => import('./Settings.svelte'),
	size: { minW: 3, maxW: 12, minH: 4, maxH: 20 },
	// Beside the page's column where the screen is wide enough, and otherwise below it, leaving the
	// last row to the settings button.
	place: ({ cols, column }) => {
		const beside = cols - column.x - column.w;
		return beside >= 3 ? { x: cols - 3, y: 6, w: 3, h: 9 } : { ...column, y: 15, h: 4 };
	},
	order: 50
});
