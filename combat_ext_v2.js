'use strict';
// ПАКЕТ 2 «МАГИЧЕСКОЙ БИТВЫ»: БОЕВАЯ ЛОГИКА, ТЕРРИТОРИЯ, СНАРЯДЫ И ПАССИВКИ
// (Юдзи Итадори + Тодзи Фусигуро)

// ============================================================================
// ХЕЛПЕРЫ СОСТОЯНИЯ ТЕРРИТОРИИ ИТАДОРИ И ПАССИВОК ПАКЕТА 2
// ============================================================================
function hasActiveItadoriDomain(entity) {
  if (!entity || !entity.isPlayer || entity.heroClass !== 'itadori') return false;
  if (typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized()) return false;
  if (typeof jjkDomains === 'undefined' || !Array.isArray(jjkDomains)) return false;
  return jjkDomains.some(
    (d) =>
      d &&
      d.kind === 'itadori_domain' &&
      d.ownerId === entity.id &&
      d.timer > 0 &&
      (typeof isPointInDomainSector !== 'function' || isPointInDomainSector(d, entity.x, entity.y))
  );
}

function getJjkPack2SpeedMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  if (p.heroClass === 'itadori' && hasActiveItadoriDomain(p)) return 1.16;
  if (p.heroClass === 'toji') {
    let mult = p.tojiAwakened ? 1.15 : 1.0;
    if ((p.tojiWindedTimer || 0) > 0) mult *= 0.75; // −25% скорости во время 2.0с одышки
    return mult;
  }
  return 1.0;
}

function getJjkPack2StaminaRegenMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  if (p.heroClass === 'itadori' && hasActiveItadoriDomain(p)) return 1.25;
  return 1.0;
}

function getJjkPack2AttackDmgMult(attacker) {
  if (!attacker || !attacker.isPlayer) return 1.0;
  if (attacker.heroClass === 'itadori' && hasActiveItadoriDomain(attacker)) return 1.18;
  if (attacker.heroClass === 'toji' && attacker.tojiAwakened) return 1.24;
  return 1.0;
}

function getJjkPack2IncomingDmgMult(defender, opts = null) {
  if (!defender || !defender.isPlayer || defender.state === 'dead') return 1.0;
  const fromDomain = !!(opts && opts.fromDomain);
  if (defender.heroClass === 'itadori' && hasActiveItadoriDomain(defender)) {
    // Подавление вражеских Территорий (-60%) или базовый бафф Территории (-20% входящего урона)
    return fromDomain ? 0.4 : 0.8;
  }
  if (defender.heroClass === 'toji') {
    let mult = 1.0;
    if ((defender.tojiBlitzTimer || 0) > 0) mult *= 0.45; // −55% входящего урона во время Блица
    if (fromDomain) mult *= 0.55; // Небесное ограничение: -45% урона в любой вражеской Территории
    return mult;
  }
  return 1.0;
}

function getJjkPack2DebuffDurationMult(target, fromDomain = false) {
  if (!target || !target.isPlayer || target.state === 'dead') return 1.0;
  if (target.heroClass === 'itadori' && hasActiveItadoriDomain(target)) {
    return fromDomain ? 0.4 : 0.5;
  }
  if (target.heroClass === 'toji' && fromDomain) {
    return 0.5;
  }
  return 1.0;
}

function getJjkControlResistMult(target, fromDomain = false) {
  if (!target || !target.isPlayer || target.state === 'dead') return 1.0;
  if (target.heroClass === 'toji') {
    // Небесное ограничение: -50% длительности контроля
    return 0.5;
  }
  if (target.heroClass === 'itadori' && hasActiveItadoriDomain(target)) {
    return fromDomain ? 0.4 : 0.5;
  }
  return 1.0;
}

function doesAttackDisableMahoragaAdapt(attacker) {
  return !!(attacker && attacker.isPlayer && attacker.heroClass === 'itadori' && hasActiveItadoriDomain(attacker));
}

function doesJjkPack2PierceBarrier(attacker) {
  if (!attacker || !attacker.isPlayer) return false;
  if (attacker.heroClass === 'itadori' && hasActiveItadoriDomain(attacker)) return true;
  if (attacker.heroClass === 'toji' && (attacker.tojiWeapon || 'dagger') === 'spear') return true;
  return false;
}

function getTojiWeaponStats(p) {
  const isSpear = p && (p.tojiWeapon || 'dagger') === 'spear';
  if (isSpear) {
    return {
      id: 'spear',
      weaponKind: 'toji_spear',
      label: 'КОПЬЁ НЕБЕС',
      damage: 33,
      reach: 86,
      arc: 1.95,
      windup: 0.13,
      active: 0.10,
      recovery: 0.19,
      staminaCost: 20,
      dmgCategory: 'heaven_spear',
      pierceBarrier: true
    };
  }
  return {
    id: 'dagger',
    weaponKind: 'toji_dagger',
    label: 'КИНЖАЛ',
    damage: 23,
    reach: 58,
    arc: 1.55,
    windup: 0.08,
    active: 0.07,
    recovery: 0.11,
    staminaCost: 14,
    dmgCategory: 'blade',
    pierceBarrier: false
  };
}

// ============================================================================
// ЮДЗИ ИТАДОРИ: ЧЁРНАЯ МОЛНИЯ, МАНИПУЛЯЦИЯ КРОВЬЮ (ПКМ), РОДНОЙ ГОРОД (E)
// ============================================================================
function rollItadoriBlackFlash(attacker) {
  if (!attacker || !attacker.isPlayer || attacker.heroClass !== 'itadori') return false;
  const inDomain = hasActiveItadoriDomain(attacker);
  if (inDomain && (attacker.itadoriBfCd || 0) <= 0) {
    attacker.itadoriBfCd = 2.0;
    return true;
  }
  return Math.random() < 0.18;
}

