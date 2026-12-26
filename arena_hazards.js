'use strict';
// ИНТЕРАКТИВНЫЕ ЛОВУШКИ-ПРУЖИНЫ И КАТЯЩИЕСЯ ВЗРЫВНЫЕ БОЧКИ (ГЛАВА II — ДРЕВНИЙ ЛЕС)

let arenaSpringTraps = [];
let arenaRollingBarrels = [];
let arenaBarrelExplosions = [];
let ch2BarrelTimer = 0;
let ch2BarrelGuaranteed = false;
let arenaHazardNextId = 1;

const SPRING_TRAP_RADIUS = 22;
const SPRING_MIN_CLEARANCE = 95;
const BARREL_WARN_DURATION = 1.2;
const BARREL_RADIUS = 18;
const BARREL_SPEED = 305;
const BARREL_EXPLODE_RADIUS = 108;

function isCh2NormalForestMap(map) {
  return !!(map && map.chapterId === 'ch2_forest' && map.kind === 'normal');
}

function clearArenaHazards() {
  arenaSpringTraps.length = 0;
  arenaRollingBarrels.length = 0;
  arenaBarrelExplosions.length = 0;
  ch2BarrelTimer = 0;
  ch2BarrelGuaranteed = false;
}

function spawnBarrelExplosionLocal(x, y, radius = BARREL_EXPLODE_RADIUS, seed = 0) {
  const dur = 0.88;
  arenaBarrelExplosions.push({
    x: Math.round(x),
    y: Math.round(y),
    radius: Math.round(radius || BARREL_EXPLODE_RADIUS),
    life: dur,
    maxLife: dur,
    seed: seed || Math.floor(Math.random() * 100000) + 1
  });
  if (arenaBarrelExplosions.length > 8) {
    arenaBarrelExplosions.shift();
  }
}

function emitBarrelExplosion(x, y, radius = BARREL_EXPLODE_RADIUS) {
  const seed = Math.floor(Math.random() * 100000) + 1;
  spawnBarrelExplosionLocal(x, y, radius, seed);
  sendNetEvent({ k: 'barrelBoom', x: Math.round(x), y: Math.round(y), radius: Math.round(radius), seed });
}

function updateBarrelExplosions(dt) {
  for (let i = arenaBarrelExplosions.length - 1; i >= 0; i--) {
    arenaBarrelExplosions[i].life -= dt;
    if (arenaBarrelExplosions[i].life <= 0) {
      arenaBarrelExplosions.splice(i, 1);
    }
  }
}

function drawBarrelExplosions(c, timeNow) {
  if (arenaBarrelExplosions.length === 0) return;
  if (window.Ch2ForestRenderer && typeof window.Ch2ForestRenderer.drawBarrelExplosions === 'function') {
    window.Ch2ForestRenderer.drawBarrelExplosions(c, arenaBarrelExplosions, timeNow);
  }
}

function nextBarrelDelay() {
  return 18 + Math.random() * 8; // 18–26 секунд
}

function distToRectEdge(px, py, rect) {
  const cx = clamp(px, rect.x, rect.x + rect.w);
  const cy = clamp(py, rect.y, rect.y + rect.h);
  return Math.hypot(px - cx, py - cy);
}

function isSpringPointValid(x, y, map, existing) {
  const w = map.worldW || WORLD_W;
  const h = map.worldH || WORLD_H;
  // Не ближе 95 px к стенам (внутренний край стен на расстоянии TILE от 0 и w/h)
  if (x < TILE + SPRING_MIN_CLEARANCE || x > w - TILE - SPRING_MIN_CLEARANCE) return false;
  if (y < TILE + SPRING_MIN_CLEARANCE || y > h - TILE - SPRING_MIN_CLEARANCE) return false;

  // Не ближе 95 px к точке спавна игроков (вход внизу по центру)
  const spawnX = w * 0.5;
  const spawnY = h - TILE - 64;
  if (dist(x, y, spawnX, spawnY) < SPRING_MIN_CLEARANCE) return false;

  // Не ближе 95 px к колоннам/препятствиям
  for (const rect of OBSTACLES) {
    if (rect.kind !== 'pillar') continue;
    if (distToRectEdge(x, y, rect) < SPRING_MIN_CLEARANCE) return false;
  }

  // Не ближе 95 px друг к другу
  for (const other of existing) {
    if (dist(x, y, other.x, other.y) < SPRING_MIN_CLEARANCE) return false;
  }
  return true;
}

