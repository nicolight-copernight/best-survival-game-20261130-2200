// La Milpa — los seres del monte: la Siguanaba junto al aguada, el Duende
// que roba comida cuando el fogón está apagado, y el Sombrerón, que solo
// se deja ver un momento en el filo del monte. Ninguno se pelea como un
// coyote: a la Siguanaba se la evita, al Duende se lo espanta acercándose.
import { sfx } from './audio.js';

const FOOD_KEYS = ['tortillas', 'frijolesCocidos', 'atol', 'elotesAsados', 'maiz', 'platanos', 'frijoles', 'chipilin', 'loroco'];

export function spawnNightMyths(state) {
  const day = state.world.day;
  const rng = state.rng;
  state.mythsTonight = { siguanaba: false, duende: false, sombreron: false };

  // La Siguanaba sale junto al aguada desde la segunda noche.
  if (day >= 2 && rng.chance(0.55)) {
    const a = state.aguada;
    state.siguanaba = {
      x: a.x + rng.range(-a.rx, a.rx) * 0.7,
      y: a.y + rng.range(-a.ry, a.ry) * 0.7,
      state: 'espera',
      timer: 0,
    };
    state.mythsTonight.siguanaba = true;
    state.message = 'Cerca del agua, una mujer de pelo largo te mira de espaldas… no te acerques.';
    state.messageT = 4;
  }

  // El Duende sale si el fogón está apagado, o una de cada cuatro noches aunque arda.
  const fogonLit = state.fogones.some((f) => f.lit);
  if ((!fogonLit && rng.chance(0.8)) || rng.chance(0.22)) {
    const p = state.player;
    const angle = rng.next() * Math.PI * 2;
    state.duende = {
      x: p.x + Math.cos(angle) * 380,
      y: p.y + Math.sin(angle) * 380,
      state: 'acecha',
      stolen: null,
      timer: 0,
    };
    state.mythsTonight.duende = true;
  }

  // El Sombrerón solo se deja ver, un momento, en el filo del monte.
  if (rng.chance(0.35)) {
    const p = state.player;
    const angle = rng.next() * Math.PI * 2;
    state.sombreron = {
      x: Math.max(60, Math.min(state.world.width - 60, p.x + Math.cos(angle) * 520)),
      y: Math.max(60, Math.min(state.world.height - 60, p.y + Math.sin(angle) * 520)),
      timer: 9,
    };
    state.mythsTonight.sombreron = true;
  }
}

function stealFood(state) {
  const p = state.player;
  const available = FOOD_KEYS.filter((k) => (p.inv[k] || 0) > 0);
  if (available.length === 0) return null;
  const key = available[Math.floor(state.rng.next() * available.length)];
  p.inv[key] -= 1;
  return key;
}

export function updateMyths(state, dt) {
  const p = state.player;
  const rng = state.rng;

  // --- La Siguanaba ---
  const s = state.siguanaba;
  if (s) {
    s.timer += dt;
    const dist = Math.hypot(p.x - s.x, p.y - s.y);
    if (s.state === 'espera' && dist < 130) {
      s.state = 'revela';
      s.timer = 0;
      state.shake = 0.7;
      state.hurtFrom = { x: s.x, y: s.y, amount: 15, who: 'La Siguanaba' };
      state.message = '¡La Siguanaba volteó! Su cara es de caballo… ¡corre!';
      state.messageT = 3;
      sfx.grito();
    } else if (s.state === 'revela' && s.timer > 1.2) {
      state.siguanaba = null;
      spawnMist(state, s.x, s.y);
    } else if (s.state === 'espera' && s.timer > 40) {
      state.siguanaba = null;
    }
  }

  // --- El Duende ---
  const d = state.duende;
  if (d) {
    d.timer += dt;
    const dist = Math.hypot(p.x - d.x, p.y - d.y);
    if (d.state === 'acecha') {
      // Se arrastra hacia Chepe, despacio, como quien no quiere la cosa.
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const len = Math.hypot(dx, dy) || 1;
      d.x += (dx / len) * 55 * dt;
      d.y += (dy / len) * 55 * dt;
      if (dist < 95) {
        const stolen = stealFood(state);
        if (stolen) {
          d.stolen = stolen;
          d.state = 'huye';
          const names = { tortillas: 'unas tortillas', frijolesCocidos: 'los frijoles cocidos', atol: 'el atol', elotesAsados: 'los elotes asados', maiz: 'el maíz', platanos: 'los plátanos', frijoles: 'los frijoles', chipilin: 'el chipilín', loroco: 'el loroco' };
          state.message = `¡El Duende te robó ${names[stolen] || stolen}! ¡Espántalo acercándote!`;
          state.messageT = 3;
          sfx.risita();
        } else {
          // No llevaba nada que robar: el Duende se aburre y se va.
          d.state = 'huye';
        }
      }
    } else if (d.state === 'huye') {
      // Huye de Chepe; si lo alcanzas, suelta lo robado.
      const dx = d.x - p.x;
      const dy = d.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      d.x += (dx / len) * 235 * dt;
      d.y += (dy / len) * 235 * dt;
      if (dist < 70 && d.stolen) {
        state.pickups.push({ x: d.x, y: d.y, kind: d.stolen, count: 1 });
        state.message = '¡El Duende soltó lo robado! Recógelo del suelo.';
        state.messageT = 2.5;
        d.stolen = null;
      }
      if (dist > 800 || d.x < 20 || d.x > state.world.width - 20 || d.y < 20 || d.y > state.world.height - 20) {
        if (d.stolen) {
          state.message = 'El Duende se perdió en el monte con tu comida…';
          state.messageT = 2.5;
        }
        state.duende = null;
      }
    }
  }

  // --- El Sombrerón ---
  if (state.sombreron) {
    state.sombreron.timer -= dt;
    if (state.sombreron.timer <= 0) state.sombreron = null;
  }

  // Recoger lo que quedó tirado en el suelo.
  for (const pk of state.pickups) {
    if (Math.hypot(p.x - pk.x, p.y - pk.y) < 34) {
      p.inv[pk.kind] = (p.inv[pk.kind] || 0) + pk.count;
      pk.taken = true;
      sfx.guardar();
    }
  }
  state.pickups = state.pickups.filter((pk) => !pk.taken);
}

export function spawnMist(state, x, y) {
  for (let i = 0; i < 14; i += 1) {
    state.particles.push({
      kind: 'mist',
      x: x + (state.rng.next() - 0.5) * 60,
      y: y + (state.rng.next() - 0.5) * 40,
      vx: (state.rng.next() - 0.5) * 12,
      vy: -8 - state.rng.next() * 12,
      life: 1.6,
      maxLife: 1.6,
      size: 14 + state.rng.next() * 18,
    });
  }
}

export function clearNightMyths(state) {
  state.siguanaba = null;
  state.duende = null;
  state.sombreron = null;
}
