'use strict';
// БОЕВАЯ ЛОГИКА ГЕРОЯ «ПАДШИЙ ПАЛАДИН» (fallen_paladin) — СЕКРЕТНАЯ ГРУППА «СВОИ ГЕРОИ» (КОД 777)

const FP_CFG = {
  // ЛКМ — Тёмный Молот
  lmbDmgPve: 36,
  lmbDmgPvp: 28,
  lmbReach: 88,
  lmbArc: 1.95,
  lmbWindup: 0.26,
  lmbRecovery: 0.34,
  lmbStamina: 24,

  // Ульта «Вознесение Падшего»
  ascendDuration: 12.0,
  ascendBonusPerSkel: 2.0, // +2.0с за каждого пожертвованного скелета (до 16с)
  ascendShieldPve: 20, // +20 ОЗ Тёмного Щита за скелета (до +40)
  ascendShieldPvp: 50, // +50 ОЗ Тёмного Щита за скелета (до +100)
  ascendSpeedMult: 1.35, // +35% скорости передвижения
  ascendDmgMult: 1.25, // +25% урона молота и Раскола
  ascendSwingSpeedMult: 0.75, // удары на 25% быстрее
  ascendWaveExtraReach: 65, // +65 px дальности волны тёмной энергии
  ascendWaveDmgRatio: 0.6, // ~60% от усиленного урона на краю волны

  // Удержание ЛКМ — «Раскол Земли»
  slamHoldStart: 0.18, // порог перехода в зарядку
  slamChargeNormal: 0.75,
  slamChargeAscend: 0.5,
  slamRadiusNormal: 165,
  slamRadiusAscend: 225,
  slamDmgPve: 52,
  slamDmgPvp: 40,
  slamStaggerDur: 0.65,
  slamCooldown: 4.5,
  slamStamina: 32,

  // ПКМ — «Оплот Тьмы» (резка урона 75% + ответный тёмный урон)
  blockChipRatio: 0.25, // пропускает 25% урона (гасит 75%)
  blockRetaliatePve: 14,
  blockRetaliatePvp: 11,
  blockRetaliateCd: 0.6,

  // E — «Зов Погибших» (2 союзных тёмных скелета — хрупкие, на ~2 удара)
  summonCd: 14.0,
  summonStamina: 30,
  skelMeleeHpPve: 40,
  skelMeleeHpPvp: 45,
  skelArcherHpPve: 30,
  skelArcherHpPvp: 35,
  skelMeleeDmgPve: 18,
  skelMeleeDmgPvp: 15,
  skelArcherDmgPve: 15,
  skelArcherDmgPvp: 12,

  // Пассивка «Жатва Душ» (Осколки Тьмы 0/6)
  maxShards: 6,
  shardHealPve: 8,
  shardHealPvp: 18,
  killHealPve: 12,
  killHealPvp: 25
};

let fpSkelSeqId = 0;

function isFallenPaladin(entity) {
  return !!(entity && entity.heroClass === 'fallen_paladin');
}

function isFallenPaladinAscended(entity) {
  return !!(isFallenPaladin(entity) && (entity.fpAscendTimer || 0) > 0);
}

function getFallenPaladinSpeedMult(entity) {
  return isFallenPaladinAscended(entity) ? FP_CFG.ascendSpeedMult : 1.0;
}

function getFallenPaladinSlamChargeNeed(entity) {
  return isFallenPaladinAscended(entity) ? FP_CFG.slamChargeAscend : FP_CFG.slamChargeNormal;
}

function getFallenPaladinSlamRadius(entity) {
  return isFallenPaladinAscended(entity) ? FP_CFG.slamRadiusAscend : FP_CFG.slamRadiusNormal;
}

// ============================================================================
// ХЕЛПЕРЫ УРОНА И ЩИТА
// ============================================================================
function applyFallenPaladinHeal(p, amount) {
  if (!p || p.state === 'dead' || amount <= 0) return 0;
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + amount);
  return Math.round(p.hp - before);
}

function absorbFallenPaladinShield(defender, dmg) {
  if (!defender || !isFallenPaladin(defender) || dmg <= 0) return dmg;
  if ((defender.fpShieldHp || 0) <= 0) return dmg;
  const absorbed = Math.min(defender.fpShieldHp, dmg);
  defender.fpShieldHp = Math.max(0, defender.fpShieldHp - absorbed);
  const rem = Math.max(0, Math.round(dmg - absorbed));
  emitParticles(defender.x, defender.y, '#a855f7', 6, 25, 110, 0.14, 0.3, 2.8);
  if (defender.fpShieldHp <= 0) {
    emitText(defender.x, defender.y - 42, 'ТЁМНЫЙ ЩИТ РАЗБИТ', '#c084fc', 0.92);
  }
  return rem;
}

