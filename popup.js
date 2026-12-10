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
  enable: document.getElementById('enable'),
  disable: document.getElementById('disable'),
};

let settings = { ...DEFAULTS };

async function renderCount() {
  const n = await countTabs(settings.excludePinned);
  const over = settings.enabled && n > settings.limit;
  els.count.textContent = `${n} / ${settings.limit}`;
  els.count.classList.toggle('over', over);
  if (!settings.enabled) els.status.textContent = 'Disabled. The tabs roam free.';
  else if (over) els.status.textContent = 'The Tabocalypse is upon you.';
  else if (n === settings.limit) els.status.textContent = 'At the brink. One more and it begins.';
  else els.status.textContent = `${settings.limit - n} tab${settings.limit - n === 1 ? '' : 's'} until the end.`;
}

function renderForm() {
  els.limit.value = settings.limit;
  els.strictness.value = settings.strictness;
  els.excludePinned.checked = settings.excludePinned;
  els.strictHint.textContent = HINTS[settings.strictness];
  renderPower();
}

function renderPower() {
  els.enable.setAttribute('aria-pressed', String(settings.enabled));
  els.disable.setAttribute('aria-pressed', String(!settings.enabled));
  document.body.classList.toggle('off', !settings.enabled);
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
  const { limit } = normalizeSettings({ ...settings, limit: els.limit.value });
  els.limit.value = limit;
  save({ limit });
});
els.enable.addEventListener('click', () => save({ enabled: true }).then(renderPower));
els.disable.addEventListener('click', () => save({ enabled: false }).then(renderPower));
els.strictness.addEventListener('change', () => save({ strictness: els.strictness.value }));
els.excludePinned.addEventListener('change', () => save({ excludePinned: els.excludePinned.checked }));

chrome.tabs.onCreated.addListener(renderCount);
chrome.tabs.onRemoved.addListener(() => setTimeout(renderCount, 50));
chrome.tabs.onUpdated.addListener((_id, info) => {
  if ('pinned' in info) renderCount();
});

(async () => {
  settings = await getSettings();
  renderForm();
  renderCount();
})();
