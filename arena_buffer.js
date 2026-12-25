'use strict';
// МАТЕМАТИКА, КОЛЛИЗИИ И ОФФСКРИН-БУФЕР АРЕНЫ

// ============================================================================
// МАТЕМАТИКА И ГЕОМЕТРИЯ АРЕНЫ
// ============================================================================
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  return normalizeAngle(a + angleDiff(a, b) * t);
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function normalizeAngle(a) {
  while (a > PI) a -= TAU;
  while (a < -PI) a += TAU;
  return a;
}

function angleDiff(from, to) {
  return normalizeAngle(to - from);
}

function rotateToward(current, target, maxStep) {
  const diff = angleDiff(current, target);
  if (Math.abs(diff) <= maxStep) return target;
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function applyArenaMap(roomId) {
  currentMap = window.MapCatalog.getRoom(roomId);
  currentMapId = currentMap.id;
  currentChapterId = currentMap.chapterId || currentChapterId;
  WORLD_W = currentMap.worldW;
  WORLD_H = currentMap.worldH;
  BRAZIERS = currentMap.braziers;
  OBSTACLES = window.MapCatalog.buildObstaclesForMap(currentMapId);
  if (typeof arenaBuffer !== 'undefined' && arenaBuffer) {
    if (arenaBuffer.width !== WORLD_W || arenaBuffer.height !== WORLD_H) {
      arenaBuffer.width = WORLD_W;
      arenaBuffer.height = WORLD_H;
    }
  }
}

function getArenaBounds() {
  const cols = currentMap && currentMap.cols ? currentMap.cols : Math.round(WORLD_W / TILE);
  const rows = currentMap && currentMap.rows ? currentMap.rows : Math.round(WORLD_H / TILE);
  return {
    w: WORLD_W,
    h: WORLD_H,
    cols,
    rows,
    tile: TILE,
    minX: TILE,
    maxX: WORLD_W - TILE,
    minY: TILE,
    maxY: WORLD_H - TILE
  };
}

let lastNormalRoomId = null;

function pickRoomForWave(wave) {
  const posInCycle = ((wave - 1) % 10) + 1;
  if (posInCycle === 10) {
    return window.MapCatalog.getBossRoomId();
  }
  if (posInCycle === 5) {
    return window.MapCatalog.pickMiniBossRoomId(devState.miniBossPref || 'auto');
  }
  if (chapterRoomDeck.length === 0) {
    chapterRoomDeck = window.MapCatalog.buildChapterDeck(lastNormalRoomId);
  }
  const nextId = chapterRoomDeck.shift();
  lastNormalRoomId = nextId;
  return nextId;
}

function resolveCircleRects(entity) {
  for (const rect of OBSTACLES) {
    const closestX = clamp(entity.x, rect.x, rect.x + rect.w);
    const closestY = clamp(entity.y, rect.y, rect.y + rect.h);
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const d2 = dx * dx + dy * dy;
    if (d2 < entity.radius * entity.radius) {
      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        const push = entity.radius - d;
        entity.x += (dx / d) * push;
        entity.y += (dy / d) * push;
      } else {
        entity.x += entity.radius;
      }
    }
  }
}

function segmentIntersectsRect(x1, y1, x2, y2, r) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const checks = [
    [-dx, x1 - r.x],
    [dx, r.x + r.w - x1],
    [-dy, y1 - r.y],
    [dy, r.y + r.h - y1]
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

function hasLineOfSight(ax, ay, bx, by) {
  for (const rect of OBSTACLES) {
    if (rect.kind !== 'pillar') continue;
    if (segmentIntersectsRect(ax, ay, bx, by, rect)) return false;
  }
  return true;
}

// ============================================================================
// ОФФСКРИН-БУФЕР АРЕНЫ (2D-ТАЙЛЫ + ДЕКАЛИ КРОВИ)
// ============================================================================
const arenaBuffer = document.createElement('canvas');
arenaBuffer.width = WORLD_W;
arenaBuffer.height = WORLD_H;
const arenaCtx = arenaBuffer.getContext('2d');
let impactDecalCount = 0;

function renderStaticArena() {
  if (arenaBuffer.width !== WORLD_W || arenaBuffer.height !== WORLD_H) {
    arenaBuffer.width = WORLD_W;
    arenaBuffer.height = WORLD_H;
  }
  impactDecalCount = 0;
  window.MapCatalog.renderMapToCanvas(arenaCtx, currentMapId);
}

function stampBloodDecal(x, y, dirAngle, heavy = false) {
  const c = arenaCtx;
  const drops = heavy ? 9 : 5;
  for (let i = 0; i < drops; i++) {
    const spread = (Math.random() - 0.5) * 1.1;
    const distOff = Math.random() * (heavy ? 34 : 20) + 4;
    const px = clamp(x + Math.cos(dirAngle + spread) * distOff, TILE + 8, WORLD_W - TILE - 8);
    const py = clamp(y + Math.sin(dirAngle + spread) * distOff, TILE + 8, WORLD_H - TILE - 8);
    const radX = 3 + Math.random() * (heavy ? 8 : 5);
    const radY = 2 + Math.random() * (heavy ? 5 : 3.5);
    c.fillStyle = `rgba(${85 + Math.floor(Math.random() * 45)}, 12, 16, ${0.42 + Math.random() * 0.3})`;
    c.beginPath();
    c.ellipse(px, py, radX, radY, dirAngle + spread, 0, TAU);
    c.fill();
  }
}

function stampGroundCrack(x1, y1, x2, y2, width = 70, seed = 0) {
  const c = arenaCtx;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const perpX = -sinA;
  const perpY = cosA;
  const len = Math.max(8, dist(x1, y1, x2, y2));

  // Детерминированный генератор от seed, чтобы след разлома совпадал у хоста и гостей
  let s = (seed ? Math.abs(Math.floor(seed)) : Math.abs(Math.round(x1 * 17.3 + y1 * 31.7 + x2 * 11.1 + y2 * 7.9))) >>> 0;
  if (s === 0) s = 1337;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  c.save();
  c.beginPath();
  c.rect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
  c.clip();

  // Строим неравномерную рваную линию основного скола
  const spine = [{ x: x1, y: y1, w: 0.9 + rnd() * 0.35 }];
  let d = 0;
  let lat = (rnd() - 0.5) * width * 0.14;
  while (d < len - 10) {
    const step = 10 + rnd() * 16;
    d = Math.min(len, d + step);
    const t = d / len;
    if (d >= len) {
      spine.push({ x: x2, y: y2, w: 0.7 + rnd() * 0.3 });
    } else {
      lat = clamp(lat * 0.45 + (rnd() - 0.5) * width * 0.34, -width * 0.24, width * 0.24);
      spine.push({
        x: x1 + cosA * d + perpX * lat,
        y: y1 + sinA * d + perpY * lat,
        w: 0.65 + rnd() * 0.65 * (1 - t * 0.2)
      });
    }
  }
  if (spine.length < 2) {
    spine.push({ x: x2, y: y2, w: 0.8 });
  }

  // Выжженная неровная полоса скола вокруг трещины
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 0; i < spine.length - 1; i++) {
    const a = spine[i];
    const b = spine[i + 1];
    c.strokeStyle = `rgba(12, 9, 9, ${0.32 + rnd() * 0.14})`;
    c.lineWidth = width * (0.32 + rnd() * 0.22);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }

  // Тёмная основная трещина с переменной шириной сегментов + светлая фаска сколотого камня
  const crackBase = currentMap && currentMap.theme ? currentMap.theme.blockBase || 48 : 48;
  const edgeCol = crackBase > 90 ? 'rgba(255, 248, 226, 0.44)' : 'rgba(156, 146, 134, 0.34)';
  for (let i = 0; i < spine.length - 1; i++) {
    const a = spine[i];
    const b = spine[i + 1];
    // Мягкая глубина разлома
    c.strokeStyle = 'rgba(12, 10, 12, 0.42)';
    c.lineWidth = 4.6 + a.w * 2.6;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();

    // Основная чёрная трещина
    c.strokeStyle = 'rgba(6, 5, 7, 0.94)';
    c.lineWidth = 2.1 + a.w * 2.1;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();

    // Тонкая светлая фаска скола с одной стороны
    c.strokeStyle = edgeCol;
    c.lineWidth = 1.05;
    c.beginPath();
    c.moveTo(a.x + perpX * 1.8, a.y + perpY * 1.8);
    c.lineTo(b.x + perpX * 1.8, b.y + perpY * 1.8);
    c.stroke();
  }

  // Ветвящиеся боковые трещины (неравномерные, с изломом и сужением)
  const branches = Math.max(2, Math.round(len / 14));
  for (let i = 0; i < branches; i++) {
    const segIdx = Math.min(spine.length - 2, Math.floor(rnd() * (spine.length - 1)));
    const frac = rnd();
    const bx = lerp(spine[segIdx].x, spine[segIdx + 1].x, frac);
    const by = lerp(spine[segIdx].y, spine[segIdx + 1].y, frac);
    const bSide = rnd() < 0.5 ? 1 : -1;
    let bAngle = angle + bSide * (0.42 + rnd() * 0.78);
    const bSegs = rnd() < 0.55 ? 3 : 2;
    let bW = 1.6 + rnd() * 1.1;
    let cx = bx;
    let cy = by;

    for (let sIdx = 0; sIdx < bSegs; sIdx++) {
      const segL = (6 + rnd() * (width * 0.16)) * (1 - sIdx * 0.18);
      bAngle += (rnd() - 0.5) * 0.62;
      const nx = cx + Math.cos(bAngle) * segL;
      const ny = cy + Math.sin(bAngle) * segL;
      c.strokeStyle = `rgba(8, 7, 8, ${0.86 - sIdx * 0.14})`;
      c.lineWidth = Math.max(0.8, bW * (1 - sIdx * 0.28));
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(nx, ny);
      c.stroke();
      cx = nx;
      cy = ny;
    }

    // Неровный каменный осколок-многоугольник рядом с кромкой разлома
    if (rnd() < 0.75) {
      const sx = bx + perpX * bSide * (5 + rnd() * width * 0.24) + (rnd() - 0.5) * 6;
      const sy = by + perpY * bSide * (5 + rnd() * width * 0.24) + (rnd() - 0.5) * 6;
      const sr = 2.4 + rnd() * 3.6;
      const rot = rnd() * TAU;
      c.fillStyle = rnd() < 0.55 ? 'rgba(68, 60, 54, 0.56)' : 'rgba(30, 26, 25, 0.68)';
      c.beginPath();
      for (let v = 0; v < 4; v++) {
        const va = rot + (TAU * v) / 4 + (rnd() - 0.5) * 0.5;
        const vr = sr * (0.65 + rnd() * 0.55);
        const vx = sx + Math.cos(va) * vr;
        const vy = sy + Math.sin(va) * vr;
        if (v === 0) c.moveTo(vx, vy);
        else c.lineTo(vx, vy);
      }
      c.closePath();
      c.fill();
    }
  }
  c.restore();
}