function triggerItadoriBlackFlashEffects(attacker, defender) {
  if (!attacker || !defender) return;
  // +15 проклятой энергии
  attacker.stamina = Math.min(attacker.maxStamina, attacker.stamina + 15);

  // Микро-стан 0.35с с учётом сопротивления контролю (например, Небесное ограничение Тодзи)
  if (defender.state !== 'dead' && !isDevGodModeFor(defender) && !isBossTransitionInvuln(defender)) {
    const resist = getJjkControlResistMult(defender, false);
    const stunDur = Math.max(0.12, Math.round(0.35 * resist * 100) / 100);
    if (!defender.isBoss && !(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(defender))) {
      defender.blocking = false;
      defender.state = 'stagger';
      defender.stateTimer = 0;
      defender.stateDuration = Math.max(defender.stateDuration || 0, stunDur);
    }
  }

  emitFireRing(defender.x, defender.y, 72, 0.24, 'red');
  emitParticles(defender.x, defender.y, '#12080e', 16, 45, 220, 0.18, 0.42, 4.2);
  emitParticles(defender.x, defender.y, '#ff1e3c', 18, 55, 250, 0.18, 0.44, 3.8);
  emitParticles(defender.x, defender.y, '#ff8a9e', 8, 30, 150, 0.14, 0.3, 2.8);
  emitShake(6.5, 0.18);
  emitHitstop(0.06);
  emitSfx('hitHeavy');
  emitText(defender.x, defender.y - 54, 'ЧЁРНАЯ МОЛНИЯ!', '#ff2e4c', 1.24);
}

function tryItadoriBloodSpears(p, aimAngle) {
  if ((p.itadoriExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 28, `ПЕРЕГРУЗКА: ${p.itadoriExhaustTimer.toFixed(1)}с`, '#38bdf8', 0.85);
    return;
  }
  const hero = window.HeroCatalog.getHero('itadori');
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КРОВЬ: ${p.rmbCooldown.toFixed(1)}с`, '#ff5e78', 0.82);
    return;
  }
  const cost = hero.rmbStamina || 28;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  p.jjkLastTech = 'itadori_blood';
  spendStamina(p, cost);
  p.rmbCooldown = (hero.rmbCooldown || 7.5) * getAltarCooldownMult(p);
  p.staminaDelay = 0.72;

  // Ищем живых врагов в радиусе 680 px
  const maxSearchDist = 680;
  const targets = [];
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead') continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(p.x, p.y, cand.x, cand.y);
    if (d <= maxSearchDist) {
      targets.push({ cand, d });
    }
  }
  targets.sort((a, b) => a.d - b.d);

  const speed = 340;
  const spearDmg = 34;
  const life = 2.6;
  const spawnDist = p.radius + 16;

  let shotConfigs = [];
  if (targets.length >= 2) {
    const a1 = Math.atan2(targets[0].cand.y - p.y, targets[0].cand.x - p.x);
    const a2 = Math.atan2(targets[1].cand.y - p.y, targets[1].cand.x - p.x);
    shotConfigs = [
      { ang: a1, lat: 0, targetId: targets[0].cand.id },
      { ang: a2, lat: 0, targetId: targets[1].cand.id }
    ];
  } else if (targets.length === 1) {
    const t0 = targets[0].cand;
    const baseA = Math.atan2(t0.y - p.y, t0.x - p.x);
    shotConfigs = [
      { ang: normalizeAngle(baseA - 0.22), lat: -9, targetId: t0.id },
      { ang: normalizeAngle(baseA + 0.22), lat: 9, targetId: t0.id }
    ];
  } else {
    shotConfigs = [
      { ang: aimAngle, lat: -8, targetId: '' },
      { ang: aimAngle, lat: 8, targetId: '' }
    ];
  }

  for (const sc of shotConfigs) {
    const perpX = -Math.sin(sc.ang) * sc.lat;
    const perpY = Math.cos(sc.ang) * sc.lat;
    const sx = p.x + Math.cos(sc.ang) * spawnDist + perpX;
    const sy = p.y + Math.sin(sc.ang) * spawnDist + perpY;
    spawnProjectile(p, 'jjk_blood_spear', sx, sy, sc.ang, spearDmg, speed, 9, {
      life,
      homingTargetId: sc.targetId
    });
  }

  emitSfx('swingHeavy');
  emitParticles(p.x, p.y, '#c9142c', 16, 35, 160, 0.18, 0.4, 3.2);
  emitText(p.x, p.y - 36, 'МАНИПУЛЯЦИЯ КРОВЬЮ!', '#ff4d6a', 1.02);
}

function activateItadoriDomain(p, _aimAngle) {
  if (!p || p.state === 'dead') return;
  p.itadoriBfCd = 0; // Первая гарантированная Чёрная молния доступна сразу

  jjkDomSeqId++;
  const bounds = typeof getArenaBounds === 'function' ? getArenaBounds() : { w: WORLD_W, h: WORLD_H };
  const rad = Math.ceil(Math.hypot(bounds.w, bounds.h));
  const dur = 11.5;
  jjkDomains.push({
    id: `dom${jjkDomSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    ownerIsPlayer: !!p.isPlayer,
    team: p.team,
    kind: 'itadori_domain',
    fullMap: true,
    x: p.x,
    y: p.y,
    radius: rad,
    timer: dur,
    maxDuration: dur,
    tickTimer: 0
  });

  emitSfx('bossRoar');
  emitShake(7.5, 0.26);
  emitHitCinematic(p.x, p.y, 0.38);
  emitParticles(p.x, p.y, '#ff6b7a', 26, 45, 220, 0.25, 0.6, 3.8);
  emitParticles(p.x, p.y, '#ffd8a8', 16, 35, 170, 0.22, 0.52, 3.2);
  emitText(p.x, p.y - 48, 'ТЕРРИТОРИЯ: РОДНОЙ ГОРОД!', '#ff8c7a', 1.24);
  emitLog(`${p.name} раскрывает территорию «Родной город» на всю арену (11.5 с)!`, 'gold');
}

