import type { Palette, Scheme } from '@/core/schema';

/** background, box, text, then four accents: stored with custom schemes, though not shown now. */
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
	scheme('classic', 'Classic',
		'eeeeee ffffff 111111 cc241d 98971a d79921 458488',
		'111111 272727 ffffff cc241d 98971a d79921 458488'),
	scheme('gruvbox-original', 'Gruvbox',
		'ebdbb2 fbf1c7 3c3836 cc241d 98971a d79921 458488',
		'1d2021 3c3836 ebdbb2 cc241d 98971a d79921 458488'),
	scheme('mono', 'Mono',
		'eeeeee ffffff 111111 222222 444444 666666 888888',
		'0d0d0d 242424 f5f5f5 e5e5e5 c4c4c4 a3a3a3 858585'),
	scheme('nord', 'Nord',
		'eceff4 ffffff 2e3440 bf616a 6a8c55 b58330 5e81ac',
		'2e3440 3c4353 eceff4 bf616a a3be8c ebcb8b 81a1c1'),
	scheme('solarized', 'Solarized',
		'f5eedc ffffff 073642 dc322f 859900 b58900 268bd2',
		'002b36 0e3c48 eee8d5 dc322f 859900 b58900 268bd2'),
	scheme('everforest', 'Everforest',
		'f3ead3 fffbef 4f5b62 d9534f 6f8f00 c08000 2e86ab',
		'2d353b 3a454a d3c6aa e67e80 a7c080 dbbc7f 7fbbb3'),
	scheme('github', 'GitHub',
		'edeff1 ffffff 1f2328 cf222e 1a7f37 9a6700 0969da',
		'0d1117 22272d e6edf3 ff7b72 3fb950 d29922 58a6ff'),
	scheme('one', 'One',
		'eeeeee ffffff 383a42 e45649 50a14f c18401 4078f2',
		'21252b 31353d d7dae0 e06c75 98c379 e5c07b 61afef'),
	scheme('monokai', 'Monokai',
		'f0eeeb ffffff 2d2a2e e14775 4d8f1f cc7a00 0b84a5',
		'221f22 333034 fcfcfa ff6188 a9dc76 ffd866 78dce8'),
	scheme('ayu', 'Ayu',
		'eeeff0 ffffff 5c6166 e65050 6c9a00 d9891a 2a8fd6',
		'0b0e14 21252e bfbdb6 f07178 aad94c ffb454 59c2ff'),
	scheme('kanagawa', 'Kanagawa',
		'f2ecbc fffdf0 454560 c84053 6f894e b35b00 4d699b',
		'1f1f28 30303c dcd7ba e46876 98bb6c e6c384 7e9cd8'),
	scheme('material', 'Material',
		'eeeeee ffffff 263238 d32f2f 388e3c ef6c00 1976d2',
		'121212 272727 eeeeee ef9a9a a5d6a7 ffcc80 90caf9'),
	scheme('flexoki', 'Flexoki',
		'f2efe4 ffffff 100f0f af3029 66800b ad8301 205ea6',
		'100f0f 262524 cecdc3 d14d41 879a39 d0a215 4385be')
];

export const DEFAULT_SCHEME = 'classic';

/** The colours in use: a built-in scheme, or the user's own. */
export function activeScheme(colorScheme: string, custom?: Scheme): Scheme {
	if (colorScheme === 'custom' && custom) return custom;
	return schemes.find((s) => s.id === colorScheme) ?? schemes[0]!;
}

const variables = ({ background, box, text }: Palette) =>
	[`--base-100:${background}`, `--box:${box}`, `--base-content:${text}`].join(';');

export const schemeCss = ({ light, dark }: Scheme) =>
	`:root{${variables(light)}}:root[data-theme='dark']{${variables(dark)}}`;
