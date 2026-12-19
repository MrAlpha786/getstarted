<p align="center"><a href="#"><img width="120" src="public/favicon.svg"/></a></p>
<h1 align="center">GetStarted – Minimal & Fast Startpage</h1>
<p align="center">Minimal & fast startpage for you browser.</p>

<p align="center">
<a href="https://chromewebstore.google.com/detail/getstarted-minimal-fast-s/gegjomjnkboaliomeoedmdgefofeplgc"><img alt="Chrome Web Store" src="asset/chrome-branding.png" width=200></a>
<a href="https://addons.mozilla.org/en-US/firefox/addon/getstarted-startpage/"><img alt="Mozilla Add-on Version" src="asset/firefox-branding.png" width=150></a>
<a href="https://apps.microsoft.com/detail/0RDCKG2QPN6W?referrer=appbadge&launch=true&mode=full">
	<img src="asset/microsoft-branding.svg" width="190"/>
</a>
</p>
<p align="center">
<a href="https://chromewebstore.google.com/detail/getstarted-minimal-fast-s/gegjomjnkboaliomeoedmdgefofeplgc"><img alt="Chrome Web Store Version" src="https://img.shields.io/chrome-web-store/v/gegjomjnkboaliomeoedmdgefofeplgc"></a>
<a href="https://addons.mozilla.org/en-US/firefox/addon/getstarted-startpage/"><img alt="Mozilla Add-on Version" src="https://img.shields.io/amo/v/getstarted-startpage"></a>
<a href="https://github.com/mralpha786/getstarted/releases/latest"><img alt="Github Latest Release" src="https://img.shields.io/github/v/release/mralpha786/getstarted?style=flat&color=dodgerblue"/></a>
<a href="/LICENSE"><img alt="GitHub License" src="https://img.shields.io/github/license/mralpha786/getstarted"></a>
</p>

<p align="center">
<a href="asset/screenshots/notes-desktop-light.png"><img src="asset/screenshots/notes-desktop-light.png" width="49%" alt="The Notes app open over the startpage"/></a>
<a href="asset/screenshots/world-clocks-large-light.png"><img src="asset/screenshots/world-clocks-large-light.png" width="49%" alt="Three world clocks on a wide screen"/></a>
</p>

## Why GetStarted

A startpage should get you to a website, so it should load at once and stay out of the way. GetStarted is **minimal on the surface and customizable inside**: a greeting, a search box and your bookmarks are what you see. Everything else (a clock, notes, a wallpaper, colors) is a widget you switch on when you want it, and nothing else is loaded until then.

- **Fast.** Widgets, settings and the bookmark editor are loaded only when needed.
- **Private.** No account, no analytics, no network calls of its own. Notes stay on your device.
- **Few permissions.** Chrome asks for `storage`, `search` and `favicon`; Firefox and Safari for `storage` only.
- **Accessible.** Every page is tested against WCAG 2.2 AA in light and dark ([details](docs/ACCESSIBILITY.md)).
- **Everywhere.** Chrome, Firefox, Safari and as a plain web page, on phones, tablets and desktops.

## Features

### Greeting, search and bookmarks

- A greeting that follows the time of day and the weekday. Schedule your own messages (they may contain `{name}`), for days and hours you choose.
- A search box using your browser's default search engine, or one of the built-in engines or your own custom URL.
- Bookmarks as a grid of site icons, in as many rows as the widget is tall, paged by swipe, wheel or dots. Choose the icon shape (circle, squircle and others) and size.
- No edit mode: hold an icon and drag it to move it, or drag it to the bottom to delete it (with undo). A pencil on hover edits it. Keyboard: Shift and the arrow keys move a bookmark.

### Notes (the Productivity widget)

A small notes app behind a widget. The page shows your notes' titles and how far each checklist is; a click opens the full app in a dialog.

- Text notes and checklists, pinned first, then by latest change.
- Search, and saved-as-you-type editing in a two-pane view.
- Deleting can be undone. Notes are kept on this device and included in backups.

### Clock

- Five styles and six fonts.
- World clocks: up to three on the page, and up to twelve kept in the clock's applet, which opens when you click the clock.

### Command line

Type `/` in the search box to list the commands that widgets add, found by fuzzy search; Tab takes the only match.

| Command                            | What it does                         |
| ---------------------------------- | ------------------------------------ |
| `/productivity:todo buy milk`      | Add an item to the To-do checklist   |
| `/productivity:note Call the bank` | Add a text note                      |
| `/productivity:check 2`            | Tick item 2 (`uncheck` untick it)    |
| `/productivity:del 2`              | Delete item 2 (`clear` removes done) |
| `/bookmarks:add`, `open`, `del`    | Manage bookmarks from the keyboard   |

A name only one widget has works without the namespace.

### Look and feel

- Light, dark or follow the system, plus **12 color schemes**: Classic, Gruvbox, Mono, Nord, Solarized, Everforest, GitHub, One, Monokai, Ayu, Kanagawa, Material and Flexoki, each with light and dark colors. Or build a custom scheme and pick every color.
- Wallpaper: colors, patterns, artwork, or your own picture.
- **Arrange widgets** on a grid: move and resize them. Wide and tall screens keep their own layout.

