// La Milpa — el monte mismo: la siembra con semilla, el reloj del día y
// la noche, y el clima. Todo lo que el ojo ve crece de una sola semilla,
// así que la misma semilla siempre siembra la misma milpa.
import { DAY_SECONDS, TIME, WORLD, FIRE } from './config.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    width: WORLD.width,
    height: WORLD.height,
    trees: [],
    rocks: [],
    nodes: [], // plantas que se cosechan: maíz, frijol, chipilín, loroco, plátano, hierbas
    flowers: [],
    grassTufts: [],
    milpa: { x: 0, y: 0, w: 0, h: 0 }, // el cuadro sembrado, para dibujar los surcos
    aguada: { x: 0, y: 0, rx: 0, ry: 0 }, // el charco donde ronda la Siguanaba
    fogonViejo: { x: WORLD.width / 2, y: WORLD.height / 2 + 60 }, // anillo de piedras, apagado
    groundBlobs: [],
    day: 1,
    time: 0.1, // fracción del día actual, 0 = amanecer
    rain: 0, // 0 seco .. 1 lloviendo fuerte
    rainTimer: rng.range(40, 90),
    raining: false,
  };

  // El aguada queda al noroeste, lejos del fogón viejo.
  world.aguada = { x: 560, y: 420, rx: 250, ry: 150 };
  // La milpa ocupa el centro-sur, en surcos ordenados.
  world.milpa = { x: 900, y: 950, w: 900, h: 500 };

  function clearOfWater(x, y, pad) {
    const dx = (x - world.aguada.x) / (world.aguada.rx + pad);
    const dy = (y - world.aguada.y) / (world.aguada.ry + pad);
    return dx * dx + dy * dy > 1;
  }
  function clearOfPit(x, y, pad) {
    const dx = x - world.fogonViejo.x;
    const dy = y - world.fogonViejo.y;
    return dx * dx + dy * dy > pad * pad;
  }
  function inMilpa(x, y) {
    return x > world.milpa.x && x < world.milpa.x + world.milpa.w
      && y > world.milpa.y && y < world.milpa.y + world.milpa.h;
  }

  // Manchas suaves de tierra más oscura o más clara que pinta el render.
  for (let i = 0; i < 90; i += 1) {
    world.groundBlobs.push({
      x: rng.range(0, WORLD.width),
      y: rng.range(0, WORLD.height),
      r: rng.range(60, 220),
      light: rng.chance(0.5),
    });
  }

  let id = 0;
  function scatter(count, minGap, place, avoidMilpa = true) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < count * 40) {
      guard += 1;
      const x = rng.range(80, WORLD.width - 80);
      const y = rng.range(80, WORLD.height - 80);
      if (!clearOfWater(x, y, 60) || !clearOfPit(x, y, 130)) continue;
      if (avoidMilpa && inMilpa(x, y)) continue;
      if (placed.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < minGap * minGap)) continue;
      placed.push({ x, y });
      place(x, y, id);
      id += 1;
    }
    return placed;
  }

  // El monte que rodea la milpa: pinos y encinos para leña.
  scatter(58, 95, (x, y) => {
    world.trees.push({
      x, y,
      kind: 'arbol',
      variety: rng.chance(0.55) ? 'pino' : 'encino',
      size: rng.range(0.8, 1.35),
      yield: 3, // leña que queda en este árbol
      sway: rng.range(0, Math.PI * 2),
    });
  });
  scatter(22, 110, (x, y) => {
    world.rocks.push({ x, y, kind: 'piedra', size: rng.range(0.7, 1.4), yield: 3 });
  });

  // La siembra, en surcos dentro del cuadro de la milpa.
  function milpaRow(kind, count, y0, y1) {
    for (let i = 0; i < count; i += 1) {
      const x = world.milpa.x + 60 + (i / count) * (world.milpa.w - 120) + rng.range(-18, 18);
      const y = rng.range(y0, y1);
      world.nodes.push({ kind, x, y, size: rng.range(0.85, 1.25), yield: kind === 'maiz' ? 3 : 3 });
    }
  }
  milpaRow('maiz', 26, world.milpa.y + 40, world.milpa.y + 180);
  milpaRow('frijol', 20, world.milpa.y + 200, world.milpa.y + 300);
  milpaRow('maiz', 22, world.milpa.y + 320, world.milpa.y + 460);

  // El resto de la cosecha, regado por el monte.
  scatter(16, 90, (x, y) => {
    world.nodes.push({ kind: 'chipilin', x, y, size: rng.range(0.8, 1.3), yield: 2 });
  });
  scatter(12, 100, (x, y) => {
    world.nodes.push({ kind: 'loroco', x, y, size: rng.range(0.8, 1.3), yield: 2 });
  });
  scatter(10, 130, (x, y) => {
    world.nodes.push({ kind: 'platano', x, y, size: rng.range(0.9, 1.3), yield: 3 });
  });
  scatter(12, 90, (x, y) => {
    world.nodes.push({ kind: 'manzanilla', x, y, size: rng.range(0.8, 1.2), yield: 2 });
  });
  scatter(12, 90, (x, y) => {
    world.nodes.push({ kind: 'hierbabuena', x, y, size: rng.range(0.8, 1.2), yield: 2 });
  });
  scatter(40, 70, (x, y) => {
    world.flowers.push({ x, y, color: rng.pick(['#e8a2c0', '#f2e394', '#c9a2e8', '#f2f2f2']) });
  });
  scatter(160, 40, (x, y) => {
    world.grassTufts.push({ x, y, lean: rng.range(-0.4, 0.4) });
  });
  return world;
}

