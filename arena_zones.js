'use strict';
// КАСТ ТЕРРИТОРИЙ (1.6с) + БИТВА 2 И 3 ТЕРРИТОРИЙ «МАГИЧЕСКОЙ БИТВЫ» (ПЕРЕТЯГИВАНИЕ ГРАНИЦЫ + РАСКОЛ ТРЁХ БАРЬЕРОВ)

const JJK_DOMAIN_CAST_DURATION = 1.6;
const JJK_DUAL_CLASH_MAX_DURATION = 7.0;
const JJK_TRIPLE_CLASH_DURATION = 2.5;

let jjkDualClash = {
  active: false,
  dom1Id: '',
  dom2Id: '',
  owner1Id: '',
  owner2Id: '',
  ratio: 0.5,
  timer: 0,
  maxTimer: JJK_DUAL_CLASH_MAX_DURATION
};
let jjkTripleClashTimer = 0;
let jjkDomainShatterEffects = [];

function clearJjkClashState() {
  jjkDualClash.active = false;
  jjkDualClash.dom1Id = '';
  jjkDualClash.dom2Id = '';
  jjkDualClash.owner1Id = '';
  jjkDualClash.owner2Id = '';
  jjkDualClash.ratio = 0.5;
  jjkDualClash.timer = 0;
  jjkDualClash.maxTimer = JJK_DUAL_CLASH_MAX_DURATION;
  jjkTripleClashTimer = 0;
  jjkDomainShatterEffects.length = 0;
}

// ============================================================================
// КАСТ ТЕРРИТОРИЙ (1.6 с): ЗАПУСК, ТИК, ЗАВЕРШЕНИЕ И ИММУНИТЕТ К СТАГГЕРУ
// ============================================================================
function isCastingJjkDomain(entity) {
  return !!(entity && (entity.jjkDomCastTimer || 0) > 0);
}

function startJjkDomainCast(p, kind, aimAngle, label = '') {
  if (!p) return;
  const col = getDomainClashColor(kind);
  p.jjkDomCastTimer = JJK_DOMAIN_CAST_DURATION;
  p.jjkDomCastMax = JJK_DOMAIN_CAST_DURATION;
  p.jjkDomCastKind = kind;
  p.jjkDomCastAim = aimAngle;
  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;

  emitSfx('parry');
  emitShake(3.5, 0.14);
  emitParticles(p.x, p.y, col, 20, 35, 165, 0.22, 0.52, 3.4);
  emitText(p.x, p.y - 52, 'РАСКРЫТИЕ ТЕРРИТОРИИ...', col, 1.14);
  emitLog(`${p.name} начинает раскрытие территории${label ? ` «${label}»` : ''} (${JJK_DOMAIN_CAST_DURATION.toFixed(1)} с)!`, 'gold');
}

function finishJjkDomainCast(p, kind, aimAngle) {
  if (!p || p.state === 'dead') return;
  switch (kind) {
    case 'void':
      if (typeof activateGojoVoid === 'function') activateGojoVoid(p, aimAngle);
      break;
    case 'shrine':
      if (typeof activateSukunaShrine === 'function') activateSukunaShrine(p, aimAngle);
      break;
    case 'itadori_domain':
      if (typeof activateItadoriDomain === 'function') activateItadoriDomain(p, aimAngle);
      break;
    case 'mahito_domain':
      if (typeof activateMahitoDomain === 'function') activateMahitoDomain(p, aimAngle);
      break;
    case 'hakari_domain':
      if (typeof activateHakariDomain === 'function') activateHakariDomain(p, aimAngle);
      break;
    case 'yuta_domain':
      if (typeof activateYutaDomain === 'function') activateYutaDomain(p, aimAngle);
      break;
    case 'geto_domain':
      if (typeof activateGetoDomain === 'function') activateGetoDomain(p, aimAngle);
      break;
    default:
      break;
  }
}

function updateJjkDomainCast(p, dt) {
  if (!p || (p.jjkDomCastTimer || 0) <= 0) return;
  if (p.state === 'dead') {
    p.jjkDomCastTimer = 0;
    p.jjkDomCastMax = 0;
    p.jjkDomCastKind = '';
    return;
  }
  p.jjkDomCastTimer = Math.max(0, p.jjkDomCastTimer - dt);
  if (Math.random() < 12 * dt) {
    const col = getDomainClashColor(p.jjkDomCastKind);
    particles.push({
      x: p.x + (Math.random() - 0.5) * 34,
      y: p.y + (Math.random() - 0.5) * 34,
      vx: (Math.random() - 0.5) * 30,
      vy: -22 - Math.random() * 28,
      life: 0.26,
      maxLife: 0.26,
      color: col,
      size: 2.8
    });
  }
  if (p.jjkDomCastTimer <= 0) {
    const kind = p.jjkDomCastKind;
    const aim = p.jjkDomCastAim !== undefined ? p.jjkDomCastAim : p.angle || 0;
    p.jjkDomCastTimer = 0;
    p.jjkDomCastMax = 0;
    p.jjkDomCastKind = '';
    finishJjkDomainCast(p, kind, aim);
  }
}

