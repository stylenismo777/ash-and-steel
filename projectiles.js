'use strict';
// СНАРЯДЫ, ОГНЕННЫЕ ШАРЫ, ВЗРЫВНЫЕ ВОЛНЫ И ЗОНЫ ОГНЯ

// ============================================================================
// СНАРЯДЫ (СТРЕЛЫ ЛУЧНИКА, ОГНЕННЫЕ СФЕРЫ МАГА)
// ============================================================================
function spawnProjectile(owner, kind, x, y, angle, damage, speed, radius, extra = null) {
  projSeqId++;
  projectiles.push({
    id: `pr${projSeqId}`,
    ownerId: owner.id,
    ownerName: owner.name,
    ownerIsPlayer: !!owner.isPlayer,
    ownerIsFpSkeleton: !!owner.isFpSkeleton,
    ownerIsGetoSpirit: !!owner.isGetoSpirit,
    ownerEntityId: owner.ownerId || '',
    ownerHeroClass: owner.heroClass || '',
    noParalyze: owner.archetype === 'skeleton_archer' && !owner.isFpSkeleton,
    team: owner.team || '',
    kind, // 'arrow' | 'fireball' | 'bolt' | 'skull'
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    speed,
    angle,
    damage,
    radius,
    charged: !!(extra && extra.charged),
    predatorRollSeq: extra && extra.predatorRollSeq ? extra.predatorRollSeq : 0,
    fromClone: !!(extra && extra.fromClone),
    hitIds: extra && extra.hitIds ? extra.hitIds : null,
    homingTargetId: extra && extra.homingTargetId ? extra.homingTargetId : '',
    life: extra && extra.life ? extra.life : kind === 'skull' ? window.BossCatalog.NECROMANCER.skullLife : 2.2
  });
  emitSfx(kind === 'fireball' || kind === 'skull' || kind === 'jjk_red' || kind === 'jjk_purple' ? 'fireball' : 'bow');
}


function detonateFireball(pr, directHitId = null) {
  const blastRadius = 66;
  const blastDamage = 12;
  const ownerProxy = {
    id: pr.ownerId,
    name: pr.ownerName,
    isPlayer: pr.ownerIsPlayer,
    isFpSkeleton: !!pr.ownerIsFpSkeleton,
    isGetoSpirit: !!pr.ownerIsGetoSpirit,
    ownerId: pr.ownerEntityId || '',
    heroClass: pr.ownerHeroClass || '',
    team: pr.team || '',
    x: pr.x,
    y: pr.y
  };

  emitFireRing(pr.x, pr.y, blastRadius, 0.28);
  emitImpactCrater(pr.x, pr.y, 34, 'fire');
  emitDebris(pr.x, pr.y, 5, '#665850', 65, 185, 3.2);
  emitSfx('fireHit');
  emitShake(5.5, 0.16);
  emitParticles(pr.x, pr.y, '#ff6829', 16, 45, 210, 0.22, 0.48, 3.6);
  emitParticles(pr.x, pr.y, '#ffc252', 10, 30, 150, 0.18, 0.36, 2.8);

  // Ударная волна наносит урон всем враждебным целям в радиусе (кроме уже получившей прямой удар)
  const diff = getDifficultyCfg();
  const scaledBlast = pr.ownerIsPlayer
    ? Math.max(1, Math.round(blastDamage * getPvpTierDmgMult(ownerProxy)))
    : Math.max(1, Math.round(blastDamage * diff.damageMult));
  for (const cand of [...players, ...enemies]) {
    if (cand.id === pr.ownerId || cand.id === directHitId || cand.state === 'dead' || cand.invulnTimer > 0 || isDevGodModeFor(cand) || isBossTransitionInvuln(cand)) continue;
    if (isFriendly(ownerProxy, cand)) continue;
    const d = dist(pr.x, pr.y, cand.x, cand.y);
    if (d <= blastRadius + cand.radius) {
      let finalBlast = pr.ownerIsPlayer
        ? applyAltarAttackModifiers(ownerProxy, cand, scaledBlast, { consumePredator: false })
        : mitigateAltarHazardDamage(cand, scaledBlast);
      if (typeof applyJjkDamageModifiers === 'function') {
        finalBlast = applyJjkDamageModifiers(ownerProxy, cand, finalBlast, 'ranged');
      }
      if (tryApplyBossDamage(cand, finalBlast, ownerProxy)) {
        if (necroCutscene || paladinCutscene || colossusCutscene) return;
        continue;
      }
      const prevHp = cand.hp;
      cand.hp = Math.max(0, cand.hp - finalBlast);
      if (pr.ownerIsPlayer) recordPlayerDamage(ownerProxy, cand, prevHp - cand.hp);
      cand.hurtFlash = 0.2;
      const pushAngle = Math.atan2(cand.y - pr.y, cand.x - pr.x);
      const kbMult = cand.isBoss ? 0.25 : 0.8;
      cand.vx += Math.cos(pushAngle) * 145 * kbMult;
      cand.vy += Math.sin(pushAngle) * 145 * kbMult;
      emitText(cand.x, cand.y - 26, `-${finalBlast} ВЗРЫВ`, '#ff7d38', 0.95);
      if (pr.ownerIsPlayer || diff.enemyPassives) {
        applyBurn(cand, ownerProxy, 3.0);
      }
      if (cand.hp <= 0) {
        handleEntityDeath(cand, ownerProxy);
      }
    }
  }

  // Остаточная огненная аура на месте разрыва
  fzSeqId++;
  fireZones.push({
    id: `fz${fzSeqId}`,
    x: clamp(pr.x, TILE + 18, WORLD_W - TILE - 18),
    y: clamp(pr.y, TILE + 18, WORLD_H - TILE - 18),
    radius: 44,
    life: 2.6,
    maxLife: 2.6,
    tickTimer: 0.45,
    ownerId: pr.ownerId,
    ownerName: pr.ownerName,
    ownerIsPlayer: pr.ownerIsPlayer,
    ownerIsFpSkeleton: !!pr.ownerIsFpSkeleton,
    ownerIsGetoSpirit: !!pr.ownerIsGetoSpirit,
    ownerEntityId: pr.ownerEntityId || '',
    team: pr.team || ''
  });
  if (fireZones.length > 8) fireZones.shift();
}

