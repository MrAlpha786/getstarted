import { beforeEach, describe, expect, it, vi } from 'vitest';

// The extension API is looked up when the module loads, so load it after stubbing.
const load = async <T>(key: string) => (await import('@/platform/storage')).storedValue<T>(key);

type Listener = (changes: object, area: string) => void;

describe('storage backends', () => {
	beforeEach(() => vi.resetModules());

	it('uses localStorage on a normal web page', async () => {
		const storage = await load<{ a: number }>('web');
		expect(await storage.get()).toBeNull();
		await storage.set({ a: 1 });
		expect(await storage.get()).toEqual({ a: 1 });
	});

	it('uses chrome.storage.sync inside a Chrome extension', async () => {
		const data: Record<string, unknown> = {};
		let listener: Listener = () => {};
		vi.stubGlobal('chrome', {
			runtime: { id: 'test' },
			storage: {
				sync: {
					get: async (key: string) => ({ [key]: data[key] }),
					set: async (items: object) => void Object.assign(data, items)
				},
				onChanged: { addListener: (l: Listener) => (listener = l) }
			}
		});

		const storage = await load<string>('k');
		await storage.set('v');
		expect(await storage.get()).toBe('v');

		const onChange = vi.fn();
		storage.watch(onChange);
		listener({ k: { newValue: 'new' } }, 'sync');
		listener({ k: { newValue: 'ignored' } }, 'local');
		expect(onChange).toHaveBeenCalledExactlyOnceWith('new');
	});

	it('uses browser.storage.sync inside a Firefox extension', async () => {
		const data: Record<string, unknown> = {};
		vi.stubGlobal('browser', {
			runtime: { id: 'test' },
			storage: {
				sync: {
					get: async (key: string) => ({ [key]: data[key] }),
					set: async (items: object) => void Object.assign(data, items)
				},
				onChanged: { addListener: () => {} }
			}
		});

		const storage = await load<string>('k');
		expect(await storage.get()).toBeNull();
		await storage.set('v');
		expect(data.k).toBe('v');
	});
});