function applyFallenPaladinEffectDamage(attacker, target, rawDmg, opts = {}) {
  if (!attacker || !target || target.state === 'dead' || target.invulnTimer > 0) return 0;
  if (isFriendly(attacker, target)) return 0;
  if (isDevGodModeFor(target) || isBossTransitionInvuln(target)) {
    emitText(target.x, target.y - 32, isBossTransitionInvuln(target) ? 'НЕУЯЗВИМ!' : 'НЕУЯЗВИМОСТЬ', '#ffd06b', 0.85);
    return 0;
  }

  let dmg = Math.max(1, Math.round(rawDmg));
  if (!opts.pierceArmor && target.armor > 0 && target.state !== 'stagger') {
    dmg = Math.max(1, Math.round(dmg * (1 - target.armor)));
  }
  if (attacker.isPlayer && typeof applyAltarAttackModifiers === 'function') {
    dmg = applyAltarAttackModifiers(attacker, target, dmg, {
      isHeavyOrSkill: !!opts.isHeavyOrSkill
    });
  }
  if (typeof applyJjkDamageModifiers === 'function') {
    dmg = applyJjkDamageModifiers(attacker, target, dmg, {
      dmgType: opts.dmgType || 'melee',
      dmgCategory: opts.dmgCategory || 'blade',
      pierceBarrier: !!opts.pierceBarrier
    });
    if (dmg <= 0) return 0;
  }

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

  if (attacker.isPlayer) {
    recordPlayerDamage(attacker, target, dealt);
    if (typeof onAltarSuccessfulHit === 'function') onAltarSuccessfulHit(attacker, target);
  }
  if (typeof onJjkDomainClashDamage === 'function') {
    onJjkDomainClashDamage(attacker, target, dealt, { dmgType: opts.dmgType || 'melee' });
  }
  if (target.hp <= 0) {
    handleEntityDeath(target, attacker);
  }
  return dealt;
}

// ============================================================================
// ПАССИВКА «ЖАТВА ДУШ» (ОСКОЛКИ ТЬМЫ 0/6)
// ============================================================================
function grantFallenPaladinShard(p, reason = '') {
  if (!p || !isFallenPaladin(p) || p.state === 'dead') return false;
  if (isFallenPaladinAscended(p)) return false;

  const prev = p.fpShards || 0;
  if (prev >= FP_CFG.maxShards) return false;

  p.fpShards = Math.min(FP_CFG.maxShards, prev + 1);
  const healAmt = applyFallenPaladinHeal(p, gameMode === 'pvp' ? FP_CFG.shardHealPvp : FP_CFG.shardHealPve);
  emitParticles(p.x, p.y, '#a855f7', 10, 24, 110, 0.2, 0.45, 3.0);

  if (p.fpShards >= FP_CFG.maxShards) {
    emitSfx('parry');
    emitText(p.x, p.y - 46, 'ОСКОЛКИ 6/6 — ВОЗНЕСЕНИЕ ГОТОВО!', '#e879f9', 1.15);
    emitLog(`${p.name} собрал 6/6 Осколков Тьмы — готово «Вознесение Падшего» [R / Q]!`, 'gold');
  } else if (healAmt > 0) {
    emitText(p.x, p.y - 36, `+1 ОСКОЛОК (${p.fpShards}/6) +${healAmt} ОЗ`, '#c084fc', 0.9);
  } else if (reason) {
    emitText(p.x, p.y - 36, `+1 ОСКОЛОК (${p.fpShards}/6)`, '#c084fc', 0.88);
  }
  return true;
}

function onFallenPaladinMeleeHit(attacker, defender) {
  if (!attacker || !isFallenPaladin(attacker)) return;
  if (!defender || isFriendly(attacker, defender)) return;
  if (isFallenPaladinAscended(attacker)) return;

  attacker.fpHitCount = (attacker.fpHitCount || 0) + 1;
  if (attacker.fpHitCount >= 2) {
    attacker.fpHitCount = 0;
    grantFallenPaladinShard(attacker, 'hit');
  }
}

function onFallenPaladinKill(killer, victim) {
  if (!killer || !isFallenPaladin(killer) || killer.state === 'dead') return;
  if (!victim || victim.isFpSkeleton || isFriendly(killer, victim)) return;

  const killHeal = applyFallenPaladinHeal(killer, gameMode === 'pvp' ? FP_CFG.killHealPvp : FP_CFG.killHealPve);
  if (killHeal > 0) {
    emitText(killer.x, killer.y - 26, `ЖАТВА +${killHeal} ОЗ`, '#d8b4fe', 0.92);
  }
  grantFallenPaladinShard(killer, 'kill');
}

function onFallenPaladinSkeletonDeath(skeleton) {
  if (!skeleton || !skeleton.isFpSkeleton) return;
  skeleton.state = 'dead';
  skeleton.hp = 0;
  emitParticles(skeleton.x, skeleton.y, '#9333ea', 16, 30, 145, 0.2, 0.48, 3.4);
  emitSfx('dodge');

  // Если скелет погиб не от жертвоприношения ульты — даём владельцу +1 Осколок Тьмы!
  if (!skeleton._fpSacrificed && skeleton.ownerId) {
    const owner =
      players.find((pl) => pl.id === skeleton.ownerId) ||
      enemies.find((en) => en.id === skeleton.ownerId);
    if (owner && isFallenPaladin(owner) && owner.state !== 'dead') {
      grantFallenPaladinShard(owner, 'skeleton');
    }
  }
}

