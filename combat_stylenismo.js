'use strict';
// БОЕВАЯ ЛОГИКА ГЕРОЯ «STYLENISMO» (stylenismo) — СЕКРЕТНАЯ ГРУППА «СВОИ ГЕРОИ» (КОД 777)
// Повелитель Гравитации: Гравитационный Залп, Грави-Толчок / Пресс, Дуга Искажения (рисование мышкой), Сжатие Пространства и Горизонт Событий.

const STYLENISMO_CFG = {
  // ЛКМ — «Гравитационный Залп»
  lmbSpeed: 560,
  lmbRadius: 10,
  lmbEmpRadius: 14,
  lmbRange: 440,
  lmbDmgPve: 22,
  lmbDmgPvp: 18,
  lmbEmpDmgPve: 28,
  lmbEmpDmgPvp: 23,
  lmbStamina: 14,
  lmbRecovery: 0.4,
  lmbVortexRadius: 110,
  lmbVortexPull: 195,

  // ПКМ клик (< 0.32с) — «Грави-Толчок»
  rmbHoldThreshold: 0.32,
  pushCd: 4.5,
  pushStamina: 14,
  pushReach: 155,
  pushArc: 1.9,
  pushKnockback: 260,
  pushDmgPve: 18,
  pushDmgPvp: 14,

  // ПКМ удержание (>= 0.32с, до 1.8с) — «Гравитационный Пресс»
  pressCd: 7.0,
  pressStamina: 16,
  pressMaxDur: 1.8,
  pressMaxRange: 360,
  pressRadius: 74,
  pressTickInterval: 0.3,
  pressDmgPve: 11,
  pressDmgPvp: 8,
  pressSelfSpeedMult: 0.7, // -30% скорости у Stylenismo
  pressEnemySpeedMult: 0.55, // -45% скорости у врагов

  // E — «Дуга Искажения» (рисование мышкой)
  arcCd: 13.0,
  arcStamina: 20,
  arcMaxDrawTime: 0.75,
  arcSelfSpeedMult: 0.75, // -25% скорости во время рисования
  arcMinDistFromOwner: 52,
  arcPointStep: 16,
  arcMaxLength: 220,
  arcMinDrawLength: 35,
  arcAutoLength: 180,
  arcAutoDist: 115,
  arcLife: 4.5,
  arcMaxCount: 2,
  arcPushDist: 34,
  arcPushCd: 0.28,
  arcProjSlowMult: 0.45, // замедление вражеских снарядов на 55%

  // R — Ульта «Сжатие Пространства»
  ultCd: 55.0,
  ultCastDur: 0.45,
  ultRange: 560,
  ultPveMaxTargets: 3,
  ultStartHalfSize: 135,
  ultEndHalfSize: 22,
  ultDuration: 2.2,
  ultDodgeEscapeWindow: 1.1,
  ultInsideSpeedMult: 0.75, // -25% скорости внутри квадрата
  ultEscapeGrazePve: 15,
  ultEscapeGrazePvp: 12,
  ultPopDmgPve: 95,
  ultPopDmgPvp: 72,
  ultPopStagger: 0.9,

  // Пассивка — «Горизонт Событий»
  passiveHitsNeeded: 3,
  overloadDuration: 3.2,
  overloadSpeedMult: 0.85, // -15% скорости
  overloadDetDmgPve: 20,
  overloadDetDmgPvp: 14
};

// Синхронизируемые мировые массивы Stylenismo
let stylenismoArcs = [];
let stylenismoPresses = [];
let stylenismoCages = [];

let stylenismoSeqId = 0;

function isStylenismo(entity) {
  return !!(entity && entity.heroClass === 'stylenismo');
}

function isStylenismoProjectile(pr) {
  return !!(pr && pr.kind === 'grav_orb');
}

function clearStylenismoWorldState() {
  stylenismoArcs.length = 0;
  stylenismoPresses.length = 0;
  stylenismoCages.length = 0;
}

function getStylenismoSpeedMult(entity) {
  if (!entity) return 1.0;
  const selfMult = entity.gravPressActive ? STYLENISMO_CFG.pressSelfSpeedMult : 1.0;
  let debuffMult = 1.0;
  if ((entity._gravPressHardTimer || 0) > 0) {
    debuffMult *= STYLENISMO_CFG.pressEnemySpeedMult;
  } else if ((entity.gravPressSlowTimer || 0) > 0) {
    debuffMult *= (entity.gravUltSlowTimer || 0) > 0 ? STYLENISMO_CFG.ultInsideSpeedMult : STYLENISMO_CFG.pressEnemySpeedMult;
  } else if ((entity.gravUltSlowTimer || 0) > 0) {
    debuffMult *= STYLENISMO_CFG.ultInsideSpeedMult;
  }
  if ((entity.gravOverloadTimer || 0) > 0) {
    debuffMult *= STYLENISMO_CFG.overloadSpeedMult;
  }
  // Анти-заморозка: суммарное грави-замедление от врага не сильнее 55% (минимум 0.45 скорости)
  debuffMult = Math.max(0.45, debuffMult);
  return selfMult * debuffMult;
}

function findStylenismoOwner(ownerId, fallbackTeam, fallbackName, fallbackX, fallbackY) {
  const real =
    players.find((pl) => pl && pl.id === ownerId) ||
    enemies.find((en) => en && en.id === ownerId);
  if (real) return real;
  return {
    id: ownerId || 'stylenismo_proxy',
    name: fallbackName || 'Stylenismo',
    isPlayer: true,
    heroClass: 'stylenismo',
    team: fallbackTeam || ownerId || '',
    x: fallbackX || 0,
    y: fallbackY || 0
  };
}

function getStylenismoAimWorld(p, inp, maxDist = 400) {
  const ang = inp && typeof inp.aim === 'number' ? inp.aim : p.angle || 0;
  let rawX;
  let rawY;
  if (inp && typeof inp.aimX === 'number' && typeof inp.aimY === 'number') {
    rawX = inp.aimX;
    rawY = inp.aimY;
  } else {
    const d = inp && typeof inp.aimDist === 'number' ? clamp(inp.aimDist, 0, maxDist) : 160;
    rawX = p.x + Math.cos(ang) * d;
    rawY = p.y + Math.sin(ang) * d;
  }
  const dx = rawX - p.x;
  const dy = rawY - p.y;
  const d = Math.hypot(dx, dy);
  if (d > maxDist && d > 0.001) {
    rawX = p.x + (dx / d) * maxDist;
    rawY = p.y + (dy / d) * maxDist;
  }
  return {
    x: clamp(rawX, TILE + 18, WORLD_W - TILE - 18),
    y: clamp(rawY, TILE + 18, WORLD_H - TILE - 18),
    ang
  };
}