function spawnCh2ArenaHazards(map) {
  clearArenaHazards();
  const isCh2Any = !!(map && map.chapterId === 'ch2_forest');
  const wantsGuaranteed =
    isCh2Any && typeof devState !== 'undefined' && devState && devState.guaranteedBarrel;
  if (wantsGuaranteed) {
    devState.guaranteedBarrel = false;
    ch2BarrelGuaranteed = true;
    ch2BarrelTimer = 2.0;
  }

  if (!isCh2NormalForestMap(map)) return;

  const w = map.worldW || WORLD_W;
  const h = map.worldH || WORLD_H;
  const targetCount = 3 + Math.floor(Math.random() * 3); // 3–5 пружин

  for (let i = 0; i < targetCount; i++) {
    let placed = false;
    for (let attempt = 0; attempt < 48; attempt++) {
      const rx = TILE + SPRING_MIN_CLEARANCE + Math.random() * Math.max(10, w - (TILE + SPRING_MIN_CLEARANCE) * 2);
      const ry = TILE + SPRING_MIN_CLEARANCE + Math.random() * Math.max(10, h - (TILE + SPRING_MIN_CLEARANCE) * 2);
      if (!isSpringPointValid(rx, ry, map, arenaSpringTraps)) continue;

      arenaSpringTraps.push({
        id: `sp_${arenaHazardNextId++}`,
        x: Math.round(rx),
        y: Math.round(ry),
        radius: SPRING_TRAP_RADIUS,
        triggered: false,
        triggerAnim: 0,
        angle: Math.random() * TAU,
        seed: Math.floor(Math.random() * 100000)
      });
      placed = true;
      break;
    }
    if (!placed) break;
  }

  // Таймер редкого появления катящейся бочки (или 2.0с если гарантирована из Dev-панели)
  if (!ch2BarrelGuaranteed) {
    ch2BarrelTimer = nextBarrelDelay();
  }
}

function isEntityAirborneOrUntouchable(ent) {
  if (!ent || ent.state === 'dead') return true;
  if ((ent.invulnTimer || 0) > 0) return true;
  if (ent.golemAirborne || ent.colossusIntangible) return true;
  if ((ent.waxiddJumpZ || 0) > 10 || (ent.mahoragaLeapZ || 0) > 10 || (ent.springJumpZ || 0) > 10) return true;
  if (typeof isBossTransitionInvuln === 'function' && isBossTransitionInvuln(ent)) return true;
  return false;
}

function applyHazardDamageToEntity(ent, dmg, knockX, knockY, isBarrel = false) {
  if (!ent || ent.state === 'dead') return;
  const godMode = typeof isDevGodModeFor === 'function' && isDevGodModeFor(ent);

  // Отброс применяется (если не бессмертный в godMode и вектор не нулевой)
  if (!godMode && (knockX || knockY)) {
    ent.vx = (ent.vx || 0) + knockX;
    ent.vy = (ent.vy || 0) + knockY;
  }

  if (godMode || (ent.invulnTimer || 0) > 0) return;

  // Урон с уважением благословений Алтаря, щитов, бессмертия Хакари и роутера боссов
  let finalDmg = Math.max(1, Math.round(dmg));
  if (ent.isPlayer && typeof mitigateAltarHazardDamage === 'function') {
    finalDmg = mitigateAltarHazardDamage(ent, finalDmg);
  }
  if (typeof absorbFallenPaladinShield === 'function') {
    finalDmg = absorbFallenPaladinShield(ent, finalDmg);
  }
  if (finalDmg <= 0) return;

  if (typeof tryApplyBossDamage === 'function' && tryApplyBossDamage(ent, finalDmg, null)) {
    return;
  }

  const isHakariImmortal =
    (typeof isHakariJackpotImmortal === 'function' && isHakariJackpotImmortal(ent)) ||
    (ent.isPlayer && ent.heroClass === 'hakari' && (ent.hakariJackpotTimer || 0) > 0);
  const minHp = isHakariImmortal ? 1 : 0;
  ent.hp = Math.max(minHp, ent.hp - finalDmg);
  ent.hurtFlash = Math.max(ent.hurtFlash || 0, 0.22);

  if (isBarrel) {
    if (!ent.isPlayer && ent.state !== 'stagger') {
      ent.state = 'stagger';
      ent.stateTimer = 0;
      ent.stateDuration = Math.max(ent.stateDuration || 0, 0.48);
    }
    emitText(ent.x, ent.y - 26, `-${finalDmg}`, '#ff944d', 1.05);
  } else {
    if (!ent.isPlayer) {
      ent.state = 'stagger';
      ent.stateTimer = 0;
      ent.stateDuration = Math.max(ent.stateDuration || 0, 0.38);
    }
    emitText(ent.x, ent.y - 24, `-${finalDmg}`, '#f5cc74', 0.95);
  }

  if (ent.hp <= 0) {
    handleEntityDeath(ent, null);
  }
}

