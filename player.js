'use strict';
// ДЕЙСТВИЯ, АКТИВНЫЕ УМЕНИЯ И СИМУЛЯЦИЯ ИГРОКОВ


function spendStamina(entity, amount) {
  if (isDevInfStaminaFor(entity) || (typeof isHakariJackpotImmortal === 'function' && isHakariJackpotImmortal(entity))) {
    entity.stamina = entity.maxStamina;
    entity.exhaustedTimer = 0;
    entity.staminaDelay = 0;
    return;
  }
  entity.stamina -= amount;
  entity.staminaDelay = entity.isPlayer ? 0.65 : entity.staminaDelayBase || 0.72;
  if (entity.stamina <= 0) {
    entity.stamina = 0;
    const pExhaustMult = entity.isPlayer
      ? window.HeroCatalog.getHero(entity.heroClass).exhaustMult || 1.0
      : 1.0;
    entity.exhaustedTimer = entity.isPlayer ? 1.35 * pExhaustMult : entity.isBoss ? 1.65 : 1.15;
    if (entity.isPlayer) {
      emitText(entity.x, entity.y - 30, 'ИСТОЩЕНИЕ', '#e37360', 0.95);
    } else if (entity.isBoss) {
      emitText(entity.x, entity.y - 40, 'ВЫДОХСЯ!', '#ebd094', 1.0);
    }
  }
}

