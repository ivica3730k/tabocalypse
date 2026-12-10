# Tabocalypse

Tabocalypse is a browser extension for Chrome, other Chromium browsers (Edge, Brave) and Firefox 140 or later. When you open too many tabs, it shouts at you. One Manifest V3 build runs in all of them.

## Screenshots

| Popup | Medium mode | Strict mode |
| --- | --- | --- |
| ![Popup with the tab count and settings](screenshots/popup.png) | ![Confirmation page with Close it and Open anyway](screenshots/confirm.png) | ![Blocked page with the countdown](screenshots/blocked.png) |

## Download

Download `tabocalypse-<version>.zip` from the [latest release](https://github.com/ivica3730k/tabocalypse/releases/latest) and unzip it. The same zip works in every supported browser. You can also clone this repository and use the folder directly.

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

Firefox removes a temporary add-on when it restarts. For a permanent install, the add-on must be signed by Mozilla.

## Settings

Click the toolbar icon to open the popup. The popup shows the current tab count against the limit. Changes save immediately to `storage.sync`.

| Setting | Default | Effect |
| --- | --- | --- |
| Tab limit | 10 | When the count is over the limit, a new tab triggers. |
| Strictness | Low | Low: beep and notification. Medium: confirmation page. Strict: the tab closes after 5 seconds. |
| Exclude pinned tabs | On | Pinned tabs do not count. |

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

## Releases

If you create a GitHub release with a tag like `1.2.0`, the `Release` workflow runs. The workflow sets the manifest version from the tag, builds `tabocalypse-1.2.0.zip`, and attaches the zip to the release. The same zip works in Chromium browsers and Firefox. If the tag does not look like `1.2.3`, the workflow fails.

The repository has 4 empty secrets for a later Chrome Web Store step: `CWS_EXTENSION_ID`, `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN`. The workflow does not use them yet.

## Known limitations

- The new tab opens before the extension can react. In Medium mode, a request that starts before the extension reacts can still reach the site.
- If a new tab does not start a navigation within about 1.5 seconds, "Open anyway" opens the new tab page.
- If you disable and enable the extension during a session, the next new tab starts a 30 second grace period.
- Strict mode also closes tabs that other extensions or apps open.
- If the browser or the operating system mutes audio, you do not hear the beep.
- Firefox reports `offscreen` as an unknown permission. Firefox ignores the permission and the extension still loads.
- Firefox does not count tabs in private windows unless you allow the extension to run in private windows.
