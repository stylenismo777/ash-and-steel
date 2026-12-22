'use strict';
// БИТВА 2 И 3 ТЕРРИТОРИЙ «МАГИЧЕСКОЙ БИТВЫ» (СЕКТОРА ВОРОНОГО + РАСКОЛ ТРЁХ БАРЬЕРОВ)

const JJK_TRIPLE_CLASH_DURATION = 2.5;
let jjkTripleClashTimer = 0;
let jjkDomainShatterEffects = [];

function clearJjkClashState() {
  jjkTripleClashTimer = 0;
  jjkDomainShatterEffects.length = 0;
}

// Возвращает уникальные активные Территории (по одной на каждого владельца)
function getUniqueActiveDomains() {
  if (typeof jjkDomains === 'undefined' || !Array.isArray(jjkDomains) || jjkDomains.length === 0) {
    return [];
  }
  const byOwner = new Map();
  for (let i = 0; i < jjkDomains.length; i++) {
    const dom = jjkDomains[i];
    if (!dom || (dom.timer || 0) <= 0) continue;
    const key = dom.ownerId || dom.id || String(i);
    byOwner.set(key, dom);
  }
  return Array.from(byOwner.values());
}

function getDomainClashColor(kind) {
  switch (kind) {
    case 'void':
      return '#7ae6ff';
    case 'shrine':
      return '#ff2e4c';
    case 'itadori_domain':
      return '#ff8c7a';
    case 'mahito_domain':
      return '#c084fc';
    case 'hakari_domain':
      return '#4ade80';
    case 'yuta_domain':
      return '#f472b6';
    case 'geto_domain':
      return '#a855f7';
    default:
      return '#ffe07d';
  }
}

// Вычисляет концы разделяющей прямой (перпендикуляр через середину) в пределах арены
function computeDualDividerSegment(d1, d2) {
  const mx = (d1.x + d2.x) * 0.5;
  const my = (d1.y + d2.y) * 0.5;
  let dx = d2.x - d1.x;
  let dy = d2.y - d1.y;
  let len = Math.hypot(dx, dy);
  if (len < 1) {
    dx = 1;
    dy = 0;
    len = 1;
  }
  const nx = dx / len;
  const ny = dy / len;
  const tx = -ny;
  const ty = nx;
  const span = Math.max(WORLD_W, WORLD_H) * 1.5;
  return {
    mx,
    my,
    nx,
    ny,
    tx,
    ty,
    x1: mx - tx * span,
    y1: my - ty * span,
    x2: mx + tx * span,
    y2: my + ty * span
  };
}

// Центр описанной окружности (точка стыка 3 секторов Вороного) или центроид, если почти коллинеарны
function computeTripleVoronoiCenter(d1, d2, d3) {
  const ax = d1.x;
  const ay = d1.y;
  const bx = d2.x;
  const by = d2.y;
  const cx = d3.x;
  const cy = d3.y;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) > 100) {
    const a2 = ax * ax + ay * ay;
    const b2 = bx * bx + by * by;
    const c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
    const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    if (
      Number.isFinite(ux) &&
      Number.isFinite(uy) &&
      ux >= -WORLD_W * 0.5 &&
      ux <= WORLD_W * 1.5 &&
      uy >= -WORLD_H * 0.5 &&
      uy <= WORLD_H * 1.5
    ) {
      return { x: clamp(ux, TILE, WORLD_W - TILE), y: clamp(uy, TILE, WORLD_H - TILE) };
    }
  }
  return {
    x: clamp((ax + bx + cx) / 3, TILE, WORLD_W - TILE),
    y: clamp((ay + by + cy) / 3, TILE, WORLD_H - TILE)
  };
}

// Возвращает текущее состояние Битвы Территорий для логики и Визуалиста
function getActiveDomainClashState() {
  const list = getUniqueActiveDomains();
  if (list.length <= 1) {
    return {
      mode: 'none',
      count: list.length,
      domains: list,
      divider: null,
      tripleCenter: null,
      tripleTimer: 0,
      tripleMax: JJK_TRIPLE_CLASH_DURATION
    };
  }
  if (list.length === 2) {
    return {
      mode: 'dual',
      count: 2,
      domains: list,
      divider: computeDualDividerSegment(list[0], list[1]),
      tripleCenter: null,
      tripleTimer: 0,
      tripleMax: JJK_TRIPLE_CLASH_DURATION
    };
  }
  const tripleCenter = computeTripleVoronoiCenter(list[0], list[1], list[2]);
  return {
    mode: 'triple',
    count: list.length,
    domains: list,
    divider: null,
    tripleCenter,
    tripleTimer: jjkTripleClashTimer,
    tripleMax: JJK_TRIPLE_CLASH_DURATION
  };
}

// Проверяет, принадлежит ли точка (px, py) сектору данного домена (при 2–3 доменах — диаграмма Вороного по ближайшему центру)
function isPointInDomainSector(dom, px, py) {
  if (!dom || (dom.timer || 0) <= 0) return false;
  const list = getUniqueActiveDomains();
  if (list.length <= 1) return true;

  let best = list[0];
  let bestD2 = (px - best.x) * (px - best.x) + (py - best.y) * (py - best.y);
  for (let i = 1; i < list.length; i++) {
    const cur = list[i];
    const d2 = (px - cur.x) * (px - cur.x) + (py - cur.y) * (py - cur.y);
    if (d2 < bestD2 - 0.01) {
      bestD2 = d2;
      best = cur;
    }
  }
  return best.id === dom.id || (dom.ownerId && best.ownerId === dom.ownerId);
}

