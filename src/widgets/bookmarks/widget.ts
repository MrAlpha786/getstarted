import { defineCommands } from '@/features/commandline/define';
import { defineWidget } from '@/features/grid/define';

/** Room for two rows of icons and the page dots, in pixels. */
const ICONS = 200;

export default defineWidget({
	id: 'bookmarks',
	name: 'Bookmarks',
	// The remembered icons come first, so that letters do not flash before them.
	component: async () => {
		const [component] = await Promise.all([
			import('./Bookmarks.svelte'),
			import('./icons').then((icons) => icons.loadIcons())
		]);
		return component;
	},
	settings: () => import('./Settings.svelte'),
	size: { minW: 4, maxW: 16, minH: 3, maxH: 14 },
	// Short screens have small cells, so the icons need more of them.
	place: ({ column, cell }) => ({
		...column,
		y: 9,
		h: cell.height > 0 ? Math.min(Math.max(Math.ceil(ICONS / cell.height), 3), 11) : 9
	}),
	order: 30,
	commands: defineCommands([
		{
			name: 'add',
			description: 'Add a bookmark at the end',
			args: '<url> [name]',
			run: async (args) => (await import('./commands')).add(args)
		},
		{
			name: 'open',
			description: 'Go to a bookmark, by its name',
			args: '<name>',
			run: async (args) => (await import('./commands')).open(args)
		},
		{
			name: 'del',
			description: 'Delete a bookmark, by its name',
			args: '<name>',
			run: async (args) => (await import('./commands')).del(args)
		}
	])
});
