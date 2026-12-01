// La Milpa — sonidos sintetizados. Ningún archivo de audio: cada sonido
// es un pequeño parche de WebAudio hecho en código. El contexto se crea
// con el primer gesto del jugador, para no pelear con el navegador.
let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  unlock() {
    audio();
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  recoger() {
    tone(520, 0.09, 'triangle', 0.16);
    setTimeout(() => tone(760, 0.08, 'triangle', 0.12), 55);
  },
  guardar() {
    tone(880, 0.07, 'sine', 0.12, 1320);
  },
  cocinar() {
    tone(392, 0.12, 'triangle', 0.15);
    setTimeout(() => tone(523, 0.12, 'triangle', 0.15), 90);
    setTimeout(() => tone(659, 0.18, 'triangle', 0.15), 180);
  },
  fuego() {
    noise(0.5, 0.2, 900);
    tone(180, 0.4, 'sawtooth', 0.05, 90);
  },
  comer() {
    tone(300, 0.08, 'sine', 0.14, 420);
    setTimeout(() => tone(340, 0.08, 'sine', 0.12, 460), 80);
  },
  golpe() {
    noise(0.12, 0.28, 500);
    tone(140, 0.14, 'square', 0.12, 70);
  },
  dano() {
    tone(220, 0.22, 'sawtooth', 0.16, 110);
  },
  aullido() {
    // El aullido de un coyote, lejos en el monte.
    tone(620, 0.9, 'sine', 0.07, 940);
    setTimeout(() => tone(940, 0.7, 'sine', 0.05, 700), 350);
  },
  grunido() {
    // El Cadejo Negro: un gruñido bajo que sube como brasas.
    tone(90, 0.7, 'sawtooth', 0.14, 160);
    setTimeout(() => tone(70, 0.5, 'sawtooth', 0.1, 120), 200);
  },
  risita() {
    // El Duende se ríe cuando roba.
    [880, 1100, 990, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.07, 'sine', 0.09), i * 70));
  },
  grito() {
    // La Siguanaba muestra su cara de caballo.
    tone(1200, 0.5, 'sawtooth', 0.1, 300);
    noise(0.4, 0.14, 2400);
  },
  huida() {
    tone(500, 0.25, 'sine', 0.08, 240);
  },
  ganar() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 130));
  },
  perder() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 160));
  },
};
