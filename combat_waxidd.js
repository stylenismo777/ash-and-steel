'use strict';
// БОЕВАЯ ЛОГИКА ГЕРОЯ «WAXIDD» (waxidd) — СЕКРЕТНАЯ ГРУППА «СВОИ ГЕРОИ» (КОД 777)
// Переосмысленный сапёр-подрывник в стиле dark-fantasy: невидимые мины, липучки, Взрывной Прыжок и Кровавая Бомбардировка.

const WAXIDD_CFG = {
  // ЛКМ — «Пороховая бомба»
  lmbDmgPve: 24,
  lmbDmgPvp: 20,
  lmbSpeed: 490,
  lmbRadius: 9,
  lmbRange: 360,
  lmbSplashRadius: 58,
  lmbMineComboDist: 65,
  lmbMineComboMult: 1.2, // +20% урона при подрыве своей мины
  lmbStamina: 16,
  lmbRecovery: 0.4,
  lmbBurnDur: 3.0,

  // ПКМ (клик < 0.35с) — «Невидимая мина»
  rmbHoldThreshold: 0.35,
  mineMaxCount: 4,
  mineCd: 3.5,
  mineStamina: 14,
  mineArmTime: 0.8,
  mineTriggerTime: 0.45,
  mineTriggerRadius: 64,
  mineBlastRadius: 88,
  mineDmgPve: 48,
  mineDmgPvp: 38,
  mineArmorPierceDur: 3.0,

  // ПКМ (удержание >= 0.35с) — «Бомба-липучка»
  stickyCd: 8.5,
  stickyStamina: 20,
  stickySpeed: 520,
  stickyRange: 420,
  stickyRadius: 9,
  stickyFuseStuck: 1.25,
  stickyFuseGround: 1.1,
  stickyBlastRadius: 92,
  stickyDmgPve: 34,
  stickyDmgPvp: 28,
  stickySlowMult: 0.65, // -35% скорости

  // E — «Взрывной Прыжок!» (Blast Off!)
  jumpCd: 12.5,
  jumpStamina: 26,
  jumpDuration: 0.58,
  jumpMaxRange: 310,
  jumpMinRange: 80,
  jumpArcHeight: 96,
  jumpBlastRadius: 135,
  jumpDmgPve: 62,
  jumpDmgPvp: 46,
  jumpStaggerDur: 0.75,
  jumpSelfHpRatio: 0.16, // 16% от текущего ОЗ (минимум 1 ОЗ остаётся)

  // Пассивка — «Цепная реакция» + «Последний салют»
  chainRadius: 145,
  chainDelay: 0.16,
  chainStepBonus: 0.15,
  chainMaxBonus: 0.3,
  minePvpBurstCap: 100, // Кап суммарного урона от пачки мин по одной цели в PvP за 0.8с
  minePvpBurstWindow: 0.8,
  saluteDelay: 0.6,
  saluteRadius: 130,
  saluteDmgPve: 55,
  saluteDmgPvp: 42,

  // R — Ульта «Кровавая Бомбардировка»
  ultCd: 52.0,
  ultCastDur: 0.35,
  ultSpanDur: 1.15,
  ultBombCount: 7,
  ultFallDur: 0.32,
  ultStartZ: 360,
  ultBlastRadius: 96,
  ultDmgPve: 34,
  ultDmgPvp: 24,
  ultPvpTargetCap: 105
};

// Синхронизируемые мировые массивы Waxidd
let waxiddMines = [];
let waxiddStickies = [];
let waxiddBarrages = [];
let waxiddSalutes = [];

let waxiddSeqId = 0;
let waxiddUltSeqId = 0;
// Трекер суммарного урона одной ульты по каждой цели в PvP (для капа 105)
const waxiddUltDamageLedger = new Map();
// Трекер суммарного урона от мин по одной цели в PvP за окно 0.8с (для капа 100)
const waxiddMinePvpLedger = new Map();

function isWaxidd(entity) {
  return !!(entity && entity.heroClass === 'waxidd');
}

function isWaxiddProjectile(pr) {
  return !!(pr && pr.kind === 'waxidd_bomb');
}

function getWaxiddSpeedMult(entity) {
  if (!entity) return 1.0;
  return (entity.waxiddStickySlowTimer || 0) > 0 ? WAXIDD_CFG.stickySlowMult : 1.0;
}

function clearWaxiddWorldState() {
  waxiddMines.length = 0;
  waxiddStickies.length = 0;
  waxiddBarrages.length = 0;
  waxiddSalutes.length = 0;
  waxiddUltDamageLedger.clear();
  waxiddMinePvpLedger.clear();
}

// Безопасное разрешение позиции приземления (гарантирует выход из любых колонн/стен и границ арены)
function resolveWaxiddLandingPos(rawX, rawY, radius, fallbackX, fallbackY) {
  const r = Math.max(8, radius || 18);
  const minX = TILE + r + 4;
  const maxX = WORLD_W - TILE - r - 4;
  const minY = TILE + r + 4;
  const maxY = WORLD_H - TILE - r - 4;

  const isPosClear = (px, py) => {
    if (px < minX - 1 || px > maxX + 1 || py < minY - 1 || py > maxY + 1) return false;
    for (const rect of OBSTACLES) {
      if (pointInRect(px, py, rect, r + 1)) return false;
    }
    return true;
  };

  let x = clamp(Number.isFinite(rawX) ? rawX : fallbackX, minX, maxX);
  let y = clamp(Number.isFinite(rawY) ? rawY : fallbackY, minY, maxY);

  for (let iter = 0; iter < 5; iter++) {
    let pushed = false;
    for (const rect of OBSTACLES) {
      if (!pointInRect(x, y, rect, r + 1)) continue;
      pushed = true;
      const candidates = [
        { x: rect.x - r - 2, y },
        { x: rect.x + rect.w + r + 2, y },
        { x, y: rect.y - r - 2 },
        { x, y: rect.y + rect.h + r + 2 }
      ];
      let best = null;
      let bestD = Infinity;
      for (const c of candidates) {
        const cx = clamp(c.x, minX, maxX);
        const cy = clamp(c.y, minY, maxY);
        const d = Math.hypot(cx - x, cy - y);
        if (d < bestD && !pointInRect(cx, cy, rect, r)) {
          bestD = d;
          best = { x: cx, y: cy };
        }
      }
      if (best) {
        x = best.x;
        y = best.y;
      }
    }
    x = clamp(x, minX, maxX);
    y = clamp(y, minY, maxY);
    if (!pushed) break;
  }

  if (typeof resolveCircleRects === 'function') {
    const tmp = { x, y, radius: r };
    resolveCircleRects(tmp);
    x = clamp(tmp.x, minX, maxX);
    y = clamp(tmp.y, minY, maxY);
  }

  if (!isPosClear(x, y)) {
    const fx = clamp(Number.isFinite(fallbackX) ? fallbackX : WORLD_W * 0.5, minX, maxX);
    const fy = clamp(Number.isFinite(fallbackY) ? fallbackY : WORLD_H * 0.5, minY, maxY);
    for (let step = 1; step <= 10; step++) {
      const k = 1 - step / 10;
      const sx = lerp(fx, x, k);
      const sy = lerp(fy, y, k);
      if (isPosClear(sx, sy)) {
        return { x: sx, y: sy };
      }
    }
    return { x: fx, y: fy };
  }
  return { x, y };
}

