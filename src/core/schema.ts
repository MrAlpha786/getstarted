import { z } from 'zod/v4';
import { searchEngines } from '@/features/search/engines';

// Extension pages forbid `eval`, which Zod otherwise uses to speed up validation.
z.config({ jitless: true });

export const bookmarkSchema = z.object({
	id: z.number(),
	label: z.string().min(1, 'Label is required'),
	url: z.url('Must be a valid URL')
});

export const cardSchema = z.object({
	id: z.number(),
	name: z.string().min(1, 'Card name is required'),
	bookmarks: z.array(bookmarkSchema)
});

export const themeSettingSchema = z.enum(['light', 'dark', 'system']);

export const userConfigSchema = z.object({
	version: z.string().default(''),
	migrationId: z.number().default(0),
	userName: z.string().min(1, 'Username is required'),
	searchEngine: z.enum(searchEngines.map((engine) => engine.id)),
	customEngines: z
		.array(z.object({ id: z.string(), name: z.string(), url: z.string() }))
		.optional(),
	theme: themeSettingSchema.default('system'),
	cards: z.array(cardSchema)
});

export type Bookmark = z.infer<typeof bookmarkSchema>;
export type Card = z.infer<typeof cardSchema>;
export type ThemeSetting = z.infer<typeof themeSettingSchema>;
export type UserConfig = z.infer<typeof userConfigSchema>;
