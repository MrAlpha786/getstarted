/** Flat colours, each with a shade for the light theme and one for the dark. */
export const swatches = [
	{ id: 'sand', name: 'Sand', light: '#e9e2d3', dark: '#15130e' },
	{ id: 'sage', name: 'Sage', light: '#dce6d7', dark: '#0e150f' },
	{ id: 'sky', name: 'Sky', light: '#d8e4ed', dark: '#0b121a' },
	{ id: 'clay', name: 'Clay', light: '#eddbd2', dark: '#180f0b' },
	{ id: 'rose', name: 'Rose', light: '#eddadd', dark: '#170e10' },
	{ id: 'stone', name: 'Stone', light: '#d9d9d5', dark: '#1a1a1c' }
];

export const kinds = [
	{ id: 'none', name: 'None' },
	{ id: 'color', name: 'Color' },
	{ id: 'pattern', name: 'Pattern' },
	{ id: 'art', name: 'Art' },
	{ id: 'image', name: 'Image' }
] as const;

export const scales = [
	{ id: 'small', name: 'Small', factor: 0.7 },
	{ id: 'medium', name: 'Medium', factor: 1 },
	{ id: 'large', name: 'Large', factor: 1.8 }
] as const;
