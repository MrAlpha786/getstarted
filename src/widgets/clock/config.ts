import { defineConfig } from '@/core/widget-config';
import { z } from '@/core/zod';
import { faces, fonts, hourFormats } from './options';
import { MOST_ON_PAGE, MOST_ZONES, validZones } from './zones';

const ids = <T extends string>(list: readonly { id: T }[]) => list.map((item) => item.id);

// Every field falls back by itself, so that one bad value does not lose the rest.
const schema = z.object({
	face: z.enum(ids(faces)).catch('digital'),
	font: z.enum(ids(fonts)).catch('sans'),
	hours: z.enum(ids(hourFormats)).catch('auto'),
	seconds: z.boolean().catch(false),
	date: z.boolean().catch(true),
	/** How many clocks the page shows, the local one included. More are kept in the applet. */
	shown: z.number().int().min(1).max(MOST_ON_PAGE).catch(1),
	/** The world clocks, as time zone names, in the order the page takes them. */
	zones: z.array(z.string()).max(MOST_ZONES).catch([])
});

export default defineConfig({
	id: 'clock',
	schema,
	defaults: schema.parse({}),
	read: (stored) => ({ config: schema.parse({ ...stored, zones: validZones(stored.zones) }) })
});

export type Clock = z.infer<typeof schema>;
