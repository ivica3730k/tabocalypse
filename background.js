// Tabocalypse background script: a service worker in Chrome, an event page
// in Firefox. The browser cannot block a tab before it opens, so everything
// here reacts right after chrome.tabs.onCreated fires.

// Firefox loads shared.js and sound.js from manifest background.scripts.
if (typeof importScripts === 'function') importScripts('shared.js');

const GRACE_MS = 30000;
const PENDING_TIMEOUT_MS = 1500;
const STRICT_FALLBACK_MS = 7000;
const NEWTAB_URL = IS_FIREFOX ? 'about:newtab' : 'chrome://newtab/';
// Firefox can refuse to navigate to about:newtab. about:home shows the same page.
const NEWTAB_FALLBACK_URL = IS_FIREFOX ? 'about:home' : NEWTAB_URL;
const EXT_ORIGIN = chrome.runtime.getURL('');
const EXT_PROTOCOLS = ['chrome-extension:', 'moz-extension:'];

// ---------- helpers ----------

// Serialize read-modify-write cycles on chrome.storage.session so that
// tabs opened at the same moment do not overwrite each other's state.
let lock = Promise.resolve();
function withLock(fn) {
  const run = lock.then(fn, fn);
  lock = run.catch(() => {});
  return run;
}

// fn mutates the stored value in place; its return value is passed through.
function mutateSession(key, fallback, fn) {
  return withLock(async () => {
    const value = (await chrome.storage.session.get(key))[key] ?? fallback;
    const result = fn(value);
    await chrome.storage.session.set({ [key]: value });
    return result;
  });
}

function isRealUrl(url) {
  return !!url && url !== 'about:blank' && !EXT_PROTOCOLS.some((p) => url.startsWith(p));
}

// Never navigate to script or extension URLs taken from a query string.
function safeTarget(url) {
  if (!url) return NEWTAB_URL;
  try {
    const { protocol } = new URL(url);
    if (['javascript:', 'data:', ...EXT_PROTOCOLS].includes(protocol)) return NEWTAB_URL;
    return url;
  } catch {
    return NEWTAB_URL;
  }
}

// ---------- badge ----------

async function updateBadge(ignoreTabId) {
  try {
    const s = await getSettings();
    const n = await countTabs(s.excludePinned, ignoreTabId);
    await chrome.action.setBadgeText({ text: s.enabled ? String(n) : 'OFF' });
    await chrome.action.setBadgeBackgroundColor({ color: s.enabled && n > s.limit ? '#d50000' : '#3a3a3a' });
    if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  } catch (e) {
    console.warn('Tabocalypse: badge update failed', e);
  }
}

// ---------- startup grace period ----------
// graceSource tells onInstalled whether onStartup already ran this session.

function inGracePeriod() {
  return withLock(async () => {
    let { graceUntil } = await chrome.storage.session.get('graceUntil');
    if (graceUntil === undefined) {
      // onCreated won the race against onStartup (session restore).
      graceUntil = Date.now() + GRACE_MS;
      await chrome.storage.session.set({ graceUntil, graceSource: 'lazy' });
    }
    return Date.now() < graceUntil;
  });
}

chrome.runtime.onStartup.addListener(() => {
  withLock(() =>
    chrome.storage.session.set({ graceUntil: Date.now() + GRACE_MS, graceSource: 'startup' })
  );
  updateBadge();
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  // No grace after install or extension update. 'chrome_update' happens at
  // browser start, so it keeps the grace period. If an extension update is
  // applied at browser start, onStartup wins and the grace period stays.
  if (reason === 'install' || reason === 'update') {
    withLock(async () => {
      const { graceSource } = await chrome.storage.session.get('graceSource');
      if (graceSource !== 'startup') {
        await chrome.storage.session.set({ graceUntil: 0, graceSource: 'installed' });
      }
    });
  }
  updateBadge();
});

// ---------- beep (offscreen document) ----------

let creatingOffscreen = null;

async function ensureOffscreen() {
  const url = chrome.runtime.getURL('offscreen.html');
  const existing = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [url],
  });
  if (existing.length) return;
  if (!creatingOffscreen) {
    creatingOffscreen = chrome.offscreen
      .createDocument({
        url: 'offscreen.html',
        reasons: ['AUDIO_PLAYBACK'],
        justification: 'Play the Tabocalypse warning beep',
      })
      .catch((e) => {
        // A parallel call created it first. That is fine.
        if (!String(e?.message).includes('single offscreen')) throw e;
      })
      .finally(() => {
        creatingOffscreen = null;
      });
  }
  await creatingOffscreen;
}

async function beep() {
  try {
    // Firefox has no offscreen API, but its background page can play audio.
    if (!chrome.offscreen) return angryBeep();
    await ensureOffscreen();
    await chrome.runtime.sendMessage({ target: 'offscreen', type: 'beep' });
  } catch (e) {
    console.warn('Tabocalypse: beep failed', e);
  }
}

// ---------- strictness actions ----------