// ============================================================================
// ДЕЙСТВИЯ ИГРОКОВ
// ============================================================================
function tryPlayerAttack(p, aimAngle, isVolley = false, inp = null) {
  if (gameOver || p.state === 'dead') return;
  if ((p.jjkDomCastTimer || 0) > 0) return;
  if (typeof isEntitySlime === 'function' && isEntitySlime(p)) return;
  if (typeof tryJjkPlayerAttack === 'function' && tryJjkPlayerAttack(p, inp || { aim: aimAngle, aimDist: 160, atkHold: false, block: false }, isVolley)) {
    return;
  }
  if (!isVolley && typeof tryFallenPaladinAttack === 'function' && tryFallenPaladinAttack(p, aimAngle, inp)) {
    return;
  }
  if (!isVolley && typeof tryWaxiddAttack === 'function' && tryWaxiddAttack(p, aimAngle, inp)) {
    return;
  }
  if (!isVolley && typeof tryStylenismoAttack === 'function' && tryStylenismoAttack(p, aimAngle, inp)) {
    return;
  }
  const hero = window.HeroCatalog.getHero(p.heroClass);
  if (isVolley && hero.offhandKind === 'volley' && (p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `ВЕЕР: ${p.rmbCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return;
  }
  const isBlockCounter = !isVolley && hero.hasBlockCounter && p.counterReadyTimer > 0;
  const cost = isBlockCounter ? 14 : isVolley ? hero.volleyCost || 14 : hero.staminaCost;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return;
  }
  const canCancel =
    p.state === 'idle' ||
    isBlockCounter ||
    (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.78);
  if (!canCancel) return;

  // Самурай в стойке «Рассечение Небес» (E, окно 3.5с): ЛКМ сразу наносит гигантский бирюзовый разруб!
  if (hero.id === 'samurai' && (p.samuraiStanceTimer || 0) > 0 && !isVolley) {
    p.samuraiStanceTimer = 0;
    p.samuraiUltActive = true;
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'windup';
    p.stateTimer = 0;
    p.stateDuration = gameMode === 'pvp' ? PVP_BALANCE.samuraiUltWindup : 0.14;
    p.attackType = 'samurai_ult';
    const rawSamuraiUltDmg = gameMode === 'pvp' ? Math.round(54 * PVP_BALANCE.samuraiUltDamageMult) : 54;
    p.attackDamage = Math.max(1, Math.round(rawSamuraiUltDmg * getPvpTierDmgMult(p)));
    p.attackReach = 215;
    p.attackArc = 2.55;
    p.hitConnected = false;
    p.whiffed = false;
    p.hitTargets.clear();
    p.swingDir *= -1;
    p.attackOriginAngle = aimAngle;
    p.angle = aimAngle;
    attackSeqId++;
    p.currentAttackId = attackSeqId;
    emitSfx('swingHeavy');
    emitParticles(p.x, p.y, '#3efcd8', 22, 40, 190, 0.25, 0.55, 4.0);
    emitText(p.x, p.y - 44, 'РАССЕЧЕНИЕ НЕБЕС!', '#4affdf', 1.25);
    emitHitCinematic(p.x, p.y, 0.52);
    return;
  }

  // Самурай: удержание ЛКМ заряжает мощный разрубающий удар (а короткое нажатие — быстрый удар с разворота!)
  if (hero.hasChargeAttack && !isBlockCounter && !isVolley) {
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'charging';
    p.stateTimer = 0;
    p.chargeTimer = 0;
    p.attackOriginAngle = aimAngle;
    p.angle = aimAngle;
    return;
  }

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'windup';
  p.stateTimer = 0;
  p.attackType = isBlockCounter ? 'counter' : isVolley ? 'volley' : 'slash';
  let windupDur = isBlockCounter ? 0.06 : isVolley ? hero.windup * 1.25 : hero.windup;
  p.stateDuration = windupDur;

  let baseDmg = isVolley ? hero.volleyDamage || 21 : hero.attackDamage;
  if (gameMode === 'pvp') {
    if (hero.id === 'archer') {
      baseDmg = Math.max(
        1,
        Math.round(baseDmg * (isVolley ? PVP_BALANCE.archerVolleyDamageMult : PVP_BALANCE.archerLmbDamageMult))
      );
    } else if (hero.id === 'assassin' && !isVolley && !isBlockCounter) {
      baseDmg = Math.max(1, Math.round(baseDmg * PVP_BALANCE.assassinLmbDamageMult));
    } else if (hero.id === 'mahoraga' && !isVolley && !isBlockCounter) {
      baseDmg = Math.max(1, Math.round(baseDmg * PVP_BALANCE.mahoragaLmbDamageMult));
    }
  }
  if (p.enraged && hero.rageDamage && !isVolley) {
    baseDmg = hero.rageDamage;
  } else if (isBlockCounter) {
    baseDmg = Math.round(hero.attackDamage * 1.2);
    p.counterReadyTimer = 0;
    emitText(p.x, p.y - 36, 'БЫСТРЫЙ УКОЛ!', '#f5d982', 1.0);
  }

  p.attackDamage = Math.max(1, Math.round(baseDmg * getPvpTierDmgMult(p)));
  const p3ReachMult = typeof getJjkPack3ReachMult === 'function' ? getJjkPack3ReachMult(p) : 1.0;
  p.attackReach = Math.round(hero.attackReach * p3ReachMult);
  p.attackArc = hero.attackArc;
  p.hitConnected = false;
  p.whiffed = false;
  p.hitTargets.clear();
  p.swingDir *= -1;
  p.attackOriginAngle = aimAngle;
  p.angle = aimAngle;
  attackSeqId++;
  p.currentAttackId = attackSeqId;

  spendStamina(p, cost);
  if (isVolley && hero.offhandKind === 'volley') {
    p.rmbCooldown = (hero.rmbCooldown || 4.5) * getAltarCooldownMult(p);
  }
  if (hero.isRanged) {
    // Дольше задержка стамины после выстрела/каста для баланса против ближников
    p.staminaDelay = 0.9;
  } else {
    emitSfx(hero.id === 'berserker' ? 'swingHeavy' : 'swing');
  }
}

function tryPlayerDodge(p, ix, iy) {
  if (gameOver || p.state === 'dead') return;
  if ((p.jjkDomCastTimer || 0) > 0) return;
  if (typeof isEntitySlime === 'function' && isEntitySlime(p)) return;
  if ((p.disorientTimer || 0) > 0) {
    emitText(p.x, p.y - 30, 'ДЕЗОРИЕНТАЦИЯ! НЕТ РЫВКА', '#ffd86b', 0.85);
    return;
  }
  const dodgeCost = getAltarDodgeCost(p, p.dodgeCost || 30);
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, dodgeCost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return;
  }
  const canDodge =
    p.state === 'idle' ||
    p.state === 'drinking' ||
    (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.35);
  if (!canDodge) return;

  if (Math.abs(ix) < 0.01 && Math.abs(iy) < 0.01) {
    p.dodgeAngle = normalizeAngle(p.angle + PI);
  } else {
    p.dodgeAngle = Math.atan2(iy, ix);
  }

  p.blocking = false;
  p.state = 'dodge';
  p.stateTimer = 0;
  p.stateDuration = p.heroClass === 'assassin' ? 0.23 : 0.27;
  p.invulnTimer = p.heroClass === 'assassin' ? 0.22 : 0.21;
  if (hasAltarBlessing(p, 'predator_step')) {
    p.predatorStepTimer = 2.0;
    p.predatorRollSeq = (p.predatorRollSeq || 0) + 1;
  }
  if (dodgeCost > 0) spendStamina(p, dodgeCost);
  stats.dodges++;

  emitSfx('dodge');
  emitParticles(p.x, p.y + 8, '#7a7267', 8, 25, 95, 0.2, 0.42, 4);
}

function tryPlayerPotion(p) {
  if (gameOver || p.state !== 'idle') return;
  if ((p.jjkDomCastTimer || 0) > 0) return;
  if (typeof isEntitySlime === 'function' && isEntitySlime(p)) return;
  if (p.potions <= 0) {
    emitText(p.x, p.y - 28, 'ФЛЯГА ПУСТА', '#9e8f80', 0.85);
    return;
  }
  if (p.hp >= p.maxHp) {
    emitText(p.x, p.y - 28, 'ЗДОРОВЬЕ ПОЛНО', '#9e8f80', 0.85);
    return;
  }
  p.blocking = false;
  p.state = 'drinking';
  p.stateTimer = 0;
  p.stateDuration = 0.68;
  p.potionApplied = false;
  emitSfx('potion');
  emitLog(`${p.name} пьёт из Фляги крови...`, 'blood');
}

// ============================================================================
// АКТИВНЫЕ УМЕНИЯ ГЕРОЕВ (КЛАВИША E И СТЕНА МАГМЫ МАГА НА ПКМ)
// ============================================================================
function spawnMagmaWall(owner, aimAngle) {
  mwSeqId++;
  const wallLife = gameMode === 'pvp' ? PVP_BALANCE.mageMagmaWallDuration : 3.6;
  magmaWalls.push({
    id: `mw${mwSeqId}`,
    x: owner.x,
    y: owner.y,
    angle: aimAngle,
    radius: 62,
    halfArc: 1.38, // Полукруглая дуга (~158°) вокруг мага
    thickness: 16,
    life: wallLife,
    maxLife: wallLife,
    ownerId: owner.id,
    ownerName: owner.name,
    ownerIsPlayer: !!owner.isPlayer,
    team: owner.team,
    contactCooldowns: new Map()
  });
  if (magmaWalls.length > 6) magmaWalls.shift();

  emitSfx('fireball');
  emitShake(3.5, 0.12);
  emitParticles(
    owner.x + Math.cos(aimAngle) * 58,
    owner.y + Math.sin(aimAngle) * 58,
    '#ff6824',
    18,
    30,
    140,
    0.25,
    0.52,
    3.8
  );
  emitText(owner.x, owner.y - 34, 'СТЕНА МАГМЫ!', '#ff8c3d', 0.95);
  emitLog(`${owner.name} воздвигает полукруглую стену из магмы!`, owner.isPlayer ? 'gold' : 'blood');
}

function tryMageMagmaWall(p, aimAngle) {
  if (gameOver || p.state === 'dead') return;
  if ((p.jjkDomCastTimer || 0) > 0) return;
  const hero = window.HeroCatalog.getHero(p.heroClass);
  if (hero.offhandKind !== 'magma_wall') return;
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `МАГМА: ${p.rmbCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return;
  }
  const cost = hero.rmbStamina || 26;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return;

  spendStamina(p, cost);
  p.rmbCooldown = (hero.rmbCooldown || 8.5) * getAltarCooldownMult(p);
  p.angle = aimAngle;
  spawnMagmaWall(p, aimAngle);
}

function updateMagmaWalls(dt) {
  for (let i = magmaWalls.length - 1; i >= 0; i--) {
    const mw = magmaWalls[i];
    mw.life -= dt;
    if (mw.life <= 0) {
      magmaWalls.splice(i, 1);
      continue;
    }

    for (const [cid, cd] of mw.contactCooldowns.entries()) {
      if (cd - dt <= 0) mw.contactCooldowns.delete(cid);
      else mw.contactCooldowns.set(cid, cd - dt);
    }

    if (Math.random() < 14 * dt) {
      const a = mw.angle + (Math.random() - 0.5) * mw.halfArc * 2;
      particles.push({
        x: mw.x + Math.cos(a) * mw.radius + (Math.random() - 0.5) * 8,
        y: mw.y + Math.sin(a) * mw.radius + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 20,
        vy: -22 - Math.random() * 26,
        life: 0.24 + Math.random() * 0.2,
        maxLife: 0.44,
        color: Math.random() < 0.5 ? '#ff5924' : '#ffba42',
        size: 2.8
      });
    }

    const ownerProxy = { id: mw.ownerId, name: mw.ownerName, isPlayer: mw.ownerIsPlayer, team: mw.team, x: mw.x, y: mw.y };

    for (const ent of [...players, ...enemies]) {
      if (ent.state === 'dead') continue;
      const hostile = !isFriendly(ownerProxy, ent) && ent.id !== mw.ownerId;
      if (!hostile) continue;

      const dx = ent.x - mw.x;
      const dy = ent.y - mw.y;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const angDiff = Math.abs(angleDiff(mw.angle, ang));
      const radialDist = Math.abs(d - mw.radius);
      const minDist = mw.thickness * 0.5 + ent.radius;

      if (angDiff <= mw.halfArc + 0.14 && radialDist < minDist) {
        const pushSign = d >= mw.radius ? 1 : -1;
        const nx = d > 0.01 ? (dx / d) * pushSign : Math.cos(mw.angle);
        const ny = d > 0.01 ? (dy / d) * pushSign : Math.sin(mw.angle);
        const push = minDist - radialDist;
        ent.x += nx * push;
        ent.y += ny * push;
        ent.vx += nx * 95;
        ent.vy += ny * 95;
        resolveCircleRects(ent);

        if (!mw.contactCooldowns.has(ent.id) && !isDevGodModeFor(ent) && !isBossTransitionInvuln(ent)) {
          mw.contactCooldowns.set(ent.id, 0.7);
          const baseHeatDmg = mw.ownerIsPlayer ? Math.max(1, Math.round(4 * getPvpTierDmgMult(ownerProxy))) : 4;
          const heatDmg = mitigateAltarHazardDamage(ent, baseHeatDmg);
          const prevHp = ent.hp;
          ent.hp = Math.max(0, ent.hp - heatDmg);
          if (mw.ownerIsPlayer) recordPlayerDamage(ownerProxy, ent, prevHp - ent.hp);
          ent.hurtFlash = Math.max(ent.hurtFlash, 0.14);
          emitText(ent.x, ent.y - 26, `-${heatDmg} МАГМА`, '#ff7d38', 0.85);
          applyBurn(ent, ownerProxy, 2.7);
          if (ent.hp <= 0) handleEntityDeath(ent, ownerProxy);
        }
      }
    }
  }
}

function updateArcherClones(dt) {
  for (let i = archerClones.length - 1; i >= 0; i--) {
    const cl = archerClones[i];
    cl.life -= dt;
    if (cl.life <= 0 || cl.hp <= 0) {
      emitParticles(cl.x, cl.y, '#7ec48a', 12, 25, 110, 0.2, 0.45, 3.2);
      archerClones.splice(i, 1);
      continue;
    }

    if (Math.random() < 5 * dt) {
      particles.push({
        x: cl.x + (Math.random() - 0.5) * 18,
        y: cl.y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 14,
        vy: -14 - Math.random() * 16,
        life: 0.25,
        maxLife: 0.25,
        color: cl.ownerIsPlayer ? '#7cd98c' : '#ff9c66',
        size: 2.2
      });
    }

    // Находим ближайшую враждебную цель для движения и 1 выстрела клона
    const ownerProxy = { id: cl.ownerId, isPlayer: cl.ownerIsPlayer, team: cl.team };
    let nearest = null;
    let bestD = Infinity;
    for (const cand of [...enemies, ...players]) {
      if (cand.id === cl.ownerId || cand.state === 'dead') continue;
      if (isFriendly(ownerProxy, cand)) continue;
      const dd = dist(cl.x, cl.y, cand.x, cand.y);
      if (dd < bestD) {
        bestD = dd;
        nearest = cand;
      }
    }

    // Клон двигается (медленнее игрока — 118 px/с), стрейфит и держит дистанцию
    cl.strafeTimer = (cl.strafeTimer || 1.1) - dt;
    if (cl.strafeTimer <= 0) {
      cl.strafeDir = -(cl.strafeDir || 1);
      cl.strafeTimer = 1.0 + Math.random() * 1.1;
    }
    if (nearest) {
      const angTo = Math.atan2(nearest.y - cl.y, nearest.x - cl.x);
      cl.angle = rotateToward(cl.angle, angTo, 8 * dt);
      const toX = Math.cos(angTo);
      const toY = Math.sin(angTo);
      const perpX = -toY * (cl.strafeDir || 1);
      const perpY = toX * (cl.strafeDir || 1);
      const radial = bestD < 150 ? -0.85 : bestD > 240 ? 0.65 : 0.0;
      const steered = computeSteeredVelocity(
        cl.x,
        cl.y,
        toX * radial + perpX * 0.9,
        toY * radial + perpY * 0.9,
        cl.moveSpeed || 118,
        cl.id,
        cl.strafeDir || 1,
        cl.radius
      );
      cl.vx = lerp(cl.vx || 0, steered.vx, 8 * dt);
      cl.vy = lerp(cl.vy || 0, steered.vy, 8 * dt);
      cl.x += cl.vx * dt;
      cl.y += cl.vy * dt;
      resolveCircleRects(cl);
    }

    if (!cl.hasShot) {
      cl.shotTimer -= dt;
      if (cl.shotTimer <= 0) {
        cl.hasShot = true;
        const shotAngle = nearest ? Math.atan2(nearest.y - cl.y, nearest.x - cl.x) : cl.angle;
        cl.angle = shotAngle;
        const cloneShotDmg = cl.ownerIsPlayer ? Math.max(1, Math.round(24 * getPvpTierDmgMult(ownerProxy))) : 24;
        spawnProjectile(
          { id: cl.ownerId, name: `${cl.ownerName} (клон)`, isPlayer: cl.ownerIsPlayer, heroClass: 'archer', team: cl.team },
          'arrow',
          cl.x + Math.cos(shotAngle) * 20,
          cl.y + Math.sin(shotAngle) * 20,
          shotAngle,
          cloneShotDmg,
          680,
          5,
          { fromClone: true }
        );
        emitText(cl.x, cl.y - 30, 'ВЫСТРЕЛ КЛОНА', cl.ownerIsPlayer ? '#9ae092' : '#ffaa70', 0.85);
      }
    }
  }
}

function tryPlayerSkill(p, aimAngle, inp = null) {
  if (gameOver || p.state === 'dead') return;
  if ((p.jjkDomCastTimer || 0) > 0) return;
  if ((p.mahitoWormTimer || 0) > 0 || (p.tojiBlitzTimer || 0) > 0) return;
  if ((p.sukunaExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ИСТОЩЕНИЕ ХРАМА: ${p.sukunaExhaustTimer.toFixed(1)}с`, '#ff4d6a', 0.88);
    return;
  }
  if ((p.gojoBrainOverheatTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРЕВ МОЗГА: ${p.gojoBrainOverheatTimer.toFixed(1)}с`, '#ff5e78', 0.88);
    return;
  }
  if ((p.mahitoExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.mahitoExhaustTimer.toFixed(1)}с`, '#c084fc', 0.88);
    return;
  }
  if ((p.getoSuperExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.getoSuperExhaustTimer.toFixed(1)}с`, '#a855f7', 0.88);
    return;
  }
  if ((p.kashimoExhaustTimer || 0) > 0 && p.heroClass === 'kashimo') {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.kashimoExhaustTimer.toFixed(1)}с`, '#fbbf24', 0.88);
    return;
  }
  if ((p.mahoragaExhaustTimer || 0) > 0 && p.heroClass === 'mahoraga') {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА ТИТАНА: ${p.mahoragaExhaustTimer.toFixed(1)}с`, '#ff9248', 0.88);
    return;
  }
  if ((p.hakariExhaustTimer || 0) > 0 && p.heroClass === 'hakari') {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.hakariExhaustTimer.toFixed(1)}с`, '#f87171', 0.88);
    return;
  }
  if ((p.itadoriExhaustTimer || 0) > 0 && p.heroClass === 'itadori') {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.itadoriExhaustTimer.toFixed(1)}с`, '#38bdf8', 0.88);
    return;
  }
  if (typeof isEntitySlime === 'function' && isEntitySlime(p)) return;
  if (typeof tryJjkPlayerSkill === 'function' && tryJjkPlayerSkill(p, aimAngle, inp)) return;
  if (typeof tryFallenPaladinSkill === 'function' && tryFallenPaladinSkill(p, aimAngle)) return;
  if (typeof tryWaxiddSkill === 'function' && tryWaxiddSkill(p, aimAngle, inp)) return;
  if (typeof tryStylenismoSkill === 'function' && tryStylenismoSkill(p, aimAngle, inp)) return;
  const hero = window.HeroCatalog.getHero(p.heroClass);

  if (hero.id === 'archer') {
    const myCloneIdx = archerClones.findIndex((c) => c.ownerId === p.id && c.hp > 0 && c.life > 0);
    if (myCloneIdx !== -1) {
      const cl = archerClones[myCloneIdx];
      const oldX = p.x;
      const oldY = p.y;
      p.x = cl.x;
      p.y = cl.y;
      p.invulnTimer = Math.max(p.invulnTimer, 0.22);
      resolveCircleRects(p);
      archerClones.splice(myCloneIdx, 1);

      emitParticles(oldX, oldY, '#7cd98c', 16, 30, 140, 0.22, 0.48, 3.6);
      emitParticles(p.x, p.y, '#aef2b8', 16, 30, 140, 0.22, 0.48, 3.6);
      emitSfx('dodge');
      emitText(p.x, p.y - 34, 'ОБМЕН С КЛОНОМ!', '#9ae092', 1.05);
      emitLog(`${p.name} поменялся местами со своим теневым клоном!`, 'gold');
      return;
    }
  }

  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return;
  }
  const cost = hero.skillStamina || 28;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  const baseSkillCd =
    gameMode === 'pvp' && hero.id === 'archer'
      ? PVP_BALANCE.archerCloneCooldown
      : hero.skillCooldown || 7.5;
  p.skillCooldown = baseSkillCd * getAltarCooldownMult(p);

  if (hero.id === 'mage') {
    const rad = 180;
    emitFireRing(p.x, p.y, rad, 0.42);
    emitImpactCrater(p.x, p.y, 76, 'fire');
    emitDebris(p.x, p.y, 14, '#685b52', 110, 310, 4.4);
    emitSfx('fireHit');
    emitShake(9.5, 0.26);
    emitParticles(p.x, p.y, '#ff6829', 44, 110, 360, 0.28, 0.58, 4.6);
    emitText(p.x, p.y - 36, 'ОГНЕННАЯ ВСПЫШКА!', '#ff9645', 1.12);
    for (const cand of [...players, ...enemies]) {
      if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
      if (isFriendly(p, cand)) continue;
      const d = dist(p.x, p.y, cand.x, cand.y);
      if (d <= rad + cand.radius) {
        const pushA = d > 1 ? Math.atan2(cand.y - p.y, cand.x - p.x) : aimAngle;
        const kbMult = cand.isBoss ? 0.48 : 1.0;
        // Мощная ударная волна: отбрасывает обычных врагов и игроков примерно на 5 клеток (~240 px)
        cand.vx = Math.cos(pushA) * 1120 * kbMult;
        cand.vy = Math.sin(pushA) * 1120 * kbMult;
        const canStaggerPush =
          !cand.isBoss &&
          !isDevNoDebuffsFor(cand) &&
          (cand.jjkDomCastTimer || 0) <= 0 &&
          (cand.mahoRoarTimer || 0) <= 0;
        if (canStaggerPush) {
          const pushStag = cand.isPlayer ? 0.28 : 0.4;
          cand.state = 'stagger';
          cand.stateTimer = 0;
          cand.stateDuration = Math.max(cand.stateDuration || 0, pushStag);
          cand.guarding = false;
        }
        if (!isDevGodModeFor(cand) && !isBossTransitionInvuln(cand)) {
          let dmg = applyAltarAttackModifiers(p, cand, Math.max(1, Math.round(26 * getPvpTierDmgMult(p))));
          if (typeof applyJjkDamageModifiers === 'function') dmg = applyJjkDamageModifiers(p, cand, dmg, 'ranged');
          if (tryApplyBossDamage(cand, dmg, p)) {
            applyBurn(cand, p, 3.0);
            continue;
          }
          const prevHp = cand.hp;
          cand.hp = Math.max(0, cand.hp - dmg);
          recordPlayerDamage(p, cand, prevHp - cand.hp);
          cand.hurtFlash = 0.24;
          emitText(cand.x, cand.y - 28, `-${dmg}`, '#ff8447', 1.06);
          applyBurn(cand, p, 3.0);
          if (cand.hp <= 0) handleEntityDeath(cand, p);
        }
      }
    }
  } else if (hero.id === 'archer') {
    clSeqId++;
    const cx = p.x;
    const cy = p.y;
    archerClones.push({
      id: `cl${clSeqId}`,
      ownerId: p.id,
      ownerName: p.name,
      ownerIsPlayer: !!p.isPlayer,
      team: p.team,
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      angle: aimAngle,
      radius: p.radius,
      moveSpeed: 118,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: 1.0,
      hp: 52,
      maxHp: 52,
      life: 6.0,
      maxLife: 6.0,
      shotTimer: 0.65,
      hasShot: false
    });
    const backA = normalizeAngle(aimAngle + PI);
    p.vx = Math.cos(backA) * 240;
    p.vy = Math.sin(backA) * 240;
    emitSfx('dodge');
    emitParticles(cx, cy, '#7cd98c', 16, 25, 120, 0.22, 0.45, 3.4);
    const skBind =
      window.GameSettings && typeof window.GameSettings.getBind === 'function'
        ? window.GameSettings.getBind('skill')
        : window.GameSettings && window.GameSettings.get && window.GameSettings.get().keybinds
          ? window.GameSettings.get().keybinds.skill
          : 'KeyE';
    const skKey =
      window.GameSettings && typeof window.GameSettings.formatKeyCode === 'function'
        ? window.GameSettings.formatKeyCode(skBind || 'KeyE')
        : 'E';
    emitText(cx, cy - 34, `ТЕНЕВОЙ КЛОН! [${skKey} — ОБМЕН]`, '#9ae092', 0.95);
    emitLog(`${p.name} создаёт теневого клона (повторное ${skKey} — обмен местами).`, 'gold');
  } else if (hero.id === 'knight') {
    p.state = 'skill_dash';
    p.stateTimer = 0;
    p.stateDuration = 0.22;
    p.skillDashKind = 'knight_bash';
    p.skillDashAngle = aimAngle;
    p.skillDashSpeed = 580;
    p.skillDashHitIds.clear();
    emitSfx('swingHeavy');
    emitText(p.x, p.y - 34, 'ТАРАН ЩИТОМ!', '#dce8f5', 1.0);
  } else if (hero.id === 'assassin') {
    p.state = 'skill_dash';
    p.stateTimer = 0;
    p.stateDuration = 0.22;
    p.skillDashKind = 'assassin_pierce';
    p.skillDashAngle = aimAngle;
    p.skillDashSpeed = 760;
    p.skillDashHitIds.clear();
    p.invulnTimer = Math.max(p.invulnTimer, 0.22);
    p.armorPierceTimer = 3.5;
    emitSfx('dodge');
    emitText(p.x, p.y - 34, 'ПРОКОЛ • ПРОБИТИЕ 60%!', '#9ad4ff', 1.0);
  } else if (hero.id === 'spearman') {
    p.state = 'skill_dash';
    p.stateTimer = 0;
    p.stateDuration = 0.2;
    p.skillDashKind = 'spear_pierce';
    p.skillDashAngle = aimAngle;
    p.skillDashSpeed = 520;
    p.skillDashHitIds.clear();
    emitSfx('swingHeavy');
    emitSlash(p.x, p.y, aimAngle, 0.72, 1, 176, 'rgba(245, 217, 130, 0.9)', 0.24);
    emitText(p.x, p.y - 34, 'ПРОНЗАЮЩИЙ ВЫПАД!', '#f5d982', 1.0);
  } else if (hero.id === 'samurai') {
    // Вход в 3.5с стойку «Рассечение Небес»: катана сразу вырастает ×2.3, игрок сам выбирает момент удара на ЛКМ!
    p.blocking = false;
    p.samuraiUltActive = true;
    p.samuraiStanceTimer = 3.5;
    emitSfx('swing');
    emitParticles(p.x, p.y, '#3efcd8', 18, 35, 160, 0.22, 0.5, 3.6);
    emitText(p.x, p.y - 44, 'КАТАНА ×2.3 • БЕЙ ЛКМ (3.5с)!', '#4affdf', 1.15);
  } else if (hero.id === 'berserker') {
    p.state = 'skill_dash';
    p.stateTimer = 0;
    p.stateDuration = 0.34;
    p.skillDashKind = 'berserk_spin';
    p.skillDashAngle = aimAngle;
    p.skillDashSpeed = 140;
    p.skillDashHitIds.clear();
    emitSfx('swingHeavy');
    emitImpactCrater(p.x, p.y, 50, 'stone');
    emitDebris(p.x, p.y, 8, '#6e645b', 75, 210, 3.8);
    emitSlash(p.x, p.y, aimAngle, TAU, 1, 104, 'rgba(245, 96, 66, 0.88)', 0.3);
    emitText(p.x, p.y - 36, 'КРОВАВЫЙ ВИХРЬ!', '#ff6e52', 1.05);
  }
}