// 0 al mediodía, 1 en lo profundo de la noche: qué tan oscuro está el monte.
export function darknessAt(world) {
  const t = world.time;
  if (t < TIME.dawnEnd) return 0.35 * (1 - t / TIME.dawnEnd) + 0.05;
  if (t < TIME.duskStart) return 0.02 + 0.08 * Math.sin(((t - TIME.dawnEnd) / (TIME.duskStart - TIME.dawnEnd)) * Math.PI);
  if (t < TIME.nightStart) return 0.1 + 0.5 * ((t - TIME.duskStart) / (TIME.nightStart - TIME.duskStart));
  if (t < TIME.nightEnd) return 0.6;
  return 0.6 - 0.25 * ((t - TIME.nightEnd) / (1 - TIME.nightEnd));
}

export function isNight(world) {
  return world.time >= TIME.nightStart && world.time < TIME.nightEnd;
}

export function sunPosition(world) {
  // Un punto en el dial del tiempo: 0 = amanecer a la izquierda, 0.5 = mediodía arriba.
  const t = world.time;
  const angle = Math.PI * (1 - t); // amanecer -> PI, atardecer -> 0
  return { x: Math.cos(angle), y: -Math.sin(angle), night: isNight(world) };
}

export function advanceWorld(world, dt, rng) {
  const before = world.time;
  world.time += dt / DAY_SECONDS;
  if (world.time >= 1) {
    world.time -= 1;
    world.day += 1;
  }
  // La lluvia viene y va en olas lentas.
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.raining = !world.raining && rng.chance(0.45);
    if (!world.raining && rng.chance(0.3)) world.raining = true;
    world.rainTimer = world.raining ? rng.range(12, 25) : rng.range(30, 80);
  }
  const target = world.raining ? 1 : 0;
  world.rain += (target - world.rain) * Math.min(1, dt * 0.4);
  return { crossedDusk: before < TIME.nightStart && world.time >= TIME.nightStart, crossedDawn: before > world.time };
}

export function nearestFire(state, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const fire of state.fogones) {
    if (!fire.lit) continue;
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < bestD) {
      bestD = d;
      best = fire;
    }
  }
  return best;
}

export function fireFuelDrain(fire, dt, world) {
  if (!fire.lit) return;
  fire.fuel -= FIRE.fuelDrain * dt * (world.rain > 0.4 ? FIRE.fuelRainMultiplier : 1);
  if (fire.fuel <= 0) {
    fire.fuel = 0;
    fire.lit = false;
  }
}
