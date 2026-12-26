'use strict';
// БОЕВАЯ СИСТЕМА: БЛИЖНИЙ БОЙ, БЛОК, ПАРИРОВАНИЕ И СТАТУС-ЭФФЕКТЫ

// Единый роутер урона по боссам/мини-боссам (Некромант / Паладин / Колосс)
function tryApplyBossDamage(target, dmg, attacker) {
  if (!target) return false;
  if (target.archetype === 'miniboss_necro') {
    return typeof damageNecromancer === 'function' ? !!damageNecromancer(target, dmg, attacker) : false;
  }
  if (target.archetype === 'miniboss_paladin') {
    return typeof damagePaladin === 'function' ? !!damagePaladin(target, dmg, attacker) : false;
  }
  if (target.archetype === 'boss_knight') {
    return typeof damageColossus === 'function' ? !!damageColossus(target, dmg, attacker) : false;
  }
  return false;
}

// ============================================================================
// ПРОВЕРКА ПЕРЕСЕЧЕНИЯ СО СТЕНОЙ МАГМЫ (ДЛЯ БЛИЖНЕГО БОЯ И ИИ)
// ============================================================================
function isMagmaWallHostileTo(mw, entity) {
  if (!mw || !entity || mw.life <= 0) return false;
  if (entity.id === mw.ownerId) return false;
  const ownerProxy = {
    id: mw.ownerId,
    isPlayer: mw.ownerIsPlayer,
    team: mw.team
  };
  return !isFriendly(ownerProxy, entity);
}

function segmentIntersectsMagmaWall(x1, y1, x2, y2, mw, extraPad = 0) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const segLen = Math.hypot(dx, dy);
  const halfThick = (mw.thickness || 16) * 0.5 + extraPad;
  const innerR = Math.max(4, mw.radius - halfThick);
  const outerR = mw.radius + halfThick;
  const maxAng = mw.halfArc + 0.08;

  const steps = Math.max(4, Math.ceil(segLen / 6));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    const r = Math.hypot(px - mw.x, py - mw.y);
    if (r >= innerR && r <= outerR) {
      const ang = Math.atan2(py - mw.y, px - mw.x);
      if (Math.abs(angleDiff(mw.angle, ang)) <= maxAng) {
        return { x: px, y: py, wall: mw };
      }
    }
  }
  return null;
}

function findBlockingMagmaWall(entity, x1, y1, x2, y2, extraPad = 0) {
  if (!magmaWalls || magmaWalls.length === 0) return null;
  for (const mw of magmaWalls) {
    if (!isMagmaWallHostileTo(mw, entity)) continue;
    const hit = segmentIntersectsMagmaWall(x1, y1, x2, y2, mw, extraPad);
    if (hit) return hit;
  }
  return null;
}

function emitMagmaWallMeleeBlock(attacker, hitPoint, angleToDef) {
  emitSparks(hitPoint.x, hitPoint.y, angleToDef + PI, '#ff8b38', 6, 175);
  emitSfx('block');
  if (gameTime - (attacker.lastMagmaBlockTextTime || -99) > 0.65) {
    attacker.lastMagmaBlockTextTime = gameTime;
    emitText(hitPoint.x, hitPoint.y - 22, 'СТЕНА', '#ff9c4a', 0.9);
  }
}

