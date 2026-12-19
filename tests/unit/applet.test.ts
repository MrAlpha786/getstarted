import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applet, openApplet, opens, returnFocus } from '@/features/applet/applet.svelte';

/** A widget's box, with what a click can land on inside it. */
function box() {
	const root = document.createElement('section');
	root.innerHTML = `
		<h2 id="heading">Title</h2>
		<p id="text">Some text</p>
		<button id="button"><span id="inside">go</span></button>
		<a id="link" href="#x">link</a>
		<input id="field" />
		<textarea id="area"></textarea>
		<label id="label">label</label>
		<div role="checkbox" id="check"></div>
		<div data-own-click id="own"></div>`;
	document.body.append(root);
	const stop = opens('notes')(root);
	return { root, stop, at: (id: string) => root.querySelector<HTMLElement>(`#${id}`)! };
}

describe('opening an applet', () => {
	beforeEach(() => {
		applet.widget = null;
		applet.detail = null;
	});
	afterEach(() => {
		document.body.innerHTML = '';
		window.getSelection()?.removeAllRanges();
	});

	it('opens on a click anywhere on the box that handles no clicks itself', () => {
		const { at } = box();
		at('heading').click();
		expect(applet.widget).toBe('notes');
		applet.widget = null;
		at('text').click();
		expect(applet.widget).toBe('notes');
	});

	it('leaves clicks on buttons, links, fields, labels and boxes to them', () => {
		const { at } = box();
		for (const id of ['button', 'inside', 'link', 'field', 'area', 'label', 'check', 'own']) {
			at(id).click();
			expect(applet.widget, id).toBeNull();
		}
	});

	it('does not open while text is being selected, or on a click already handled', () => {
		const { at } = box();
		const range = document.createRange();
		range.selectNodeContents(at('text'));
		window.getSelection()!.addRange(range);
		at('text').click();
		expect(applet.widget).toBeNull();
		window.getSelection()!.removeAllRanges();

		at('heading').addEventListener('click', (event) => event.preventDefault());
		at('heading').click();
		expect(applet.widget).toBeNull();
	});

	it('stops listening when the widget goes', () => {
		const { at, stop } = box();
		stop();
		at('text').click();
		expect(applet.widget).toBeNull();
	});

	it('opens on something in particular, and forgets it for the next time', () => {
		openApplet('notes', 'abc');
		expect(applet).toMatchObject({ widget: 'notes', detail: 'abc' });
		openApplet('notes');
		expect(applet.detail).toBeNull();
	});

	it('gives focus back to what had it when the applet opened, if it is still there', () => {
		const button = document.createElement('button');
		document.body.append(button);
		button.focus();
		openApplet('notes');
		document.body.focus();
		returnFocus();
		expect(document.activeElement).toBe(button);

		button.focus();
		openApplet('notes');
		button.remove();
		expect(() => returnFocus()).not.toThrow();
	});
});