function triggerBossPhase2Blast(e) {
  const B = window.BossCatalog.COLOSSUS;
  const dmgScale = getDifficultyCfg().damageMult;
  const rad = B.phase2Radius;

  emitFireRing(e.x, e.y, rad, 0.45);
  emitFireRing(e.x, e.y, rad * 0.55, 0.32);
  emitSfx('fireHit');
  emitSfx('guardBreak');
  emitShake(12, 0.36);
  emitParticles(e.x, e.y, '#ff5924', 34, 90, 320, 0.3, 0.65, 4.4);
  emitParticles(e.x, e.y, '#ffd06b', 20, 60, 220, 0.22, 0.5, 3.2);

  // Полностью расколотый круг кратера на земле + разлёт камней + разрушение ближайших преград!
  emitCraterCircle(e.x, e.y, rad);
  emitDebris(e.x, e.y, 24, '#6e645b', 115, 350, 5.4);
  const pillarsToBreak = OBSTACLES.filter((rect) => {
    if (rect.kind !== 'pillar') return false;
    const cx = clamp(e.x, rect.x, rect.x + rect.w);
    const cy = clamp(e.y, rect.y, rect.y + rect.h);
    return dist(e.x, e.y, cx, cy) <= rad;
  });
  for (const rect of pillarsToBreak) {
    emitDestroyPillar(rect);
  }

  for (const p of getBossDamageTargets()) {
    if (p.state === 'dead' || p.invulnTimer > 0) continue;
    const d = dist(e.x, e.y, p.x, p.y);
    if (d <= rad + p.radius) {
      const pushAngle = d > 1 ? Math.atan2(p.y - e.y, p.x - e.x) : 0;
      const t = clamp(d / rad, 0, 1);
      let fullDmg = Math.max(8, Math.round(lerp(B.phase2DmgMax, B.phase2DmgMin, t) * dmgScale));

      // Отбрасываем игрока за пределы ударной волны
      const targetDist = rad + p.radius + 24;
      const extraDist = Math.max(0, targetDist - d);
      p.x = clamp(p.x + Math.cos(pushAngle) * (extraDist * 0.65), TILE + p.radius, WORLD_W - TILE - p.radius);
      p.y = clamp(p.y + Math.sin(pushAngle) * (extraDist * 0.65), TILE + p.radius, WORLD_H - TILE - p.radius);
      p.vx += Math.cos(pushAngle) * (340 + extraDist * 2.2);
      p.vy += Math.sin(pushAngle) * (340 + extraDist * 2.2);
      resolveCircleRects(p);

      if (isDevGodModeFor(p)) {
        emitText(p.x, p.y - 30, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.9);
        continue;
      }

      const angleFromPToBoss = Math.atan2(e.y - p.y, e.x - p.x);
      const inFront = Math.abs(angleDiff(p.angle, angleFromPToBoss)) <= 1.25;
      if (p.isPlayer && p.blocking && p.state === 'idle' && inFront) {
        const defHero = window.HeroCatalog.getHero(p.heroClass);
        const blockMult = defHero.blockMult || 1.0;
        if (!isDevInfStaminaFor(p)) {
          p.stamina -= Math.round(32 * blockMult);
          p.staminaDelay = 0.75;
        }
        const chip = Math.max(5, Math.round(fullDmg * B.phase2ChipRatio));
        p.hp = Math.max(0, p.hp - chip);
        p.hurtFlash = 0.22;
        if (p.stamina <= 0) {
          p.stamina = 0;
          p.exhaustedTimer = 1.4;
          p.blocking = false;
          p.state = 'stagger';
          p.stateTimer = 0;
          p.stateDuration = 0.75;
          emitText(p.x, p.y - 42, `-${chip} ЩИТ ПРОБИТ!`, '#ff7d66', 1.05);
        } else if (defHero.hasBlockCounter) {
          p.counterReadyTimer = 0.85;
          emitText(p.x, p.y - 34, `-${chip} КОНТРАТАКА!`, '#f5d982', 0.98);
        } else {
          emitText(p.x, p.y - 32, `-${chip} ВОЛНА`, '#ff9b5e', 0.98);
        }
        if (p.hp <= 0) handleEntityDeath(p, e);
      } else {
        if (p.armor > 0 && p.state !== 'stagger') {
          fullDmg = Math.max(1, Math.round(fullDmg * (1 - p.armor)));
        }
        p.hp = Math.max(0, p.hp - fullDmg);
        p.hurtFlash = 0.3;
        if (p.isPlayer) stats.hitsTaken++;
        emitText(p.x, p.y - 34, `-${fullDmg} ВОЛНА!`, '#ff5842', 1.15);
        emitBlood(p.x, p.y, pushAngle, true);
        if (p.hp <= 0) handleEntityDeath(p, e);
      }
    }
  }

  // Босс входит во 2-ю фазу и лечится до 60% ОЗ
  e.bossPhase = 2;
  const targetHp = Math.round(e.maxHp * B.phase2HealRatio);
  const healed = Math.max(0, targetHp - e.hp);
  e.hp = Math.max(e.hp, targetHp);
  e.stamina = e.maxStamina;
  e.exhaustedTimer = 0;
  e.crossbowCooldown = 1.4;
  e.slamCooldown = 1.8;
  e.spinCooldown = 2.5;
  emitText(e.x, e.y - 46, healed > 0 ? `ФАЗА II! +${healed} ОЗ` : 'ФАЗА II!', '#ff9d42', 1.25);
  emitLog(`ЖЕЛЕЗНЫЙ КОЛОСС переходит во II фазу (+${healed} ОЗ) и достаёт арбалет!`, 'blood');
}

function spawnGroundWave(owner, angle, damage) {
  const B = window.BossCatalog.COLOSSUS;
  gwSeqId++;
  const rawDmg = Number(damage);
  const safeDamage =
    Number.isFinite(rawDmg) && rawDmg > 0
      ? Math.round(rawDmg)
      : Math.max(1, Math.round((B.slamDamage || 44) * getDifficultyCfg().damageMult));
  const sx = owner.x + Math.cos(angle) * (owner.radius + 14);
  const sy = owner.y + Math.sin(angle) * (owner.radius + 14);
  const ownerStage = owner && owner.archetype === 'boss_knight' ? owner.colossusStage || 1 : 0;
  const theme = ownerStage >= 5 ? 'red_demon' : ownerStage >= 3 ? 'demon' : 'flame';
  const seed = Math.floor(Math.random() * 1e9);
  groundWaves.push({
    id: `gw${gwSeqId}`,
    x: sx,
    y: sy,
    startX: sx,
    startY: sy,
    lastCrackX: sx,
    lastCrackY: sy,
    crackStepIndex: 0,
    angle,
    speed: B.slamSpeed,
    maxDist: B.slamRange,
    width: B.slamWidth,
    damage: safeDamage,
    ownerId: owner.id,
    ownerName: owner.name,
    ownerIsPlayer: owner.isPlayer,
    team: owner.team,
    theme,
    seed,
    hitIds: new Set()
  });
}