// ============================================================================
// ПКМ — «ОПЛОТ ТЬМЫ» (ОТВЕТНЫЙ ТЁМНЫЙ УРОН ПРИ БЛОКЕ)
// ============================================================================
function onFallenPaladinBlockHit(defender, attacker) {
  if (!defender || !isFallenPaladin(defender)) return;
  if (!attacker || attacker.state === 'dead' || isFriendly(defender, attacker)) return;
  if ((defender.fpBlockRetaliateCd || 0) > 0) return;

  defender.fpBlockRetaliateCd = FP_CFG.blockRetaliateCd;
  const baseRetDmg = gameMode === 'pvp' ? FP_CFG.blockRetaliatePvp : FP_CFG.blockRetaliatePve;
  const retDmg = Math.max(
    1,
    Math.round(baseRetDmg * (typeof getPvpTierDmgMult === 'function' ? getPvpTierDmgMult(defender) : 1.0))
  );
  const dealt = applyFallenPaladinEffectDamage(defender, attacker, retDmg, {
    dmgType: 'melee',
    dmgCategory: 'cursed',
    pierceArmor: false,
    isHeavyOrSkill: false
  });
  emitParticles(attacker.x, attacker.y, '#a855f7', 12, 35, 165, 0.18, 0.42, 3.4);
  emitParticles(defender.x, defender.y, '#581c87', 8, 25, 120, 0.16, 0.36, 3.0);
  if (dealt > 0) {
    emitText(attacker.x, attacker.y - 38, `ОПЛОТ ТЬМЫ -${dealt}`, '#c084fc', 0.96);
  }
}

// ============================================================================
// ЛКМ — ТЁМНЫЙ МОЛОТ + УДЕРЖАНИЕ «РАСКОЛ ЗЕМЛИ» + ВОЛНА ТЬМЫ В УЛЬТЕ
// ============================================================================
function performFallenPaladinHammerSwing(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('fallen_paladin');
  const ascended = isFallenPaladinAscended(p);
  const cost = FP_CFG.lmbStamina;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    p.state = 'idle';
    p.stateTimer = 0;
    return;
  }

  const baseDmg = gameMode === 'pvp' ? FP_CFG.lmbDmgPvp : FP_CFG.lmbDmgPve;
  const tierDmgMult = typeof getPvpTierDmgMult === 'function' ? getPvpTierDmgMult(p) : 1.0;
  const dmg = Math.max(1, Math.round((ascended ? baseDmg * FP_CFG.ascendDmgMult : baseDmg) * tierDmgMult));
  const windup = ascended ? FP_CFG.lmbWindup * FP_CFG.ascendSwingSpeedMult : FP_CFG.lmbWindup;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'windup';
  p.stateTimer = 0;
  p.stateDuration = windup;
  p.attackType = ascended ? 'fp_ascend_swing' : 'slash';
  p.attackDamage = dmg;
  p.attackReach = FP_CFG.lmbReach;
  p.attackArc = FP_CFG.lmbArc;
  p.hitConnected = false;
  p.whiffed = false;
  p.hitTargets.clear();
  p.swingDir *= -1;
  p.attackOriginAngle = aimAngle;
  p.angle = aimAngle;
  attackSeqId++;
  p.currentAttackId = attackSeqId;

  spendStamina(p, cost);
  emitSfx(ascended ? 'swingHeavy' : 'swing');
}

function fireFallenPaladinDarkWave(p) {
  if (!p || !isFallenPaladinAscended(p)) return;
  const aim = p.attackOriginAngle;
  const innerR = FP_CFG.lmbReach;
  const outerR = FP_CFG.lmbReach + FP_CFG.ascendWaveExtraReach; // 88 + 65 = 153 px
  const waveDmg = Math.max(1, Math.round((p.attackDamage || FP_CFG.lmbDmgPve) * FP_CFG.ascendWaveDmgRatio));

  // Синхронизируемый визуальный эффект волны тёмной энергии
  if (typeof jjkSuperEffects !== 'undefined' && Array.isArray(jjkSuperEffects)) {
    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `fpw_${jjkSuperSeqId}`,
      kind: 'fp_dark_wave',
      phase: 'fire',
      ownerId: p.id,
      x: p.x,
      y: p.y,
      angle: aim,
      r1: innerR,
      r2: outerR,
      radius: outerR,
      timer: 0.28,
      maxTimer: 0.28,
      color: '#a855f7'
    });
  }

  emitParticles(
    p.x + Math.cos(aim) * (innerR + 24),
    p.y + Math.sin(aim) * (innerR + 24),
    '#a855f7',
    12,
    55,
    210,
    0.16,
    0.38,
    3.4
  );

  // Поражаем цели, попавшие только в краевую волну тьмы (не под сам молот)
  const candidates = [...players, ...enemies];
  for (const cand of candidates) {
    if (!cand || cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    if (p.hitTargets && p.hitTargets.has(cand.id)) continue;

    const d = dist(p.x, p.y, cand.x, cand.y);
    if (d <= innerR + cand.radius * 0.4 || d > outerR + cand.radius) continue;
    const angTo = Math.atan2(cand.y - p.y, cand.x - p.x);
    if (Math.abs(angleDiff(aim, angTo)) > FP_CFG.lmbArc * 0.56) continue;
    if (!hasLineOfSight(p.x, p.y, cand.x, cand.y)) continue;

    if (p.hitTargets) p.hitTargets.add(cand.id);
    const dealt = applyFallenPaladinEffectDamage(p, cand, waveDmg, {
      dmgType: 'ranged',
      dmgCategory: 'cursed',
      isHeavyOrSkill: false
    });
    if (dealt > 0) {
      const kbMult = cand.isBoss ? 0.35 : 0.85;
      cand.vx += Math.cos(angTo) * 140 * kbMult;
      cand.vy += Math.sin(angTo) * 140 * kbMult;
      emitParticles(cand.x, cand.y, '#c084fc', 8, 30, 150, 0.16, 0.35, 3.0);
      emitText(cand.x, cand.y - 34, `ВОЛНА ТЬМЫ -${dealt}`, '#c084fc', 0.92);
    }
  }
}

