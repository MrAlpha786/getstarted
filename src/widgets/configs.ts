import type { WidgetConfig } from '@/core/widget-config';

/** Every widget's `config.ts`, found by its folder. Plain TypeScript, as `core` reads it. */
export const widgetConfigs = Object.values(
	import.meta.glob<WidgetConfig<object>>('./*/config.ts', { eager: true, import: 'default' })
);
