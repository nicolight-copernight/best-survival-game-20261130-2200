// La Milpa — cosechar y cocinar. Caminar hasta una planta, una piedra o un
// árbol y pulsar E recoge; la tecla C abre el fogón, donde la leña y la
// cosecha se vuelven tortillas, atol y remedios de la abuela.
import { PLAYER, RECIPES, FIRE } from './config.js';
import { nearestFire } from './world.js';
import { sfx } from './audio.js';

// Lo que da cada cosa del monte, en el morral.
const YIELD_KEY = {
  arbol: 'lena',
  piedra: 'piedra',
  maiz: 'maiz',
  frijol: 'frijoles',
  chipilin: 'chipilin',
  loroco: 'loroco',
  platano: 'platanos',
  manzanilla: 'manzanilla',
  hierbabuena: 'hierbabuena',
};

const YIELD_NAME = {
  arbol: 'leña',
  piedra: 'piedra',
  maiz: 'maíz',
  frijol: 'frijoles',
  chipilin: 'chipilín',
  loroco: 'loroco',
  platano: 'plátanos',
  manzanilla: 'manzanilla',
  hierbabuena: 'hierbabuena',
};

export function nearestGatherable(state) {
  const p = state.player;
  let best = null;
  let bestD = PLAYER.gatherRange;
  function consider(list) {
    for (const node of list) {
      if (node.yield <= 0) continue;
      const d = Math.hypot(node.x - p.x, node.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
  }
  consider(state.world.trees);
  consider(state.world.rocks);
  consider(state.world.nodes);
  return best;
}

export function gather(state) {
  const p = state.player;
  if (p.gatherTimer > 0) return false;
  const target = nearestGatherable(state);
  if (!target) return false;
  p.gatherTimer = PLAYER.gatherCooldown;
  p.gatherTarget = target;
  target.yield -= 1;
  const key = YIELD_KEY[target.kind] || target.kind;
  p.inv[key] = (p.inv[key] || 0) + 1;
  state.stats.gathered += 1;
  sfx.recoger();
  addFloater(state, target.x, target.y - 30, `+1 ${YIELD_NAME[target.kind] || target.kind}`, '#f2e9d0');
  spawnGatherSparkles(state, target.x, target.y);
  if (target.yield <= 0) {
    state.message = target.kind === 'arbol' ? 'El árbol quedó pelado.' : `Se acabó: ${YIELD_NAME[target.kind]}.`;
    state.messageT = 1.4;
  }
  return true;
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#f2e9d0', life: 1.1 });
}

export function spawnGatherSparkles(state, x, y) {
  for (let i = 0; i < 8; i += 1) {
    state.particles.push({
      kind: 'leaf',
      x: x + (state.rng.next() - 0.5) * 30,
      y: y + (state.rng.next() - 0.5) * 20,
      vx: (state.rng.next() - 0.5) * 40,
      vy: -30 - state.rng.next() * 40,
      life: 0.7,
      maxLife: 0.7,
      size: 3 + state.rng.next() * 3,
    });
  }
}

function costPaid(inv, cost) {
  for (const [key, amount] of Object.entries(cost)) {
    if ((inv[key] || 0) < amount) return false;
  }
  for (const [key, amount] of Object.entries(cost)) inv[key] -= amount;
  return true;
}

function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([key, amount]) => `${amount} ${key === 'lena' ? 'leña' : key}`)
    .join(' + ');
}

export function craftList() {
  return Object.entries(RECIPES).map(([id, recipe]) => ({ id, ...recipe, costText: costText(recipe) }));
}

export function canCraft(state, id) {
  const recipe = RECIPES[id];
  if (!recipe) return { ok: false, reason: 'No existe esa receta.' };
  for (const [key, amount] of Object.entries(recipe.cost)) {
    if ((state.player.inv[key] || 0) < amount) {
      return { ok: false, reason: `Te falta: ${costText(recipe)}.` };
    }
  }
  if (recipe.needsFire && !nearestFire(state, state.player.x, state.player.y, 150)) {
    return { ok: false, reason: 'Necesitas un fogón encendido cerca.' };
  }
  return { ok: true };
}

export function craft(state, id) {
  const check = canCraft(state, id);
  if (!check.ok) {
    state.message = check.reason;
    state.messageT = 2;
    return false;
  }
  const recipe = RECIPES[id];
  const p = state.player;
  costPaid(p.inv, recipe.cost);

  if (id === 'fogon') {
    // Si Chepe está junto al fogón viejo, lo enciende ahí; si no, lo levanta donde está parado.
    const pit = state.world.fogonViejo;
    const nearPit = Math.hypot(p.x - pit.x, p.y - pit.y) < 160
      && !state.fogones.some((f) => Math.hypot(f.x - pit.x, f.y - pit.y) < 40);
    const at = nearPit ? { x: pit.x, y: pit.y } : { x: p.x, y: p.y + 26 };
    state.fogones.push({ x: at.x, y: at.y, lit: true, fuel: FIRE.fuelMax });
    state.message = 'Encendiste el fogón. Su luz espanta lo que ronda de noche.';
    sfx.fuego();
  } else if (id === 'ocote') {
    p.inv.ocotes += 1;
    state.message = 'Hiciste un ocote. Pulsa 3 para encenderlo.';
  } else if (id === 'machete') {
    p.machete = true;
    state.message = 'Ya tienes machete. Espacio para golpear.';
  } else if (id === 'tortillas') {
    p.inv.tortillas += 1;
    state.message = 'Tortillas calientes, del comal.';
  } else if (id === 'frijolesCocidos') {
    p.inv.frijolesCocidos += 1;
    state.message = 'Frijoles cocidos, de la olla de barro.';
  } else if (id === 'atol') {
    p.inv.atol += 1;
    state.message = 'Atol espeso, con agua del aguada.';
  } else if (id === 'elotesAsados') {
    p.inv.elotesAsados += 1;
    state.message = 'Elotes asados en las brasas.';
  } else if (id === 'teManzanilla') {
    p.inv.teManzanilla += 1;
    state.message = 'Té de manzanilla, remedio de la abuela.';
  } else if (id === 'teHierbabuena') {
    p.inv.teHierbabuena += 1;
    state.message = 'Té de hierbabuena, para el susto.';
  } else if (id === 'mielLimon') {
    p.inv.mielLimon += 1;
    state.message = 'Miel con limón, para la garganta.';
  }
  state.stats.crafted += 1;
  state.messageT = 2.2;
  sfx.cocinar();
  return true;
}
