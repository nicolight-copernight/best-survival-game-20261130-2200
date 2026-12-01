// La Milpa — música y sonidos sintetizados. Ningún archivo de audio:
// cada sonido y cada nota es un pequeño parche de WebAudio hecho en
// código. El contexto se crea con el primer gesto del jugador, para no
// pelear con el navegador (la música no puede arrancar sola).
//
// La música es composición propia en código, con dos temas:
//   de día, una cumbia centroamericana (100 BPM, bajo marcado, percusión
//   con el patrón típico y melodía pegajosa de 16 compases);
//   de noche, una marimba melancólica (76 BPM, timbre de marimba: ataque
//   rápido y decaimiento largo, tonos puros con pocos armónicos).
// El juego cambia de tema solo con el ciclo día/noche. La tecla M
// silencia todo, efectos y música.
let ctx = null;
let master = null;
let muted = false;

// Contadores para comprobar en pruebas que la música suena de verdad.
const stats = { notes: 0, sfx: 0, theme: '', ctxState: '' };
if (typeof window !== 'undefined') window.__audioDebug = stats;

function audio() {
  if (muted) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// Nombre de nota ('C4', 'G#4', 'Bb3') a frecuencia en hercios.
function nf(name) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!m) return 440;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
  let semi = base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  let oct = Number(m[3]);
  if (semi < 0) { semi += 12; oct -= 1; }
  if (semi > 11) { semi -= 12; oct += 1; }
  const midi = oct * 12 + semi + 12;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Número MIDI a frecuencia (para los bajos, escritos como MIDI).
function mf(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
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
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
  stats.sfx += 1;
}

// Ruido programado a un instante exacto (para la percusión de la cumbia).
function noiseAt(ac, t, dur, vol, lowpass) {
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
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
}

function noise(dur, vol, lowpass) {
  const ac = audio();
  if (!ac) return;
  noiseAt(ac, ac.currentTime, dur, vol, lowpass);
}

// --- Voces de la música (siempre programadas a un instante t) ---

// Melodía de cumbia: onda cuadrada, sonido de videojuego retro.
function leadNote(ac, freq, t, dur, vol) {
  const o = ac.createOscillator();
  o.type = 'square';
  o.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.05));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
  stats.notes += 1;
}

// Bajo: onda triangular, redondo y marcado.
function bassNote(ac, freq, t, dur, vol) {
  const o = ac.createOscillator();
  o.type = 'triangle';
  o.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.06));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
  stats.notes += 1;
}

// Marimba: seno puro con un poco de segundo armónico, ataque instantáneo
// y decaimiento exponencial largo, como la marimba de Guatemala.
function marimbaNote(ac, freq, t, dur, vol) {
  const o1 = ac.createOscillator();
  o1.type = 'sine';
  o1.frequency.value = freq;
  const o2 = ac.createOscillator();
  o2.type = 'triangle';
  o2.frequency.value = freq * 2;
  const g1 = ac.createGain();
  const g2 = ac.createGain();
  g1.gain.setValueAtTime(vol, t);
  g1.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g2.gain.setValueAtTime(vol * 0.25, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.7);
  o1.connect(g1);
  g1.connect(master);
  o2.connect(g2);
  g2.connect(master);
  o1.start(t);
  o1.stop(t + dur + 0.05);
  o2.start(t);
  o2.stop(t + dur + 0.05);
  stats.notes += 1;
}

// El "tum" grave de la cumbia (tambor en los tiempos 1 y 3).
function tumNote(ac, t, vol) {
  const o = ac.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(55, t + 0.16);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + 0.22);
  stats.notes += 1;
}

// El "chick" de la cumbia (güiro/maracas en los contratiempos).
function chickNote(ac, t, vol, cutoff = 6000) {
  noiseAt(ac, t, 0.05, vol, cutoff);
  stats.notes += 1;
}

// --- Las melodías: [paso (semicorchea), nota, duración en semicorcheas] ---