// ============================================================================
// ОБНОВЛЕНИЕ ИГРОКОВ (СИМУЛЯЦИЯ НА ХОСТЕ / ОФФЛАЙН)
// ============================================================================
function updatePlayer(p, inp, dt) {
  if (p.state === 'dead') return;

  const hero = window.HeroCatalog.getHero(p.heroClass);

  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.exhaustedTimer = Math.max(0, p.exhaustedTimer - dt * getAltarExhaustDecayRate(p));
  p.predatorStepTimer = Math.max(0, (p.predatorStepTimer || 0) - dt);
  p.counterReadyTimer = Math.max(0, (p.counterReadyTimer || 0) - dt);
  p.comboHitExpire = Math.max(0, (p.comboHitExpire || 0) - dt);
  if (!(typeof isHakariJackpotImmortal === 'function' && isHakariJackpotImmortal(p))) {
    p.skillCooldown = Math.max(0, (p.skillCooldown || 0) - dt);
  }
  p.rmbCooldown = Math.max(0, (p.rmbCooldown || 0) - dt);
  p.nauseaTimer = Math.max(0, (p.nauseaTimer || 0) - dt);
  p.invertTimer = Math.max(0, (p.invertTimer || 0) - dt);
  p.disorientTimer = Math.max(0, (p.disorientTimer || 0) - dt);
  p.flashBlindTimer = Math.max(0, (p.flashBlindTimer || 0) - dt);
  p.blackFlashTimer = Math.max(0, (p.blackFlashTimer || 0) - dt);
  p.armorPierceTimer = Math.max(0, (p.armorPierceTimer || 0) - dt);
  p.woundSlowTimer = Math.max(0, (p.woundSlowTimer || 0) - dt);
  if ((p.samuraiStanceTimer || 0) > 0) {
    p.samuraiStanceTimer = Math.max(0, p.samuraiStanceTimer - dt);
    if (p.samuraiStanceTimer <= 0 && p.state !== 'windup' && p.state !== 'active') {
      p.samuraiUltActive = false;
    }
  }
  if (isDevGodModeFor(p)) {
    p.hp = p.maxHp;
  }
  if (isDevNoDebuffsFor(p)) {
    p.burnTimer = 0;
    p.bleedTimer = 0;
    p.slowTimer = 0;
    p.nauseaTimer = 0;
    p.invertTimer = 0;
    p.invertControlTimer = 0;
    p.disorientTimer = 0;
    p.flashBlindTimer = 0;
    p.blackFlashTimer = 0;
    p.armorPierceTimer = 0;
    p.slimeTimer = 0;
    p.mahitoCurseTimer = 0;
    p.kashimoShockTimer = 0;
    p.kashimoAuraSlowTimer = 0;
    p.hakariWeakenTimer = 0;
    p.hakariUnluckyTimer = 0;
    p.getoSlowTimer = 0;
    p.kashimoInvertTimer = 0;
    p.gojoReverseTimer = 0;
    p.gojoBrainOverheatTimer = 0;
    p.sukunaExhaustTimer = 0;
    p.mahoragaExhaustTimer = 0;
    p.itadoriExhaustTimer = 0;
    p.kashimoExhaustTimer = 0;
    p.hakariExhaustTimer = 0;
    p.mahitoExhaustTimer = 0;
    p.getoSuperExhaustTimer = 0;
    p.tojiWindedTimer = 0;
    p.yutaRikaCooldown = 0;
  }
  if (isDevInfStaminaFor(p)) {
    p.stamina = p.maxStamina;
    p.exhaustedTimer = 0;
    p.staminaDelay = 0;
  }
  if (isDevInfSkillsFor(p)) {
    p.skillCooldown = 0;
    p.rmbCooldown = 0;
    p.superSkillCd = 0;
    p.yutaRikaCooldown = 0;
    p.fpSlamCd = 0;
    if (p.heroClass === 'fallen_paladin' && (p.fpAscendTimer || 0) <= 0) {
      p.fpShards = 6;
    }
  }
  updateStatusEffects(p, dt);
  if (p.state === 'dead') return;
  if (typeof updateJjkPlayerPreState === 'function') updateJjkPlayerPreState(p, inp, dt);
  if (typeof updateFallenPaladinPreState === 'function') updateFallenPaladinPreState(p, inp, dt);
  if (typeof updateWaxiddPreState === 'function') updateWaxiddPreState(p, inp, dt);
  if (typeof updateStylenismoPreState === 'function') updateStylenismoPreState(p, inp, dt);
  if ((p.jjkDomCastTimer || 0) > 0 && p.state === 'stagger') {
    p.state = 'idle';
    p.stateTimer = 0;
  }

  // Ярость игрока-Берсерка при ОЗ <= 45%: урон 30 -> 38, выносливость 95 -> 125!
  if (hero.hasRage && !p.enraged && p.hp > 0 && p.hp <= p.maxHp * 0.45) {
    p.enraged = true;
    p.maxStamina = Math.round((hero.rageStamina || 125) * getAltarMaxStaminaMult(p));
    p.stamina = Math.min(p.maxStamina, p.stamina + 35);
    emitText(p.x, p.y - 38, 'ЯРОСТЬ! +УРОН +ВЫН.', '#ff5e47', 1.1);
    emitParticles(p.x, p.y, '#d6332c', 16, 40, 150, 0.25, 0.55, 3.8);
    emitLog(`${p.name} впадает в Ярость (урон 38, выносливость ${p.maxStamina})!`, 'gold');
  } else if (hero.hasRage && p.enraged && p.hp > p.maxHp * 0.55) {
    p.enraged = false;
    p.maxStamina = Math.round(hero.stamina * getAltarMaxStaminaMult(p));
    p.stamina = Math.min(p.maxStamina, p.stamina);
  }

  const isSlime = typeof isEntitySlime === 'function' && isEntitySlime(p);
  const isDomCasting = (p.jjkDomCastTimer || 0) > 0;
  const effectiveAim = (p.invertControlTimer || 0) > 0 ? inp.aim + Math.sin(gameTime * 34) * 0.14 : inp.aim;
  const effInp = effectiveAim === inp.aim ? inp : { ...inp, aim: effectiveAim };

  if (inp.atkSeq > p.lastAtkSeq) {
    p.lastAtkSeq = inp.atkSeq;
    tryPlayerAttack(p, effectiveAim, false, effInp);
  }
  if ((inp.altSeq || 0) > (p.lastAltSeq || 0)) {
    p.lastAltSeq = inp.altSeq;
    if (!isSlime && !isDomCasting) {
      if (hero.offhandKind === 'volley') {
        tryPlayerAttack(p, effectiveAim, true, effInp);
      } else if (hero.offhandKind === 'magma_wall') {
        tryMageMagmaWall(p, effectiveAim);
      } else if (hero.offhandKind === 'waxidd_mines' && typeof tryWaxiddAltStart === 'function') {
        tryWaxiddAltStart(p, effInp);
      } else if (hero.offhandKind === 'grav_focus' && typeof tryStylenismoAltStart === 'function') {
        tryStylenismoAltStart(p, effInp);
      } else if (typeof tryJjkPlayerAlt === 'function') {
        tryJjkPlayerAlt(p, effInp);
      }
    }
  }
  if ((inp.skillSeq || 0) > (p.lastSkillSeq || 0)) {
    p.lastSkillSeq = inp.skillSeq;
    tryPlayerSkill(p, effectiveAim, effInp);
  }
  if ((inp.superSeq || 0) > (p.lastSuperSeq || 0)) {
    p.lastSuperSeq = inp.superSeq;
    if (p.heroClass === 'fallen_paladin' && !isSlime && !isDomCasting && typeof tryFallenPaladinAscend === 'function') {
      tryFallenPaladinAscend(p);
    } else if (p.heroClass === 'waxidd' && !isSlime && !isDomCasting && typeof tryWaxiddBarrage === 'function') {
      tryWaxiddBarrage(p, effInp);
    } else if (p.heroClass === 'stylenismo' && !isSlime && !isDomCasting && typeof tryStylenismoUlt === 'function') {
      tryStylenismoUlt(p, effInp);
    } else if (
      !isSlime &&
      !isDomCasting &&
      (p.mahitoWormTimer || 0) <= 0 &&
      (p.tojiBlitzTimer || 0) <= 0 &&
      typeof tryJjkSuperSkill === 'function'
    ) {
      tryJjkSuperSkill(p, effInp);
    }
  }
  if ((inp.extraSkillSeq || 0) > (p.lastExtraSkillSeq || 0)) {
    p.lastExtraSkillSeq = inp.extraSkillSeq;
    if (p.heroClass === 'fallen_paladin' && !isSlime && !isDomCasting && typeof tryFallenPaladinAscend === 'function') {
      tryFallenPaladinAscend(p);
    } else if (p.heroClass === 'waxidd' && !isSlime && !isDomCasting && typeof tryWaxiddBarrage === 'function') {
      tryWaxiddBarrage(p, effInp);
    } else if (p.heroClass === 'stylenismo' && !isSlime && !isDomCasting && typeof tryStylenismoUlt === 'function') {
      tryStylenismoUlt(p, effInp);
    } else if (
      !isSlime &&
      !isDomCasting &&
      (p.mahitoWormTimer || 0) <= 0 &&
      (p.tojiBlitzTimer || 0) <= 0 &&
      (p.sukunaExhaustTimer || 0) <= 0 &&
      (p.gojoBrainOverheatTimer || 0) <= 0 &&
      (p.mahitoExhaustTimer || 0) <= 0 &&
      (p.getoSuperExhaustTimer || 0) <= 0 &&
      typeof handleJjkExtraSkill === 'function'
    ) {
      handleJjkExtraSkill(p, effInp);
    }
  }
  if ((inp.jjkSlotSeq || 0) > (p.lastJjkSlotSeq || 0)) {
    p.lastJjkSlotSeq = inp.jjkSlotSeq;
    if (!isSlime && !isDomCasting && typeof handleJjkSlotSelect === 'function') {
      handleJjkSlotSelect(p, inp.jjkSlotSelect);
    }
  }
  if (inp.dodgeSeq > p.lastDodgeSeq) {
    p.lastDodgeSeq = inp.dodgeSeq;
    tryPlayerDodge(p, inp.ix, inp.iy);
  }
  if (inp.potSeq > p.lastPotSeq) {
    p.lastPotSeq = inp.potSeq;
    tryPlayerPotion(p);
  }

  const canBlockClass =
    !isSlime &&
    !isDomCasting &&
    hero.offhandKind !== 'volley' &&
    hero.offhandKind !== 'magma_wall' &&
    hero.offhandKind !== 'gojo_red' &&
    hero.offhandKind !== 'maho_dash' &&
    hero.offhandKind !== 'sukuna_fuga' &&
    hero.offhandKind !== 'itadori_blood' &&
    hero.offhandKind !== 'toji_swap' &&
    hero.offhandKind !== 'mahito_domain' &&
    hero.offhandKind !== 'kashimo_bolt' &&
    hero.offhandKind !== 'hakari_stance' &&
    hero.offhandKind !== 'yuta_rika' &&
    hero.offhandKind !== 'geto_summon' &&
    hero.offhandKind !== 'waxidd_mines' &&
    hero.offhandKind !== 'grav_focus';
  // Ближники в PvE могут отменять последние 38% фазы recovery постановкой блока (ПКМ)
  if (
    canBlockClass &&
    inp.block &&
    p.state === 'recovery' &&
    p.exhaustedTimer <= 0 &&
    p.stamina > 2 &&
    typeof isMeleeHeroForPveBalance === 'function' &&
    isMeleeHeroForPveBalance(p) &&
    p.stateTimer >= p.stateDuration * 0.62
  ) {
    p.state = 'idle';
    p.stateTimer = 0;
    p.whiffed = false;
  }
  const wantsBlock = canBlockClass && inp.block && p.state === 'idle' && p.exhaustedTimer <= 0 && p.stamina > 2;
  if (wantsBlock && !p.blocking) {
    p.blocking = true;
    p.blockStartTime = gameTime;
    p.blockHoldDuration = 0;
  } else if (!wantsBlock && p.blocking) {
    p.blocking = false;
    p.blockHoldDuration = 0;
  }
  if (p.blocking) p.blockHoldDuration += dt;

  if (p.staminaDelay > 0) {
    p.staminaDelay -= dt;
  } else if (p.state === 'idle' || p.state === 'drinking') {
    const gojoDomRegenMult =
      p.heroClass === 'gojo' && typeof hasActiveGojoDomain === 'function' && hasActiveGojoDomain(p) ? 1.15 : 1.0;
    const p2RegenMult = typeof getJjkPack2StaminaRegenMult === 'function' ? getJjkPack2StaminaRegenMult(p) : 1.0;
    const p3RegenMult = typeof getJjkPack3StaminaRegenMult === 'function' ? getJjkPack3StaminaRegenMult(p) : 1.0;
    const p4RegenMult = typeof getJjkPack4StaminaRegenMult === 'function' ? getJjkPack4StaminaRegenMult(p) : 1.0;
    const regenRate =
      (p.blocking ? 10 : 36) * getAltarStaminaRegenMult(p) * gojoDomRegenMult * p2RegenMult * p3RegenMult * p4RegenMult;
    p.stamina = Math.min(p.maxStamina, p.stamina + regenRate * dt);
  }

  if (p.state === 'idle' || p.state === 'drinking') {
    p.angle = rotateToward(p.angle, effectiveAim, 16 * dt);
  } else if (p.state === 'windup') {
    p.angle = rotateToward(p.angle, effectiveAim, (hero.isRanged ? 10 : 4.5) * dt);
    p.attackOriginAngle = p.angle;
  }

  const inputLen = Math.hypot(inp.ix, inp.iy);
  const invSign =
    (p.invertTimer || 0) > 0 || (p.invertControlTimer || 0) > 0 || (p.gojoReverseTimer || 0) > 0 ? -1 : 1;
  const ix = inputLen > 0 ? (inp.ix / inputLen) * invSign : 0;
  const iy = inputLen > 0 ? (inp.iy / inputLen) * invSign : 0;

  p.stateTimer += dt;

  if (p.state === 'skill_dash') {
    const kind = p.skillDashKind;
    if (kind === 'berserk_spin') {
      p.angle = normalizeAngle(p.angle + 18 * dt);
      p.vx = lerp(p.vx, ix * 165, 8 * dt);
      p.vy = lerp(p.vy, iy * 165, 8 * dt);
    } else {
      p.vx = Math.cos(p.skillDashAngle) * p.skillDashSpeed;
      p.vy = Math.sin(p.skillDashAngle) * p.skillDashSpeed;
      p.angle = p.skillDashAngle;
      if (kind === 'assassin_pierce' && Math.random() < 40 * dt) {
        ghosts.push({ x: p.x, y: p.y, angle: p.angle, color: 'rgba(130, 198, 255, 0.4)', life: 0.2, maxLife: 0.2 });
      } else if (kind === 'toji_dash' && Math.random() < 48 * dt) {
        ghosts.push({
          x: p.x,
          y: p.y,
          angle: p.angle,
          color: (p.tojiWeapon || 'dagger') === 'spear' ? 'rgba(120, 232, 255, 0.45)' : 'rgba(180, 140, 255, 0.42)',
          life: 0.18,
          maxLife: 0.18
        });
      }
    }

    for (const cand of [...players, ...enemies]) {
      if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
      if (isFriendly(p, cand) || p.skillDashHitIds.has(cand.id)) continue;

      let hit = false;
      const dd = dist(p.x, p.y, cand.x, cand.y);
      if (kind === 'berserk_spin') {
        hit = dd <= 102 + cand.radius && hasLineOfSight(p.x, p.y, cand.x, cand.y);
      } else if (kind === 'spear_pierce') {
        const ang = Math.atan2(cand.y - p.y, cand.x - p.x);
        hit = dd <= 120 + cand.radius && Math.abs(angleDiff(p.skillDashAngle, ang)) < 0.65 && hasLineOfSight(p.x, p.y, cand.x, cand.y);
      } else {
        hit = dd <= p.radius + cand.radius + 14;
      }
      if (!hit) continue;

      p.skillDashHitIds.add(cand.id);
      if (isBossTransitionInvuln(cand) || isDevGodModeFor(cand)) {
        emitSfx('armorClank');
        emitText(cand.x, cand.y - 34, 'НЕУЯЗВИМ!', '#ffd06b', 0.9);
        continue;
      }

      const pushA = dd > 1 ? Math.atan2(cand.y - p.y, cand.x - p.x) : p.skillDashAngle;
      const kbMult = cand.isBoss ? 0.35 : 1.0;

      if (kind === 'maho_dash') {
        p.stateTimer = p.stateDuration;
        continue;
      }
      if (kind === 'toji_dash' && typeof handleTojiDashHit === 'function') {
        handleTojiDashHit(p, cand, pushA, kbMult);
        continue;
      }
      if (kind === 'yuta_toji_dash' && typeof handleYutaTojiDashHit === 'function') {
        handleYutaTojiDashHit(p, cand, pushA, kbMult);
        continue;
      }
      if (kind === 'knight_bash') {
        let dmg = Math.max(1, Math.round(24 * getPvpTierDmgMult(p)));
        if (cand.armor > 0 && cand.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - cand.armor)));
        dmg = applyAltarAttackModifiers(p, cand, dmg, { isHeavyOrSkill: true });
        if (typeof applyJjkDamageModifiers === 'function') dmg = applyJjkDamageModifiers(p, cand, dmg, 'melee');
        if (tryApplyBossDamage(cand, dmg, p)) {
          p.stateTimer = p.stateDuration;
          continue;
        }
        const prevHp = cand.hp;
        cand.hp = Math.max(0, cand.hp - dmg);
        recordPlayerDamage(p, cand, prevHp - cand.hp);
        cand.hurtFlash = 0.24;
        cand.vx += Math.cos(pushA) * 260 * kbMult;
        cand.vy += Math.sin(pushA) * 260 * kbMult;
        cand.blocking = false;
        if (!(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand))) {
          cand.state = 'stagger';
          cand.stateTimer = 0;
          cand.stateDuration = cand.isBoss
            ? 0.65
            : gameMode === 'pvp' && cand.isPlayer
              ? PVP_BALANCE.knightBashStunDuration
              : 0.85;
        }
        emitHitstop(0.055);
        emitShake(6, 0.18);
        emitSfx('guardBreak');
        emitSparks(cand.x, cand.y, pushA, '#f5d982', 14, 240);
        emitText(cand.x, cand.y - 34, `-${dmg} ОГЛУШЁН!`, '#f5d982', 1.05);
        p.stateTimer = p.stateDuration;
      } else if (kind === 'assassin_pierce') {
        let dmg = Math.max(1, Math.round(15 * getPvpTierDmgMult(p)));
        if (cand.armor > 0 && cand.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - cand.armor)));
        dmg = applyAltarAttackModifiers(p, cand, dmg, { isHeavyOrSkill: true });
        if (typeof applyJjkDamageModifiers === 'function') dmg = applyJjkDamageModifiers(p, cand, dmg, 'melee');
        if (tryApplyBossDamage(cand, dmg, p)) {
          continue;
        }
        const prevHp = cand.hp;
        cand.hp = Math.max(0, cand.hp - dmg);
        recordPlayerDamage(p, cand, prevHp - cand.hp);
        cand.hurtFlash = 0.2;
        emitSfx('hit');
        emitBlood(cand.x, cand.y, p.skillDashAngle, false);
        emitText(cand.x, cand.y - 28, `-${dmg} ПРОКОЛ`, '#9ad4ff', 0.98);
        // Вампиризм +4% макс. ОЗ (до 2 целей за один рывок для баланса коопа)
        if (p.skillDashHitIds.size <= 2 && p.hp > 0 && p.hp < p.maxHp) {
          const steal = Math.min(p.maxHp - p.hp, Math.max(3, Math.round(p.maxHp * 0.04)));
          if (steal > 0) {
            p.hp += steal;
            emitText(p.x, p.y - 30, `+${steal} ОЗ`, '#e86464', 0.88);
          }
        }
        if (cand.hp > 0) {
          if (p.comboHitTargetId === cand.id && (p.comboHitExpire || 0) > 0) {
            applyBleed(cand, p, 3.2);
            p.comboHitTargetId = '';
            p.comboHitExpire = 0;
          } else {
            p.comboHitTargetId = cand.id;
            p.comboHitExpire = 2.2;
          }
        }
      } else if (kind === 'spear_pierce') {
        let dmg = applyAltarAttackModifiers(p, cand, Math.max(1, Math.round(36 * getPvpTierDmgMult(p))), { isHeavyOrSkill: true });
        if (typeof applyJjkDamageModifiers === 'function') dmg = applyJjkDamageModifiers(p, cand, dmg, 'melee');
        if (tryApplyBossDamage(cand, dmg, p)) {
          continue;
        }
        const prevHp = cand.hp;
        cand.hp = Math.max(0, cand.hp - dmg);
        recordPlayerDamage(p, cand, prevHp - cand.hp);
        cand.hurtFlash = 0.24;
        cand.vx += Math.cos(p.skillDashAngle) * 240 * kbMult;
        cand.vy += Math.sin(p.skillDashAngle) * 240 * kbMult;
        emitHitstop(0.04);
        emitShake(5, 0.15);
        emitSfx('hit');
        emitBlood(cand.x, cand.y, p.skillDashAngle, true);
        emitText(cand.x, cand.y - 32, `-${dmg} ПРОБИТИЕ!`, '#f5d982', 1.05);
      } else if (kind === 'berserk_spin') {
        let dmg = Math.max(1, Math.round((p.enraged ? 44 : 34) * getPvpTierDmgMult(p)));
        if (cand.armor > 0 && cand.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - cand.armor)));
        dmg = applyAltarAttackModifiers(p, cand, dmg, { isHeavyOrSkill: true });
        if (typeof applyJjkDamageModifiers === 'function') dmg = applyJjkDamageModifiers(p, cand, dmg, 'melee');
        if (tryApplyBossDamage(cand, dmg, p)) {
          continue;
        }
        const prevHp = cand.hp;
        cand.hp = Math.max(0, cand.hp - dmg);
        recordPlayerDamage(p, cand, prevHp - cand.hp);
        cand.hurtFlash = 0.24;
        cand.vx += Math.cos(pushA) * 210 * kbMult;
        cand.vy += Math.sin(pushA) * 210 * kbMult;
        emitSfx('hit');
        emitBlood(cand.x, cand.y, pushA, true);
        emitText(cand.x, cand.y - 30, `-${dmg} ВИХРЬ`, '#ff7d59', 1.02);
        if (p.enraged && p.hp > 0 && p.hp < p.maxHp) {
          const steal = Math.min(p.maxHp - p.hp, 4);
          if (steal > 0) {
            p.hp += steal;
            emitText(p.x, p.y - 30, `+${steal} ОЗ`, '#e86464', 0.85);
          }
        }
      }

      if (cand.hp <= 0) handleEntityDeath(cand, p);
    }

    if (p.stateTimer >= p.stateDuration) {
      if (kind === 'maho_dash' && typeof triggerMahoragaDashSlam === 'function') {
        triggerMahoragaDashSlam(p);
      }
      p.state = 'idle';
      p.stateTimer = 0;
      p.skillDashKind = '';
    }
  } else if (typeof updateJjkPlayerCustomState === 'function' && updateJjkPlayerCustomState(p, inp, ix, iy, dt)) {
    // Обработано в jjk_heroes.js (зарядка Фиолетового / Сукуны)
  } else if (typeof updateFallenPaladinCustomState === 'function' && updateFallenPaladinCustomState(p, inp, ix, iy, dt)) {
    // Обработано в combat_fallen_paladin.js (удержание Раскола Земли)
  } else if (typeof updateWaxiddCustomState === 'function' && updateWaxiddCustomState(p, inp, ix, iy, dt)) {
    // Обработано в combat_waxidd.js (Взрывной Прыжок / каст Бомбардировки)
  } else if (typeof updateStylenismoCustomState === 'function' && updateStylenismoCustomState(p, inp, ix, iy, dt)) {
    // Обработано в combat_stylenismo.js (рисование Дуги Искажения / каст Сжатия Пространства)
  } else if (p.state === 'charging') {
    // Самурай удерживает ЛКМ: копит заряд для разрубающего удара (короткое нажатие -> быстрый удар с разворота!)
    p.chargeTimer = (p.chargeTimer || 0) + dt;
    p.angle = rotateToward(p.angle, inp.aim, 12 * dt);
    p.attackOriginAngle = p.angle;
    const moveSpeedMult = typeof getAltarMoveSpeedMult === 'function' ? getAltarMoveSpeedMult(p) : 1.0;
    const slowWalk = (p.moveSpeed || hero.moveSpeed || 196) * 0.36 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowWalk, 10 * dt);
    p.vy = lerp(p.vy, iy * slowWalk, 10 * dt);
    if (p.chargeTimer >= 0.22 && Math.random() < 18 * dt) {
      emitParticles(p.x, p.y, p.chargeTimer >= 0.85 ? '#4affdf' : '#9cf5e8', 1, 15, 75, 0.16, 0.34, 2.8);
    }
    const released = !inp.atkHold;
    if (released || p.chargeTimer >= 1.25) {
      const isCharged = p.chargeTimer >= 0.22;
      const chargeK = isCharged ? clamp((p.chargeTimer - 0.22) / 0.63, 0, 1) : 0;
      const cost = isCharged ? 28 : hero.staminaCost;
      p.state = 'windup';
      p.stateTimer = 0;
      p.stateDuration = isCharged ? 0.08 : 0.09;
      p.attackType = isCharged ? 'samurai_charge' : 'slash';
      const rawSamuraiDmg = isCharged ? Math.round(30 + chargeK * 16) : hero.attackDamage;
      p.attackDamage = Math.max(1, Math.round(rawSamuraiDmg * getPvpTierDmgMult(p)));
      p.attackReach = isCharged ? 122 : hero.attackReach;
      p.attackArc = isCharged ? 2.35 : hero.attackArc;
      p.hitConnected = false;
      p.whiffed = false;
      p.hitTargets.clear();
      p.swingDir *= -1;
      p.attackOriginAngle = p.angle;
      attackSeqId++;
      p.currentAttackId = attackSeqId;
      spendStamina(p, cost);
      emitSfx(isCharged ? 'swingHeavy' : 'swing');
      if (isCharged) {
        emitText(p.x, p.y - 36, chargeK >= 0.9 ? 'МАКС. РАЗРУБ!' : 'РАЗРУБ!', '#5efce0', chargeK >= 0.9 ? 1.15 : 1.0);
      }
      p.chargeTimer = 0;
    }
  } else if (p.state === 'idle') {
    const slowMult =
      (p.disorientTimer || 0) > 0
        ? 0.7
        : (p.woundSlowTimer || 0) > 0
          ? gameMode === 'pvp'
            ? PVP_BALANCE.samuraiWoundSlowMult
            : 0.68
          : (p.slowTimer || 0) > 0
            ? gameMode === 'pvp'
              ? PVP_BALANCE.archerParalyzeSlowMult
              : 0.72
            : 1.0;
    const voidSlowMult =
      (p.voidSlowTimer || 0) > 0 ? (gameMode === 'pvp' ? PVP_BALANCE.gojoVoidSlowMult : 0.55) : 1.0;
    const mahoSpeedMult =
      ((p.mahoAdaptBuffTimer || 0) > 0 ? 1.16 : 1.0) *
      ((p.mahoRoarSpeedTimer || 0) > 0 ? 1.22 : 1.0) *
      ((p.mahoragaExhaustTimer || 0) > 0 ? 0.8 : 1.0);
    const domCastSlowMult = (p.jjkDomCastTimer || 0) > 0 ? 0.45 : 1.0;
    const sukunaExhMult = (p.sukunaExhaustTimer || 0) > 0 ? 0.85 : 1.0;
    const p2SpeedMult = typeof getJjkPack2SpeedMult === 'function' ? getJjkPack2SpeedMult(p) : 1.0;
    const p3SpeedMult = typeof getJjkPack3SpeedMult === 'function' ? getJjkPack3SpeedMult(p) : 1.0;
    const p4SpeedMult = typeof getJjkPack4SpeedMult === 'function' ? getJjkPack4SpeedMult(p) : 1.0;
    const fpSpeedMult = typeof getFallenPaladinSpeedMult === 'function' ? getFallenPaladinSpeedMult(p) : 1.0;
    const waxiddSpeedMult = typeof getWaxiddSpeedMult === 'function' ? getWaxiddSpeedMult(p) : 1.0;
    const stylenismoSpeedMult = typeof getStylenismoSpeedMult === 'function' ? getStylenismoSpeedMult(p) : 1.0;
    const moveSpeedMult = typeof getAltarMoveSpeedMult === 'function' ? getAltarMoveSpeedMult(p) : 1.0;
    const moveBase =
      (p.moveSpeed || hero.moveSpeed || 186) *
      (p.enraged ? 1.15 : 1.0) *
      slowMult *
      voidSlowMult *
      mahoSpeedMult *
      domCastSlowMult *
      sukunaExhMult *
      p2SpeedMult *
      p3SpeedMult *
      p4SpeedMult *
      fpSpeedMult *
      waxiddSpeedMult *
      stylenismoSpeedMult *
      moveSpeedMult;
    const baseSpeed = p.blocking ? moveBase * 0.56 : p.exhaustedTimer > 0 ? moveBase * 0.68 : moveBase;
    p.vx = lerp(p.vx, ix * baseSpeed, 14 * dt);
    p.vy = lerp(p.vy, iy * baseSpeed, 14 * dt);
    if (inputLen > 0) p.stepPhase += dt * (p.blocking ? 6 : 10);
  } else if (p.state === 'windup') {
    if (hero.isRanged) {
      // Остановка при натяжении тетивы / касте — даёт ближникам честное окно для сближения
      p.vx = lerp(p.vx, ix * 16, 12 * dt);
      p.vy = lerp(p.vy, iy * 16, 12 * dt);
    } else {
      p.vx = lerp(p.vx, Math.cos(p.attackOriginAngle) * 45, 10 * dt);
      p.vy = lerp(p.vy, Math.sin(p.attackOriginAngle) * 45, 10 * dt);
    }
    if (p.stateTimer >= p.stateDuration) {
      if (hero.isRanged) {
        const spawnDist = p.radius + 12;
        const offsets = p.attackType === 'volley' ? [-0.2, 0, 0.2] : [0];
        const projKind = hero.projectileKind || 'arrow';
        const projRadius = hero.projectileRadius || 6;
        const armedPredatorSeq =
          hasAltarBlessing(p, 'predator_step') &&
          (p.predatorStepTimer || 0) > 0 &&
          p.predatorConsumedRollSeq !== p.predatorRollSeq
            ? p.predatorRollSeq || 0
            : 0;
        if (p.heroClass === 'gojo' && typeof fireGojoWindupProjectile === 'function' && fireGojoWindupProjectile(p, armedPredatorSeq)) {
          p.state = 'recovery';
          p.stateTimer = 0;
          p.stateDuration = hero.recovery || 0.41;
        } else {
        for (const off of offsets) {
          const shotAngle = normalizeAngle(p.attackOriginAngle + off);
          let sx = p.x + Math.cos(shotAngle) * spawnDist;
          let sy = p.y + Math.sin(shotAngle) * spawnDist;

          // Огненный шар Мага вылетает прямо из огненной сферы на кончике посоха
          if (hero.id === 'mage' && projKind === 'fireball') {
            // В конце замаха (render_entities.js): staffRot = 0.04, orbX = 46.5, смещение руки по Y = +6
            const staffAngle = shotAngle + 0.04;
            const tipX = p.x + Math.cos(staffAngle) * 46.5 - Math.sin(staffAngle) * 6;
            const tipY = p.y + Math.sin(staffAngle) * 46.5 + Math.cos(staffAngle) * 6;
            let tipBlocked =
              tipX <= TILE + projRadius ||
              tipX >= WORLD_W - TILE - projRadius ||
              tipY <= TILE + projRadius ||
              tipY >= WORLD_H - TILE - projRadius;
            if (!tipBlocked) {
              for (const rect of OBSTACLES) {
                if (
                  pointInRect(tipX, tipY, rect, projRadius * 0.6) ||
                  segmentIntersectsRect(p.x, p.y, tipX, tipY, rect)
                ) {
                  tipBlocked = true;
                  break;
                }
              }
            }
            if (!tipBlocked) {
              sx = tipX;
              sy = tipY;
            }
          }

          spawnProjectile(
            p,
            projKind,
            sx,
            sy,
            shotAngle,
            p.attackDamage,
            hero.projectileSpeed || 680,
            projRadius,
            armedPredatorSeq ? { predatorRollSeq: armedPredatorSeq } : null
          );
        }
        p.state = 'recovery';
        p.stateTimer = 0;
        p.stateDuration = hero.recovery || 0.28;
        }
      } else {
        p.state = 'active';
        p.stateTimer = 0;
        p.stateDuration =
          p.attackType === 'samurai_ult'
            ? 0.16
            : p.attackType === 'toji_dagger'
              ? 0.07
              : p.attackType === 'toji_spear'
                ? 0.10
                : hero.id === 'hakari' && ((p.hakariJackpotTimer || 0) > 0 || (p.hakariTripleTimer || 0) > 0)
                  ? 0.064
                  : hero.id === 'itadori' ||
                      hero.id === 'mahito' ||
                      hero.id === 'kashimo' ||
                      hero.id === 'hakari' ||
                      hero.id === 'yuta' ||
                      hero.id === 'geto'
                    ? 0.08
                    : 0.11;
        p.totemHitIds = new Set();
        const lungeSpd =
          p.attackType === 'samurai_ult'
            ? 280
            : p.attackType === 'samurai_charge'
              ? 315
              : hero.id === 'assassin'
                ? 235
                : hero.id === 'spearman'
                  ? 210
                  : 195;
        p.vx = Math.cos(p.attackOriginAngle) * lungeSpd;
        p.vy = Math.sin(p.attackOriginAngle) * lungeSpd;
        const trailCol =
          p.attackType === 'samurai_ult'
            ? 'rgba(48, 255, 214, 0.96)'
            : p.attackType === 'samurai_charge'
              ? 'rgba(138, 255, 236, 0.92)'
              : p.attackType === 'counter'
                ? 'rgba(245, 217, 130, 0.88)'
                : hero.id === 'samurai'
                  ? 'rgba(128, 245, 224, 0.82)'
                  : hero.id === 'itadori'
                    ? 'rgba(255, 58, 86, 0.84)'
                    : hero.id === 'mahito'
                      ? (p.mahitoTrueFormTimer || 0) > 0
                        ? 'rgba(192, 132, 252, 0.92)'
                        : 'rgba(168, 85, 247, 0.82)'
                      : hero.id === 'kashimo'
                        ? (p.kashimoAmberTimer || 0) > 0
                          ? 'rgba(255, 216, 107, 0.92)'
                          : 'rgba(96, 239, 255, 0.88)'
                        : hero.id === 'hakari'
                          ? (p.hakariTripleTimer || 0) > 0
                            ? 'rgba(74, 222, 128, 0.96)'
                            : p.hakariLastHitMode === 'pure'
                              ? 'rgba(74, 222, 128, 0.9)'
                              : p.hakariLastHitMode === 'mag'
                                ? 'rgba(192, 132, 252, 0.88)'
                                : 'rgba(251, 146, 60, 0.88)'
                          : hero.id === 'yuta'
                            ? 'rgba(244, 114, 182, 0.88)'
                            : hero.id === 'geto'
                              ? 'rgba(168, 85, 247, 0.88)'
                              : hero.id === 'fallen_paladin'
                                ? (p.fpAscendTimer || 0) > 0
                                  ? 'rgba(232, 121, 249, 0.94)'
                                  : 'rgba(168, 85, 247, 0.86)'
                                : p.attackType === 'toji_spear'
                      ? 'rgba(120, 232, 255, 0.88)'
                      : p.attackType === 'toji_dagger'
                        ? 'rgba(220, 232, 245, 0.82)'
                        : hero.id === 'berserker'
                    ? 'rgba(235, 124, 96, 0.78)'
                    : hero.id === 'assassin'
                      ? 'rgba(165, 215, 248, 0.78)'
                      : hero.id === 'spearman'
                        ? 'rgba(235, 206, 152, 0.82)'
                        : p.palette === 'crimson'
                          ? 'rgba(232, 184, 160, 0.75)'
                          : p.palette === 'emerald'
                            ? 'rgba(170, 232, 195, 0.75)'
                            : 'rgba(215, 224, 236, 0.72)';
        emitSlash(p.x, p.y, p.attackOriginAngle, p.attackArc, p.swingDir, p.attackReach, trailCol, p.attackType === 'samurai_ult' ? 0.36 : 0.18);
        if (hero.id === 'geto' && typeof fireGetoThirdHitMiniSpirit === 'function') {
          fireGetoThirdHitMiniSpirit(p);
        }
        if (hero.id === 'fallen_paladin' && (p.fpAscendTimer || 0) > 0 && typeof fireFallenPaladinDarkWave === 'function') {
          fireFallenPaladinDarkWave(p);
        }
        if (p.attackType === 'samurai_charge') {
          emitSlash(p.x, p.y, p.attackOriginAngle, p.attackArc * 0.85, -p.swingDir, p.attackReach * 0.86, 'rgba(255, 255, 255, 0.85)', 0.2);
          emitParticles(p.x + Math.cos(p.attackOriginAngle) * 55, p.y + Math.sin(p.attackOriginAngle) * 55, '#5efce0', 14, 40, 180, 0.2, 0.42, 3.4);
        }
        if (p.attackType === 'samurai_ult') {
          const ux = p.x + Math.cos(p.attackOriginAngle) * 85;
          const uy = p.y + Math.sin(p.attackOriginAngle) * 85;
          emitShake(11, 0.3);
          emitFireRing(ux, uy, 120, 0.34);
          emitImpactCrater(ux, uy, 76, 'slash');
          emitDebris(ux, uy, 14, '#706862', 95, 275, 4.4);
          emitParticles(p.x + Math.cos(p.attackOriginAngle) * 90, p.y + Math.sin(p.attackOriginAngle) * 90, '#3efcd8', 28, 60, 260, 0.25, 0.58, 4.2);
          // Гигантская бирюзовая катана Самурая ЛОМАЕТ колонны (преграды) на арене!
          for (let oi = OBSTACLES.length - 1; oi >= 0; oi--) {
            const rect = OBSTACLES[oi];
            const rcx = rect.x + rect.w * 0.5;
            const rcy = rect.y + rect.h * 0.5;
            const dd = dist(p.x, p.y, rcx, rcy);
            const angO = Math.atan2(rcy - p.y, rcx - p.x);
            if (dd <= p.attackReach + Math.max(rect.w, rect.h) * 0.55 && Math.abs(angleDiff(p.attackOriginAngle, angO)) <= p.attackArc * 0.58) {
              emitDestroyPillar(rect);
              emitText(rcx, rcy - 20, 'КОЛОННА РАЗРУБЛЕНА!', '#4affdf', 1.15);
            }
          }
        }
      }
    }
  } else if (p.state === 'active') {
    p.vx *= Math.pow(0.08, dt);
    p.vy *= Math.pow(0.08, dt);
    for (const target of [...players, ...enemies]) {
      checkMeleeHit(p, target);
    }
    // Удары ближнего боя по тотемам Демонического Колосса и катящимся бочкам
    if (typeof tryHitRollingBarrelMelee === 'function') {
      tryHitRollingBarrelMelee(p);
    }
    if (!p.totemHitIds) p.totemHitIds = new Set();
    for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
      const tot = colossusTotems[ti];
      if (!p.totemHitIds.has(tot.id)) {
        const td = dist(p.x, p.y, tot.x, tot.y);
        const angT = Math.atan2(tot.y - p.y, tot.x - p.x);
        if (td <= p.attackReach + tot.radius && Math.abs(angleDiff(p.attackOriginAngle, angT)) <= p.attackArc * 0.55) {
          p.totemHitIds.add(tot.id);
          hitColossusTotem(tot, p);
        }
      }
    }
    if (p.stateTimer >= p.stateDuration) {
      p.samuraiUltActive = false;
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration =
        p.attackType === 'counter'
          ? 0.18
          : p.attackType === 'toji_dagger'
            ? 0.11
            : p.attackType === 'toji_spear'
              ? 0.19
              : hero.id === 'hakari' && (p.hakariJackpotTimer || 0) > 0
                ? 0.11
                : hero.id === 'hakari' && (p.hakariTripleTimer || 0) > 0
                  ? Math.max(0.11, (hero.recovery || 0.24) / 1.25)
                  : hero.id === 'fallen_paladin' && (p.fpAscendTimer || 0) > 0
                    ? Math.max(0.16, (hero.recovery || 0.34) * 0.75)
                    : hero.recovery || 0.34;
      p.whiffed = !p.hitConnected;
    }
  } else if (p.state === 'recovery') {
    const recSpd = hero.isRanged ? 42 : 68;
    p.vx = lerp(p.vx, ix * recSpd, 8 * dt);
    p.vy = lerp(p.vy, iy * recSpd, 8 * dt);
    if (p.stateTimer >= p.stateDuration) {
      p.state = 'idle';
      p.stateTimer = 0;
      p.whiffed = false;
    }
  } else if (p.state === 'dodge') {
    const spd = (hero.id === 'assassin' ? 600 : 555) * (1 - (p.stateTimer / p.stateDuration) * 0.48);
    p.vx = Math.cos(p.dodgeAngle) * spd;
    p.vy = Math.sin(p.dodgeAngle) * spd;
    if (Math.random() < 0.55) {
      ghosts.push({
        x: p.x,
        y: p.y,
        angle: p.angle,
        life: 0.16,
        maxLife: 0.16,
        color:
          p.palette === 'crimson'
            ? 'rgba(205, 130, 120, 0.28)'
            : p.palette === 'emerald'
              ? 'rgba(120, 205, 155, 0.28)'
              : 'rgba(170, 182, 196, 0.28)'
      });
    }
    if (p.stateTimer >= p.stateDuration) {
      p.state = 'idle';
      p.stateTimer = 0;
    }
  } else if (p.state === 'drinking') {
    p.vx = lerp(p.vx, ix * 64, 10 * dt);
    p.vy = lerp(p.vy, iy * 64, 10 * dt);
    if (!p.potionApplied && p.stateTimer >= 0.44) {
      p.potionApplied = true;
      p.potions--;
      let healed = 0;
      if (gameMode === 'pvp' && isJjkHero(p) && typeof applyJjkHeal === 'function') {
        const rawJjkHeal = Math.max(1, Math.round(p.maxHp * (PVP_BALANCE.jjkPotionHealRatio || 0.25)));
        healed = applyJjkHeal(p, rawJjkHeal);
      } else {
        const pvpPotRatio =
          p.pvpMatchTier === 'jjk'
            ? PVP_BALANCE.jjkPotionHealRatio || 0.25
            : PVP_BALANCE.potionHealRatio;
        const healCap =
          gameMode === 'pvp'
            ? Math.max(1, Math.round(p.maxHp * pvpPotRatio))
            : Math.max(55, Math.round(p.maxHp * 0.45));
        healed = Math.min(healCap, p.maxHp - p.hp);
        p.hp += healed;
      }
      emitParticles(p.x, p.y, '#c93036', 14, 25, 110, 0.25, 0.55, 3.5);
      emitText(p.x, p.y - 30, `+${healed} ОЗ`, '#d9575c', 1.05);
    }
    if (p.stateTimer >= p.stateDuration) {
      p.state = 'idle';
      p.stateTimer = 0;
    }
  } else if (p.state === 'spring_knock') {
    const dur = Math.max(0.05, p.springKnockDuration || p.stateDuration || 0.28);
    const prog = clamp(p.stateTimer / dur, 0, 1);
    const damp = 1 - 0.35 * prog;
    p.vx = (p.springKnockVx || 0) * damp;
    p.vy = (p.springKnockVy || 0) * damp;
    p.springJumpZ = Math.sin(prog * PI) * 28;
    p.springKnockTimer = Math.max(0, dur - p.stateTimer);
    if (p.stateTimer >= dur) {
      p.state = 'idle';
      p.stateTimer = 0;
      p.springKnockTimer = 0;
      p.springKnockVx = 0;
      p.springKnockVy = 0;
      p.springJumpZ = 0;
      p.vx *= 0.25;
      p.vy *= 0.25;
    }
  } else if (p.state === 'stagger') {
    p.vx *= Math.pow(0.02, dt);
    p.vy *= Math.pow(0.02, dt);
    const stagRate = typeof getAltarStaggerDecayRate === 'function' ? getAltarStaggerDecayRate(p) : 1.0;
    if (stagRate > 1.0) {
      p.stateTimer += dt * (stagRate - 1.0);
    }
    if (p.stateTimer >= p.stateDuration) {
      p.state = 'idle';
      p.stateTimer = 0;
    }
  }

  if (p.state !== 'spring_knock' && (p.springJumpZ || 0) !== 0) {
    p.springJumpZ = 0;
    p.springKnockTimer = 0;
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (p.state !== 'mahoraga_leap' && p.state !== 'waxidd_jump') {
    resolveCircleRects(p);
  }
}