// ============================================================================
// ОБЩИЕ ХЕЛПЕРЫ ТЕРРИТОРИЙ И КЛИНЧА
// ============================================================================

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

// Истинно, когда активны 2+ Территории: таймеры заморожены, авто-эффекты нейтрализованы до победы
function isJjkDomainClashNeutralized() {
  return getUniqueActiveDomains().length >= 2;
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

function getOrderedDualDomains(list) {
  if (!Array.isArray(list) || list.length < 2) return [null, null];
  if (jjkDualClash.active) {
    if (list[0].id === jjkDualClash.dom1Id && list[1].id === jjkDualClash.dom2Id) {
      return [list[0], list[1]];
    }
    if (list[1].id === jjkDualClash.dom1Id && list[0].id === jjkDualClash.dom2Id) {
      return [list[1], list[0]];
    }
  }
  return [list[0], list[1]];
}

// Вычисляет концы живой движущейся разделяющей прямой в зависимости от ratio (0..1)
function computeDualDividerSegment(d1, d2, ratio = 0.5) {
  const baseMx = (d1.x + d2.x) * 0.5;
  const baseMy = (d1.y + d2.y) * 0.5;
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
  const shiftDist = (clamp(ratio, 0, 1) - 0.5) * Math.max(420, Math.min(WORLD_W, WORLD_H) * 0.85);
  const mx = baseMx + nx * shiftDist;
  const my = baseMy + ny * shiftDist;
  const tx = -ny;
  const ty = nx;
  const span = Math.max(WORLD_W, WORLD_H) * 1.6;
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
      ratio: 0.5,
      dualTimer: 0,
      dualMax: JJK_DUAL_CLASH_MAX_DURATION,
      tripleCenter: null,
      tripleTimer: 0,
      tripleMax: JJK_TRIPLE_CLASH_DURATION
    };
  }
  if (list.length === 2) {
    const [d1, d2] = getOrderedDualDomains(list);
    const ratio = jjkDualClash.active ? jjkDualClash.ratio : 0.5;
    const allFighters = [...players, ...enemies];
    const p1 = allFighters.find((pl) => pl && pl.id === d1.ownerId);
    const p2 = allFighters.find((pl) => pl && pl.id === d2.ownerId);
    return {
      mode: 'dual',
      count: 2,
      domains: [d1, d2],
      divider: computeDualDividerSegment(d1, d2, ratio),
      ratio,
      dualTimer: jjkDualClash.active ? jjkDualClash.timer : JJK_DUAL_CLASH_MAX_DURATION,
      dualMax: jjkDualClash.maxTimer || JJK_DUAL_CLASH_MAX_DURATION,
      owner1Name: d1.ownerName || (p1 ? p1.name : 'Маг 1'),
      owner2Name: d2.ownerName || (p2 ? p2.name : 'Маг 2'),
      color1: getDomainClashColor(d1.kind),
      color2: getDomainClashColor(d2.kind),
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
    ratio: 0.5,
    dualTimer: 0,
    dualMax: JJK_DUAL_CLASH_MAX_DURATION,
    tripleCenter,
    tripleTimer: jjkTripleClashTimer,
    tripleMax: JJK_TRIPLE_CLASH_DURATION
  };
}

