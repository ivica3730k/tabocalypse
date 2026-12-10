// Offscreen document: MV3 service workers cannot play audio, so the
// beep is synthesized here with WebAudio. No audio file needed.

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.target === 'offscreen' && msg.type === 'beep') angryBeep();
});

function angryBeep() {
  const ctx = new AudioContext();
  const pulses = 4;
  const pulseLen = 0.11;
  const gap = 0.05;
  const start = ctx.currentTime + 0.02;

  for (let i = 0; i < pulses; i++) {
    const t = start + i * (pulseLen + gap);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = i % 2 ? 440 : 330;
    // Short attack and release so the pulses do not click.
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
    gain.gain.setValueAtTime(0.12, t + pulseLen - 0.02);
    gain.gain.linearRampToValueAtTime(0, t + pulseLen);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + pulseLen);
  }

  const sirenStart = start + pulses * (pulseLen + gap) + 0.1;
  const sirenLen = nuclearSiren(ctx, sirenStart);

  const totalMs = (sirenStart - ctx.currentTime + sirenLen + 0.2) * 1000;
  setTimeout(() => ctx.close(), totalMs);
}

// Air-raid style wail: pitch rises and falls in cycles, with a slow
// vibrato and a second detuned voice for the alarm "beat".
function nuclearSiren(ctx, t) {
  const cycles = 2;
  const cycleLen = 1.2;
  const low = 380;
  const high = 920;
  const len = cycles * cycleLen;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.09, t + 0.15);
  gain.gain.setValueAtTime(0.09, t + len - 0.3);
  gain.gain.linearRampToValueAtTime(0, t + len);
  gain.connect(ctx.destination);

  const vibrato = ctx.createOscillator();
  const vibratoDepth = ctx.createGain();
  vibrato.frequency.value = 6;
  vibratoDepth.gain.value = 12;
  vibrato.connect(vibratoDepth);

  for (const [type, detune] of [['sawtooth', 0], ['square', 18]]) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.detune.value = detune;
    osc.frequency.setValueAtTime(low, t);
    for (let i = 0; i < cycles; i++) {
      const c = t + i * cycleLen;
      osc.frequency.exponentialRampToValueAtTime(high, c + cycleLen * 0.55);
      osc.frequency.exponentialRampToValueAtTime(low, c + cycleLen);
    }
    vibratoDepth.connect(osc.frequency);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + len);
  }

  vibrato.start(t);
  vibrato.stop(t + len);
  return len;
}
