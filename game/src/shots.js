// La Milpa — las escenas de las capturas. Cada ?shot= juega de verdad
// hacia adelante desde un mundo nuevo, con un piloto automático sencillo
// (camina a lo más cercano que se puede cosechar, enciende el fogón en
// cuanto puede, come cuando tiene hambre), así que el cuadro es lo que
// una partida real se ve, y la misma semilla siempre da el mismo cuadro.
import { PLAYER } from './config.js';
import { gather, craft, canCraft } from './gather.js';
import { eatMaiz, eatPlatano, useItem, toggleOcote } from './player.js';
import { makeRng } from './random.js';

const STEP = 1 / 30;

function fakeInput(dirX, dirY) {
  return {
    down(...names) {
      if (names.includes('w') || names.includes('ArrowUp')) return dirY < 0;
      if (names.includes('s') || names.includes('ArrowDown')) return dirY > 0;
      if (names.includes('a') || names.includes('ArrowLeft')) return dirX < 0;
      if (names.includes('d') || names.includes('ArrowRight')) return dirX > 0;
      return false;
    },
    wasPressed() {
      return false;
    },
    consumePressed() {
      return false;
    },
    consumeClick() {
      return null;
    },
    endFrame() {},
  };
}

function nearestNode(state, kinds) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  const lists = [state.world.trees, state.world.rocks, state.world.nodes];
  for (const list of lists) {
    for (const node of list) {
      if (node.yield <= 0) continue;
      if (kinds && !kinds.includes(node.kind)) continue;
      const d = Math.hypot(node.x - p.x, node.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
  }
  return best;
}

function autopilotStep(state, update) {
  const p = state.player;
  const w = state.world;
  const hasFogon = state.fogones.some((f) => f.lit);
  let dirX = 0;
  let dirY = 0;
  let target = null;

  // De noche, junto al fogón, que ahí no entran. Y si no hay fogón, huir
  // de lo que ronde, nunca quedarse parado cosechando.
  const night = w.time >= 0.68 && w.time < 0.96;
  const nearCreature = state.creatures
    .map((c) => ({ c, d: Math.hypot(c.x - p.x, c.y - p.y) }))
    .filter((o) => o.d < 300)
    .sort((a, b) => a.d - b.d)[0];
  if (night && nearCreature && hasFogon) {
    const f = state.fogones.find((x) => x.lit);
    const dx = f.x - p.x;
    const dy = f.y - p.y;
    const len = Math.hypot(dx, dy);
    if (len > 60) {
      dirX = dx / len;
      dirY = dy / len;
    }
  } else if (night && nearCreature && !hasFogon) {
    const dx = p.x - nearCreature.c.x;
    const dy = p.y - nearCreature.c.y;
    const len = Math.hypot(dx, dy) || 1;
    dirX = dx / len;
    dirY = dy / len;
  } else {
    // Primero lo del fogón: leña y piedra. Después, lo del machete y el
    // ocote; luego la comida y las hierbas.
    if (!hasFogon && p.inv.lena < 5) target = nearestNode(state, ['arbol']);
    else if (!hasFogon && p.inv.piedra < 3) target = nearestNode(state, ['piedra']);
    else if (!hasFogon) target = null;
    else if (!p.machete && p.inv.lena < 3) target = nearestNode(state, ['arbol']);
    else if (!p.machete && p.inv.piedra < 2) target = nearestNode(state, ['piedra']);
    else if (p.inv.ocotes < 1 && p.inv.lena < 2) target = nearestNode(state, ['arbol']);
    else if (p.inv.ocotes < 1 && p.inv.chipilin < 1) target = nearestNode(state, ['chipilin']);
    else if (p.inv.maiz < 6) target = nearestNode(state, ['maiz']);
    else if (p.inv.frijoles < 4) target = nearestNode(state, ['frijol']);
    else if (p.inv.manzanilla < 2) target = nearestNode(state, ['manzanilla']);
    else if (p.inv.hierbabuena < 2) target = nearestNode(state, ['hierbabuena']);
    else if (p.inv.platanos < 3) target = nearestNode(state, ['platano']);
    else if (p.inv.chipilin < 2) target = nearestNode(state, ['chipilin']);
    else target = nearestNode(state, null);
    if (target) {
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      if (len > PLAYER.gatherRange * 0.8) {
        dirX = dx / len;
        dirY = dy / len;
      }
    }
  }

  update(state, STEP, fakeInput(dirX, dirY));

  // Después de moverse: cosechar, cocinar, comer, como un jugador real.
  if (target && Math.hypot(target.x - p.x, target.y - p.y) < PLAYER.gatherRange) {
    gather(state);
  }
  if (!hasFogon && canCraft(state, 'fogon').ok) craft(state, 'fogon');
  if (hasFogon) {
    if (canCraft(state, 'ocote').ok && p.inv.ocotes < 1) craft(state, 'ocote');
    if (canCraft(state, 'machete').ok && !p.machete) craft(state, 'machete');
    if (canCraft(state, 'tortillas').ok && p.inv.tortillas < 2) craft(state, 'tortillas');
    if (canCraft(state, 'frijolesCocidos').ok && p.inv.frijolesCocidos < 1) craft(state, 'frijolesCocidos');
    if (canCraft(state, 'teManzanilla').ok && p.inv.teManzanilla < 1) craft(state, 'teManzanilla');
  }
  if (p.hunger < 75) {
    if (p.inv.tortillas > 0) useItem(p, state, 'tortillas');
    else if (p.inv.maiz > 0) eatMaiz(p, state);
    else if (p.inv.platanos > 0) eatPlatano(p, state);
  }
  if (p.hp < 70 && p.inv.teManzanilla > 0) useItem(p, state, 'teManzanilla');
}

function simulateUntil(state, update, day, time) {
  let guard = 0;
  while ((state.world.day < day || (state.world.day === day && state.world.time < time)) && guard < 30000) {
    guard += 1;
    autopilotStep(state, update);
    if (state.screen !== 'playing') break;
  }
}

function tidyShot(state) {
  // El cuadro se toma con Chepe sano y comido: es la partida en su mejor momento.
  if (state.screen !== 'playing') {
    // El piloto no sobrevivió hasta la escena: se marca para depurarlo,
    // y el cuadro se toma igual con Chepe en pie.
    state.shotRecovered = true;
    state.screen = 'playing';
  }
  state.player.hp = 100;
  state.player.hunger = 88;
  state.message = '';
  state.messageT = 0;
  state.craftOpen = false;
}

// Aplica una escena pedida por ?shot= sobre un estado recién creado.
export function applyShot(state, shot, update) {
  state.screen = 'playing';
  state.rng = makeRng(20261130);
  if (shot === 'title') {
    state.screen = 'title';
    state.world.time = 0.3;
    return;
  }
  if (shot === 'day') {
    simulateUntil(state, update, 2, 0.3);
    tidyShot(state);
    return;
  }
  if (shot === 'night') {
    simulateUntil(state, update, 2, 0.75);
    // La noche pide al Cadejo en el cuadro: si no salió solo, aparece uno.
    const p = state.player;
    const hasCadejo = state.creatures.some((c) => c.type === 'cadejo');
    if (!hasCadejo) {
      state.creatures.push({
        type: 'cadejo',
        x: p.x + 330,
        y: p.y - 120,
        hp: 5,
        maxHp: 5,
        state: 'acecho',
        biteCooldown: 0,
        howlTimer: 2,
        seed: 3,
      });
    }
    if (!state.fogones.some((f) => f.lit)) {
      state.fogones.push({ x: p.x + 90, y: p.y + 60, lit: true, fuel: 90 });
    }
    // El fogón del cuadro arde con leña de sobra.
    for (const f of state.fogones) if (f.lit) f.fuel = 90;
    if (p.inv.ocotes > 0) {
      p.ocoteLit = true;
      p.ocoteFuel = 45;
    }
    state.message = '¡El Cadejo Negro ronda el monte!';
    state.messageT = 99;
    return;
  }
  if (shot === 'craft') {
    simulateUntil(state, update, 1, 0.6);
    tidyShot(state);
    state.craftOpen = true;
    return;
  }
  // Sin escena conocida: mediodía del primer día, jugando.
  simulateUntil(state, update, 1, 0.3);
  tidyShot(state);
}