function findWaxiddOwner(ownerId, fallbackTeam, fallbackName, fallbackX, fallbackY) {
  const real =
    players.find((pl) => pl && pl.id === ownerId) ||
    enemies.find((en) => en && en.id === ownerId);
  if (real) return real;
  return {
    id: ownerId || 'waxidd_proxy',
    name: fallbackName || 'Waxidd',
    isPlayer: true,
    heroClass: 'waxidd',
    team: fallbackTeam || ownerId || '',
    x: fallbackX || 0,
    y: fallbackY || 0
  };
}

// Универсальный хелпер урона для всех взрывов Waxidd
function applyWaxiddEffectDamage(attacker, target, rawDmg, opts = {}) {
  if (!attacker || !target || target.state === 'dead') return 0;
  if (!opts.ignoreInvuln && target.invulnTimer > 0) return 0;
  if (isFriendly(attacker, target)) return 0;
  if (isDevGodModeFor(target) || isBossTransitionInvuln(target)) {
    emitText(target.x, target.y - 32, isBossTransitionInvuln(target) ? 'НЕУЯЗВИМ!' : 'НЕУЯЗВИМОСТЬ', '#ffd06b', 0.85);
    return 0;
  }

  const tierMult = typeof getPvpTierDmgMult === 'function' ? getPvpTierDmgMult(attacker) : 1.0;
  let dmg = Math.max(1, Math.round(rawDmg * tierMult));
  let ultLeft = Infinity;
  let mineBurstLeft = Infinity;

  // Кап суммарного урона по одной цели за одну ульту «Кровавая Бомбардировка» в PvP
  if (opts.ultId && gameMode === 'pvp') {
    let perTarget = waxiddUltDamageLedger.get(opts.ultId);
    if (!perTarget) {
      perTarget = new Map();
      waxiddUltDamageLedger.set(opts.ultId, perTarget);
    }
    const already = perTarget.get(target.id) || 0;
    const ultCap = Math.round(WAXIDD_CFG.ultPvpTargetCap * tierMult);
    ultLeft = Math.max(0, ultCap - already);
    if (ultLeft <= 0) return 0;
    dmg = Math.min(dmg, ultLeft);
  }

  // Кап суммарного урона от цепной детонации мин по одной цели в PvP за 0.8с
  if (opts.isMine && gameMode === 'pvp') {
    const now = typeof gameTime === 'number' ? gameTime : 0;
    let rec = waxiddMinePvpLedger.get(target.id);
    if (!rec || now - rec.startTime >= WAXIDD_CFG.minePvpBurstWindow || now < rec.startTime) {
      rec = { startTime: now, dealt: 0 };
      waxiddMinePvpLedger.set(target.id, rec);
    }
    const mineCap = Math.round(WAXIDD_CFG.minePvpBurstCap * tierMult);
    mineBurstLeft = Math.max(0, mineCap - rec.dealt);
    if (mineBurstLeft <= 0) return 0;
    dmg = Math.min(dmg, mineBurstLeft);
  }

  if (!opts.pierceArmor && target.armor > 0 && target.state !== 'stagger') {
    const effArmor = (target.armorPierceTimer || 0) > 0 ? target.armor * 0.4 : target.armor;
    dmg = Math.max(1, Math.round(dmg * (1 - effArmor)));
  }

  if (attacker.isPlayer && typeof applyAltarAttackModifiers === 'function') {
    dmg = applyAltarAttackModifiers(attacker, target, dmg, {
      isHeavyOrSkill: !!opts.isHeavyOrSkill,
      consumePredator: false
    });
  }

  if (typeof applyJjkDamageModifiers === 'function') {
    dmg = applyJjkDamageModifiers(attacker, target, dmg, {
      dmgType: opts.dmgType || 'ranged',
      dmgCategory: opts.dmgCategory || 'blade',
      pierceBarrier: !!opts.pierceBarrier
    });
    if (dmg <= 0) return 0;
  }

  // Повторный жёсткий кламп после всех модификаторов, чтобы PvP-капы никогда не пробивались
  if (ultLeft < Infinity) dmg = Math.min(dmg, ultLeft);
  if (mineBurstLeft < Infinity) dmg = Math.min(dmg, mineBurstLeft);
  if (dmg <= 0) return 0;

  if (typeof tryApplyBossDamage === 'function' && tryApplyBossDamage(target, dmg, attacker)) {
    if (attacker.isPlayer && typeof onAltarSuccessfulHit === 'function') {
      onAltarSuccessfulHit(attacker, target);
    }
    return dmg;
  }

  const prevHp = target.hp;
  const minHp = typeof isHakariJackpotImmortal === 'function' && isHakariJackpotImmortal(target) ? 1 : 0;
  target.hp = Math.max(minHp, target.hp - dmg);
  const dealt = Math.max(0, prevHp - target.hp);
  target.hurtFlash = Math.max(target.hurtFlash || 0, 0.22);

  if (opts.ultId && gameMode === 'pvp' && dealt > 0) {
    const perTarget = waxiddUltDamageLedger.get(opts.ultId);
    if (perTarget) perTarget.set(target.id, (perTarget.get(target.id) || 0) + dealt);
  }
  if (opts.isMine && gameMode === 'pvp' && dealt > 0) {
    const rec = waxiddMinePvpLedger.get(target.id);
    if (rec) rec.dealt += dealt;
  }

  if (attacker.isPlayer) {
    recordPlayerDamage(attacker, target, dealt);
    if (typeof onAltarSuccessfulHit === 'function') onAltarSuccessfulHit(attacker, target);
  }
  if (typeof onJjkDomainClashDamage === 'function') {
    onJjkDomainClashDamage(attacker, target, dealt, { dmgType: opts.dmgType || 'ranged' });
  }
  if (target.hp <= 0) {
    handleEntityDeath(target, attacker);
  }
  return dealt;
}

// ============================================================================
// ЛКМ — «ПОРОХОВАЯ БОМБА» (СНАРЯД ПО ДУГЕ + СПЛЭШ + КОМБО-ПОДРЫВ МИН)
// ============================================================================
function tryWaxiddAttack(p, aimAngle, inp) {
  if (!isWaxidd(p)) return false;
  const canStart =
    p.state === 'idle' ||
    (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.85);
  if (!canStart) return true;

  if (p.exhaustedTimer > 0 || p.stamina < Math.min(12, WAXIDD_CFG.lmbStamina)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }

  spendStamina(p, WAXIDD_CFG.lmbStamina);
  p.angle = aimAngle;
  p.attackOriginAngle = aimAngle;
  p.state = 'recovery';
  p.stateTimer = 0;
  p.stateDuration = WAXIDD_CFG.lmbRecovery;
  p.hitConnected = false;
  p.whiffed = false;

  const spawnDist = p.radius + 12;
  const sx = p.x + Math.cos(aimAngle) * spawnDist;
  const sy = p.y + Math.sin(aimAngle) * spawnDist;
  const dmg = gameMode === 'pvp' ? WAXIDD_CFG.lmbDmgPvp : WAXIDD_CFG.lmbDmgPve;
  const aimDist = inp && typeof inp.aimDist === 'number' ? clamp(inp.aimDist, 90, WAXIDD_CFG.lmbRange) : WAXIDD_CFG.lmbRange;
  const life = Math.max(0.22, aimDist / WAXIDD_CFG.lmbSpeed);

  spawnProjectile(p, 'waxidd_bomb', sx, sy, aimAngle, dmg, WAXIDD_CFG.lmbSpeed, WAXIDD_CFG.lmbRadius, {
    life
  });
  const pr = projectiles[projectiles.length - 1];
  if (pr && pr.kind === 'waxidd_bomb') {
    pr.maxLife = life;
    pr.startX = sx;
    pr.startY = sy;
  }

  emitParticles(sx, sy, '#ff8c3a', 6, 30, 120, 0.12, 0.26, 2.6);
  return true;
}

