import { defineConfig, text } from '@/core/widget-config';
import { z } from '@/core/zod';
import { searchEngines } from './engines';

export default defineConfig({
	id: 'search',
	schema: z.object({
		engine: z.enum(searchEngines.map((engine) => engine.id)),
		customEngines: z
			.array(z.object({ id: z.string(), name: z.string(), url: z.string() }))
			.optional()
	}),
	defaults: { engine: 'google' },
	read: ({ engine, customEngines }) => {
		const id = text(engine).toLowerCase();
		return {
			config: {
				engine: searchEngines.some((e) => e.id === id) ? id : searchEngines[0]!.id,
				customEngines: Array.isArray(customEngines) ? customEngines : undefined
			}
		};
	},
	legacy: (settings) => ({
		engine: settings.searchEngine,
		customEngines: settings.customEngines
	})
});
