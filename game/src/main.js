// La Milpa — el arranque, el bucle y las reglas que atan los módulos:
// título, juego, fin y victoria; el día que avanza, la noche que trae
// coyotes y seres del monte, y el fogón que se consume.
import { VIEW, DAYS_TO_WIN, PLAYER, FIRE, RECIPES } from './config.js';
import { createWorld, advanceWorld, isNight, nearestFire, fireFuelDrain } from './world.js';
import { createPlayer, updatePlayer, eatMaiz, eatPlatano, useItem, toggleOcote, hurtPlayer } from './player.js';
import { gather, craft, nearestGatherable, canCraft } from './gather.js';
import { spawnNightCreatures, updateCreatures, macheteAttack } from './enemies.js';
import { spawnNightMyths, updateMyths, clearNightMyths } from './myths.js';
import { createInput } from './input.js';
import { render, inventorySlots, craftPanelLayout } from './render.js';
import { applyShot } from './shots.js';
import { makeRng } from './random.js';
import { sfx, music } from './audio.js';

const NEAREST_LABEL = {
  arbol: 'leña del árbol',
  piedra: 'piedra',
  maiz: 'maíz',
  frijol: 'frijoles',
  chipilin: 'chipilín',
  loroco: 'loroco',
  platano: 'plátanos',
  manzanilla: 'manzanilla',
  hierbabuena: 'hierbabuena',
};

export function createGame(seed) {
  const world = createWorld(seed);
  return {
    seed,
    rng: makeRng(seed * 7919 + 13),
    world,
    player: createPlayer(world),
    fogones: [],
    creatures: [],
    siguanaba: null,
    duende: null,
    sombreron: null,
    pickups: [],
    particles: [],
    floaters: [],
    screen: 'title',
    craftOpen: false,
    message: '',
    messageT: 0,
    stats: { gathered: 0, crafted: 0, driven: 0 },
    animTime: 0,
    shake: 0,
    nearest: null,
    hurtFrom: null,
    mythsTonight: {},
  };
}

function spawnEmbers(state, dt) {
  for (const f of state.fogones) {
    if (!f.lit) continue;
    if (state.rng.chance(dt * 9)) {
      state.particles.push({
        kind: 'ember',
        x: f.x + (state.rng.next() - 0.5) * 16,
        y: f.y - 8,
        vx: (state.rng.next() - 0.5) * 12,
        vy: -34 - state.rng.next() * 26,
        life: 0.9,
        maxLife: 0.9,
        size: 2 + state.rng.next() * 2.5,
      });
    }
  }
}

function updateParticles(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const fl of state.floaters) {
    fl.y -= 22 * dt;
    fl.life -= dt;
  }
  state.floaters = state.floaters.filter((fl) => fl.life > 0);
}

function useInventoryClick(state, click) {
  for (const slot of inventorySlots()) {
    if (click.x >= slot.x && click.x <= slot.x + slot.w && click.y >= slot.y && click.y <= slot.y + slot.h) {
      const before = { ...state.player.inv };
      const ok = useItem(state.player, state, slot.key);
      if (ok) {
        sfx.comer();
        state.message = `Comiste ${slot.key === 'maiz' ? 'maíz' : slot.key}.`;
        state.messageT = 1.4;
      } else if (JSON.stringify(before) === JSON.stringify(state.player.inv)) {
        state.message = `No tienes ${slot.key}.`;
        state.messageT = 1.4;
      }
      return true;
    }
  }
  return false;
}

function useCraftClick(state, click) {
  const layout = craftPanelLayout();
  for (const rect of layout.rects) {
    if (click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h) {
      craft(state, rect.id);
      return true;
    }
  }
  return false;
}

