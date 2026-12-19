import { defineConfig } from '@/core/widget-config';
import { z } from '@/core/zod';
import { sorts } from './list';
import { getTasks, setTasks } from './store';

// Every field falls back by itself, so that one bad value does not lose the rest.
const schema = z.object({
	title: z.string().max(40).catch('To do'),
	addAtTop: z.boolean().catch(false),
	doneLast: z.boolean().catch(true),
	sort: z.enum(sorts.map((sort) => sort.id)).catch('manual')
});

export default defineConfig({
	id: 'todo',
	schema,
	defaults: schema.parse({}),
	read: (stored) => ({ config: schema.parse(stored) }),
	file: {
		get: async () => {
			const tasks = await getTasks();
			return tasks.length > 0 ? tasks : null;
		},
		set: setTasks
	}
});
