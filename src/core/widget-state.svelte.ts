import { userConfig } from './config.svelte';
import type { UserConfig } from './schema';
import type { WidgetConfig } from './widget-config';

/** A widget's settings, to read and to save from the widget and its settings. */
export function widgetState<T extends object>(spec: WidgetConfig<T>) {
	const value = () => (userConfig.value.widgets[spec.id]?.config ?? spec.defaults) as T;

	return {
		get value() {
			return value();
		},
		/** A copy that is safe to change and pass to `save`. */
		copy: () => $state.snapshot(value()) as T,
		/** Returns an error message, or '' when it was saved. Invalid values are refused. */
		async save(changes: Partial<T>) {
			const config = $state.snapshot(userConfig.value) as UserConfig;
			const next = { ...($state.snapshot(value()) as T), ...changes };
			const checked = spec.schema.safeParse(next);
			if (!checked.success) return checked.error.issues[0]!.message;
			config.widgets[spec.id] = { ...config.widgets[spec.id], config: next };
			try {
				await userConfig.save(config);
				return '';
			} catch (error) {
				return `Could not save: ${(error as Error).message}`;
			}
		}
	};
}
