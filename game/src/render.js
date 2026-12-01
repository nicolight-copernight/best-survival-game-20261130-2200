// La Milpa — todo lo que se ve: el monte, la milpa, Chepe, los coyotes,
// el Cadejo, los seres del monte, la noche con su luz de fogón, la lluvia
// y el HUD en español. Nada aquí cambia el estado: solo lo dibuja.
import { VIEW, COLORS, RECIPES, ITEM_NAMES, DAYS_TO_WIN } from './config.js';
import { darknessAt, isNight, sunPosition } from './world.js';
import { craftList } from './gather.js';

// Un lienzo aparte para la oscuridad de la noche, creado una sola vez.
let lightmapCanvas = null;
function getLightmap() {
  if (!lightmapCanvas) {
    lightmapCanvas = document.createElement('canvas');
    lightmapCanvas.width = VIEW.width;
    lightmapCanvas.height = VIEW.height;
  }
  return lightmapCanvas;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, s, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.1, y + s * 0.1, x - s * 0.6, y - s * 0.8, x, y - s * 0.2);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 0.8, x + s * 1.1, y + s * 0.1, x, y + s * 0.9);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawItemIcon(ctx, key, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  switch (key) {
    case 'lena':
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-s * 0.5, -s * 0.18, s, s * 0.36);
      ctx.fillStyle = '#a8763e';
      ctx.beginPath();
      ctx.arc(s * 0.5, 0, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'piedra':
      ctx.fillStyle = '#8a8f94';
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, s * 0.3);
      ctx.lineTo(-s * 0.3, -s * 0.35);
      ctx.lineTo(s * 0.35, -s * 0.3);
      ctx.lineTo(s * 0.45, s * 0.25);
      ctx.closePath();
      ctx.fill();
      break;
    case 'maiz': {
      ctx.fillStyle = '#e8c84a';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.28, s * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f8a2e';
      ctx.fillRect(-s * 0.42, -s * 0.1, s * 0.2, s * 0.5);
      ctx.fillRect(s * 0.22, -s * 0.1, s * 0.2, s * 0.5);
      break;
    }
    case 'frijoles':
      ctx.fillStyle = '#5a2e1e';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(-s * 0.25 + i * s * 0.25, -s * 0.15 + (i % 2) * s * 0.3, s * 0.14, s * 0.2, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'chipilin':
      ctx.fillStyle = '#4a9a3a';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(-s * 0.3 + i * s * 0.3, 0, s * 0.16, s * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'loroco':
      ctx.strokeStyle = '#5a7a2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.4);
      ctx.quadraticCurveTo(0, -s * 0.5, s * 0.4, -s * 0.2);
      ctx.stroke();
      ctx.fillStyle = '#c9e89a';
      ctx.beginPath();
      ctx.arc(s * 0.4, -s * 0.2, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'platanos':
      ctx.fillStyle = '#f2d54a';
      for (let i = 0; i < 2; i += 1) {
        ctx.beginPath();
        ctx.ellipse(-s * 0.15 + i * s * 0.3, 0, s * 0.13, s * 0.38, 0.4 - i * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'manzanilla':
      ctx.fillStyle = '#f2f2e8';
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2, s * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e8c84a';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'hierbabuena':
      ctx.fillStyle = '#2e8a5a';
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.15, s * 0.2, s * 0.3, 0.4, 0, Math.PI * 2);
      ctx.ellipse(0, s * 0.15, s * 0.2, s * 0.3, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'tortillas':
      ctx.fillStyle = '#f2e3b8';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.42, s * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8c48a';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.3, s * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'frijolesCocidos':
      ctx.fillStyle = '#8a5a2e';
      ctx.beginPath();
      ctx.ellipse(0, s * 0.1, s * 0.42, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a2e1e';
      ctx.beginPath();
      ctx.ellipse(-s * 0.15, 0, s * 0.13, s * 0.18, 0.4, 0, Math.PI * 2);
      ctx.ellipse(s * 0.15, 0, s * 0.13, s * 0.18, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'atol':
      ctx.fillStyle = '#e8d8a8';
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, -s * 0.3);
      ctx.lineTo(s * 0.3, -s * 0.3);
      ctx.lineTo(s * 0.2, s * 0.4);
      ctx.lineTo(-s * 0.2, s * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(-s * 0.3, -s * 0.35, s * 0.6, s * 0.12);
      break;
    case 'elotesAsados':
      ctx.fillStyle = '#d8a83a';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.28, s * 0.42, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5a1e';
      ctx.fillRect(-s * 0.1, -s * 0.05, s * 0.2, s * 0.1);
      break;
    case 'teManzanilla':
    case 'teHierbabuena':
      ctx.fillStyle = '#f2ede0';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s * 0.32, 0, s * 0.16, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = key === 'teManzanilla' ? '#e8c84a' : '#7ab86a';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'mielLimon':
      ctx.fillStyle = '#f2b81e';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2e394';
      ctx.beginPath();
      ctx.arc(0, -s * 0.05, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ocotes':
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-s * 0.12, -s * 0.1, s * 0.24, s * 0.5);
      ctx.fillStyle = '#ff8c2e';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55);
      ctx.quadraticCurveTo(s * 0.2, -s * 0.2, 0, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.2, 0, -s * 0.55);
      ctx.fill();
      break;
    case 'machete':
      ctx.strokeStyle = '#c9c9c9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.35);
      ctx.lineTo(s * 0.35, -s * 0.35);
      ctx.stroke();
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(-s * 0.5, s * 0.25, s * 0.2, s * 0.18);
      break;
    default:
      ctx.fillStyle = '#f2e9d0';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

// --- El mundo ---

function drawGround(ctx, state, cam) {
  const w = state.world;
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Manchas de tierra.
  for (const b of w.groundBlobs) {
    const sx = b.x - cam.x;
    const sy = b.y - cam.y;
    if (sx < -260 || sx > VIEW.width + 260 || sy < -260 || sy > VIEW.height + 260) continue;
    ctx.fillStyle = b.light ? 'rgba(255,255,220,0.05)' : 'rgba(0,20,0,0.08)';
    ctx.beginPath();
    ctx.arc(sx, sy, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // El cuadro de la milpa: tierra removida en surcos.
  const m = w.milpa;
  ctx.fillStyle = COLORS.milpaDirt;
  ctx.fillRect(m.x - cam.x, m.y - cam.y, m.w, m.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 6;
  for (let y = m.y + 30; y < m.y + m.h; y += 46) {
    ctx.beginPath();
    ctx.moveTo(m.x + 10 - cam.x, y - cam.y);
    ctx.lineTo(m.x + m.w - 10 - cam.x, y - cam.y);
    ctx.stroke();
  }
  // El aguada.
  const a = w.aguada;
  ctx.fillStyle = COLORS.water;
  ctx.beginPath();
  ctx.ellipse(a.x - cam.x, a.y - cam.y, a.rx, a.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.waterLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(a.x - cam.x, a.y - cam.y, a.rx - 24, a.ry - 18, 0, Math.PI * 0.15, Math.PI * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(a.x - cam.x, a.y - cam.y, a.rx - 60, a.ry - 44, 0, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
}

function drawTree(ctx, tree, cam, time) {
  const x = tree.x - cam.x;
  const y = tree.y - cam.y;
  const s = tree.size;
  if (x < -120 || x > VIEW.width + 120 || y < -160 || y > VIEW.height + 120) return;
  const sway = Math.sin(time * 0.7 + tree.sway) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 6, 26 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.trunk;
  ctx.fillRect(x - 5 * s, y - 34 * s, 10 * s, 36 * s);
  if (tree.variety === 'pino') {
    ctx.fillStyle = COLORS.pine;
    for (let i = 0; i < 3; i += 1) {
      const wdt = (46 - i * 12) * s;
      const ty = y - (30 + i * 26) * s;
      ctx.beginPath();
      ctx.moveTo(x + sway * (i + 1) * 0.3, ty - 34 * s);
      ctx.lineTo(x - wdt / 2 + sway * (i + 1) * 0.3, ty);
      ctx.lineTo(x + wdt / 2 + sway * (i + 1) * 0.3, ty);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = COLORS.pineLight;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.3, y - 108 * s);
    ctx.lineTo(x - 12 * s + sway * 0.3, y - 78 * s);
    ctx.lineTo(x + 12 * s + sway * 0.3, y - 78 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = COLORS.oak;
    ctx.beginPath();
    ctx.arc(x - 20 * s + sway, y - 52 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(x + 20 * s + sway, y - 52 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(x + sway, y - 72 * s, 30 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.oakLight;
    ctx.beginPath();
    ctx.arc(x - 10 * s + sway, y - 62 * s, 16 * s, 0, Math.PI * 2);
    ctx.arc(x + 14 * s + sway, y - 58 * s, 14 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (tree.yield <= 0) {
    // Quedó el tocón.
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 14 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, rock, cam) {
  const x = rock.x - cam.x;
  const y = rock.y - cam.y;
  const s = rock.size;
  if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) return;
  ctx.fillStyle = rock.yield > 0 ? COLORS.rock : COLORS.rockDark;
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y + 8);
  ctx.lineTo(x - 14 * s, y - 16 * s);
  ctx.lineTo(x + 12 * s, y - 18 * s);
  ctx.lineTo(x + 24 * s, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, y - 16 * s);
  ctx.lineTo(x + 2 * s, y - 18 * s);
  ctx.lineTo(x - 2 * s, y - 2);
  ctx.closePath();
  ctx.fill();
}

function drawNode(ctx, node, cam, time) {
  const x = node.x - cam.x;
  const y = node.y - cam.y;
  const s = node.size;
  if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
  const empty = node.yield <= 0;
  const sway = Math.sin(time * 1.1 + node.x * 0.05) * 2;
  switch (node.kind) {
    case 'maiz': {
      ctx.strokeStyle = empty ? '#6a7a3a' : COLORS.maizLeaf;
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 8 * s, y + 6);
        ctx.quadraticCurveTo(x + i * 14 * s + sway, y - 26 * s, x + i * 20 * s + sway, y - 44 * s);
        ctx.stroke();
      }
      if (!empty) {
        ctx.fillStyle = COLORS.maizElote;
        ctx.beginPath();
        ctx.ellipse(x + 2, y - 8, 6 * s, 12 * s, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'frijol': {
      ctx.strokeStyle = COLORS.beanLeaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.quadraticCurveTo(x + sway, y - 20 * s, x + sway * 1.5, y - 38 * s);
      ctx.stroke();
      ctx.fillStyle = COLORS.beanLeaf;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(x - 12 * s + i * 12 * s, y - 12 * s - (i % 2) * 10 * s, 8 * s, 5 * s, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!empty) {
        ctx.fillStyle = '#7a4a2e';
        ctx.beginPath();
        ctx.ellipse(x + 6, y - 20 * s, 4 * s, 7 * s, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'chipilin': {
      ctx.fillStyle = empty ? '#5a7a4a' : COLORS.chipilin;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.ellipse(x - 14 * s + i * 9 * s, y - 6 - (i % 2) * 6 * s, 9 * s, 12 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'loroco': {
      ctx.strokeStyle = COLORS.loroco;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 14 * s, y + 6);
      ctx.quadraticCurveTo(x, y - 30 * s, x + 14 * s + sway, y - 10 * s);
      ctx.stroke();
      if (!empty) {
        ctx.fillStyle = '#c9e89a';
        ctx.beginPath();
        ctx.arc(x + 10 * s, y - 14 * s, 5 * s, 0, Math.PI * 2);
        ctx.arc(x - 6 * s, y - 22 * s, 4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'platano': {
      ctx.fillStyle = COLORS.platanoLeaf;
      for (let i = 0; i < 4; i += 1) {
        const a = -Math.PI / 2 + (i - 1.5) * 0.7;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 22 * s, y - 14 * s + Math.sin(a) * 22 * s, 22 * s, 7 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(x - 3 * s, y - 10, 6 * s, 16);
      if (!empty) {
        ctx.fillStyle = '#f2d54a';
        ctx.beginPath();
        ctx.ellipse(x + 8, y + 2, 4 * s, 9 * s, 0.4, 0, Math.PI * 2);
        ctx.ellipse(x + 16, y + 4, 4 * s, 9 * s, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'manzanilla': {
      ctx.strokeStyle = '#3f7a2e';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        const fx = x - 12 * s + i * 8 * s;
        ctx.beginPath();
        ctx.moveTo(fx, y + 6);
        ctx.lineTo(fx + sway * 0.5, y - 12 * s);
        ctx.stroke();
        if (!empty) {
          ctx.fillStyle = COLORS.manzanillaFlower;
          ctx.beginPath();
          ctx.arc(fx + sway * 0.5, y - 14 * s, 4 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e8c84a';
          ctx.beginPath();
          ctx.arc(fx + sway * 0.5, y - 14 * s, 1.8 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'hierbabuena': {
      ctx.fillStyle = empty ? '#3a6a4a' : COLORS.hierbabuena;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.ellipse(x - 12 * s + i * 8 * s, y - 6 - (i % 2) * 5 * s, 7 * s, 10 * s, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      break;
  }
}

function drawFirePit(ctx, x, y, cam, lit, fuel, time) {
  const sx = x - cam.x;
  const sy = y - cam.y;
  if (sx < -160 || sx > VIEW.width + 160 || sy < -160 || sy > VIEW.height + 160) return;
  // Anillo de piedras.
  ctx.fillStyle = '#7a7a7a';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a) * 26, sy + Math.sin(a) * 14, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Leña cruzada.
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx - 14, sy + 6);
  ctx.lineTo(sx + 14, sy - 6);
  ctx.moveTo(sx + 14, sy + 6);
  ctx.lineTo(sx - 14, sy - 6);
  ctx.stroke();
  if (lit) {
    const flick = 1 + Math.sin(time * 9 + x) * 0.12 + Math.sin(time * 23) * 0.06;
    const h = 34 * flick * (0.5 + fuel / 200);
    ctx.fillStyle = COLORS.fireEdge;
    ctx.beginPath();
    ctx.moveTo(sx, sy - h);
    ctx.quadraticCurveTo(sx + 13, sy - h * 0.4, sx + 6, sy + 2);
    ctx.quadraticCurveTo(sx - 6, sy + 2, sx - 13, sy - h * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.fireMid;
    ctx.beginPath();
    ctx.moveTo(sx, sy - h * 0.72);
    ctx.quadraticCurveTo(sx + 9, sy - h * 0.3, sx + 4, sy + 2);
    ctx.quadraticCurveTo(sx - 4, sy + 2, sx - 9, sy - h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.fireCore;
    ctx.beginPath();
    ctx.moveTo(sx, sy - h * 0.45);
    ctx.quadraticCurveTo(sx + 5, sy - h * 0.18, sx, sy + 2);
    ctx.quadraticCurveTo(sx - 5, sy - h * 0.18, sx, sy - h * 0.45);
    ctx.closePath();
    ctx.fill();
    // El comal sobre el fogón.
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 4, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- Personajes y criaturas ---

function drawChepe(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.walkCycle) * 2.5 : Math.sin(time * 2) * 0.8;
  const flash = p.hurtTimer > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  if (flash) ctx.globalAlpha = 0.45;
  // Sombra.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Piernas.
  ctx.fillStyle = COLORS.pants;
  const step = p.moving ? Math.sin(p.walkCycle) * 5 : 0;
  ctx.fillRect(x - 8, y + 2 + Math.max(0, step * 0.4), 6, 12 - Math.abs(step) * 0.3);
  ctx.fillRect(x + 2, y + 2 + Math.max(0, -step * 0.4), 6, 12 - Math.abs(step) * 0.3);
  // Camisa blanca.
  ctx.fillStyle = COLORS.shirt;
  rr(ctx, x - 11, y - 14 + bob * 0.4, 22, 18, 6);
  ctx.fill();
  // Machete a la cintura.
  if (p.machete) {
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 10, y - 8);
    ctx.lineTo(x + 20, y + 6);
    ctx.stroke();
  }
  // Cabeza y sombrero.
  ctx.fillStyle = COLORS.skin;
  ctx.beginPath();
  ctx.arc(x, y - 20 + bob * 0.4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.sombrero;
  ctx.beginPath();
  ctx.ellipse(x, y - 26 + bob * 0.4, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 29 + bob * 0.4, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ocote encendido en la mano.
  if (p.ocoteLit) {
    const fx = x + (p.dir === 'left' ? -16 : 16);
    const fy = y - 8 + bob * 0.4;
    const flick = 1 + Math.sin(time * 11) * 0.15;
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(fx - 2, fy, 4, 12);
    ctx.fillStyle = COLORS.fireMid;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 16 * flick);
    ctx.quadraticCurveTo(fx + 6, fy - 6, fx, fy);
    ctx.quadraticCurveTo(fx - 6, fy - 6, fx, fy - 16 * flick);
    ctx.fill();
  }
  // El machetazo.
  if (p.attackTimer > 0) {
    const a = p.dir === 'right' ? 0 : p.dir === 'left' ? Math.PI : p.dir === 'down' ? Math.PI / 2 : -Math.PI / 2;
    ctx.save();
    ctx.translate(x, y - 8);
    ctx.rotate(a);
    ctx.strokeStyle = 'rgba(230,230,230,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 44, -0.9, 0.9);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawCoyote(ctx, c, cam, time) {
  const x = c.x - cam.x;
  const y = c.y - cam.y;
  const run = Math.sin(time * 10 + c.seed) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.coyote;
  ctx.beginPath();
  ctx.ellipse(x, y, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cabeza hacia Chepe (a la izquierda o derecha según el lado).
  const facing = c.x < 0 ? 1 : -1;
  const hx = x + facing * 18;
  ctx.beginPath();
  ctx.arc(hx, y - 4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.coyote;
  ctx.beginPath();
  ctx.moveTo(hx - 6, y - 10);
  ctx.lineTo(hx - 3, y - 18);
  ctx.lineTo(hx + 1, y - 10);
  ctx.moveTo(hx + 3, y - 10);
  ctx.lineTo(hx + 7, y - 18);
  ctx.lineTo(hx + 9, y - 9);
  ctx.fill();
  // Hocico.
  ctx.fillStyle = COLORS.coyoteDark;
  ctx.beginPath();
  ctx.ellipse(hx + facing * 7, y - 2, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ojos ámbar.
  ctx.fillStyle = COLORS.coyoteEye;
  ctx.beginPath();
  ctx.arc(hx + facing * 2, y - 6, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Cola y patas.
  ctx.strokeStyle = COLORS.coyoteDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 2);
  ctx.quadraticCurveTo(x - 30, y - 6 + run, x - 34, y + 4 + run);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 2) {
    ctx.beginPath();
    ctx.moveTo(x + i * 10, y + 8);
    ctx.lineTo(x + i * 10 + run * 0.5, y + 13);
    ctx.stroke();
  }
}

function drawCadejo(ctx, c, cam, time) {
  const x = c.x - cam.x;
  const y = c.y - cam.y;
  const run = Math.sin(time * 12 + c.seed) * 2;
  // Resplandor de brasas.
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 60);
  glow.addColorStop(0, 'rgba(255,60,20,0.28)');
  glow.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, y + 15, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.cadejo;
  ctx.beginPath();
  ctx.ellipse(x, y, 26, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  const facing = c.x < 0 ? 1 : -1;
  const hx = x + facing * 24;
  ctx.beginPath();
  ctx.arc(hx, y - 6, 11, 0, Math.PI * 2);
  ctx.fill();
  // Orejas largas.
  ctx.beginPath();
  ctx.moveTo(hx - 8, y - 14);
  ctx.lineTo(hx - 4, y - 26);
  ctx.lineTo(hx + 1, y - 14);
  ctx.moveTo(hx + 3, y - 14);
  ctx.lineTo(hx + 8, y - 26);
  ctx.lineTo(hx + 11, y - 12);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(hx + facing * 9, y - 3, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ojos rojos que brillan.
  ctx.fillStyle = COLORS.cadejoEye;
  ctx.beginPath();
  ctx.arc(hx + facing * 2, y - 8, 2.6, 0, Math.PI * 2);
  ctx.arc(hx + facing * 7, y - 8, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,46,31,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(hx + facing * 2, y - 8, 4.5, 0, Math.PI * 2);
  ctx.arc(hx + facing * 7, y - 8, 4.5, 0, Math.PI * 2);
  ctx.stroke();
  // Cola con brasas en la punta.
  ctx.strokeStyle = COLORS.cadejo;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 2);
  ctx.quadraticCurveTo(x - 38, y - 8 + run, x - 44, y + 4 + run);
  ctx.stroke();
  ctx.fillStyle = COLORS.fireMid;
  ctx.beginPath();
  ctx.arc(x - 44, y + 4 + run, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.cadejo;
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 2) {
    ctx.beginPath();
    ctx.moveTo(x + i * 12, y + 10);
    ctx.lineTo(x + i * 12 + run * 0.5, y + 16);
    ctx.stroke();
  }
}

function drawSiguanaba(ctx, s, cam, time) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  const mist = 0.5 + Math.sin(time * 1.4) * 0.15;
  ctx.fillStyle = `rgba(220,220,230,${0.10 * mist})`;
  ctx.beginPath();
  ctx.arc(x, y, 46, 0, Math.PI * 2);
  ctx.fill();
  // Huipil blanco, de espaldas.
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 16);
  ctx.quadraticCurveTo(x - 14, y - 14, x, y - 18);
  ctx.quadraticCurveTo(x + 14, y - 14, x + 12, y + 16);
  ctx.closePath();
  ctx.fill();
  if (s.state === 'revela') {
    // La cara de caballo.
    ctx.fillStyle = '#d8cfc0';
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 7, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x - 3, y - 26, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 3, y - 26, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a2e2e';
    ctx.beginPath();
    ctx.ellipse(x, y - 12, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Pelo largo y negro, cubriéndole la espalda.
    ctx.fillStyle = '#14141a';
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 26);
    ctx.quadraticCurveTo(x - 13, y + 2, x - 8, y + 18);
    ctx.quadraticCurveTo(x, y + 22, x + 8, y + 18);
    ctx.quadraticCurveTo(x + 13, y + 2, x + 9, y - 26);
    ctx.closePath();
    ctx.fill();
  }
}

function drawDuende(ctx, d, cam, time) {
  const x = d.x - cam.x;
  const y = d.y - cam.y;
  const bob = Math.abs(Math.sin(time * 9)) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c93a2e';
  rr(ctx, x - 7, y - 6 - bob, 14, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(x, y - 12 - bob, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8b96a';
  ctx.beginPath();
  ctx.ellipse(x, y - 16 - bob, 11, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 19 - bob, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (d.stolen) {
    ctx.fillStyle = '#f2e9d0';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¡mío!', x, y - 26 - bob);
  }
}

function drawSombreron(ctx, s, cam, time) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.fillStyle = 'rgba(10,10,16,0.85)';
  ctx.beginPath();
  ctx.ellipse(x, y - 14, 60, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 26, 26, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(10,10,16,0.9)';
  rr(ctx, x - 9, y - 2, 18, 24, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,215,106,0.7)';
  ctx.beginPath();
  ctx.arc(x - 4, y - 10, 1.4, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 10, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

// --- El HUD ---

const INV_SLOTS = [
  'lena', 'piedra', 'maiz', 'frijoles', 'chipilin', 'loroco', 'platanos',
  'manzanilla', 'hierbabuena', 'tortillas', 'frijolesCocidos', 'atol',
  'elotesAsados', 'teManzanilla', 'teHierbabuena', 'mielLimon', 'ocotes',
];
const SLOT_KEYS = { maiz: '1', platanos: '2', ocotes: '3', teManzanilla: '4' };

export function inventorySlots() {
  const slotW = 58;
  const slotH = 52;
  const gap = 6;
  const total = INV_SLOTS.length * (slotW + gap) - gap;
  const x0 = (VIEW.width - total) / 2;
  const y0 = VIEW.height - slotH - 12;
  return INV_SLOTS.map((key, i) => ({
    key,
    x: x0 + i * (slotW + gap),
    y: y0,
    w: slotW,
    h: slotH,
  }));
}

function drawHUD(ctx, state) {
  const p = state.player;
  const w = state.world;
  ctx.textBaseline = 'alphabetic';

  // Panel superior izquierdo: salud y hambre.
  ctx.fillStyle = COLORS.hudPanel;
  rr(ctx, 14, 12, 300, 76, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Salud', 26, 32);
  const hearts = 5;
  for (let i = 0; i < hearts; i += 1) {
    const hpForHeart = 20;
    const filled = Math.max(0, Math.min(1, (p.hp - i * hpForHeart) / hpForHeart));
    heart(ctx, 76 + i * 26, 32, 9, filled >= 1 ? '#e2483a' : filled > 0 ? '#e2483a' : '#3a3a3a');
    if (filled > 0 && filled < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(76 + i * 26 - 10, 20, 20 * filled, 22);
      ctx.clip();
      heart(ctx, 76 + i * 26, 32, 9, '#e2483a');
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1;
    heart(ctx, 76 + i * 26, 32, 9, 'rgba(0,0,0,0)');
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('Hambre', 26, 62);
  ctx.fillStyle = '#222';
  rr(ctx, 76, 50, 200, 16, 8);
  ctx.fill();
  const hungerFrac = p.hunger / 100;
  ctx.fillStyle = hungerFrac > 0.5 ? '#e8a83a' : hungerFrac > 0.25 ? '#d86a2e' : '#c93a2a';
  if (hungerFrac > 0) {
    rr(ctx, 76, 50, Math.max(16, 200 * hungerFrac), 16, 8);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '11px sans-serif';
  ctx.fillText(`${Math.round(p.hunger)}`, 282, 62);

  // Panel superior derecho: día y dial del tiempo.
  ctx.fillStyle = COLORS.hudPanel;
  rr(ctx, VIEW.width - 224, 12, 210, 76, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Día ${Math.min(w.day, DAYS_TO_WIN)} / ${DAYS_TO_WIN}`, VIEW.width - 96, 36);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = isNight(w) ? '#9ab8e8' : '#ffd76a';
  ctx.fillText(isNight(w) ? 'Noche' : w.time < 0.58 ? 'Día' : 'Atardecer', VIEW.width - 96, 56);
  if (w.rain > 0.25) {
    ctx.fillStyle = '#8ab8d8';
    ctx.fillText('Lluvia', VIEW.width - 96, 74);
  }
  // El dial: el sol y la luna giran sobre el día.
  const cx = VIEW.width - 52;
  const cy = 50;
  ctx.strokeStyle = 'rgba(242,233,208,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  const sun = sunPosition(w);
  const dotX = cx + sun.x * 24;
  const dotY = cy + sun.y * 24;
  ctx.fillStyle = sun.night ? '#d8d8e8' : '#ffd76a';
  ctx.beginPath();
  ctx.arc(dotX, dotY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(242,233,208,0.6)';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Mensaje flotante.
  if (state.messageT > 0 && state.message) {
    ctx.globalAlpha = Math.min(1, state.messageT);
    ctx.fillStyle = COLORS.hudPanel;
    const tw = ctx.measureText(state.message).width + 36;
    rr(ctx, (VIEW.width - tw) / 2, 100, tw, 34, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 122);
    ctx.globalAlpha = 1;
  }

  // Objetivo al amanecer del primer día.
  if (w.day === 1 && w.time < 0.25 && state.screen === 'playing') {
    ctx.fillStyle = 'rgba(12,20,14,0.6)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sobrevive 5 días en el monte. Cosecha, cocina en el fogón y cuídate de noche.', VIEW.width / 2, 152);
  }

  // Inventario abajo.
  const slots = inventorySlots();
  ctx.fillStyle = COLORS.hudPanel;
  rr(ctx, slots[0].x - 10, slots[0].y - 8, (slots[slots.length - 1].x + slots[slots.length - 1].w) - slots[0].x + 20, slots[0].h + 26, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Inventario', slots[0].x, slots[0].y - 12 + 8);
  for (const slot of slots) {
    const count = slot.key === 'machete' ? 0 : (state.player.inv[slot.key] || 0);
    ctx.fillStyle = count > 0 || slot.key === 'machete' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,233,208,0.25)';
    ctx.lineWidth = 1;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 6);
    ctx.stroke();
    drawItemIcon(ctx, slot.key, slot.x + slot.w / 2, slot.y + 20, 22);
    ctx.fillStyle = count > 0 ? COLORS.hudText : 'rgba(242,233,208,0.45)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(count), slot.x + slot.w / 2, slot.y + slot.h - 6);
    if (SLOT_KEYS[slot.key]) {
      ctx.fillStyle = COLORS.hudAccent;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(SLOT_KEYS[slot.key], slot.x + 4, slot.y + 11);
    }
  }
  // El machete, aparte, junto al inventario.
  if (state.player.machete) {
    ctx.fillStyle = COLORS.hudPanel;
    rr(ctx, slots[slots.length - 1].x + slots[slots.length - 1].w + 12, slots[0].y, 52, slots[0].h, 6);
    ctx.fill();
    drawItemIcon(ctx, 'machete', slots[slots.length - 1].x + slots[slots.length - 1].w + 38, slots[0].y + 20, 22);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Machete', slots[slots.length - 1].x + slots[slots.length - 1].w + 38, slots[0].y + slots[0].h - 6);
  }

  // Pista de lo más cercano para cosechar.
  if (state.nearest && state.screen === 'playing' && !state.craftOpen) {
    ctx.fillStyle = 'rgba(12,20,14,0.75)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    const label = `Pulsa E para cosechar ${state.nearest.label}`;
    const tw = ctx.measureText(label).width + 28;
    rr(ctx, (VIEW.width - tw) / 2, VIEW.height - 116, tw, 30, 8);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(label, VIEW.width / 2, VIEW.height - 96);
  }
  // Ayuda chica abajo a la derecha.
  ctx.fillStyle = 'rgba(242,233,208,0.75)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD moverse · E cosechar · C cocinar · Espacio machete · R reiniciar', VIEW.width - 16, VIEW.height - 96);
}

// --- El panel de cocina ---

export function craftPanelLayout() {
  const recipes = craftList();
  const panelW = 880;
  const panelH = 500;
  const px = (VIEW.width - panelW) / 2;
  const py = (VIEW.height - panelH) / 2;
  const cellW = 420;
  const cellH = 76;
  const gapX = 16;
  const gapY = 10;
  const x0 = px + 12;
  const y0 = py + 64;
  const rects = recipes.map((r, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    return {
      id: r.id,
      x: x0 + col * (cellW + gapX),
      y: y0 + row * (cellH + gapY),
      w: cellW,
      h: cellH,
    };
  });
  return { px, py, panelW, panelH, rects };
}

function drawCraftPanel(ctx, state) {
  const layout = craftPanelLayout();
  ctx.fillStyle = 'rgba(5,10,6,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#1e2e1a';
  rr(ctx, layout.px, layout.py, layout.panelW, layout.panelH, 14);
  ctx.fill();
  ctx.strokeStyle = '#5a7a3a';
  ctx.lineWidth = 2;
  rr(ctx, layout.px, layout.py, layout.panelW, layout.panelH, 14);
  ctx.stroke();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Cocina y remedios del fogón', layout.px + 24, layout.py + 38);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(242,233,208,0.75)';
  ctx.fillText('Clic o tecla para hacer. Lo que lleva 🔥 necesita un fogón encendido cerca. C para cerrar.', layout.px + 24, layout.py + 58);

  const recipes = craftList();
  for (let i = 0; i < recipes.length; i += 1) {
    const r = recipes[i];
    const rect = layout.rects[i];
    const afford = canAfford(state, r);
    ctx.fillStyle = afford ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.25)';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(242,233,208,0.35)' : 'rgba(242,233,208,0.12)';
    ctx.lineWidth = 1;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.stroke();
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${r.key}]`, rect.x + 10, rect.y + 22);
    ctx.fillStyle = afford ? COLORS.hudText : 'rgba(242,233,208,0.5)';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${r.name}${r.needsFire ? ' 🔥' : ''}`, rect.x + 40, rect.y + 22);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = 'rgba(242,233,208,0.8)';
    ctx.fillText(r.costText, rect.x + 40, rect.y + 42);
    ctx.font = 'italic 11px sans-serif';
    ctx.fillStyle = 'rgba(242,233,208,0.6)';
    ctx.fillText(r.blurb, rect.x + 40, rect.y + 60);
  }
}

function canAfford(state, recipe) {
  for (const [key, amount] of Object.entries(recipe.cost)) {
    if ((state.player.inv[key] || 0) < amount) return false;
  }
  return true;
}

// --- Pantallas ---

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,16,8,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2e9d0';
  ctx.font = 'bold 96px Georgia, serif';
  ctx.fillText('LA MILPA', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('sobrevive en el monte', VIEW.width / 2, 296);
  ctx.fillStyle = '#f2e9d0';
  ctx.font = '16px sans-serif';
  ctx.fillText('Chepe quedó varado en el monte. Cosecha la milpa, cocina en el fogón', VIEW.width / 2, 350);
  ctx.fillText('y aguanta cinco días… que de noche rondan el coyote y el Cadejo.', VIEW.width / 2, 374);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Controles', VIEW.width / 2, 420);
  ctx.font = '14px sans-serif';
  const lines = [
    'WASD o flechas — caminar por el monte',
    'E — cosechar lo que tengas cerca (maíz, leña, hierbas…)',
    'C — abrir la cocina del fogón (tortillas, atol, remedios)',
    'Espacio — golpear con el machete',
    '1 maíz · 2 plátano · 3 encender el ocote · 4 té de manzanilla',
    'Clic en el inventario para comer o tomar algo · R reiniciar · M sonido',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 448 + i * 24));
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(Math.floor(state.animTime * 1.4) % 2 === 0 ? 'Pulsa ENTER para empezar' : '', VIEW.width / 2, 640);
  ctx.fillStyle = 'rgba(242,233,208,0.6)';
  ctx.font = '12px sans-serif';
  ctx.fillText('Un juego original, hecho a mano: sin fotos, sin música prestada, sin red.', VIEW.width / 2, 690);
}

function drawEnd(ctx, state, victory) {
  ctx.fillStyle = victory ? 'rgba(10,26,10,0.72)' : 'rgba(20,6,6,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2e9d0';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(victory ? '¡Sobreviviste a La Milpa!' : 'El monte te venció…', VIEW.width / 2, 300);
  ctx.font = '20px sans-serif';
  ctx.fillText(
    victory
      ? 'Cinco amaneceres. Chepe vuelve a casa con el morral lleno y el fogón encendido.'
      : `Chepe aguantó ${state.world.day - 1} ${state.world.day - 1 === 1 ? 'día' : 'días'} en el monte.`,
    VIEW.width / 2,
    350,
  );
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(242,233,208,0.85)';
  ctx.fillText(
    `Cosechaste ${state.stats.gathered} veces · cocinaste ${state.stats.crafted} veces · ahuyentaste ${state.stats.driven} ${state.stats.driven === 1 ? 'criatura' : 'criaturas'}.`,
    VIEW.width / 2,
    400,
  );
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Pulsa R para jugar otra vez', VIEW.width / 2, 470);
}

// --- El cuadro completo ---

export function render(ctx, state) {
  const time = state.animTime;
  // Cámara con temblor (la Siguanaba hace temblar la pantalla).
  const shake = state.shake > 0 ? state.shake * 10 : 0;
  const shX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const shY = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const cam = {
    x: Math.max(0, Math.min(state.world.width - VIEW.width, state.player.x - VIEW.width / 2)) + shX,
    y: Math.max(0, Math.min(state.world.height - VIEW.height, state.player.y - VIEW.height / 2)) + shY,
  };

  drawGround(ctx, state, cam);

  // Flores y pasto.
  for (const f of state.world.flowers) {
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    if (x < -10 || x > VIEW.width + 10 || y < -10 || y > VIEW.height + 10) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,90,30,0.7)';
  ctx.lineWidth = 1.5;
  for (const g of state.world.grassTufts) {
    const x = g.x - cam.x;
    const y = g.y - cam.y;
    if (x < -10 || x > VIEW.width + 10 || y < -10 || y > VIEW.height + 10) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + g.lean * 8, y - 9);
    ctx.stroke();
  }

  // El fogón viejo, apagado, donde Chepe amaneció.
  drawFirePit(ctx, state.world.fogonViejo.x, state.world.fogonViejo.y, cam, false, 0, time);
  // Los fogones encendidos.
  for (const f of state.fogones) {
    drawFirePit(ctx, f.x, f.y, cam, f.lit, f.fuel, time);
  }

  // Todo lo que tiene altura se dibuja de arriba abajo, para que Chepe
  // pase por detrás de un árbol y por delante de otro.
  const drawables = [];
  for (const tree of state.world.trees) drawables.push({ y: tree.y, fn: () => drawTree(ctx, tree, cam, time) });
  for (const rock of state.world.rocks) drawables.push({ y: rock.y, fn: () => drawRock(ctx, rock, cam) });
  for (const node of state.world.nodes) drawables.push({ y: node.y, fn: () => drawNode(ctx, node, cam, time) });
  for (const pk of state.pickups) {
    drawables.push({
      y: pk.y,
      fn: () => {
        const x = pk.x - cam.x;
        const y = pk.y - cam.y;
        drawItemIcon(ctx, pk.kind, x, y, 26);
        ctx.fillStyle = '#f2e9d0';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ITEM_NAMES[pk.kind] || pk.kind, x, y + 22);
      },
    });
  }
  if (state.siguanaba) drawables.push({ y: state.siguanaba.y, fn: () => drawSiguanaba(ctx, state.siguanaba, cam, time) });
  if (state.duende) drawables.push({ y: state.duende.y, fn: () => drawDuende(ctx, state.duende, cam, time) });
  if (state.sombreron) drawables.push({ y: state.sombreron.y, fn: () => drawSombreron(ctx, state.sombreron, cam, time) });
  for (const c of state.creatures) {
    drawables.push({ y: c.y, fn: () => (c.type === 'cadejo' ? drawCadejo(ctx, c, cam, time) : drawCoyote(ctx, c, cam, time)) });
  }
  drawables.push({ y: state.player.y, fn: () => drawChepe(ctx, state.player, cam, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Partículas: brasas, hojas, niebla.
  for (const pt of state.particles) {
    const x = pt.x - cam.x;
    const y = pt.y - cam.y;
    if (pt.kind === 'ember') {
      ctx.fillStyle = `rgba(255,${140 + Math.floor(60 * (pt.life / pt.maxLife))},40,${pt.life / pt.maxLife})`;
      ctx.beginPath();
      ctx.arc(x, y, pt.size * (pt.life / pt.maxLife), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'leaf') {
      ctx.fillStyle = `rgba(90,160,60,${pt.life / pt.maxLife})`;
      ctx.fillRect(x, y, pt.size, pt.size * 0.6);
    } else if (pt.kind === 'mist') {
      ctx.fillStyle = `rgba(220,220,230,${0.12 * (pt.life / pt.maxLife)})`;
      ctx.beginPath();
      ctx.arc(x, y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // La noche cae: oscuridad en un lienzo aparte, con agujeros de luz en
  // cada fogón y en el ocote, para que la luz se vea de verdad y el resto
  // del monte quede a oscuras.
  const dark = darknessAt(state.world);
  if (dark > 0.02) {
    const lightmap = getLightmap();
    const lctx = lightmap.getContext('2d');
    lctx.clearRect(0, 0, VIEW.width, VIEW.height);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(6,8,26,${dark})`;
    lctx.fillRect(0, 0, VIEW.width, VIEW.height);
    lctx.globalCompositeOperation = 'destination-out';
    const holes = [];
    for (const f of state.fogones) {
      if (f.lit) holes.push({ x: f.x - cam.x, y: f.y - cam.y, r: 215 });
    }
    if (state.player.ocoteLit) {
      holes.push({ x: state.player.x - cam.x, y: state.player.y - 8 - cam.y, r: 170 });
    }
    for (const H of holes) {
      const g = lctx.createRadialGradient(H.x, H.y, 12, H.x, H.y, H.r);
      g.addColorStop(0, 'rgba(0,0,0,0.96)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.72)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(H.x, H.y, H.r, 0, Math.PI * 2);
      lctx.fill();
    }
    ctx.drawImage(lightmap, 0, 0);
    // Estrellas sobre la oscuridad, y un tinte cálido junto a cada luz.
    if (isNight(state.world)) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 60; i += 1) {
        const sx = (i * 197.3) % VIEW.width;
        const sy = (i * 89.7) % (VIEW.height * 0.55);
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i));
        ctx.globalAlpha = tw * 0.8;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const H of holes) {
      const g = ctx.createRadialGradient(H.x, H.y, 8, H.x, H.y, H.r * 0.7);
      g.addColorStop(0, 'rgba(255,170,70,0.16)');
      g.addColorStop(1, 'rgba(255,140,50,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(H.x, H.y, H.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Lluvia, en pantalla.
  if (state.world.rain > 0.05) {
    ctx.strokeStyle = `rgba(170,200,230,${0.35 * state.world.rain})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 90; i += 1) {
      const rx = (i * 137.5 + time * 320) % (VIEW.width + 40) - 20;
      const ry = (i * 89.3 + time * 520) % (VIEW.height + 40) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }

  // El HUD, siempre encima.
  if (state.screen === 'playing') drawHUD(ctx, state);
  if (state.craftOpen && state.screen === 'playing') drawCraftPanel(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'gameover') drawEnd(ctx, state, false);
  if (state.screen === 'victory') drawEnd(ctx, state, true);
}