function detonateWaxiddBomb(pr, directTarget) {
  const owner = findWaxiddOwner(pr.ownerId, pr.team, pr.ownerName, pr.x, pr.y);
  const dmg = pr.damage || (gameMode === 'pvp' ? WAXIDD_CFG.lmbDmgPvp : WAXIDD_CFG.lmbDmgPve);
  const rad = WAXIDD_CFG.lmbSplashRadius;

  emitFireRing(pr.x, pr.y, rad, 0.28);
  emitImpactCrater(pr.x, pr.y, 30, 'fire');
  emitSfx('fireHit');
  emitShake(5.0, 0.14);
  emitParticles(pr.x, pr.y, '#ff6829', 16, 45, 210, 0.2, 0.45, 3.4);
  emitParticles(pr.x, pr.y, '#ffd06b', 9, 30, 145, 0.16, 0.34, 2.6);

  const candidates = [...players, ...enemies];
  for (const cand of candidates) {
    if (!cand || cand.id === pr.ownerId || cand.state === 'dead') continue;
    if (isFriendly(owner, cand)) continue;
    const isDirect = directTarget && cand.id === directTarget.id;
    const d = dist(pr.x, pr.y, cand.x, cand.y);
    if (!isDirect && d > rad + cand.radius) continue;

    const dealt = applyWaxiddEffectDamage(owner, cand, dmg, {
      dmgType: 'ranged',
      dmgCategory: 'blade',
      isHeavyOrSkill: false
    });
    if (dealt > 0) {
      const pushA = d > 1 ? Math.atan2(cand.y - pr.y, cand.x - pr.x) : pr.angle;
      const kbMult = cand.isBoss ? 0.28 : 0.85;
      cand.vx += Math.cos(pushA) * 145 * kbMult;
      cand.vy += Math.sin(pushA) * 145 * kbMult;
      emitText(cand.x, cand.y - 28, `-${dealt}`, '#ff8a3d', 0.96);
      if (isDirect && typeof applyBurn === 'function') {
        applyBurn(cand, owner, WAXIDD_CFG.lmbBurnDur);
      }
    }
  }

  // КОМБО-ФИШКА: взрыв пороховой бомбы рядом со своей миной мгновенно детонирует её с +20% урона!
  const minesToDetonate = [];
  for (let i = waxiddMines.length - 1; i >= 0; i--) {
    const m = waxiddMines[i];
    if (!m || m.ownerId !== pr.ownerId) continue;
    if (dist(pr.x, pr.y, m.x, m.y) <= WAXIDD_CFG.lmbMineComboDist) {
      minesToDetonate.push(m);
      waxiddMines.splice(i, 1);
    }
  }
  for (const m of minesToDetonate) {
    emitText(m.x, m.y - 44, 'КОМБО-ПОДРЫВ +20%!', '#ffd166', 1.12);
    detonateWaxiddMine(m, WAXIDD_CFG.lmbMineComboMult);
  }
}

function updateWaxiddProjectileStep(pr, idx, dt) {
  pr.life -= dt;
  pr.x += pr.vx * dt;
  pr.y += pr.vy * dt;

  // Искры фитиля в полёте
  if (Math.random() < 0.7) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 4,
      y: pr.y + (Math.random() - 0.5) * 4,
      vx: -pr.vx * 0.1 + (Math.random() - 0.5) * 32,
      vy: -pr.vy * 0.1 - 12 + (Math.random() - 0.5) * 28,
      life: 0.2,
      maxLife: 0.2,
      color: Math.random() < 0.5 ? '#ff7b2e' : '#ffe07d',
      size: 2.8
    });
  }

  // Конец полёта — взрыв в точке приземления
  if (pr.life <= 0) {
    projectiles.splice(idx, 1);
    detonateWaxiddBomb(pr, null);
    return;
  }

  // Столкновение со стенами / колоннами
  for (const rect of OBSTACLES) {
    if (pointInRect(pr.x, pr.y, rect, pr.radius * 0.6)) {
      projectiles.splice(idx, 1);
      detonateWaxiddBomb(pr, null);
      return;
    }
  }

  // Столкновение со стеной магмы
  const owner = findWaxiddOwner(pr.ownerId, pr.team, pr.ownerName, pr.x, pr.y);
  for (const mw of magmaWalls) {
    const mwOwner = { id: mw.ownerId, isPlayer: mw.ownerIsPlayer, team: mw.team };
    if (pr.ownerId === mw.ownerId || isFriendly(mwOwner, owner)) continue;
    const dMw = dist(mw.x, mw.y, pr.x, pr.y);
    const aMw = Math.atan2(pr.y - mw.y, pr.x - mw.x);
    if (Math.abs(dMw - mw.radius) <= mw.thickness * 0.6 + pr.radius && Math.abs(angleDiff(mw.angle, aMw)) <= mw.halfArc + 0.08) {
      projectiles.splice(idx, 1);
      detonateWaxiddBomb(pr, null);
      return;
    }
  }

  // Попадание по тотемам Колосса
  if (pr.ownerIsPlayer) {
    for (const tot of colossusTotems) {
      if (tot.hp > 0 && dist(pr.x, pr.y, tot.x, tot.y) <= pr.radius + tot.radius + 4) {
        hitColossusTotem(tot, owner);
        projectiles.splice(idx, 1);
        detonateWaxiddBomb(pr, null);
        return;
      }
    }
  }

  // Попадание по теневым клонам
  for (const cl of archerClones) {
    if (cl.hp <= 0 || cl.life <= 0 || cl.ownerId === pr.ownerId) continue;
    const clOwner = { id: cl.ownerId, isPlayer: cl.ownerIsPlayer, team: cl.team };
    if (isFriendly(owner, clOwner)) continue;
    if (dist(pr.x, pr.y, cl.x, cl.y) <= pr.radius + cl.radius) {
      const cloneDmg = Math.max(1, Math.round(pr.damage * (typeof getPvpTierDmgMult === 'function' ? getPvpTierDmgMult(owner) : 1.0)));
      cl.hp = Math.max(0, cl.hp - cloneDmg);
      projectiles.splice(idx, 1);
      detonateWaxiddBomb(pr, null);
      return;
    }
  }

  // Прямое попадание по врагам
  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(owner, cand)) continue;
    if (dist(pr.x, pr.y, cand.x, cand.y) <= pr.radius + cand.radius) {
      projectiles.splice(idx, 1);
      detonateWaxiddBomb(pr, cand);
      return;
    }
  }
}

