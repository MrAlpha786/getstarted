import { defineWidget } from '@/features/grid/define';

export default defineWidget({
	id: 'wallpaper',
	name: 'Wallpaper',
	background: true,
	component: () => import('./Wallpaper.svelte'),
	settings: () => import('./Settings.svelte'),
	order: 40
});
