import type { Palette, Scheme } from '@/core/schema';

/** background, box, text, then one accent per bookmark card. */
const palette = (colors: string): Palette => {
	const [background, box, text, a, b, c, d] = colors.split(' ').map((hex) => `#${hex}`);
	return { background: background!, box: box!, text: text!, accents: [a!, b!, c!, d!] };
};

const scheme = (id: string, name: string, light: string, dark: string) => ({
	id,
	name,
	light: palette(light),
	dark: palette(dark)
});

// prettier-ignore
export const schemes: ({ id: string; name: string } & Scheme)[] = [
	scheme('gruvbox', 'Gruvbox',
		'ffffff ffffff 111111 cc241d 98971a d79921 458488',
		'111111 1c1c1c ffffff cc241d 98971a d79921 458488'),
	scheme('mono', 'Mono',
		'ffffff ffffff 111111 222222 444444 666666 888888',
		'0d0d0d 181818 f5f5f5 e5e5e5 c4c4c4 a3a3a3 858585'),
	scheme('nord', 'Nord',
		'eceff4 ffffff 2e3440 bf616a 6a8c55 b58330 5e81ac',
		'2e3440 3b4252 eceff4 bf616a a3be8c ebcb8b 81a1c1'),
	scheme('solarized', 'Solarized',
		'fdf6e3 ffffff 073642 dc322f 859900 b58900 268bd2',
		'002b36 073642 eee8d5 dc322f 859900 b58900 268bd2'),
	scheme('everforest', 'Everforest',
		'f3ead3 fffbef 4f5b62 d9534f 6f8f00 c08000 2e86ab',
		'2d353b 343f44 d3c6aa e67e80 a7c080 dbbc7f 7fbbb3'),
	scheme('github', 'GitHub',
		'f6f8fa ffffff 1f2328 cf222e 1a7f37 9a6700 0969da',
		'0d1117 161b22 e6edf3 ff7b72 3fb950 d29922 58a6ff'),
	scheme('one', 'One',
		'fafafa ffffff 383a42 e45649 50a14f c18401 4078f2',
		'21252b 282c34 d7dae0 e06c75 98c379 e5c07b 61afef'),
	scheme('monokai', 'Monokai',
		'faf8f5 ffffff 2d2a2e e14775 4d8f1f cc7a00 0b84a5',
		'221f22 2d2a2e fcfcfa ff6188 a9dc76 ffd866 78dce8'),
	scheme('ayu', 'Ayu',
		'f8f9fa ffffff 5c6166 e65050 6c9a00 d9891a 2a8fd6',
		'0b0e14 131721 bfbdb6 f07178 aad94c ffb454 59c2ff'),
	scheme('kanagawa', 'Kanagawa',
		'f2ecbc fffdf0 454560 c84053 6f894e b35b00 4d699b',
		'1f1f28 2a2a37 dcd7ba e46876 98bb6c e6c384 7e9cd8'),
	scheme('material', 'Material',
		'f5f5f5 ffffff 263238 d32f2f 388e3c ef6c00 1976d2',
		'121212 1e1e1e eeeeee ef9a9a a5d6a7 ffcc80 90caf9'),
	scheme('flexoki', 'Flexoki',
		'fffcf0 ffffff 100f0f af3029 66800b ad8301 205ea6',
		'100f0f 1c1b1a cecdc3 d14d41 879a39 d0a215 4385be')
];

export const DEFAULT_SCHEME = 'gruvbox';

/** The colours in use: a built-in scheme, or the user's own. */
export function activeScheme(colorScheme: string, custom?: Scheme): Scheme {
	if (colorScheme === 'custom' && custom) return custom;
	return schemes.find((s) => s.id === colorScheme) ?? schemes[0]!;
}

/** Text colour to put on an accent: dark on pale colours, white otherwise. */
export function textOn(hex: string) {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! > 0.45 ? '#111111' : '#ffffff';
}

const variables = ({ background, box, text, accents }: Palette) =>
	[
		`--base-100:${background}`,
		`--box:${box}`,
		`--base-content:${text}`,
		...accents.flatMap((hex, i) => [`--tab${i + 1}:${hex}`, `--on-tab${i + 1}:${textOn(hex)}`])
	].join(';');

export const schemeCss = ({ light, dark }: Scheme) =>
	`:root{${variables(light)}}:root[data-theme='dark']{${variables(dark)}}`;
