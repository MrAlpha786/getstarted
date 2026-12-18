import type { ThemeSetting } from '@/core/schema';
import { storedValue } from '@/platform/storage';

const createTheme = () => {
	const storage = storedValue<ThemeSetting>('userTheme');
	let setting = $state<ThemeSetting>('system');
	let systemPrefersDark: MediaQueryList;

	const resolved = () =>
		setting === 'system' ? (systemPrefersDark.matches ? 'dark' : 'light') : setting;
	const apply = () => (document.documentElement.dataset.theme = resolved());

	return {
		get setting() {
			return setting;
		},
		async load() {
			systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)');
			systemPrefersDark.addEventListener('change', apply);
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
