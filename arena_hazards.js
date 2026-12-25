'use strict';
// ИНТЕРАКТИВНЫЕ ЛОВУШКИ-ПРУЖИНЫ И КАТЯЩИЕСЯ ВЗРЫВНЫЕ БОЧКИ (ГЛАВА II — ДРЕВНИЙ ЛЕС)

let arenaSpringTraps = [];
let arenaRollingBarrels = [];
let ch2BarrelTimer = 0;
let arenaHazardNextId = 1;

const SPRING_TRAP_RADIUS = 22;
const SPRING_MIN_CLEARANCE = 95;
const BARREL_WARN_DURATION = 1.2;
const BARREL_RADIUS = 18;
const BARREL_SPEED = 255;
const BARREL_EXPLODE_RADIUS = 108;

function isCh2NormalForestMap(map) {
  return !!(map && map.chapterId === 'ch2_forest' && map.kind === 'normal');
}

function clearArenaHazards() {
  arenaSpringTraps.length = 0;
  arenaRollingBarrels.length = 0;
  ch2BarrelTimer = 0;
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
  if (!isCh2NormalForestMap(map)) return;

  const w = map.worldW || WORLD_W;
  const h = map.worldH || WORLD_H;
  const targetCount = 2 + Math.floor(Math.random() * 3); // 2–4 пружины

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

  // Таймер редкого появления катящейся бочки
  ch2BarrelTimer = nextBarrelDelay();
}

function isEntityAirborneOrUntouchable(ent) {
  if (!ent || ent.state === 'dead') return true;
  if ((ent.invulnTimer || 0) > 0) return true;
  if (ent.golemAirborne || ent.colossusIntangible) return true;
  if ((ent.waxiddJumpZ || 0) > 10 || (ent.mahoragaLeapZ || 0) > 10) return true;
  if (typeof isBossTransitionInvuln === 'function' && isBossTransitionInvuln(ent)) return true;
  return false;
}

function applyHazardDamageToEntity(ent, dmg, knockX, knockY, isBarrel = false) {
  if (!ent || ent.state === 'dead') return;
  const godMode = typeof isDevGodModeFor === 'function' && isDevGodModeFor(ent);

  // Отброс применяется всегда (если не бессмертный в godMode)
  if (!godMode) {
    ent.vx = (ent.vx || 0) + knockX;
    ent.vy = (ent.vy || 0) + knockY;
  }

  if (godMode || (ent.invulnTimer || 0) > 0) return;

  // Урон с уважением щитов/ОЗ и обработки смерти
  const finalDmg = Math.max(1, Math.round(dmg));
  ent.hp = Math.max(0, ent.hp - finalDmg);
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
  if (!trap || trap.triggered) return;
  trap.triggered = true;
  trap.triggerAnim = 1.0;

  const dx = victim.x - trap.x;
  const dy = victim.y - trap.y;
  const ang = Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : trap.angle || 0;
  const knock = 320;
  const dmg = victim.isPlayer ? 16 : 24;

  // Микро-подброс игроку или оглушение мобу + отброс
  if (victim.isPlayer && !(typeof isDevGodModeFor === 'function' && isDevGodModeFor(victim))) {
    victim.state = 'hurt';
    victim.stateTimer = 0;
    victim.stateDuration = Math.max(victim.stateDuration || 0, 0.16);
  }

  applyHazardDamageToEntity(victim, dmg, Math.cos(ang) * knock, Math.sin(ang) * knock, false);

  emitSfx(Math.random() < 0.5 ? 'block' : 'dodge');
  emitParticles(trap.x, trap.y, '#d8b66c', 12, 70, 220, 0.22, 0.48, 3.2);
  emitText(trap.x, trap.y - 34, 'ПРУЖИНА!', '#ffe08a', 1.12);
}

function pickBarrelSpawnY(map) {
  const h = map.worldH || WORLD_H;
  const minY = TILE + 64;
  const maxY = h - TILE - 64;
  // Пробуем выбрать коридор, который не сразу упирается в колонну у края
  for (let i = 0; i < 12; i++) {
    const y = minY + Math.random() * Math.max(10, maxY - minY);
    return Math.round(y);
  }
  return Math.round(h * 0.5);
}

function spawnRollingBarrel(map) {
  const w = map.worldW || WORLD_W;
  const side = Math.random() < 0.5 ? 'left' : 'right';
  const dirX = side === 'left' ? 1 : -1;
  const startX = side === 'left' ? TILE + BARREL_RADIUS + 4 : w - TILE - BARREL_RADIUS - 4;
  const y = pickBarrelSpawnY(map);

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

  // Урон и отброс всем живым игрокам и врагам в радиусе 108 px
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
      applyHazardDamageToEntity(t, dmg, Math.cos(ang) * knock, Math.sin(ang) * knock, true);
    }
  }

  emitFireRing(bx, by, BARREL_EXPLODE_RADIUS, 0.34, 'flame');
  if (typeof emitImpactCrater === 'function') {
    emitImpactCrater(bx, by, 72, 'fire');
  }
  emitParticles(bx, by, '#ff8e3c', 22, 90, 320, 0.25, 0.62, 4.0);
  emitParticles(bx, by, '#5e3820', 14, 70, 240, 0.3, 0.65, 3.6);
  emitSfx('mineBlast');
  emitShake(9, 0.28);
  emitText(bx, by - 28, 'БАБАХ!', '#ff9648', 1.25);

  const idx = arenaRollingBarrels.indexOf(barrel);
  if (idx >= 0) arenaRollingBarrels.splice(idx, 1);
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
  // 1. Обновление пружин (анимация срабатывания и проверка наступления)
  const entities = [...players, ...enemies];
  for (const trap of arenaSpringTraps) {
    if (trap.triggered) {
      if (trap.triggerAnim > 0) {
        trap.triggerAnim = Math.max(0, trap.triggerAnim - dt * 2.4);
      }
      continue;
    }
    for (const ent of entities) {
      if (isEntityAirborneOrUntouchable(ent)) continue;
      const trigDist = (trap.radius || SPRING_TRAP_RADIUS) + (ent.radius || 16) * 0.55;
      if (dist(trap.x, trap.y, ent.x, ent.y) <= trigDist) {
        triggerSpringTrap(trap, ent);
        break;
      }
    }
  }

  // 2. Спавн редких катящихся бочек (ТОЛЬКО на обычных картах Главы II, не в gameOver)
  if (isCh2NormalForestMap(currentMap) && !gameOver && (gameMode === 'solo' || gameMode === 'coop')) {
    if (arenaRollingBarrels.length === 0) {
      ch2BarrelTimer -= dt;
      if (ch2BarrelTimer <= 0) {
        if (Math.random() < 0.55) {
          spawnRollingBarrel(currentMap);
        }
        ch2BarrelTimer = nextBarrelDelay();
      }
    }
  }

  // 3. Обновление активных бочек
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

    // Проверка столкновения с живыми игроками или мобами
    let hitEntity = false;
    for (const ent of entities) {
      if (isEntityAirborneOrUntouchable(ent)) continue;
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
