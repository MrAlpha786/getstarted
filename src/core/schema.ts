import { z } from 'zod/v4';
import { searchEngines } from '@/features/search/engines';

// Extension pages forbid `eval`, which Zod otherwise uses to speed up validation.
z.config({ jitless: true });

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

export const themeSettingSchema = z.enum(['light', 'dark', 'system']);

export const iconShapes = ['none', 'circle', 'squircle', 'rounded', 'square', 'teardrop'] as const;
export const iconSizes = ['small', 'medium', 'large'] as const;

const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Must be a colour like #1a2b3c');

export const paletteSchema = z.object({
	background: color,
	box: color,
	text: color,
	accents: z.tuple([color, color, color, color])
});

export const schemeSchema = z.object({ light: paletteSchema, dark: paletteSchema });

export const userConfigSchema = z.object({
	version: z.string().default(''),
	migrationId: z.number().default(0),
	userName: z.string().min(1, 'Username is required'),
	searchEngine: z.enum(searchEngines.map((engine) => engine.id)),
	customEngines: z
		.array(z.object({ id: z.string(), name: z.string(), url: z.string() }))
		.optional(),
	theme: themeSettingSchema.default('system'),
	colorScheme: z.string().default('classic'),
	customScheme: schemeSchema.optional(),
	iconShape: z.enum(iconShapes).default('none').catch('none'),
	iconSize: z.enum(iconSizes).default('medium').catch('medium'),
	cards: z.array(cardSchema)
});

export type Bookmark = z.infer<typeof bookmarkSchema>;
export type Card = z.infer<typeof cardSchema>;
export type ThemeSetting = z.infer<typeof themeSettingSchema>;
export type Palette = z.infer<typeof paletteSchema>;
export type Scheme = z.infer<typeof schemeSchema>;
export type UserConfig = z.infer<typeof userConfigSchema>;