function shout(count, limit) {
  beep();
  chrome.notifications.create(`tabocalypse-${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'The Tabocalypse is upon you',
    message: `You have ${count} tabs open. Your limit is ${limit}. Close something.`,
    priority: 2,
  });
}

async function sendToConfirm(tabId, url, count, limit) {
  const { allowed = [] } = await chrome.storage.session.get('allowed');
  if (allowed.includes(tabId)) return;
  const q = new URLSearchParams({ url: url || '', count, limit });
  await chrome.tabs.update(tabId, { url: chrome.runtime.getURL(`confirm.html?${q}`) }).catch(() => {});
}

async function blockTab(tabId, count, limit) {
  const q = new URLSearchParams({ count, limit });
  await chrome.tabs.update(tabId, { url: chrome.runtime.getURL(`blocked.html?${q}`) }).catch(() => {});
  // blocked.js closes the tab after its countdown. This is a backup.
  setTimeout(() => chrome.tabs.remove(tabId).catch(() => {}), STRICT_FALLBACK_MS);
}

async function allowAndOpen(tabId, url) {
  await mutateSession('allowed', [], (a) => {
    if (!a.includes(tabId)) a.push(tabId);
  });
  const target = safeTarget(url);
  try {
    await chrome.tabs.update(tabId, { url: target });
  } catch {
    if (target !== NEWTAB_FALLBACK_URL) {
      await chrome.tabs.update(tabId, { url: NEWTAB_FALLBACK_URL }).catch(() => {});
    }
  }
  // The user chose to go over the limit. Let it through, but still shout.
  const s = await getSettings();
  const count = await countTabs(s.excludePinned);
  if (count > s.limit) shout(count, s.limit);
}

// ---------- medium mode: pending tabs ----------

// Latest top-frame URL per tab from webNavigation.onBeforeNavigate. It fires
// before the request goes out, often before onCreated has stored the tab as
// pending. Memory is enough: the worker stays awake during these events.
const navUrls = new Map();

async function resolvePending(tabId, url) {
  const entry = await mutateSession('pending', {}, (p) => {
    const e = p[tabId];
    delete p[tabId];
    return e;
  });
  if (!entry) return; // already resolved, or the tab is gone
  if (!url) {
    // Last chance: the URL may have arrived before the pending entry was stored.
    try {
      const t = await chrome.tabs.get(tabId);
      const u = navUrls.get(tabId) || t.pendingUrl || t.url;
      if (isRealUrl(u)) url = u;
    } catch {
      return; // tab closed
    }
  }
  await sendToConfirm(tabId, url, entry.count, entry.limit);
}

// ---------- tab events ----------

chrome.tabs.onCreated.addListener(async (tab) => {
  updateBadge();
  if (await inGracePeriod()) return;

  const s = await getSettings();
  if (!s.enabled) return;
  if (s.excludePinned && tab.pinned) return;
  const count = await countTabs(s.excludePinned);
  if (count <= s.limit) return;

  if (s.strictness === 'low') return shout(count, s.limit);
  if (s.strictness === 'strict') return blockTab(tab.id, count, s.limit);

  const url = tab.pendingUrl || navUrls.get(tab.id) || tab.url;
  if (isRealUrl(url)) return sendToConfirm(tab.id, url, count, s.limit);

  await mutateSession('pending', {}, (p) => {
    p[tab.id] = { createdAt: Date.now(), count, limit: s.limit };
  });
  // The navigation can start while the entry above is being stored.
  const early = navUrls.get(tab.id);
  if (isRealUrl(early)) return resolvePending(tab.id, early);
  setTimeout(() => resolvePending(tab.id, ''), PENDING_TIMEOUT_MS);
});

chrome.webNavigation.onBeforeNavigate.addListener(async ({ tabId, frameId, url }) => {
  if (frameId !== 0 || !isRealUrl(url)) return;
  navUrls.set(tabId, url);
  const { pending = {} } = await chrome.storage.session.get('pending');
  // Redirecting now cancels the request before the page starts to load.
  if (pending[tabId]) resolvePending(tabId, url);
});

chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if ('pinned' in info) updateBadge();

  const { pending = {} } = await chrome.storage.session.get('pending');
  const now = Date.now();
  for (const [id, entry] of Object.entries(pending)) {
    const pendingId = Number(id);
    const expired = now - entry.createdAt > PENDING_TIMEOUT_MS;
    if (pendingId === tabId) {
      const u = info.url || tab.pendingUrl || tab.url;
      if (isRealUrl(u)) resolvePending(pendingId, u);
      else if (expired) resolvePending(pendingId, '');
    } else if (expired) {
      // The service worker was suspended and lost the timeout.
      resolvePending(pendingId, '');
    }
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  updateBadge(tabId);
  navUrls.delete(tabId);
  await mutateSession('pending', {}, (p) => {
    delete p[tabId];
  });
  await mutateSession('allowed', [], (a) => {
    const i = a.indexOf(tabId);
    if (i >= 0) a.splice(i, 1);
  });
});

chrome.tabs.onReplaced.addListener(() => updateBadge());

chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === 'sync') updateBadge();
});

// ---------- messages from confirm.html / blocked.html ----------

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.target === 'offscreen') return;
  const tabId = sender.tab?.id;
  if (sender.id !== chrome.runtime.id || !tabId || !sender.url?.startsWith(EXT_ORIGIN)) return;

  if (msg.type === 'openAnyway') allowAndOpen(tabId, msg.url);
  else if (msg.type === 'closeTab') chrome.tabs.remove(tabId).catch(() => {});
});

updateBadge();