// Локальный визуал разлёта осколков при расколе 3 Территорий (вызывается на хосте и у гостей)
function triggerDomainShatterLocal(x, y, colors = null, centers = null) {
  const palette = Array.isArray(colors) && colors.length > 0 ? colors : ['#7ae6ff', '#ff2e4c', '#c084fc'];
  const pts = Array.isArray(centers) && centers.length > 0 ? centers : [{ x, y }];
  const shards = [];
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * TAU + (Math.random() - 0.5) * 0.18;
    const spd = 160 + Math.random() * 440;
    shards.push({
      x: x + (Math.random() - 0.5) * 80,
      y: y + (Math.random() - 0.5) * 80,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      rot: Math.random() * TAU,
      vrot: (Math.random() - 0.5) * 14,
      size: 7 + Math.random() * 14,
      color: palette[i % palette.length]
    });
  }
  jjkDomainShatterEffects.push({
    x,
    y,
    life: 0.95,
    maxLife: 0.95,
    colors: palette,
    centers: pts,
    shards
  });
  if (jjkDomainShatterEffects.length > 4) jjkDomainShatterEffects.shift();

  for (let i = 0; i < palette.length; i++) {
    const pt = pts[i % pts.length] || { x, y };
    if (typeof spawnParticlesLocal === 'function') {
      spawnParticlesLocal(pt.x, pt.y, palette[i], 20, 70, 320, 0.28, 0.68, 4.2);
    }
  }
}

// Обновление визуальных эффектов раскола (безопасно вызывать и на хосте, и на госте)
function updateJjkDomainShatterEffects(dt) {
  for (let i = jjkDomainShatterEffects.length - 1; i >= 0; i--) {
    const eff = jjkDomainShatterEffects[i];
    eff.life -= dt;
    if (eff.life <= 0) {
      jjkDomainShatterEffects.splice(i, 1);
      continue;
    }
    for (let s = 0; s < eff.shards.length; s++) {
      const sh = eff.shards[s];
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vx *= Math.pow(0.18, dt);
      sh.vy *= Math.pow(0.18, dt);
      sh.rot += sh.vrot * dt;
    }
  }
}

// Главный тик логики столкновения 2–3 Территорий (вызывается на хосте в updateJjkWorldEffects)
function updateJjkDomainClash(dt) {
  updateJjkDomainShatterEffects(dt);

  const list = getUniqueActiveDomains();
  if (list.length < 3) {
    jjkTripleClashTimer = 0;
    return;
  }

  const center = computeTripleVoronoiCenter(list[0], list[1], list[2]);

  if (jjkTripleClashTimer <= 0) {
    jjkTripleClashTimer = JJK_TRIPLE_CLASH_DURATION;
    emitSfx('parry');
    emitShake(6.5, 0.22);
    emitText(center.x, center.y - 44, 'СТОЛКНОВЕНИЕ 3 ТЕРРИТОРИЙ!', '#ffe07d', 1.24);
    emitLog('Три Территории столкнулись — барьеры критически нестабильны (2.5 с)!', 'blood');
    return;
  }

  jjkTripleClashTimer = Math.max(0, jjkTripleClashTimer - dt);
  if (jjkTripleClashTimer <= 0) {
    const colors = list.slice(0, 3).map((d) => getDomainClashColor(d.kind));
    const centers = list.slice(0, 3).map((d) => ({ x: Math.round(d.x), y: Math.round(d.y) }));

    // Все барьеры мгновенно разлетаются вдребезги!
    jjkDomains.length = 0;
    jjkTripleClashTimer = 0;

    emitShake(11, 0.35);
    emitSfx('guardBreak');
    emitFireRing(center.x, center.y, 260, 0.44, 'purple');
    emitFireRing(center.x, center.y, 175, 0.34, 'gold');
    emitText(center.x, center.y - 42, 'РАСКОЛ ТРЁХ ТЕРРИТОРИЙ!', '#ffe07d', 1.38);
    emitLog('Барьеры трёх Территорий не выдержали и разлетелись вдребезги!', 'blood');

    triggerDomainShatterLocal(center.x, center.y, colors, centers);
    sendNetEvent({
      k: 'domainShatter',
      x: Math.round(center.x),
      y: Math.round(center.y),
      colors,
      centers
    });

    // Физическая ударная волна от раскола барьеров (лёгкий отброс без смертельного урона)
    const blastRad = 300;
    for (const ent of [...players, ...enemies]) {
      if (!ent || ent.state === 'dead') continue;
      const d = dist(center.x, center.y, ent.x, ent.y);
      if (d <= blastRad + ent.radius) {
        const pushA = d > 1 ? Math.atan2(ent.y - center.y, ent.x - center.x) : Math.random() * TAU;
        const kbMult = ent.isBoss ? 0.3 : 1.0;
        const force = lerp(340, 140, clamp(d / blastRad, 0, 1)) * kbMult;
        ent.vx += Math.cos(pushA) * force;
        ent.vy += Math.sin(pushA) * force;
      }
    }
  }
}
