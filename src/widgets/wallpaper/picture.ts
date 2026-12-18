import { localValue } from '@/platform/storage';

/*
 * The user's own picture. It is far too large for the settings, which browsers sync, so it stays on
 * this device, and travels in exported files.
 */

const stored = localValue<string>('wallpaperImage');
const listeners = new Set<(picture: string | null) => void>();

/** Only a picture held in the text itself: anything else could make the page call out. */
const isPicture = (value: unknown): value is string =>
	typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(value);

export async function getPicture() {
	const value = await stored.get();
	return isPicture(value) ? value : null;
}

/** Calls back with every new picture, until the returned function is called. */
export function watchPicture(listener: (picture: string | null) => void) {
	listeners.add(listener);
	return () => void listeners.delete(listener);
}

export async function setPicture(value: unknown) {
	const picture = isPicture(value) ? value : null;
	if (picture) await stored.set(picture);
	else await stored.remove();
	for (const listener of listeners) listener(picture);
}

/** No screen needs more, and it keeps the picture small in storage and in memory. */
const LONGEST = 2560;

export async function shrink(file: Blob) {
	const image = await createImageBitmap(file);
	const ratio = Math.min(1, LONGEST / Math.max(image.width, image.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(image.width * ratio);
	canvas.height = Math.round(image.height * ratio);
	const context = canvas.getContext('2d')!;
	// JPEG has no transparency.
	context.fillStyle = '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.drawImage(image, 0, 0, canvas.width, canvas.height);
	image.close();
	return canvas.toDataURL('image/jpeg', 0.85);
}
