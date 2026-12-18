import { userConfig } from '@/core/config.svelte';
import type { UserConfig } from '@/core/schema';

/** Saves some settings straight away. Returns an error message, or '' when it worked. */
export async function saveSettings(changes: Partial<UserConfig>) {
	const current = $state.snapshot(userConfig.value) as UserConfig;
	try {
		await userConfig.save({ ...current, ...changes });
		return '';
	} catch (error) {
		return `Could not save: ${(error as Error).message}`;
	}
}
