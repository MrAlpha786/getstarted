export const faces = [
	{ id: 'digital', name: 'Digital' },
	{ id: 'stacked', name: 'Stacked' },
	{ id: 'flip', name: 'Flip' },
	{ id: 'analog', name: 'Analog' },
	{ id: 'words', name: 'Words' }
] as const;

/** `width` is about how wide a digit is, as a share of the font size: text is sized to fit. */
export const fonts = [
	{ id: 'sans', name: 'Sans', family: "'Roboto', sans-serif", width: 0.58 },
	{ id: 'condensed', name: 'Tall', family: "'Bebas Neue', sans-serif", width: 0.42 },
	{ id: 'serif', name: 'Serif', family: "'Playfair Display', serif", width: 0.6 },
	{ id: 'mono', name: 'Mono', family: "'JetBrains Mono', monospace", width: 0.62 },
	{ id: 'tech', name: 'Tech', family: "'Orbitron', sans-serif", width: 0.8 },
	{ id: 'script', name: 'Script', family: "'Leckerli One', cursive", width: 0.62 }
] as const;

export const hourFormats = [
	{ id: 'auto', name: 'Auto' },
	{ id: '12', name: '12 h' },
	{ id: '24', name: '24 h' }
] as const;
