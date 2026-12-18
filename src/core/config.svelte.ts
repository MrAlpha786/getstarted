import { storedValue } from '@/platform/storage';
import defaultConfig from './defaults';
import { upgradeConfig } from './migrations';
import type { UserConfig } from './schema';

const createState = () => {
	const storage = storedValue<UserConfig>('userConfig');
	let current = $state<UserConfig>(structuredClone(defaultConfig));

	const apply = (config: UserConfig) => {
		current = { ...structuredClone(defaultConfig), ...config };
	};

	const upgrade = (stored: unknown) => upgradeConfig(stored, defaultConfig.version);

	return {
		/** The saved settings. Edit a copy and pass it to `save`. */
		get value() {
			return current;
		},
		async load() {
			storage.watch((value) => {
				const upgraded = upgrade(value);
				if (upgraded) apply(upgraded.config);
			});
			// Settings that cannot be read at all stay in storage untouched.
			const upgraded = upgrade(await storage.get());
			if (!upgraded) return;
			apply(upgraded.config);
			// Write the new format back, but never over data that could not all be kept.
			if (upgraded.outdated && upgraded.dropped === 0) {
				await storage.set(upgraded.config).catch(() => {});
			}
		},
		/** Rejects, leaving the settings unchanged, if the browser refuses to store them. */
		async save(config: UserConfig) {
			await storage.set(config);
			apply(config);
		}
	};
};

export const userConfig = createState();