// Проверяет, принадлежит ли точка (px, py) сектору данного домена
function isPointInDomainSector(dom, px, py) {
  if (!dom || (dom.timer || 0) <= 0) return false;
  const list = getUniqueActiveDomains();
  if (list.length <= 1) return true;

  if (list.length === 2) {
    const [d1, d2] = getOrderedDualDomains(list);
    const ratio = jjkDualClash.active ? jjkDualClash.ratio : 0.5;
    const div = computeDualDividerSegment(d1, d2, ratio);
    const side = (px - div.mx) * div.nx + (py - div.my) * div.ny;
    const isD1 = dom.id === d1.id || (dom.ownerId && dom.ownerId === d1.ownerId);
    return isD1 ? side <= 0 : side >= 0;
  }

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

// Сдвиг границы 2-клинча при нанесении урона между участниками (или их духами Гето)
function onJjkDomainClashDamage(attacker, defender, dealt, opts = {}) {
  if (!jjkDualClash.active || !(dealt > 0) || !attacker || !defender) return;
  const attId = attacker.isGetoSpirit && attacker.ownerId ? attacker.ownerId : attacker.id;
  const defId = defender.isGetoSpirit && defender.ownerId ? defender.ownerId : defender.id;
  if (!attId || !defId || attId === defId) return;

  const isO1Attacking = attId === jjkDualClash.owner1Id && defId === jjkDualClash.owner2Id;
  const isO2Attacking = attId === jjkDualClash.owner2Id && defId === jjkDualClash.owner1Id;
  if (!isO1Attacking && !isO2Attacking) return;

  const dmgType = opts && opts.dmgType ? opts.dmgType : '';
  const weight = dmgType === 'melee' ? 1.6 : dmgType === 'ranged' ? 0.75 : 1.0;
  const shift = (dealt * weight) / 300;
  if (isO1Attacking) {
    jjkDualClash.ratio = clamp(jjkDualClash.ratio + shift, 0, 1);
  } else {
    jjkDualClash.ratio = clamp(jjkDualClash.ratio - shift, 0, 1);
  }
}

// Локальный визуал разлёта осколков при расколе Территорий (вызывается на хосте и у гостей)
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
  if (list.length < 2) {
    jjkDualClash.active = false;
    jjkTripleClashTimer = 0;
    return;
  }

  // ==================== БИТВА 2 ТЕРРИТОРИЙ (ПЕРЕТЯГИВАНИЕ ГРАНИЦЫ) ====================
  if (list.length === 2) {
    jjkTripleClashTimer = 0;
    const samePair =
      jjkDualClash.active &&
      ((jjkDualClash.dom1Id === list[0].id && jjkDualClash.dom2Id === list[1].id) ||
        (jjkDualClash.dom1Id === list[1].id && jjkDualClash.dom2Id === list[0].id));

    if (!samePair) {
      jjkDualClash.active = true;
      jjkDualClash.dom1Id = list[0].id;
      jjkDualClash.dom2Id = list[1].id;
      jjkDualClash.owner1Id = list[0].ownerId || '';
      jjkDualClash.owner2Id = list[1].ownerId || '';
      jjkDualClash.ratio = 0.5;
      jjkDualClash.timer = JJK_DUAL_CLASH_MAX_DURATION;
      jjkDualClash.maxTimer = JJK_DUAL_CLASH_MAX_DURATION;
      const midX = (list[0].x + list[1].x) * 0.5;
      const midY = (list[0].y + list[1].y) * 0.5;
      emitSfx('bossRoar');
      emitShake(7.5, 0.24);
      emitText(midX, midY - 48, 'БИТВА ТЕРРИТОРИЙ!', '#ffe07d', 1.28);
      emitLog(
        `Битва Территорий! ${list[0].ownerName || 'Маг 1'} против ${list[1].ownerName || 'Маг 2'} — продавите границу!`,
        'gold'
      );
      return;
    }

    const [d1, d2] = getOrderedDualDomains(list);
    jjkDualClash.timer = Math.max(0, jjkDualClash.timer - dt);

    // Плавное давление за контроль линии разлома (кто ближе к границе в пределах 240 px)
    const div = computeDualDividerSegment(d1, d2, jjkDualClash.ratio);
    const allFighters = [...players, ...enemies];
    const p1 = allFighters.find((pl) => pl && pl.id === jjkDualClash.owner1Id && pl.state !== 'dead');
    const p2 = allFighters.find((pl) => pl && pl.id === jjkDualClash.owner2Id && pl.state !== 'dead');
    const dist1 = p1 ? Math.abs((p1.x - div.mx) * div.nx + (p1.y - div.my) * div.ny) : Infinity;
    const dist2 = p2 ? Math.abs((p2.x - div.mx) * div.nx + (p2.y - div.my) * div.ny) : Infinity;
    if (dist1 < dist2 - 12 && dist1 <= 240) {
      jjkDualClash.ratio = clamp(jjkDualClash.ratio + 0.032 * dt, 0, 1);
    } else if (dist2 < dist1 - 12 && dist2 <= 240) {
      jjkDualClash.ratio = clamp(jjkDualClash.ratio - 0.032 * dt, 0, 1);
    }

    // Проверка развязки 2-клинча
    if (jjkDualClash.ratio >= 0.995 || jjkDualClash.ratio <= 0.005 || jjkDualClash.timer <= 0) {
      if (jjkDualClash.timer <= 0 && Math.abs(jjkDualClash.ratio - 0.5) < 0.035) {
        // Взаимный раскол обеих Территорий (ничья)
        const colors = [getDomainClashColor(d1.kind), getDomainClashColor(d2.kind)];
        const centers = [
          { x: Math.round(d1.x), y: Math.round(d1.y) },
          { x: Math.round(d2.x), y: Math.round(d2.y) }
        ];
        const sx = clamp(div.mx, TILE + 40, WORLD_W - TILE - 40);
        const sy = clamp(div.my, TILE + 40, WORLD_H - TILE - 40);
        for (let i = jjkDomains.length - 1; i >= 0; i--) {
          if (jjkDomains[i].id === d1.id || jjkDomains[i].id === d2.id) {
            jjkDomains.splice(i, 1);
          }
        }
        jjkDualClash.active = false;
        emitSfx('guardBreak');
        emitShake(9.5, 0.3);
        emitFireRing(sx, sy, 220, 0.4, 'gold');
        emitText(sx, sy - 44, 'ВЗАИМНЫЙ РАСКОЛ ТЕРРИТОРИЙ!', '#ffe07d', 1.28);
        emitLog('Битва Территорий завершилась ничьей — оба барьера рухнули!', 'blood');
        triggerDomainShatterLocal(sx, sy, colors, centers);
        sendNetEvent({ k: 'domainShatter', x: Math.round(sx), y: Math.round(sy), colors, centers });
        return;
      }

      const d1Wins = jjkDualClash.ratio >= 0.5;
      const winDom = d1Wins ? d1 : d2;
      const loseDom = d1Wins ? d2 : d1;
      const winOwner = d1Wins ? p1 : p2;
      const loseOwner = d1Wins ? p2 : p1;

      const loseIdx = jjkDomains.findIndex((d) => d && d.id === loseDom.id);
      if (loseIdx !== -1) jjkDomains.splice(loseIdx, 1);

      const loseCol = getDomainClashColor(loseDom.kind);
      const winCol = getDomainClashColor(winDom.kind);
      const shatterX = loseOwner ? loseOwner.x : loseDom.x;
      const shatterY = loseOwner ? loseOwner.y : loseDom.y;
      triggerDomainShatterLocal(shatterX, shatterY, [loseCol, winCol], [{ x: Math.round(shatterX), y: Math.round(shatterY) }]);
      sendNetEvent({
        k: 'domainShatter',
        x: Math.round(shatterX),
        y: Math.round(shatterY),
        colors: [loseCol, winCol],
        centers: [{ x: Math.round(shatterX), y: Math.round(shatterY) }]
      });
      emitSfx('guardBreak');
      emitShake(10, 0.32);

      // Отброс и короткий стаггер проигравшему владельцу
      if (loseOwner && loseOwner.state !== 'dead') {
        const fromX = winOwner ? winOwner.x : winDom.x;
        const fromY = winOwner ? winOwner.y : winDom.y;
        const pushA = Math.atan2(loseOwner.y - fromY, loseOwner.x - fromX);
        loseOwner.vx += Math.cos(pushA) * 380;
        loseOwner.vy += Math.sin(pushA) * 380;
        if (!isDevGodModeFor(loseOwner)) {
          loseOwner.blocking = false;
          loseOwner.state = 'stagger';
          loseOwner.stateTimer = 0;
          loseOwner.stateDuration = 0.55;
        }
      }

      // Сбрасываем клинч ДО применения победных эффектов, чтобы isJjkDomainClashNeutralized() сразу вернул false
      jjkDualClash.active = false;

      // Победитель получает остаток времени до клинча + 2.5 с (в рамках 3.5..8.0 с) на всю арену!
      const winDur = clamp((winDom.timer || 0) + 2.5, 3.5, 8.0);
      winDom.fullMap = true;
      winDom.wonClash = true;
      winDom.timer = winDur;
      winDom.maxDuration = Math.max(winDom.maxDuration || winDur, winDur);
      if (winDom.kind === 'shrine' && !winDom.targetTickTimers) {
        winDom.targetTickTimers = {};
      }

      if (winDom.kind === 'mahito_domain' && !winDom.burstApplied && winOwner && typeof applyMahitoDomainBurst === 'function') {
        applyMahitoDomainBurst(winOwner, winDom);
      }

      const winName = winDom.ownerName || (winOwner ? winOwner.name : 'Победитель');
      const loseName = loseDom.ownerName || (loseOwner ? loseOwner.name : 'Соперник');
      const tx = winOwner ? winOwner.x : winDom.x;
      const ty = winOwner ? winOwner.y : winDom.y;
      emitText(tx, ty - 54, `ПОБЕДА ТЕРРИТОРИИ: ${winName.toUpperCase()}!`, winCol, 1.32);
      emitLog(`Территория ${winName} сокрушила барьер ${loseName} и захватила всю арену (8.0 с)!`, 'gold');
    }
    return;
  }

  // ==================== СТОЛКНОВЕНИЕ 3 ТЕРРИТОРИЙ (РАСКОЛ ЧЕРЕЗ 2.5 с) ====================
  jjkDualClash.active = false;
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
