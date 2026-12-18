import { z } from '@/core/zod';

export const bookmarkSchema = z.object({
	id: z.number(),
	label: z.string().min(1, 'Label is required'),
	url: z.url('Must be a valid URL'),
	/** Place in the grid. Bookmarks without one follow, in the order they are stored. */
	position: z.number().optional().catch(undefined)
});

export const cardSchema = z.object({
	id: z.number(),
	name: z.string().min(1, 'Card name is required'),
	bookmarks: z.array(bookmarkSchema)
});

export const iconShapes = ['none', 'circle', 'squircle', 'rounded', 'square', 'teardrop'] as const;
export const iconSizes = ['small', 'medium', 'large'] as const;

export type Bookmark = z.infer<typeof bookmarkSchema>;
export type Card = z.infer<typeof cardSchema>;
