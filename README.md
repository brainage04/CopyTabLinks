# Copy Selected Tab Links

Chrome Manifest V3 extension that copies URLs from highlighted tabs in the current Chrome window.

The extension can copy selected tab URLs from the toolbar action or action context menu. URLs are copied with a configurable separator, and tabs can optionally be closed after copying.

Only tabs whose URLs were copied are eligible to close. If you switch windows while the clipboard opens, the command stays in the original window. Tabs that are deselected, navigating, or showing a different URL at the final check stay open.

See [PRIVACY.md](./PRIVACY.md) for the privacy policy.

## Install in Chrome

Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/copy-selected-tab-links/gmbpfgldgdndledioooanfoififpekbe).

To load it unpacked instead, from a clone of this repository or the unzipped zip on the [Releases](https://github.com/brainage04/CopyTabLinks/releases) page:

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the extension folder.

## Using it

Select a range of tabs by clicking the first tab, then holding Shift and clicking the last tab. Click the extension action, or right-click the action and choose **Copy selected tabs' links**.

Open the extension options to configure:

- whether selected tabs close after copying
- the separator between copied URLs

## For developers

### Development

The development tooling requires Node.js `^20.19.0`, `^22.13.0`, or `>=24`.

Install the development dependencies and run the lint and formatting checks with:

```sh
npm install
npm run check
```

Run the tests with `npm test`.

Use `npm run lint`, `npm run format:check` or `npm test` to run one check independently. Run `npm run format` to apply Prettier formatting.

The extension itself has no build step. After editing files, reload the unpacked extension in `chrome://extensions`, or run:

```sh
npm run reload:extension
```

That helper requires Chrome to already be running with `--remote-debugging-port=9222`.

To regenerate the Chrome Web Store listing images, run:

```sh
npm run render:store-assets
```

That command uses local headless Chrome to render the listing pages in `store-assets/`.

To build the Chrome Web Store upload package, run:

```sh
npm run build:zip
```

This writes `dist/copy-tab-links-1.0.1.zip` with only the runtime extension files.

### Files

- `manifest.json`: Chrome extension manifest.
- `icons/`: Extension icon source and generated PNG assets.
- `src/sw.js`: Service worker for context menu setup and tab URL copying.
- `src/offscreen.html`, `src/offscreen.js`: Offscreen document that writes the copied URLs to the clipboard.
- `src/options.html`: Extension options page.
- `src/options.js`: Options page storage logic.
- `scripts/build-extension-zip.js`: Chrome Web Store ZIP builder.
- `scripts/render-store-assets.js`: Local Chrome renderer for Web Store listing images.
- `scripts/reload-extension.js`: Chrome DevTools Protocol helper for reloading the unpacked extension.
- `store-assets/`: Editable listing pages and generated Chrome Web Store images.
