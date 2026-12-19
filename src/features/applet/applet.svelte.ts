/** The applet that is open, by the id of the widget it belongs to. Only one is, at a time. */
export const applet = $state({ widget: null as string | null, detail: null as string | null });

let opener: HTMLElement | null = null;

/** Gives focus back to what opened the applet, if it is still there. */
export function returnFocus() {
	if (opener?.isConnected) opener.focus();
	opener = null;
}

/** `detail` is for the applet to read, such as which of its notes to show. */
export function openApplet(id: string, detail?: string) {
	// Where focus goes back to when the applet is closed.
	if (document.activeElement instanceof HTMLElement) opener = document.activeElement;
	applet.widget = id;
	applet.detail = detail ?? null;
}

/** What a click on a widget leaves to the widget itself, such as ticking a task. */
const own =
	'a, button, input, textarea, select, label, summary, [role="checkbox"], [data-own-click]';

/**
 * For `{@attach opens(id)}` on a widget's box: a click anywhere on it, apart from on what handles
 * clicks itself, or while text is being selected, opens the widget's applet.
 */
export const opens = (id: string) => (node: HTMLElement) => {
	const onclick = (event: MouseEvent) => {
		if (event.defaultPrevented || !(event.target instanceof Element)) return;
		if (event.target.closest(own) || window.getSelection()?.toString()) return;
		openApplet(id);
	};
	node.addEventListener('click', onclick);
	return () => node.removeEventListener('click', onclick);
};
