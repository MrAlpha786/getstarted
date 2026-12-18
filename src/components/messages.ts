import { mount, unmount } from 'svelte';
import { Toaster } from '$lib/components/ui/sonner';

let users = 0;
let toaster: Record<string, unknown> | undefined;

/**
 * For `{@attach messages}` on whatever calls `toast`: the messages are on the page while something
 * that uses them is. Put on the body, as inside a widget's box they could not sit at the bottom of
 * the screen, and raised so that they do not cover the settings button.
 */
export function messages() {
	if (users++ === 0) {
		toaster = mount(Toaster, {
			target: document.body,
			props: { position: 'bottom-center', offset: { bottom: 72 }, mobileOffset: { bottom: 72 } }
		});
	}
	return () => {
		if (--users === 0 && toaster) void unmount(toaster);
	};
}