function tryItadoriDomain(p, aimAngle) {
  if ((p.itadoriExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 28, `ПЕРЕГРУЗКА: ${p.itadoriExhaustTimer.toFixed(1)}с`, '#38bdf8', 0.85);
    return true;
  }
  if ((p.jjkDomCastTimer || 0) > 0) return true;
  const hero = window.HeroCatalog.getHero('itadori');
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return true;
  }
  const cost = hero.skillStamina || 45;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(20, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.skillCooldown = (hero.skillCooldown || 55.0) * getAltarCooldownMult(p);

  if (typeof startJjkDomainCast === 'function') {
    startJjkDomainCast(p, 'itadori_domain', aimAngle, 'Родной город');
  } else {
    activateItadoriDomain(p, aimAngle);
  }
  return true;
}

// ============================================================================
// ТОДЗИ ФУСИГУРО: СМЕНА ОРУЖИЯ (ПКМ), НЕБЕСНЫЙ РЫВОК (E), ПРОБУЖДЕНИЕ
// ============================================================================
function tryTojiWeaponSwap(p) {
  if ((p.rmbCooldown || 0) > 0) return true;
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.tojiWeapon = (p.tojiWeapon || 'dagger') === 'spear' ? 'dagger' : 'spear';
  const w = getTojiWeaponStats(p);
  p.weaponKind = w.weaponKind;
  p.rmbCooldown = 0.25;

  emitSfx('parry');
  emitParticles(p.x, p.y, w.id === 'spear' ? '#78e8ff' : '#c8d4e0', 10, 25, 115, 0.14, 0.3, 2.8);
  emitText(p.x, p.y - 34, w.label, w.id === 'spear' ? '#78e8ff' : '#dce6f2', 1.0);
  return true;
}

function tryTojiHeavenDash(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('toji');
  if ((p.tojiWindedTimer || 0) > 0) {
    emitText(p.x, p.y - 28, `ОДЫШКА: ${p.tojiWindedTimer.toFixed(1)}с`, '#94a3b8', 0.85);
    return true;
  }
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return true;
  }
  const cost = hero.skillStamina || 24;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(16, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  const w = getTojiWeaponStats(p);
  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'skill_dash';
  p.stateTimer = 0;
  p.stateDuration = 0.20;
  p.skillDashKind = 'toji_dash';
  p.skillDashAngle = aimAngle;
  p.skillDashSpeed = 1200; // 1200 * 0.20 = ~240 px
  p.skillDashHitIds.clear();
  p.invulnTimer = Math.max(p.invulnTimer || 0, 0.18);
  p.angle = aimAngle;
  p.jjkLastTech = 'toji_dash';
  spendStamina(p, cost);
  p.skillCooldown = (hero.skillCooldown || 6.5) * getAltarCooldownMult(p);

  emitSfx('dodge');
  emitSlash(
    p.x,
    p.y,
    aimAngle,
    1.15,
    p.swingDir || 1,
    w.id === 'spear' ? 96 : 72,
    w.id === 'spear' ? 'rgba(120, 232, 255, 0.92)' : 'rgba(220, 232, 245, 0.88)',
    0.22
  );
  emitParticles(p.x, p.y, w.id === 'spear' ? '#78e8ff' : '#b78cff', 14, 40, 180, 0.16, 0.36, 3.2);
  emitText(p.x, p.y - 38, 'НЕБЕСНЫЙ РЫВОК!', w.id === 'spear' ? '#78e8ff' : '#d6b8ff', 1.08);
  return true;
}

function handleTojiDashHit(p, cand, pushA, kbMult) {
  const w = getTojiWeaponStats(p);
  const isSpear = w.id === 'spear';

  // Копьё Небес пробивает блок с оглушением!
  if (isSpear && (cand.blocking || cand.state === 'guard') && !(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand))) {
    cand.blocking = false;
    cand.state = 'stagger';
    cand.stateTimer = 0;
    cand.stateDuration = 0.55;
    emitSfx('guardBreak');
    emitText(cand.x, cand.y - 46, 'ПРОБИТИЕ БЛОКА!', '#78e8ff', 1.06);
  }

  const dealt = applyJjkDirectDamage(p, cand, w.damage, {
    dmgType: 'melee',
    dmgCategory: w.dmgCategory,
    pierceArmorRatio: isSpear ? 0.5 : 0.2,
    pierceBarrier: isSpear,
    isHeavyOrSkill: true
  });

  if (dealt > 0) {
    stats.hitsLanded++;
    cand.vx += Math.cos(pushA) * (isSpear ? 240 : 155) * kbMult;
    cand.vy += Math.sin(pushA) * (isSpear ? 240 : 155) * kbMult;
    emitSfx(isSpear ? 'hitHeavy' : 'hit');
    emitBlood(cand.x, cand.y, p.skillDashAngle, isSpear);
    emitText(
      cand.x,
      cand.y - 30,
      isSpear ? `-${dealt} КОПЬЁ НЕБЕС` : `-${dealt} РЫВОК`,
      isSpear ? '#78e8ff' : '#e6eef8',
      1.04
    );
    if (!isSpear && cand.state !== 'dead') {
      applyBleed(cand, p, 3.5, 4);
    }
    onTojiSuccessfulHit(p);
  }
}

function onTojiSuccessfulHit(p, fromBlitz = false) {
  if (!p || !p.isPlayer || p.heroClass !== 'toji') return;
  if (!p.tojiAwakened) return;
  if (fromBlitz && p._tojiBlitzAwakenHealed) return;
  p.tojiHitCount = (p.tojiHitCount || 0) + 1;
  if (p.tojiHitCount % 3 === 0 && p.state !== 'dead' && p.hp > 0) {
    const healed = typeof applyJjkHeal === 'function' ? applyJjkHeal(p, 18) : 0;
    if (healed > 0) {
      if (fromBlitz) p._tojiBlitzAwakenHealed = true;
      emitParticles(p.x, p.y, '#a875ff', 10, 20, 100, 0.18, 0.4, 3.0);
      emitText(p.x, p.y - 36, `ПРОБУЖД. +${healed}`, '#c49eff', 0.96);
    }
  }
}

