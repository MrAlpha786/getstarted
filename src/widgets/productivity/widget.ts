import { defineCommands } from '@/features/commandline/define';
import { defineWidget } from '@/features/grid/define';

export default defineWidget({
	id: 'productivity',
	name: 'Productivity',
	component: () => import('./Productivity.svelte'),
	// The notes in full: a click on the box opens them.
	applet: () => import('./Applet.svelte'),
	appletStyle: 'app',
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
			name: 'todo',
			description: 'Add a to-do',
			args: '<text>',
			run: async (args) => (await import('./commands')).add(args)
		},
		{
			name: 'note',
			description: 'Add a note, to write in later',
			args: '<title>',
			run: async (args) => (await import('./commands')).note(args)
		},
		{
			name: 'check',
			description: 'Finish a to-do, by its number',
			args: '<id>',
			run: async (args) => (await import('./commands')).check(args)
		},
		{
			name: 'uncheck',
			description: 'Take a finished to-do back, by its number',
			args: '<id>',
			run: async (args) => (await import('./commands')).uncheck(args)
		},
		{
			name: 'del',
			description: 'Delete a to-do, by its number',
			args: '<id>',
			run: async (args) => (await import('./commands')).del(args)
		},
		{
			name: 'clear',
			description: 'Delete all finished to-dos',
			run: async (args) => (await import('./commands')).clear(args)
		}
	])
});
