// Shared by the service worker and the popup. This is a classic script:
// background.js loads it with importScripts() in Chrome, the manifest
// background.scripts list loads it in Firefox, popup.html uses <script>.

const DEFAULTS = { enabled: true, limit: 10, strictness: 'low', excludePinned: true };
const STRICTNESS_LEVELS = ['low', 'medium', 'strict'];
const MAX_LIMIT = 999;
const IS_FIREFOX = chrome.runtime.getURL('').startsWith('moz-extension://');

function normalizeSettings(s) {
  const limit = parseInt(s.limit, 10);
  return {
    enabled: s.enabled !== false,
    limit: Number.isFinite(limit) ? Math.min(MAX_LIMIT, Math.max(1, limit)) : DEFAULTS.limit,
    strictness: STRICTNESS_LEVELS.includes(s.strictness) ? s.strictness : DEFAULTS.strictness,
    excludePinned: s.excludePinned !== false,
  };
}

async function getSettings() {
  return normalizeSettings(await chrome.storage.sync.get(DEFAULTS));
}

// ignoreTabId: in onRemoved the closed tab can still show up in query().
async function countTabs(excludePinned, ignoreTabId) {
  const tabs = await chrome.tabs.query({});
  return tabs.filter((t) => t.id !== ignoreTabId && !(excludePinned && t.pinned)).length;
}
