# Writing a widget

A widget is a folder in `src/widgets` that holds all of its code. The page finds it by itself: no
other file changes. The folder's name is the widget's id.

```
src/widgets/note/
  widget.ts       what the page needs to place it
  config.ts       what it saves: schema and defaults
  Note.svelte     what it shows
  Settings.svelte optional, its page under Settings, General
```

## widget.ts

```ts
import { defineWidget } from '@/features/grid/define';

export default defineWidget({
	id: 'note', // the folder's name; never change it, saved settings use it
	name: 'Note',
	component: () => import('./Note.svelte'), // loaded only while the widget is on
	size: { minW: 4, maxW: 8, minH: 3, maxH: 8 }, // in cells
	place: ({ column }) => ({ ...column, y: 17, h: 3 }),
	order: 100
});
```

The grid is 16×20 cells on wide screens and 8×20 on tall ones, so `minW` may be at most 8.
`place` chooses where the widget starts. If that space is taken, the widget goes to the first free
space at its smallest size; if there is none, it is not shown. Adding a widget never moves places
the user arranged; while arranging, widgets make way for the one being moved.

## The component

It is given one prop, `id`, and fills its box, which is a CSS size container: size things with `cqw` and
`cqh` so that they follow the widget's size. The page does not scroll, so content must fit or
scroll by itself. Use shadcn components from `$lib/components/ui`, and the theme's colors
(`bg-box`, `text-base-content`, `text-muted-foreground`) so that every scheme works.

## config.ts

```ts
import { defineConfig } from '@/core/widget-config';
import { z } from '@/core/zod';

export default defineConfig({
	id: 'note', // the same as in widget.ts
	schema: z.object({ text: z.string() }),
	defaults: { text: '' }
});
```

Import `z` from `@/core/zod`, not from `zod`. `config.ts` is read by `core`, so keep it plain
TypeScript: no components.

Read and save from a component:

```svelte
<script lang="ts">
	import { widgetState } from '@/core/widget-state.svelte';
	import config from './config';

	const store = widgetState(config);
</script>

<textarea
	class="bg-box h-full w-full resize-none rounded-xl p-3"
	aria-label="Note"
	value={store.value.text}
	onchange={(e) => store.save({ text: e.currentTarget.value })}></textarea>
```

`save` takes the fields that change, and returns an error message, or `''` when it worked.

## The one settings file

Every widget has an entry in the settings, so it is in backups, exports and sync:

```json
{
	"version": "0.3.0",
	"theme": "system",
	"colorScheme": "classic",
	"widgets": {
		"note": {
			"layout": { "landscape": { "x": 3, "y": 17, "w": 10, "h": 3 } },
			"config": { "text": "Milk" }
		}
	}
}
```

`layout` is there only once the user has arranged the widget, separately for wide and tall
screens. The entry of a widget that is not installed is kept as it is. Keep `config` small: synced
storage allows about 8 KB for all the settings together.

If a later change makes stored settings not fit the schema, add `read` to the config to repair
them. Without it, settings that do not fit cannot be loaded.

## Background widgets

A widget with `background: true` in place of `size` and `place` covers the whole screen behind the
others, and is never moved or resized (`src/widgets/wallpaper`).

Anything too large for the settings, such as a picture, goes in `localValue` from
`@/platform/storage`. Give the config a `file` with `get` and `set` to have exports carry it.

## Switching off

Settings, General lists every widget with a switch, which is stored as `"enabled": false` in the
widget's entry. A widget with `settings` also gets an arrow to its own page. A widget that is off
takes no space and keeps its place and settings. Its code is not
loaded either, as long as `component` and `settings` are `import()` calls and nothing else imports
those files.

A widget may be switched off while the page is open, so free what it holds outside itself (timers,
listeners, caches) with `onDestroy`.

## Beyond the folder

A widget that needs a browser permission or a new package changes `wxt.config.ts` or
`package.json`. A new permission can ask existing users to approve the update. Extension pages
forbid `eval` and remote scripts.

Run `pnpm verify` when done: it checks every installed widget's limits, defaults and default place.
