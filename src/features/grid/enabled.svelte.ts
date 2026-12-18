import { userConfig } from '@/core/config.svelte';
import type { UserConfig } from '@/core/schema';

export const isEnabled = (id: string) => userConfig.value.widgets[id]?.enabled !== false;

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
