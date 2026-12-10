const DEFAULTS = { limit: 10, strictness: 'low', excludePinned: true };
const HINTS = {
  low: 'The tab stays open. You get a beep and a notification.',
  medium: 'New tabs land on a confirmation page first.',
  strict: 'New tabs are closed after a 5 second countdown.',
};

const els = {
  count: document.getElementById('count'),
  status: document.getElementById('status'),
  limit: document.getElementById('limit'),
  strictness: document.getElementById('strictness'),
  strictHint: document.getElementById('strictHint'),
  excludePinned: document.getElementById('excludePinned'),
  saved: document.getElementById('saved'),
};

let settings = { ...DEFAULTS };

async function renderCount() {
  const tabs = await chrome.tabs.query({});
  const n = tabs.filter((t) => !(settings.excludePinned && t.pinned)).length;
  const over = n > settings.limit;
  els.count.textContent = `${n} / ${settings.limit}`;
  els.count.classList.toggle('over', over);
  if (over) els.status.textContent = 'The Tabocalypse is upon you.';
  else if (n === settings.limit) els.status.textContent = 'At the brink. One more and it begins.';
  else els.status.textContent = `${settings.limit - n} tab${settings.limit - n === 1 ? '' : 's'} until the end.`;
}

function renderForm() {
  els.limit.value = settings.limit;
  els.strictness.value = settings.strictness;
  els.excludePinned.checked = settings.excludePinned;
  els.strictHint.textContent = HINTS[settings.strictness];
}

let savedTimer;
async function save(patch) {
  settings = { ...settings, ...patch };
  await chrome.storage.sync.set(patch);
  els.strictHint.textContent = HINTS[settings.strictness];
  els.saved.textContent = 'Saved';
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => (els.saved.textContent = ''), 1200);
  renderCount();
}

els.limit.addEventListener('change', () => {
  const n = parseInt(els.limit.value, 10);
  const limit = Number.isFinite(n) ? Math.min(999, Math.max(1, n)) : DEFAULTS.limit;
  els.limit.value = limit;
  save({ limit });
});
els.strictness.addEventListener('change', () => save({ strictness: els.strictness.value }));
els.excludePinned.addEventListener('change', () => save({ excludePinned: els.excludePinned.checked }));

chrome.tabs.onCreated.addListener(renderCount);
chrome.tabs.onRemoved.addListener(() => setTimeout(renderCount, 50));
chrome.tabs.onUpdated.addListener((_id, info) => {
  if ('pinned' in info) renderCount();
});

(async () => {
  settings = await chrome.storage.sync.get(DEFAULTS);
  renderForm();
  renderCount();
})();