// ============================================================================
// ПКМ — НЕВИДИМАЯ МИНА (КЛИК) И БОМБА-ЛИПУЧКА (УДЕРЖАНИЕ >= 0.35с)
// ============================================================================
function tryWaxiddAltStart(p, inp) {
  if (!isWaxidd(p) || p.state === 'dead') return false;
  if (p.state === 'waxidd_jump' || p.state === 'waxidd_ult_cast') return true;

  // Если ПКМ не удерживается (бот или мгновенный вызов) — сразу ставим мину
  if (!inp || !inp.block) {
    plantWaxiddMine(p, inp ? inp.aim : p.angle);
    return true;
  }

  p.waxiddRmbHolding = true;
  p.waxiddRmbHold = 0;
  return true;
}

function plantWaxiddMine(p, aimAngle) {
  if (!isWaxidd(p) || p.state === 'dead') return false;
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `МИНА КД: ${p.rmbCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return false;
  }
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(10, WAXIDD_CFG.mineStamina)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return false;
  }

  spendStamina(p, WAXIDD_CFG.mineStamina);
  const cdMult = typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0;
  p.rmbCooldown = WAXIDD_CFG.mineCd * cdMult;

  const ang = typeof aimAngle === 'number' ? aimAngle : p.angle;
  let mx = clamp(p.x + Math.cos(ang) * 24, TILE + 22, WORLD_W - TILE - 22);
  let my = clamp(p.y + Math.sin(ang) * 24, TILE + 22, WORLD_H - TILE - 22);
  // Если точка попала в колонну — ставим прямо под ногами
  for (const rect of OBSTACLES) {
    if (pointInRect(mx, my, rect, 10)) {
      mx = p.x;
      my = p.y;
      break;
    }
  }

  // Максимум 4 мины на одного Waxidd; 5-я бесшумно удаляет самую старую
  const myMines = waxiddMines.filter((m) => m && m.ownerId === p.id);
  if (myMines.length >= WAXIDD_CFG.mineMaxCount) {
    const oldest = myMines[0];
    const oldIdx = waxiddMines.indexOf(oldest);
    if (oldIdx !== -1) waxiddMines.splice(oldIdx, 1);
  }

  waxiddSeqId++;
  waxiddMines.push({
    id: `wxm_${waxiddSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    team: p.team || p.id,
    x: mx,
    y: my,
    armTimer: WAXIDD_CFG.mineArmTime,
    armed: false,
    triggered: false,
    triggerTimer: WAXIDD_CFG.mineTriggerTime,
    radius: WAXIDD_CFG.mineBlastRadius,
    triggerRadius: WAXIDD_CFG.mineTriggerRadius,
    dmgPve: WAXIDD_CFG.mineDmgPve,
    dmgPvp: WAXIDD_CFG.mineDmgPvp,
    chainBonus: 0
  });

  // КРИТИЧНО: никаких видимых частиц/кругов/текста установки для врагов! Только звук щелчка!
  emitSfx('minePlant');
  return true;
}

function triggerWaxiddChainReaction(ownerId, originX, originY, sourceChainBonus = 0) {
  const nextBonus = Math.min(WAXIDD_CFG.chainMaxBonus, sourceChainBonus + WAXIDD_CFG.chainStepBonus);
  for (const other of waxiddMines) {
    if (!other || other.ownerId !== ownerId || !other.armed || other.triggered) continue;
    if (dist(originX, originY, other.x, other.y) <= WAXIDD_CFG.chainRadius) {
      other.triggered = true;
      other.triggerTimer = Math.min(other.triggerTimer || WAXIDD_CFG.chainDelay, WAXIDD_CFG.chainDelay);
      other.chainBonus = Math.max(other.chainBonus || 0, nextBonus);
      emitSfx('mineBeep');
    }
  }
}

function detonateWaxiddMine(mine, dmgMult = 1.0) {
  const owner = findWaxiddOwner(mine.ownerId, mine.team, mine.ownerName, mine.x, mine.y);
  const baseDmg = gameMode === 'pvp' ? mine.dmgPvp : mine.dmgPve;
  const totalMult = Math.max(1.0, dmgMult) * (1 + (mine.chainBonus || 0));
  const finalRawDmg = Math.round(baseDmg * totalMult);
  const rad = mine.radius || WAXIDD_CFG.mineBlastRadius;

  emitFireRing(mine.x, mine.y, rad, 0.36);
  emitImpactCrater(mine.x, mine.y, 46, 'fire');
  emitDebris(mine.x, mine.y, 8, '#5a4e46', 75, 220, 3.6);
  emitSfx('mineBlast');
  emitShake(7.8, 0.22);
  emitParticles(mine.x, mine.y, '#ff5924', 24, 65, 270, 0.22, 0.52, 4.0);
  emitParticles(mine.x, mine.y, '#ffd166', 14, 40, 190, 0.18, 0.38, 3.0);

  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === mine.ownerId || cand.state === 'dead') continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(mine.x, mine.y, cand.x, cand.y);
    if (d > rad + cand.radius) continue;

    // Если враг в i-frames переката — увернулся!
    if (cand.invulnTimer > 0) continue;

    const dealt = applyWaxiddEffectDamage(owner, cand, finalRawDmg, {
      dmgType: 'ranged',
      dmgCategory: 'blade',
      isHeavyOrSkill: true,
      isMine: true
    });
    if (dealt > 0) {
      const pushA = d > 1 ? Math.atan2(cand.y - mine.y, cand.x - mine.x) : 0;
      const kbMult = cand.isBoss ? 0.32 : 1.0;
      cand.vx += Math.cos(pushA) * 260 * kbMult;
      cand.vy += Math.sin(pushA) * 260 * kbMult;
      cand.armorPierceTimer = Math.max(cand.armorPierceTimer || 0, WAXIDD_CFG.mineArmorPierceDur);
      emitText(cand.x, cand.y - 34, `-${dealt} МИНА!`, '#ff4d3d', 1.12);
    }
  }

  // Пассивка «Цепная реакция»
  triggerWaxiddChainReaction(mine.ownerId, mine.x, mine.y, mine.chainBonus || 0);
}