function triggerSpringTrap(trap, victim) {
  if (!trap || trap.triggered || !victim || !victim.isPlayer) return;
  trap.triggered = true;
  trap.triggerAnim = 1.0;

  const dx = victim.x - trap.x;
  const dy = victim.y - trap.y;
  const ang = Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : trap.angle || 0;
  const knockDur = 0.28;
  const knockSpeed = 520; // ~120 px отлёта за 0.28с с плавным замедлением
  const dmg = 16;

  // Реальный отброс и подброс игрока (срабатывает даже в Dev GodMode — просто без снятия ОЗ)
  victim.blocking = false;
  victim.blockHoldDuration = 0;
  victim.state = 'spring_knock';
  victim.stateTimer = 0;
  victim.stateDuration = knockDur;
  victim.springKnockTimer = knockDur;
  victim.springKnockDuration = knockDur;
  victim.springKnockVx = Math.cos(ang) * knockSpeed;
  victim.springKnockVy = Math.sin(ang) * knockSpeed;
  victim.springJumpZ = 0;
  victim.vx = victim.springKnockVx;
  victim.vy = victim.springKnockVy;

  applyHazardDamageToEntity(victim, dmg, 0, 0, false);

  emitSfx(Math.random() < 0.5 ? 'block' : 'dodge');
  emitParticles(trap.x, trap.y, '#d8b66c', 12, 70, 220, 0.22, 0.48, 3.2);
  emitText(trap.x, trap.y - 34, 'ПРУЖИНА!', '#ffe08a', 1.12);
}

function pickBarrelSpawnY(map, side) {
  const w = map.worldW || WORLD_W;
  const h = map.worldH || WORLD_H;
  const minY = TILE + 64;
  const maxY = h - TILE - 64;
  const entryMinX = side === 'right' ? w - TILE - 220 : TILE;
  const entryMaxX = side === 'right' ? w - TILE : TILE + 220;
  // Пробуем выбрать коридор, который не упирается в колонну рядом со стартом (<= 220 px от края входа)
  for (let i = 0; i < 16; i++) {
    const y = minY + Math.random() * Math.max(10, maxY - minY);
    let blocked = false;
    for (const rect of OBSTACLES) {
      if (rect.kind !== 'pillar') continue;
      if (rect.x + rect.w < entryMinX || rect.x > entryMaxX) continue;
      if (y + BARREL_RADIUS + 6 >= rect.y && y - BARREL_RADIUS - 6 <= rect.y + rect.h) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      return Math.round(y);
    }
  }
  return Math.round(h * 0.5);
}

function spawnRollingBarrel(map) {
  const w = map.worldW || WORLD_W;
  const side = Math.random() < 0.5 ? 'left' : 'right';
  const dirX = side === 'left' ? 1 : -1;
  const startX = side === 'left' ? TILE + BARREL_RADIUS + 4 : w - TILE - BARREL_RADIUS - 4;
  const y = pickBarrelSpawnY(map, side);

  const barrel = {
    id: `br_${arenaHazardNextId++}`,
    state: 'warn',
    side,
    x: startX,
    y,
    dirX,
    radius: BARREL_RADIUS,
    speed: BARREL_SPEED,
    warnTimer: BARREL_WARN_DURATION,
    warnMax: BARREL_WARN_DURATION,
    rot: 0
  };
  arenaRollingBarrels.push(barrel);
  emitSfx('swingHeavy');
  emitLog('Внимание! С края поляны катится взрывная бочка!', 'blood');
  return barrel;
}

