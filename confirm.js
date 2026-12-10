const params = new URLSearchParams(location.search);
const url = params.get('url') || '';
const count = params.get('count') || '?';
const limit = params.get('limit') || '?';

document.getElementById('count').textContent = `${count}/${limit}`;
document.getElementById('target').textContent = url ? url : 'A new, empty tab';

const buttons = document.querySelectorAll('button');
function disableAll() {
  buttons.forEach((b) => (b.disabled = true));
}

document.getElementById('open').addEventListener('click', () => {
  disableAll();
  chrome.runtime.sendMessage({ type: 'openAnyway', url });
});

document.getElementById('close').addEventListener('click', () => {
  disableAll();
  chrome.runtime.sendMessage({ type: 'closeTab' });
});
