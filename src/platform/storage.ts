import { browser } from 'wxt/browser';

/** One persisted value. Synced between devices in the extension, local on the web. */
export interface StoredValue<T> {
	get(): Promise<T | null>;
	set(value: T): Promise<void>;
	/** Calls back when the value is changed elsewhere, such as in another tab or device. */
	watch(callback: (value: T) => void): void;
}

const isExtension = () => !!browser?.runtime?.id;

// Keys and formats are part of users' saved data: changing them loses their settings.
export function storedValue<T>(key: string): StoredValue<T> {
	if (isExtension()) {
		return {
			get: async () => ((await browser.storage.sync.get(key))[key] as T | undefined) ?? null,
			set: (value) => browser.storage.sync.set({ [key]: value }),
			watch: (callback) =>
				browser.storage.onChanged.addListener((changes, area) => {
					const value = changes[key]?.newValue as T | undefined;
					if (area === 'sync' && value !== undefined) callback(value);
				})
		};
	}

	return {
		get: async () => {
			const raw = localStorage.getItem(key);
			return raw ? (JSON.parse(raw) as T) : null;
		},
		set: async (value) => localStorage.setItem(key, JSON.stringify(value)),
		watch: (callback) =>
			window.addEventListener('storage', (event) => {
				if (event.key === key && event.newValue) callback(JSON.parse(event.newValue) as T);
			})
	};
}

/**
 * For what is too large to sync, such as pictures. Kept on this device only: in the extension's own
 * storage, or in localStorage on the web.
 */
export function localValue<T>(key: string) {
	if (isExtension()) {
		// Where earlier builds kept it.
		localStorage.removeItem(key);
		return {
			get: async () => ((await browser.storage.local.get(key))[key] as T | undefined) ?? null,
			set: async (value: T) => browser.storage.local.set({ [key]: value }),
			remove: async () => browser.storage.local.remove(key)
		};
	}

	return {
		get: async () => JSON.parse(localStorage.getItem(key) ?? 'null') as T | null,
		set: async (value: T) => localStorage.setItem(key, JSON.stringify(value)),
		remove: async () => localStorage.removeItem(key)
	};
}
