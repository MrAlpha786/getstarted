/**
 * Turns settings from any release into the current shape. Used both for what is in storage and for
 * imported files, so anything that was once accepted keeps working.
 *
 * Formats seen so far, none of which may stop loading:
 * - v0.0.x to v0.2.x: no `version` and no `migrationId`
 * - v0.3.0: the same, exported as `{ version, config }`
 * - later 0.3 builds: `version` and `migrationId`
 * - the unreleased `overhaul` branch: `schemaVersion: 1`, otherwise like v0.2
 */
import { widgetConfigs } from '@/widgets/configs';
import { userConfigSchema, type UserConfig } from './schema';
import { isObject, text, type Data } from './widget-config';

interface Migration {
	/** Increasing number; data with a lower `migrationId` gets this migration. */
	id: number;
	/** Gets data in the shape of its own time, before the repairs below. */
	up: (data: Data) => Data;
}

// Settings used to sit at the top level, with every widget's place under `layout`.
function intoWidgets(data: Data): Data {
	if (isObject(data.widgets) || !Array.isArray(data.cards)) return data;

	const { layout, ...rest } = data;
	// Nothing read this, so it must not change the look when an old file is imported.
	delete rest.theme;
	const widgets = Object.fromEntries(
		widgetConfigs.map((spec) => {
			const places = Object.fromEntries(
				(['landscape', 'portrait'] as const).flatMap((orientation) => {
					const saved = isObject(layout) ? layout[orientation] : undefined;
					const rect = isObject(saved)
						? [spec.id, ...(spec.aliases ?? [])].map((id) => saved[id]).find(Boolean)
						: undefined;
					return rect ? [[orientation, rect]] : [];
				})
			);
			return [
				spec.id,
				{
					...(Object.keys(places).length > 0 && { layout: places }),
					config: spec.legacy?.(data)
				}
			];
		})
	);
	return { ...rest, widgets };
}

// The to-do list became the productivity widget: its settings and place move with it.
function productivity(data: Data): Data {
	if (!isObject(data.widgets) || !isObject(data.widgets.todo)) return data;
	const { todo, ...rest } = data.widgets;
	return { ...data, widgets: { ...rest, productivity: rest.productivity ?? todo } };
}

// For changes of shape, such as a renamed field. Append at the end; never edit released ones.
// A new optional field needs no migration: give it a default in the schema.
const migrations: Migration[] = [
	{ id: 30250820, up: (data) => data },
	{ id: 30261218, up: intoWidgets },
	{ id: 30261219, up: productivity }
];

export const latestMigrationId = migrations.at(-1)!.id;

export interface Upgrade {
	config: UserConfig;
	/** The data predates the latest migration. */
	outdated: boolean;
	/** Entries, such as bookmarks without a usable address, that could not be kept. */
	dropped: number;
}

/** Each installed widget's settings, repaired; a widget with none starts with its defaults. */
function readWidgets(stored: Data) {
	let dropped = 0;
	const widgets: Data = { ...stored };
	for (const spec of widgetConfigs) {
		const entry = isObject(stored[spec.id]) ? (stored[spec.id] as Data) : {};
		let config: unknown = structuredClone(spec.defaults);
		if (isObject(entry.config)) {
			const read = spec.read?.(entry.config);
			config = read?.config ?? entry.config;
			dropped += read?.dropped ?? 0;
		}
		widgets[spec.id] = { ...entry, config };
	}
	return { widgets, dropped };
}

/** Returns null when the data is not a settings object at all. */
export function upgradeConfig(input: unknown, appVersion: string): Upgrade | null {
	// Settings have either the widgets, or, before those, the bookmark cards.
	if (!isObject(input) || !(isObject(input.widgets) || Array.isArray(input.cards))) return null;

	const from = typeof input.migrationId === 'number' ? input.migrationId : 0;
	const pending = migrations.filter((migration) => migration.id > from);
	const data = pending.reduce((current, migration) => migration.up(current), input);

	const { widgets, dropped } = readWidgets(data.widgets as Data);
	const result = userConfigSchema.safeParse({
		...data,
		version: pending.length ? appVersion : text(data.version),
		migrationId: Math.max(from, latestMigrationId),
		// The default look was called Gruvbox during development, though only inspired by it.
		colorScheme: text(data.colorScheme).replace(/^gruvbox$/, 'classic') || undefined,
		widgets
	});

	return result.success
		? { config: result.data as UserConfig, outdated: pending.length > 0, dropped }
		: null;
}
