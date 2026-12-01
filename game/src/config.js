// La Milpa — constantes de ajuste. Un solo lugar para cada número en el
// que el resto del juego está de acuerdo, para que un cambio de balance
// nunca obligue a buscar por todo el código.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 2600, height: 1800 };
export const DAY_SECONDS = 90; // un ciclo completo de día y noche, en segundos
export const DAYS_TO_WIN = 5;

// Hora del día, como fracción del día: 0 es el amanecer, 0.5 es el mediodía,
// 0.65 es el atardecer, 0.95 es lo profundo de la noche antes del alba.
export const TIME = {
  dawnEnd: 0.08,
  duskStart: 0.58,
  nightStart: 0.68,
  nightEnd: 0.96,
};

export const PLAYER = {
  speed: 185,
  radius: 16,
  maxHp: 100,
  maxHunger: 100,
  gatherRange: 78,
  gatherCooldown: 0.35,
  hungerDrain: 0.32, // puntos de hambre por segundo
  starveDamage: 2.5, // salud por segundo con el hambre en 0
  regenNearFire: 1.6, // salud por segundo, solo bien comido y junto al fogón
  regenHungerNeeded: 40,
};

export const COYOTE = {
  speed: 148,
  radius: 15,
  hp: 2,
  biteDamage: 10,
  biteRange: 38,
  biteCooldown: 1.2,
  fireKeepAway: 195, // no entran en el resplandor de un fogón encendido
  torchKeepAway: 150, // ni en la luz de un ocote encendido
  macheteRange: 78,
  macheteDamage: 1,
};

// El Cadejo Negro: más rápido y más duro que un coyote, y muerde más fuerte.
export const CADEJO = {
  speed: 172,
  radius: 19,
  hp: 5,
  biteDamage: 16,
  biteRange: 42,
  biteCooldown: 1.0,
  fireKeepAway: 195,
  torchKeepAway: 150,
  macheteRange: 78,
  macheteDamage: 1,
};

export const FIRE = {
  glowRadius: 210,
  fuelMax: 100,
  fuelDrain: 0.55, // puntos de leña por segundo encendido
  fuelRainMultiplier: 1.6,
  warmRadius: 150,
};

export const OCOTE = {
  glowRadius: 165,
  fuelMax: 60,
  fuelDrain: 1.0,
};

// Recetas del fogón y del trabajo. `needsFire` exige un fogón encendido cerca.
export const RECIPES = {
  fogon: { name: 'Fogón de leña', cost: { lena: 5, piedra: 3 }, key: '1', blurb: 'Luz y resguardo. Los coyotes guardan distancia.' },
  ocote: { name: 'Ocote', cost: { lena: 2, chipilin: 1 }, key: '2', blurb: 'Una mano de luz. Pulsa 3 para encenderlo.' },
  machete: { name: 'Machete', cost: { lena: 3, piedra: 2 }, key: '3', blurb: 'Espacio para golpear. Dos golpes ahuyentan un coyote.' },
  tortillas: { name: 'Tortillas', cost: { maiz: 2 }, key: '4', needsFire: true, blurb: 'Del comal a la mano. Recuperan 25 de hambre.' },
  frijolesCocidos: { name: 'Frijoles cocidos', cost: { frijoles: 2 }, key: '5', needsFire: true, blurb: 'De la olla de barro. Recuperan 30 de hambre.' },
  atol: { name: 'Atol', cost: { maiz: 2 }, key: '6', needsFire: true, blurb: 'Con agua del aguada. Recupera 35 de hambre y 5 de salud.' },
  elotesAsados: { name: 'Elotes asados', cost: { maiz: 2 }, key: '7', needsFire: true, blurb: 'Asados en las brasas. Recuperan 28 de hambre y 3 de salud.' },
  teManzanilla: { name: 'Té de manzanilla', cost: { manzanilla: 2 }, key: '8', needsFire: true, blurb: 'Remedio de la abuela. Recupera 25 de salud.' },
  teHierbabuena: { name: 'Té de hierbabuena', cost: { hierbabuena: 2 }, key: '9', needsFire: true, blurb: 'Para el susto y el dolor. Recupera 25 de salud.' },
  mielLimon: { name: 'Miel con limón', cost: { manzanilla: 1, hierbabuena: 1 }, key: '0', needsFire: true, blurb: 'Con la miel y el limón de la casa. Recupera 40 de salud.' },
};

// Lo que recupera cada comida al comerla (teclas 1 y 2, o clic en el inventario).
export const EAT = {
  maizHunger: 10,
  platanoHunger: 14,
  tortillaHunger: 25,
  frijolesHunger: 30,
  atolHunger: 35,
  atolHeal: 5,
  eloteHunger: 28,
  eloteHeal: 3,
  teHeal: 25,
  mielHeal: 40,
};

// Nombres bonitos para el inventario.
export const ITEM_NAMES = {
  lena: 'Leña',
  piedra: 'Piedra',
  maiz: 'Maíz',
  frijoles: 'Frijoles',
  chipilin: 'Chipilín',
  loroco: 'Loroco',
  platanos: 'Plátanos',
  manzanilla: 'Manzanilla',
  hierbabuena: 'Hierbabuena',
  tortillas: 'Tortillas',
  frijolesCocidos: 'Frijoles cocidos',
  atol: 'Atol',
  elotesAsados: 'Elotes asados',
  teManzanilla: 'Té de manzanilla',
  teHierbabuena: 'Té de hierbabuena',
  mielLimon: 'Miel con limón',
  ocotes: 'Ocotes',
};

export const COLORS = {
  ground: '#4a7a35',
  groundDark: '#38612a',
  groundLight: '#5a8a42',
  milpaDirt: '#7a5a34',
  dirt: '#6b5233',
  water: '#2e6f8e',
  waterLight: '#4a93b5',
  pine: '#1f4d2a',
  pineLight: '#2c6b3a',
  oak: '#3f7a2e',
  oakLight: '#5a9a3e',
  trunk: '#5a4128',
  rock: '#8a8f94',
  rockDark: '#6e7378',
  maizLeaf: '#3f8a2e',
  maizElote: '#e8c84a',
  beanLeaf: '#2f7a3a',
  chipilin: '#4a9a3a',
  loroco: '#5a7a2e',
  platanoLeaf: '#2e7a3a',
  manzanillaFlower: '#f2f2e8',
  hierbabuena: '#2e8a5a',
  sombrero: '#d8b96a',
  shirt: '#f2ede0',
  pants: '#4a3a2e',
  skin: '#b97a4a',
  coyote: '#7a6a4a',
  coyoteDark: '#5a4e38',
  coyoteEye: '#ffd76a',
  cadejo: '#16161c',
  cadejoEye: '#ff2e1f',
  fireCore: '#ffd76a',
  fireMid: '#ff8c2e',
  fireEdge: '#e2481f',
  hudPanel: 'rgba(12, 20, 14, 0.72)',
  hudText: '#f2e9d0',
  hudAccent: '#ffb347',
};
