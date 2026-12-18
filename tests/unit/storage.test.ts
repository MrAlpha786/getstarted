import { describe, expect, it, vi } from 'vitest';
import { getStorageAPI } from '$lib/utils/storage';

type Listener = (changes: object, area: string) => void;

describe('storage backends', () => {
	it('uses localStorage on a normal web page', async () => {
		const storage = getStorageAPI<{ a: number }>('web');
		expect(await storage.get('web')).toBeNull();
		await storage.set('web', { a: 1 });
		expect(await storage.get('web')).toEqual({ a: 1 });
	});

	it('uses chrome.storage.sync inside a Chrome extension', async () => {
		const data: Record<string, unknown> = {};
		let listener: Listener = () => {};
		vi.stubGlobal('chrome', {
			runtime: { id: 'test' },
			storage: {
				sync: {
					get: (keys: string[], cb: (r: object) => void) => cb({ [keys[0]]: data[keys[0]] }),
					set: (items: object, cb: () => void) => (Object.assign(data, items), cb())
				},
				onChanged: { addListener: (l: Listener) => (listener = l) }
			}
		});

		const storage = getStorageAPI<string>('k');
		await storage.set('k', 'v');
		expect(await storage.get('k')).toBe('v');

		const onChange = vi.fn();
		storage.onChanged(onChange);
		listener({ k: { newValue: 'new' } }, 'sync');
		listener({ k: { newValue: 'ignored' } }, 'local');
		expect(onChange).toHaveBeenCalledExactlyOnceWith('new', null);
	});

	it('uses browser.storage.sync inside a Firefox extension', async () => {
		const data: Record<string, unknown> = {};
		vi.stubGlobal('browser', {
			runtime: {},
			storage: {
				sync: {
					get: async (key: string) => ({ [key]: data[key] }),
					set: async (items: object) => void Object.assign(data, items)
				},
				onChanged: { addListener: () => {} }
			}
		});

		const storage = getStorageAPI<string>('k');
		expect(await storage.get('k')).toBeNull();
		await storage.set('k', 'v');
		expect(data.k).toBe('v');
	});
});
