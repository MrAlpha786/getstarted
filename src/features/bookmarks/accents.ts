// Full class names, so that Tailwind can find them.
const accents = [
	{ title: 'text-tab1', tab: 'bg-tab1 text-on-tab1', link: 'hover:bg-tab1 hover:text-on-tab1' },
	{ title: 'text-tab2', tab: 'bg-tab2 text-on-tab2', link: 'hover:bg-tab2 hover:text-on-tab2' },
	{ title: 'text-tab3', tab: 'bg-tab3 text-on-tab3', link: 'hover:bg-tab3 hover:text-on-tab3' },
	{ title: 'text-tab4', tab: 'bg-tab4 text-on-tab4', link: 'hover:bg-tab4 hover:text-on-tab4' }
];

export const accent = (index: number) => accents[index % accents.length]!;
