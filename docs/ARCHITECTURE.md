# Architecture

One Svelte app, built two ways: as a browser extension with [WXT](https://wxt.dev), and as a
website with plain Vite.

## Layout

```
src/
  entrypoints/newtab/   HTML page and startup code (WXT's entrypoint, also the web build's root)
  app/                  App.svelte (page layout) and global styles
  features/
    applet/             the dialog that opens a widget's larger view (docs/WIDGETS.md)
    commandline/        what the search box understands: `/commands` that widgets add (docs/WIDGETS.md)
    grid/               the screen's grid: where widgets sit, and arranging them (layout.ts)
    settings/           the settings bar and backup
    theme/              theme section: light/dark/system and color schemes (schemes.ts)
  widgets/              one folder per widget with all of its code (docs/WIDGETS.md)
    bookmarks/          the icon grid: drag and drop, site icons, bookmark dialog
    greeting/           the greeting and your name
    productivity/       notes and checklists: a small list on the page, the app in an applet
    search/             search box and the list of search engines
  core/                 settings schema, defaults, migrations and the settings state
  platform/             everything that differs between extension and web: storage, search
  components/           shared components of our own
  lib/                  shadcn-svelte components, added by its CLI
public/                 files copied as they are (icons, web manifest)
tests/unit/             Vitest
tests/e2e/              Playwright, against the built web page and extension
```

Imports go one way: `app` → `widgets` → `features` → `core` → `platform`. The one exception: `core`
builds the settings from each widget's `config.ts`. Use `@/` for `src/`; `$lib/` is
for shadcn-svelte.

## Where to change things

| To change                   | Edit                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------- |
| A setting                   | a widget's `config.ts`; for the whole page, `core/schema.ts` and `core/defaults.ts` |
| A new widget                | a new folder in `src/widgets` (docs/WIDGETS.md)                                     |
| Saved data's shape          | add a migration in `core/migrations.ts`                                             |
| Search engines              | `widgets/search/engines.ts`                                                         |
| Permissions or the manifest | `wxt.config.ts`                                                                     |

To add a color scheme, add an entry to `src/features/theme/schemes.ts`: background, box, text and four accent colors (kept for stored data; not shown at present), once for light and once for dark.

Site icons (`widgets/bookmarks/icons.ts`) come from Chrome's local favicon cache in the Chrome extension, and otherwise from each bookmarked site, never from an online icon service, so that nobody else learns what is bookmarked. Results, including misses, are kept for a week: in `browser.storage.local` in the extension, and in `localStorage` on the web. A site’s own icon is only kept as its address, because reading its picture would need permission for all sites.

The bookmarks widget keeps them in `cards`, while the page shows them as one grid ordered by each
bookmark's `position` (`widgets/bookmarks/changes.ts`).

## Memory

A new tab should cost little. Load what is not always on screen with `import()`: widgets, their
settings, the settings bar and dialogs.

## Rules that protect users

- Old settings must keep loading. All of them go through `upgradeConfig` in `src/core/migrations.ts`, from storage and from files. A new optional field only needs a default in the schema; a change of shape needs a new migration at the end of the list.

- The storage keys `userConfig` and `userTheme`, and the Firefox add-on id, must not change.
- Never edit a released migration.
- `tests/fixtures/settings-v0.3.0.json` is data as v0.3.0 saved it. Keep it unchanged; add a
  new fixture when the format changes.
- Extension pages forbid `eval`.

## Tests

`pnpm verify` runs everything. The screenshot tests run on your machine only, because
screenshots differ between operating systems. After an intended visual change, run
`pnpm test:update-screenshots` and look at the new images.

## Releasing

1. Put what changed under `## Unreleased` in `CHANGELOG.md` and commit everything.
2. `pnpm release 0.4.0-alpha.1 --push` (or `patch`, `minor`, `major`). It runs `pnpm verify`, sets the
   version, dates the changelog, commits, tags and pushes (`scripts/release.mjs`; without `--push` it
   stops before pushing, and `--dry-run` only checks).
3. The tag starts the Release workflow, which tests again, builds the zips for Chrome, Firefox and
   Safari and the sources, and publishes a GitHub release with them, a `SHA256SUMS.txt` and the
   changelog as notes. A version with a suffix (`-alpha.1`) is marked as a pre-release.
4. Upload the zips to the browser stores. The Firefox store also asks for the sources zip.

Pushing to the `release` branch deploys the web version to GitHub Pages.
