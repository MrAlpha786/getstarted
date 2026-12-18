import { defineConfig } from '@/core/widget-config';
import { z } from '@/core/zod';
import { faces, fonts, hourFormats } from './options';

const ids = <T extends string>(list: readonly { id: T }[]) => list.map((item) => item.id);

// Every field falls back by itself, so that one bad value does not lose the rest.
const schema = z.object({
	face: z.enum(ids(faces)).catch('digital'),
	font: z.enum(ids(fonts)).catch('sans'),
	hours: z.enum(ids(hourFormats)).catch('auto'),
	seconds: z.boolean().catch(false),
	date: z.boolean().catch(true)
});

export default defineConfig({
	id: 'clock',
	schema,
	defaults: schema.parse({}),
	read: (stored) => ({ config: schema.parse(stored) })
});

export type Clock = z.infer<typeof schema>;
