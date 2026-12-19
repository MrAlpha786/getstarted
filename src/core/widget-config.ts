import type { z } from './zod';

/** Settings as they were found, before anything is known about their shape. */
export type Data = Record<string, unknown>;

/**
 * A widget's own settings, declared in its `config.ts`. The global settings are built from these,
 * so they are saved, synced, exported and imported with everything else.
 */
export interface WidgetConfig<T> {
	/** The widget's folder name. */
	id: string;
	/** Names this widget went by, under which an older export still has its files. */
	aliases?: string[];
	schema: z.ZodType<T>;
	/** What a new install starts with. */
	defaults: T;
	/** Makes stored or imported settings fit the schema, keeping all that can be kept. */
	read?: (stored: Data) => { config: Data; dropped?: number };
	/** For settings older versions kept at the top level: this widget's share of them. */
	legacy?: (settings: Data) => Data;
	/** Something too large for the settings, which an export still carries. */
	file?: {
		get: () => Promise<unknown>;
		/** Gets whatever the file held: check it before keeping it. */
		set: (value: unknown) => Promise<void>;
	};
}

export const defineConfig = <T>(config: WidgetConfig<T>) => config;

export const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : '');

export const isObject = (value: unknown): value is Data =>
	typeof value === 'object' && value !== null && !Array.isArray(value);
