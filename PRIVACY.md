# Privacy policy

Effective date: 10 December 2026

Tabocalypse does not collect, store, sell or share any personal data. The extension does not send data to the developer or to any other server. It makes no network requests.

## Data on your device

Tabocalypse keeps a small amount of data in your browser to work:

| Data | Where | How long |
| --- | --- | --- |
| Settings: tab limit, strictness, pinned tab option, on or off | `storage.sync` | Until you remove the extension |
| The address of a newly opened tab, while the confirmation page is shown | `storage.session` and memory | Until the tab closes or the browser closes |
| The time of the startup grace period | `storage.session` | Until the browser closes |

If you turn on sync in your browser, the browser syncs your settings between your devices through your Google or Mozilla account. The browser vendor handles that sync. The developer cannot see the data.

## Permissions

| Permission | Use |
| --- | --- |
| `tabs` | Counts the open tabs, and redirects or closes a new tab when you are over your limit. |
| `webNavigation` | Reads the address of a new tab before it loads, so that "Open anyway" can open it. |
| `storage` | Saves your settings and the short-lived data in the table above. |
| `notifications` | Shows a warning when you are over your limit. |
| `offscreen` (Chrome, Edge, Brave) | Plays the warning sound. |

Tabocalypse reads tab addresses only on your device. It does not record your browsing history.

## Changes

If this policy changes, the new version is published in this file with a new effective date.

## Contact

To ask a question about this policy, open an issue at https://github.com/ivica3730k/tabocalypse/issues.
