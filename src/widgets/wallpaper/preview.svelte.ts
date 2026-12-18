import type { Wallpaper } from './config';

/** What a slider shows while it is being moved. Saved when let go, as synced storage limits writes. */
export const preview = $state<{ values: Partial<Wallpaper> }>({ values: {} });