function useGatherClick(state, click) {
  const p = state.player;
  const cam = {
    x: Math.max(0, Math.min(state.world.width - VIEW.width, p.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(state.world.height - VIEW.height, p.y - VIEW.height / 2)),
  };
  const wx = click.x + cam.x;
  const wy = click.y + cam.y;
  let best = null;
  let bestD = 46;
  for (const list of [state.world.trees, state.world.rocks, state.world.nodes]) {
    for (const node of list) {
      if (node.yield <= 0) continue;
      const d = Math.hypot(node.x - wx, node.y - wy);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
  }
  if (!best) return false;
  if (Math.hypot(best.x - p.x, best.y - p.y) > PLAYER.gatherRange) {
    state.message = 'Acércate más para cosechar eso.';
    state.messageT = 1.4;
    return true;
  }
  return gather(state);
}

export function update(state, dt, input) {
  state.animTime += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.4);
  if (state.messageT > 0) state.messageT -= dt;

  if (state.screen === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed(' ') || input.consumeClick()) {
      state.screen = 'playing';
      sfx.unlock();
      music.start();
      sfx.jingle();
      state.message = 'Cosecha, cocina y sobrevive 5 días.';
      state.messageT = 3;
    }
    updateParticles(state, dt);
    input.endFrame();
    return;
  }

  if (state.screen === 'gameover' || state.screen === 'victory') {
    if (input.consumePressed('r') || input.consumePressed('R') || input.wasPressed('Enter')) {
      resetGame(state);
    }
    updateParticles(state, dt);
    input.endFrame();
    return;
  }

  // --- Jugando ---
  const world = state.world;
  const p = state.player;

  if (input.consumePressed('r') || input.consumePressed('R')) {
    resetGame(state);
    input.endFrame();
    return;
  }
  if (input.consumePressed('m') || input.consumePressed('M')) {
    const muted = sfx.toggleMute();
    state.message = muted ? 'Sonido apagado (M para encenderlo).' : 'Sonido encendido.';
    state.messageT = 1.6;
  }

  // El reloj del monte.
  const crossed = advanceWorld(world, dt, state.rng);
  if (crossed.crossedDusk) {
    spawnNightCreatures(state);
    spawnNightMyths(state);
  }
  if (crossed.crossedDawn) {
    clearNightMyths(state);
    for (const c of state.creatures) c.state = 'huida';
    state.message = `Amaneció el día ${world.day}.`;
    state.messageT = 2.5;
  }
  // La música sigue al monte: cumbia de día, marimba de noche.
  music.setTheme(isNight(world) ? 'night' : 'day');
  if (world.day > DAYS_TO_WIN) {
    state.screen = 'victory';
    music.stop();
    sfx.ganar();
    input.endFrame();
    return;
  }

  // El fogón se consume; junto a él, bien comido, Chepe se recupera.
  for (const f of state.fogones) fireFuelDrain(f, dt, world);
  if (nearestFire(state, p.x, p.y, 150) && p.hunger > PLAYER.regenHungerNeeded && p.hp < PLAYER.maxHp) {
    p.hp = Math.min(PLAYER.maxHp, p.hp + PLAYER.regenNearFire * dt);
  }

  updatePlayer(p, input, state, dt);

  // Cosechar con E o con clic.
  if (input.consumePressed('e') || input.consumePressed('E')) gather(state);
  const click = input.consumeClick();
  if (click) {
    if (state.craftOpen) useCraftClick(state, click);
    else if (!useInventoryClick(state, click)) useGatherClick(state, click);
  }

  // La cocina del fogón.
  if (input.consumePressed('c') || input.consumePressed('C')) {
    state.craftOpen = !state.craftOpen;
    if (state.craftOpen) sfx.unlock();
  }
  if (state.craftOpen) {
    for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']) {
      if (input.consumePressed(key)) {
        const found = Object.entries(RECIPES).find(([, r]) => r.key === key);
        if (found) craft(state, found[0]);
      }
    }
    if (input.consumePressed('Escape')) state.craftOpen = false;
  } else {
    // Teclas rápidas del morral.
    if (input.consumePressed('1')) {
      if (eatMaiz(p, state)) sfx.comer();
    }
    if (input.consumePressed('2')) {
      if (eatPlatano(p, state)) sfx.comer();
    }
    if (input.consumePressed('3')) {
      if (toggleOcote(p, state)) {
        sfx.fuego();
        state.message = p.ocoteLit ? 'Encendiste el ocote.' : 'Apagaste el ocote.';
        state.messageT = 1.6;
      }
    }
    if (input.consumePressed('4')) {
      if (useItem(p, state, 'teManzanilla')) {
        sfx.comer();
        state.message = 'Tomaste té de manzanilla. Te sientes mejor.';
        state.messageT = 1.8;
      } else {
        state.message = 'No tienes té de manzanilla. Hazlo en el fogón (C).';
        state.messageT = 1.8;
      }
    }
    // Espacio: el machete.
    if (input.consumePressed(' ') || input.consumePressed('Spacebar')) macheteAttack(state);
  }

  updateCreatures(state, dt);
  updateMyths(state, dt);
  spawnEmbers(state, dt);
  updateParticles(state, dt);

  // Lo que mordió o asustó a Chepe.
  if (state.hurtFrom) {
    const h = state.hurtFrom;
    state.hurtFrom = null;
    hurtPlayer(p, h.amount, h.x, h.y);
    state.message = `${h.who} te hirió (−${h.amount} de salud).`;
    state.messageT = 2;
    sfx.dano();
  }

  // La pista de lo más cercano para cosechar.
  const near = nearestGatherable(state);
  state.nearest = near ? { label: NEAREST_LABEL[near.kind] || near.kind } : null;

  if (p.hp <= 0) {
    state.screen = 'gameover';
    music.stop();
    sfx.perder();
  }
  input.endFrame();
}

function resetGame(state) {
  const seed = (Date.now() % 100000) + 1;
  const fresh = createGame(seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  music.start();
  state.screen = 'playing';
}

function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const params = new URLSearchParams(window.location.search);
  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 20261130;
  const state = createGame(seed);
  window.__game = state;

  const shot = params.get('shot');
  if (shot) {
    // Modo captura: juega de verdad hacia la escena y dibuja un cuadro.
    state.screen = 'playing';
    applyShot(state, shot, update);
    render(ctx, state);
    window.__shotReady = true;
    return;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(state, dt, input);
    render(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
