/*
 * Drawn here rather than shipped as pictures: they weigh a few hundred bytes each, stay sharp on
 * any screen and take their colour from the theme.
 */

/** Repeated across the screen. `size` is the tile's side in pixels. */
export const patterns = [
	{ id: 'dots', name: 'Dots', size: 24, body: '<circle cx="12" cy="12" r="1.8"/>' },
	{ id: 'grid', name: 'Grid', size: 40, body: '<path d="M0 0h40v1H0zM0 0h1v40H0z"/>' },
	{
		id: 'lines',
		name: 'Lines',
		size: 16,
		body: '<path d="M-4 4L4-4M0 16L16 0M12 20L20 12" stroke="black" stroke-width="1.2"/>'
	},
	{
		id: 'cross',
		name: 'Crosses',
		size: 32,
		body: '<path d="M11 15.5h10v1H11zM15.5 11h1v10h-1z"/>'
	},
	{
		id: 'waves',
		name: 'Waves',
		size: 40,
		body: '<path d="M0 20q10-10 20 0t20 0" fill="none" stroke="black" stroke-width="1.4"/>'
	},
	{
		id: 'rings',
		name: 'Rings',
		size: 48,
		body: '<circle cx="24" cy="24" r="14" fill="none" stroke="black" stroke-width="1.4"/>'
	},
	{ id: 'triangles', name: 'Triangles', size: 32, body: '<path d="M16 11l6 10H10z"/>' },
	{
		id: 'zigzag',
		name: 'Zigzag',
		size: 24,
		body: '<path d="M0 16l12-8 12 8" fill="none" stroke="black" stroke-width="1.4"/>'
	}
];

/** One composition over the whole screen, on a 1600×900 sheet. */
export const artworks = [
	{
		id: 'hills',
		name: 'Hills',
		body: '<path opacity=".35" d="M0 640Q300 500 640 620T1600 560V900H0z"/><path opacity=".6" d="M0 760Q420 620 900 750T1600 700V900H0z"/><path d="M0 850Q500 740 1000 840T1600 820V900H0z"/><circle opacity=".5" cx="1240" cy="220" r="80"/>'
	},
	{
		id: 'arcs',
		name: 'Arcs',
		body: '<circle opacity=".25" cy="900" r="620"/><circle opacity=".4" cy="900" r="400"/><circle opacity=".6" cy="900" r="200"/><circle opacity=".25" cx="1600" r="420"/><circle opacity=".45" cx="1600" r="220"/>'
	},
	{
		id: 'blocks',
		name: 'Blocks',
		body: '<path opacity=".5" d="M0 0h200v200H0zM1400 700h200v200h-200z"/><path opacity=".3" d="M200 0h200v200H200zM0 200h200v200H0zM1200 700h200v200h-200zM1400 500h200v200h-200z"/><path opacity=".15" d="M400 0h200v200H400zM200 200h200v200H200zM1000 700h200v200h-200zM1200 500h200v200h-200z"/>'
	},
	{
		id: 'orbits',
		name: 'Orbits',
		body: '<g fill="none" stroke="currentColor" stroke-width="3"><circle cx="1300" cy="200" r="160"/><circle cx="1300" cy="200" r="320"/><circle cx="1300" cy="200" r="500"/><circle cx="1300" cy="200" r="700"/></g><circle cx="1300" cy="200" r="50"/><circle cx="980" cy="200" r="22"/><circle cx="1300" cy="700" r="30"/>'
	}
];

export const patternMask = (body: string, size: number) =>
	`url("data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`
	)}")`;