// Универсальный хелпер урона для всех умений Stylenismo
function applyStylenismoEffectDamage(attacker, target, rawDmg, opts = {}) {
  if (!attacker || !target || target.state === 'dead') return 0;
  if (!opts.ignoreInvuln && target.invulnTimer > 0) return 0;
  if (isFriendly(attacker, target)) return 0;
  if (isDevGodModeFor(target) || isBossTransitionInvuln(target)) {
    emitText(target.x, target.y - 32, isBossTransitionInvuln(target) ? 'НЕУЯЗВИМ!' : 'НЕУЯЗВИМОСТЬ', '#ffd06b', 0.85);
    return 0;
  }

  let dmg = Math.max(1, Math.round(rawDmg));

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
      dmgCategory: opts.dmgCategory || 'cursed',
      pierceBarrier: !!opts.pierceBarrier
    });
    if (dmg <= 0) return 0;
  }

  if (
    target.archetype === 'miniboss_necro' ||
    target.archetype === 'miniboss_paladin' ||
    target.archetype === 'boss_knight'
  ) {
    if (typeof damageNecromancer === 'function' && damageNecromancer(target, dmg, attacker)) {
      if (attacker.isPlayer && typeof onAltarSuccessfulHit === 'function') {
        onAltarSuccessfulHit(attacker, target);
      }
      return dmg;
    }
  }

  const prevHp = target.hp;
  const minHp = typeof isHakariJackpotImmortal === 'function' && isHakariJackpotImmortal(target) ? 1 : 0;
  target.hp = Math.max(minHp, target.hp - dmg);
  const dealt = Math.max(0, prevHp - target.hp);
  target.hurtFlash = Math.max(target.hurtFlash || 0, 0.22);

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
// ПАССИВКА — «ГОРИЗОНТ СОБЫТИЙ» (3 ПОПАДАНИЯ -> ПЕРЕГРУЗКА МАССЫ -> ДЕТОНАЦИЯ)
// ============================================================================
function triggerStylenismoOverloadDetonation(owner, target, originX, originY) {
  if (!owner || !target || target.state === 'dead') return 0;
  target.gravOverloadTimer = 0;
  target.gravOverloadOwner = '';
  target.gravStacks = 0;

  const rawDmg = gameMode === 'pvp' ? STYLENISMO_CFG.overloadDetDmgPvp : STYLENISMO_CFG.overloadDetDmgPve;
  const dealt = applyStylenismoEffectDamage(owner, target, rawDmg, {
    dmgType: 'ranged',
    dmgCategory: 'cursed',
    isHeavyOrSkill: true
  });

  emitSfx('gravOrb');
  emitShake(4.8, 0.14);
  emitParticles(target.x, target.y, '#c084fc', 16, 45, 185, 0.2, 0.44, 3.4);
  emitParticles(target.x, target.y, '#f3e8ff', 8, 25, 120, 0.14, 0.3, 2.5);

  if (dealt > 0) {
    const pushA = Math.atan2(target.y - originY, target.x - originX);
    const kbMult = target.isBoss ? 0.25 : 0.9;
    target.vx += Math.cos(pushA) * 145 * kbMult;
    target.vy += Math.sin(pushA) * 145 * kbMult;
    emitText(target.x, target.y - 42, `-${dealt} ГОРИЗОНТ!`, '#e879f9', 1.12);
  }
  return dealt;
}

function registerStylenismoPassiveHit(owner, target, canDetonate, originX, originY) {
  if (!owner || !target || target.state === 'dead') return false;
  if (canDetonate && (target.gravOverloadTimer || 0) > 0) {
    triggerStylenismoOverloadDetonation(owner, target, originX !== undefined ? originX : owner.x, originY !== undefined ? originY : owner.y);
    return true;
  }
  if ((target.gravOverloadTimer || 0) > 0) {
    return false;
  }
  target.gravStacks = (target.gravStacks || 0) + 1;
  target.gravStackOwner = owner.id;
  if (target.gravStacks >= STYLENISMO_CFG.passiveHitsNeeded) {
    target.gravStacks = 0;
    target.gravOverloadTimer = STYLENISMO_CFG.overloadDuration;
    target.gravOverloadOwner = owner.id;
    emitParticles(target.x, target.y, '#a855f7', 12, 25, 115, 0.18, 0.38, 2.9);
    emitText(target.x, target.y - 36, 'ПЕРЕГРУЗКА МАССЫ!', '#c084fc', 1.04);
  }
  return false;
}

// ============================================================================
// ЛКМ — «ГРАВИТАЦИОННЫЙ ЗАЛП» (КАЖДАЯ 3-Я СФЕРА УСИЛЕНА + ВОРОНКА ПРИТЯЖЕНИЯ)
// ============================================================================
function tryStylenismoAttack(p, aimAngle, inp) {
  if (!isStylenismo(p)) return false;
  if (p.gravPressActive || p.state === 'grav_draw' || p.state === 'grav_ult_cast') return true;
  const canStart =
    p.state === 'idle' ||
    (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.82);
  if (!canStart) return true;

  if (p.exhaustedTimer > 0 || p.stamina < Math.min(12, STYLENISMO_CFG.lmbStamina)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }

  spendStamina(p, STYLENISMO_CFG.lmbStamina);
  p.angle = aimAngle;
  p.attackOriginAngle = aimAngle;
  p.state = 'recovery';
  p.stateTimer = 0;
  p.stateDuration = STYLENISMO_CFG.lmbRecovery;
  p.hitConnected = false;
  p.whiffed = false;

  p.gravOrbCount = ((p.gravOrbCount || 0) % 3) + 1;
  const isEmpowered = p.gravOrbCount === 3;
  const radius = isEmpowered ? STYLENISMO_CFG.lmbEmpRadius : STYLENISMO_CFG.lmbRadius;
  const dmg = isEmpowered
    ? gameMode === 'pvp'
      ? STYLENISMO_CFG.lmbEmpDmgPvp
      : STYLENISMO_CFG.lmbEmpDmgPve
    : gameMode === 'pvp'
      ? STYLENISMO_CFG.lmbDmgPvp
      : STYLENISMO_CFG.lmbDmgPve;

  const spawnDist = p.radius + 12;
  const sx = p.x + Math.cos(aimAngle) * spawnDist;
  const sy = p.y + Math.sin(aimAngle) * spawnDist;
  const life = STYLENISMO_CFG.lmbRange / STYLENISMO_CFG.lmbSpeed;

  spawnProjectile(p, 'grav_orb', sx, sy, aimAngle, dmg, STYLENISMO_CFG.lmbSpeed, radius, { life });
  const pr = projectiles[projectiles.length - 1];
  if (pr && pr.kind === 'grav_orb') {
    pr.gravEmpowered = isEmpowered;
    pr.maxLife = life;
  }

  emitSfx('gravOrb');
  emitParticles(sx, sy, isEmpowered ? '#e879f9' : '#9333ea', isEmpowered ? 10 : 5, 25, 110, 0.12, 0.28, isEmpowered ? 3.0 : 2.2);
  return true;
}

