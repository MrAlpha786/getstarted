import { defineConfig, text } from '@/core/widget-config';
import { z } from '@/core/zod';

export default defineConfig({
	id: 'greeting',
	schema: z.object({ name: z.string().min(1, 'Username is required') }),
	defaults: { name: 'Faizan' },
	read: (stored) => ({ config: { name: text(stored.name) || 'User' } }),
	legacy: (settings) => ({ name: settings.userName })
});