function triggerFallenPaladinEarthSlam(p) {
  const ascended = isFallenPaladinAscended(p);
  const slamRadius = getFallenPaladinSlamRadius(p);
  const rawDmg = gameMode === 'pvp' ? FP_CFG.slamDmgPvp : FP_CFG.slamDmgPve;
  const tierDmgMult = typeof getPvpTierDmgMult === 'function' ? getPvpTierDmgMult(p) : 1.0;
  const slamDmg = Math.max(1, Math.round((ascended ? rawDmg * FP_CFG.ascendDmgMult : rawDmg) * tierDmgMult));

  p.fpSlamCharge = 0;
  p.fpSlamCd = FP_CFG.slamCooldown * (typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0);
  spendStamina(p, FP_CFG.slamStamina);

  p.state = 'recovery';
  p.stateTimer = 0;
  p.stateDuration = ascended ? 0.28 : 0.36;
  p.vx *= 0.25;
  p.vy *= 0.25;

  // Декаль мощного проработанного кратера на полу (без звёздочки из трещин)
  if (typeof emitImpactCrater === 'function') {
    emitImpactCrater(p.x, p.y, Math.round(slamRadius * (ascended ? 0.78 : 0.72)), 'fp_shatter');
  }

  // Разрушаем ближние каменные колонны в радиусе удара
  if (typeof emitDestroyPillar === 'function' && Array.isArray(OBSTACLES)) {
    const pillarsToBreak = OBSTACLES.filter((rect) => {
      if (!rect || rect.kind !== 'pillar') return false;
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.5;
      return dist(p.x, p.y, cx, cy) <= slamRadius + Math.max(rect.w, rect.h) * 0.5;
    });
    for (const rect of pillarsToBreak) {
      emitDestroyPillar(rect, `${p.name} сокрушил преграду Расколом Земли!`);
    }
  }

  // Синхронизируемый мировой эффект Раскола Земли
  if (typeof jjkSuperEffects !== 'undefined' && Array.isArray(jjkSuperEffects)) {
    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `fps_${jjkSuperSeqId}`,
      kind: 'fp_earth_shatter',
      phase: ascended ? 'ascend' : 'normal',
      ownerId: p.id,
      x: p.x,
      y: p.y,
      angle: p.angle,
      radius: slamRadius,
      timer: 0.95,
      maxTimer: 0.95,
      color: ascended ? '#c084fc' : '#9333ea'
    });
  }

  emitHitstop(0.065);
  emitShake(ascended ? 11.5 : 8.5, 0.3);
  emitSfx('guardBreak');
  emitParticles(p.x, p.y, '#9333ea', ascended ? 32 : 22, 65, 290, 0.25, 0.65, 4.4);
  emitParticles(p.x, p.y, '#4c1d95', 16, 45, 210, 0.28, 0.7, 5.0);
  emitText(p.x, p.y - 48, ascended ? 'ВЕЛИКИЙ РАСКОЛ ЗЕМЛИ!' : 'РАСКОЛ ЗЕМЛИ!', '#e879f9', ascended ? 1.24 : 1.12);

  // Урон, отбрасывание и стаггер всем врагам в радиусе
  const candidates = [...players, ...enemies];
  for (const cand of candidates) {
    if (!cand || cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(p.x, p.y, cand.x, cand.y);
    if (d > slamRadius + cand.radius) continue;

    const dealt = applyFallenPaladinEffectDamage(p, cand, slamDmg, {
      dmgType: 'melee',
      dmgCategory: 'cursed',
      isHeavyOrSkill: true
    });
    if (dealt > 0) {
      onFallenPaladinMeleeHit(p, cand);
      const pushAng = d > 1 ? Math.atan2(cand.y - p.y, cand.x - p.x) : p.angle;
      const kbMult = cand.isBoss ? 0.38 : 1.0;
      cand.vx += Math.cos(pushAng) * (ascended ? 360 : 290) * kbMult;
      cand.vy += Math.sin(pushAng) * (ascended ? 360 : 290) * kbMult;
      const castingDom = typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand);
      if (!castingDom && !cand.isBoss && cand.state !== 'dead') {
        cand.state = 'stagger';
        cand.stateTimer = 0;
        cand.stateDuration = FP_CFG.slamStaggerDur;
        cand.blocking = false;
      }
      emitText(cand.x, cand.y - 34, `-${dealt}`, '#e879f9', 1.05);
    }
  }
}

function tryFallenPaladinAttack(p, aimAngle, inp) {
  if (!isFallenPaladin(p)) return false;
  const canStart =
    p.state === 'idle' ||
    (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.78);
  if (!canStart) return true;

  if (p.exhaustedTimer > 0 || p.stamina < 14) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }

  // Если ЛКМ не удерживается (например, бот или мгновенный клик) — сразу обычный взмах
  if (!inp || !inp.atkHold) {
    performFallenPaladinHammerSwing(p, aimAngle);
    return true;
  }

  // Переходим в удержание ЛКМ (короткое отпускание < 0.18с -> обычный взмах; удержание -> Раскол Земли)
  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'fp_slam_hold';
  p.stateTimer = 0;
  p.fpSlamCharge = 0;
  p.attackOriginAngle = aimAngle;
  p.angle = aimAngle;
  return true;
}

// ============================================================================
// E — «ЗОВ ПОГИБШИХ» (2 СОЮЗНЫХ ТЁМНЫХ СКЕЛЕТА)
// ============================================================================
function getFallenPaladinSkeletons(ownerId) {
  return enemies.filter((e) => e && e.isFpSkeleton && e.ownerId === ownerId && e.state !== 'dead');
}