function triggerGravOrbImpact(pr, directTarget) {
  const owner = findStylenismoOwner(pr.ownerId, pr.team, pr.ownerName, pr.x, pr.y);
  const isEmp = !!pr.gravEmpowered;
  const dmg = pr.damage || (gameMode === 'pvp' ? STYLENISMO_CFG.lmbDmgPvp : STYLENISMO_CFG.lmbDmgPve);

  emitParticles(pr.x, pr.y, isEmp ? '#d946ef' : '#9333ea', isEmp ? 20 : 10, 35, isEmp ? 200 : 125, 0.18, 0.42, isEmp ? 3.5 : 2.6);
  if (isEmp) {
    emitParticles(pr.x, pr.y, '#1e0b36', 12, 15, 90, 0.2, 0.45, 4.0);
    emitShake(5.5, 0.16);
    emitSfx('gravPush');
  }

  if (directTarget && directTarget.state !== 'dead' && !isFriendly(owner, directTarget)) {
    const dealt = applyStylenismoEffectDamage(owner, directTarget, dmg, {
      dmgType: 'ranged',
      dmgCategory: 'cursed',
      isHeavyOrSkill: isEmp
    });
    if (dealt > 0) {
      emitText(directTarget.x, directTarget.y - 28, `-${dealt}`, isEmp ? '#e879f9' : '#c084fc', isEmp ? 1.06 : 0.95);
      registerStylenismoPassiveHit(owner, directTarget, true, pr.x, pr.y);
    }
  }

  // Каждая 3-я сфера создаёт грави-воронку притяжения радиусом 110 px!
  if (isEmp) {
    const vRad = STYLENISMO_CFG.lmbVortexRadius;
    for (const cand of [...players, ...enemies]) {
      if (!cand || cand.id === pr.ownerId || cand.state === 'dead') continue;
      if (isFriendly(owner, cand)) continue;
      const d = dist(pr.x, pr.y, cand.x, cand.y);
      if (d > vRad + cand.radius) continue;
      if (cand.invulnTimer > 0) continue;

      // Если сфера взорвалась рядом (без прямого попадания) — наносим урон по площади воронки
      if (!directTarget || cand.id !== directTarget.id) {
        const splashDmg = Math.round(dmg * 0.72);
        const dealt = applyStylenismoEffectDamage(owner, cand, splashDmg, {
          dmgType: 'ranged',
          dmgCategory: 'cursed',
          isHeavyOrSkill: true
        });
        if (dealt > 0) {
          emitText(cand.x, cand.y - 26, `-${dealt}`, '#c084fc', 0.92);
          registerStylenismoPassiveHit(owner, cand, true, pr.x, pr.y);
        }
      }

      // Мягко стягиваем врагов к центру воронки
      if (d > 8 && cand.state !== 'dead') {
        const pullA = Math.atan2(pr.y - cand.y, pr.x - cand.x);
        const pullMult = cand.isBoss ? 0.35 : 1.0;
        const shift = Math.min(d - 6, 36 * pullMult);
        cand.x += Math.cos(pullA) * shift;
        cand.y += Math.sin(pullA) * shift;
        if (typeof resolveCircleRects === 'function') resolveCircleRects(cand);
        cand.vx += Math.cos(pullA) * STYLENISMO_CFG.lmbVortexPull * pullMult;
        cand.vy += Math.sin(pullA) * STYLENISMO_CFG.lmbVortexPull * pullMult;
      }
    }
  }
}

function updateStylenismoProjectileStep(pr, idx, dt) {
  pr.life -= dt;
  pr.x += pr.vx * dt;
  pr.y += pr.vy * dt;

  if (Math.random() < (pr.gravEmpowered ? 0.85 : 0.5)) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 5,
      y: pr.y + (Math.random() - 0.5) * 5,
      vx: -pr.vx * 0.08 + (Math.random() - 0.5) * 24,
      vy: -pr.vy * 0.08 + (Math.random() - 0.5) * 24,
      life: 0.22,
      maxLife: 0.22,
      color: pr.gravEmpowered ? '#e879f9' : '#9333ea',
      size: pr.gravEmpowered ? 3.2 : 2.2
    });
  }

  if (pr.life <= 0) {
    projectiles.splice(idx, 1);
    if (pr.gravEmpowered) {
      triggerGravOrbImpact(pr, null);
    }
    return;
  }

  for (const rect of OBSTACLES) {
    if (pointInRect(pr.x, pr.y, rect, pr.radius * 0.6)) {
      projectiles.splice(idx, 1);
      triggerGravOrbImpact(pr, null);
      return;
    }
  }

  const owner = findStylenismoOwner(pr.ownerId, pr.team, pr.ownerName, pr.x, pr.y);

  for (const mw of magmaWalls) {
    const mwOwner = { id: mw.ownerId, isPlayer: mw.ownerIsPlayer, team: mw.team };
    if (pr.ownerId === mw.ownerId || isFriendly(mwOwner, owner)) continue;
    const dMw = dist(mw.x, mw.y, pr.x, pr.y);
    const aMw = Math.atan2(pr.y - mw.y, pr.x - mw.x);
    if (Math.abs(dMw - mw.radius) <= mw.thickness * 0.6 + pr.radius && Math.abs(angleDiff(mw.angle, aMw)) <= mw.halfArc + 0.08) {
      projectiles.splice(idx, 1);
      triggerGravOrbImpact(pr, null);
      return;
    }
  }

  if (pr.ownerIsPlayer) {
    for (const tot of colossusTotems) {
      if (tot.hp > 0 && dist(pr.x, pr.y, tot.x, tot.y) <= pr.radius + tot.radius + 4) {
        hitColossusTotem(tot, owner);
        projectiles.splice(idx, 1);
        triggerGravOrbImpact(pr, null);
        return;
      }
    }
  }

  for (const cl of archerClones) {
    if (cl.hp <= 0 || cl.life <= 0 || cl.ownerId === pr.ownerId) continue;
    const clOwner = { id: cl.ownerId, isPlayer: cl.ownerIsPlayer, team: cl.team };
    if (isFriendly(owner, clOwner)) continue;
    if (dist(pr.x, pr.y, cl.x, cl.y) <= pr.radius + cl.radius) {
      cl.hp = Math.max(0, cl.hp - pr.damage);
      projectiles.splice(idx, 1);
      triggerGravOrbImpact(pr, null);
      return;
    }
  }

  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(owner, cand)) continue;
    if (dist(pr.x, pr.y, cand.x, cand.y) <= pr.radius + cand.radius) {
      projectiles.splice(idx, 1);
      triggerGravOrbImpact(pr, cand);
      return;
    }
  }
}

// ============================================================================
// ПКМ — «ГРАВИ-ТОЛЧОК» (КЛИК < 0.32с) И «ГРАВИТАЦИОННЫЙ ПРЕСС» (УДЕРЖАНИЕ >= 0.32с)
// ============================================================================
function tryStylenismoAltStart(p, inp) {
  if (!isStylenismo(p) || p.state === 'dead') return false;
  if (p.state === 'grav_draw' || p.state === 'grav_ult_cast' || p.gravPressActive) return true;

  if ((p.rmbCooldown || 0) > 0 && !isDevInfSkillsFor(p)) {
    emitText(p.x, p.y - 28, `ПКМ КД: ${p.rmbCooldown.toFixed(1)}с`, '#c084fc', 0.84);
    return true;
  }

  if (!inp || !inp.block) {
    castStylenismoPush(p, inp ? inp.aim : p.angle);
    return true;
  }

  p.gravRmbHolding = true;
  p.gravRmbHold = 0;
  return true;
}

