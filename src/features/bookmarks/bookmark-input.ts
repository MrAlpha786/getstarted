import { bookmarkSchema } from '@/core/schema';

export interface BookmarkInput {
	label: string;
	url: string;
}

export type BookmarkInputResult =
	{ ok: true; value: BookmarkInput } | { ok: false; errors: Partial<BookmarkInput> };

const fields = bookmarkSchema.pick({ label: true, url: true });

/** Accepts what people type: `example.com` works, and the name may be left empty. */
export function parseBookmarkInput(input: BookmarkInput): BookmarkInputResult {
	let url = input.url.trim();
	if (url && !url.includes('://') && !url.startsWith('mailto:')) url = `https://${url}`;
	if (url.toLowerCase().startsWith('javascript:')) url = '';

	const host = URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : '';
	const label = input.label.trim() || (host.split('.')[0] ?? '');

	const result = fields.safeParse({ label, url });
	if (result.success) return { ok: true, value: result.data };

	const errors: Partial<BookmarkInput> = {};
	for (const issue of result.error.issues) {
		errors[issue.path[0] as keyof BookmarkInput] ??= issue.message;
	}
	return { ok: false, errors };
}
