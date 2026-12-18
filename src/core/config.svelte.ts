import { storedValue } from '@/platform/storage';
import defaultConfig from './defaults';
import { migrate, needsMigration } from './migrations';
import type { UserConfig } from './schema';

const createState = () => {
	const storage = storedValue<UserConfig>('userConfig');
	let current = $state<UserConfig>(structuredClone(defaultConfig));

	const apply = (config: UserConfig) => {
		current = { ...structuredClone(defaultConfig), ...config };
	};

	return {
		/** The saved settings. Edit a copy and pass it to `save`. */
		get value() {
			return current;
		},
		async load() {
			storage.watch(apply);
			const stored = await storage.get();
			if (!stored) return;
			if (needsMigration(stored)) await this.save(migrate(stored, defaultConfig.version));
			else apply(stored);
		},
		/** Rejects, leaving the settings unchanged, if the browser refuses to store them. */
		async save(config: UserConfig) {
			await storage.set(config);
			apply(config);
		}
	};
};

export const userConfig = createState();
