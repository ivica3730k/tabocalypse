// Chrome only: offscreen document that plays the warning sound from sound.js.

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.target === 'offscreen' && msg.type === 'beep') angryBeep();
});