function castStylenismoPush(p, aimAngle) {
  if (!isStylenismo(p) || p.state === 'dead') return false;
  if ((p.rmbCooldown || 0) > 0 && !isDevInfSkillsFor(p)) {
    emitText(p.x, p.y - 28, `ТОЛЧОК КД: ${p.rmbCooldown.toFixed(1)}с`, '#c084fc', 0.84);
    return false;
  }
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(10, STYLENISMO_CFG.pushStamina)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return false;
  }

  spendStamina(p, STYLENISMO_CFG.pushStamina);
  const cdMult = typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0;
  p.rmbCooldown = isDevInfSkillsFor(p) ? 0 : STYLENISMO_CFG.pushCd * cdMult;

  const ang = typeof aimAngle === 'number' ? aimAngle : p.angle || 0;
  p.angle = ang;

  const reach = STYLENISMO_CFG.pushReach;
  const halfArc = STYLENISMO_CFG.pushArc * 0.5;
  const dmg = gameMode === 'pvp' ? STYLENISMO_CFG.pushDmgPvp : STYLENISMO_CFG.pushDmgPve;

  emitSfx('gravPush');
  emitShake(5.5, 0.16);
  for (let i = 0; i < 14; i++) {
    const a = ang - halfArc + (i / 13) * STYLENISMO_CFG.pushArc;
    const px = p.x + Math.cos(a) * (reach * 0.55);
    const py = p.y + Math.sin(a) * (reach * 0.55);
    emitParticles(px, py, i % 2 === 0 ? '#a855f7' : '#e9d5ff', 1, 80, 210, 0.16, 0.34, 3.0);
  }

  // Отбрасываем и раним врагов в секторе
  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === p.id || cand.state === 'dead') continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(p.x, p.y, cand.x, cand.y);
    if (d > reach + cand.radius) continue;
    const aTo = Math.atan2(cand.y - p.y, cand.x - p.x);
    if (Math.abs(angleDiff(ang, aTo)) > halfArc + 0.12) continue;
    if (cand.invulnTimer > 0) continue;

    const dealt = applyStylenismoEffectDamage(p, cand, dmg, {
      dmgType: 'ranged',
      dmgCategory: 'cursed',
      isHeavyOrSkill: true
    });
    const kbMult = cand.isBoss ? 0.35 : 1.0;
    cand.vx += Math.cos(aTo) * STYLENISMO_CFG.pushKnockback * kbMult;
    cand.vy += Math.sin(aTo) * STYLENISMO_CFG.pushKnockback * kbMult;
    if (dealt > 0) {
      emitText(cand.x, cand.y - 32, `-${dealt} ТОЛЧОК!`, '#c084fc', 1.02);
      registerStylenismoPassiveHit(p, cand, true, p.x, p.y);
    }
  }

  // Отражаем/уничтожаем вражеские снаряды в секторе!
  let destroyedCount = 0;
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    if (!pr || pr.ownerId === p.id) continue;
    if (typeof pr.vx !== 'number' || typeof pr.vy !== 'number') continue;
    if (pr.kind === 'jjk_purple') continue;
    const prOwner = { id: pr.ownerId, isPlayer: pr.ownerIsPlayer, team: pr.team };
    if (isFriendly(p, prOwner)) continue;
    const d = dist(p.x, p.y, pr.x, pr.y);
    if (d > reach + (pr.radius || 8)) continue;
    const aTo = Math.atan2(pr.y - p.y, pr.x - p.x);
    if (Math.abs(angleDiff(ang, aTo)) > halfArc + 0.16) continue;

    emitParticles(pr.x, pr.y, '#e9d5ff', 8, 35, 140, 0.15, 0.32, 2.8);
    projectiles.splice(i, 1);
    destroyedCount++;
  }
  if (destroyedCount > 0) {
    emitText(p.x + Math.cos(ang) * 70, p.y + Math.sin(ang) * 70 - 20, 'СНАРЯД ОТРАЖЁН!', '#e9d5ff', 0.96);
  }
  return true;
}

