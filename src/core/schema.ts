import { widgetConfigs } from '@/widgets/configs';
import { z } from './zod';

export const themeSettingSchema = z.enum(['light', 'dark', 'system']);

const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Must be a colour like #1a2b3c');

export const paletteSchema = z.object({
	background: color,
	box: color,
	text: color,
	accents: z.tuple([color, color, color, color])
});

export const schemeSchema = z.object({ light: paletteSchema, dark: paletteSchema });

/** A widget's place, in cells of the screen's grid. */
export const rectSchema = z.object({
	x: z.number().int(),
	y: z.number().int(),
	w: z.number().int(),
	h: z.number().int()
});

/** Where a widget was arranged. A broken place is dropped rather than the settings. */
export const layoutSchema = z.object({
	landscape: rectSchema.optional(),
	portrait: rectSchema.optional()
});

const widgetEntry = (config: z.ZodType) =>
	z.object({
		/** Only stored once switched off. */
		enabled: z.boolean().optional().catch(undefined),
		layout: layoutSchema.optional().catch(undefined),
		config
	});

/** One entry per widget. Entries of widgets that are not installed are kept as they are. */
const widgetsSchema = z
	.object(Object.fromEntries(widgetConfigs.map(({ id, schema }) => [id, widgetEntry(schema)])))
	.catchall(widgetEntry(z.unknown()));

export const userConfigSchema = z.object({
	version: z.string().default(''),
	migrationId: z.number().default(0),
	/** Light or dark, as written into an exported file. In use, it is stored on its own. */
	theme: themeSettingSchema.optional().catch(undefined),
	colorScheme: z.string().default('classic'),
	customScheme: schemeSchema.optional(),
	widgets: widgetsSchema
});

export type Rect = z.infer<typeof rectSchema>;
export type Layout = z.infer<typeof layoutSchema>;
export type Orientation = keyof Layout;
export type WidgetEntry = { enabled?: boolean; layout?: Layout; config?: unknown };
export type ThemeSetting = z.infer<typeof themeSettingSchema>;
export type Palette = z.infer<typeof paletteSchema>;
export type Scheme = z.infer<typeof schemeSchema>;
export type UserConfig = Omit<z.infer<typeof userConfigSchema>, 'widgets'> & {
	widgets: Record<string, WidgetEntry>;
};
