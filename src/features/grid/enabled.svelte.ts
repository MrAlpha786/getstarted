import { userConfig } from '@/core/config.svelte';
import type { UserConfig } from '@/core/schema';

export const isEnabled = (id: string) => userConfig.value.widgets[id]?.enabled !== false;

interface Dependent {
	id: string;
	requires?: string[];
}

/**
 * Whether the widget is on, and so is everything it requires, however far back. A widget that
 * needs one that is not installed, or that needs itself through others, is off.
 */
export function isActive(id: string, widgets: Dependent[], path: string[] = []): boolean {
	const widget = widgets.find((other) => other.id === id);
	if (!widget || path.includes(id) || !isEnabled(id)) return false;
	return (widget.requires ?? []).every((required) => isActive(required, widgets, [...path, id]));
}

/** Keeps the widget's place and settings for when it returns. Returns an error message, or ''. */
export async function setEnabled(id: string, enabled: boolean) {
	const config = $state.snapshot(userConfig.value) as UserConfig;
	const entry = { ...config.widgets[id], enabled };
	if (enabled) delete (entry as { enabled?: boolean }).enabled;
	config.widgets[id] = entry;
	try {
		await userConfig.save(config);
		return '';
	} catch (error) {
		return `Could not save: ${(error as Error).message}`;
	}
}
