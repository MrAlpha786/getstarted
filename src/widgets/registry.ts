import type { WidgetDefinition } from '@/features/grid/define';
import { createRegistry } from '@/features/grid/registry';

export const registry = createRegistry();

// Every folder here with a `widget.ts` registers itself.
Object.values(
	import.meta.glob<WidgetDefinition>('./*/widget.ts', { eager: true, import: 'default' })
).forEach(registry.add);
// A warning, so that one bad widget does not count as the page failing.
registry.errors.forEach((error) => console.warn(error));