function throwWaxiddSticky(p, aimAngle) {
  if (!isWaxidd(p) || p.state === 'dead') return false;
  if ((p.waxiddStickyCd || 0) > 0) {
    emitText(p.x, p.y - 28, `ЛИПУЧКА КД: ${p.waxiddStickyCd.toFixed(1)}с`, '#d48b63', 0.84);
    return false;
  }
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, WAXIDD_CFG.stickyStamina)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return false;
  }

  spendStamina(p, WAXIDD_CFG.stickyStamina);
  const cdMult = typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0;
  p.waxiddStickyCd = WAXIDD_CFG.stickyCd * cdMult;

  const ang = typeof aimAngle === 'number' ? aimAngle : p.angle;
  const sx = p.x + Math.cos(ang) * (p.radius + 10);
  const sy = p.y + Math.sin(ang) * (p.radius + 10);
  waxiddSeqId++;
  waxiddStickies.push({
    id: `wxs_${waxiddSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    team: p.team || p.id,
    x: sx,
    y: sy,
    targetId: '',
    vx: Math.cos(ang) * WAXIDD_CFG.stickySpeed,
    vy: Math.sin(ang) * WAXIDD_CFG.stickySpeed,
    flightLeft: WAXIDD_CFG.stickyRange / WAXIDD_CFG.stickySpeed,
    stuck: false,
    landed: false,
    fuseTimer: WAXIDD_CFG.stickyFuseGround,
    radius: WAXIDD_CFG.stickyBlastRadius,
    dmgPve: WAXIDD_CFG.stickyDmgPve,
    dmgPvp: WAXIDD_CFG.stickyDmgPvp
  });

  emitSfx('bow');
  emitParticles(sx, sy, '#ff9f43', 6, 25, 110, 0.14, 0.28, 2.5);
  return true;
}

function detonateWaxiddSticky(st) {
  const owner = findWaxiddOwner(st.ownerId, st.team, st.ownerName, st.x, st.y);
  const dmg = gameMode === 'pvp' ? st.dmgPvp : st.dmgPve;
  const rad = st.radius || WAXIDD_CFG.stickyBlastRadius;

  emitFireRing(st.x, st.y, rad, 0.34);
  emitImpactCrater(st.x, st.y, 42, 'fire');
  emitSfx('mineBlast');
  emitShake(7.0, 0.2);
  emitParticles(st.x, st.y, '#ff7f2a', 22, 55, 250, 0.2, 0.48, 3.8);
  emitParticles(st.x, st.y, '#ffe066', 12, 35, 175, 0.16, 0.34, 2.8);

  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === st.ownerId || cand.state === 'dead') continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(st.x, st.y, cand.x, cand.y);
    if (d > rad + cand.radius) continue;
    if (cand.invulnTimer > 0) continue;

    const dealt = applyWaxiddEffectDamage(owner, cand, dmg, {
      dmgType: 'ranged',
      dmgCategory: 'blade',
      isHeavyOrSkill: true
    });
    if (dealt > 0) {
      const pushA = d > 1 ? Math.atan2(cand.y - st.y, cand.x - st.x) : 0;
      const kbMult = cand.isBoss ? 0.3 : 0.95;
      cand.vx += Math.cos(pushA) * 210 * kbMult;
      cand.vy += Math.sin(pushA) * 210 * kbMult;
      emitText(cand.x, cand.y - 32, `-${dealt} ЛИПУЧКА!`, '#ff9f43', 1.08);
    }
  }
}

// ============================================================================
// E — «ВЗРЫВНОЙ ПРЫЖОК!» (BLAST OFF!)
// ============================================================================
function tryWaxiddSkill(p, aimAngle, inp) {
  if (!isWaxidd(p) || p.state === 'dead') return false;
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return true;
  }
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, WAXIDD_CFG.jumpStamina)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  spendStamina(p, WAXIDD_CFG.jumpStamina);
  const cdMult = typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0;
  p.skillCooldown = WAXIDD_CFG.jumpCd * cdMult;

  const ang = typeof aimAngle === 'number' ? aimAngle : p.angle;
  const reqDist = inp && typeof inp.aimDist === 'number' && inp.aimDist > 10 ? inp.aimDist : 250;
  const jumpDist = clamp(reqDist, WAXIDD_CFG.jumpMinRange, WAXIDD_CFG.jumpMaxRange);
  const rawTx = p.x + Math.cos(ang) * jumpDist;
  const rawTy = p.y + Math.sin(ang) * jumpDist;
  const landing = resolveWaxiddLandingPos(rawTx, rawTy, p.radius, p.x, p.y);
  const tx = landing.x;
  const ty = landing.y;

  p.waxiddRmbHolding = false;
  p.waxiddRmbHold = 0;
  p.blocking = false;
  p.angle = ang;
  p.state = 'waxidd_jump';
  p.stateTimer = 0;
  p.stateDuration = WAXIDD_CFG.jumpDuration;
  p.waxiddJumpStartX = p.x;
  p.waxiddJumpStartY = p.y;
  p.waxiddJumpTargetX = tx;
  p.waxiddJumpTargetY = ty;
  p.waxiddJumpDur = WAXIDD_CFG.jumpDuration;
  p.waxiddJumpElapsed = 0;
  p.waxiddJumpZ = 4;
  p.invulnTimer = Math.max(p.invulnTimer || 0, WAXIDD_CFG.jumpDuration);

  emitSfx('fireball');
  emitParticles(p.x, p.y, '#ff6829', 16, 45, 195, 0.18, 0.42, 3.4);
  emitText(p.x, p.y - 42, 'ВЗРЫВНОЙ ПРЫЖОК!', '#ff7b2e', 1.15);
  return true;
}

function landWaxiddBlastOff(p) {
  p.waxiddJumpZ = 0;
  p.vx = 0;
  p.vy = 0;
  const safePos = resolveWaxiddLandingPos(p.x, p.y, p.radius, p.waxiddJumpStartX, p.waxiddJumpStartY);
  p.x = safePos.x;
  p.y = safePos.y;

  // Цена: 16% от текущего ОЗ (минимум остаётся 1 ОЗ, не убивает себя!)
  if (!isDevGodModeFor(p) && p.hp > 1) {
    const selfDmg = Math.max(1, Math.floor(p.hp * WAXIDD_CFG.jumpSelfHpRatio));
    p.hp = Math.max(1, p.hp - selfDmg);
    emitText(p.x, p.y - 24, `-${selfDmg} ОТДАЧА`, '#ff9b7a', 0.88);
  }

  const rad = WAXIDD_CFG.jumpBlastRadius;
  const rawDmg = gameMode === 'pvp' ? WAXIDD_CFG.jumpDmgPvp : WAXIDD_CFG.jumpDmgPve;

  emitFireRing(p.x, p.y, rad, 0.44);
  emitFireRing(p.x, p.y, rad * 0.55, 0.3);
  emitImpactCrater(p.x, p.y, 68, 'fire');
  emitDebris(p.x, p.y, 14, '#5e5047', 95, 290, 4.4);
  emitSfx('mineBlast');
  emitHitstop(0.065);
  emitShake(11, 0.32);
  emitParticles(p.x, p.y, '#ff4524', 34, 80, 320, 0.25, 0.62, 4.4);
  emitParticles(p.x, p.y, '#ffd166', 18, 50, 220, 0.2, 0.46, 3.2);
  emitText(p.x, p.y - 52, 'БАБАХ!', '#ff5924', 1.32);

  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === p.id || cand.state === 'dead') continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(p.x, p.y, cand.x, cand.y);
    if (d > rad + cand.radius) continue;
    if (cand.invulnTimer > 0) continue;

    // СБИТИЕ КАСТА (включая каст Территорий и ульт!)
    let interrupted = false;
    if ((cand.jjkDomCastTimer || 0) > 0) {
      cand.jjkDomCastTimer = 0;
      cand.jjkDomCastMax = 0;
      cand.jjkDomCastKind = '';
      interrupted = true;
    }
    if ((cand.superCastTimer || 0) > 0) {
      cand.superCastTimer = 0;
      cand.superCastMax = 0;
      cand.superCastKind = '';
      interrupted = true;
    }

    const dealt = applyWaxiddEffectDamage(p, cand, rawDmg, {
      dmgType: 'melee',
      dmgCategory: 'blade',
      isHeavyOrSkill: true
    });
    if (dealt > 0 || interrupted) {
      const pushA = d > 1 ? Math.atan2(cand.y - p.y, cand.x - p.x) : p.angle;
      const kbMult = cand.isBoss ? 0.35 : 1.05;
      cand.vx += Math.cos(pushA) * 350 * kbMult;
      cand.vy += Math.sin(pushA) * 350 * kbMult;
      if (!cand.isBoss && cand.state !== 'dead') {
        cand.state = 'stagger';
        cand.stateTimer = 0;
        cand.stateDuration = WAXIDD_CFG.jumpStaggerDur;
        cand.blocking = false;
      }
      emitText(
        cand.x,
        cand.y - 38,
        interrupted ? `-${dealt} КАСТ СБИТ!` : `-${dealt}`,
        interrupted ? '#ffd166' : '#ff5924',
        interrupted ? 1.18 : 1.1
      );
    }
  }

  // Пассивка «Цепная реакция»
  triggerWaxiddChainReaction(p.id, p.x, p.y, 0);

  p.state = 'recovery';
  p.stateTimer = 0;
  p.stateDuration = 0.24;
}

// ============================================================================
// R — УЛЬТА «КРОВАВАЯ БОМБАРДИРОВКА» (7 КРАСНЫХ ШИПАСТЫХ БОМБ С НЕБА)
// ============================================================================
function tryWaxiddBarrage(p, inp) {
  if (!isWaxidd(p) || p.state === 'dead') return false;
  if ((p.superSkillCd || 0) > 0 && !isDevInfSkillsFor(p)) {
    emitText(p.x, p.y - 32, `БОМБЁЖКА КД: ${p.superSkillCd.toFixed(1)}с`, '#f87171', 0.9);
    return true;
  }
  if (p.state === 'waxidd_jump' || p.state === 'waxidd_ult_cast') return true;

  const cdMult = typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0;
  p.superSkillCd = isDevInfSkillsFor(p) ? 0 : WAXIDD_CFG.ultCd * cdMult;
  p.waxiddRmbHolding = false;
  p.waxiddRmbHold = 0;
  p.state = 'waxidd_ult_cast';
  p.stateTimer = 0;
  p.stateDuration = WAXIDD_CFG.ultCastDur;
  p.vx *= 0.2;
  p.vy *= 0.2;

  const aim = inp && typeof inp.aim === 'number' ? inp.aim : p.angle;
  const aimDist = inp && typeof inp.aimDist === 'number' && inp.aimDist > 10 ? clamp(inp.aimDist, 60, 320) : 200;
  const cursorX = clamp(p.x + Math.cos(aim) * aimDist, TILE + 48, WORLD_W - TILE - 48);
  const cursorY = clamp(p.y + Math.sin(aim) * aimDist, TILE + 48, WORLD_H - TILE - 48);

  // Живые враги на арене
  const liveHostiles = [...players, ...enemies].filter(
    (c) => c && c.id !== p.id && c.state !== 'dead' && !isFriendly(p, c)
  );

  waxiddUltSeqId++;
  const ultId = waxiddUltSeqId;
  const total = WAXIDD_CFG.ultBombCount; // 7 бомб
  const targetedCount = liveHostiles.length > 0 ? 5 : 0;

  for (let i = 0; i < total; i++) {
    let tx;
    let ty;
    let trackTargetId = '';
    let trackSpreadAng = 0;
    let trackSpreadR = 0;
    if (i < targetedCount && liveHostiles.length > 0) {
      const host = liveHostiles[i % liveHostiles.length];
      trackTargetId = host.id;
      trackSpreadAng = (i * 2.17 + Math.random() * 1.4) % TAU;
      trackSpreadR = 6 + Math.random() * 22; // плотный разброс 6–28 px прямо на цель
      tx = clamp(host.x + Math.cos(trackSpreadAng) * trackSpreadR, TILE + 40, WORLD_W - TILE - 40);
      ty = clamp(host.y + Math.sin(trackSpreadAng) * trackSpreadR, TILE + 40, WORLD_H - TILE - 40);
    } else {
      const anchor = liveHostiles.length > 0 && i % 2 === 0 ? liveHostiles[i % liveHostiles.length] : { x: cursorX, y: cursorY };
      const spreadAng = (i * 1.57 + Math.random() * 1.2) % TAU;
      const spreadR = 25 + Math.random() * 65;
      tx = clamp(anchor.x + Math.cos(spreadAng) * spreadR, TILE + 40, WORLD_W - TILE - 40);
      ty = clamp(anchor.y + Math.sin(spreadAng) * spreadR, TILE + 40, WORLD_H - TILE - 40);
    }

    const frac = total > 1 ? i / (total - 1) : 0;
    const delay = WAXIDD_CFG.ultCastDur + frac * WAXIDD_CFG.ultSpanDur;
    waxiddSeqId++;
    waxiddBarrages.push({
      id: `wxb_${waxiddSeqId}`,
      ultId,
      ownerId: p.id,
      ownerName: p.name,
      team: p.team || p.id,
      x: tx,
      y: ty,
      targetX: tx,
      targetY: ty,
      trackTargetId,
      trackSpreadAng,
      trackSpreadR,
      z: WAXIDD_CFG.ultStartZ,
      vz: WAXIDD_CFG.ultStartZ / WAXIDD_CFG.ultFallDur,
      radius: WAXIDD_CFG.ultBlastRadius,
      delay,
      fallDur: WAXIDD_CFG.ultFallDur,
      whistled: false,
      fallen: false,
      dmgPve: WAXIDD_CFG.ultDmgPve,
      dmgPvp: WAXIDD_CFG.ultDmgPvp
    });
  }

  emitSfx('bossRoar');
  emitSfx('fireball');
  emitShake(6.5, 0.24);
  emitParticles(p.x, p.y - 12, '#ff2e4c', 22, 40, 210, 0.25, 0.65, 3.6);
  emitText(p.x, p.y - 52, 'КРОВАВАЯ БОМБАРДИРОВКА!', '#ff3344', 1.28);
  emitLog(`${p.name} запускает сигнальную ракету — «Кровавая Бомбардировка»!`, 'gold');
  return true;
}

function detonateWaxiddBarrageBomb(b) {
  const owner = findWaxiddOwner(b.ownerId, b.team, b.ownerName, b.targetX, b.targetY);
  const dmg = gameMode === 'pvp' ? b.dmgPvp : b.dmgPve;
  const rad = b.radius || WAXIDD_CFG.ultBlastRadius;

  emitFireRing(b.targetX, b.targetY, rad, 0.34, 'crimson');
  emitImpactCrater(b.targetX, b.targetY, 44, 'fire');
  emitDebris(b.targetX, b.targetY, 7, '#4a2426', 65, 200, 3.5);
  emitSfx('mineBlast');
  emitShake(6.5, 0.18);
  emitParticles(b.targetX, b.targetY, '#dc2626', 22, 55, 250, 0.2, 0.48, 4.0);
  emitParticles(b.targetX, b.targetY, '#ff9248', 10, 35, 165, 0.16, 0.34, 2.8);

  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === b.ownerId || cand.state === 'dead') continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(b.targetX, b.targetY, cand.x, cand.y);
    if (d > rad + cand.radius) continue;
    if (cand.invulnTimer > 0) continue;

    const dealt = applyWaxiddEffectDamage(owner, cand, dmg, {
      dmgType: 'ranged',
      dmgCategory: 'blade',
      isHeavyOrSkill: true,
      ultId: b.ultId
    });
    if (dealt > 0) {
      const pushA = d > 1 ? Math.atan2(cand.y - b.targetY, cand.x - b.targetX) : 0;
      const kbMult = cand.isBoss ? 0.25 : 0.85;
      cand.vx += Math.cos(pushA) * 185 * kbMult;
      cand.vy += Math.sin(pushA) * 185 * kbMult;
      emitText(cand.x, cand.y - 30, `-${dealt}`, '#ff425e', 1.04);
    }
  }
}

// ============================================================================
// ПАССИВКА «ПОСЛЕДНИЙ САЛЮТ» (ОТЛОЖЕННЫЙ ВЗРЫВ ПРИ СМЕРТИ)
// ============================================================================
function onWaxiddDeath(victim) {
  if (!isWaxidd(victim)) return;
  waxiddSeqId++;
  waxiddSalutes.push({
    id: `wxf_${waxiddSeqId}`,
    ownerId: victim.id,
    ownerName: victim.name,
    team: victim.team || victim.id,
    x: victim.x,
    y: victim.y,
    timer: WAXIDD_CFG.saluteDelay,
    maxTimer: WAXIDD_CFG.saluteDelay,
    radius: WAXIDD_CFG.saluteRadius,
    dmgPve: WAXIDD_CFG.saluteDmgPve,
    dmgPvp: WAXIDD_CFG.saluteDmgPvp
  });
  emitSfx('mineBeep');
  emitText(victim.x, victim.y - 38, 'ПОСЛЕДНИЙ САЛЮТ!', '#ff6829', 1.18);
  emitLog(`${victim.name} поджигает пороховую бочку — «Последний салют»!`, 'gold');
}

function detonateWaxiddSalute(sal) {
  const owner = findWaxiddOwner(sal.ownerId, sal.team, sal.ownerName, sal.x, sal.y);
  const dmg = gameMode === 'pvp' ? sal.dmgPvp : sal.dmgPve;
  const rad = sal.radius || WAXIDD_CFG.saluteRadius;

  emitFireRing(sal.x, sal.y, rad, 0.42);
  emitImpactCrater(sal.x, sal.y, 62, 'fire');
  emitDebris(sal.x, sal.y, 12, '#5a4e46', 90, 270, 4.2);
  emitSfx('mineBlast');
  emitShake(10, 0.28);
  emitParticles(sal.x, sal.y, '#ff5924', 30, 75, 310, 0.24, 0.58, 4.4);
  emitParticles(sal.x, sal.y, '#ffd166', 16, 45, 210, 0.18, 0.42, 3.2);

  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === sal.ownerId || cand.state === 'dead') continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(sal.x, sal.y, cand.x, cand.y);
    if (d > rad + cand.radius) continue;
    if (cand.invulnTimer > 0) continue;

    const dealt = applyWaxiddEffectDamage(owner, cand, dmg, {
      dmgType: 'ranged',
      dmgCategory: 'blade',
      isHeavyOrSkill: true
    });
    if (dealt > 0) {
      const pushA = d > 1 ? Math.atan2(cand.y - sal.y, cand.x - sal.x) : 0;
      const kbMult = cand.isBoss ? 0.35 : 1.0;
      cand.vx += Math.cos(pushA) * 310 * kbMult;
      cand.vy += Math.sin(pushA) * 310 * kbMult;
      emitText(cand.x, cand.y - 34, `-${dealt} САЛЮТ!`, '#ff6829', 1.15);
    }
  }
}

// ============================================================================
// ОБНОВЛЕНИЕ СОСТОЯНИЯ WAXIDD И ЕГО МИРОВЫХ ОБЪЕКТОВ
// ============================================================================
function updateWaxiddPreState(p, inp, dt) {
  if (!p) return;
  if ((p.waxiddStickySlowTimer || 0) > 0) {
    p.waxiddStickySlowTimer = Math.max(0, p.waxiddStickySlowTimer - dt);
  }
  if (!isWaxidd(p)) return;

  if ((p.waxiddStickyCd || 0) > 0) {
    p.waxiddStickyCd = Math.max(0, p.waxiddStickyCd - dt);
  }
  if (isDevInfSkillsFor(p)) {
    p.waxiddStickyCd = 0;
  }

  // Обработка удержания ПКМ: < 0.35с при отпускании -> Невидимая мина; >= 0.35с -> Бомба-липучка
  if (p.waxiddRmbHolding) {
    if (p.state === 'dead' || p.state === 'stagger' || p.state === 'waxidd_jump' || p.state === 'waxidd_ult_cast') {
      p.waxiddRmbHolding = false;
      p.waxiddRmbHold = 0;
      return;
    }
    if (inp && inp.block) {
      p.waxiddRmbHold = (p.waxiddRmbHold || 0) + dt;
      if (p.waxiddRmbHold >= WAXIDD_CFG.rmbHoldThreshold) {
        p.waxiddRmbHolding = false;
        p.waxiddRmbHold = 0;
        throwWaxiddSticky(p, inp.aim);
      }
    } else {
      p.waxiddRmbHolding = false;
      p.waxiddRmbHold = 0;
      plantWaxiddMine(p, inp ? inp.aim : p.angle);
    }
  }
}

function updateWaxiddCustomState(p, inp, ix, iy, dt) {
  if (!isWaxidd(p)) return false;

  if (p.state === 'waxidd_jump') {
    p.waxiddJumpElapsed = (p.waxiddJumpElapsed || 0) + dt;
    const dur = Math.max(0.05, p.waxiddJumpDur || WAXIDD_CFG.jumpDuration);
    const t = clamp(p.waxiddJumpElapsed / dur, 0, 1);
    p.x = lerp(p.waxiddJumpStartX, p.waxiddJumpTargetX, t);
    p.y = lerp(p.waxiddJumpStartY, p.waxiddJumpTargetY, t);
    p.waxiddJumpZ = Math.sin(t * PI) * WAXIDD_CFG.jumpArcHeight;
    p.vx = 0;
    p.vy = 0;

    if (Math.random() < 20 * dt) {
      emitParticles(p.x, p.y - p.waxiddJumpZ * 0.5, Math.random() < 0.5 ? '#ff6829' : '#ffd166', 1, 18, 85, 0.14, 0.32, 3.0);
    }

    if (t >= 1) {
      landWaxiddBlastOff(p);
    }
    return true;
  }

  if (p.state === 'waxidd_ult_cast') {
    p.vx *= Math.pow(0.05, dt);
    p.vy *= Math.pow(0.05, dt);
    if (p.stateTimer >= p.stateDuration) {
      p.state = 'idle';
      p.stateTimer = 0;
    }
    return true;
  }

  return false;
}

function updateWaxiddWorld(dt) {
  // 1. Обновление установленных мин
  for (let i = waxiddMines.length - 1; i >= 0; i--) {
    const m = waxiddMines[i];
    if (!m) {
      waxiddMines.splice(i, 1);
      continue;
    }
    if (!m.armed) {
      m.armTimer -= dt;
      if (m.armTimer <= 0) {
        m.armTimer = 0;
        m.armed = true;
      }
      continue;
    }

    if (!m.triggered) {
      const owner = findWaxiddOwner(m.ownerId, m.team, m.ownerName, m.x, m.y);
      for (const cand of [...players, ...enemies]) {
        if (!cand || cand.id === m.ownerId || cand.state === 'dead') continue;
        if (isFriendly(owner, cand)) continue;
        if (dist(m.x, m.y, cand.x, cand.y) <= m.triggerRadius + cand.radius * 0.5) {
          m.triggered = true;
          m.triggerTimer = WAXIDD_CFG.mineTriggerTime;
          emitSfx('mineBeep');
          break;
        }
      }
    } else {
      m.triggerTimer -= dt;
      if (m.triggerTimer <= 0) {
        waxiddMines.splice(i, 1);
        detonateWaxiddMine(m, 1.0);
      }
    }
  }

  // 2. Обновление бомб-липучек
  for (let i = waxiddStickies.length - 1; i >= 0; i--) {
    const st = waxiddStickies[i];
    if (!st) {
      waxiddStickies.splice(i, 1);
      continue;
    }

    if (st.stuck) {
      const tgt =
        players.find((pl) => pl && pl.id === st.targetId) ||
        enemies.find((en) => en && en.id === st.targetId);
      if (tgt && tgt.state !== 'dead' && Number.isFinite(tgt.x) && Number.isFinite(tgt.y)) {
        st.x = clamp(tgt.x, TILE + 18, WORLD_W - TILE - 18);
        st.y = clamp(tgt.y, TILE + 18, WORLD_H - TILE - 18);
        tgt.waxiddStickySlowTimer = Math.max(tgt.waxiddStickySlowTimer || 0, 0.25);
      } else {
        // Цель погибла или исчезла — липучка отваливается на землю и догорает
        st.stuck = false;
        st.landed = true;
        st.targetId = '';
        st.x = clamp(Number.isFinite(st.x) ? st.x : WORLD_W * 0.5, TILE + 18, WORLD_W - TILE - 18);
        st.y = clamp(Number.isFinite(st.y) ? st.y : WORLD_H * 0.5, TILE + 18, WORLD_H - TILE - 18);
      }
      st.fuseTimer -= dt;
      if (st.fuseTimer <= 0) {
        waxiddStickies.splice(i, 1);
        detonateWaxiddSticky(st);
      }
      continue;
    }

    if (st.landed) {
      st.fuseTimer -= dt;
      if (st.fuseTimer <= 0) {
        waxiddStickies.splice(i, 1);
        detonateWaxiddSticky(st);
      }
      continue;
    }

    // Полёт липучки
    st.flightLeft -= dt;
    st.x += st.vx * dt;
    st.y += st.vy * dt;

    let hitWall = false;
    for (const rect of OBSTACLES) {
      if (pointInRect(st.x, st.y, rect, WAXIDD_CFG.stickyRadius * 0.6)) {
        hitWall = true;
        break;
      }
    }
    if (hitWall || st.flightLeft <= 0) {
      st.landed = true;
      st.vx = 0;
      st.vy = 0;
      st.x = clamp(st.x, TILE + 18, WORLD_W - TILE - 18);
      st.y = clamp(st.y, TILE + 18, WORLD_H - TILE - 18);
      st.fuseTimer = WAXIDD_CFG.stickyFuseGround;
      emitSfx('minePlant');
      continue;
    }

    const owner = findWaxiddOwner(st.ownerId, st.team, st.ownerName, st.x, st.y);
    for (const cand of [...players, ...enemies]) {
      if (!cand || cand.id === st.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
      if (isFriendly(owner, cand)) continue;
      if (dist(st.x, st.y, cand.x, cand.y) <= WAXIDD_CFG.stickyRadius + cand.radius) {
        st.stuck = true;
        st.targetId = cand.id;
        st.vx = 0;
        st.vy = 0;
        st.x = cand.x;
        st.y = cand.y;
        st.fuseTimer = WAXIDD_CFG.stickyFuseStuck;
        cand.waxiddStickySlowTimer = Math.max(cand.waxiddStickySlowTimer || 0, WAXIDD_CFG.stickyFuseStuck);
        emitSfx('minePlant');
        emitText(cand.x, cand.y - 36, 'ЛИПУЧКА! -35% СК.', '#ff9f43', 0.98);
        break;
      }
    }
  }

  // 3. Обновление падающих красных шипастых бомб ульты R
  for (let i = waxiddBarrages.length - 1; i >= 0; i--) {
    const b = waxiddBarrages[i];
    if (!b) {
      waxiddBarrages.splice(i, 1);
      continue;
    }
    if (b.delay > 0) {
      b.delay -= dt;
      continue;
    }
    if (!b.whistled) {
      b.whistled = true;
      // Перенацеливаем прицельную бомбу прямо на текущую позицию цели + лёгкое упреждение в момент начала падения!
      if (b.trackTargetId) {
        const tgt =
          players.find((pl) => pl && pl.id === b.trackTargetId && pl.state !== 'dead') ||
          enemies.find((en) => en && en.id === b.trackTargetId && en.state !== 'dead');
        if (tgt) {
          const leadX = (tgt.vx || 0) * 0.16;
          const leadY = (tgt.vy || 0) * 0.16;
          const nx = clamp(tgt.x + leadX + Math.cos(b.trackSpreadAng || 0) * (b.trackSpreadR || 12), TILE + 40, WORLD_W - TILE - 40);
          const ny = clamp(tgt.y + leadY + Math.sin(b.trackSpreadAng || 0) * (b.trackSpreadR || 12), TILE + 40, WORLD_H - TILE - 40);
          b.x = nx;
          b.y = ny;
          b.targetX = nx;
          b.targetY = ny;
        }
      }
      emitSfx('bombWhistle');
    }
    b.z -= b.vz * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.fallen = true;
      waxiddBarrages.splice(i, 1);
      detonateWaxiddBarrageBomb(b);
    }
  }

  // 4. Обновление таймеров пассивки «Последний салют»
  for (let i = waxiddSalutes.length - 1; i >= 0; i--) {
    const sal = waxiddSalutes[i];
    if (!sal) {
      waxiddSalutes.splice(i, 1);
      continue;
    }
    sal.timer -= dt;
    if (sal.timer <= 0) {
      waxiddSalutes.splice(i, 1);
      detonateWaxiddSalute(sal);
    }
  }

  // Чистим трекер PvP-капа ульты от завершённых залпов
  if (waxiddUltDamageLedger.size > 0) {
    if (waxiddBarrages.length === 0) {
      waxiddUltDamageLedger.clear();
    } else {
      const activeUltIds = new Set(waxiddBarrages.map((b) => b && b.ultId));
      for (const uid of waxiddUltDamageLedger.keys()) {
        if (!activeUltIds.has(uid)) waxiddUltDamageLedger.delete(uid);
      }
    }
  }

  // Чистим истёкшие окна PvP-капа цепной детонации мин
  if (waxiddMinePvpLedger.size > 0) {
    const now = typeof gameTime === 'number' ? gameTime : 0;
    for (const [tid, rec] of waxiddMinePvpLedger.entries()) {
      if (!rec || now - rec.startTime >= WAXIDD_CFG.minePvpBurstWindow || now < rec.startTime) {
        waxiddMinePvpLedger.delete(tid);
      }
    }
  }
}
