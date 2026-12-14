// Tide & Tackle — synthesized sound: cast whoosh, bite plip, reel clicks,
// splash and a little catch arpeggio. WebAudio only, created on first input
// so the page stays silent until the player touches it.

let ac = null;

export function ensureAudio() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; }
  }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq, delay = 0) {
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.12, 900); tone(320, 0.3, 'sine', 0.05, 720); },
  plip() { tone(660, 0.14, 'sine', 0.14, 240); noise(0.12, 0.08, 1400); },
  bite() { tone(880, 0.1, 'square', 0.07); tone(1174, 0.14, 'square', 0.07, null, 0.09); },
  hook() { tone(523, 0.12, 'triangle', 0.16); tone(784, 0.16, 'triangle', 0.16, null, 0.08); },
  perfect() { [659, 880, 1318].forEach((f, i) => tone(f, 0.18, 'triangle', 0.16, null, i * 0.07)); },
  reel() { noise(0.05, 0.05, 2600); },
  splash() { noise(0.4, 0.16, 700); },
  snap() { tone(1400, 0.16, 'sawtooth', 0.1, 180); noise(0.15, 0.1, 3000); },
  caught(rarity) {
    const base = [523, 587, 659, 784, 1046];
    const notes = rarity >= 3 ? [523, 659, 784, 1046, 1318, 1568] : base.slice(0, 3 + rarity);
    notes.forEach((f, i) => tone(f, 0.24, 'triangle', 0.17, null, i * 0.09));
    noise(0.3, 0.1, 800);
  },
  coin() { tone(1318, 0.1, 'square', 0.06); tone(1760, 0.16, 'square', 0.06, null, 0.07); },
  buy() { sfx.coin(); tone(880, 0.14, 'triangle', 0.12, null, 0.05); },
  quest() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.15, null, i * 0.08)); },
  denied() { tone(196, 0.18, 'square', 0.08); },
};