// Cumbia de día (100 BPM, 16 compases): frase A (C-F-G-C) y frase B
// (Am-F-C-G). Melodía con principio y fin: sube, contesta y resuelve.
const CUMBIA_MELODY = [
  [[0, 'E5', 2], [2, 'G5', 2], [4, 'C6', 2], [6, 'G5', 2], [8, 'E5', 2], [10, 'D5', 2], [12, 'E5', 4]],
  [[0, 'F5', 2], [2, 'A5', 2], [4, 'C6', 2], [6, 'A5', 2], [8, 'G5', 2], [10, 'F5', 2], [12, 'E5', 4]],
  [[0, 'D5', 2], [2, 'G5', 2], [4, 'B5', 2], [6, 'G5', 2], [8, 'D5', 2], [10, 'E5', 2], [12, 'D5', 4]],
  [[0, 'E5', 2], [2, 'G5', 2], [4, 'E5', 2], [6, 'C5', 2], [8, 'D5', 2], [10, 'E5', 2], [12, 'C5', 4]],
  [[0, 'E5', 2], [2, 'G5', 2], [4, 'C6', 4], [8, 'B5', 2], [10, 'A5', 2], [12, 'G5', 4]],
  [[0, 'A5', 2], [2, 'C6', 2], [4, 'A5', 2], [6, 'F5', 2], [8, 'E5', 2], [10, 'D5', 2], [12, 'C5', 4]],
  [[0, 'D5', 2], [2, 'G5', 2], [4, 'B5', 2], [6, 'D6', 2], [8, 'B5', 2], [10, 'A5', 2], [12, 'G5', 4]],
  [[0, 'C6', 4], [4, 'G5', 2], [6, 'E5', 2], [8, 'D5', 2], [10, 'C5', 6]],
  [[0, 'A5', 2], [2, 'C6', 2], [4, 'E6', 2], [6, 'C6', 2], [8, 'A5', 2], [10, 'G5', 2], [12, 'E5', 4]],
  [[0, 'F5', 2], [2, 'A5', 2], [4, 'C6', 2], [6, 'A5', 2], [8, 'F5', 2], [10, 'E5', 2], [12, 'D5', 4]],
  [[0, 'E5', 2], [2, 'G5', 2], [4, 'C6', 2], [6, 'G5', 2], [8, 'E5', 2], [10, 'D5', 2], [12, 'E5', 4]],
  [[0, 'D5', 2], [2, 'G5', 2], [4, 'B5', 2], [6, 'D6', 2], [8, 'G5', 2], [10, 'F5', 2], [12, 'E5', 4]],
  [[0, 'E5', 2], [2, 'A5', 2], [4, 'C6', 2], [6, 'E6', 2], [8, 'D6', 2], [10, 'C6', 2], [12, 'B5', 4]],
  [[0, 'A5', 2], [2, 'C6', 2], [4, 'F6', 2], [6, 'E6', 2], [8, 'D6', 2], [10, 'C6', 2], [12, 'A5', 4]],
  [[0, 'B5', 2], [2, 'D6', 2], [4, 'G6', 2], [6, 'F6', 2], [8, 'E6', 2], [10, 'D6', 2], [12, 'B5', 4]],
  [[0, 'C6', 4], [4, 'B5', 2], [6, 'A5', 2], [8, 'G5', 2], [10, 'E5', 2], [12, 'C5', 4]],
];
// Bajos de la cumbia (MIDI): C F G C | C F G C | Am F C G | Am F G C.
const CUMBIA_BASS = [36, 41, 43, 36, 36, 41, 43, 36, 45, 41, 36, 43, 45, 41, 43, 36];

// Marimba de noche (76 BPM, 8 compases, la menor): lenta, melancólica,
// con notas largas que se dejan sonar y redobles suaves. Am-Em-F-E-Am-Dm-E-Am.
const MARIMBA_MELODY = [
  [[0, 'A4', 4], [4, 'C5', 4], [8, 'E5', 4], [12, 'C5', 4]],
  [[0, 'B4', 4], [4, 'E5', 4], [8, 'G5', 4], [12, 'E5', 4]],
  [[0, 'A4', 4], [4, 'C5', 4], [8, 'F5', 8]],
  [[0, 'G#4', 4], [4, 'B4', 4], [8, 'E5', 8]],
  [[0, 'A4', 4], [4, 'E5', 4], [8, 'A5', 8]],
  [[0, 'A4', 4], [4, 'F5', 4], [8, 'D5', 4], [12, 'F5', 4]],
  [[0, 'G#4', 4], [4, 'B4', 4], [8, 'E5', 4], [12, 'D5', 4]],
  [[0, 'C5', 4], [4, 'B4', 4], [8, 'A4', 8]],
];
// Bajos de la marimba (MIDI): A E F E | A D E A.
const MARIMBA_BASS = [45, 40, 41, 40, 45, 38, 40, 45];

const THEMES = {
  day: { bpm: 100, melody: CUMBIA_MELODY, bass: CUMBIA_BASS },
  night: { bpm: 76, melody: MARIMBA_MELODY, bass: MARIMBA_BASS },
};