function spawnFpSkeleton(owner, kind, spawnX, spawnY) {
  const arch = kind === 'archer' ? 'skeleton_archer' : 'skeleton_melee';
  fpSkelSeqId++;
  const skel = createEnemy(`fp_sk_${owner.id}_${fpSkelSeqId}`, spawnX, spawnY, arch, 1.0);
  const isPvp = gameMode === 'pvp';
  const baseHp =
    kind === 'archer'
      ? isPvp
        ? FP_CFG.skelArcherHpPvp
        : FP_CFG.skelArcherHpPve
      : isPvp
        ? FP_CFG.skelMeleeHpPvp
        : FP_CFG.skelMeleeHpPve;
  const baseDmg =
    kind === 'archer'
      ? isPvp
        ? FP_CFG.skelArcherDmgPvp
        : FP_CFG.skelArcherDmgPve
      : isPvp
        ? FP_CFG.skelMeleeDmgPvp
        : FP_CFG.skelMeleeDmgPve;
  const skelHpMult = isPvp && typeof getPvpTierHpMult === 'function' ? getPvpTierHpMult(owner) : 1.0;
  const skelDmgMult = isPvp && typeof getPvpTierDmgMult === 'function' ? getPvpTierDmgMult(owner) : 1.0;
  const hp = Math.max(1, Math.round(baseHp * skelHpMult));
  const dmg = Math.max(1, Math.round(baseDmg * skelDmgMult));

  skel.hp = hp;
  skel.maxHp = hp;
  skel.attackDamage = dmg;
  skel.isFpSkeleton = true;
  skel.fpSkeletonKind = kind;
  skel.ownerId = owner.id;
  skel.team = owner.team || owner.id;
  skel.name = kind === 'archer' ? 'ТЁМНЫЙ СКЕЛЕТ-ЛУЧНИК' : 'ТЁМНЫЙ СКЕЛЕТ-МЕЧНИК';
  skel.moveSpeed = kind === 'archer' ? 148 : 162;
  skel.angle = owner.angle;
  skel.targetAngle = owner.angle;
  skel.spiritAttackCd = 0.45;
  skel.fpBlockCd = 1.0;
  skel.fpDodgeCd = 1.5;
  skel.fpDodgeAngle = owner.angle;
  resolveCircleRects(skel);
  enemies.push(skel);

  emitParticles(skel.x, skel.y, '#9333ea', 16, 30, 145, 0.22, 0.5, 3.4);
  return skel;
}

function tryFallenPaladinSkill(p, aimAngle) {
  if (!isFallenPaladin(p)) return false;

  if (isFallenPaladinAscended(p)) {
    emitText(p.x, p.y - 38, 'В УЛЬТЕ ПРИЗЫВ ЗАБЛОКИРОВАН', '#e879f9', 0.96);
    return true;
  }
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return true;
  }
  if (p.exhaustedTimer > 0 || p.stamina < FP_CFG.summonStamina) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  spendStamina(p, FP_CFG.summonStamina);
  p.skillCooldown = FP_CFG.summonCd * (typeof getAltarCooldownMult === 'function' ? getAltarCooldownMult(p) : 1.0);

  const aliveSkels = getFallenPaladinSkeletons(p.id);
  const hasMelee = aliveSkels.find((s) => s.fpSkeletonKind === 'melee');
  const hasArcher = aliveSkels.find((s) => s.fpSkeletonKind === 'archer');

  const leftAng = aimAngle - 0.65;
  const rightAng = aimAngle + 0.65;
  const mx = clamp(p.x + Math.cos(leftAng) * 58, TILE + 24, WORLD_W - TILE - 24);
  const my = clamp(p.y + Math.sin(leftAng) * 58, TILE + 24, WORLD_H - TILE - 24);
  const ax = clamp(p.x + Math.cos(rightAng) * 58, TILE + 24, WORLD_W - TILE - 24);
  const ay = clamp(p.y + Math.sin(rightAng) * 58, TILE + 24, WORLD_H - TILE - 24);

  if (!hasMelee) {
    spawnFpSkeleton(p, 'melee', mx, my);
  } else {
    hasMelee.hp = hasMelee.maxHp;
    emitParticles(hasMelee.x, hasMelee.y, '#a855f7', 10, 20, 110, 0.2, 0.4, 3.0);
  }

  if (!hasArcher) {
    spawnFpSkeleton(p, 'archer', ax, ay);
  } else {
    hasArcher.hp = hasArcher.maxHp;
    emitParticles(hasArcher.x, hasArcher.y, '#a855f7', 10, 20, 110, 0.2, 0.4, 3.0);
  }

  emitSfx('necroSummon');
  emitShake(4.5, 0.16);
  emitText(p.x, p.y - 44, 'ЗОВ ПОГИБШИХ!', '#c084fc', 1.1);
  emitLog(`${p.name} призывает тёмных скелетов (Мечник и Лучник)!`, 'gold');
  return true;
}