// ============================================================================
// ХУКИ ИНТЕГРАЦИИ ДЛЯ jjk_heroes.js, player.js, combat.js
// ============================================================================
function tryJjkPack2PlayerAttack(p, inp) {
  if (p.heroClass === 'toji') {
    const w = getTojiWeaponStats(p);
    p.weaponKind = w.weaponKind;
    const cost = w.staminaCost;
    if (p.exhaustedTimer > 0 || p.stamina < Math.min(12, cost)) {
      emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
      return true;
    }
    const canCancel = p.state === 'idle' || (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.72);
    if (!canCancel) return true;

    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'windup';
    p.stateTimer = 0;
    p.stateDuration = w.windup;
    p.attackType = w.id === 'spear' ? 'toji_spear' : 'toji_dagger';
    p.attackDamage = w.damage;
    p.attackReach = w.reach;
    p.attackArc = w.arc;
    p.hitConnected = false;
    p.whiffed = false;
    p.hitTargets.clear();
    p.swingDir *= -1;
    p.attackOriginAngle = inp.aim;
    p.angle = inp.aim;
    attackSeqId++;
    p.currentAttackId = attackSeqId;
    spendStamina(p, cost);
    emitSfx(w.id === 'spear' ? 'swingHeavy' : 'swing');
    return true;
  }
  return false;
}

function tryJjkPack2PlayerAlt(p, inp) {
  if (p.heroClass === 'itadori') {
    tryItadoriBloodSpears(p, inp.aim);
    return true;
  }
  if (p.heroClass === 'toji') {
    return tryTojiWeaponSwap(p);
  }
  return false;
}

// Супер-приём Тодзи (R, КД 50с): «Блиц Небесного Ограничения»
function findTojiBlitzTarget(p, aimAngle) {
  let best = null;
  let bestScore = Infinity;
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead') continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(p.x, p.y, cand.x, cand.y);
    if (d > 380) continue;
    const ang = Math.atan2(cand.y - p.y, cand.x - p.x);
    const diff = Math.abs(angleDiff(aimAngle, ang));
    if (diff <= 1.05 || d <= 165) {
      const score = d + diff * 140;
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }
  }
  return best;
}

function tryTojiHeavenBlitz(p, inp) {
  if ((p.superSkillCd || 0) > 0) {
    emitText(p.x, p.y - 30, `БЛИЦ: ${p.superSkillCd.toFixed(1)}с`, '#78e8ff', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  const aim = inp && typeof inp.aim === 'number' ? inp.aim : p.angle;
  const target = findTojiBlitzTarget(p, aim);

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'toji_blitz_cast';
  p.stateTimer = 0;
  p.stateDuration = 0.35;
  p.superCastTimer = 0.35;
  p.superCastMax = 0.35;
  p.superCastKind = 'toji_blitz';
  p.superCastAngle = aim;
  p.tojiBlitzTargetId = target ? target.id : '';
  p.tojiBlitzAngle = target ? Math.atan2(target.y - p.y, target.x - p.x) : aim;
  p._tojiBlitzAwakenHealed = false;
  p.angle = p.tojiBlitzAngle;

  emitSfx('dodge');
  emitParticles(p.x, p.y, '#78e8ff', 14, 30, 150, 0.14, 0.32, 3.0);
  emitText(p.x, p.y - 44, 'БЛИЦ НЕБЕСНОГО ОГРАНИЧЕНИЯ!', '#78e8ff', 1.18);
  return true;
}

function performTojiBlitzSlash(p) {
  const prevX = p.x;
  const prevY = p.y;
  const perHitDmg = gameMode === 'pvp' ? 10 : 16; // 6 ударов = 60 PvP / 96 PvE
  const target = p.tojiBlitzTargetId
    ? [...players, ...enemies].find((c) => c && c.id === p.tojiBlitzTargetId && c.state !== 'dead')
    : null;

  if (target) {
    const randAng = Math.random() * TAU;
    const distFromTarget = Math.max(34, (target.radius || 18) + 28);
    const nx = clamp(target.x + Math.cos(randAng) * distFromTarget, TILE + 20, WORLD_W - TILE - 20);
    const ny = clamp(target.y + Math.sin(randAng) * distFromTarget, TILE + 20, WORLD_H - TILE - 20);
    p.x = nx;
    p.y = ny;
    resolveCircleRects(p);
    const slashAng = Math.atan2(target.y - p.y, target.x - p.x);
    p.angle = slashAng;

    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `sfx${jjkSuperSeqId}`,
      kind: 'toji_blitz_slash',
      phase: 'strike',
      ownerId: p.id,
      x: prevX,
      y: prevY,
      x2: target.x + Math.cos(slashAng) * 32,
      y2: target.y + Math.sin(slashAng) * 32,
      angle: slashAng,
      timer: 0.28,
      maxTimer: 0.28,
      color: '#78e8ff'
    });
    emitSlash(p.x, p.y, slashAng, 1.5, p.swingDir || 1, 78, 'rgba(120, 232, 255, 0.94)', 0.18);
    p.swingDir = -(p.swingDir || 1);

    const dealt = applyJjkDirectDamage(p, target, perHitDmg, {
      dmgType: 'melee',
      dmgCategory: 'heaven_spear',
      pierceArmorRatio: 0.5,
      pierceBarrier: true,
      bypassShields: true,
      isHeavyOrSkill: true,
      consumePredator: false
    });
    if (dealt > 0) {
      stats.hitsLanded++;
      emitSfx('hit');
      emitBlood(target.x, target.y, slashAng, false);
      emitParticles(target.x, target.y, '#78e8ff', 8, 35, 160, 0.14, 0.3, 2.8);
      emitText(target.x, target.y - 26, `-${dealt}`, '#9ef2ff', 0.98);
      onTojiSuccessfulHit(p, true);
    }
  } else {
    // Без цели в конусе — длинный блиц-рывок вперёд с серией разрезов по пути
    const ang = p.tojiBlitzAngle || p.angle;
    const step = 64;
    const nx = clamp(p.x + Math.cos(ang) * step, TILE + 20, WORLD_W - TILE - 20);
    const ny = clamp(p.y + Math.sin(ang) * step, TILE + 20, WORLD_H - TILE - 20);
    p.x = nx;
    p.y = ny;
    resolveCircleRects(p);
    p.angle = ang;

    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `sfx${jjkSuperSeqId}`,
      kind: 'toji_blitz_slash',
      phase: 'strike',
      ownerId: p.id,
      x: prevX,
      y: prevY,
      x2: p.x + Math.cos(ang) * 42,
      y2: p.y + Math.sin(ang) * 42,
      angle: ang,
      timer: 0.28,
      maxTimer: 0.28,
      color: '#78e8ff'
    });
    emitSlash(p.x, p.y, ang, 1.7, p.swingDir || 1, 86, 'rgba(120, 232, 255, 0.92)', 0.18);
    p.swingDir = -(p.swingDir || 1);
    emitSfx('swing');

    for (const cand of [...players, ...enemies]) {
      if (cand.id === p.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
      if (isFriendly(p, cand)) continue;
      if (dist(p.x, p.y, cand.x, cand.y) <= 78 + cand.radius) {
        const dealt = applyJjkDirectDamage(p, cand, perHitDmg, {
          dmgType: 'melee',
          dmgCategory: 'heaven_spear',
          pierceArmorRatio: 0.5,
          pierceBarrier: true,
          bypassShields: true,
          isHeavyOrSkill: true,
          consumePredator: false
        });
        if (dealt > 0) {
          stats.hitsLanded++;
          emitBlood(cand.x, cand.y, ang, false);
          emitText(cand.x, cand.y - 26, `-${dealt}`, '#9ef2ff', 0.98);
          onTojiSuccessfulHit(p, true);
        }
      }
    }
  }
}

