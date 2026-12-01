// La Milpa — lo que ronda de noche: los coyotes de siempre y, en las
// noches que siguen, el Cadejo Negro. Ambos le temen a la luz del fogón
// y del ocote; el machete los ahuyenta, al Cadejo le cuesta más golpes.
import { COYOTE, CADEJO, FIRE, OCOTE } from './config.js';
import { nearestFire } from './world.js';
import { sfx } from './audio.js';

function spawnPoint(state, minDist, maxDist) {
  const p = state.player;
  for (let tries = 0; tries < 20; tries += 1) {
    const angle = state.rng.next() * Math.PI * 2;
    const dist = minDist + state.rng.next() * (maxDist - minDist);
    const x = p.x + Math.cos(angle) * dist;
    const y = p.y + Math.sin(angle) * dist;
    if (x > 40 && x < state.world.width - 40 && y > 40 && y < state.world.height - 40) {
      return { x, y };
    }
  }
  return { x: p.x + 300, y: p.y };
}

function makeCreature(type, at) {
  const spec = type === 'cadejo' ? CADEJO : COYOTE;
  return {
    type,
    x: at.x,
    y: at.y,
    hp: spec.hp,
    maxHp: spec.hp,
    state: 'acecho', // acecho | caza | huida
    biteCooldown: 0,
    howlTimer: 2 + Math.random() * 3,
    seed: Math.random() * 10,
  };
}

export function spawnNightCreatures(state) {
  const day = state.world.day;
  const coyoteCount = Math.min(1 + Math.floor(day / 2), 4);
  for (let i = 0; i < coyoteCount; i += 1) {
    state.creatures.push(makeCreature('coyote', spawnPoint(state, 420, 700)));
  }
  // El Cadejo Negro no sale la primera noche; después, cada vez más seguido.
  if (day >= 2) {
    const chance = day >= 4 ? 0.65 : day === 3 ? 0.5 : 0.35;
    if (state.rng.chance(chance)) {
      state.creatures.push(makeCreature('cadejo', spawnPoint(state, 500, 750)));
      state.message = '¡El Cadejo Negro ronda el monte!';
      state.messageT = 3.5;
      sfx.grunido();
    }
  }
  if (state.creatures.length > 0 && state.rng.chance(0.6)) sfx.aullido();
}

function lightKeepsAway(state, x, y) {
  const fire = nearestFire(state, x, y, FIRE.glowRadius);
  if (fire) return true;
  const p = state.player;
  if (p.ocoteLit && Math.hypot(p.x - x, p.y - y) < OCOTE.glowRadius) return true;
  return false;
}

function moveToward(c, tx, ty, speed, dt, state) {
  const dx = tx - c.x;
  const dy = ty - c.y;
  const len = Math.hypot(dx, dy) || 1;
  c.x += (dx / len) * speed * dt;
  c.y += (dy / len) * speed * dt;
  c.x = Math.max(20, Math.min(state.world.width - 20, c.x));
  c.y = Math.max(20, Math.min(state.world.height - 20, c.y));
}

export function updateCreatures(state, dt) {
  const p = state.player;
  for (const c of state.creatures) {
    const spec = c.type === 'cadejo' ? CADEJO : COYOTE;
    if (c.biteCooldown > 0) c.biteCooldown -= dt;
    const distToPlayer = Math.hypot(p.x - c.x, p.y - c.y);

    if (c.state === 'huida') {
      moveToward(c, c.x + (c.x - p.x), c.y + (c.y - p.y), spec.speed * 1.3, dt, state);
      if (distToPlayer > 700) c.gone = true;
      continue;
    }

    // La luz los frena: rondan el borde del resplandor sin entrar.
    if (lightKeepsAway(state, c.x, c.y)) {
      c.state = 'acecho';
      const fire = nearestFire(state, c.x, c.y, FIRE.glowRadius + 60)
        || { x: p.x, y: p.y };
      const angle = Math.atan2(c.y - fire.y, c.x - fire.x) + dt * 0.5;
      const radius = FIRE.glowRadius + 15;
      const tx = fire.x + Math.cos(angle) * radius;
      const ty = fire.y + Math.sin(angle) * radius;
      moveToward(c, tx, ty, spec.speed * 0.45, dt, state);
      continue;
    }

    c.state = 'caza';
    moveToward(c, p.x, p.y, spec.speed, dt, state);
    if (distToPlayer < spec.biteRange && c.biteCooldown <= 0) {
      c.biteCooldown = spec.biteCooldown;
      state.hurtFrom = { x: c.x, y: c.y, amount: spec.biteDamage, who: c.type === 'cadejo' ? 'El Cadejo Negro' : 'El coyote' };
    }
  }
  state.creatures = state.creatures.filter((c) => !c.gone);
}

// El machetazo de Chepe: alcanza lo que esté enfrente, en un arco corto.
export function macheteAttack(state) {
  const p = state.player;
  if (p.attackCooldown > 0) return;
  p.attackCooldown = 0.45;
  p.attackTimer = 0.22;
  sfx.golpe();
  const reach = (p.machete ? COYOTE.macheteRange : 55);
  const dirX = p.dir === 'right' ? 1 : p.dir === 'left' ? -1 : 0;
  const dirY = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0;
  let hitAny = false;
  for (const c of state.creatures) {
    const dx = c.x - p.x;
    const dy = c.y - p.y;
    const dist = Math.hypot(dx, dy);
    const facing = dist === 0 || (dx * dirX + dy * dirY) / dist > 0.2;
    if (dist < reach + 18 && facing) {
      hitAny = true;
      const damage = p.machete ? (c.type === 'cadejo' ? CADEJO.macheteDamage : COYOTE.macheteDamage) : 0;
      c.hp -= damage;
      // El golpe los empuja lejos, con machete o sin él.
      const len = dist || 1;
      c.x += (dx / len) * (p.machete ? 70 : 40);
      c.y += (dy / len) * (p.machete ? 70 : 40);
      if (c.hp <= 0) {
        c.state = 'huida';
        state.stats.driven += 1;
        state.message = c.type === 'cadejo' ? '¡Ahuyentaste al Cadejo Negro!' : '¡Ahuyentaste al coyote!';
        state.messageT = 2;
        sfx.huida();
      } else if (p.machete) {
        state.message = c.type === 'cadejo' ? 'El Cadejo aguanta... ¡sigue!' : '¡Le diste al coyote!';
        state.messageT = 1.2;
      }
    }
  }
  // El ocote encendido también asusta: un golpe con la llama los hace huir.
  if (p.ocoteLit) {
    for (const c of state.creatures) {
      const dist = Math.hypot(c.x - p.x, c.y - p.y);
      if (dist < 110) {
        c.state = 'huida';
        state.stats.driven += 1;
        state.message = 'La llama del ocote los espantó.';
        state.messageT = 2;
        sfx.huida();
      }
    }
  }
  if (!hitAny && !p.machete) {
    state.message = 'Sin machete solo espantas con las manos. Haz uno: 3 leña + 2 piedra.';
    state.messageT = 2;
  }
}