// ============================================================================
// R / Q — «ВОЗНЕСЕНИЕ ПАДШЕГО» (ПРИ 6/6 ОСКОЛКОВ ТЬМЫ, БЕЗ КД!)
// ============================================================================
function tryFallenPaladinAscend(p) {
  if (!isFallenPaladin(p) || p.state === 'dead') return false;

  if (isFallenPaladinAscended(p)) {
    emitText(p.x, p.y - 38, `ВОЗНЕСЕНИЕ: ${p.fpAscendTimer.toFixed(1)}с`, '#e879f9', 0.94);
    return true;
  }
  if ((p.fpShards || 0) < FP_CFG.maxShards && !isDevInfSkillsFor(p)) {
    emitText(p.x, p.y - 38, `НУЖНО 6/6 ОСКОЛКОВ ТЬМЫ! (${p.fpShards || 0}/6)`, '#d8b4fe', 0.96);
    return true;
  }

  p.fpShards = 0;
  p.fpHitCount = 0;

  // Жертвоприношение всех живых скелетов этого Паладина (до 2)
  const mySkels = getFallenPaladinSkeletons(p.id).slice(0, 2);
  let sacrificed = 0;
  for (const sk of mySkels) {
    sk._fpSacrificed = true;
    sk.state = 'dead';
    sk.hp = 0;
    sacrificed++;
    emitParticles(sk.x, sk.y, '#e879f9', 20, 45, 195, 0.24, 0.58, 3.8);
    emitText(sk.x, sk.y - 30, 'ЖЕРТВА ТЬМЕ!', '#e879f9', 0.95);
  }

  const shieldTierMult = gameMode === 'pvp' && typeof getPvpTierHpMult === 'function' ? getPvpTierHpMult(p) : 1.0;
  const shieldPerSkel = Math.round(
    (gameMode === 'pvp' ? FP_CFG.ascendShieldPvp : FP_CFG.ascendShieldPve) * shieldTierMult
  );
  const shieldGain = sacrificed * shieldPerSkel;
  const totalDur = FP_CFG.ascendDuration + sacrificed * FP_CFG.ascendBonusPerSkel;

  p.fpAscendTimer = totalDur;
  p.fpShieldHp = shieldGain;

  if (typeof jjkSuperEffects !== 'undefined' && Array.isArray(jjkSuperEffects)) {
    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `fpa_${jjkSuperSeqId}`,
      kind: 'fp_ascend_burst',
      phase: 'ascend',
      ownerId: p.id,
      x: p.x,
      y: p.y,
      angle: p.angle,
      radius: 145,
      timer: 0.65,
      maxTimer: 0.65,
      color: '#c084fc'
    });
  }

  emitHitstop(0.075);
  emitShake(9.5, 0.32);
  emitSfx('guardBreak');
  emitParticles(p.x, p.y, '#c084fc', 36, 55, 260, 0.28, 0.72, 4.4);
  emitParticles(p.x, p.y, '#581c87', 22, 40, 190, 0.3, 0.75, 4.8);
  const bonusTxt =
    sacrificed > 0 ? ` (+${shieldGain} ЩИТ, ${totalDur.toFixed(0)}с)` : ` (${totalDur.toFixed(0)}с)`;
  emitText(p.x, p.y - 52, `ВОЗНЕСЕНИЕ ПАДШЕГО!${bonusTxt}`, '#f0abfc', 1.24);
  emitLog(`${p.name} вступает в «Вознесение Падшего»${bonusTxt}!`, 'gold');
  return true;
}

// ============================================================================
// ОБНОВЛЕНИЕ СОСТОЯНИЯ ПАДШЕГО ПАЛАДИНА И ИИ ЕГО СКЕЛЕТОВ
// ============================================================================
function updateFallenPaladinPreState(p, inp, dt) {
  if (!isFallenPaladin(p)) return;

  if ((p.fpSlamCd || 0) > 0) {
    p.fpSlamCd = Math.max(0, p.fpSlamCd - dt);
  }
  if ((p.fpBlockRetaliateCd || 0) > 0) {
    p.fpBlockRetaliateCd = Math.max(0, p.fpBlockRetaliateCd - dt);
  }
  if ((p.fpAscendTimer || 0) > 0) {
    p.fpAscendTimer = Math.max(0, p.fpAscendTimer - dt);
    if (Math.random() < 14 * dt) {
      emitParticles(
        p.x + (Math.random() - 0.5) * 26,
        p.y + (Math.random() - 0.5) * 26,
        Math.random() < 0.5 ? '#a855f7' : '#581c87',
        1,
        12,
        65,
        0.18,
        0.42,
        2.8
      );
    }
    if (p.fpAscendTimer <= 0) {
      p.fpShieldHp = 0;
      emitText(p.x, p.y - 38, 'ВОЗНЕСЕНИЕ УГАСЛО', '#a78bfa', 0.95);
    }
  }
}