// Супер-приём Итадори (R, КД 55с): «Дивергентный Кулак: Сверх-Детонация»
function tryItadoriDivergentFist(p, inp) {
  if ((p.itadoriExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.itadoriExhaustTimer.toFixed(1)}с`, '#38bdf8', 0.88);
    return true;
  }
  if ((p.superSkillCd || 0) > 0) {
    emitText(p.x, p.y - 30, `ДИВЕРГЕНТ: ${p.superSkillCd.toFixed(1)}с`, '#38bdf8', 0.88);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  const aim = inp && typeof inp.aim === 'number' ? inp.aim : p.angle;
  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'itadori_div_cast';
  p.stateTimer = 0;
  p.stateDuration = 0.35;
  p.superCastTimer = 0.35;
  p.superCastMax = 0.35;
  p.superCastKind = 'itadori_divergent';
  p.superCastAngle = aim;
  p.itadoriDivAngle = aim;
  p.itadoriDivHitIds = new Set();
  p.angle = aim;

  emitSfx('parry');
  emitParticles(p.x, p.y, '#38bdf8', 16, 25, 140, 0.16, 0.36, 3.2);
  emitParticles(p.x, p.y, '#0ea5e9', 10, 20, 110, 0.14, 0.32, 2.8);
  emitText(p.x, p.y - 46, 'ДИВЕРГЕНТНЫЙ КУЛАК!', '#38bdf8', 1.2);
  emitLog(`${p.name} сгущает энергию для Дивергентного Кулака!`, 'gold');
  return true;
}

function applyItadoriDivergentFirstHit(p, cand, dashAng) {
  const isPvp = gameMode === 'pvp';
  const hit1Dmg = isPvp ? 22 : 34;
  const dealt = applyJjkDirectDamage(p, cand, hit1Dmg, {
    dmgType: 'melee',
    dmgCategory: 'fist',
    pierceArmorRatio: 0.35,
    pierceBarrier: hasActiveItadoriDomain(p),
    isHeavyOrSkill: true
  });
  if (dealt > 0) {
    stats.hitsLanded++;
    const kbMult = cand.isBoss ? 0.32 : 1.0;
    cand.vx += Math.cos(dashAng) * 390 * kbMult;
    cand.vy += Math.sin(dashAng) * 390 * kbMult;
    cand.itadoriDivMarkTimer = 1.1;
    cand.itadoriDivMarkOwner = p.id;
    cand.itadoriDivMarkTeam = p.team || 'players';

    if (cand.state !== 'dead' && !cand.isBoss && !isDevNoDebuffsFor(cand)) {
      if (!(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand))) {
        cand.blocking = false;
        cand.state = 'stagger';
        cand.stateTimer = 0;
        cand.stateDuration = Math.max(cand.stateDuration || 0, 0.45);
      }
    }

    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `sfx${jjkSuperSeqId}`,
      kind: 'itadori_div_hit',
      phase: 'strike',
      ownerId: p.id,
      x: cand.x,
      y: cand.y,
      angle: dashAng,
      radius: 76,
      timer: 0.45,
      maxTimer: 0.45,
      color: '#38bdf8'
    });

    emitSfx('hitHeavy');
    emitShake(7.0, 0.2);
    emitParticles(cand.x, cand.y, '#38bdf8', 18, 45, 210, 0.16, 0.4, 3.6);
    emitParticles(cand.x, cand.y, '#0b1120', 10, 30, 150, 0.16, 0.36, 3.2);
    emitText(cand.x, cand.y - 30, `-${dealt} УДАР 1!`, '#38bdf8', 1.14);
  }
}

function triggerItadoriDivergentDetonation(target) {
  if (!target || target.state === 'dead') return;
  const ownerId = target.itadoriDivMarkOwner || '';
  const owner =
    [...players, ...enemies].find((pl) => pl && pl.id === ownerId) || {
      id: ownerId,
      name: 'Юдзи Итадори',
      isPlayer: true,
      heroClass: 'itadori',
      team: target.itadoriDivMarkTeam || 'players',
      x: target.x,
      y: target.y
    };

  const isPvp = gameMode === 'pvp';
  const blastR = 110;
  const detDmg = isPvp ? 28 : 44;
  const cx = target.x;
  const cy = target.y;

  jjkSuperSeqId++;
  jjkSuperEffects.push({
    id: `sfx${jjkSuperSeqId}`,
    kind: 'itadori_div_detonate',
    phase: 'impact',
    ownerId,
    x: cx,
    y: cy,
    radius: blastR,
    timer: 0.65,
    maxTimer: 0.65,
    color: '#0284c7'
  });

  emitSfx('bossRoar');
  emitSfx('guardBreak');
  emitShake(10.5, 0.28);
  emitHitCinematic(cx, cy, 0.34);
  emitFireRing(cx, cy, blastR, 0.38, 'blue');
  emitParticles(cx, cy, '#38bdf8', 28, 60, 290, 0.2, 0.52, 4.0);
  emitParticles(cx, cy, '#0f172a', 20, 45, 220, 0.22, 0.5, 3.8);

  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === ownerId || cand.state === 'dead') continue;
    if ((cand.invulnTimer || 0) > 0) continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(cx, cy, cand.x, cand.y);
    if (cand.id !== target.id && d > blastR + cand.radius) continue;

    // Полностью пробивает блок и сбивает любой текущий каст / удержание!
    cand.blocking = false;
    cand.blockHoldDuration = 0;
    if (!cand.isPlayer && cand.state === 'guard') {
      cand.state = 'idle';
      cand.stateTimer = 0;
    }
    const wasCasting =
      (cand.jjkDomCastTimer || 0) > 0 ||
      (cand.superCastTimer || 0) > 0 ||
      cand.state === 'charging' ||
      (typeof cand.state === 'string' && (cand.state.endsWith('_cast') || cand.state.endsWith('_hold')));
    if (wasCasting) {
      cand.jjkDomCastTimer = 0;
      cand.jjkDomCastMax = 0;
      cand.jjkDomCastKind = '';
      cand.superCastTimer = 0;
      cand.superCastKind = '';
      cand.gojoChargeTimer = 0;
      cand.sukunaStormCharge = 0;
      cand.kashimoChargeTimer = 0;
      cand.chargeTimer = 0;
      if (typeof jjkSuperEffects !== 'undefined' && Array.isArray(jjkSuperEffects)) {
        for (const fx of jjkSuperEffects) {
          if (fx && fx.ownerId === cand.id && (fx.phase === 'telegraph' || fx.phase === 'charge')) {
            fx.timer = 0;
          }
        }
      }
    }

    const dealt = applyJjkDirectDamage(owner, cand, detDmg, {
      dmgType: 'melee',
      dmgCategory: 'black_flash',
      pierceArmorRatio: 0.65,
      pierceBarrier: true,
      isHeavyOrSkill: true
    });
    if (dealt > 0) {
      stats.hitsLanded++;
      const pushA = d > 1 ? Math.atan2(cand.y - cy, cand.x - cx) : Math.random() * TAU;
      const kbMult = cand.isBoss ? 0.3 : 1.0;
      cand.vx += Math.cos(pushA) * 320 * kbMult;
      cand.vy += Math.sin(pushA) * 320 * kbMult;
      emitText(
        cand.x,
        cand.y - 38,
        wasCasting ? `-${dealt} СБИТ КАСТ!` : `-${dealt} ДЕТОНАЦИЯ!`,
        '#7dd3fc',
        1.22
      );
    }
    if (cand.state !== 'dead' && !cand.isBoss && !isDevNoDebuffsFor(cand)) {
      cand.state = 'stagger';
      cand.stateTimer = 0;
      cand.stateDuration = Math.max(cand.stateDuration || 0, 0.45);
    }
  }
}

function updateJjkPack2WorldEffects(dt) {
  for (const cand of [...players, ...enemies]) {
    if (!cand) continue;
    if ((cand.itadoriDivMarkTimer || 0) > 0) {
      if (cand.state === 'dead') {
        cand.itadoriDivMarkTimer = 0;
        cand.itadoriDivMarkOwner = '';
        continue;
      }
      cand.itadoriDivMarkTimer = Math.max(0, cand.itadoriDivMarkTimer - dt);
      if (Math.random() < 16 * dt) {
        particles.push({
          x: cand.x + (Math.random() - 0.5) * 24,
          y: cand.y + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 35,
          vy: -18 - Math.random() * 25,
          life: 0.24,
          maxLife: 0.24,
          color: Math.random() < 0.6 ? '#38bdf8' : '#0f172a',
          size: 2.8
        });
      }
      if (cand.itadoriDivMarkTimer <= 0) {
        triggerItadoriDivergentDetonation(cand);
        cand.itadoriDivMarkOwner = '';
      }
    }
  }
}

function tryJjkPack2SuperSkill(p, inp) {
  if (p.heroClass === 'toji') {
    return tryTojiHeavenBlitz(p, inp);
  }
  if (p.heroClass === 'itadori') {
    return tryItadoriDivergentFist(p, inp);
  }
  return false;
}

function updateJjkPack2PlayerCustomState(p, inp, _ix, _iy, dt) {
  if (p.state === 'toji_blitz_cast') {
    p.superCastTimer = Math.max(0, (p.superCastTimer || 0) - dt);
    p.vx *= Math.pow(0.05, dt);
    p.vy *= Math.pow(0.05, dt);
    if (p.superCastTimer <= 0) {
      p.superCastKind = '';
      p.state = 'toji_blitz';
      p.stateTimer = 0;
      p.stateDuration = 0.95;
      p.tojiBlitzTimer = 0.95;
      p.tojiBlitzHitsLeft = 6;
      p.tojiBlitzTick = 0;
      p._tojiBlitzAwakenHealed = false;
      p.superSkillCd = 55.0 * getAltarCooldownMult(p);
      // Расплата: сжигает 65% выносливости (оставляя минимум 24), одышка 2.0с по завершении
      if (!isDevInfStaminaFor(p)) {
        p.stamina = Math.max(24, p.stamina - p.maxStamina * 0.65);
        p.staminaDelay = 0.7;
      }
      emitSfx('bossRoar');
      emitShake(7.5, 0.22);
    }
    return true;
  }

  if (p.state === 'toji_blitz') {
    p.tojiBlitzTimer = Math.max(0, (p.tojiBlitzTimer || 0) - dt);
    p.vx = 0;
    p.vy = 0;
    p.tojiBlitzTick = (p.tojiBlitzTick || 0) - dt;
    if (p.tojiBlitzTick <= 0 && (p.tojiBlitzHitsLeft || 0) > 0) {
      p.tojiBlitzHitsLeft--;
      p.tojiBlitzTick = 0.155;
      performTojiBlitzSlash(p);
    }
    if (p.tojiBlitzTimer <= 0 || (p.tojiBlitzHitsLeft || 0) <= 0) {
      p.tojiBlitzTimer = 0;
      p.tojiBlitzHitsLeft = 0;
      p._tojiBlitzAwakenHealed = false;
      p.tojiWindedTimer = 2.0; // 2.0с одышка (−25% скорости, E заблокирован)
      p.state = 'idle';
      p.stateTimer = 0;
      emitText(p.x, p.y - 40, 'ОДЫШКА (2.0с)', '#94a3b8', 0.98);
    }
    return true;
  }

  // Итадори: сгущение Дивергентного Кулака (0.35с) -> спринт-пролом (0.30с, ~270 px)
  if (p.state === 'itadori_div_cast') {
    p.superCastTimer = Math.max(0, (p.superCastTimer || 0) - dt);
    p.angle = rotateToward(p.angle, inp.aim, 12 * dt);
    p.itadoriDivAngle = p.angle;
    p.vx *= Math.pow(0.02, dt);
    p.vy *= Math.pow(0.02, dt);
    if (Math.random() < 28 * dt) {
      emitParticles(p.x + Math.cos(p.angle) * 18, p.y + Math.sin(p.angle) * 18, '#38bdf8', 1, 20, 110, 0.14, 0.3, 3.0);
    }
    if (p.superCastTimer <= 0) {
      p.superCastKind = '';
      p.state = 'itadori_div_dash';
      p.stateTimer = 0;
      p.stateDuration = 0.30;
      p.itadoriDivHitIds = new Set();
      p.superSkillCd = 55.0 * getAltarCooldownMult(p);
      emitSfx('swingHeavy');
      emitShake(4.5, 0.12);
    }
    return true;
  }

  if (p.state === 'itadori_div_dash') {
    const dashAng = p.itadoriDivAngle !== undefined ? p.itadoriDivAngle : p.angle;
    p.angle = dashAng;
    const dashSpd = 900; // 0.30с * 900 = 270 px
    p.vx = Math.cos(dashAng) * dashSpd;
    p.vy = Math.sin(dashAng) * dashSpd;
    if (!p.itadoriDivHitIds) p.itadoriDivHitIds = new Set();

    if (Math.random() < 32 * dt) {
      emitParticles(p.x, p.y, Math.random() < 0.65 ? '#38bdf8' : '#0f172a', 1, 20, 100, 0.14, 0.3, 3.2);
    }

    // Проверка попадания в конусе/радиусе 115 px перед Итадори
    const strikeReach = 115;
    for (const cand of [...players, ...enemies]) {
      if (!cand || cand.id === p.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
      if (isFriendly(p, cand)) continue;
      if (p.itadoriDivHitIds.has(cand.id)) continue;
      const d = dist(p.x, p.y, cand.x, cand.y);
      if (d <= strikeReach + cand.radius) {
        const angTo = Math.atan2(cand.y - p.y, cand.x - p.x);
        if (d <= 52 + cand.radius || Math.abs(angleDiff(dashAng, angTo)) <= 1.05) {
          p.itadoriDivHitIds.add(cand.id);
          applyItadoriDivergentFirstHit(p, cand, dashAng);
        }
      }
    }

    if (p.stateTimer >= (p.stateDuration || 0.30)) {
      emitSlash(p.x, p.y, dashAng, 1.85, 1, strikeReach, 'rgba(56, 189, 248, 0.94)', 0.22);
      // Расплата: остаётся ровно на 1 перекат (сразу регенерирует), 3.0с без техник
      const iHero = window.HeroCatalog.getHero(p.heroClass);
      p.stamina = Math.min(p.maxStamina, Math.max(24, (iHero && iHero.dodgeCost) || p.dodgeCost || 24));
      p.staminaDelay = 0;
      p.exhaustedTimer = 0;
      p.itadoriExhaustTimer = 3.0;
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.24;
      emitText(p.x, p.y - 44, 'ПЕРЕГРУЗКА (3.0с)', '#38bdf8', 1.0);
    }
    return true;
  }

  return false;
}

function tryJjkPack2PlayerSkill(p, aimAngle) {
  if (p.heroClass === 'itadori') {
    return tryItadoriDomain(p, aimAngle);
  }
  if (p.heroClass === 'toji') {
    return tryTojiHeavenDash(p, aimAngle);
  }
  return false;
}

function updateJjkPack2PlayerPreState(p, _inp, dt) {
  if (p.heroClass === 'itadori') {
    p.itadoriBfCd = Math.max(0, (p.itadoriBfCd || 0) - dt);
    p.itadoriExhaustTimer = Math.max(0, (p.itadoriExhaustTimer || 0) - dt);
    if (isDevInfSkillsFor(p)) p.itadoriBfCd = 0;
  }

  if (p.heroClass === 'toji') {
    p.tojiWindedTimer = Math.max(0, (p.tojiWindedTimer || 0) - dt);
    if (!p.tojiWeapon) p.tojiWeapon = 'dagger';
    p.weaponKind = p.tojiWeapon === 'spear' ? 'toji_spear' : 'toji_dagger';

    // Пассивка 2: «Пробуждение 2-го сезона» (<50% ОЗ + 10.0с после отхила >=50%)
    if (p.hp > 0 && p.hp < p.maxHp * 0.5) {
      if (!p.tojiAwakened) {
        p.tojiAwakened = true;
        emitSfx('bossRoar');
        emitShake(5.5, 0.2);
        emitParticles(p.x, p.y, '#9c6bff', 22, 40, 180, 0.22, 0.5, 3.6);
        emitText(p.x, p.y - 46, 'ПРОБУЖДЕНИЕ!', '#c49eff', 1.2);
        emitLog(`${p.name} входит в режим Пробуждения (+15% скор., +24% урон, хил каждые 3 удара)!`, 'gold');
      }
      p.tojiAwakenLinger = 10.0;
    } else if (p.tojiAwakened) {
      p.tojiAwakenLinger = Math.max(0, (p.tojiAwakenLinger || 0) - dt);
      if (p.tojiAwakenLinger <= 0) {
        p.tojiAwakened = false;
        p.tojiAwakenLinger = 0;
      }
    }
  }
}

function isJjkPack2Projectile(pr) {
  return !!(pr && pr.kind === 'jjk_blood_spear');
}

function findAlternateHomingTarget(spear, excludeId, fromX, fromY) {
  let best = null;
  let bestD = Infinity;
  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.state === 'dead') continue;
    if (cand.id === excludeId) continue;
    const d = dist(fromX, fromY, cand.x, cand.y);
    if (d < bestD) {
      bestD = d;
      best = cand;
    }
  }
  return best;
}

// Интерактивное сбивание/перенаправление Кровавых копий Итадори отключено по решению баланса:
// копья летят с самонаводкой и не уничтожаются другими техниками.
function interactJjkTechWithBloodSpears() {
  return;
}

function destroyBloodSpearsOnSegment() {
  return;
}

function updateJjkPack2ProjectileStep(pr, idx, dt) {
  if (pr.destroyedByTech) {
    projectiles.splice(idx, 1);
    return;
  }

  pr.life -= dt;
  if ((pr.blueRedirectCd || 0) > 0) pr.blueRedirectCd = Math.max(0, pr.blueRedirectCd - dt);
  if ((pr.redReflectCd || 0) > 0) pr.redReflectCd = Math.max(0, pr.redReflectCd - dt);

  // Плавная самонаводка (~2.4 рад/с, скорость 340 px/с — реально увернуться перекатом!)
  if (pr.homingTargetId) {
    let target = null;
    for (const cand of [...players, ...enemies]) {
      if (cand && cand.id === pr.homingTargetId && cand.state !== 'dead') {
        target = cand;
        break;
      }
    }
    if (target) {
      const desiredA = Math.atan2(target.y - pr.y, target.x - pr.x);
      const spd = pr.speed || 340;
      pr.angle = rotateToward(pr.angle, desiredA, 2.4 * dt);
      pr.vx = Math.cos(pr.angle) * spd;
      pr.vy = Math.sin(pr.angle) * spd;
    } else {
      pr.homingTargetId = '';
    }
  }

  pr.x += pr.vx * dt;
  pr.y += pr.vy * dt;

  if (Math.random() < 0.78) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 6,
      y: pr.y + (Math.random() - 0.5) * 6,
      vx: -pr.vx * 0.1 + (Math.random() - 0.5) * 28,
      vy: -pr.vy * 0.1 + (Math.random() - 0.5) * 28,
      life: 0.18,
      maxLife: 0.18,
      color: Math.random() < 0.55 ? '#b80f28' : '#ff3858',
      size: 2.8
    });
  }

  if (pr.life <= 0) {
    projectiles.splice(idx, 1);
    return;
  }

  // Коллизия со стенами и преградами
  for (const rect of OBSTACLES) {
    if (pointInRect(pr.x, pr.y, rect, pr.radius * 0.5)) {
      emitSparks(pr.x, pr.y, normalizeAngle(pr.angle + PI), '#d91e3a', 9, 190);
      projectiles.splice(idx, 1);
      return;
    }
  }

  const owner = players.find((pl) => pl.id === pr.ownerId) || {
    id: pr.ownerId,
    name: pr.ownerName,
    isPlayer: pr.ownerIsPlayer,
    heroClass: pr.ownerHeroClass || 'itadori',
    team: pr.team,
    x: pr.x,
    y: pr.y
  };

  // Тотемы Колосса
  if (pr.ownerIsPlayer) {
    for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
      const tot = colossusTotems[ti];
      if (tot.hp > 0 && dist(pr.x, pr.y, tot.x, tot.y) <= pr.radius + tot.radius + 4) {
        hitColossusTotem(tot, owner);
        projectiles.splice(idx, 1);
        return;
      }
    }
  }

  // Попадание по цели (перенаправленные Синим/Красным копья могут задеть и бывшего владельца!)
  for (const cand of [...players, ...enemies]) {
    if (cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (pr.redirected) {
      if (pr.redirectExemptId && cand.id === pr.redirectExemptId) continue;
    } else {
      if (cand.id === pr.ownerId) continue;
      if (isFriendly(owner, cand)) continue;
    }
    if (dist(pr.x, pr.y, cand.x, cand.y) <= pr.radius + cand.radius) {
      const dealt = applyJjkDirectDamage(owner, cand, pr.damage, {
        dmgType: 'ranged',
        dmgCategory: 'blade',
        pierceArmorRatio: 0.25,
        pierceBarrier: !pr.redirected && hasActiveItadoriDomain(owner),
        isHeavyOrSkill: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        emitSfx('hit');
        emitBlood(cand.x, cand.y, pr.angle, false);
        emitParticles(cand.x, cand.y, '#d91e3a', 12, 30, 150, 0.16, 0.36, 3.0);
        emitText(cand.x, cand.y - 28, `-${dealt} КРОВЬ`, '#ff4d6a', 1.02);
        if (cand.state !== 'dead') {
          applyBleed(cand, owner, 3.0, 4);
        }
      }
      projectiles.splice(idx, 1);
      return;
    }
  }
}
