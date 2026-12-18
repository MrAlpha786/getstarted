# Architecture

One Svelte app, built two ways: as a browser extension with [WXT](https://wxt.dev), and as a
website with plain Vite.

## Layout

```
src/
  entrypoints/newtab/   HTML page and startup code (WXT's entrypoint, also the web build's root)
  app/                  App.svelte (page layout) and global styles
  features/
    search/             search box and the list of search engines
    bookmarks/          the bookmark cards on the page
    settings/           settings panel, form, import and export
    theme/              light, dark and system theme
  core/                 settings schema, defaults, migrations and the settings state
  platform/             everything that differs between extension and web: storage, search
  components/           shared components of our own
  lib/                  shadcn-svelte components, added by its CLI
public/                 files copied as they are (icons, web manifest)
tests/unit/             Vitest
tests/e2e/              Playwright, against the built web page and extension
```

Imports go one way: `app` → `features` → `core` → `platform`. Use `@/` for `src/`; `$lib/` is
for shadcn-svelte.

## Where to change things

| To change                   | Edit                                                                       |
| --------------------------- | -------------------------------------------------------------------------- |
| A setting                   | `core/schema.ts`, `core/defaults.ts`, then the form in `features/settings` |
| Saved data's shape          | add a migration in `core/migrations.ts`                                    |
| Search engines              | `features/search/engines.ts`                                               |
| Permissions or the manifest | `wxt.config.ts`                                                            |

## Rules that protect users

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

1. Update `CHANGELOG.md` and commit.
2. `pnpm verify`
3. `pnpm version patch` (or `minor`, `major`) commits the new version and tags it.
4. Push the commit and the tag. The Release workflow tests, builds the zips and attaches them
   to a GitHub release.
5. Upload the zips to the browser stores. The Firefox store also asks for the sources zip.

Pushing to the `release` branch deploys the web version to GitHub Pages.
