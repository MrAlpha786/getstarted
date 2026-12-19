# Writing a widget

A widget is a folder in `src/widgets` that holds all of its code. The page finds it by itself: no
other file changes. The folder's name is the widget's id.

```
src/widgets/note/
  widget.ts       what the page needs to place it
  config.ts       what it saves: schema and defaults
  Note.svelte     what it shows
  Settings.svelte optional, its page under Settings, Widgets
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

## Commands

A widget can add commands to the search box. They are typed as `/widget:name rest of the line`: the
widget's id is the command's _namespace_, so two widgets may both have a `locale`, as `/clock:locale`
and `/greeting:locale`. List them in `widget.ts`:

```ts
import { defineCommands } from '@/features/commandline/define';

commands: defineCommands([
	{
		name: 'save', // a-z, 0-9 and -, starting with a letter: this one is /note:save
		description: 'Save a note',
		args: '<text>', // shown after the name, and in messages about its use
		// widget.ts is read on every new tab: load the work when it is used.
		run: async (args) => (await import('./commands')).save(args)
	}
]);
```

**One code for buttons and commands.** A command must not redo what the widget's own buttons
do. Put what can be done to the widget's data in `actions.ts`, and call it from both the component
and the command (see `widgets/productivity/` and `widgets/bookmarks/`); the command only reads what was
typed and says what happened. A delete is then undoable from either, because the action itself
shows the message with Undo: return nothing from such a command, so that there is one message, not
two. Changes that read, change and save the same data go through `createQueue` (`@/core/queue`), so
that a click and a command typed together cannot overwrite each other.

`run` gets what follows the name, trimmed. It resolves to a message to show, or to nothing, and
the line is cleared. To refuse, reject with an `Error`: its message is shown, and the line is kept
for the user to correct. A widget may not use a name twice, and the id of a widget with commands
starts with a letter.

**Reaching a command.** `/note:save x` always works. So does `/save x`, as long as no other widget
has a `save`; if one does, the user is told to use the namespace. A word that is no command shows
what it may have meant (`Did you mean /note:save?`). A line that only looks like a path, such as
`/usr/bin`, is searched for.

**Suggestions.** Typing `/` lists the commands. What follows is matched fuzzily against
`namespace:name`: the name itself, then names and namespaces that start so, then letters found
inside, then letters in order (`pt` finds `productivity:todo`; the first of them must begin the namespace or
the name). Tab takes the only match; among several it first picks the best, and the next Tab takes
it. The arrow keys pick one, Enter takes the picked one (it is not run), a click takes it, and
Escape closes the list. Once a command is typed in full, its `args` and `description` stay under
the box, so write both for a reader who has not seen your widget.

The commands exist only while the search widget, which hosts the command line, is on. It is a
_core_ widget, and its page under Settings, Widgets says what goes quiet without it. It stays on the
grid like any other widget.

## Applets

A widget can have a larger view, an **applet**, that opens in a dialog. It is still a widget: it only
adds `applet: () => import('./Applet.svelte')` to `widget.ts`, loaded when first opened, and the
dialog is shared (`features/applet`). Make the widget itself small and let a click open the rest:
`{@attach opens(id)}` on its box opens the applet for a click anywhere that is not a button, a link
or a field (nor a text selection), and `<OpenButton {id} label="…" />` is the small icon that shows
there is more. `openApplet(id, detail)` opens it on something in particular, which the applet reads as
its `detail` prop; `appletStyle: 'app'` makes the dialog wide and bare, for an applet with a layout of
its own. The productivity widget (its notes) and the clock (more world clocks than the page
shows) do this.

## Depending on other widgets

```ts
defineWidget({ id: 'tips', requires: ['search'] /* ... */ });
```

A widget that lists ids in `requires` is off while any of them is off or not installed, however far
back the chain goes. It keeps its place and settings, and returns when they do. A widget that others
build on can set `core: true`, as `search` does; its page under Settings, Widgets then lists what goes with it.
Do not require a widget in a loop: a widget that needs itself, through others or not, stays off.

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

Settings, Widgets lists every widget with a switch, which is stored as `"enabled": false` in the
widget's entry. A widget with `settings`, commands or dependencies also gets an arrow to its own page: its settings
first, then read-only sections at the end (Commands, Needs, Needed by), which the page writes
itself from `commands`, `requires` and `core`. A widget that is off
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