function updateGroundWaves(dt) {
  const B = window.BossCatalog.COLOSSUS;
  for (let i = groundWaves.length - 1; i >= 0; i--) {
    if (i >= groundWaves.length) {
      i = groundWaves.length - 1;
      if (i < 0) break;
    }
    const gw = groundWaves[i];
    if (!gw) continue;
    gw.x += Math.cos(gw.angle) * gw.speed * dt;
    gw.y += Math.sin(gw.angle) * gw.speed * dt;
    const traveled = dist(gw.startX, gw.startY, gw.x, gw.y);

    // Постоянные трещины на полу по ходу разлома
    if (dist(gw.lastCrackX, gw.lastCrackY, gw.x, gw.y) >= 26) {
      gw.crackStepIndex = (gw.crackStepIndex || 0) + 1;
      emitGroundCrack(gw.lastCrackX, gw.lastCrackY, gw.x, gw.y, gw.width, (gw.seed || 0) + gw.crackStepIndex * 131);
      gw.lastCrackX = gw.x;
      gw.lastCrackY = gw.y;
    }

    const isDemonWave = gw.theme === 'demon';
    const isRedDemonWave = gw.theme === 'red_demon';

    if (Math.random() < 34 * dt) {
      const perp = gw.angle + PI * 0.5;
      const off = (Math.random() - 0.5) * gw.width;
      particles.push({
        x: gw.x + Math.cos(perp) * off,
        y: gw.y + Math.sin(perp) * off,
        vx: (Math.random() - 0.5) * 65,
        vy: -40 - Math.random() * 65,
        life: 0.26 + Math.random() * 0.2,
        maxLife: 0.46,
        color: isDemonWave
          ? Math.random() < 0.5 ? '#ff4d8c' : '#5e0c28'
          : isRedDemonWave
            ? Math.random() < 0.5 ? '#ff3858' : '#4a070b'
            : Math.random() < 0.45 ? '#ff7a33' : '#786c63',
        size: 3.4 + Math.random() * 2.2
      });
    }

    // Разрушение преград (колонны / саркофаги / обелиск) во 2-й фазе Босса!
    const hitPillars = OBSTACLES.filter((rect) => rect.kind === 'pillar' && pointInRect(gw.x, gw.y, rect, gw.width * 0.35));
    for (const rect of hitPillars) {
      emitDestroyPillar(rect);
    }

    // Столкновение с внешней стеной арены -> оставляем трещины на стене и останавливаем разлом
    let hitWall = false;
    for (const rect of OBSTACLES) {
      if (rect.kind === 'wall' && pointInRect(gw.x, gw.y, rect, 12)) {
        hitWall = true;
        break;
      }
    }
    if (hitWall || traveled >= gw.maxDist) {
      if (dist(gw.lastCrackX, gw.lastCrackY, gw.x, gw.y) > 4) {
        gw.crackStepIndex = (gw.crackStepIndex || 0) + 1;
        emitGroundCrack(gw.lastCrackX, gw.lastCrackY, gw.x, gw.y, gw.width, (gw.seed || 0) + gw.crackStepIndex * 131);
      }
      if (hitWall) {
        emitWallCrack(gw.x, gw.y, gw.angle);
        emitParticles(gw.x, gw.y, isDemonWave ? '#ff4d8c' : isRedDemonWave ? '#ff3858' : '#8c8075', 16, 45, 190, 0.22, 0.46, 4.0);
        emitShake(5.5, 0.16);
      } else {
        emitParticles(gw.x, gw.y, isDemonWave ? '#ff4d8c' : isRedDemonWave ? '#ff3858' : '#ff7d38', 10, 35, 140, 0.18, 0.38, 3.2);
      }
      groundWaves.splice(i, 1);
      continue;
    }

    const ownerProxy = { id: gw.ownerId, name: gw.ownerName, isPlayer: gw.ownerIsPlayer, team: gw.team, x: gw.x, y: gw.y };
    for (const cand of [...players, ...enemies]) {
      if (cand.id === gw.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
      if (gw.hitIds.has(cand.id) || isFriendly(ownerProxy, cand)) continue;
      if (dist(gw.x, gw.y, cand.x, cand.y) <= gw.width * 0.52 + cand.radius) {
        gw.hitIds.add(cand.id);
        if (isDevGodModeFor(cand)) {
          emitText(cand.x, cand.y - 28, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.85);
          continue;
        }
        const angleFromCandToWave = Math.atan2(gw.startY - cand.y, gw.startX - cand.x);
        const inFront = Math.abs(angleDiff(cand.angle, angleFromCandToWave)) <= 1.25;
        if (cand.isPlayer && cand.blocking && cand.state === 'idle' && inFront) {
          const defHero = window.HeroCatalog.getHero(cand.heroClass);
          const blockMult = defHero.blockMult || 1.0;
          if (!isDevInfStaminaFor(cand)) {
            cand.stamina -= Math.round(26 * blockMult);
            cand.staminaDelay = 0.7;
          }
          const chip = mitigateAltarHazardDamage(cand, Math.max(4, Math.round(gw.damage * B.slamChipRatio)));
          cand.hp = Math.max(0, cand.hp - chip);
          cand.hurtFlash = 0.18;
          cand.vx += Math.cos(gw.angle) * 110;
          cand.vy += Math.sin(gw.angle) * 110;
          emitSfx('block');
          emitSparks(cand.x, cand.y, angleFromCandToWave, isDemonWave ? '#ff7cab' : isRedDemonWave ? '#ff6b7a' : '#ff9c66', 10, 210);
          if (cand.stamina <= 0) {
            cand.stamina = 0;
            cand.exhaustedTimer = 1.4;
            cand.blocking = false;
            cand.state = 'stagger';
            cand.stateTimer = 0;
            cand.stateDuration = 0.8;
            emitSfx('guardBreak');
            emitText(cand.x, cand.y - 42, `-${chip} ЩИТ ПРОБИТ!`, '#ff7d66', 1.05);
          } else if (defHero.hasBlockCounter) {
            cand.counterReadyTimer = 0.85;
            emitText(cand.x, cand.y - 32, `-${chip} КОНТРАТАКА!`, '#f5d982', 0.96);
          } else {
            emitText(cand.x, cand.y - 30, `-${chip} БЛОК`, '#ff9c66', 0.92);
          }
          if (cand.hp <= 0) handleEntityDeath(cand, ownerProxy);
        } else {
          let dmg = gw.damage;
          if (cand.armor > 0 && cand.state !== 'stagger') {
            dmg = Math.max(1, Math.round(dmg * (1 - cand.armor)));
          }
          dmg = mitigateAltarHazardDamage(cand, dmg);
          if (typeof applyJjkDamageModifiers === 'function') {
            dmg = applyJjkDamageModifiers(ownerProxy, cand, dmg, 'ranged');
          }
          cand.hp = Math.max(0, cand.hp - dmg);
          cand.hurtFlash = 0.24;
          cand.vx += Math.cos(gw.angle) * B.slamKnockback;
          cand.vy += Math.sin(gw.angle) * B.slamKnockback;
          if (cand.isPlayer) stats.hitsTaken++;
          emitSfx('hit');
          emitShake(5.5, 0.16);
          emitBlood(cand.x, cand.y, gw.angle, true);
          emitText(cand.x, cand.y - 28, `-${dmg} РАЗЛОМ`, isDemonWave ? '#ff5c94' : isRedDemonWave ? '#ff4757' : '#ff773d', 1.05);
          emitLog(`${gw.ownerName} накрывает ${cand.name} ударной волной на ${dmg} урона!`, 'blood');
          if (cand.hp <= 0) handleEntityDeath(cand, ownerProxy);
        }
      }
    }
  }
}

function updateFireZones(dt) {
  for (let i = fireZones.length - 1; i >= 0; i--) {
    if (i >= fireZones.length) {
      i = fireZones.length - 1;
      if (i < 0) break;
    }
    const fz = fireZones[i];
    if (!fz) continue;
    fz.life -= dt;
    if (fz.life <= 0) {
      fireZones.splice(i, 1);
      continue;
    }

    if (Math.random() < 8 * dt) {
      const a = Math.random() * TAU;
      const r = Math.random() * fz.radius * 0.85;
      particles.push({
        x: fz.x + Math.cos(a) * r,
        y: fz.y + Math.sin(a) * r,
        vx: (Math.random() - 0.5) * 18,
        vy: -22 - Math.random() * 24,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        color: Math.random() < 0.5 ? '#ff5924' : '#ffaa3d',
        size: 2.6
      });
    }

    fz.tickTimer -= dt;
    if (fz.tickTimer <= 0) {
      fz.tickTimer = 0.55;
      const ownerProxy = {
        id: fz.ownerId,
        name: fz.ownerName,
        isPlayer: fz.ownerIsPlayer,
        isFpSkeleton: !!fz.ownerIsFpSkeleton,
        isGetoSpirit: !!fz.ownerIsGetoSpirit,
        ownerId: fz.ownerEntityId || '',
        heroClass: fz.ownerHeroClass || '',
        team: fz.team || '',
        x: fz.x,
        y: fz.y
      };
      for (const cand of [...players, ...enemies]) {
        if (cand.id === fz.ownerId || cand.state === 'dead' || cand.invulnTimer > 0 || isDevGodModeFor(cand) || isBossTransitionInvuln(cand)) continue;
        if (isFriendly(ownerProxy, cand)) continue;
        if (dist(fz.x, fz.y, cand.x, cand.y) <= fz.radius + cand.radius * 0.6) {
          const diff = getDifficultyCfg();
          let tickDmg = fz.ownerIsPlayer
            ? Math.max(1, Math.round(4 * getPvpTierDmgMult(ownerProxy)))
            : mitigateAltarHazardDamage(cand, Math.max(1, Math.round(4 * diff.damageMult)));
          if (typeof applyJjkDamageModifiers === 'function') {
            tickDmg = applyJjkDamageModifiers(ownerProxy, cand, tickDmg, 'dot');
          }
          if (tryApplyBossDamage(cand, tickDmg, ownerProxy)) {
            if (necroCutscene || paladinCutscene || colossusCutscene) return;
            continue;
          }
          const prevHp = cand.hp;
          cand.hp = Math.max(0, cand.hp - tickDmg);
          if (fz.ownerIsPlayer) recordPlayerDamage(ownerProxy, cand, prevHp - cand.hp);
          cand.hurtFlash = Math.max(cand.hurtFlash, 0.12);
          emitText(cand.x, cand.y - 24, `-${tickDmg}`, '#ff7b36', 0.85);
          if (fz.ownerIsPlayer || diff.enemyPassives) {
            applyBurn(cand, ownerProxy, 2.25);
          }
          if (cand.hp <= 0) {
            handleEntityDeath(cand, ownerProxy);
          }
        }
      }
    }
  }
}

function updateProjectiles(dt) {
  const removeProjectile = (proj) => {
    const idx = projectiles.indexOf(proj);
    if (idx !== -1) projectiles.splice(idx, 1);
  };

  for (let i = projectiles.length - 1; i >= 0; i--) {
    if (necroCutscene || paladinCutscene || colossusCutscene) break;
    if (i >= projectiles.length) {
      i = projectiles.length - 1;
      if (i < 0) break;
    }
    const pr = projectiles[i];
    if (!pr) continue;
    // Враждебная «Дуга Искажения» (Stylenismo) полностью поглощает любые вражеские снаряды
    if (typeof findBlockingStylenismoArc === 'function' && typeof stylenismoArcs !== 'undefined' && stylenismoArcs.length > 0) {
      const prOwnerArc = {
        id: pr.ownerId,
        isPlayer: pr.ownerIsPlayer,
        isFpSkeleton: !!pr.ownerIsFpSkeleton,
        isGetoSpirit: !!pr.ownerIsGetoSpirit,
        ownerId: pr.ownerEntityId || '',
        team: pr.team || ''
      };
      const nextX = pr.x + (pr.vx || 0) * dt;
      const nextY = pr.y + (pr.vy || 0) * dt;
      const arcHit = findBlockingStylenismoArc(prOwnerArc, pr.x, pr.y, nextX, nextY, (pr.radius || 6) + 6);
      if (arcHit) {
        emitParticles(arcHit.x, arcHit.y, '#c084fc', 12, 30, 150, 0.14, 0.32, 3.0);
        emitSparks(arcHit.x, arcHit.y, normalizeAngle((pr.angle || 0) + PI), '#e9d5ff', 8, 200);
        emitSfx('block');
        projectiles.splice(i, 1);
        continue;
      }
    }
    // Проверка попадания по катящимся взрывным бочкам (Глава II) — до веток JJK/Waxidd/Stylenismo
    if (typeof tryHitRollingBarrelProjectile === 'function' && tryHitRollingBarrelProjectile(pr)) {
      if (pr.kind === 'fireball') detonateFireball(pr, null);
      projectiles.splice(i, 1);
      continue;
    }
    if (typeof isJjkProjectile === 'function' && isJjkProjectile(pr)) {
      updateJjkProjectileStep(pr, i, dt);
      continue;
    }
    if (typeof isWaxiddProjectile === 'function' && isWaxiddProjectile(pr)) {
      updateWaxiddProjectileStep(pr, i, dt);
      continue;
    }
    if (typeof isStylenismoProjectile === 'function' && isStylenismoProjectile(pr)) {
      updateStylenismoProjectileStep(pr, i, dt);
      continue;
    }
    pr.life -= dt;
    if (pr.kind === 'skull') {
      // Самонаводящийся фиолетовый череп Некроманта
      const aliveP = players.filter((p) => p.state !== 'dead');
      if (aliveP.length > 0) {
        let tgt = aliveP[0];
        let bd = dist(pr.x, pr.y, tgt.x, tgt.y);
        for (const p of aliveP) {
          const pd = dist(pr.x, pr.y, p.x, p.y);
          if (pd < bd) {
            bd = pd;
            tgt = p;
          }
        }
        const desiredA = Math.atan2(tgt.y - pr.y, tgt.x - pr.x);
        const spd = pr.speed || window.BossCatalog.NECROMANCER.skullSpeed;
        pr.angle = rotateToward(pr.angle, desiredA, window.BossCatalog.NECROMANCER.skullTurnRate * dt);
        pr.vx = Math.cos(pr.angle) * spd;
        pr.vy = Math.sin(pr.angle) * spd;
      }
      if (Math.random() < 16 * dt) {
        particles.push({
          x: pr.x + (Math.random() - 0.5) * 8,
          y: pr.y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          life: 0.28,
          maxLife: 0.28,
          color: '#b46eff',
          size: 3.0
        });
      }
    }
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    if (pr.kind === 'fireball' && Math.random() < 0.72) {
      particles.push({
        x: pr.x + (Math.random() - 0.5) * 6,
        y: pr.y + (Math.random() - 0.5) * 6,
        vx: -pr.vx * 0.12 + (Math.random() - 0.5) * 35,
        vy: -pr.vy * 0.12 + (Math.random() - 0.5) * 35,
        life: 0.24,
        maxLife: 0.24,
        color: Math.random() < 0.5 ? '#ff5924' : '#ffba49',
        size: 3.4
      });
    }

    if (pr.life <= 0) {
      if (pr.kind === 'fireball') detonateFireball(pr, null);
      projectiles.splice(i, 1);
      continue;
    }

    // Столкновение со стенами и колоннами
    let hitWall = false;
    for (const rect of OBSTACLES) {
      if (pointInRect(pr.x, pr.y, rect, pr.radius * 0.6)) {
        hitWall = true;
        break;
      }
    }
    if (hitWall) {
      if (pr.kind === 'fireball') {
        detonateFireball(pr, null);
      } else {
        emitSparks(pr.x, pr.y, normalizeAngle(pr.angle + PI), pr.kind === 'demon_bolt' ? '#ff5c94' : '#c8c0b4', 7, 200);
      }
      projectiles.splice(i, 1);
      continue;
    }

    // Стены из магмы пропускают снаряды самого мага/союзников, но блокируют чужие!
    let blockedByMagma = false;
    for (const mw of magmaWalls) {
      const mwOwner = { id: mw.ownerId, isPlayer: mw.ownerIsPlayer, team: mw.team };
      const prOwner = {
        id: pr.ownerId,
        isPlayer: pr.ownerIsPlayer,
        isFpSkeleton: !!pr.ownerIsFpSkeleton,
        isGetoSpirit: !!pr.ownerIsGetoSpirit,
        ownerId: pr.ownerEntityId || '',
        team: pr.team || ''
      };
      if (pr.ownerId === mw.ownerId || isFriendly(mwOwner, prOwner)) continue;
      const dMw = dist(mw.x, mw.y, pr.x, pr.y);
      const aMw = Math.atan2(pr.y - mw.y, pr.x - mw.x);
      if (Math.abs(dMw - mw.radius) <= mw.thickness * 0.6 + pr.radius && Math.abs(angleDiff(mw.angle, aMw)) <= mw.halfArc + 0.08) {
        blockedByMagma = true;
        break;
      }
    }
    if (blockedByMagma) {
      emitSparks(pr.x, pr.y, normalizeAngle(pr.angle + PI), '#ff9c42', 10, 220);
      emitSfx('block');
      if (pr.kind === 'fireball') detonateFireball(pr, null);
      projectiles.splice(i, 1);
      continue;
    }

    // Проверка попадания по тотемам Демонического Колосса (3 удара по каждому!)
    let hitTotem = null;
    if (pr.ownerIsPlayer) {
      for (const tot of colossusTotems) {
        if (tot.hp > 0 && dist(pr.x, pr.y, tot.x, tot.y) <= pr.radius + tot.radius + 4) {
          hitTotem = tot;
          break;
        }
      }
    }
    if (hitTotem) {
      const ownerP = players.find((pl) => pl.id === pr.ownerId) || players[0];
      hitColossusTotem(hitTotem, ownerP);
      if (pr.kind === 'fireball') detonateFireball(pr, hitTotem.id);
      projectiles.splice(i, 1);
      continue;
    }

    const ownerProxy = {
      id: pr.ownerId,
      name: pr.ownerName,
      isPlayer: pr.ownerIsPlayer,
      isFpSkeleton: !!pr.ownerIsFpSkeleton,
      isGetoSpirit: !!pr.ownerIsGetoSpirit,
      ownerId: pr.ownerEntityId || '',
      heroClass: pr.ownerHeroClass || '',
      team: pr.team || '',
      x: pr.x,
      y: pr.y
    };

    // Проверка попадания по враждебным теневым клонам (клон может принять снаряд на себя!)
    let hitClone = null;
    for (const cl of archerClones) {
      if (cl.hp <= 0 || cl.life <= 0 || cl.ownerId === pr.ownerId) continue;
      const clOwner = { id: cl.ownerId, isPlayer: cl.ownerIsPlayer, team: cl.team };
      if (!pr.ricochet && isFriendly(ownerProxy, clOwner)) continue;
      if (dist(pr.x, pr.y, cl.x, cl.y) <= pr.radius + cl.radius) {
        hitClone = cl;
        break;
      }
    }
    if (hitClone) {
      hitClone.hp = Math.max(0, hitClone.hp - pr.damage);
      emitSfx('hit');
      emitParticles(hitClone.x, hitClone.y, hitClone.ownerIsPlayer ? '#7cd98c' : '#ffaa70', 10, 25, 120, 0.18, 0.38, 3);
      emitText(hitClone.x, hitClone.y - 26, `-${pr.damage} КЛОН`, hitClone.ownerIsPlayer ? '#9ae092' : '#ffaa70', 0.9);
      if (pr.kind === 'fireball') detonateFireball(pr, hitClone.id);
      projectiles.splice(i, 1);
      continue;
    }

    // Проверка попадания по всем враждебным целям (а рикошетная стрела может задеть и союзника в коопе!)
    let hitTarget = null;
    for (const cand of [...players, ...enemies]) {
      if (cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
      if (!pr.ricochet && isFriendly(ownerProxy, cand)) continue;
      if (dist(pr.x, pr.y, cand.x, cand.y) <= pr.radius + cand.radius) {
        hitTarget = cand;
        break;
      }
    }

    if (hitTarget) {
      const angleFromDefToProj = Math.atan2(pr.y - hitTarget.y, pr.x - hitTarget.x);
      const facingDiff = Math.abs(angleDiff(hitTarget.angle, angleFromDefToProj));
      const inFrontShieldArc = facingDiff <= 1.25;
      const isFire = pr.kind === 'fireball';
      const isSkull = pr.kind === 'skull';
      const killerProxy = {
        x: pr.x,
        y: pr.y,
        isPlayer: pr.ownerIsPlayer,
        isFpSkeleton: !!pr.ownerIsFpSkeleton,
        isGetoSpirit: !!pr.ownerIsGetoSpirit,
        ownerId: pr.ownerEntityId || '',
        id: pr.ownerId,
        team: pr.team || '',
        name: pr.ownerName
      };

      // Особая обработка Проклятого черепа Некроманта:
      // Обычный блок — 0 урона и БЕЗ проклятия; парирование/контратака — 0 урона, но накладывает проклятие!
      if (isSkull && hitTarget.isPlayer && hitTarget.blocking && hitTarget.state === 'idle' && inFrontShieldArc) {
        const defHero = window.HeroCatalog.getHero(hitTarget.heroClass);
        const blockAge = gameTime - hitTarget.blockStartTime;
        const isParryAttempt = !!defHero.canParry && blockAge <= 0.21;
        const isCounterBlock = !!defHero.hasBlockCounter;
        const blockMult = defHero.blockMult || 1.0;
        const pveMeleeSkullMult =
          typeof isMeleeHeroForPveBalance === 'function' && isMeleeHeroForPveBalance(hitTarget) ? 0.6 : 1.0;
        if (!isDevInfStaminaFor(hitTarget)) {
          hitTarget.stamina = Math.max(0, hitTarget.stamina - Math.round(16 * blockMult * pveMeleeSkullMult));
          hitTarget.staminaDelay = 0.65;
        }
        emitSfx('block');
        emitParticles(pr.x, pr.y, '#b46eff', 12, 30, 150, 0.2, 0.42, 3.2);
        if (isParryAttempt || isCounterBlock) {
          emitText(hitTarget.x, hitTarget.y - 30, 'ПРОКЛЯТИЕ СКВОЗЬ ПАРИР!', '#d699ff', 0.92);
          applyRandomCurse(hitTarget);
        } else {
          emitText(hitTarget.x, hitTarget.y - 30, 'ЧЕРЕП ОТРАЖЁН', '#c7b8e8', 0.9);
        }
        projectiles.splice(i, 1);
        continue;
      }

      const tryRicochetArrow = (defender, isParry) => {
        const bounces = (pr.bounces || 0) + 1;
        if (bounces > 2) return false;
        const scatter = (Math.random() - 0.5) * 2.1;
        const newAngle = normalizeAngle(angleFromDefToProj + scatter);
        const offset = defender.radius + pr.radius + 5;
        pr.x = defender.x + Math.cos(newAngle) * offset;
        pr.y = defender.y + Math.sin(newAngle) * offset;
        pr.angle = newAngle;
        pr.speed = Math.max(460, Math.round(pr.speed * (isParry ? 0.92 : 0.78)));
        pr.vx = Math.cos(pr.angle) * pr.speed;
        pr.vy = Math.sin(pr.angle) * pr.speed;
        pr.damage = Math.max(1, Math.round(pr.damage * (isParry ? 1.0 : 0.75)));
        pr.life = 1.1;
        pr.ownerId = defender.id;
        pr.ownerName = `${defender.name} (рикошет)`;
        pr.ownerIsPlayer = defender.isPlayer;
        pr.ownerIsFpSkeleton = !!defender.isFpSkeleton;
        pr.ownerIsGetoSpirit = !!defender.isGetoSpirit;
        pr.ownerEntityId = defender.ownerId || '';
        pr.team = defender.team || '';
        pr.ricochet = true;
        pr.bounces = bounces;
        return true;
      };

      if (hitTarget.isPlayer && hitTarget.blocking && hitTarget.state === 'idle' && inFrontShieldArc) {
        const defHero = window.HeroCatalog.getHero(hitTarget.heroClass);
        const blockAge = gameTime - hitTarget.blockStartTime;
        // Файерболы нельзя парировать/отбивать, а стрелы можно — при отбивании и блоке стрела рикошетит!
        const isArrowParry = !isFire && !!defHero.canParry && blockAge <= 0.21;

        if (isArrowParry) {
          stats.parries++;
          recordPlayerStat(hitTarget, 'parries', 1);
          emitHitstop(0.05);
          emitShake(4, 0.14);
          emitSfx('parry');
          emitSparks(pr.x, pr.y, angleFromDefToProj, '#f6d57a', 14, 260);
          emitText(hitTarget.x, hitTarget.y - 34, 'ОТБИТО!', '#f5d982', 1.05);
          emitLog(`${hitTarget.name} отбивает стрелу щитом — рикошет!`, 'gold');
          triggerDuelistBloodHeal(hitTarget);
          if (tryRicochetArrow(hitTarget, true)) continue;
        } else {
          stats.blocks++;
          recordPlayerStat(hitTarget, 'blocks', 1);
          const blockMult = defHero.blockMult || 1.0;
          const pveMeleeProjBlockMult =
            typeof isMeleeHeroForPveBalance === 'function' && isMeleeHeroForPveBalance(hitTarget) ? 0.6 : 1.0;
          const stamCost = Math.round((isFire ? 26 : 18) * blockMult * pveMeleeProjBlockMult);
          if (!isDevInfStaminaFor(hitTarget)) {
            hitTarget.stamina -= stamCost;
            hitTarget.staminaDelay = 0.7;
          }
          hitTarget.vx += Math.cos(pr.angle) * (isFire ? 130 : 85);
          hitTarget.vy += Math.sin(pr.angle) * (isFire ? 130 : 85);

          const enemyPassivesOn = getDifficultyCfg().enemyPassives;
          if (defHero.hasBlockCounter) {
            // Копейщик гасит только 50% урона в блоке, а горение и паралич всё равно накладываются!
            const halfDmg = Math.max(1, Math.round(pr.damage * 0.5));
            if (!isDevGodModeFor(hitTarget)) {
              hitTarget.hp = Math.max(0, hitTarget.hp - halfDmg);
              hitTarget.hurtFlash = 0.18;
            }
            if (isFire && (pr.ownerIsPlayer || enemyPassivesOn)) {
              applyBurn(hitTarget, killerProxy, 2.7);
            } else if (!isFire && !pr.noParalyze && (pr.ownerIsPlayer || enemyPassivesOn)) {
              applyParalyze(hitTarget, gameMode === 'pvp' ? PVP_BALANCE.archerParalyzeDuration : 1.2);
            }
            if (hitTarget.stamina > 0) {
              hitTarget.counterReadyTimer = 0.85;
              emitText(hitTarget.x, hitTarget.y - 32, `-${halfDmg} КОНТРАТАКА!`, '#f5d982', 0.95);
            } else {
              emitText(hitTarget.x, hitTarget.y - 30, `-${halfDmg}`, '#ff9452', 0.92);
            }
            emitSfx('block');
          } else if (isFire) {
            if (!isDevGodModeFor(hitTarget)) {
              const chip = 4;
              hitTarget.hp = Math.max(0, hitTarget.hp - chip);
              hitTarget.hurtFlash = 0.16;
              emitText(hitTarget.x, hitTarget.y - 30, `-${chip} РИКОШЕТ!`, '#ff9452', 0.95);
            } else {
              emitText(hitTarget.x, hitTarget.y - 30, 'РИКОШЕТ!', '#ff9452', 0.95);
            }
            emitSfx('block');
          } else {
            emitText(hitTarget.x, hitTarget.y - 30, 'РИКОШЕТ', '#b8cde0', 0.9);
          }

          if (hitTarget.stamina <= 0) {
            hitTarget.stamina = 0;
            hitTarget.exhaustedTimer = 1.4;
            hitTarget.blocking = false;
            hitTarget.state = 'stagger';
            hitTarget.stateTimer = 0;
            hitTarget.stateDuration = 0.85;
            emitSfx('guardBreak');
            emitText(hitTarget.x, hitTarget.y - 46, 'ЩИТ ПРОБИТ!', '#ff7d66', 1.05);
          } else if (!isFire) {
            emitSfx('block');
          }
          if (hitTarget.stamina > 0 && blockAge <= 0.21) {
            recordPlayerStat(hitTarget, 'parries', 1);
            triggerDuelistBloodHeal(hitTarget);
          }
          emitSparks(pr.x, pr.y, angleFromDefToProj, isFire ? '#ff964f' : '#c5d6e8', 11, 210);
          if (hitTarget.hp <= 0) {
            handleEntityDeath(hitTarget, killerProxy);
          }
          // И стрелы, и файерболы отбиваются блоком рикошетом в случайном направлении!
          if (tryRicochetArrow(hitTarget, false)) continue;
          if (isFire) detonateFireball(pr, hitTarget.id);
        }
      } else if (!hitTarget.isPlayer && hitTarget.state === 'guard' && inFrontShieldArc) {
        // Враг в защитной стойке отражает стрелу или файербол рикошетом
        hitTarget.stamina = Math.max(0, hitTarget.stamina - (isFire ? 24 : 16));
        hitTarget.staminaDelay = 0.7;
        if (isFire) {
          const chip = Math.round(pr.damage * 0.25);
          const prevHp = hitTarget.hp;
          hitTarget.hp = Math.max(0, hitTarget.hp - chip);
          if (pr.ownerIsPlayer) recordPlayerDamage(killerProxy, hitTarget, prevHp - hitTarget.hp);
          hitTarget.hurtFlash = 0.16;
          emitSfx('block');
          emitSparks(pr.x, pr.y, angleFromDefToProj, '#ff964f', 10, 200);
          emitText(hitTarget.x, hitTarget.y - 30, `-${chip} РИКОШЕТ`, '#ff9452', 0.9);
          if (hitTarget.hp <= 0) handleEntityDeath(hitTarget, killerProxy);
          if (tryRicochetArrow(hitTarget, false)) continue;
          detonateFireball(pr, hitTarget.id);
        } else {
          emitSfx('block');
          emitSparks(pr.x, pr.y, angleFromDefToProj, '#c5d6e8', 9, 200);
          emitText(hitTarget.x, hitTarget.y - 30, 'РИКОШЕТ', '#b8cde0', 0.85);
          if (tryRicochetArrow(hitTarget, false)) continue;
        }
      } else if (
        !hitTarget.isPlayer &&
        hitTarget.archetype === 'boss_knight' &&
        typeof isColossusFrontShieldBlocking === 'function' &&
        isColossusFrontShieldBlocking(hitTarget, pr.x, pr.y)
      ) {
        // Фронтальный щит Железного/Красного Колосса (Фазы 1–2): -80% урона + искры/рикошет
        const C = window.BossCatalog.COLOSSUS;
        const isStage2 = (hitTarget.colossusStage || 1) === 2;
        let shieldDmg = Math.max(1, Math.round(pr.damage * (C.shieldDmgMult || 0.2)));
        if (pr.ownerIsPlayer) {
          shieldDmg = applyAltarAttackModifiers(killerProxy, hitTarget, shieldDmg, {
            predatorRollSeq: pr.predatorRollSeq || 0,
            skipPredator: !!pr.fromClone,
            isShieldHit: true,
            isHeavyOrSkill: pr.kind === 'fireball' || pr.kind === 'shuriken'
          });
        }
        emitSfx('block');
        emitSparks(pr.x, pr.y, angleFromDefToProj, isStage2 ? '#ff9d42' : '#c8d8eb', 12, 230);
        emitText(hitTarget.x, hitTarget.y - 42, 'ЩИТ!', isStage2 ? '#ffb454' : '#c8d8eb', 0.95);
        tryApplyBossDamage(hitTarget, shieldDmg, killerProxy);
        if (pr.ownerIsPlayer) onAltarSuccessfulHit(killerProxy, hitTarget);
        if (necroCutscene || paladinCutscene || colossusCutscene) {
          removeProjectile(pr);
          break;
        }
        if (!isFire && tryRicochetArrow(hitTarget, false)) continue;
        removeProjectile(pr);
        continue;
      } else {
        // Чистое попадание снарядом
        if (pr.ownerIsPlayer && hitTarget.archetype === 'boss_knight' && typeof recordColossusRangedHit === 'function') {
          recordColossusRangedHit(hitTarget);
        }
        if (isDevGodModeFor(hitTarget) || isBossTransitionInvuln(hitTarget)) {
          emitSfx('armorClank');
          emitText(hitTarget.x, hitTarget.y - 34, isBossTransitionInvuln(hitTarget) ? 'НЕУЯЗВИМ!' : 'НЕУЯЗВИМОСТЬ', '#ffd06b', 0.9);
          if (isSkull && isDevGodModeFor(hitTarget)) applyRandomCurse(hitTarget);
          if (isFire) detonateFireball(pr, hitTarget.id);
          projectiles.splice(i, 1);
          continue;
        }
        let dmg = pr.damage;
        let armorMitigated = false;
        // Физическая броня (Босса или лат Рыцаря) режет стрелы, но НЕ защищает от огня!
        if (hitTarget.armor > 0 && hitTarget.state !== 'stagger' && !isFire) {
          dmg = Math.max(1, Math.round(dmg * (1 - hitTarget.armor)));
          armorMitigated = true;
        }
        if (pr.ownerIsPlayer) {
          dmg = applyAltarAttackModifiers(killerProxy, hitTarget, dmg, {
            predatorRollSeq: pr.predatorRollSeq || 0,
            skipPredator: !!pr.fromClone,
            isHeavyOrSkill: pr.kind === 'fireball' || pr.kind === 'shuriken',
            isShieldHit: (hitTarget.necroShieldHp || 0) > 0 || (hitTarget.paladinShieldHp || 0) > 0
          });
        }
        if (!pr.ownerIsPlayer && hitTarget.isPlayer && typeof mitigateAltarRangedDamage === 'function') {
          dmg = mitigateAltarRangedDamage(hitTarget, dmg);
        }
        if (isFire && hitTarget.isPlayer) {
          dmg = mitigateAltarHazardDamage(hitTarget, dmg);
        }
        if (typeof applyJjkDamageModifiers === 'function') {
          dmg = applyJjkDamageModifiers(killerProxy, hitTarget, dmg, 'ranged');
        }

        if (tryApplyBossDamage(hitTarget, dmg, killerProxy)) {
          if (pr.ownerIsPlayer) onAltarSuccessfulHit(killerProxy, hitTarget);
          if (necroCutscene || paladinCutscene || colossusCutscene) {
            removeProjectile(pr);
            break;
          }
          if (isFire) detonateFireball(pr, hitTarget.id);
          removeProjectile(pr);
          continue;
        }
        const prevHp = hitTarget.hp;
        hitTarget.hp = Math.max(0, hitTarget.hp - dmg);
        if (pr.ownerIsPlayer) recordPlayerDamage(killerProxy, hitTarget, prevHp - hitTarget.hp);
        hitTarget.hurtFlash = 0.24;
        const isBerserkerTarget =
          hitTarget.archetype === 'berserker' || hitTarget.heroClass === 'berserker';
        const kbMult = hitTarget.isBoss ? 0.3 : isBerserkerTarget && !isFire ? 0.45 : 1.0;
        hitTarget.vx += Math.cos(pr.angle) * (isFire ? 150 : 105) * kbMult;
        hitTarget.vy += Math.sin(pr.angle) * (isFire ? 150 : 105) * kbMult;

        if (hitTarget.state === 'drinking') {
          hitTarget.state = 'stagger';
          hitTarget.stateTimer = 0;
          hitTarget.stateDuration = hitTarget.isBoss ? 0.8 : 0.6;
          emitText(hitTarget.x, hitTarget.y - 46, 'ЛЕЧЕНИЕ СБИТО!', '#f5d47a', 1.0);
          emitLog(`Снаряд прервал глоток зелья (${hitTarget.name})!`, hitTarget.isPlayer ? 'blood' : 'gold');
        }

        if (pr.ownerIsPlayer) {
          stats.hitsLanded++;
          onAltarSuccessfulHit(killerProxy, hitTarget);
        }
        if (hitTarget.isPlayer) stats.hitsTaken++;
        emitHitstop(isFire ? 0.045 : 0.028);
        emitShake(isFire ? 6 : 3.5, isFire ? 0.18 : 0.11);
        if (!isFire) emitSfx(armorMitigated ? 'armorClank' : 'hit');
        emitSparks(
          hitTarget.x,
          hitTarget.y,
          pr.angle,
          armorMitigated ? '#c8d6e6' : isFire ? '#ff7c36' : pr.kind === 'demon_bolt' ? '#ff4d8c' : '#b82126',
          isFire ? 14 : 10,
          220
        );
        emitBlood(hitTarget.x, hitTarget.y, pr.angle, isFire);
        emitText(hitTarget.x, hitTarget.y - 26, `-${dmg}`, isFire ? '#ff8447' : '#eb4b4e', isFire ? 1.1 : 1.0);
        if (armorMitigated) {
          emitText(hitTarget.x, hitTarget.y - 44, 'БРОНЯ', '#9cb0c4', 0.85);
        }
        emitLog(
          `${pr.ownerName} поражает ${hitTarget.name} на ${dmg} урона.`,
          hitTarget.isPlayer ? 'blood' : 'steel'
        );

        const enemyPassivesOn = getDifficultyCfg().enemyPassives;
        if (isSkull) {
          applyRandomCurse(hitTarget);
        } else if (pr.kind === 'demon_bolt') {
          // Двойные арбалеты Демона: 50% чёрная флешка (2.2с) / 50% инверсия клавиш (1.5с)
          if (hitTarget.isPlayer && !isDevNoDebuffsFor(hitTarget)) {
            if (Math.random() < 0.5) {
              hitTarget.blackFlashTimer = Math.max(hitTarget.blackFlashTimer || 0, window.BossCatalog.COLOSSUS.blackFlashDuration);
              emitText(hitTarget.x, hitTarget.y - 48, 'ТЬМА (ЧЁРНАЯ ФЛЕШКА)!', '#c8a6ff', 1.05);
            } else {
              hitTarget.invertTimer = Math.max(hitTarget.invertTimer || 0, 1.5);
              emitText(hitTarget.x, hitTarget.y - 48, 'ИНВЕРСИЯ КЛАВИШ!', '#ff7a9e', 1.05);
            }
          }
        } else if (pr.kind === 'bolt') {
          // Арбалет Красного Колосса (Этап 2) накладывает паралич, как у Лучника!
          applyParalyze(hitTarget, 1.2);
        } else if (isFire) {
          if (pr.ownerIsPlayer || enemyPassivesOn) {
            applyBurn(hitTarget, killerProxy, 2.7);
          }
          detonateFireball(pr, hitTarget.id);
        } else if (pr.ownerIsFpSkeleton && !isFire && !isSkull) {
          // Стрела Тёмного Скелета-Лучника: замедление + короткий микро-стан с КД 3.5с на цель (без перма-стана)
          applyParalyze(hitTarget, gameMode === 'pvp' ? 0.85 : 1.1);
          const nowT = typeof gameTime === 'number' ? gameTime : 0;
          const canMicroStun =
            !hitTarget.isBoss &&
            hitTarget.state !== 'dead' &&
            !(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(hitTarget)) &&
            nowT - (hitTarget._fpArrowStunAt || -99) >= 3.5;
          if (canMicroStun) {
            hitTarget._fpArrowStunAt = nowT;
            hitTarget.state = 'stagger';
            hitTarget.stateTimer = 0;
            hitTarget.stateDuration = Math.max(hitTarget.stateDuration || 0, gameMode === 'pvp' ? 0.14 : 0.18);
            emitText(hitTarget.x, hitTarget.y - 44, 'ОЦЕПЕНЕНИЕ!', '#d8b4fe', 0.88);
          }
        } else if (!pr.noParalyze && (pr.ownerIsPlayer || enemyPassivesOn)) {
          applyParalyze(hitTarget, gameMode === 'pvp' ? PVP_BALANCE.archerParalyzeDuration : 1.2);
        }

        if (hitTarget.hp <= 0) {
          handleEntityDeath(hitTarget, killerProxy);
        }
      }

      projectiles.splice(i, 1);
    }
  }
}