// ============================================================================
// БОЕВАЯ СИСТЕМА: УДАР, БЛОК, ПАРИРОВАНИЕ, ФЛАНГ
// ============================================================================
function checkMeleeHit(attacker, defender) {
  if (isFriendly(attacker, defender)) return;
  if (defender.state === 'dead' || defender.invulnTimer > 0) return;
  if (attacker.hitTargets.has(defender.id)) return;

  const d = dist(attacker.x, attacker.y, defender.x, defender.y);
  if (d > attacker.attackReach + defender.radius) return;

  const angleToDef = Math.atan2(defender.y - attacker.y, defender.x - attacker.x);
  const diff = Math.abs(angleDiff(attacker.attackOriginAngle, angleToDef));
  if (diff > attacker.attackArc * 0.55) return;

  if (!hasLineOfSight(attacker.x, attacker.y, defender.x, defender.y)) return;

  // Враждебная «Стена магмы» блокирует ближний удар сквозь неё
  const magmaHit = findBlockingMagmaWall(attacker, attacker.x, attacker.y, defender.x, defender.y, 4);
  if (magmaHit) {
    attacker.hitTargets.add(defender.id);
    emitMagmaWallMeleeBlock(attacker, magmaHit, angleToDef);
    return;
  }

  // Враждебная «Дуга Искажения» (Stylenismo) полностью блокирует ближний удар сквозь неё
  const arcHit =
    typeof findBlockingStylenismoArc === 'function'
      ? findBlockingStylenismoArc(attacker, attacker.x, attacker.y, defender.x, defender.y, 4)
      : null;
  if (arcHit) {
    attacker.hitTargets.add(defender.id);
    if (typeof emitStylenismoArcBlock === 'function') {
      emitStylenismoArcBlock(attacker, arcHit, angleToDef);
    }
    return;
  }

  attacker.hitTargets.add(defender.id);
  attacker.hitConnected = true;

  if (isBossTransitionInvuln(defender)) {
    emitSfx('armorClank');
    emitSparks((attacker.x + defender.x) * 0.5, (attacker.y + defender.y) * 0.5, angleToDef + PI, '#ffd06b', 10, 210);
    emitText(defender.x, defender.y - 44, 'НЕУЯЗВИМ!', '#ffd06b', 0.95);
    return;
  }

  const isHeavy = !attacker.isPlayer && attacker.attackType === 'heavy';
  const isPunish = !attacker.isPlayer && attacker.attackType === 'punish';
  const isSpin = !attacker.isPlayer && attacker.attackType === 'boss_spin';
  const isUnparryable = isSpin;
  const hitMidX = (attacker.x + defender.x) * 0.5;
  const hitMidY = (attacker.y + defender.y) * 0.5;

  const angleFromDefToAtt = Math.atan2(attacker.y - defender.y, attacker.x - defender.x);
  const defFacingDiff = Math.abs(angleDiff(defender.angle, angleFromDefToAtt));
  const inFrontShieldArc = defFacingDiff <= 1.22;
  const isFlankHit = defFacingDiff > 1.38;

  const isHakariTriple = !!(attacker.isPlayer && attacker.heroClass === 'hakari' && (attacker.hakariTripleTimer || 0) > 0);
  if (isHakariTriple && ((defender.isPlayer && defender.blocking) || (!defender.isPlayer && defender.state === 'guard'))) {
    defender.blocking = false;
    defender.blockHoldDuration = 0;
    if (!defender.isPlayer && defender.state === 'guard') {
      defender.state = 'idle';
      defender.stateTimer = 0;
    }
    emitSfx('guardBreak');
    emitSparks(hitMidX, hitMidY, angleToDef, '#4ade80', 14, 240);
    emitText(defender.x, defender.y - 42, 'ТРОЙНОЙ КУЛАК: ПРОБИТИЕ!', '#4ade80', 1.04);
  }

  // 1. Защитник — игрок с поднятым щитом / блоком
  if (!isHakariTriple && defender.isPlayer && defender.blocking && defender.state === 'idle') {
    if (inFrontShieldArc) {
      const defHero = window.HeroCatalog.getHero(defender.heroClass);
      const blockAge = gameTime - defender.blockStartTime;
      const isParry = !isUnparryable && !!defHero.canParry && blockAge <= 0.21;

      if (isParry) {
        stats.parries++;
        recordPlayerStat(defender, 'parries', 1);
        spendStamina(defender, 6);
        if (!(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(attacker))) {
          attacker.state = 'stagger';
          attacker.stateTimer = 0;
          attacker.stateDuration = attacker.isPlayer
            ? gameMode === 'pvp'
              ? PVP_BALANCE.parryStunDuration
              : 1.05
            : 1.28;
        }
        attacker.vx = Math.cos(angleFromDefToAtt) * 160;
        attacker.vy = Math.sin(angleFromDefToAtt) * 160;

        emitHitstop(0.085);
        emitShake(7, 0.22);
        emitSfx('parry');
        emitSparks(hitMidX, hitMidY, angleFromDefToAtt, '#f6d57a', 18, 310);
        emitText(defender.x, defender.y - 34, 'ПАРИРОВАНИЕ!', '#f5d982', 1.15);
        emitLog(`${defender.name} парирует удар! ${attacker.name} оглушён.`, 'gold');
        triggerDuelistBloodHeal(defender);
        if (typeof isMeleeHeroForPveBalance === 'function' && isMeleeHeroForPveBalance(defender)) {
          const pveParryHeal = Math.min(14, Math.max(0, defender.maxHp - defender.hp));
          if (pveParryHeal > 0) defender.hp += pveParryHeal;
          defender.stamina = Math.min(defender.maxStamina, defender.stamina + 25);
          defender.exhaustedTimer = 0;
          emitParticles(defender.x, defender.y, '#7fe0a0', 10, 25, 110, 0.18, 0.4, 2.8);
          emitText(
            defender.x,
            defender.y - 52,
            pveParryHeal > 0 ? `+${pveParryHeal} ОЗ  +25 ВЫН` : '+25 ВЫН',
            '#8ef0aa',
            0.95
          );
        }
        return;
      }

      // Обычный блок (для непарируемых атак босса — блок держит, но пропускает небольшую часть урона)
      stats.blocks++;
      recordPlayerStat(defender, 'blocks', 1);
      const blockMult = defHero.blockMult || 1.0;
      const shieldBreakMult = attacker.isPlayer && typeof getAltarShieldDamageMult === 'function' ? getAltarShieldDamageMult(attacker) : 1.0;
      const staminaCost = Math.round((isHeavy ? 44 : isSpin ? 34 : isPunish ? 32 : 26) * blockMult * shieldBreakMult);
      if (!isDevInfStaminaFor(defender)) {
        defender.stamina -= staminaCost;
        defender.staminaDelay = 0.72;
      }
      defender.vx += Math.cos(angleToDef) * (isHeavy || isSpin ? 170 : 115);
      defender.vy += Math.sin(angleToDef) * (isHeavy || isSpin ? 170 : 115);

      if (defender.stamina <= 0) {
        defender.stamina = 0;
        defender.exhaustedTimer = 1.5;
        defender.blocking = false;
        defender.counterReadyTimer = 0;
        if (!(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(defender))) {
          defender.state = 'stagger';
          defender.stateTimer = 0;
          defender.stateDuration = 0.95;
        }
        const chipDmg = isHeavy || isSpin ? 16 : 8;
        if (!isDevGodModeFor(defender)) {
          defender.hp = Math.max(0, defender.hp - chipDmg);
          defender.hurtFlash = 0.25;
        }

        emitHitstop(0.07);
        emitShake(8, 0.25);
        emitSfx('guardBreak');
        emitSparks(hitMidX, hitMidY, angleToDef, '#ff9261', 16, 260);
        emitText(defender.x, defender.y - 34, 'ЩИТ ПРОБИТ!', '#ff7d66', 1.1);
        emitLog(`Щит ${defender.name} пробит!`, 'blood');
        if (defender.hp <= 0) handleEntityDeath(defender, attacker);
        return;
      }

      const B = window.BossCatalog.COLOSSUS;
      // Копейщик поглощает только 50% урона в блоке, Падший Паладин (Оплот Тьмы) — 75% урона + ответный тёмный урон!
      const isDarkBulwark = defHero.offhandKind === 'dark_bulwark';
      const chip = defHero.hasBlockCounter
        ? Math.max(1, Math.round(attacker.attackDamage * 0.5))
        : isDarkBulwark
          ? Math.max(1, Math.round(attacker.attackDamage * 0.25))
          : isSpin
            ? Math.max(4, Math.round(attacker.attackDamage * B.spinChipRatio))
            : isHeavy
              ? 4
              : 0;
      if (chip > 0 && !isDevGodModeFor(defender)) {
        const afterShieldChip =
          typeof absorbFallenPaladinShield === 'function' ? absorbFallenPaladinShield(defender, chip) : chip;
        if (afterShieldChip > 0) {
          defender.hp = Math.max(0, defender.hp - afterShieldChip);
          defender.hurtFlash = 0.16;
        }
      }
      if (isDarkBulwark && typeof onFallenPaladinBlockHit === 'function') {
        onFallenPaladinBlockHit(defender, attacker);
      }
      // Негативные эффекты (кровотечение Ассасина) проходят сквозь контрблок Копейщика
      if (defHero.hasBlockCounter && defender.hp > 0) {
        const isAssassinAtt =
          (attacker.isPlayer && window.HeroCatalog.getHero(attacker.heroClass).hasBleedPassive) ||
          (!attacker.isPlayer && attacker.archetype === 'assassin' && getDifficultyCfg().enemyPassives);
        if (isAssassinAtt) {
          if (attacker.comboHitTargetId === defender.id && (attacker.comboHitExpire || 0) > 0) {
            applyBleed(defender, attacker, 3.2);
            attacker.comboHitTargetId = '';
            attacker.comboHitExpire = 0;
          } else {
            attacker.comboHitTargetId = defender.id;
            attacker.comboHitExpire = 2.2;
          }
        }
      }
      emitHitstop(0.04);
      emitShake(isHeavy || isSpin ? 4.5 : 2.8, 0.14);
      emitSfx('block');
      emitSparks(hitMidX, hitMidY, angleFromDefToAtt, isSpin ? '#ff9c66' : '#c5d6e8', 11, 220);

      // Копейщик получает окно быстрой контратаки сразу после принятого в блок удара!
      if (blockAge <= 0.21) {
        recordPlayerStat(defender, 'parries', 1);
        triggerDuelistBloodHeal(defender);
      }
      if (defHero.hasBlockCounter) {
        defender.counterReadyTimer = 0.85;
        emitText(defender.x, defender.y - 32, `-${chip} КОНТРАТАКА!`, '#f5d982', 0.98);
      } else if (isDarkBulwark) {
        emitText(defender.x, defender.y - 32, `-${chip} ОПЛОТ ТЬМЫ`, '#c084fc', 0.94);
      } else {
        emitText(
          defender.x,
          defender.y - 30,
          isSpin ? `-${chip} БЛОК` : isHeavy ? 'ТЯЖЁЛЫЙ БЛОК' : 'БЛОК',
          isSpin ? '#ff9d6e' : '#b8cde0',
          0.9
        );
      }
      if (defender.hp <= 0) handleEntityDeath(defender, attacker);
      return;
    } else {
      emitText(defender.x, defender.y - 46, 'ОБХОД ЩИТА!', '#ff7a66', 1.0);
      emitLog(`${attacker.name} обошёл щит с фланга!`, 'blood');
    }
  }

  // 2. Защитник — ИИ в защитной стойке
  if (!isHakariTriple && !defender.isPlayer && defender.state === 'guard' && inFrontShieldArc) {
    // Тёмный Скелет-Мечник НикитыМекса гасит 60% урона в блоке (пропускает 40%), после чего сбрасывает стойку
    if (defender.isFpSkeleton) {
      const chipSkel = Math.max(1, Math.round(attacker.attackDamage * 0.4));
      defender.hp = Math.max(0, defender.hp - chipSkel);
      defender.hurtFlash = 0.16;
      defender.state = 'idle';
      defender.stateTimer = 0;
      defender.vx += Math.cos(angleToDef) * 115;
      defender.vy += Math.sin(angleToDef) * 115;
      emitHitstop(0.03);
      emitShake(2.6, 0.1);
      emitSfx('block');
      emitSparks(hitMidX, hitMidY, angleFromDefToAtt, '#c084fc', 10, 210);
      emitText(defender.x, defender.y - 30, `-${chipSkel} БЛОК`, '#d8b4fe', 0.9);
      if (defender.hp <= 0) handleEntityDeath(defender, attacker);
      return;
    }
    const defCfg = window.EnemyCatalog.getArchetype(defender.archetype);
    const diff = getDifficultyCfg();
    const eBlockMult = diff.enemyPassives ? defCfg.blockMult || 1.0 : 1.0;
    defender.stamina -= Math.round(28 * eBlockMult);
    defender.staminaDelay = 0.7;
    defender.vx += Math.cos(angleToDef) * 105;
    defender.vy += Math.sin(angleToDef) * 105;

    if (defender.stamina <= 0) {
      defender.stamina = 0;
      defender.state = 'stagger';
      defender.stateTimer = 0;
      defender.stateDuration = 1.05;
      emitHitstop(0.065);
      emitShake(6, 0.2);
      emitSfx('guardBreak');
      emitSparks(hitMidX, hitMidY, angleToDef, '#f3ca74', 15, 250);
      emitText(defender.x, defender.y - 34, 'ЗАЩИТА ПРОБИТА!', '#f3ca74', 1.05);
      emitLog(`Защита ${defender.name} пробита!`, 'gold');
      return;
    }

    emitHitstop(0.035);
    emitShake(3, 0.12);
    emitSfx('block');
    emitSparks(hitMidX, hitMidY, angleFromDefToAtt, '#c5d6e8', 10, 210);

    // Пассивка врага-Копейщика (на Сложной): быстрая контратака с пробитием брони после блока!
    if (diff.enemyPassives && defCfg.hasBlockCounter && defender.stamina >= 16) {
      emitText(defender.x, defender.y - 32, 'КОНТРАТАКА!', '#f5d982', 0.95);
      startEnemyAttack(defender, 'counter', angleFromDefToAtt);
    } else {
      emitText(defender.x, defender.y - 30, 'ОТРАЖЕНО', '#b8cde0', 0.9);
    }
    return;
  }

  // 2.5. Фронтальный щит Железного/Красного Колосса (Фазы 1–2): -80% урона спереди (±75°), фланг/спина — 100%!
  if (
    !defender.isPlayer &&
    defender.archetype === 'boss_knight' &&
    typeof isColossusFrontShieldBlocking === 'function' &&
    isColossusFrontShieldBlocking(defender, attacker.x, attacker.y)
  ) {
    const C = window.BossCatalog.COLOSSUS;
    const isStage2 = (defender.colossusStage || 1) === 2;
    let shieldDmg = Math.max(1, Math.round(attacker.attackDamage * (C.shieldDmgMult || 0.2)));
    if (attacker.isPlayer) {
      shieldDmg = applyAltarAttackModifiers(attacker, defender, shieldDmg, { isShieldHit: true });
    }
    emitHitstop(0.035);
    emitShake(3.2, 0.12);
    emitSfx('block');
    emitSparks(hitMidX, hitMidY, angleFromDefToAtt, isStage2 ? '#ff9d42' : '#c8d8eb', 12, 230);
    emitText(defender.x, defender.y - 44, 'ЩИТ!', isStage2 ? '#ffb454' : '#c8d8eb', 0.98);
    tryApplyBossDamage(defender, shieldDmg, attacker);
    if (attacker.isPlayer) onAltarSuccessfulHit(attacker, defender);
    return;
  }

  // 3. Чистое попадание
  let dmg = attacker.attackDamage;
  let tag = '';
  let tagColor = '#e86868';
  let armorMitigated = false;

  if (defender.state === 'stagger') {
    const staggerMult = gameMode === 'pvp' ? PVP_BALANCE.staggerCounterMult : 1.55;
    dmg = Math.round(dmg * staggerMult);
    tag = 'КОНТРУДАР!';
    tagColor = '#f5d47a';
  } else if (isPunish) {
    tag = 'НАКАЗАНИЕ!';
    tagColor = '#ff7359';
    stats.punishesTaken++;
  } else if (isFlankHit) {
    const isAssassinAttacker =
      (!attacker.isPlayer && attacker.archetype === 'assassin') ||
      (attacker.isPlayer && attacker.heroClass === 'assassin');
    const flankMult = isAssassinAttacker ? 1.35 : 1.25;
    dmg = Math.round(dmg * flankMult);
    tag = 'ФЛАНГ!';
    tagColor = '#f0945b';
  }

  // Броня (Босса или закалённые латы Рыцаря/Стража) снижает обычные удары, но пробивается в оглушении или пробивающими выпадами Копейщика
  const hakariHitMode = attacker.isPlayer && attacker.heroClass === 'hakari' ? attacker.hakariLastHitMode || 'phys' : '';
  if (isHakariTriple) {
    const tripleDmgMult = (attacker.hakariJackpotTimer || 0) > 0 ? 1.1 : 1.2;
    dmg = Math.max(1, Math.round(dmg * tripleDmgMult));
  } else if (hakariHitMode === 'phys') {
    dmg = Math.max(1, Math.round(dmg * 1.25));
  }
  const hakariPurePierce = isHakariTriple || hakariHitMode === 'pure';
  const piercesArmor =
    attacker.attackType === 'counter' ||
    attacker.attackType === 'enemy_spear_pierce' ||
    attacker.attackType === 'samurai_ult' ||
    hakariPurePierce;
  const hasPartialPierce = !piercesArmor && (attacker.armorPierceTimer || 0) > 0;
  const hasMahoPierce = !piercesArmor && !hasPartialPierce && attacker.isPlayer && attacker.heroClass === 'mahoraga';
  if (isHakariTriple && !tag) {
    tag = 'ТРОЙНОЙ КУЛАК!';
    tagColor = '#4ade80';
  } else if (hakariPurePierce && !tag) {
    tag = 'ЧИСТЫЙ!';
    tagColor = '#4ade80';
  }
  if (piercesArmor && defender.armor > 0) {
    tag = 'ПРОБИТИЕ!';
    tagColor = '#f5d982';
  } else if (defender.armor > 0 && defender.state !== 'stagger') {
    const effArmor = hasPartialPierce ? defender.armor * 0.4 : hasMahoPierce ? defender.armor * 0.6 : defender.armor;
    dmg = Math.max(1, Math.round(dmg * (1 - effArmor)));
    armorMitigated = !hasPartialPierce && !hasMahoPierce;
    if (hasPartialPierce) {
      tag = 'ПРОБИТИЕ 60%';
      tagColor = '#9ad4ff';
    } else if (hasMahoPierce) {
      tag = 'ПРОБИТИЕ 40%';
      tagColor = '#ffe07d';
    } else if (!tag) {
      tag = 'БРОНЯ';
      tagColor = '#9cb0c4';
    }
  }

  if (isDevGodModeFor(defender)) {
    emitText(defender.x, defender.y - 28, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.85);
    return;
  }

  if (attacker.isPlayer) {
    const isHeavyOrSkillHit =
      isHeavy ||
      isSpin ||
      attacker.attackType === 'samurai_charge' ||
      attacker.attackType === 'samurai_ult' ||
      attacker.attackType === 'counter';
    const isShieldTarget =
      (defender.necroShieldHp || 0) > 0 ||
      (defender.paladinShieldHp || 0) > 0 ||
      defender.blocking;
    dmg = applyAltarAttackModifiers(attacker, defender, dmg, {
      isHeavyOrSkill: isHeavyOrSkillHit,
      isShieldHit: isShieldTarget
    });
  }

  // Пассивка Юдзи Итадори «Чёрная молния» (18% на ЛКМ или гарантированно раз в 2.0с внутри своей Территории)
  let isItadoriBlackFlash = false;
  if (
    attacker.isPlayer &&
    attacker.heroClass === 'itadori' &&
    typeof rollItadoriBlackFlash === 'function' &&
    rollItadoriBlackFlash(attacker)
  ) {
    isItadoriBlackFlash = true;
    dmg = Math.max(1, Math.round(dmg * 1.65));
    tag = 'ЧЁРНАЯ МОЛНИЯ!';
    tagColor = '#ff2e4c';
  }

  let meleePierceBarrier = false;
  if (typeof applyJjkDamageModifiers === 'function') {
    const mahoBarrierPierce =
      attacker.isPlayer &&
      attacker.heroClass === 'mahoraga' &&
      typeof isMahoragaAdaptedToTarget === 'function' &&
      isMahoragaAdaptedToTarget(attacker, defender);
    if (mahoBarrierPierce) {
      attacker.jjkLastTech = 'mahoraga_pierce';
    }
    const p2BarrierPierce =
      typeof doesJjkPack2PierceBarrier === 'function' && doesJjkPack2PierceBarrier(attacker);
    meleePierceBarrier = mahoBarrierPierce || p2BarrierPierce || hakariPurePierce;
    let meleeCat;
    if (isItadoriBlackFlash) meleeCat = 'black_flash';
    else if (attacker.isPlayer && attacker.heroClass === 'kashimo') {
      meleeCat = (attacker.kashimoAmberTimer || 0) > 0 ? 'kashimo_elec_ult' : 'kashimo_elec';
    } else if (attacker.isPlayer && attacker.heroClass === 'hakari') {
      meleeCat = hakariPurePierce ? 'hakari_pure' : 'fist';
    } else if (attacker.isPlayer && attacker.heroClass === 'mahito') {
      meleeCat = 'mahito_soul';
    }
    dmg = applyJjkDamageModifiers(attacker, defender, dmg, {
      dmgType: 'melee',
      dmgCategory: meleeCat,
      pierceBarrier: meleePierceBarrier
    });
    if (dmg <= 0) return;
  }

  // Ответный шок цикличной электрической ауры Касимо при атаке в ближнем бою (пробивные удары игнорируют)
  if (defender.isPlayer && defender.heroClass === 'kashimo' && typeof triggerKashimoAuraRetaliation === 'function') {
    triggerKashimoAuraRetaliation(defender, attacker, true, meleePierceBarrier);
  }

  if (tryApplyBossDamage(defender, dmg, attacker)) {
    if (attacker.isPlayer) onAltarSuccessfulHit(attacker, defender);
    return;
  }

  const prevHp = defender.hp;
  const minDefHp = typeof isHakariJackpotImmortal === 'function' && isHakariJackpotImmortal(defender) ? 1 : 0;
  defender.hp = Math.max(minDefHp, defender.hp - dmg);
  if (attacker.isPlayer) recordPlayerDamage(attacker, defender, prevHp - defender.hp);
  if (typeof onJjkDomainClashDamage === 'function') {
    onJjkDomainClashDamage(attacker, defender, dmg, { dmgType: 'melee' });
  }
  defender.hurtFlash = 0.24;
  const kbMult = defender.isBoss ? 0.35 : 1.0;
  defender.vx += Math.cos(angleToDef) * (isHeavy ? 210 : 155) * kbMult;
  defender.vy += Math.sin(angleToDef) * (isHeavy ? 210 : 155) * kbMult;

  const defenderCastingDomain = typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(defender);
  if (defender.state === 'drinking' && !defenderCastingDomain) {
    defender.state = 'stagger';
    defender.stateTimer = 0;
    defender.stateDuration = defender.isBoss ? 0.85 : 0.65;
    emitText(defender.x, defender.y - 46, 'ЛЕЧЕНИЕ СБИТО!', '#f5d47a', 1.05);
    emitLog(`Удар прервал глоток зелья (${defender.name})!`, defender.isPlayer ? 'blood' : 'gold');
  } else if (!attacker.isPlayer && attacker.attackType === 'enemy_bash' && defender.state !== 'stagger' && !defenderCastingDomain) {
    defender.state = 'stagger';
    defender.stateTimer = 0;
    defender.stateDuration = 0.65;
    emitText(defender.x, defender.y - 46, 'ОГЛУШЁН ТАРАНОМ!', '#f5d47a', 1.0);
  } else if (defender.state === 'stagger') {
    defender.stateTimer = Math.max(defender.stateTimer, defender.stateDuration - 0.22);
  }

  if (attacker.isPlayer) {
    stats.hitsLanded++;
    onAltarSuccessfulHit(attacker, defender);
    const attHero = window.HeroCatalog.getHero(attacker.heroClass);
    // Пакет 2 JJK: эффекты Чёрной молнии Итадори
    if (isItadoriBlackFlash && typeof triggerItadoriBlackFlashEffects === 'function') {
      triggerItadoriBlackFlashEffects(attacker, defender);
    }
    // Пакет 2 JJK: Тодзи — кровотечение Кинжалом на 1-й удар + вампиризм каждый 3-й удар в Пробуждении
    if (attacker.heroClass === 'toji') {
      if ((attacker.tojiWeapon || 'dagger') === 'dagger' && defender.hp > 0 && defender.state !== 'dead') {
        applyBleed(defender, attacker, 3.5, 4);
      }
      if (typeof onTojiSuccessfulHit === 'function') {
        onTojiSuccessfulHit(attacker);
      }
    }
    // Пакет 3 JJK: Махито (стаки души / Проклятие души), Касимо (шок / цепная молния / инверсия), Хакари (Магия)
    if (typeof onJjkPack3MeleeHit === 'function') {
      onJjkPack3MeleeHit(attacker, defender);
    }
    // Падший Паладин: Жатва Душ (+1 Осколок Тьмы за каждые 2 попадания молотом)
    if (typeof onFallenPaladinMeleeHit === 'function') {
      onFallenPaladinMeleeHit(attacker, defender);
    }
    // Пассивка Ассасина: 2 быстрых попадания подряд накладывают Кровотечение
    if (attHero.hasBleedPassive && defender.hp > 0) {
      if (attacker.comboHitTargetId === defender.id && (attacker.comboHitExpire || 0) > 0) {
        applyBleed(defender, attacker, 3.2);
        attacker.comboHitTargetId = '';
        attacker.comboHitExpire = 0;
      } else {
        attacker.comboHitTargetId = defender.id;
        attacker.comboHitExpire = 2.2;
      }
    }
    // Пассивка Берсерка: вампиризм +4 ОЗ за попадание в Ярости
    if (attacker.enraged && attHero.rageLifesteal > 0 && attacker.hp > 0 && attacker.hp < attacker.maxHp) {
      const steal = Math.min(attacker.maxHp - attacker.hp, attHero.rageLifesteal);
      if (steal > 0) {
        attacker.hp += steal;
        emitText(attacker.x, attacker.y - 30, `+${steal} ОЗ`, '#e86464', 0.85);
      }
    }
    // Пассивка Самурая «Глубокая рана»: 3 быстрых удара (стаки без таймера) → +13 доп. урона и замедление!
    if (attacker.heroClass === 'samurai' && attacker.attackType === 'slash' && defender.state !== 'dead') {
      defender.samuraiStacks = (defender.samuraiStacks || 0) + 1;
      if (defender.samuraiStacks >= 3) {
        defender.samuraiStacks = 0;
        const isPvp = gameMode === 'pvp';
        const woundDur = isPvp ? PVP_BALANCE.samuraiWoundDuration : 2.4;
        const woundPct = isPvp ? Math.round((1 - PVP_BALANCE.samuraiWoundSlowMult) * 100) : 32;
        defender.woundSlowTimer = Math.max(defender.woundSlowTimer || 0, woundDur);
        const woundDmg = Math.max(1, Math.round(13 * getPvpTierDmgMult(attacker))); // ~68% от быстрой атаки (19)
        emitSfx('hit');
        emitParticles(defender.x, defender.y, '#3efcd8', 18, 45, 200, 0.22, 0.5, 3.8);
        emitParticles(defender.x, defender.y, '#d62839', 12, 35, 160, 0.2, 0.45, 3.4);
        emitText(defender.x, defender.y - 46, `РАНА! -${woundDmg} • ЗАМЕДЛЕН`, '#4affdf', 1.15);
        emitLog(`Глубокая рана Самурая срабатывает на ${defender.name} (+${woundDmg} ур., −${woundPct}% скорости)!`, 'gold');
        if (tryApplyBossDamage(defender, woundDmg, attacker)) {
          // Урон по боссу обработан единым роутером
        } else if (!isDevGodModeFor(defender)) {
          const prevWoundHp = defender.hp;
          defender.hp = Math.max(0, defender.hp - woundDmg);
          recordPlayerDamage(attacker, defender, prevWoundHp - defender.hp);
          defender.hurtFlash = 0.26;
          if (defender.hp <= 0) handleEntityDeath(defender, attacker);
        }
      } else {
        emitText(defender.x, defender.y - 42, `РАНА ${defender.samuraiStacks}/3`, '#5efce0', 0.85);
      }
    }
  } else if (getDifficultyCfg().enemyPassives) {
    // Пассивки врагов (только на Сложной): Ассасин — Кровотечение после 2 быстрых попаданий, Берсерк — вампиризм +4 ОЗ в Ярости
    if (attacker.archetype === 'assassin' && defender.hp > 0) {
      if (attacker.comboHitTargetId === defender.id && (attacker.comboHitExpire || 0) > 0) {
        applyBleed(defender, attacker, 3.2);
        attacker.comboHitTargetId = '';
        attacker.comboHitExpire = 0;
      } else {
        attacker.comboHitTargetId = defender.id;
        attacker.comboHitExpire = 2.2;
      }
    }
    if (attacker.archetype === 'berserker' && attacker.enraged && attacker.hp > 0 && attacker.hp < attacker.maxHp) {
      const steal = Math.min(attacker.maxHp - attacker.hp, 4);
      if (steal > 0) {
        attacker.hp += steal;
        emitText(attacker.x, attacker.y - 30, `+${steal} ОЗ`, '#e86464', 0.85);
      }
    }
    // Вампиризм вражеского Ассасина при активном «Теневом проколе» (+4% макс. ОЗ, кап +7 для баланса коопа) + пробитие 60% брони на 3.5с
    if (attacker.attackType === 'enemy_pierce') {
      attacker.armorPierceTimer = 3.5;
      if (attacker.hp > 0 && attacker.hp < attacker.maxHp) {
        const healAmt = Math.min(attacker.maxHp - attacker.hp, Math.max(3, Math.min(7, Math.round(attacker.maxHp * 0.04))));
        if (healAmt > 0) {
          attacker.hp += healAmt;
          emitText(attacker.x, attacker.y - 30, `+${healAmt} ОЗ`, '#e86464', 0.88);
        }
      }
    }
  }
  if (defender.isPlayer) stats.hitsTaken++;

  emitLog(
    `${attacker.name} наносит ${dmg} урона по ${defender.name}${tag ? ` (${tag})` : ''}.`,
    defender.isPlayer ? 'blood' : tag ? 'gold' : 'steel'
  );

  emitHitstop(isHeavy || defender.state === 'stagger' ? 0.068 : 0.045);
  emitShake(isHeavy ? 8 : 5.5, isHeavy ? 0.24 : 0.16);
  emitSfx(armorMitigated ? 'armorClank' : isHeavy ? 'hitHeavy' : 'hit');
  emitSparks(
    defender.x,
    defender.y,
    angleToDef,
    armorMitigated ? '#c8d6e6' : '#b82126',
    isHeavy ? 18 : 12,
    230
  );
  emitBlood(defender.x, defender.y, angleToDef, isHeavy || dmg >= 40);

  emitText(defender.x, defender.y - 26, `-${dmg}`, '#eb4b4e', dmg >= 40 ? 1.2 : 1.0);
  if (tag) {
    emitText(defender.x, defender.y - 46, tag, tagColor, 0.95);
  }

  if (defender.hp <= 0) {
    handleEntityDeath(defender, attacker);
  }
}


