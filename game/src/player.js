// La Milpa — Chepe, el campesino. El movimiento, la salud y el hambre, el
// morral, y lo que hace cada tecla con lo que Chepe lleva encima.
import { PLAYER, OCOTE, EAT, WORLD } from './config.js';

export function createPlayer(world) {
  return {
    x: world.fogonViejo.x,
    y: world.fogonViejo.y + 90,
    vx: 0,
    vy: 0,
    dir: 'down',
    moving: false,
    walkCycle: 0,
    hp: PLAYER.maxHp,
    hunger: PLAYER.maxHunger,
    inv: {
      lena: 0, piedra: 0, maiz: 0, frijoles: 0, chipilin: 0, loroco: 0,
      platanos: 0, manzanilla: 0, hierbabuena: 0,
      tortillas: 0, frijolesCocidos: 0, atol: 0, elotesAsados: 0,
      teManzanilla: 0, teHierbabuena: 0, mielLimon: 0, ocotes: 0,
    },
    machete: false,
    ocoteLit: false,
    ocoteFuel: 0,
    attackTimer: 0,
    attackCooldown: 0,
    hurtTimer: 0,
    gatherTimer: 0,
    gatherTarget: null,
  };
}

function clampToWorld(p) {
  p.x = Math.max(24, Math.min(WORLD.width - 24, p.x));
  p.y = Math.max(24, Math.min(WORLD.height - 24, p.y));
}

function blockedBy(x, y, state) {
  // Los árboles y las piedras son sólidos; el aguada se vadea, no estorba.
  for (const tree of state.world.trees) {
    if (tree.yield <= 0) continue;
    const dx = x - tree.x;
    const dy = y - tree.y;
    if (dx * dx + dy * dy < 20 * 20) return true;
  }
  for (const rock of state.world.rocks) {
    const dx = x - rock.x;
    const dy = y - rock.y;
    if (dx * dx + dy * dy < 22 * 22) return true;
  }
  return false;
}

export function updatePlayer(p, input, state, dt) {
  if (p.hurtTimer > 0) p.hurtTimer -= dt;
  if (p.attackCooldown > 0) p.attackCooldown -= dt;
  if (p.attackTimer > 0) p.attackTimer -= dt;
  if (p.gatherTimer > 0) p.gatherTimer -= dt;

  let mx = 0;
  let my = 0;
  if (input.down('w', 'ArrowUp')) my -= 1;
  if (input.down('s', 'ArrowDown')) my += 1;
  if (input.down('a', 'ArrowLeft')) mx -= 1;
  if (input.down('d', 'ArrowRight')) mx += 1;
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  if (p.moving) {
    mx /= len;
    my /= len;
    if (Math.abs(mx) > Math.abs(my)) p.dir = mx > 0 ? 'right' : 'left';
    else p.dir = my > 0 ? 'down' : 'up';
    p.walkCycle += dt * 11;
    const nx = p.x + mx * PLAYER.speed * dt;
    const ny = p.y + my * PLAYER.speed * dt;
    // Resbala por los obstáculos: prueba cada eje por su cuenta.
    if (!blockedBy(nx, p.y, state)) p.x = nx;
    if (!blockedBy(p.x, ny, state)) p.y = ny;
    clampToWorld(p);
  }

  // El hambre siempre baja; con la panza vacía, se come la salud.
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt);
  if (p.hunger <= 0) {
    p.hp = Math.max(0, p.hp - PLAYER.starveDamage * dt);
  }

  // Un ocote encendido se consume mientras arde.
  if (p.ocoteLit) {
    p.ocoteFuel -= OCOTE.fuelDrain * dt;
    if (p.ocoteFuel <= 0) {
      p.ocoteFuel = 0;
      p.ocoteLit = false;
      state.message = 'Se te apagó el ocote.';
      state.messageT = 2.5;
    }
  }
}

export function eatMaiz(p, state) {
  if (p.inv.maiz <= 0) {
    state.message = 'No tienes maíz para comer.';
    state.messageT = 1.6;
    return false;
  }
  p.inv.maiz -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + EAT.maizHunger);
  return true;
}

export function eatPlatano(p, state) {
  if (p.inv.platanos <= 0) {
    state.message = 'No tienes plátanos.';
    state.messageT = 1.6;
    return false;
  }
  p.inv.platanos -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + EAT.platanoHunger);
  return true;
}

// Comer o tomar algo del morral por su nombre: tortillas, frijolesCocidos,
// atol, elotesAsados, teManzanilla, teHierbabuena, mielLimon, maiz, platanos.
export function useItem(p, state, name) {
  const inv = p.inv;
  switch (name) {
    case 'maiz':
      return eatMaiz(p, state);
    case 'platanos':
      return eatPlatano(p, state);
    case 'tortillas':
      if (inv.tortillas <= 0) return false;
      inv.tortillas -= 1;
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + EAT.tortillaHunger);
      return true;
    case 'frijolesCocidos':
      if (inv.frijolesCocidos <= 0) return false;
      inv.frijolesCocidos -= 1;
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + EAT.frijolesHunger);
      return true;
    case 'atol':
      if (inv.atol <= 0) return false;
      inv.atol -= 1;
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + EAT.atolHunger);
      p.hp = Math.min(PLAYER.maxHp, p.hp + EAT.atolHeal);
      return true;
    case 'elotesAsados':
      if (inv.elotesAsados <= 0) return false;
      inv.elotesAsados -= 1;
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + EAT.eloteHunger);
      p.hp = Math.min(PLAYER.maxHp, p.hp + EAT.eloteHeal);
      return true;
    case 'teManzanilla':
      if (inv.teManzanilla <= 0) return false;
      inv.teManzanilla -= 1;
      p.hp = Math.min(PLAYER.maxHp, p.hp + EAT.teHeal);
      return true;
    case 'teHierbabuena':
      if (inv.teHierbabuena <= 0) return false;
      inv.teHierbabuena -= 1;
      p.hp = Math.min(PLAYER.maxHp, p.hp + EAT.teHeal);
      return true;
    case 'mielLimon':
      if (inv.mielLimon <= 0) return false;
      inv.mielLimon -= 1;
      p.hp = Math.min(PLAYER.maxHp, p.hp + EAT.mielHeal);
      return true;
    default:
      return false;
  }
}

export function toggleOcote(p, state) {
  if (!p.ocoteLit) {
    if (p.inv.ocotes <= 0) {
      state.message = 'No tienes ocote. Haz uno: 2 leña + 1 chipilín.';
      state.messageT = 2;
      return false;
    }
    if (p.ocoteFuel <= 0) p.ocoteFuel = OCOTE.fuelMax;
    p.ocoteLit = true;
    return true;
  }
  p.ocoteLit = false;
  return true;
}

export function hurtPlayer(p, amount, fromX, fromY) {
  if (p.hurtTimer > 0) return;
  p.hp = Math.max(0, p.hp - amount);
  p.hurtTimer = 0.7;
  // El golpe empuja a Chepe lejos de lo que lo mordió.
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  p.x += (dx / len) * 26;
  p.y += (dy / len) * 26;
  clampToWorld(p);
}