### Your data

- Settings sync through the browser's sync storage.
- Export and import settings as a versioned JSON file. Files from earlier versions still load and are repaired where possible.

## More screenshots

<p align="center">
<a href="asset/screenshots/checklist-desktop-dark.png"><img src="asset/screenshots/checklist-desktop-dark.png" width="32%" alt="A checklist in the Notes app"/></a>
<a href="asset/screenshots/clock-applet-dark.png"><img src="asset/screenshots/clock-applet-dark.png" width="32%" alt="The world clock applet"/></a>
<a href="asset/screenshots/commandline-light.png"><img src="asset/screenshots/commandline-light.png" width="32%" alt="Commands in the search box"/></a>
<a href="asset/screenshots/themes-settings-dark.png"><img src="asset/screenshots/themes-settings-dark.png" width="32%" alt="Color schemes in settings"/></a>
<a href="asset/screenshots/wallpaper-settings-light.png"><img src="asset/screenshots/wallpaper-settings-light.png" width="32%" alt="Wallpaper settings"/></a>
<a href="asset/screenshots/tablet-arrange-light.png"><img src="asset/screenshots/tablet-arrange-light.png" width="32%" alt="Arranging widgets on a tablet"/></a>
</p>
<p align="center">
<a href="asset/screenshots/phone-home-light.png"><img src="asset/screenshots/phone-home-light.png" width="18%" alt="Phone home"/></a>
<a href="asset/screenshots/phone-notes-dark.png"><img src="asset/screenshots/phone-notes-dark.png" width="18%" alt="Notes on a phone"/></a>
<a href="asset/screenshots/phone-checklist-light.png"><img src="asset/screenshots/phone-checklist-light.png" width="18%" alt="A checklist on a phone"/></a>
<a href="asset/screenshots/tablet-home-dark.png"><img src="asset/screenshots/tablet-home-dark.png" width="22%" alt="Tablet home"/></a>
</p>

## Installation

### From a store

- [Chrome Web Store](https://chromewebstore.google.com/detail/gegjomjnkboaliomeoedmdgefofeplgc?utm_source=item-share-cb)
- [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/getstarted-startpage/)

### From a release (for testing)

1. Go to [Latest Release](https://github.com/mralpha786/getstarted/releases/latest)
2. Download the `.zip` for your browser:
   - `GetStarted-v*-chrome.zip`
   - `GetStarted-v*-firefox.zip`
   - `GetStarted-v*-safari.zip`
3. Unzip and follow your browser’s guide to install unpacked extensions:

#### Chrome

1. Open `chrome://extensions/`
2. Enable Developer mode
3. Click Load unpacked and select the extracted folder

#### Firefox

1. Open about:debugging
2. Click This Firefox
3. Click Load Temporary Add-on and select manifest.json in the extracted folder

#### Safari

1. Open `Settings` and go to the `Advanced` tab
2. Enable `Show features for web developers`, a new `Developer` tab will be added to settings.
3. Go to `Developer` and click Add Temporary Extension
4. Select the extracted folder and enable extension.

## Development

Requirements: Node.js 26 and pnpm 12.

```bash
pnpm install
pnpm dev          # the page at http://localhost:5173, with hot reload
pnpm dev:chrome   # the Chrome extension, in a browser WXT opens
pnpm dev:firefox  # the same in Firefox
```

| Command          | What it does                                      |
| ---------------- | ------------------------------------------------- |
| `pnpm verify`    | Type check, lint, unit tests and browser tests    |
| `pnpm zip`       | Zips for Chrome, Firefox and Safari in `.output/` |
| `pnpm build`     | Unpacked Chrome extension in `.output/chrome-mv3` |
| `pnpm build:web` | Website in `dist/web`                             |

Before the first `pnpm verify`, run `pnpm exec playwright install chromium`.

See [the architecture guide](docs/ARCHITECTURE.md) for the layout of the code and how to release. `pnpm screenshots` regenerates the images in `asset/screenshots/`.

## Documentation

- [Architecture and releasing](docs/ARCHITECTURE.md)
- [Writing a widget](docs/WIDGETS.md)
- [Accessibility](docs/ACCESSIBILITY.md)
- [Changelog](CHANGELOG.md)

## Contributing

Contributions are welcome. Please open an issue to discuss a change before sending a pull request, and make sure `pnpm verify` passes.

## Support

If you find this extension helpful and would like to support its ongoing development, consider making a donation. Your contribution helps cover the costs of development, testing, browser publishing fees, and maintaining the project over time.

**Remember:** GetStarted will always remain free and open source. But if you'd like to show your appreciation, even a small amount goes a long way.

<a href='https://ko-fi.com/mfaizanx/tip' target='_blank'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=6' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

Thank you for your support!

## License

MIT License - see [LICENSE](./LICENSE) for details.
