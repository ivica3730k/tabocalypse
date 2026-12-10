const params = new URLSearchParams(location.search);
const count = params.get('count');
const limit = params.get('limit');
if (count && limit) {
  document.getElementById('meta').textContent = `${count} tabs open. Limit: ${limit}. This tab closes itself.`;
}

const el = document.getElementById('countdown');
let remaining = 5;
el.textContent = remaining;

const timer = setInterval(() => {
  remaining -= 1;
  el.textContent = remaining;
  if (remaining <= 0) {
    clearInterval(timer);
    chrome.runtime.sendMessage({ type: 'closeTab' });
  }
}, 1000);