function stampWallCrack(x, y, angle) {
  const c = arenaCtx;
  const cx = clamp(x + Math.cos(angle) * 10, 6, WORLD_W - 6);
  const cy = clamp(y + Math.sin(angle) * 10, 6, WORLD_H - 6);
  c.save();

  c.fillStyle = 'rgba(8, 7, 8, 0.86)';
  c.beginPath();
  c.arc(cx, cy, 10, 0, TAU);
  c.fill();

  for (let i = 0; i < 7; i++) {
    const a = (TAU / 7) * i + (Math.random() - 0.5) * 0.45;
    const r1 = 10 + Math.random() * 12;
    const r2 = r1 + 10 + Math.random() * 18;
    c.strokeStyle = 'rgba(6, 5, 6, 0.92)';
    c.lineWidth = 2.2 - i * 0.12;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * r1 + (Math.random() - 0.5) * 4, cy + Math.sin(a) * r1 + (Math.random() - 0.5) * 4);
    c.lineTo(cx + Math.cos(a + (Math.random() - 0.5) * 0.4) * r2, cy + Math.sin(a + (Math.random() - 0.5) * 0.4) * r2);
    c.stroke();

    c.strokeStyle = 'rgba(98, 86, 78, 0.4)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx + 1, cy + 1);
    c.lineTo(cx + Math.cos(a) * r1 + 1, cy + Math.sin(a) * r1 + 1);
    c.stroke();
  }
  c.restore();
}

function stampCraterCircle(cx, cy, radius) {
  const c = arenaCtx;
  c.save();
  c.beginPath();
  c.rect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
  c.clip();

  // Тёмный выжженный кратер на всю область круга
  const grad = c.createRadialGradient(cx, cy, 8, cx, cy, radius);
  grad.addColorStop(0, 'rgba(8, 6, 7, 0.78)');
  grad.addColorStop(0.55, 'rgba(14, 10, 10, 0.48)');
  grad.addColorStop(0.88, 'rgba(18, 13, 12, 0.24)');
  grad.addColorStop(1, 'rgba(18, 13, 12, 0)');
  c.fillStyle = grad;
  c.beginPath();
  c.arc(cx, cy, radius, 0, TAU);
  c.fill();

  // Несколько ломаных концентрических колец разлома с фасками (эффект полностью расколотого круга)
  const ringFracs = [0.28, 0.56, 0.84, 0.98];
  for (let rIdx = 0; rIdx < ringFracs.length; rIdx++) {
    const baseR = radius * ringFracs[rIdx];
    const segs = 22 + rIdx * 8;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (TAU * i) / segs;
      const jit = (Math.random() - 0.5) * (radius * 0.09);
      pts.push({ x: cx + Math.cos(a) * (baseR + jit), y: cy + Math.sin(a) * (baseR + jit) });
    }
    c.strokeStyle = rIdx === ringFracs.length - 1 ? 'rgba(9, 7, 8, 0.72)' : 'rgba(6, 5, 6, 0.9)';
    c.lineWidth = rIdx === 0 ? 2.6 : rIdx === ringFracs.length - 1 ? 1.8 : 2.1;
    c.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) c.moveTo(pts[i].x, pts[i].y);
      else c.lineTo(pts[i].x, pts[i].y);
    }
    c.closePath();
    c.stroke();

    // Тонкая светлая фаска сколотой кромки
    if (rIdx < 3) {
      c.strokeStyle = 'rgba(150, 140, 128, 0.25)';
      c.lineWidth = 0.9;
      c.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) c.moveTo(pts[i].x + 1.2, pts[i].y + 1.2);
        else c.lineTo(pts[i].x + 1.2, pts[i].y + 1.2);
      }
      c.closePath();
      c.stroke();
    }
  }

  // Хаотичная паутина трещин по всей площади круга
  const webLines = 28;
  for (let i = 0; i < webLines; i++) {
    const a1 = Math.random() * TAU;
    const r1 = (0.08 + Math.random() * 0.55) * radius;
    const a2 = a1 + (Math.random() - 0.5) * 0.9;
    const r2 = Math.min(radius * 0.98, r1 + (0.18 + Math.random() * 0.35) * radius);
    const x1 = cx + Math.cos(a1) * r1;
    const y1 = cy + Math.sin(a1) * r1;
    const x2 = cx + Math.cos(a2) * r2;
    const y2 = cy + Math.sin(a2) * r2;
    const xm = (x1 + x2) * 0.5 + (Math.random() - 0.5) * 14;
    const ym = (y1 + y2) * 0.5 + (Math.random() - 0.5) * 14;

    c.strokeStyle = 'rgba(7, 6, 7, 0.86)';
    c.lineWidth = 1.2 + Math.random() * 1.4;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(xm, ym);
    c.lineTo(x2, y2);
    c.stroke();
  }

  // Приподнятые сколотые каменные осколки-многоугольники и мелкая крошка
  const baseShadeC = currentMap && currentMap.theme ? currentMap.theme.blockBase || 48 : 48;
  for (let i = 0; i < 34; i++) {
    const a = Math.random() * TAU;
    const r = Math.sqrt(Math.random()) * radius * 0.94;
    const sx = cx + Math.cos(a) * r;
    const sy = cy + Math.sin(a) * r;
    const pw = 3 + Math.random() * 5.5;
    const ph = 2.4 + Math.random() * 4.5;
    const sh = clamp(baseShadeC + Math.floor((Math.random() - 0.4) * 32), 24, 155);
    c.save();
    c.translate(sx, sy);
    c.rotate(Math.random() * TAU);
    c.fillStyle = 'rgba(6, 5, 6, 0.46)';
    c.fillRect(-pw * 0.5 + 1.4, -ph * 0.5 + 1.6, pw, ph);
    c.fillStyle = `rgb(${sh}, ${sh - 2}, ${sh - 4})`;
    c.strokeStyle = 'rgba(8, 7, 9, 0.78)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-pw * 0.45, -ph * 0.5);
    c.lineTo(pw * 0.5, -ph * 0.3);
    c.lineTo(pw * 0.38, ph * 0.5);
    c.lineTo(-pw * 0.5, ph * 0.35);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }
  c.restore();
}