function updateFallenPaladinCustomState(p, inp, ix, iy, dt) {
  if (!isFallenPaladin(p) || p.state !== 'fp_slam_hold') return false;

  p.fpSlamCharge = (p.fpSlamCharge || 0) + dt;
  p.angle = rotateToward(p.angle, inp.aim, 10 * dt);
  p.attackOriginAngle = p.angle;

  const moveSpeedMult =
    (typeof getAltarMoveSpeedMult === 'function' ? getAltarMoveSpeedMult(p) : 1.0) *
    getFallenPaladinSpeedMult(p);
  const slowWalk = (p.moveSpeed || 158) * 0.34 * moveSpeedMult;
  p.vx = lerp(p.vx, ix * slowWalk, 10 * dt);
  p.vy = lerp(p.vy, iy * slowWalk, 10 * dt);

  const needCharge = getFallenPaladinSlamChargeNeed(p);
  const canSlam = (p.fpSlamCd || 0) <= 0 && p.stamina >= FP_CFG.slamStamina;

  if (p.fpSlamCharge >= FP_CFG.slamHoldStart && Math.random() < 16 * dt) {
    emitParticles(
      p.x,
      p.y,
      canSlam ? '#c084fc' : '#64748b',
      1,
      20,
      90,
      0.16,
      0.34,
      2.8
    );
  }

  // Автосрабатывание Раскола Земли при полном заряде
  if (p.fpSlamCharge >= needCharge) {
    if (canSlam) {
      triggerFallenPaladinEarthSlam(p);
    } else {
      if ((p.fpSlamCd || 0) > 0) {
        emitText(p.x, p.y - 34, `РАСКОЛ КД: ${p.fpSlamCd.toFixed(1)}с`, '#d48b63', 0.86);
      } else {
        emitText(p.x, p.y - 34, 'НЕТ ВЫНОСЛИВОСТИ НА РАСКОЛ', '#d48b63', 0.86);
      }
      p.fpSlamCharge = 0;
      performFallenPaladinHammerSwing(p, p.angle);
    }
    return true;
  }

  // Отпускание ЛКМ до полного заряда -> обычный взмах молотом!
  if (!inp.atkHold) {
    p.fpSlamCharge = 0;
    performFallenPaladinHammerSwing(p, p.angle);
    return true;
  }

  return true;
}

function pickFpSkeletonTarget(e) {
  let best = null;
  let bestDist = Infinity;
  const candidates = [...players, ...enemies];
  for (const cand of candidates) {
    if (!cand || cand.id === e.id || cand.state === 'dead') continue;
    if (isFriendly(e, cand)) continue;
    const d = dist(e.x, e.y, cand.x, cand.y);
    if (d < bestDist) {
      bestDist = d;
      best = cand;
    }
  }
  return best;
}