function detonateRollingBarrel(barrel) {
  if (!barrel || barrel._exploded) return;
  barrel._exploded = true;

  const bx = barrel.x;
  const by = barrel.y;

  // Сначала гарантированно удаляем бочку и запускаем полный визуал + звук взрыва
  const idx = arenaRollingBarrels.indexOf(barrel);
  if (idx >= 0) arenaRollingBarrels.splice(idx, 1);

  emitBarrelExplosion(bx, by, BARREL_EXPLODE_RADIUS);
  emitFireRing(bx, by, BARREL_EXPLODE_RADIUS, 0.42, 'flame');
  if (typeof emitImpactCrater === 'function') {
    emitImpactCrater(bx, by, 78, 'fire');
  }
  emitParticles(bx, by, '#ff8e3c', 26, 95, 340, 0.28, 0.68, 4.2);
  emitParticles(bx, by, '#ffe078', 16, 120, 380, 0.18, 0.48, 3.2);
  emitParticles(bx, by, '#5e3820', 16, 80, 260, 0.34, 0.72, 4.0);
  emitSfx('mineBlast');
  emitShake(10, 0.32);
  emitText(bx, by - 32, 'БАБАХ!', '#ff9648', 1.3);

  // Затем применяем урон и отброс всем живым игрокам и врагам в радиусе 108 px
  const allTargets = [...players, ...enemies];
  for (const t of allTargets) {
    if (!t || t.state === 'dead') continue;
    if (isEntityAirborneOrUntouchable(t)) continue;
    const d = dist(bx, by, t.x, t.y);
    if (d <= BARREL_EXPLODE_RADIUS + (t.radius || 16)) {
      const ang = d > 1 ? Math.atan2(t.y - by, t.x - bx) : 0;
      const falloff = clamp(1 - d / (BARREL_EXPLODE_RADIUS + 40), 0.45, 1);
      const knock = 420 * falloff;
      const dmg = t.isPlayer ? 36 : 55;
      let appliedSpringKnock = false;
      if (t.isPlayer && t.state !== 'dodge') {
        t.blocking = false;
        t.state = 'spring_knock';
        t.stateTimer = 0;
        t.stateDuration = 0.22;
        t.springKnockDuration = 0.22;
        t.springKnockTimer = 0.22;
        t.springKnockVx = Math.cos(ang) * knock;
        t.springKnockVy = Math.sin(ang) * knock;
        t.springJumpZ = 0;
        t.vx = t.springKnockVx;
        t.vy = t.springKnockVy;
        appliedSpringKnock = true;
      }
      applyHazardDamageToEntity(
        t,
        dmg,
        appliedSpringKnock ? 0 : Math.cos(ang) * knock,
        appliedSpringKnock ? 0 : Math.sin(ang) * knock,
        true
      );
    }
  }
}

// Подрыв бочки ближней атакой игрока (вызывается из player.js)
function tryHitRollingBarrelMelee(attacker) {
  if (!attacker || arenaRollingBarrels.length === 0) return false;
  for (let i = arenaRollingBarrels.length - 1; i >= 0; i--) {
    const b = arenaRollingBarrels[i];
    if (b.state !== 'rolling' || b._exploded) continue;
    const d = dist(attacker.x, attacker.y, b.x, b.y);
    const ang = Math.atan2(b.y - attacker.y, b.x - attacker.x);
    if (d <= (attacker.attackReach || 60) + b.radius && Math.abs(angleDiff(attacker.attackOriginAngle, ang)) <= (attacker.attackArc || 1.6) * 0.58) {
      detonateRollingBarrel(b);
      return true;
    }
  }
  return false;
}

// Подрыв бочки снарядом (вызывается из projectiles.js)
function tryHitRollingBarrelProjectile(pr) {
  if (!pr || arenaRollingBarrels.length === 0) return false;
  for (let i = arenaRollingBarrels.length - 1; i >= 0; i--) {
    const b = arenaRollingBarrels[i];
    if (b.state !== 'rolling' || b._exploded) continue;
    if (dist(pr.x, pr.y, b.x, b.y) <= (pr.radius || 6) + b.radius + 3) {
      detonateRollingBarrel(b);
      return true;
    }
  }
  return false;
}

