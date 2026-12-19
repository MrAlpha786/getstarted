import { defineCommands } from '@/features/commandline/define';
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
	order: 50,
	commands: defineCommands([
		// Loaded when first used, as this file is read on every new tab.
		{
			name: 'new',
			description: 'Add a task',
			args: '<text>',
			run: async (args) => (await import('./commands')).add(args)
		},
		{
			name: 'check',
			description: 'Finish a task, by its number',
			args: '<id>',
			run: async (args) => (await import('./commands')).check(args)
		},
		{
			name: 'uncheck',
			description: 'Take a finished task back, by its number',
			args: '<id>',
			run: async (args) => (await import('./commands')).uncheck(args)
		},
		{
			name: 'star',
			description: 'Star a task, or take the star off, by its number',
			args: '<id>',
			run: async (args) => (await import('./commands')).star(args)
		},
		{
			name: 'edit',
			description: 'Change the text of a task, by its number',
			args: '<id> <text>',
			run: async (args) => (await import('./commands')).edit(args)
		},
		{
			name: 'due',
			description: 'Set the due date of a task, or take it away',
			args: '<id> <today|tomorrow|YYYY-MM-DD|none>',
			run: async (args) => (await import('./commands')).due(args)
		},
		{
			name: 'del',
			description: 'Delete a task, by its number',
			args: '<id>',
			run: async (args) => (await import('./commands')).del(args)
		},
		{
			name: 'clear',
			description: 'Delete all finished tasks',
			run: async (args) => (await import('./commands')).clear(args)
		}
	])
});