function startStylenismoPress(p, inp) {
  if (!isStylenismo(p) || p.state === 'dead') return false;
  if ((p.rmbCooldown || 0) > 0 && !isDevInfSkillsFor(p)) return false;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(12, STYLENISMO_CFG.pressStamina)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return false;
  }

  spendStamina(p, STYLENISMO_CFG.pressStamina);
  // Удаляем старый пресс этого же героя, если был
  for (let i = stylenismoPresses.length - 1; i >= 0; i--) {
    if (stylenismoPresses[i] && stylenismoPresses[i].ownerId === p.id) {
      stylenismoPresses.splice(i, 1);
    }
  }

  const pos = getStylenismoAimWorld(p, inp, STYLENISMO_CFG.pressMaxRange);
  stylenismoSeqId++;
  stylenismoPresses.push({
    id: `stp_${stylenismoSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    team: p.team || p.id,
    x: pos.x,
    y: pos.y,
    radius: STYLENISMO_CFG.pressRadius,
    timer: STYLENISMO_CFG.pressMaxDur,
    maxTimer: STYLENISMO_CFG.pressMaxDur,
    tickTimer: 0.08 // первый тик быстро для отзывчивости
  });

  p.gravPressActive = true;
  p.gravPressTimer = STYLENISMO_CFG.pressMaxDur;
  emitSfx('gravPress');
  emitText(pos.x, pos.y - 36, 'ГРАВИ-ПРЕСС!', '#a855f7', 1.0);
  return true;
}

function stopStylenismoPress(p) {
  if (!p) return;
  const wasActive = !!p.gravPressActive;
  p.gravPressActive = false;
  p.gravPressTimer = 0;
  for (let i = stylenismoPresses.length - 1; i >= 0; i--) {
    if (stylenismoPresses[i] && stylenismoPresses[i].ownerId === p.id) {
      stylenismoPresses.splice(i, 1);
    }
  }
  if (wasActive) {
    const cdMult = typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0;
    p.rmbCooldown = isDevInfSkillsFor(p) ? 0 : STYLENISMO_CFG.pressCd * cdMult;
  }
}

// ============================================================================
// E — «ДУГА ИСКАЖЕНИЯ» (МЕХАНИКА РИСОВАНИЯ МЫШКОЙ + АНТИ-АБУЗ ЛИМИТ 220 PX)
// ============================================================================
function clampStylenismoArcPoint(p, rawX, rawY) {
  let dx = rawX - p.x;
  let dy = rawY - p.y;
  let d = Math.hypot(dx, dy);
  const minR = STYLENISMO_CFG.arcMinDistFromOwner;
  if (d < minR) {
    const ang = d > 0.001 ? Math.atan2(dy, dx) : p.angle || 0;
    dx = Math.cos(ang) * minR;
    dy = Math.sin(ang) * minR;
  }
  const px = clamp(p.x + dx, TILE + 16, WORLD_W - TILE - 16);
  const py = clamp(p.y + dy, TILE + 16, WORLD_H - TILE - 16);
  return { x: px, y: py };
}

function buildAutoStylenismoArcPoints(p, aimAngle) {
  const ang = typeof aimAngle === 'number' ? aimAngle : p.angle || 0;
  const cx = p.x + Math.cos(ang) * STYLENISMO_CFG.arcAutoDist;
  const cy = p.y + Math.sin(ang) * STYLENISMO_CFG.arcAutoDist;
  const perpX = -Math.sin(ang);
  const perpY = Math.cos(ang);
  const fwdX = Math.cos(ang);
  const fwdY = Math.sin(ang);
  const halfLen = STYLENISMO_CFG.arcAutoLength * 0.5;
  const pts = [];
  const count = 7;
  for (let i = 0; i < count; i++) {
    const u = (i / (count - 1)) * 2 - 1; // -1 .. +1
    const bulge = (1 - u * u) * 22;
    const rawX = cx + perpX * (u * halfLen) + fwdX * bulge;
    const rawY = cy + perpY * (u * halfLen) + fwdY * bulge;
    pts.push(clampStylenismoArcPoint(p, rawX, rawY));
  }
  return pts;
}

function computePolylineLength(pts) {
  if (!Array.isArray(pts) || pts.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return total;
}

function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq <= 0.0001) return { x: ax, y: ay, dist: Math.hypot(px - ax, py - ay) };
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / abLenSq, 0, 1);
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
}

function closestPointOnPolyline(px, py, pts) {
  let best = { x: px, y: py, dist: Infinity };
  if (!Array.isArray(pts) || pts.length === 0) return best;
  if (pts.length === 1) {
    return { x: pts[0].x, y: pts[0].y, dist: Math.hypot(px - pts[0].x, py - pts[0].y) };
  }
  for (let i = 1; i < pts.length; i++) {
    const c = closestPointOnSegment(px, py, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
    if (c.dist < best.dist) best = c;
  }
  return best;
}

function trimPolylineToMaxLength(pts, maxLen) {
  if (!Array.isArray(pts) || pts.length < 2) return pts || [];
  const out = [pts[0]];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const prev = out[out.length - 1];
    const cur = pts[i];
    const seg = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    if (total + seg >= maxLen) {
      const rem = maxLen - total;
      if (rem > 0.5 && seg > 0.001) {
        const k = rem / seg;
        out.push({ x: prev.x + (cur.x - prev.x) * k, y: prev.y + (cur.y - prev.y) * k });
      }
      break;
    }
    out.push(cur);
    total += seg;
  }
  return out;
}

function finalizeStylenismoArc(p, arc, aimAngle) {
  if (arc) {
    let len = computePolylineLength(arc.points);
    if (len < STYLENISMO_CFG.arcMinDrawLength) {
      arc.points = buildAutoStylenismoArcPoints(p, aimAngle);
      len = computePolylineLength(arc.points);
    }
    if (len > STYLENISMO_CFG.arcMaxLength) {
      arc.points = trimPolylineToMaxLength(arc.points, STYLENISMO_CFG.arcMaxLength);
      len = computePolylineLength(arc.points);
    }
    arc.totalLen = len;
    arc.drawing = false;
    arc.life = STYLENISMO_CFG.arcLife;
    arc.maxLife = STYLENISMO_CFG.arcLife;
    if (!arc.hitCooldowns) arc.hitCooldowns = {};
    if (arc.points.length > 0) {
      const mid = arc.points[Math.floor(arc.points.length / 2)];
      emitParticles(mid.x, mid.y, '#c084fc', 12, 30, 130, 0.18, 0.4, 3.0);
    }
    emitSfx('gravOrb');
  }
  p.gravDrawTimer = 0;
  p.gravDrawArcId = '';
  if (p.state === 'grav_draw') {
    p.state = 'idle';
    p.stateTimer = 0;
  }
}

function abortOrFinalizeStylenismoDraw(p, forceRemove) {
  if (!p) return;
  const arcId = p.gravDrawArcId;
  p.gravDrawTimer = 0;
  p.gravDrawArcId = '';
  if (!arcId) return;
  const idx = stylenismoArcs.findIndex((a) => a && a.id === arcId);
  if (idx === -1) return;
  const arc = stylenismoArcs[idx];
  if (!arc.drawing) return;
  const len = computePolylineLength(arc.points);
  if (forceRemove || len < STYLENISMO_CFG.arcMinDrawLength) {
    stylenismoArcs.splice(idx, 1);
  } else {
    finalizeStylenismoArc(p, arc, p.angle);
  }
}

function tryStylenismoSkill(p, aimAngle, inp) {
  if (!isStylenismo(p) || p.state === 'dead') return false;
  if ((p.skillCooldown || 0) > 0 && !isDevInfSkillsFor(p)) {
    emitText(p.x, p.y - 28, `ДУГА КД: ${p.skillCooldown.toFixed(1)}с`, '#c084fc', 0.84);
    return true;
  }
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, STYLENISMO_CFG.arcStamina)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  if (p.gravPressActive) stopStylenismoPress(p);
  p.gravRmbHolding = false;
  p.gravRmbHold = 0;

  spendStamina(p, STYLENISMO_CFG.arcStamina);
  const cdMult = typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0;
  p.skillCooldown = isDevInfSkillsFor(p) ? 0 : STYLENISMO_CFG.arcCd * cdMult;

  // Максимум 2 активные дуги на одного Stylenismo
  const myArcs = stylenismoArcs.filter((a) => a && a.ownerId === p.id);
  while (myArcs.length >= STYLENISMO_CFG.arcMaxCount) {
    const oldest = myArcs.shift();
    const idx = stylenismoArcs.indexOf(oldest);
    if (idx !== -1) stylenismoArcs.splice(idx, 1);
  }

  const aimPos = getStylenismoAimWorld(p, inp, 360);
  const startPt = clampStylenismoArcPoint(p, aimPos.x, aimPos.y);
  stylenismoSeqId++;
  const arc = {
    id: `sta_${stylenismoSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    team: p.team || p.id,
    points: [startPt],
    totalLen: 0,
    life: STYLENISMO_CFG.arcLife,
    maxLife: STYLENISMO_CFG.arcLife,
    drawing: true,
    hitCooldowns: {}
  };
  stylenismoArcs.push(arc);

  // Если E не удерживается (короткий клик или бот) — сразу строим авто-дугу
  if (!inp || !inp.skillHold) {
    finalizeStylenismoArc(p, arc, aimAngle);
    emitText(p.x, p.y - 38, 'ДУГА ИСКАЖЕНИЯ!', '#c084fc', 1.06);
    return true;
  }

  p.angle = typeof aimAngle === 'number' ? aimAngle : p.angle;
  p.state = 'grav_draw';
  p.stateTimer = 0;
  p.stateDuration = STYLENISMO_CFG.arcMaxDrawTime;
  p.gravDrawTimer = STYLENISMO_CFG.arcMaxDrawTime;
  p.gravDrawArcId = arc.id;
  emitText(p.x, p.y - 38, 'ДУГА ИСКАЖЕНИЯ...', '#c084fc', 0.96);
  return true;
}

// ============================================================================
// R — УЛЬТА «СЖАТИЕ ПРОСТРАНСТВА» (СЖИМАЮЩИЕСЯ КВАДРАТЫ + СЛАБАЯ ГРАНЬ)
// ============================================================================
function tryStylenismoUlt(p, inp) {
  if (!isStylenismo(p) || p.state === 'dead') return false;
  if ((p.superSkillCd || 0) > 0 && !isDevInfSkillsFor(p)) {
    emitText(p.x, p.y - 32, `СЖАТИЕ КД: ${p.superSkillCd.toFixed(1)}с`, '#c084fc', 0.9);
    return true;
  }
  if (p.state === 'grav_ult_cast') return true;

  if (p.gravPressActive) stopStylenismoPress(p);
  p.gravRmbHolding = false;
  p.gravRmbHold = 0;
  if (p.state === 'grav_draw') {
    const arc = stylenismoArcs.find((a) => a && a.id === p.gravDrawArcId);
    finalizeStylenismoArc(p, arc, inp ? inp.aim : p.angle);
  }

  const cdMult = typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0;
  p.superSkillCd = isDevInfSkillsFor(p) ? 0 : STYLENISMO_CFG.ultCd * cdMult;
  p.state = 'grav_ult_cast';
  p.stateTimer = 0;
  p.stateDuration = STYLENISMO_CFG.ultCastDur;
  p.vx *= 0.2;
  p.vy *= 0.2;

  // Выбор целей в радиусе 560 px
  let targets = [];
  if (gameMode === 'pvp') {
    targets = players.filter(
      (pl) =>
        pl &&
        pl.id !== p.id &&
        pl.state !== 'dead' &&
        !isFriendly(p, pl) &&
        dist(p.x, p.y, pl.x, pl.y) <= STYLENISMO_CFG.ultRange
    );
  } else {
    const hostiles = enemies.filter(
      (en) =>
        en &&
        en.state !== 'dead' &&
        !isFriendly(p, en) &&
        dist(p.x, p.y, en.x, en.y) <= STYLENISMO_CFG.ultRange
    );
    hostiles.sort((a, b) => {
      const aPri = a.isBoss || a.archetype === 'miniboss_necro' || a.archetype === 'miniboss_paladin' ? 0 : 1;
      const bPri = b.isBoss || b.archetype === 'miniboss_necro' || b.archetype === 'miniboss_paladin' ? 0 : 1;
      if (aPri !== bPri) return aPri - bPri;
      return dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y);
    });
    targets = hostiles.slice(0, STYLENISMO_CFG.ultPveMaxTargets);
  }

  for (const tgt of targets) {
    stylenismoSeqId++;
    stylenismoCages.push({
      id: `stc_${stylenismoSeqId}`,
      ownerId: p.id,
      ownerName: p.name,
      team: p.team || p.id,
      targetId: tgt.id,
      cx: tgt.x,
      cy: tgt.y,
      halfSize: STYLENISMO_CFG.ultStartHalfSize,
      startHalfSize: STYLENISMO_CFG.ultStartHalfSize,
      endHalfSize: STYLENISMO_CFG.ultEndHalfSize,
      weakSide: Math.floor(Math.random() * 4), // 0:верх, 1:право, 2:низ, 3:лево
      timer: STYLENISMO_CFG.ultDuration,
      maxTimer: STYLENISMO_CFG.ultDuration,
      escaped: false,
      popped: false
    });
    emitParticles(tgt.x, tgt.y, '#a855f7', 16, 40, 175, 0.22, 0.5, 3.2);
  }

  emitSfx('gravPress');
  emitShake(6.5, 0.24);
  emitParticles(p.x, p.y, '#c084fc', 22, 45, 200, 0.24, 0.58, 3.6);
  emitText(p.x, p.y - 52, 'СЖАТИЕ ПРОСТРАНСТВА!', '#e879f9', 1.28);
  emitLog(`${p.name} активирует «Сжатие Пространства»!`, 'gold');
  return true;
}

