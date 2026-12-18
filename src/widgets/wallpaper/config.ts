import { defineConfig } from '@/core/widget-config';
import { z } from '@/core/zod';
import { artworks, patterns } from './drawings';
import { kinds, scales, swatches } from './options';
import { getPicture, setPicture } from './picture';

const ids = <T extends string>(list: readonly { id: T }[]) => list.map((item) => item.id);
const percent = (fallback: number) => z.number().min(0).max(100).catch(fallback);

// Every field falls back by itself, so that one bad value does not lose the rest.
const schema = z.object({
	kind: z.enum(ids(kinds)).catch('none'),
	/** A swatch's id, or a colour of one's own. */
	color: z
		.string()
		.regex(/^(#[0-9a-f]{6}|[a-z]+)$/i)
		.catch(swatches[0]!.id),
	pattern: z.enum(ids(patterns)).catch('dots'),
	art: z.enum(ids(artworks)).catch('hills'),
	scale: z.enum(ids(scales)).catch('medium'),
	/** How strongly a pattern or artwork shows. */
	strength: percent(40),
	/** How much of the theme's page colour lies over a picture, to keep text readable. */
	veil: percent(30),
	/** In pixels. */
	blur: z.number().min(0).max(20).catch(0)
});

export default defineConfig({
	id: 'wallpaper',
	schema,
	defaults: schema.parse({}),
	read: (stored) => ({ config: schema.parse(stored) }),
	file: { get: getPicture, set: setPicture }
});

export type Wallpaper = z.infer<typeof schema>;
