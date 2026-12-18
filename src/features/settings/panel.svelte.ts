/** The settings bar next to the page. It stays on the last used section. */
export const settingsPanel = $state({
	open: false,
	section: 'theme',
	/** The widget whose own settings are showing, under General. */
	widget: null as string | null
});