// ============================================================================
// ОБНОВЛЕНИЕ СОСТОЯНИЯ STYLENISMO И ЕГО МИРОВЫХ ОБЪЕКТОВ
// ============================================================================
function updateStylenismoPreState(p, inp, dt) {
  if (!p) return;
  if ((p.gravPressSlowTimer || 0) > 0) {
    p.gravPressSlowTimer = Math.max(0, p.gravPressSlowTimer - dt);
  }
  if ((p._gravPressHardTimer || 0) > 0) {
    p._gravPressHardTimer = Math.max(0, p._gravPressHardTimer - dt);
  }
  if ((p.gravUltSlowTimer || 0) > 0) {
    p.gravUltSlowTimer = Math.max(0, p.gravUltSlowTimer - dt);
  }
  if ((p.gravOverloadTimer || 0) > 0) {
    p.gravOverloadTimer = Math.max(0, p.gravOverloadTimer - dt);
  }
  if (!isStylenismo(p)) return;

  // Если рисование Дуги прервалось (stagger, dead, dodge и т.п.) — не даём дуге зависнуть в drawing: true
  if (p.gravDrawArcId && p.state !== 'grav_draw') {
    abortOrFinalizeStylenismoDraw(p, p.state === 'dead');
  }

  // Удержание ПКМ: < 0.32с -> Грави-Толчок; >= 0.32с -> Гравитационный Пресс
  if (p.gravRmbHolding) {
    if (p.state === 'dead' || p.state === 'stagger' || p.state === 'grav_draw' || p.state === 'grav_ult_cast') {
      p.gravRmbHolding = false;
      p.gravRmbHold = 0;
    } else if (inp && inp.block) {
      p.gravRmbHold = (p.gravRmbHold || 0) + dt;
      if (p.gravRmbHold >= STYLENISMO_CFG.rmbHoldThreshold) {
        p.gravRmbHolding = false;
        p.gravRmbHold = 0;
        startStylenismoPress(p, inp);
      }
    } else {
      p.gravRmbHolding = false;
      p.gravRmbHold = 0;
      castStylenismoPush(p, inp ? inp.aim : p.angle);
    }
  }

  // Активный Гравитационный Пресс: плавно следует за курсором пока зажата ПКМ
  if (p.gravPressActive) {
    const press = stylenismoPresses.find((pr) => pr && pr.ownerId === p.id);
    if (!press || !inp || !inp.block || p.state === 'dead' || p.state === 'stagger' || press.timer <= 0) {
      stopStylenismoPress(p);
    } else {
      p.gravPressTimer = press.timer;
      const aimPos = getStylenismoAimWorld(p, inp, STYLENISMO_CFG.pressMaxRange);
      const followRate = clamp(9.5 * dt, 0, 1);
      press.x = lerp(press.x, aimPos.x, followRate);
      press.y = lerp(press.y, aimPos.y, followRate);
    }
  }
}