function pointInRect(x, y, r, pad = 0) {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

// ============================================================================
// ОГНЕННЫЕ МЕХАНИКИ: ВЗРЫВНАЯ ВОЛНА, АУРА ОГНЯ И ПАССИВКА «ГОРЕНИЕ»
// ============================================================================
function applyBurn(target, ownerProxy, duration = 3.0) {
  if (!target || target.state === 'dead') return;
  const debuffMult =
    typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(target, false) : 1.0;
  const effDur = Math.min(Math.max(duration, 3.0), 3.2) * debuffMult;
  const wasBurning = (target.burnTimer || 0) > 0;
  target.burnTimer = Math.max(target.burnTimer || 0, effDur);
  if (!wasBurning) {
    target.burnTick = 0.75;
    emitText(target.x, target.y - 44, 'ГОРЕНИЕ!', '#ff8438', 0.85);
  }
  target.burnOwner = {
    id: ownerProxy.id,
    name: ownerProxy.name,
    isPlayer: !!ownerProxy.isPlayer,
    heroClass: ownerProxy.heroClass || '',
    team: ownerProxy.team,
    x: ownerProxy.x || target.x,
    y: ownerProxy.y || target.y
  };
}

function applyBleed(target, ownerProxy, duration = 3.2, dmgPerTick = 4) {
  if (!target || target.state === 'dead') return;
  const debuffMult =
    typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(target, false) : 1.0;
  const effDur = duration * debuffMult;
  const wasBleeding = (target.bleedTimer || 0) > 0;
  target.bleedTimer = Math.max(target.bleedTimer || 0, effDur);
  target.bleedDmg = Math.max(target.bleedDmg || 4, dmgPerTick || 4);
  if (!wasBleeding) {
    target.bleedTick = 0.8;
    emitText(target.x, target.y - 48, 'КРОВОТЕЧЕНИЕ!', '#d93842', 0.9);
    emitLog(`${target.name} истекает кровью!`, 'blood');
  }
  target.bleedOwner = {
    id: ownerProxy.id,
    name: ownerProxy.name,
    isPlayer: !!ownerProxy.isPlayer,
    heroClass: ownerProxy.heroClass || '',
    team: ownerProxy.team,
    x: ownerProxy.x || target.x,
    y: ownerProxy.y || target.y
  };
}

function applyParalyze(target, duration = 1.2) {
  if (!target || target.state === 'dead') return;
  const debuffMult =
    typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(target, false) : 1.0;
  const effDur = duration * debuffMult;
  const wasSlowed = (target.slowTimer || 0) > 0;
  target.slowTimer = Math.max(target.slowTimer || 0, effDur);
  if (!wasSlowed) {
    emitText(target.x, target.y - 44, 'ПАРАЛИЧ!', '#9be07a', 0.86);
  }
}

function applyRandomCurse(target) {
  if (!target || !target.isPlayer || target.state === 'dead' || isDevNoDebuffsFor(target)) return;
  const N = window.BossCatalog.NECROMANCER;
  const debuffMult =
    typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(target, false) : 1.0;
  if (Math.random() < 0.5) {
    const dur = Math.round(N.nauseaDuration * debuffMult * 10) / 10;
    target.nauseaTimer = Math.max(target.nauseaTimer || 0, dur);
    emitText(target.x, target.y - 48, 'ПРОКЛЯТИЕ: ТОШНОТА!', '#c682ff', 1.02);
    emitLog(`${target.name} под проклятием тошноты (${dur} с)!`, 'blood');
  } else {
    const dur = Math.round(N.invertDuration * debuffMult * 10) / 10;
    target.invertTimer = Math.max(target.invertTimer || 0, dur);
    emitText(target.x, target.y - 48, 'ПРОКЛЯТИЕ: ИНВЕРСИЯ!', '#d88aff', 1.05);
    emitLog(`${target.name} дезориентирован: управление инвертировано (${dur} с)!`, 'blood');
  }
}

function updateStatusEffects(e, dt) {
  if (!e || e.state === 'dead') return;
  updateBurn(e, dt);
  if (e.state === 'dead') return;

  if ((e.bleedTimer || 0) > 0) {
    e.bleedTimer = Math.max(0, e.bleedTimer - dt);
    e.bleedTick -= dt;
    if (Math.random() < 6 * dt) {
      particles.push({
        x: e.x + (Math.random() - 0.5) * e.radius * 1.2,
        y: e.y + (Math.random() - 0.5) * e.radius,
        vx: (Math.random() - 0.5) * 18,
        vy: 12 + Math.random() * 20,
        life: 0.28,
        maxLife: 0.28,
        color: '#c41d26',
        size: 2.5
      });
    }
    if (e.bleedTick <= 0 && e.bleedTimer > 0) {
      e.bleedTick = 0.8;
      if (isBossTransitionInvuln(e)) return;
      let bleedDmg = e.bleedDmg || 4;
      if (e.bleedOwner && e.bleedOwner.isPlayer) {
        bleedDmg = Math.max(1, Math.round(bleedDmg * getPvpTierDmgMult(e.bleedOwner)));
      }
      if (typeof applyJjkDamageModifiers === 'function') {
        const bleedCat = e.bleedOwner && e.bleedOwner.heroClass === 'sukuna' ? 'sukuna_slash' : 'blade';
        bleedDmg = applyJjkDamageModifiers(e.bleedOwner, e, bleedDmg, { dmgType: 'dot', dmgCategory: bleedCat });
      }
      if (tryApplyBossDamage(e, bleedDmg, e.bleedOwner || { x: e.x, y: e.y, isPlayer: false, name: 'Кровотечение' })) {
        return;
      }
      const prevHp = e.hp;
      e.hp = Math.max(0, e.hp - bleedDmg);
      if (e.bleedOwner && e.bleedOwner.isPlayer) recordPlayerDamage(e.bleedOwner, e, prevHp - e.hp);
      e.hurtFlash = Math.max(e.hurtFlash, 0.1);
      emitText(e.x, e.y - 24, `-${bleedDmg}`, '#d93842', 0.85);
      if (e.hp <= 0) {
        const killer = e.bleedOwner || { x: e.x, y: e.y, isPlayer: false, name: 'Кровотечение' };
        handleEntityDeath(e, killer);
        return;
      }
    }
  }

  if ((e.bleedTimer || 0) <= 0) {
    e.bleedDmg = 4;
  }

  if ((e.slowTimer || 0) > 0) {
    e.slowTimer = Math.max(0, e.slowTimer - dt);
    if (Math.random() < 5 * dt) {
      particles.push({
        x: e.x + (Math.random() - 0.5) * e.radius * 1.3,
        y: e.y + (Math.random() - 0.5) * e.radius,
        vx: (Math.random() - 0.5) * 14,
        vy: -14 - Math.random() * 14,
        life: 0.24,
        maxLife: 0.24,
        color: '#9be07a',
        size: 2.2
      });
    }
  }

  if (typeof updateJjkPack3StatusEffects === 'function') {
    updateJjkPack3StatusEffects(e, dt);
  }
  if (typeof updateJjkPack4StatusEffects === 'function') {
    updateJjkPack4StatusEffects(e, dt);
  }
}

function updateBurn(e, dt) {
  if (!e || e.state === 'dead' || (e.burnTimer || 0) <= 0) return;
  if (isBossTransitionInvuln(e)) return;
  e.burnTimer = Math.max(0, e.burnTimer - dt);
  e.burnTick -= dt;

  if (Math.random() < 7 * dt) {
    particles.push({
      x: e.x + (Math.random() - 0.5) * e.radius * 1.4,
      y: e.y + (Math.random() - 0.5) * e.radius,
      vx: (Math.random() - 0.5) * 24,
      vy: -28 - Math.random() * 28,
      life: 0.25 + Math.random() * 0.2,
      maxLife: 0.45,
      color: Math.random() < 0.5 ? '#ff6a2b' : '#ffb84d',
      size: 2.6
    });
  }

  if (e.burnTick <= 0 && e.burnTimer > 0) {
    e.burnTick = 0.75;
    const baseBurnTick =
      e.burnOwner && e.burnOwner.isPlayer
        ? Math.max(1, Math.round(4 * getPvpTierDmgMult(e.burnOwner)))
        : 3;
    let burnDmg = mitigateAltarHazardDamage(e, baseBurnTick);
    if (typeof applyJjkDamageModifiers === 'function') {
      const burnCat = e.burnOwner && e.burnOwner.heroClass === 'sukuna' ? 'sukuna_slash' : 'hakari_pure';
      burnDmg = applyJjkDamageModifiers(e.burnOwner, e, burnDmg, { dmgType: 'dot', dmgCategory: burnCat });
    }
    if (tryApplyBossDamage(e, burnDmg, e.burnOwner || { x: e.x, y: e.y, isPlayer: false, name: 'Пламя' })) {
      return;
    }
    const prevHp = e.hp;
    e.hp = Math.max(0, e.hp - burnDmg);
    if (e.burnOwner && e.burnOwner.isPlayer) recordPlayerDamage(e.burnOwner, e, prevHp - e.hp);
    e.hurtFlash = Math.max(e.hurtFlash, 0.1);
    emitText(e.x, e.y - 24, `-${burnDmg}`, '#ff9442', 0.85);
    if (e.hp <= 0) {
      const killer = e.burnOwner || { x: e.x, y: e.y, isPlayer: false, name: 'Пламя' };
      handleEntityDeath(e, killer);
    }
  }
}