function updateArenaHazards(dt) {
  // 1. Обновление пружин (срабатывают ТОЛЬКО на игроках; враги пружины игнорируют)
  for (const trap of arenaSpringTraps) {
    if (trap.triggered) {
      if (trap.triggerAnim > 0) {
        trap.triggerAnim = Math.max(0, trap.triggerAnim - dt * 2.4);
      }
      continue;
    }
    for (const pl of players) {
      if (isEntityAirborneOrUntouchable(pl)) continue;
      const trigDist = (trap.radius || SPRING_TRAP_RADIUS) + (pl.radius || 16) * 0.55;
      if (dist(trap.x, trap.y, pl.x, pl.y) <= trigDist) {
        triggerSpringTrap(trap, pl);
        break;
      }
    }
  }

  // 2. Спавн редких катящихся бочек (обычные карты Главы II или гарантированная из Dev-панели)
  const allowBarrelTimer =
    !gameOver &&
    (gameMode === 'solo' || gameMode === 'coop') &&
    (isCh2NormalForestMap(currentMap) || (ch2BarrelGuaranteed && currentMap && currentMap.chapterId === 'ch2_forest'));
  if (allowBarrelTimer) {
    if (arenaRollingBarrels.length === 0) {
      ch2BarrelTimer -= dt;
      if (ch2BarrelTimer <= 0) {
        if (ch2BarrelGuaranteed || Math.random() < 0.55) {
          ch2BarrelGuaranteed = false;
          spawnRollingBarrel(currentMap);
        }
        ch2BarrelTimer = nextBarrelDelay();
      }
    }
  }

  // 3. Обновление активных бочек (работает на любой карте, в т.ч. при запуске из Dev-панели)
  const entities = [...players, ...enemies];
  const w = WORLD_W;
  for (let i = arenaRollingBarrels.length - 1; i >= 0; i--) {
    const b = arenaRollingBarrels[i];
    if (!b || b._exploded) {
      arenaRollingBarrels.splice(i, 1);
      continue;
    }

    if (b.state === 'warn') {
      b.warnTimer -= dt;
      if (b.warnTimer <= 0) {
        b.state = 'rolling';
        b.warnTimer = 0;
      }
      continue;
    }

    // Фаза качения
    b.x += b.dirX * b.speed * dt;
    b.rot = (b.rot || 0) + b.dirX * (b.speed / Math.max(8, b.radius)) * dt;

    // Лёгкие искры фитиля за катящейся бочкой
    if (Math.random() < 12 * dt) {
      particles.push({
        x: b.x - b.dirX * b.radius * 0.6 + (Math.random() - 0.5) * 8,
        y: b.y + (Math.random() - 0.5) * 8,
        vx: -b.dirX * (35 + Math.random() * 45),
        vy: -15 - Math.random() * 25,
        life: 0.22 + Math.random() * 0.2,
        maxLife: 0.42,
        color: Math.random() < 0.5 ? '#ff9d3b' : '#ffe082',
        size: 2.2
      });
    }

    // Проверка столкновения с противоположной стеной
    if ((b.dirX > 0 && b.x + b.radius >= w - TILE) || (b.dirX < 0 && b.x - b.radius <= TILE)) {
      detonateRollingBarrel(b);
      continue;
    }

    // Проверка столкновения с колоннами (OBSTACLES)
    let hitPillar = false;
    for (const rect of OBSTACLES) {
      if (rect.kind !== 'pillar') continue;
      if (distToRectEdge(b.x, b.y, rect) <= b.radius) {
        hitPillar = true;
        break;
      }
    }
    if (hitPillar) {
      detonateRollingBarrel(b);
      continue;
    }

    // Проверка столкновения с живыми игроками или мобами (перекат и полёт позволяют уклониться)
    let hitEntity = false;
    for (const ent of entities) {
      if (!ent || ent.state === 'dead') continue;
      if (ent.state === 'dodge') continue;
      if (ent.golemAirborne || ent.colossusIntangible) continue;
      if ((ent.waxiddJumpZ || 0) > 10 || (ent.mahoragaLeapZ || 0) > 10 || (ent.springJumpZ || 0) > 10) continue;
      if (typeof isBossTransitionInvuln === 'function' && isBossTransitionInvuln(ent)) continue;
      if (dist(b.x, b.y, ent.x, ent.y) <= b.radius + (ent.radius || 16)) {
        hitEntity = true;
        break;
      }
    }
    if (hitEntity) {
      detonateRollingBarrel(b);
    }
  }
}

function drawArenaHazards(c, timeNow) {
  if (arenaSpringTraps.length === 0 && arenaRollingBarrels.length === 0) return;
  if (window.Ch2ForestRenderer && typeof window.Ch2ForestRenderer.drawHazards === 'function') {
    window.Ch2ForestRenderer.drawHazards(c, arenaSpringTraps, arenaRollingBarrels, timeNow);
  }
}

function drawCh2MapAmbient(c, timeNow) {
  if (!currentMap || currentMap.chapterId !== 'ch2_forest') return;
  if (currentMap.kind === 'normal') {
    if (window.Ch2ForestRenderer && typeof window.Ch2ForestRenderer.drawAmbient === 'function') {
      window.Ch2ForestRenderer.drawAmbient(c, currentMap, timeNow);
    }
  } else {
    if (window.Ch2BossMapsRenderer && typeof window.Ch2BossMapsRenderer.drawAmbient === 'function') {
      window.Ch2BossMapsRenderer.drawAmbient(c, currentMap, timeNow);
    }
  }
}
