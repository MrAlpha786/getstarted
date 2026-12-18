import { userConfig } from '@/core/config.svelte';
import type { UserConfig } from '@/core/schema';
import { validateSettings, type FieldErrors } from '@/features/settings/validation';

/**
 * Edit mode works on a copy of the settings. Nothing is stored until `done`, so `cancel`
 * undoes everything, and synced storage is written only once.
 */
const createEditor = () => {
	let draft = $state<UserConfig | null>(null);
	let errors = $state<FieldErrors>({});
	let saveError = $state('');
	let isDeleting = $state(false);
	let original = '';
	let lastId = 0;

	const close = () => {
		draft = null;
		errors = {};
		saveError = '';
		isDeleting = false;
	};

	return {
		get draft() {
			return draft;
		},
		get errors() {
			return errors;
		},
		get saveError() {
			return saveError;
		},
		/** True while a dragged bookmark is outside every list, where letting go deletes it. */
		get isDeleting() {
			return isDeleting;
		},
		set isDeleting(value) {
			isDeleting = value;
		},
		get isDirty() {
			return draft !== null && JSON.stringify(draft) !== original;
		},
		start() {
			const copy = $state.snapshot(userConfig.value) as UserConfig;
			// Stored ids repeat between cards. Dragging between cards needs them to be unique.
			lastId = 0;
			for (const card of copy.cards) {
				for (const bookmark of card.bookmarks) bookmark.id = ++lastId;
			}
			original = JSON.stringify(copy);
			draft = copy;
		},
		newId: () => ++lastId,
		cancel: close,
		async done() {
			if (!draft) return;
			if (!this.isDirty) return close();

			errors = validateSettings(draft);
			if (Object.keys(errors).length > 0) return;
			try {
				await userConfig.save($state.snapshot(draft) as UserConfig);
				close();
			} catch (error) {
				saveError = `Could not save your changes: ${(error as Error).message}`;
			}
		}
	};
};

export const editor = createEditor();