function updateFpSkeletonAi(e, dt) {
  if (!e || !e.isFpSkeleton || e.state === 'dead') return;
  if (e.hp <= 0) {
    onFallenPaladinSkeletonDeath(e);
    return;
  }
  if ((e.spiritAttackCd || 0) > 0) e.spiritAttackCd = Math.max(0, e.spiritAttackCd - dt);
  if ((e.fpBlockCd || 0) > 0) e.fpBlockCd = Math.max(0, e.fpBlockCd - dt);
  if ((e.fpDodgeCd || 0) > 0) e.fpDodgeCd = Math.max(0, e.fpDodgeCd - dt);

  // Если владелец мёртв — скелет рассыпается
  const owner =
    players.find((pl) => pl.id === e.ownerId) ||
    enemies.find((en) => en.id === e.ownerId);
  if (!owner || owner.state === 'dead') {
    e._fpSacrificed = true;
    onFallenPaladinSkeletonDeath(e);
    return;
  }

  e.stateTimer += dt;

  if (e.state === 'stagger') {
    e.vx *= Math.pow(0.08, dt);
    e.vy *= Math.pow(0.08, dt);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    resolveCircleRects(e);
    return;
  }

  const target = pickFpSkeletonTarget(e);
  const isArcher = e.fpSkeletonKind === 'archer';

  if (e.state === 'guard') {
    e.vx *= Math.pow(0.06, dt);
    e.vy *= Math.pow(0.06, dt);
    if (target) {
      e.angle = rotateToward(e.angle, Math.atan2(target.y - e.y, target.x - e.x), 12 * dt);
    }
    e.aiLabel = 'БЛОК ТЬМЫ';
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    resolveCircleRects(e);
    return;
  }

  if (e.state === 'fp_dodge') {
    const spd = 365 * (1 - (e.stateTimer / Math.max(0.05, e.stateDuration || 0.22)) * 0.42);
    e.vx = Math.cos(e.fpDodgeAngle || 0) * spd;
    e.vy = Math.sin(e.fpDodgeAngle || 0) * spd;
    e.aiLabel = 'УКЛОНЕНИЕ';
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    resolveCircleRects(e);
    return;
  }

  if (e.state === 'windup') {
    e.vx *= Math.pow(0.06, dt);
    e.vy *= Math.pow(0.06, dt);
    if (target) {
      e.angle = rotateToward(e.angle, Math.atan2(target.y - e.y, target.x - e.x), 8 * dt);
      e.attackOriginAngle = e.angle;
    }
    if (e.stateTimer >= e.stateDuration) {
      if (isArcher) {
        if (target && target.state !== 'dead') {
          e.angle = Math.atan2(target.y - e.y, target.x - e.x);
          e.attackOriginAngle = e.angle;
        }
        const ang = e.attackOriginAngle;
        const sx = e.x + Math.cos(ang) * (e.radius + 10);
        const sy = e.y + Math.sin(ang) * (e.radius + 10);
        spawnProjectile(e, 'arrow', sx, sy, ang, e.attackDamage || 15, 560, 5);
        emitSfx('bowShot');
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.35;
        e.spiritAttackCd = 1.35;
      } else {
        e.state = 'active';
        e.stateTimer = 0;
        e.stateDuration = 0.1;
        e.hitTargets.clear();
        e.vx = Math.cos(e.attackOriginAngle) * 145;
        e.vy = Math.sin(e.attackOriginAngle) * 145;
        emitSlash(
          e.x,
          e.y,
          e.attackOriginAngle,
          e.attackArc || 1.5,
          e.swingDir || 1,
          e.attackReach || 70,
          'rgba(168, 85, 247, 0.72)',
          0.2
        );
        emitSfx('swing');
      }
    }
  } else if (e.state === 'active') {
    const candidates = [...players, ...enemies];
    for (const cand of candidates) {
      if (!cand || cand.id === e.id || cand.state === 'dead' || isFriendly(e, cand)) continue;
      checkMeleeHit(e, cand);
    }
    e.vx *= Math.pow(0.1, dt);
    e.vy *= Math.pow(0.1, dt);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'recovery';
      e.stateTimer = 0;
      e.stateDuration = 0.32;
      e.spiritAttackCd = 0.95;
    }
  } else if (e.state === 'recovery') {
    e.vx *= Math.pow(0.1, dt);
    e.vy *= Math.pow(0.1, dt);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
  } else {
    // idle: преследуем цель или держимся рядом с Падшим Паладином
    if (target) {
      const d = dist(e.x, e.y, target.x, target.y);
      const ang = Math.atan2(target.y - e.y, target.x - e.x);
      e.angle = rotateToward(e.angle, ang, 10 * dt);

      if (isArcher) {
        const wantRange = 250;
        const los = hasLineOfSight(e.x, e.y, target.x, target.y);
        if (d <= 390 && los && (e.spiritAttackCd || 0) <= 0) {
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.45;
          e.attackOriginAngle = ang;
          e.attackType = 'ranged';
        } else if (d < 150) {
          const flee = computeSteeredVelocity(e.x, e.y, -Math.cos(ang), -Math.sin(ang), e.moveSpeed, e.id, e.strafeDir || 1, e.radius);
          e.vx = lerp(e.vx, flee.vx, 8 * dt);
          e.vy = lerp(e.vy, flee.vy, 8 * dt);
          e.stepPhase += dt * 9;
        } else if (d > wantRange || !los) {
          const mv = computeSteeredVelocity(e.x, e.y, Math.cos(ang), Math.sin(ang), e.moveSpeed, e.id, e.strafeDir || 1, e.radius);
          e.vx = lerp(e.vx, mv.vx, 8 * dt);
          e.vy = lerp(e.vy, mv.vy, 8 * dt);
          e.stepPhase += dt * 9;
        } else {
          e.vx *= Math.pow(0.12, dt);
          e.vy *= Math.pow(0.12, dt);
        }
      } else {
        // Реакция Скелета-Мечника на замах врага: уклонение (КД 5.5с, шанс 35%) или блок (КД 4.5с, шанс 45%)
        const enemySwinging =
          (target.state === 'windup' || target.state === 'active') &&
          d <= 115 &&
          hasLineOfSight(e.x, e.y, target.x, target.y);
        if (enemySwinging && (e.fpDodgeCd || 0) <= 0 && d <= 105 && Math.random() < 0.35) {
          const sideSign = Math.random() < 0.5 ? 1 : -1;
          e.fpDodgeAngle = ang + sideSign * (PI * 0.58);
          e.fpDodgeCd = 5.5;
          e.invulnTimer = Math.max(e.invulnTimer || 0, 0.18);
          e.state = 'fp_dodge';
          e.stateTimer = 0;
          e.stateDuration = 0.22;
          emitSfx('dodge');
          emitParticles(e.x, e.y, '#c084fc', 8, 25, 110, 0.14, 0.3, 2.8);
          emitText(e.x, e.y - 28, 'УКЛОНЕНИЕ!', '#d8b4fe', 0.88);
        } else if (enemySwinging && (e.fpBlockCd || 0) <= 0 && Math.random() < 0.45) {
          e.fpBlockCd = 4.5;
          e.state = 'guard';
          e.stateTimer = 0;
          e.stateDuration = 0.55;
          e.angle = ang;
          emitSfx('block');
          emitText(e.x, e.y - 28, 'БЛОК!', '#c084fc', 0.85);
        } else {
          const reach = 64;
          if (d <= reach + target.radius && (e.spiritAttackCd || 0) <= 0 && hasLineOfSight(e.x, e.y, target.x, target.y)) {
            e.state = 'windup';
            e.stateTimer = 0;
            e.stateDuration = 0.28;
            e.attackOriginAngle = ang;
            e.attackReach = 70;
            e.attackArc = 1.5;
            e.attackType = 'slash';
            e.swingDir *= -1;
            e.hitTargets.clear();
          } else {
            const mv = computeSteeredVelocity(e.x, e.y, Math.cos(ang), Math.sin(ang), e.moveSpeed, e.id, e.strafeDir || 1, e.radius);
            e.vx = lerp(e.vx, mv.vx, 9 * dt);
            e.vy = lerp(e.vy, mv.vy, 9 * dt);
            e.stepPhase += dt * 10;
          }
        }
      }
      e.aiLabel = isArcher ? 'ЗАЛП ТЬМЫ' : 'НАТИСК ТЬМЫ';
    } else {
      const dOwn = dist(e.x, e.y, owner.x, owner.y);
      if (dOwn > 95) {
        const angOwn = Math.atan2(owner.y - e.y, owner.x - e.x);
        const mv = computeSteeredVelocity(e.x, e.y, Math.cos(angOwn), Math.sin(angOwn), e.moveSpeed * 0.9, e.id, e.strafeDir || 1, e.radius);
        e.vx = lerp(e.vx, mv.vx, 7 * dt);
        e.vy = lerp(e.vy, mv.vy, 7 * dt);
        e.angle = rotateToward(e.angle, angOwn, 8 * dt);
        e.stepPhase += dt * 8;
      } else {
        e.vx *= Math.pow(0.12, dt);
        e.vy *= Math.pow(0.12, dt);
      }
      e.aiLabel = 'СТРАЖ ПАЛАДИНА';
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}