// --- El motor de la música: programa notas por delante, en bucle ---
export const music = {
  theme: 'day',
  pending: null,
  bar: 0,
  step: 0,
  nextT: 0,
  timer: null,
  started: false,

  start() {
    if (this.started) return;
    const ac = audio();
    if (!ac) return;
    this.started = true;
    this.theme = 'day';
    this.pending = null;
    this.bar = 0;
    this.step = 0;
    this.nextT = ac.currentTime + 0.08;
    stats.theme = 'day';
    this.timer = setInterval(() => this.tick(), 90);
  },

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.started = false;
    this.nextT = 0;
    this.theme = '';
    stats.theme = '';
  },

  // El juego pide el tema que toca; el cambio cae al empezar el compás
  // siguiente, para no cortar la melodía a la mitad.
  setTheme(name) {
    if (!this.started) return;
    if (name !== this.theme) this.pending = name;
  },

  stepDur() {
    return 60 / THEMES[this.theme].bpm / 4;
  },

  bars() {
    return THEMES[this.theme].melody.length;
  },

  tick() {
    if (!ctx || muted || (typeof document !== 'undefined' && document.hidden)) {
      this.nextT = 0;
      return;
    }
    const ac = ctx;
    if (ac.state === 'suspended') void ac.resume();
    stats.ctxState = ac.state;
    stats.theme = this.theme;
    if (!this.nextT || this.nextT < ac.currentTime - 0.05) {
      this.nextT = ac.currentTime + 0.08;
    }
    const ahead = ac.currentTime + 0.25;
    let guard = 0;
    while (this.nextT < ahead && guard < 48) {
      guard += 1;
      this.scheduleStep(this.nextT);
      this.nextT += this.stepDur();
      this.step += 1;
      if (this.step >= 16) {
        this.step = 0;
        this.bar += 1;
        if (this.bar >= this.bars()) this.bar = 0;
        if (this.pending) {
          this.theme = this.pending;
          this.pending = null;
          this.bar = 0;
          stats.theme = this.theme;
        }
      }
    }
  },

  scheduleStep(t) {
    const th = THEMES[this.theme];
    const sd = this.stepDur();
    for (const [s, name, len] of th.melody[this.bar]) {
      if (s !== this.step) continue;
      const dur = len * sd;
      if (this.theme === 'day') {
        leadNote(ctx, nf(name), t, dur, 0.085);
      } else {
        marimbaNote(ctx, nf(name), t, 1.7, 0.15);
        marimbaNote(ctx, nf(name) * 2, t, 1.2, 0.05);
        if (len >= 8) marimbaNote(ctx, nf(name), t + 4 * sd, 1.7, 0.075);
      }
    }
    const root = th.bass[this.bar];
    const fifth = root + 7;
    if (this.theme === 'day') {
      if (this.step === 0) bassNote(ctx, mf(root), t, 4 * sd, 0.16);
      if (this.step === 4) bassNote(ctx, mf(fifth), t, 4 * sd, 0.16);
      if (this.step === 8) bassNote(ctx, mf(root), t, 4 * sd, 0.16);
      if (this.step === 12) bassNote(ctx, mf(fifth), t, 2 * sd, 0.14);
      if (this.step === 14) bassNote(ctx, mf(root), t, 2 * sd, 0.14);
      if (this.step === 0 || this.step === 8) tumNote(ctx, t, 0.22);
      if (this.step === 4 || this.step === 12) chickNote(ctx, t, 0.07);
      if (this.step === 2 || this.step === 6 || this.step === 10 || this.step === 14) {
        chickNote(ctx, t, 0.045, 3200);
      }
    } else {
      if (this.step === 0) marimbaNote(ctx, mf(root), t, 2.2, 0.11);
      if (this.step === 8) marimbaNote(ctx, mf(fifth), t, 2.2, 0.1);
    }
  },
};

export const sfx = {
  unlock() {
    audio();
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  // Fanfarria corta al empezar la partida: que se oiga algo de inmediato.
  jingle() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => setTimeout(
      () => tone(f, i === notes.length - 1 ? 0.4 : 0.12, 'triangle', 0.22),
      i * 110,
    ));
  },
  recoger() {
    tone(520, 0.09, 'triangle', 0.24);
    setTimeout(() => tone(760, 0.08, 'triangle', 0.18), 55);
  },
  guardar() {
    tone(880, 0.07, 'sine', 0.18, 1320);
  },
  cocinar() {
    tone(392, 0.12, 'triangle', 0.22);
    setTimeout(() => tone(523, 0.12, 'triangle', 0.22), 90);
    setTimeout(() => tone(659, 0.18, 'triangle', 0.22), 180);
  },
  fuego() {
    noise(0.5, 0.28, 900);
    tone(180, 0.4, 'sawtooth', 0.08, 90);
  },
  comer() {
    tone(300, 0.08, 'sine', 0.2, 420);
    setTimeout(() => tone(340, 0.08, 'sine', 0.18, 460), 80);
  },
  golpe() {
    noise(0.12, 0.36, 500);
    tone(140, 0.14, 'square', 0.18, 70);
  },
  dano() {
    tone(220, 0.22, 'sawtooth', 0.24, 110);
  },
  aullido() {
    // El aullido de un coyote, lejos en el monte.
    tone(620, 0.9, 'sine', 0.12, 940);
    setTimeout(() => tone(940, 0.7, 'sine', 0.09, 700), 350);
  },
  grunido() {
    // El Cadejo Negro: un gruñido bajo que sube como brasas.
    tone(90, 0.7, 'sawtooth', 0.2, 160);
    setTimeout(() => tone(70, 0.5, 'sawtooth', 0.15, 120), 200);
  },
  risita() {
    // El Duende se ríe cuando roba.
    [880, 1100, 990, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.07, 'sine', 0.14), i * 70));
  },
  grito() {
    // La Siguanaba muestra su cara de caballo.
    tone(1200, 0.5, 'sawtooth', 0.16, 300);
    noise(0.4, 0.2, 2400);
  },
  huida() {
    tone(500, 0.25, 'sine', 0.12, 240);
  },
  ganar() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.2), i * 130));
  },
  perder() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.18), i * 160));
  },
};
