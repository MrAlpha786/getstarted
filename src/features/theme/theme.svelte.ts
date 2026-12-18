import type { ThemeSetting } from '@/core/schema';
import { storedValue } from '@/platform/storage';

const createTheme = () => {
	const storage = storedValue<ThemeSetting>('userTheme');
	let setting = $state<ThemeSetting>('system');
	let systemDark = $state(false);

	const resolved = () => (setting === 'system' ? (systemDark ? 'dark' : 'light') : setting);
	const apply = () => (document.documentElement.dataset.theme = resolved());

	return {
		get setting() {
			return setting;
		},
		/** The theme actually showing. */
		get resolved() {
			return resolved();
		},
		async load() {
			const query = window.matchMedia('(prefers-color-scheme: dark)');
			systemDark = query.matches;
			query.addEventListener('change', () => {
				systemDark = query.matches;
				apply();
			});
			storage.watch((value) => {
				setting = value;
				apply();
			});
			setting = (await storage.get()) ?? 'system';
			apply();
		},
		set(value: ThemeSetting) {
			setting = value;
			apply();
			void storage.set(value);
		},
		toggle() {
			this.set(resolved() === 'light' ? 'dark' : 'light');
		}
	};
};

export const theme = createTheme();