// Универсальная детерминированная штамповка кратера/трещин/камушков от мощных атак
// style: 'stone' | 'fp_shatter' | 'fire' | 'holy' | 'necro' | 'slash'
function stampImpactCrater(cx, cy, radius = 56, style = 'stone', seed = 0) {
  const c = arenaCtx;
  const r = clamp(radius || 56, 22, 195);
  const theme = currentMap && currentMap.theme ? currentMap.theme : { blockBase: 38 };
  const baseShade = theme.blockBase || 48;

  impactDecalCount++;
  // Мягкое ограничение, чтобы за долгий бой арена оставалась читаемой
  const fadeMult = impactDecalCount > 55 ? 0.35 : impactDecalCount > 32 ? 0.62 : 1.0;

  let s = (seed ? Math.abs(Math.floor(seed)) : Math.abs(Math.round(cx * 29.3 + cy * 47.1 + r * 13.7))) >>> 0;
  if (s === 0) s = 4242;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  c.save();
  c.beginPath();
  c.rect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
  c.clip();
  c.globalAlpha = fadeMult;

  const isFpShatter = style === 'fp_shatter';
  const isFracturedSlab = isFpShatter || style === 'stone';

  // ============================================================================
  // ДЕТАЛИЗИРОВАННЫЙ ПРОЛОМ КАМЕННОГО ПОЛА ('fp_shatter' И УЛУЧШЕННЫЙ 'stone')
  // ============================================================================
  if (isFracturedSlab) {
    // 1. Тёмный асимметричный ореол пыли, сколотого пепла и лёгкого фиолетового выжженного следа
    const dustLobes = isFpShatter ? 4 : 3;
    for (let l = 0; l < dustLobes; l++) {
      const la = rnd() * TAU;
      const off = r * (0.06 + rnd() * 0.14);
      const lx = cx + Math.cos(la) * off;
      const ly = cy + Math.sin(la) * off;
      const lr = r * (0.78 + rnd() * 0.32);
      const dg = c.createRadialGradient(lx, ly, lr * 0.08, lx, ly, lr);
      if (isFpShatter) {
        dg.addColorStop(0, 'rgba(10, 6, 16, 0.54)');
        dg.addColorStop(0.45, 'rgba(32, 16, 48, 0.28)');
        dg.addColorStop(0.78, 'rgba(58, 28, 86, 0.11)');
        dg.addColorStop(1, 'rgba(14, 10, 18, 0)');
      } else {
        dg.addColorStop(0, 'rgba(10, 9, 10, 0.48)');
        dg.addColorStop(0.5, 'rgba(22, 19, 18, 0.24)');
        dg.addColorStop(1, 'rgba(16, 14, 14, 0)');
      }
      c.fillStyle = dg;
      c.beginPath();
      c.ellipse(lx, ly, lr, lr * (0.74 + rnd() * 0.28), rnd() * PI, 0, TAU);
      c.fill();
    }

    // 2. Мозаика разбитых каменных плит (2–3 неправильных яруса вокруг эпицентра)
    // Строим угловые сектора и 3 неровных радиуса колец, чтобы плиты стыковались со швами
    const tiers = isFpShatter ? (r >= 95 ? 3 : 2) : r >= 68 ? 2 : 1;
    const sectorCount = clamp(Math.round(r / 13) + (isFpShatter ? 3 : 1), 6, 13);
    const sectorAngles = [];
    let angAcc = rnd() * TAU;
    const rawWeights = [];
    let wSum = 0;
    for (let i = 0; i < sectorCount; i++) {
      const w = 0.55 + rnd() * 0.95;
      rawWeights.push(w);
      wSum += w;
    }
    for (let i = 0; i < sectorCount; i++) {
      sectorAngles.push(angAcc);
      angAcc += (rawWeights[i] / wSum) * TAU;
    }

    const ringRadii = []; // [tierIndex][sectorIndex]
    const baseFracs = tiers === 3 ? [0.22, 0.48, 0.74, 0.94] : tiers === 2 ? [0.22, 0.54, 0.86] : [0.24, 0.68];
    for (let t = 0; t <= tiers; t++) {
      const row = [];
      for (let i = 0; i < sectorCount; i++) {
        const jitter = (rnd() - 0.5) * (t === 0 ? 0.1 : 0.16);
        row.push(r * clamp(baseFracs[t] + jitter, 0.12, 1.04));
      }
      ringRadii.push(row);
    }

    // Рисуем плиты от внешнего яруса к внутреннему
    for (let t = tiers - 1; t >= 0; t--) {
      for (let i = 0; i < sectorCount; i++) {
        // На самом внешнем ярусе часть плит пропускаем для рваного, некруглого силуэта
        if (t === tiers - 1 && rnd() < 0.24) continue;

        const nextI = (i + 1) % sectorCount;
        const a0 = sectorAngles[i];
        const a1 = i === sectorCount - 1 ? sectorAngles[0] + TAU : sectorAngles[nextI];
        const aMid = (a0 + a1) * 0.5 + (rnd() - 0.5) * (a1 - a0) * 0.25;

        const rIn0 = ringRadii[t][i];
        const rIn1 = ringRadii[t][nextI];
        const rOut0 = ringRadii[t + 1][i];
        const rOut1 = ringRadii[t + 1][nextI];
        const rOutMid = (rOut0 + rOut1) * 0.5 + (rnd() - 0.5) * r * 0.08;

        // Лёгкий сдвиг плиты наружу от удара (образует видимые зазоры-швы)
        const tiltPush = (tiers - t) * (isFpShatter ? 1.8 : 1.2) + rnd() * 1.4;
        const ox = Math.cos(aMid) * tiltPush;
        const oy = Math.sin(aMid) * tiltPush;

        const p0 = { x: cx + Math.cos(a0) * rIn0 + ox, y: cy + Math.sin(a0) * rIn0 + oy };
        const p1 = { x: cx + Math.cos(a0) * rOut0 + ox, y: cy + Math.sin(a0) * rOut0 + oy };
        const p2 = { x: cx + Math.cos(aMid) * rOutMid + ox, y: cy + Math.sin(aMid) * rOutMid + oy };
        const p3 = { x: cx + Math.cos(a1) * rOut1 + ox, y: cy + Math.sin(a1) * rOut1 + oy };
        const p4 = { x: cx + Math.cos(a1) * rIn1 + ox, y: cy + Math.sin(a1) * rIn1 + oy };

        // Внутренние плиты чуть темнее (просели в воронку), каждая со своим оттенком камня
        const depthDarken = (tiers - 1 - t) * 7;
        const sh = clamp(baseShade - depthDarken + Math.floor((rnd() - 0.42) * 24), 18, 152);
        const rCol = isFpShatter ? clamp(sh - 2, 16, 150) : sh;
        const gCol = isFpShatter ? clamp(sh - 5, 14, 145) : clamp(sh - 2, 16, 150);
        const bCol = isFpShatter ? clamp(sh + 5, 20, 160) : clamp(sh - 4, 16, 148);

        // Тень проседания под плитой
        c.fillStyle = 'rgba(6, 5, 8, 0.52)';
        c.beginPath();
        c.moveTo(p0.x + 1.5, p0.y + 2.0);
        c.lineTo(p1.x + 1.5, p1.y + 2.0);
        c.lineTo(p2.x + 1.5, p2.y + 2.0);
        c.lineTo(p3.x + 1.5, p3.y + 2.0);
        c.lineTo(p4.x + 1.5, p4.y + 2.0);
        c.closePath();
        c.fill();

        // Тело каменной плиты
        c.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(0.76 - t * 0.08).toFixed(2)})`;
        c.beginPath();
        c.moveTo(p0.x, p0.y);
        c.lineTo(p1.x, p1.y);
        c.lineTo(p2.x, p2.y);
        c.lineTo(p3.x, p3.y);
        c.lineTo(p4.x, p4.y);
        c.closePath();
        c.fill();

        // Глубокий тёмный шов-разлом по контуру плиты
        c.strokeStyle = 'rgba(7, 5, 10, 0.88)';
        c.lineWidth = t === 0 ? 2.1 : 1.45;
        c.lineJoin = 'round';
        c.stroke();

        // Светлая каменная фаска по верхнему/левому сколу (3D-объём просевшего пола)
        const hiR = Math.min(245, rCol + 44);
        const hiG = Math.min(240, gCol + 40);
        const hiB = Math.min(248, bCol + (isFpShatter ? 48 : 34));
        c.strokeStyle = `rgba(${hiR}, ${hiG}, ${hiB}, ${(0.34 + rnd() * 0.14).toFixed(2)})`;
        c.lineWidth = 1.05;
        c.beginPath();
        c.moveTo(p0.x, p0.y);
        c.lineTo(p1.x, p1.y);
        c.lineTo(p2.x, p2.y);
        c.stroke();
      }
    }

    // 3. Глубокая центральная яма/пробой неправильной угловатой формы
    const pitVerts = 9 + Math.floor(rnd() * 4);
    const pitPts = [];
    for (let i = 0; i < pitVerts; i++) {
      const a = (i / pitVerts) * TAU + (rnd() - 0.5) * 0.24;
      const pr = r * (0.14 + rnd() * 0.13);
      pitPts.push({ x: cx + Math.cos(a) * pr, y: cy + Math.sin(a) * pr });
    }
    c.fillStyle = isFpShatter ? 'rgba(9, 4, 16, 0.92)' : 'rgba(8, 7, 8, 0.88)';
    c.beginPath();
    for (let i = 0; i < pitPts.length; i++) {
      if (i === 0) c.moveTo(pitPts[i].x, pitPts[i].y);
      else c.lineTo(pitPts[i].x, pitPts[i].y);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(4, 3, 6, 0.95)';
    c.lineWidth = 2.0;
    c.stroke();

    // Едва заметное тёмно-фиолетовое тление в глубине пробоя для 'fp_shatter'
    if (isFpShatter) {
      const emg = c.createRadialGradient(cx, cy, 1, cx, cy, r * 0.22);
      emg.addColorStop(0, 'rgba(147, 51, 234, 0.34)');
      emg.addColorStop(0.55, 'rgba(88, 28, 135, 0.16)');
      emg.addColorStop(1, 'rgba(18, 6, 30, 0)');
      c.fillStyle = emg;
      c.beginPath();
      c.arc(cx, cy, r * 0.22, 0, TAU);
      c.fill();
    }

    // 4. Несимметричные ломаные трещины с ветвлениями (группами, не равномерной звездой!)
    const clusterCount = isFpShatter ? 3 + Math.floor(rnd() * 2) : 3;
    const crackAngles = [];
    const baseClusterA = rnd() * TAU;
    for (let cl = 0; cl < clusterCount; cl++) {
      const clCenter = baseClusterA + (cl / clusterCount) * TAU + (rnd() - 0.5) * 0.72;
      const inCluster = isFpShatter ? 2 + (rnd() < 0.55 ? 1 : 0) : 1 + (rnd() < 0.65 ? 1 : 0);
      for (let j = 0; j < inCluster; j++) {
        crackAngles.push(clCenter + (rnd() - 0.5) * 0.52);
      }
    }

    const crackEdgeCol = isFpShatter
      ? 'rgba(168, 128, 212, 0.26)'
      : baseShade > 90
        ? 'rgba(255, 248, 226, 0.36)'
        : 'rgba(150, 140, 128, 0.28)';
    c.lineCap = 'round';
    c.lineJoin = 'round';

    for (let i = 0; i < crackAngles.length; i++) {
      const startA = crackAngles[i];
      const totalL = r * (0.58 + rnd() * 0.68);
      const segs = 3 + Math.floor(rnd() * 2);
      let px = cx + Math.cos(startA) * (r * (0.12 + rnd() * 0.08));
      let py = cy + Math.sin(startA) * (r * (0.12 + rnd() * 0.08));
      let a = startA + (rnd() - 0.5) * 0.22;
      const pts = [{ x: px, y: py, a }];
      for (let k = 0; k < segs; k++) {
        const sl = (totalL / segs) * (0.65 + rnd() * 0.7);
        // Резкий излом по "швам" камня
        a += (rnd() < 0.5 ? 1 : -1) * (0.16 + rnd() * 0.42);
        px += Math.cos(a) * sl;
        py += Math.sin(a) * sl;
        pts.push({ x: px, y: py, a });
      }

      // Рисуем сегмент за сегментом с затухающей толщиной (от ~3px у кратера до ~0.7px на кончике)
      const startW = isFpShatter ? 2.6 + rnd() * 0.8 : 2.1 + rnd() * 0.7;
      for (let k = 0; k < pts.length - 1; k++) {
        const frac = k / (pts.length - 1);
        const segW = Math.max(0.7, startW * (1 - frac * 0.74));
        const pA = pts[k];
        const pB = pts[k + 1];

        // Тёмный разлом
        c.strokeStyle = `rgba(7, 5, 9, ${(0.92 - frac * 0.2).toFixed(2)})`;
        c.lineWidth = segW;
        c.beginPath();
        c.moveTo(pA.x, pA.y);
        c.lineTo(pB.x, pB.y);
        c.stroke();

        // Тонкая фиолетовая прожилка только у самого основания трещины для 'fp_shatter'
        if (isFpShatter && k === 0) {
          c.strokeStyle = 'rgba(139, 92, 246, 0.28)';
          c.lineWidth = 0.85;
          c.stroke();
        }

        // Светлая фаска скола рядом с трещиной
        if (k < 2) {
          c.strokeStyle = crackEdgeCol;
          c.lineWidth = 0.8;
          c.beginPath();
          c.moveTo(pA.x + 1.1, pA.y + 1.1);
          c.lineTo(pB.x + 1.1, pB.y + 1.1);
          c.stroke();
        }
      }

      // Вторичные тонкие ответвления
      for (let k = 1; k < pts.length - 1; k++) {
        if (rnd() > 0.62) continue;
        const node = pts[k];
        let ba = node.a + (rnd() < 0.5 ? 1 : -1) * (0.45 + rnd() * 0.65);
        const bl1 = totalL * (0.16 + rnd() * 0.18);
        const bx1 = node.x + Math.cos(ba) * bl1;
        const by1 = node.y + Math.sin(ba) * bl1;
        ba += (rnd() - 0.5) * 0.55;
        const bx2 = bx1 + Math.cos(ba) * (bl1 * 0.6);
        const by2 = by1 + Math.sin(ba) * (bl1 * 0.6);
        c.strokeStyle = 'rgba(8, 6, 10, 0.74)';
        c.lineWidth = 0.95;
        c.beginPath();
        c.moveTo(node.x, node.y);
        c.lineTo(bx1, by1);
        c.lineTo(bx2, by2);
        c.stroke();
      }
    }

    // 5. Вывернутые каменные глыбы у кромки воронки (крупные 6–10px) + средние осколки + мелкая крошка
    const bigChunkCount = isFpShatter ? clamp(Math.round(r / 11), 6, 15) : clamp(Math.round(r / 16), 3, 9);
    const smallChunkCount = isFpShatter ? clamp(Math.round(r / 6.5), 10, 24) : clamp(Math.round(r / 9), 6, 16);

    const drawStoneChunk = (sx, sy, pw, ph, rot, shadeVal) => {
      c.save();
      c.translate(sx, sy);
      c.rotate(rot);
      // Падающая тень
      c.fillStyle = 'rgba(5, 4, 8, 0.56)';
      c.beginPath();
      c.moveTo(-pw * 0.44 + 1.8, -ph * 0.48 + 2.2);
      c.lineTo(pw * 0.52 + 1.8, -ph * 0.28 + 2.2);
      c.lineTo(pw * 0.36 + 1.8, ph * 0.52 + 2.2);
      c.lineTo(-pw * 0.48 + 1.8, ph * 0.34 + 2.2);
      c.closePath();
      c.fill();

      // Основной объём камня
      const cr = isFpShatter ? clamp(shadeVal - 2, 18, 162) : shadeVal;
      const cg = isFpShatter ? clamp(shadeVal - 4, 16, 156) : clamp(shadeVal - 2, 18, 160);
      const cb = isFpShatter ? clamp(shadeVal + 6, 22, 172) : clamp(shadeVal - 4, 18, 158);
      c.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
      c.strokeStyle = 'rgba(7, 6, 9, 0.88)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(-pw * 0.46, -ph * 0.5);
      c.lineTo(pw * 0.48, -ph * 0.34);
      c.lineTo(pw * 0.54, ph * 0.14);
      c.lineTo(pw * 0.28, ph * 0.5);
      c.lineTo(-pw * 0.5, ph * 0.34);
      c.closePath();
      c.fill();
      c.stroke();

      // Светлая грань скола на камне
      c.strokeStyle = `rgba(${Math.min(255, cr + 52)}, ${Math.min(255, cg + 48)}, ${Math.min(255, cb + 44)}, 0.5)`;
      c.lineWidth = 0.85;
      c.beginPath();
      c.moveTo(-pw * 0.42, ph * 0.18);
      c.lineTo(-pw * 0.42, -ph * 0.42);
      c.lineTo(pw * 0.4, -ph * 0.3);
      c.stroke();
      c.restore();
    };

    for (let i = 0; i < bigChunkCount; i++) {
      const a = rnd() * TAU;
      const distR = r * (0.28 + rnd() * 0.56);
      const pw = 6.0 + rnd() * 4.4;
      const ph = 4.6 + rnd() * 3.8;
      const sh = clamp(baseShade + Math.floor((rnd() - 0.32) * 34), 24, 158);
      drawStoneChunk(cx + Math.cos(a) * distR, cy + Math.sin(a) * distR, pw, ph, rnd() * TAU, sh);
    }

    for (let i = 0; i < smallChunkCount; i++) {
      const a = rnd() * TAU;
      const distR = r * (0.42 + rnd() * 0.72);
      const pw = 2.6 + rnd() * 3.4;
      const ph = 2.0 + rnd() * 2.8;
      const sh = clamp(baseShade + Math.floor((rnd() - 0.35) * 36), 22, 156);
      drawStoneChunk(cx + Math.cos(a) * distR, cy + Math.sin(a) * distR, pw, ph, rnd() * TAU, sh);
    }

    // Мелкая каменная крошка и щебень дальше от эпицентра
    const gravelCount = isFpShatter ? clamp(Math.round(r / 3.8), 14, 38) : clamp(Math.round(r / 5.5), 8, 22);
    for (let i = 0; i < gravelCount; i++) {
      const a = rnd() * TAU;
      const distR = r * (0.22 + rnd() * 1.04);
      const gx = cx + Math.cos(a) * distR;
      const gy = cy + Math.sin(a) * distR;
      const sh = clamp(baseShade + Math.floor((rnd() - 0.38) * 38), 22, 154);
      c.fillStyle = `rgba(${sh}, ${sh - 2}, ${sh - 3}, ${(0.46 + rnd() * 0.36).toFixed(2)})`;
      c.fillRect(gx, gy, 1.4 + rnd() * 2.1, 1.3 + rnd() * 1.9);
    }

    c.restore();
    return;
  }

  // 1. Базовый отпечаток эпицентра (нагар / скол / рунический след) для fire / holy / necro / slash
  const coreGrad = c.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
  if (style === 'fire') {
    coreGrad.addColorStop(0, 'rgba(10, 6, 5, 0.72)');
    coreGrad.addColorStop(0.45, 'rgba(34, 15, 10, 0.44)');
    coreGrad.addColorStop(0.78, 'rgba(110, 38, 16, 0.16)');
    coreGrad.addColorStop(1, 'rgba(18, 10, 8, 0)');
  } else if (style === 'holy') {
    coreGrad.addColorStop(0, 'rgba(22, 18, 12, 0.56)');
    coreGrad.addColorStop(0.42, 'rgba(92, 74, 42, 0.32)');
    coreGrad.addColorStop(0.78, 'rgba(224, 192, 112, 0.14)');
    coreGrad.addColorStop(1, 'rgba(32, 26, 18, 0)');
  } else if (style === 'necro') {
    coreGrad.addColorStop(0, 'rgba(12, 6, 18, 0.74)');
    coreGrad.addColorStop(0.48, 'rgba(38, 16, 56, 0.42)');
    coreGrad.addColorStop(0.82, 'rgba(96, 48, 146, 0.14)');
    coreGrad.addColorStop(1, 'rgba(18, 10, 28, 0)');
  } else {
    coreGrad.addColorStop(0, 'rgba(8, 14, 16, 0.56)');
    coreGrad.addColorStop(0.55, 'rgba(26, 46, 48, 0.24)');
    coreGrad.addColorStop(1, 'rgba(10, 14, 16, 0)');
  }
  c.fillStyle = coreGrad;
  c.beginPath();
  c.ellipse(cx, cy, r * (0.94 + rnd() * 0.14), r * (0.86 + rnd() * 0.18), rnd() * PI, 0, TAU);
  c.fill();

  // 2. Внутренний ломаный скол плиты (кольцо трещин со светлой фаской + акценты стилей)
  if (r >= 40) {
    const ringR = r * (0.34 + rnd() * 0.1);
    const ringSegs = 12 + Math.floor(r / 14);
    const ringPts = [];
    for (let i = 0; i <= ringSegs; i++) {
      const a = (TAU * i) / ringSegs;
      const rr = ringR + (rnd() - 0.5) * r * 0.14;
      ringPts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
    }
    // Внутренний тёмный скол
    c.strokeStyle = 'rgba(7, 6, 8, 0.82)';
    c.lineWidth = clamp(r * 0.025, 1.3, 2.5);
    c.beginPath();
    for (let i = 0; i < ringPts.length; i++) {
      if (i === 0) c.moveTo(ringPts[i].x, ringPts[i].y);
      else c.lineTo(ringPts[i].x, ringPts[i].y);
    }
    c.closePath();
    c.stroke();

    // Светлая фаска сколотой кромки кольца
    c.strokeStyle =
      style === 'holy'
        ? 'rgba(246, 218, 136, 0.34)'
        : style === 'necro'
          ? 'rgba(166, 108, 232, 0.24)'
          : baseShade > 90
            ? 'rgba(255, 248, 224, 0.36)'
            : 'rgba(156, 146, 134, 0.26)';
    c.lineWidth = 0.95;
    c.beginPath();
    for (let i = 0; i < ringPts.length; i++) {
      if (i === 0) c.moveTo(ringPts[i].x + 1.2, ringPts[i].y + 1.2);
      else c.lineTo(ringPts[i].x + 1.2, ringPts[i].y + 1.2);
    }
    c.closePath();
    c.stroke();
  }

  // Художественный акцент стилей (деликатно, без кислотности)
  if (style === 'holy') {
    c.strokeStyle = 'rgba(232, 194, 104, 0.28)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(cx, cy, r * 0.62, 0, TAU);
    c.stroke();
  } else if (style === 'slash') {
    const slashA = rnd() * PI;
    const cosS = Math.cos(slashA);
    const sinS = Math.sin(slashA);
    const pxS = -sinS;
    const pyS = cosS;
    for (let k = -1; k <= 1; k++) {
      const off = k * (r * 0.16);
      const halfL = r * (k === 0 ? 0.88 : 0.62);
      c.strokeStyle = 'rgba(6, 7, 9, 0.9)';
      c.lineWidth = k === 0 ? 2.6 : 1.5;
      c.beginPath();
      c.moveTo(cx + pxS * off - cosS * halfL, cy + pyS * off - sinS * halfL);
      c.lineTo(cx + pxS * off + cosS * halfL, cy + pyS * off + sinS * halfL);
      c.stroke();
      c.strokeStyle = 'rgba(154, 212, 218, 0.28)';
      c.lineWidth = 0.85;
      c.beginPath();
      c.moveTo(cx + pxS * (off + 1.4) - cosS * halfL * 0.9, cy + pyS * (off + 1.4) - sinS * halfL * 0.9);
      c.lineTo(cx + pxS * (off + 1.4) + cosS * halfL * 0.9, cy + pyS * (off + 1.4) + sinS * halfL * 0.9);
      c.stroke();
    }
  }

  // 3. Радиальные ветвящиеся трещины с объёмом и светлой фаской скола
  const crackCount = clamp(Math.round(r / 11), 4, 10);
  const edgeTint =
    style === 'holy'
      ? 'rgba(246, 224, 158, 0.36)'
      : style === 'necro'
        ? 'rgba(164, 114, 222, 0.28)'
        : style === 'slash'
          ? 'rgba(148, 218, 220, 0.28)'
          : baseShade > 90
            ? 'rgba(255, 248, 226, 0.38)'
            : 'rgba(146, 136, 124, 0.3)';
  let curA = rnd() * TAU;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 0; i < crackCount; i++) {
    curA += (TAU / crackCount) * (0.62 + rnd() * 0.76);
    const totalL = r * (0.52 + rnd() * 0.62);
    const segs = r >= 65 ? 3 : 2;
    let px = cx + Math.cos(curA) * (r * 0.08);
    let py = cy + Math.sin(curA) * (r * 0.08);
    let a = curA + (rnd() - 0.5) * 0.3;
    const pts = [{ x: px, y: py, a }];
    for (let k = 0; k < segs; k++) {
      const sl = (totalL / segs) * (0.72 + rnd() * 0.55);
      a += (rnd() - 0.5) * 0.58;
      px += Math.cos(a) * sl;
      py += Math.sin(a) * sl;
      pts.push({ x: px, y: py, a });
    }

    // Тёмный разлом
    c.strokeStyle = 'rgba(7, 6, 8, 0.88)';
    c.lineWidth = clamp(1.2 + (r / 72) * (0.9 + rnd() * 0.7), 1.2, 2.9);
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k < pts.length; k++) c.lineTo(pts[k].x, pts[k].y);
    c.stroke();

    // Тонкая тлеющая / проклятая прожилка в глубине центральной трещины для fire / necro
    if ((style === 'fire' || style === 'necro') && pts.length > 1) {
      c.strokeStyle = style === 'fire' ? 'rgba(196, 78, 26, 0.34)' : 'rgba(148, 72, 224, 0.32)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(pts[0].x, pts[0].y);
      c.lineTo(pts[1].x, pts[1].y);
      c.stroke();
    }

    // Тонкий светлый блик фаски сколотого камня
    c.strokeStyle = edgeTint;
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(pts[0].x + 1.2, pts[0].y + 1.2);
    for (let k = 1; k < pts.length; k++) c.lineTo(pts[k].x + 1.2, pts[k].y + 1.2);
    c.stroke();

    // Короткое боковое ответвление
    if (rnd() < 0.65 && pts.length > 2) {
      const node = pts[1];
      const ba = node.a + (rnd() < 0.5 ? 1 : -1) * (0.48 + rnd() * 0.65);
      const bl = totalL * (0.24 + rnd() * 0.24);
      c.strokeStyle = 'rgba(8, 7, 9, 0.76)';
      c.lineWidth = 1.0;
      c.beginPath();
      c.moveTo(node.x, node.y);
      c.lineTo(node.x + Math.cos(ba) * bl, node.y + Math.sin(ba) * bl);
      c.stroke();
    }
  }

  // 4. Приподнятые сколотые плитки и камушки (многоугольники с тенью и светлой гранью скола)
  const pebbleCount = clamp(Math.round(r / 7.5), 5, 16);
  for (let i = 0; i < pebbleCount; i++) {
    const a = rnd() * TAU;
    const distR = r * (0.26 + rnd() * 0.92);
    const sx = cx + Math.cos(a) * distR;
    const sy = cy + Math.sin(a) * distR;
    const pw = 2.8 + rnd() * clamp(r * 0.08, 3.4, 7.2);
    const ph = 2.2 + rnd() * clamp(r * 0.065, 2.6, 5.4);
    const rot = rnd() * TAU;
    const sh = clamp(baseShade + Math.floor((rnd() - 0.35) * 32), 22, 158);

    c.save();
    c.translate(sx, sy);
    c.rotate(rot);
    // Тень под камушком
    c.fillStyle = 'rgba(6, 5, 6, 0.5)';
    c.fillRect(-pw * 0.5 + 1.5, -ph * 0.5 + 1.9, pw, ph);
    // Камень-многоугольник
    c.fillStyle = style === 'fire' && rnd() < 0.4 ? 'rgba(32, 24, 22, 0.9)' : `rgb(${sh}, ${sh - 2}, ${sh - 4})`;
    c.strokeStyle = 'rgba(8, 7, 8, 0.84)';
    c.lineWidth = 0.85;
    c.beginPath();
    c.moveTo(-pw * 0.45, -ph * 0.5);
    c.lineTo(pw * 0.5, -ph * 0.32);
    c.lineTo(pw * 0.38, ph * 0.5);
    c.lineTo(-pw * 0.5, ph * 0.36);
    c.closePath();
    c.fill();
    c.stroke();
    // Светлая грань скола
    c.strokeStyle = `rgba(${Math.min(255, sh + 42)}, ${Math.min(255, sh + 38)}, ${Math.min(255, sh + 30)}, 0.42)`;
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-pw * 0.42, ph * 0.2);
    c.lineTo(-pw * 0.4, -ph * 0.42);
    c.lineTo(pw * 0.36, -ph * 0.3);
    c.stroke();
    c.restore();
  }

  // 5. Мелкая каменная крошка вокруг эпицентра
  const dustCount = clamp(Math.round(r / 5.5), 6, 18);
  for (let i = 0; i < dustCount; i++) {
    const a = rnd() * TAU;
    const distR = r * (0.18 + rnd() * 1.15);
    const dx = cx + Math.cos(a) * distR;
    const dy = cy + Math.sin(a) * distR;
    const sh = clamp(baseShade + Math.floor((rnd() - 0.4) * 34), 24, 150);
    c.fillStyle = `rgba(${sh}, ${sh - 2}, ${sh - 4}, ${0.42 + rnd() * 0.34})`;
    c.fillRect(dx, dy, 1.5 + rnd() * 2.2, 1.4 + rnd() * 2.0);
  }

  c.restore();
}

function stampDestroyedPillar(rect) {
  const c = arenaCtx;
  const theme = currentMap.theme;
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const maxDim = Math.max(rect.w, rect.h);
  const minDim = Math.min(rect.w, rect.h);

  // Детерминированный генератор по координатам колонны (одинаковые руины у хоста и гостей)
  let seed = Math.round(rect.x * 13.7 + rect.y * 7.3 + rect.w * 3.1 + rect.h * 5.9);
  const rnd = () => {
    seed += 1.6180339;
    return seededRand(seed);
  };

  c.save();
  c.beginPath();
  c.rect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
  c.clip();

  // 1. Закрашиваем силуэт бывшей колонны тоном пола с лёгкой неровной каменной фактурой
  c.fillStyle = `rgb(${theme.floorR}, ${theme.floorG}, ${theme.floorB})`;
  c.fillRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
  for (let i = 0; i < 6; i++) {
    const px = rect.x + rnd() * rect.w;
    const py = rect.y + rnd() * rect.h;
    c.fillStyle = `rgba(${theme.floorR - 10}, ${theme.floorG - 10}, ${theme.floorB - 9}, 0.25)`;
    c.fillRect(px - 6, py - 6, 8 + rnd() * 14, 8 + rnd() * 14);
  }

  // 2. Асимметричное тёмное пятно скола и каменной пыли
  const dustOffX = (rnd() - 0.5) * maxDim * 0.28;
  const dustOffY = (rnd() - 0.5) * maxDim * 0.28;
  const dustRad = maxDim * (1.02 + rnd() * 0.22);
  const dustGrad = c.createRadialGradient(cx + dustOffX, cy + dustOffY, 6, cx + dustOffX, cy + dustOffY, dustRad);
  dustGrad.addColorStop(0, 'rgba(9, 7, 8, 0.72)');
  dustGrad.addColorStop(0.45, 'rgba(26, 22, 20, 0.44)');
  dustGrad.addColorStop(0.78, 'rgba(54, 48, 43, 0.18)');
  dustGrad.addColorStop(1, 'rgba(20, 16, 16, 0)');
  c.fillStyle = dustGrad;
  c.beginPath();
  c.ellipse(
    cx + dustOffX,
    cy + dustOffY,
    dustRad * (0.95 + rnd() * 0.25),
    dustRad * (0.78 + rnd() * 0.25),
    rnd() * PI,
    0,
    TAU
  );
  c.fill();

  // 3. Рваные ветвящиеся трещины разной длины и толщины (без симметричной «звёздочки»)
  const crackCount = 5 + Math.floor(rnd() * 3);
  let curAngle = rnd() * TAU;
  for (let i = 0; i < crackCount; i++) {
    curAngle += (TAU / crackCount) * (0.55 + rnd() * 0.9);
    const startR = minDim * (0.12 + rnd() * 0.22);
    const totalLen = maxDim * (0.48 + rnd() * 0.78);
    const segs = 3 + Math.floor(rnd() * 3);
    const baseWidth = 1.4 + rnd() * 1.6;

    let x = cx + Math.cos(curAngle) * startR;
    let y = cy + Math.sin(curAngle) * startR;
    let a = curAngle + (rnd() - 0.5) * 0.35;

    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(7, 6, 7, 0.88)';
    c.lineWidth = baseWidth;
    c.beginPath();
    c.moveTo(x, y);

    const pts = [{ x, y, a }];
    for (let s = 1; s <= segs; s++) {
      const segLen = (totalLen / segs) * (0.72 + rnd() * 0.55);
      a += (rnd() - 0.5) * 0.65;
      x += Math.cos(a) * segLen;
      y += Math.sin(a) * segLen;
      c.lineTo(x, y);
      pts.push({ x, y, a });
    }
    c.stroke();

    // Тонкий светлый скол кромки вдоль главной трещины
    c.strokeStyle = theme.blockBase > 90 ? 'rgba(255, 248, 226, 0.42)' : 'rgba(148, 138, 126, 0.34)';
    c.lineWidth = 1.0;
    c.beginPath();
    c.moveTo(pts[0].x + 1.3, pts[0].y + 1.3);
    for (let s = 1; s < pts.length; s++) {
      c.lineTo(pts[s].x + 1.3, pts[s].y + 1.3);
    }
    c.stroke();

    // Ветвящиеся боковые отростки на 1-2 узлах трещины
    const branchCount = rnd() < 0.65 ? 2 : 1;
    for (let b = 0; b < branchCount; b++) {
      const node = pts[1 + Math.floor(rnd() * Math.max(1, pts.length - 2))];
      const bSign = rnd() < 0.5 ? 1 : -1;
      const bAng = node.a + bSign * (0.45 + rnd() * 0.75);
      const bLen = totalLen * (0.24 + rnd() * 0.3);
      const midX = node.x + Math.cos(bAng) * bLen * 0.52 + (rnd() - 0.5) * 5;
      const midY = node.y + Math.sin(bAng) * bLen * 0.52 + (rnd() - 0.5) * 5;
      const endX = node.x + Math.cos(bAng + (rnd() - 0.5) * 0.4) * bLen;
      const endY = node.y + Math.sin(bAng + (rnd() - 0.5) * 0.4) * bLen;

      c.strokeStyle = 'rgba(9, 8, 9, 0.78)';
      c.lineWidth = Math.max(0.9, baseWidth * 0.56);
      c.beginPath();
      c.moveTo(node.x, node.y);
      c.lineTo(midX, midY);
      c.lineTo(endX, endY);
      c.stroke();
    }
  }

  // 4. Асимметричный сломанный постамент / рваное основание колонны
  const stumpVerts = 8 + Math.floor(rnd() * 3);
  const stumpPts = [];
  const stumpOffX = (rnd() - 0.5) * rect.w * 0.14;
  const stumpOffY = (rnd() - 0.5) * rect.h * 0.14;
  for (let i = 0; i < stumpVerts; i++) {
    const a = (TAU * i) / stumpVerts + (rnd() - 0.5) * 0.24;
    const rx = rect.w * (0.28 + rnd() * 0.24);
    const ry = rect.h * (0.28 + rnd() * 0.24);
    stumpPts.push({
      x: cx + stumpOffX + Math.cos(a) * rx,
      y: cy + stumpOffY + Math.sin(a) * ry
    });
  }

  // Тень под сломанным основанием
  c.fillStyle = 'rgba(6, 5, 6, 0.58)';
  c.beginPath();
  stumpPts.forEach((pt, idx) => {
    if (idx === 0) c.moveTo(pt.x + 4, pt.y + 5);
    else c.lineTo(pt.x + 4, pt.y + 5);
  });
  c.closePath();
  c.fill();

  // Само рваное каменное основание
  const baseShade = theme.blockBase;
  c.fillStyle = `rgb(${baseShade - 6}, ${baseShade - 8}, ${baseShade - 10})`;
  c.strokeStyle = 'rgba(10, 9, 10, 0.9)';
  c.lineWidth = 1.8;
  c.beginPath();
  stumpPts.forEach((pt, idx) => {
    if (idx === 0) c.moveTo(pt.x, pt.y);
    else c.lineTo(pt.x, pt.y);
  });
  c.closePath();
  c.fill();
  c.stroke();

  // Внутренний светлый скол на сломанном постаменте и трещина поперёк
  c.fillStyle = `rgba(${Math.min(255, baseShade + 22)}, ${Math.min(255, baseShade + 18)}, ${Math.min(255, baseShade + 14)}, 0.45)`;
  c.beginPath();
  stumpPts.forEach((pt, idx) => {
    const ix = lerp(cx + stumpOffX, pt.x, 0.58);
    const iy = lerp(cy + stumpOffY, pt.y, 0.58);
    if (idx === 0) c.moveTo(ix, iy);
    else c.lineTo(ix, iy);
  });
  c.closePath();
  c.fill();

  const splitA = rnd() * PI;
  c.strokeStyle = 'rgba(8, 7, 8, 0.85)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(cx + stumpOffX - Math.cos(splitA) * minDim * 0.28, cy + stumpOffY - Math.sin(splitA) * minDim * 0.28);
  c.lineTo(cx + stumpOffX + (rnd() - 0.5) * 6, cy + stumpOffY + (rnd() - 0.5) * 6);
  c.lineTo(cx + stumpOffX + Math.cos(splitA) * minDim * 0.3, cy + stumpOffY + Math.sin(splitA) * minDim * 0.3);
  c.stroke();

  // Хелпер отрисовки сколотого каменного кирпича / обломка
  const drawStoneChunk = (rx, ry, rw, rh, rot, shadeShift, alpha = 1) => {
    const sh = clamp(baseShade + shadeShift, 22, 165);
    c.save();
    c.translate(rx, ry);
    c.rotate(rot);
    c.globalAlpha = alpha;
    // Тень под камнем
    c.fillStyle = 'rgba(6, 5, 6, 0.52)';
    c.fillRect(-rw * 0.5 + 2, -rh * 0.5 + 2.5, rw, rh);
    // Сколотый многоугольник кирпича
    const cut = Math.min(rw, rh) * 0.24;
    c.fillStyle = `rgb(${sh}, ${sh - 2}, ${sh - 5})`;
    c.strokeStyle = 'rgba(8, 7, 8, 0.85)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-rw * 0.5 + cut * 0.6, -rh * 0.5);
    c.lineTo(rw * 0.5, -rh * 0.5 + cut * 0.4);
    c.lineTo(rw * 0.5 - cut * 0.5, rh * 0.5);
    c.lineTo(-rw * 0.5, rh * 0.5 - cut * 0.6);
    c.closePath();
    c.fill();
    c.stroke();
    // Светлая грань скола сверху-слева
    c.strokeStyle = `rgba(${Math.min(255, sh + 30)}, ${Math.min(255, sh + 26)}, ${Math.min(255, sh + 20)}, 0.45)`;
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-rw * 0.46, rh * 0.3);
    c.lineTo(-rw * 0.42, -rh * 0.44);
    c.lineTo(rw * 0.38, -rh * 0.42);
    c.stroke();
    c.restore();
  };

  // 5. Ближние крупные и средние обломки вокруг сломанного постамента
  const nearCount = Math.max(8, Math.min(14, Math.round((rect.w * rect.h) / 300)));
  for (let i = 0; i < nearCount; i++) {
    const a = rnd() * TAU;
    const distR = maxDim * (0.34 + rnd() * 0.64);
    const rx = cx + Math.cos(a) * distR;
    const ry = cy + Math.sin(a) * distR;
    const rw = 7 + rnd() * 11;
    const rh = 4.5 + rnd() * 8;
    drawStoneChunk(rx, ry, rw, rh, rnd() * TAU, Math.floor((rnd() - 0.45) * 26), 0.96);
  }

  // 6. Широкий разлёт отлетевших кирпичей и каменных осколков (с акцентом в 2-3 направлениях обрушения)
  const burstDirs = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
  const farCount = Math.max(11, Math.min(18, Math.round((rect.w * rect.h) / 220)));
  for (let i = 0; i < farCount; i++) {
    const dirBase = burstDirs[i % burstDirs.length];
    const a = rnd() < 0.7 ? dirBase + (rnd() - 0.5) * 0.95 : rnd() * TAU;
    const distR = maxDim * (0.85 + rnd() * 1.18);
    const rx = cx + Math.cos(a) * distR;
    const ry = cy + Math.sin(a) * distR;
    const isTiny = rnd() < 0.42;
    const rw = isTiny ? 3 + rnd() * 4.5 : 5.5 + rnd() * 8.5;
    const rh = isTiny ? 2.5 + rnd() * 3.5 : 4 + rnd() * 6;
    drawStoneChunk(rx, ry, rw, rh, rnd() * TAU, Math.floor((rnd() - 0.5) * 30), isTiny ? 0.8 : 0.92);
  }

  // 7. Мелкая каменная крошка и пылевые крупицы по широкому радиусу
  for (let i = 0; i < 18; i++) {
    const a = rnd() * TAU;
    const distR = maxDim * (0.25 + rnd() * 1.65);
    const sx = cx + Math.cos(a) * distR;
    const sy = cy + Math.sin(a) * distR;
    const sh = clamp(baseShade + Math.floor((rnd() - 0.5) * 28), 20, 150);
    c.fillStyle = `rgba(${sh}, ${sh - 2}, ${sh - 5}, ${0.48 + rnd() * 0.32})`;
    c.fillRect(sx, sy, 2 + rnd() * 3, 1.8 + rnd() * 2.6);
  }

  c.restore();
}

function destroyObstaclePillarLocal(x, y, w, h) {
  const idx = OBSTACLES.findIndex(
    (r) => r.kind === 'pillar' && Math.abs(r.x - x) < 2 && Math.abs(r.y - y) < 2 && Math.abs(r.w - w) < 2 && Math.abs(r.h - h) < 2
  );
  if (idx !== -1) {
    const [removed] = OBSTACLES.splice(idx, 1);
    stampDestroyedPillar(removed);
    return true;
  }
  return false;
}


