# Changelog

## Unreleased

## v0.4.0-alpha.1 - Pre-release (2026-12-19)

### Features

- Accessibility: every page, dialog and applet is scanned for WCAG 2.2 AA in the tests, in both
  color modes. Focus returns to where it was when an applet closes, targets are at least 24 pixels,
  names match what is shown, and less motion is respected (docs/ACCESSIBILITY.md).
- Bookmarks are one grid of site icons with names, with as many rows to a page as
  the widget's height holds (two to start with), ending in an Add tile.
  Swipe, use the wheel or the dots to turn pages.
- Arrange the greeting, search box and bookmarks on a grid of dots (Settings, Arrange widgets):
  move them, resize them by their handles. Wide and tall screens each keep their own layout.
- Less memory: widgets, the settings bar and the bookmark editor are loaded only when needed.
- While arranging, widgets move out of the way of the one being moved, and back once it has passed.
- Undo while arranging reverses the last drop or Reset (also Ctrl or Cmd with Z).
- The greeting follows the time and day, and shows your own messages when you schedule them.
- Commands in the search box: widgets add their own, typed with a slash and the widget's name,
  such as `/productivity:todo buy milk`, `/productivity:check 2` and `/productivity:del 2` (the
  applet shows each note's number). Two widgets can have a command of the same name; the namespace tells them apart,
  and a name only one widget has works without it. Typing `/` lists the commands, found by fuzzy
  search; Tab takes the only match. More of them: `/productivity:uncheck`, `note`, `clear`;
  `/bookmarks:add`, `open`, `del`. They need the search box: switch it off and they go quiet,
  as the widget pages under Settings say.
- Settings, General is now Widgets, and the list holds only names and switches. What a widget adds
  (commands) and what it needs or is needed by are read-only sections at the end of its own page.
- A widget can require others, and goes off with them.
- A productivity widget, a notes app: text notes and checklists, pinned or by the latest changed,
  with search. The page lists the notes (a title and the start of the text, or how far a checklist
  is); a click opens one in the app, a dialog with the list beside the note, saved as you type. It
  was the to-do list: its tasks become a checklist called To-do, its text a note, and its settings
  carry over. Notes are kept on this device, and are in the backup.
- A clock widget: five styles and six fonts. It shows up to three clocks on the page, your own and
  world clocks; more of them are kept in its applet, which a click on the clock opens.
- A wallpaper widget: colors, patterns, artwork or your own picture.
- Widgets can be switched off, and their settings are on a page of their own under Widgets.
- Each widget is one folder with its own code and settings (docs/WIDGETS.md). The settings file
  holds an entry per widget; files from earlier versions still import.
- Choose the shape of the icons (circle, squircle and others) and their size.
- The Chrome extension takes icons from Chrome's own icon cache (new "favicon" permission), and
  remembers what it found.
- No edit mode: hold an icon and drag it to a new place, or to the bottom of the screen to delete
  it. Deleting can be undone from the message that follows.
- A pencil appears on an icon on hover; on touch screens, hold the icon and let go.
- Move bookmarks with the keyboard: Shift and the arrow keys.
- Your name is changed in Settings.
- The cog opens settings; on phones it is in the bottom corner.
- New settings bar beside the page: theme, search engine, backup and About. Changes are visible as you make them.
- Theme is System, Light or Dark plus the color scheme, in one place.
- 12 color schemes, each with light and dark colors, and a custom scheme where you pick every color.
- White boxes with soft shadows instead of grey ones.

### Fixes

- Search uses the browser's default search engine again in recent Chrome versions.
- Search works on the web version.
- Settings and exported files from every earlier version still load, also after a new major version.
- Imported settings files are repaired where possible before they replace your settings.

### Changes

- Built with WXT; dependencies updated.

## v0.3.0 - Settings Import/Export, Compatibility, and UI Polish

### Features

- Import/export for user settings with versioned JSON files

## v0.2.1 - Update package name

### Changes

- Fix the long name to include the word `startpage`.

## v0.2.0 – Semantic Versioning & About Page

### Features

- Implemented full [Semantic Versioning](https://semver.org/) validation and version bumping in release scripts.
- Version information is now displayed on the About page.
- Added automated commit and tagging mechanism as part of the release workflow.

### Changes

- Refined release script to enforce SemVer format and reject invalid versions.
- Improved the robustness of the build process and tagging strategy.

### Internal Commits

- `Bump v0.1.0 -> v0.2.0`
- `Add ability to commit version bump and add tag`
- `Show version info in about page`
- `Add semantic versioning and create a more robust release script`

---

## v0.0.0.2 (v0.1.0) – Add Release Scripts

### Features

- Scripts to create artifacts for release as assets.
- Added a subtle border around the search bar when active.

---

## v0.0.0.1 – Initial Public Release

### Overview

The first public release of the **Minimal Startpage Extension** — a fast, accessible, and configurable new-tab replacement.

### Features

- Central search bar with instant focus.
- Four customizable tabbed lists: General, Tech, Work, Social.
- Dark/light mode toggle.
- UI-based configuration panel.
- Settings stored in browser sync storage for cross-device sync.
- Installable as a Progressive Web App (PWA).
- Compatible with Chrome, Firefox, and Safari.

### Key Improvements from HTML-based Version

- Fully rebuilt using Svelte.
- Replaced manual `config.js` with UI-driven configuration.
- Migrated to `browser.storage.sync`.
- Multi-browser support with a new build system.