function updateStylenismoCustomState(p, inp, ix, iy, dt) {
  if (!isStylenismo(p)) return false;

  if (p.state === 'grav_draw') {
    p.gravDrawTimer = Math.max(0, (p.stateDuration || STYLENISMO_CFG.arcMaxDrawTime) - p.stateTimer);
    const hero = window.HeroCatalog.getHero(p.heroClass);
    const moveSpeedMult = typeof getAltarMoveSpeedMult === 'function' ? getAltarMoveSpeedMult(p) : 1.0;
    const spd = (p.moveSpeed || hero.moveSpeed || 194) * STYLENISMO_CFG.arcSelfSpeedMult * moveSpeedMult;
    p.vx = lerp(p.vx, ix * spd, 12 * dt);
    p.vy = lerp(p.vy, iy * spd, 12 * dt);
    if (inp && typeof inp.aim === 'number') {
      p.angle = rotateToward(p.angle, inp.aim, 14 * dt);
    }

    const arc = stylenismoArcs.find((a) => a && a.id === p.gravDrawArcId);
    let reachedMaxLen = false;
    if (arc && arc.drawing) {
      const aimPos = getStylenismoAimWorld(p, inp, 360);
      const nextPt = clampStylenismoArcPoint(p, aimPos.x, aimPos.y);
      const lastPt = arc.points[arc.points.length - 1];
      if (!lastPt) {
        arc.points.push(nextPt);
      } else {
        const segLen = Math.hypot(nextPt.x - lastPt.x, nextPt.y - lastPt.y);
        if (segLen >= STYLENISMO_CFG.arcPointStep) {
          const remaining = Math.max(0, STYLENISMO_CFG.arcMaxLength - (arc.totalLen || 0));
          if (segLen >= remaining) {
            if (remaining >= 2 && segLen > 0.001) {
              const k = remaining / segLen;
              let clipped = clampStylenismoArcPoint(
                p,
                lastPt.x + (nextPt.x - lastPt.x) * k,
                lastPt.y + (nextPt.y - lastPt.y) * k
              );
              const clippedDist = Math.hypot(clipped.x - lastPt.x, clipped.y - lastPt.y);
              if (clippedDist > remaining + 0.5) {
                const ck = remaining / clippedDist;
                const candidate = {
                  x: lastPt.x + (clipped.x - lastPt.x) * ck,
                  y: lastPt.y + (clipped.y - lastPt.y) * ck
                };
                if (Math.hypot(candidate.x - p.x, candidate.y - p.y) >= STYLENISMO_CFG.arcMinDistFromOwner - 1) {
                  clipped = candidate;
                } else {
                  clipped = null;
                }
              }
              if (clipped) {
                arc.points.push(clipped);
              }
            }
            arc.totalLen = computePolylineLength(arc.points);
            reachedMaxLen = true;
          } else {
            arc.points.push(nextPt);
            arc.totalLen = (arc.totalLen || 0) + segLen;
          }
        }
      }
    }

    const released = !inp || !inp.skillHold;
    if (released || reachedMaxLen || p.stateTimer >= p.stateDuration) {
      finalizeStylenismoArc(p, arc, inp ? inp.aim : p.angle);
    }
    return true;
  }

  if (p.state === 'grav_ult_cast') {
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

function updateStylenismoWorld(dt) {
  // 1. Обновление зон Гравитационного Пресса
  for (let i = stylenismoPresses.length - 1; i >= 0; i--) {
    const press = stylenismoPresses[i];
    if (!press) {
      stylenismoPresses.splice(i, 1);
      continue;
    }
    const realOwner =
      players.find((pl) => pl && pl.id === press.ownerId) ||
      enemies.find((en) => en && en.id === press.ownerId);
    if (!realOwner || realOwner.state === 'dead' || realOwner.state === 'stagger' || !realOwner.gravPressActive) {
      stylenismoPresses.splice(i, 1);
      if (realOwner && realOwner.gravPressActive) {
        stopStylenismoPress(realOwner);
      }
      continue;
    }

    press.timer -= dt;
    press.tickTimer -= dt;
    const owner = realOwner;

    const shouldTick = press.tickTimer <= 0;
    if (shouldTick) {
      press.tickTimer += STYLENISMO_CFG.pressTickInterval;
    }

    const tickDmg = gameMode === 'pvp' ? STYLENISMO_CFG.pressDmgPvp : STYLENISMO_CFG.pressDmgPve;
    for (const cand of [...players, ...enemies]) {
      if (!cand || cand.id === press.ownerId || cand.state === 'dead') continue;
      if (isFriendly(owner, cand)) continue;
      const d = dist(press.x, press.y, cand.x, cand.y);
      if (d > press.radius + cand.radius) continue;

      if (cand.invulnTimer <= 0) {
        cand.gravPressSlowTimer = Math.max(cand.gravPressSlowTimer || 0, 0.25);
        cand._gravPressHardTimer = Math.max(cand._gravPressHardTimer || 0, 0.25);
      }

      if (shouldTick && cand.invulnTimer <= 0) {
        const dealt = applyStylenismoEffectDamage(owner, cand, tickDmg, {
          dmgType: 'ranged',
          dmgCategory: 'cursed',
          isHeavyOrSkill: false
        });
        if (dealt > 0) {
          emitText(cand.x, cand.y - 26, `-${dealt}`, '#a855f7', 0.86);
          registerStylenismoPassiveHit(owner, cand, false, press.x, press.y);
        }
      }
    }

    if (press.timer <= 0) {
      stylenismoPresses.splice(i, 1);
      const realOwner = players.find((pl) => pl && pl.id === press.ownerId);
      if (realOwner && realOwner.gravPressActive) {
        stopStylenismoPress(realOwner);
      }
    }
  }

  // 2. Обновление нарисованных Дуг Искажения
  for (let i = stylenismoArcs.length - 1; i >= 0; i--) {
    const arc = stylenismoArcs[i];
    if (!arc) {
      stylenismoArcs.splice(i, 1);
      continue;
    }
    if (arc.drawing) {
      const drawOwner =
        players.find((pl) => pl && pl.id === arc.ownerId) ||
        enemies.find((en) => en && en.id === arc.ownerId);
      if (!drawOwner || drawOwner.state !== 'grav_draw' || drawOwner.gravDrawArcId !== arc.id) {
        if (drawOwner && drawOwner.state !== 'dead' && computePolylineLength(arc.points) >= STYLENISMO_CFG.arcMinDrawLength) {
          finalizeStylenismoArc(drawOwner, arc, drawOwner.angle);
        } else {
          stylenismoArcs.splice(i, 1);
        }
      }
      continue;
    }

    arc.life -= dt;
    if (arc.life <= 0) {
      stylenismoArcs.splice(i, 1);
      continue;
    }

    if (!arc.hitCooldowns) arc.hitCooldowns = {};
    for (const cid in arc.hitCooldowns) {
      arc.hitCooldowns[cid] -= dt;
      if (arc.hitCooldowns[cid] <= 0) delete arc.hitCooldowns[cid];
    }

    const owner = findStylenismoOwner(arc.ownerId, arc.team, arc.ownerName, 0, 0);

    // Отталкивание врагов, подошедших ближе 34 px к любому сегменту дуги (с анти-спам КД против пинбола)
    for (const cand of [...players, ...enemies]) {
      if (!cand || cand.id === arc.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
      if (isFriendly(owner, cand)) continue;
      const cp = closestPointOnPolyline(cand.x, cand.y, arc.points);
      if (cp.dist < STYLENISMO_CFG.arcPushDist) {
        const dx = cand.x - cp.x;
        const dy = cand.y - cp.y;
        const d = Math.hypot(dx, dy);
        const pushA = d > 0.001 ? Math.atan2(dy, dx) : Math.atan2(cand.y - owner.y, cand.x - owner.x);
        const kbMult = cand.isBoss ? 0.35 : 1.0;

        if ((arc.hitCooldowns[cand.id] || 0) <= 0) {
          arc.hitCooldowns[cand.id] = STYLENISMO_CFG.arcPushCd;
          const pushOut = Math.min(18, (STYLENISMO_CFG.arcPushDist - cp.dist + 4) * kbMult);
          cand.x += Math.cos(pushA) * pushOut;
          cand.y += Math.sin(pushA) * pushOut;
          if (typeof resolveCircleRects === 'function') resolveCircleRects(cand);
          const imp = 185 * kbMult;
          cand.vx = clamp(cand.vx + Math.cos(pushA) * imp, -360, 360);
          cand.vy = clamp(cand.vy + Math.sin(pushA) * imp, -360, 360);

          // Если на враге висит «Перегрузка массы» — контакт с дугой вызывает грави-вспышку!
          if ((cand.gravOverloadTimer || 0) > 0) {
            triggerStylenismoOverloadDetonation(owner, cand, cp.x, cp.y);
          }
        } else if (cp.dist < STYLENISMO_CFG.arcPushDist * 0.72) {
          // Мягкое удержание барьера без спама импульса
          const softPush = Math.min(6, (STYLENISMO_CFG.arcPushDist * 0.72 - cp.dist) * kbMult);
          cand.x += Math.cos(pushA) * softPush;
          cand.y += Math.sin(pushA) * softPush;
          if (typeof resolveCircleRects === 'function') resolveCircleRects(cand);
        }
      }
    }

    // Замедление вражеских снарядов на 55% при пересечении дуги
    for (const pr of projectiles) {
      if (!pr || pr._gravSlowed || pr.ownerId === arc.ownerId) continue;
      const prOwner = { id: pr.ownerId, isPlayer: pr.ownerIsPlayer, team: pr.team };
      if (isFriendly(owner, prOwner)) continue;
      const cp = closestPointOnPolyline(pr.x, pr.y, arc.points);
      if (cp.dist <= 18 + (pr.radius || 6)) {
        pr._gravSlowed = true;
        const deflect = (Math.random() < 0.5 ? -1 : 1) * 0.22;
        const spd = Math.hypot(pr.vx, pr.vy) * STYLENISMO_CFG.arcProjSlowMult;
        const nextAng = Math.atan2(pr.vy, pr.vx) + deflect;
        pr.vx = Math.cos(nextAng) * spd;
        pr.vy = Math.sin(nextAng) * spd;
        pr.angle = nextAng;
        emitParticles(pr.x, pr.y, '#c084fc', 5, 20, 75, 0.14, 0.28, 2.5);
      }
    }
  }

  // 3. Обновление сжимающихся квадратов ульты R («Сжатие Пространства»)
  for (let i = stylenismoCages.length - 1; i >= 0; i--) {
    const cage = stylenismoCages[i];
    if (!cage) {
      stylenismoCages.splice(i, 1);
      continue;
    }
    const tgt =
      players.find((pl) => pl && pl.id === cage.targetId) ||
      enemies.find((en) => en && en.id === cage.targetId);
    if (!tgt || tgt.state === 'dead') {
      stylenismoCages.splice(i, 1);
      continue;
    }

    const owner = findStylenismoOwner(cage.ownerId, cage.team, cage.ownerName, cage.cx, cage.cy);
    cage.timer -= dt;
    const elapsed = Math.max(0, cage.maxTimer - cage.timer);
    const prog = clamp(elapsed / Math.max(0.05, cage.maxTimer), 0, 1);
    cage.halfSize = lerp(cage.startHalfSize, cage.endHalfSize, prog);

    const dx = tgt.x - cage.cx;
    const dy = tgt.y - cage.cy;
    // Если цель телепортировалась далеко за пределы клетки — завершаем клетку без притягивания обратно
    if (Math.hypot(dx, dy) > cage.startHalfSize + 140) {
      cage.escaped = true;
      stylenismoCages.splice(i, 1);
      continue;
    }
    const outside = Math.abs(dx) > cage.halfSize || Math.abs(dy) > cage.halfSize;

    if (outside) {
      const throughWeak =
        (cage.weakSide === 0 && dy < -cage.halfSize) ||
        (cage.weakSide === 1 && dx > cage.halfSize) ||
        (cage.weakSide === 2 && dy > cage.halfSize) ||
        (cage.weakSide === 3 && dx < -cage.halfSize);

      if (throughWeak) {
        cage.escaped = true;
        emitParticles(tgt.x, tgt.y, '#67e8f9', 16, 40, 165, 0.18, 0.42, 3.0);
        emitText(tgt.x, tgt.y - 36, 'ПРОРЫВ!', '#67e8f9', 1.04);
        stylenismoCages.splice(i, 1);
        continue;
      }

      const canDodgeEscape =
        elapsed <= STYLENISMO_CFG.ultDodgeEscapeWindow &&
        (tgt.state === 'dodge' || (tgt.invulnTimer || 0) > 0);
      if (canDodgeEscape) {
        cage.escaped = true;
        const grazeDmg = gameMode === 'pvp' ? STYLENISMO_CFG.ultEscapeGrazePvp : STYLENISMO_CFG.ultEscapeGrazePve;
        const dealt = applyStylenismoEffectDamage(owner, tgt, grazeDmg, {
          dmgType: 'ranged',
          dmgCategory: 'cursed',
          isHeavyOrSkill: false,
          ignoreInvuln: true
        });
        emitParticles(tgt.x, tgt.y, '#e879f9', 16, 40, 165, 0.18, 0.42, 3.0);
        emitText(tgt.x, tgt.y - 36, dealt > 0 ? `-${dealt} ПРОРЫВ!` : 'ПРОРЫВ!', '#f0abfc', 1.02);
        stylenismoCages.splice(i, 1);
        continue;
      }

      // Твёрдые грани удерживают цель внутри (кроме слабой грани, через которую можно выйти)
      const lim = Math.max(4, cage.halfSize - 1);
      if (dx > lim && cage.weakSide !== 1) tgt.x = cage.cx + lim;
      if (dx < -lim && cage.weakSide !== 3) tgt.x = cage.cx - lim;
      if (dy > lim && cage.weakSide !== 2) tgt.y = cage.cy + lim;
      if (dy < -lim && cage.weakSide !== 0) tgt.y = cage.cy - lim;
      if (typeof resolveCircleRects === 'function') resolveCircleRects(tgt);
    }

    // Цель внутри клетки — замедление -25%
    tgt.gravPressSlowTimer = Math.max(tgt.gravPressSlowTimer || 0, 0.25);
    tgt.gravUltSlowTimer = Math.max(tgt.gravUltSlowTimer || 0, 0.25);

    // Конец 2.2с — СИНГУЛЯРНЫЙ ХЛОПОК!
    if (cage.timer <= 0) {
      cage.popped = true;
      stylenismoCages.splice(i, 1);
      const dodgedSnap = (tgt.invulnTimer || 0) > 0;
      const popDmg = gameMode === 'pvp' ? STYLENISMO_CFG.ultPopDmgPvp : STYLENISMO_CFG.ultPopDmgPve;
      const dealt = applyStylenismoEffectDamage(owner, tgt, popDmg, {
        dmgType: 'ranged',
        dmgCategory: 'cursed',
        isHeavyOrSkill: true,
        pierceBarrier: true
      });
      if (dealt > 0 && !tgt.isBoss && tgt.state !== 'dead') {
        tgt.state = 'stagger';
        tgt.stateTimer = 0;
        tgt.stateDuration = STYLENISMO_CFG.ultPopStagger;
        tgt.blocking = false;
      }
      if (dealt > 0) {
        registerStylenismoPassiveHit(owner, tgt, false, cage.cx, cage.cy);
      }
      emitImpactCrater(cage.cx, cage.cy, 62, 'fp_shatter');
      emitShake(11, 0.34);
      emitHitstop(0.07);
      emitSfx('gravSnap');
      emitParticles(cage.cx, cage.cy, '#9333ea', 30, 65, 290, 0.24, 0.6, 4.4);
      emitParticles(cage.cx, cage.cy, '#f3e8ff', 16, 40, 195, 0.18, 0.44, 3.2);
      if (dodgedSnap && dealt === 0) {
        emitText(cage.cx, cage.cy - 44, 'УКЛОНЕНИЕ!', '#7be0c3', 1.15);
      } else {
        emitText(cage.cx, cage.cy - 44, dealt > 0 ? `-${dealt} СИНГУЛЯРНЫЙ ХЛОПОК!` : 'СИНГУЛЯРНЫЙ ХЛОПОК!', '#e879f9', 1.26);
      }
    }
  }
}
