# Tabocalypse

Tabocalypse is a browser extension for Chrome, other Chromium browsers (Edge, Brave) and Firefox 140 or later. When you open too many tabs, it shouts at you. It uses Manifest V3.

## Install from a store

| Browser | Store |
| --- | --- |
| Chrome, Edge, Brave | [Chrome Web Store](https://chromewebstore.google.com/detail/hfnlljoakfbmohdbpgcpghdopecinjbc) |
| Firefox | [Firefox Add-ons](https://addons.mozilla.org/en-GB/firefox/addon/tabocalypse/) |

Edge can install extensions from the Chrome Web Store. If Edge asks, click "Allow extensions from other stores".

## Screenshots

| Popup | Medium mode | Strict mode |
| --- | --- | --- |
| ![Popup with the tab count and settings](screenshots/popup.png) | ![Confirmation page with Close it and Open anyway](screenshots/confirm.png) | ![Blocked page with the countdown](screenshots/blocked.png) |

## Download

Download the zip for your browser from the [latest release](https://github.com/ivica3730k/tabocalypse/releases/latest) and unzip it:

- Chrome, Edge, Brave: `tabocalypse-chrome-<version>.zip`
- Firefox: `tabocalypse-firefox-<version>.zip`

To build the zips yourself, run `scripts/build.sh`. The script needs `jq` and `zip`, and writes the zips to `dist/`. You can also load this repository folder directly. In Chromium browsers, the repository folder shows the warning `'background.scripts' requires manifest version of 2 or lower`. The warning is harmless, and the Chrome zip does not show it.

## Install in Chrome, Edge or Brave (Load unpacked)

1. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`).
2. Turn on Developer mode (top right in Chrome and Brave, left sidebar in Edge).
3. Click Load unpacked.
4. Select the unzipped folder (the folder that contains `manifest.json`).
5. Pin the extension from the puzzle-piece menu so that you can see the tab count badge.

After you change a file, click the reload icon on the extension card.

## Install in Firefox (temporary add-on)

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click Load Temporary Add-on.
3. Select `manifest.json` in the unzipped folder.

When Firefox restarts, it removes the temporary add-on. For a permanent install, the add-on must be signed by Mozilla.

## Settings

Click the toolbar icon to open the popup. The popup shows the current tab count against the limit. Changes save immediately to `storage.sync`.

| Setting | Default | Effect |
| --- | --- | --- |
| Tab limit | 10 | When the count is over the limit, a new tab triggers. |
| Strictness | Low | Low: beep and notification. Medium: confirmation page. Strict: the tab closes after 5 seconds. |
| Exclude pinned tabs | On | Pinned tabs do not count. |
| Enable / Disable | Enabled | The buttons at the bottom of the popup turn Tabocalypse on and off. When it is off, the badge shows `OFF` and new tabs do not trigger. |

## How it works

The browser cannot block a tab before it opens. The background script (`background.js`) reacts in `tabs.onCreated` and counts the tabs in all windows. In Chromium browsers, `background.js` runs as a service worker. In Firefox, it runs as an event page.

- Low mode plays a beep and shows a notification. Chromium browsers play the beep through an offscreen document. Firefox plays it in the background page.
- Medium mode sends the tab to `confirm.html`. The extension gets the target URL from `webNavigation.onBeforeNavigate`, so in most cases the redirect happens before the page starts to load. "Open anyway" loads the original URL, then plays the beep and siren and shows a notification. "Close it" closes the tab.
- Strict mode sends the tab to `blocked.html`, which closes the tab after a 5 second countdown.

For 30 seconds after the browser starts, new tabs do not trigger. This stops session restore from setting off the extension. The grace period does not apply after you install or reload the extension.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest. Permissions: `tabs`, `storage`, `offscreen`, `notifications`, `webNavigation`. |
| `background.js` | Background script: tab events, badge, grace period, strictness actions. |
| `shared.js` | Settings defaults, settings validation, tab counting and browser detection. Used by `background.js` and the popup. |
| `sound.js` | The beep and siren, made with WebAudio. |
| `popup.html`, `popup.js` | Settings and the live tab count. |
| `confirm.html`, `confirm.js` | Medium mode confirmation page. |
| `blocked.html`, `blocked.js` | Strict mode countdown page. |
| `offscreen.html`, `offscreen.js` | Chromium browsers only: plays the sound from `sound.js`. |
| `icons/` | Placeholder icons (16, 48, 128 px). |
| `scripts/build.sh` | Builds one zip per browser into `dist/`. |

## Releases

If you create a GitHub release with a tag like `1.2.0`, the `Release` workflow runs. The workflow sets the manifest version from the tag, runs `scripts/build.sh`, and attaches `tabocalypse-chrome-1.2.0.zip` and `tabocalypse-firefox-1.2.0.zip` to the release. If the tag does not look like `1.2.3`, the workflow fails.

After the zips are attached, the `publish-chrome` job uploads the Chrome zip to the Chrome Web Store and submits it for review. The job skips draft and prerelease releases. If any Chrome Web Store secret is empty, the job skips the upload. Every Saturday at 07:00 UTC, the `Store access check` workflow makes sure that the credentials still work. You can also run it by hand.

The `publish-firefox` job does the same for Firefox Add-ons (AMO) with `web-ext sign`. It submits the version for review and does not wait for the result. The access check covers both stores.

| Store | Secrets |
| --- | --- |
| Chrome Web Store | `CWS_PUBLISHER_ID`, `CWS_EXTENSION_ID`, `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN` |
| Firefox Add-ons (AMO) | `AMO_JWT_ISSUER`, `AMO_JWT_SECRET` (from Tools > Manage API Keys on addons.mozilla.org) |

## Privacy

Tabocalypse collects no data and makes no network requests. Read the full [privacy policy](PRIVACY.md).

## Known limitations

- The new tab opens before the extension can react. In Medium mode, a request that starts before the extension reacts can still reach the site.
- If a new tab does not start a navigation within about 1.5 seconds, "Open anyway" opens the new tab page.
- If you turn the extension off and on in the browser's extension page, the next new tab starts a 30 second grace period. Use the Enable and Disable buttons in the popup instead.
- Strict mode also closes tabs that other extensions or apps open.
- If the browser or the operating system mutes audio, you do not hear the beep.
- Firefox does not count tabs in private windows unless you allow the extension to run in private windows.

## License

MIT. See [LICENSE](LICENSE).
