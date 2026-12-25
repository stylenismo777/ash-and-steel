'use strict';
// ТАКТИЧЕСКИЙ ИИ ПРОТИВНИКОВ И КОЛЛИЗИИ СУЩНОСТЕЙ

// ============================================================================
// УМНЫЙ ТАКТИЧЕСКИЙ ИИ ПРОТИВНИКОВ (СОЛО И КООП)
// ============================================================================
function isRangedEnemy(e) {
  return e.role === 'ranged' || e.role === 'caster';
}

function tryEnemyPotion(e) {
  if (e.potions <= 0 || e.state !== 'idle' || e.healCooldown > 0) return false;
  if (e.hp > e.maxHp * 0.45) return false;

  e.state = 'drinking';
  e.stateTimer = 0;
  e.stateDuration = e.isBoss ? 1.15 : 0.95;
  e.potionApplied = false;
  e.healCooldown = 6.5;
  e.aiLabel = 'ПЬЁТ ЗЕЛЬЕ!';
  e.aiLabelTone = 'heal';
  emitSfx('potion');
  emitLog(`${e.name} пьёт флягу крови! Сбейте лечение ударом!`, 'blood');
  return true;
}

function getMobAttackSlotInterval() {
  const diff = getDifficultyCfg();
  if (diff.id === 'easy') return 0.90;
  if (diff.id === 'hard') return 0.55;
  return 0.72;
}

function canMobStartAttackOn(e, target) {
  if (!e || !target || e.isBoss) return true;
  const cfg = window.EnemyCatalog.getArchetype(e.archetype);
  if (cfg && cfg.isBoss) return true;
  const lastT = target._lastMobAttackTime || -99;
  return gameTime - lastT >= getMobAttackSlotInterval();
}

function claimMobAttackSlot(e, target) {
  if (!e || !target || e.isBoss) return;
  const cfg = window.EnemyCatalog.getArchetype(e.archetype);
  if (cfg && cfg.isBoss) return;
  target._lastMobAttackTime = gameTime;
}

function startEnemyAttack(e, type, angleToTarget) {
  const cfg = window.EnemyCatalog.getArchetype(e.archetype);
  if (!e.isBoss && !(cfg && cfg.isBoss) && e._slotTarget && !canMobStartAttackOn(e, e._slotTarget)) {
    e.decisionCooldown = Math.max(e.decisionCooldown || 0, 0.18 + Math.random() * 0.14);
    e.aiLabel = 'ВЫЖИДАЕТ';
    e.aiLabelTone = '';
    return false;
  }
  if (!e.isBoss && !(cfg && cfg.isBoss) && e._slotTarget) {
    claimMobAttackSlot(e, e._slotTarget);
  }
  const isRegularMob = !cfg.isBoss && !cfg.isSummon && !cfg.isGolem;
  const dmgScale = getDifficultyCfg().damageMult * (isRegularMob ? 0.8 : 1.0);
  const rageMult = (e.enraged ? 1.16 : 1.0) * dmgScale;
  const windupMult = e.enraged ? 0.85 : 1.0;

  e.attackType = type;
  e.state = 'windup';
  e.stateTimer = 0;
  e.hitConnected = false;
  e.hitTargets.clear();
  e.swingDir *= -1;
  e.attackOriginAngle = angleToTarget;
  e.angle = angleToTarget;
  e.aggressionTimer = 0;

  if (isRangedEnemy(e)) {
    e.burstLeft = 0;
    if (type === 'volley') {
      e.stateDuration = cfg.windupLight * 1.2;
      e.attackDamage = Math.max(1, Math.round(cfg.damageLight * 0.8 * dmgScale));
      e.attackReach = cfg.attackReach;
      e.attackArc = 0.52;
      e.aiLabel = 'ВЕЕР СТРЕЛ!';
      e.aiLabelTone = 'danger';
      spendStamina(e, cfg.staminaCostLight + 8);
    } else if (type === 'fire_burst') {
      e.burstLeft = 1;
      e.stateDuration = cfg.windupLight * 0.95;
      e.attackDamage = Math.max(1, Math.round(cfg.damageLight * 0.85 * dmgScale));
      e.attackReach = cfg.attackReach;
      e.attackArc = 0.45;
      e.aiLabel = 'ДВОЙНОЙ ЗАЛП!';
      e.aiLabelTone = 'danger';
      spendStamina(e, cfg.staminaCostLight + 8);
    } else {
      e.stateDuration = type === 'punish' ? cfg.windupPunish : cfg.windupLight;
      e.attackDamage = Math.max(1, Math.round(cfg.damageLight * dmgScale));
      e.attackReach = cfg.attackReach;
      e.attackArc = cfg.attackArc;
      e.aiLabel = e.role === 'caster' ? 'ЧИТАЕТ ЗАКЛИНАНИЕ!' : 'ЦЕЛИТСЯ!';
      e.aiLabelTone = 'warn';
      spendStamina(e, cfg.staminaCostLight);
    }
    return;
  }

  e.comboLeft = type === 'combo' ? 1 : 0;

  const B = window.BossCatalog.COLOSSUS;
  if (type === 'boss_phase2') {
    e.stateDuration = B.phase2Windup;
    e.attackDamage = Math.round(B.phase2DmgMax * dmgScale);
    e.attackReach = B.phase2Radius;
    e.attackArc = TAU;
    e.aiLabel = 'ФАЗА II: МЕЧ В ЗЕМЛЮ!';
    e.aiLabelTone = 'danger';
    emitSfx('swingHeavy');
    emitText(e.x, e.y - 44, 'ОТОЙДИТЕ!', '#ff5842', 1.2);
    return;
  } else if (type === 'boss_crossbow_load') {
    e.stateDuration = B.crossbowLoadDuration;
    e.attackDamage = 0;
    e.attackReach = 0;
    e.attackArc = 0;
    e.aiLabel = 'ЗАРЯЖАЕТ АРБАЛЕТ';
    e.aiLabelTone = 'warn';
    spendStamina(e, 14);
    emitSfx('block');
    return;
  } else if (type === 'boss_crossbow_fire') {
    e.stateDuration = B.crossbowFireWindup;
    e.attackDamage = Math.max(1, Math.round(B.crossbowBoltDamage * dmgScale));
    e.attackReach = 480;
    e.attackArc = 0.25;
    e.aiLabel = 'ВЫСТРЕЛ АРБАЛЕТА!';
    e.aiLabelTone = 'danger';
    spendStamina(e, 12);
    return;
  } else if (type === 'boss_slam') {
    e.stateDuration = B.slamWindup;
    e.attackDamage = Math.max(1, Math.round(B.slamDamage * dmgScale));
    e.attackReach = B.slamRange;
    e.attackArc = 0.4;
    e.aiLabel = 'РАСКОЛ ЗЕМЛИ!';
    e.aiLabelTone = 'danger';
    spendStamina(e, B.slamStamina);
    emitSfx('swingHeavy');
    return;
  } else if (type === 'boss_spin') {
    e.stateDuration = B.spinWindup;
    e.attackDamage = Math.max(1, Math.round(B.spinDamage * dmgScale));
    e.attackReach = B.spinReach;
    e.attackArc = TAU;
    e.aiLabel = 'РАСКРУТКА 360°!';
    e.aiLabelTone = 'danger';
    spendStamina(e, B.spinStamina);
    emitSfx('swingHeavy');
    return;
  } else if (type === 'boss_quick') {
    e.stateDuration = B.quickWindup;
    e.attackDamage = Math.max(1, Math.round(B.quickDamage * dmgScale));
    e.attackReach = B.quickReach;
    e.attackArc = B.quickArc;
    e.aiLabel = 'БЫСТРЫЙ УДАР';
    e.aiLabelTone = 'warn';
    spendStamina(e, B.quickStamina);
    emitSfx('swing');
    return;
  }

  if (type === 'enemy_bash') {
    e.stateDuration = 0.34;
    e.attackDamage = Math.max(1, Math.round(14 * dmgScale));
    e.attackReach = 74;
    e.attackArc = 1.25;
    e.aiLabel = 'ТАРАН ЩИТОМ!';
    e.aiLabelTone = 'danger';
    spendStamina(e, 24);
    emitSfx('swingHeavy');
    return;
  } else if (type === 'enemy_pierce') {
    e.stateDuration = 0.28;
    e.attackDamage = Math.max(1, Math.round(14 * dmgScale));
    e.attackReach = 76;
    e.attackArc = 1.1;
    e.aiLabel = 'ТЕНЕВОЙ ПРОКОЛ!';
    e.aiLabelTone = 'danger';
    spendStamina(e, 30);
    emitSfx('dodge');
    return;
  } else if (type === 'enemy_spear_pierce') {
    e.stateDuration = 0.36;
    e.attackDamage = Math.max(1, Math.round(32 * dmgScale));
    e.attackReach = 148;
    e.attackArc = 0.8;
    e.aiLabel = 'ПРОНЗАЮЩИЙ ВЫПАД!';
    e.aiLabelTone = 'danger';
    spendStamina(e, 26);
    emitSfx('swingHeavy');
    return;
  } else if (type === 'enemy_spin') {
    e.stateDuration = 0.44;
    e.attackDamage = Math.max(1, Math.round((e.enraged ? 38 : 30) * dmgScale));
    e.attackReach = 100;
    e.attackArc = TAU;
    e.aiLabel = 'КРОВАВЫЙ ВИХРЬ!';
    e.aiLabelTone = 'danger';
    spendStamina(e, 28);
    emitSfx('swingHeavy');
    return;
  }

  if (type === 'counter') {
    e.stateDuration = 0.16;
    e.attackDamage = Math.round(cfg.damageLight * 1.2 * rageMult);
    e.attackReach = cfg.attackReach + 8;
    e.attackArc = cfg.attackArc;
    e.aiLabel = 'КОНТРАТАКА!';
    e.aiLabelTone = 'danger';
    spendStamina(e, 14);
  } else if (type === 'punish') {
    e.stateDuration = cfg.windupPunish * windupMult;
    e.attackDamage = Math.round(cfg.damagePunish * rageMult);
    e.attackReach = cfg.attackReach + 6;
    e.attackArc = Math.min(cfg.attackArc, 1.55);
    e.aiLabel = 'НАКАЗЫВАЕТ!';
    e.aiLabelTone = 'danger';
    spendStamina(e, cfg.staminaCostLight);
    emitText(e.x, e.y - 36, 'ВЫПАД!', '#f29559', 0.9);
  } else if (type === 'lunge') {
    e.stateDuration = Math.max(0.24, cfg.windupLight * 0.92 * windupMult);
    e.attackDamage = Math.round(cfg.damageLight * 1.08 * rageMult);
    e.attackReach = cfg.attackReach + 12;
    e.attackArc = Math.min(cfg.attackArc, 1.35);
    e.lungeCooldown = 2.6;
    e.aiLabel = 'РЫВОК!';
    e.aiLabelTone = 'danger';
    spendStamina(e, cfg.staminaCostLight + 6);
    emitText(e.x, e.y - 36, 'РЫВОК!', '#f0a259', 0.88);
  } else if (type === 'combo') {
    e.stateDuration = Math.max(0.2, cfg.windupLight * 0.86 * windupMult);
    e.attackDamage = Math.round(cfg.damageLight * 0.85 * rageMult);
    e.attackReach = cfg.attackReach;
    e.attackArc = cfg.attackArc;
    e.aiLabel = 'СЕРИЯ УДАРОВ!';
    e.aiLabelTone = 'warn';
    spendStamina(e, cfg.staminaCostLight);
  } else if (type === 'sweep') {
    e.stateDuration = cfg.windupHeavy * 0.92 * windupMult;
    e.attackDamage = Math.round(cfg.damageHeavy * 0.92 * rageMult);
    e.attackReach = cfg.attackReach + 6;
    e.attackArc = 2.45;
    e.aiLabel = 'КРУГОВОЙ!';
    e.aiLabelTone = 'danger';
    spendStamina(e, cfg.staminaCostHeavy);
  } else if (type === 'heavy') {
    e.stateDuration = cfg.windupHeavy * windupMult;
    e.attackDamage = Math.round(cfg.damageHeavy * rageMult);
    e.attackReach = cfg.attackReach + 6;
    e.attackArc = cfg.attackArc;
    e.aiLabel = e.isBoss ? 'СОКРУШЕНИЕ!' : 'ПРОБИВАЮЩИЙ!';
    e.aiLabelTone = 'danger';
    spendStamina(e, cfg.staminaCostHeavy);
  } else {
    e.stateDuration = cfg.windupLight * windupMult;
    e.attackDamage = Math.round(cfg.damageLight * rageMult);
    e.attackReach = cfg.attackReach;
    e.attackArc = cfg.attackArc;
    e.aiLabel = 'АТАКУЕТ';
    e.aiLabelTone = 'warn';
    spendStamina(e, cfg.staminaCostLight);
  }
  emitSfx(type === 'heavy' || type === 'sweep' || e.isBoss ? 'swingHeavy' : 'swing');
}

function startEnemyBackstep(e, awayAngle) {
  e.state = 'backstep';
  e.stateTimer = 0;
  e.stateDuration = e.archetype === 'assassin' ? 0.2 : 0.24;
  e.backstepAngle = awayAngle;
  e.backstepCooldown = e.archetype === 'assassin' ? 1.45 : isRangedEnemy(e) ? 2.6 : 2.1;
  e.aiLabel = 'УКЛОНЯЕТСЯ';
  e.aiLabelTone = '';
  spendStamina(e, 16);
  emitSfx('dodge');
  emitParticles(e.x, e.y + 8, '#736c63', 6, 20, 80, 0.18, 0.36, 3.5);
}

function computeSteeredVelocity(fromX, fromY, targetDirX, targetDirY, speed, selfId, strafeDir = 1, entityRadius = 20) {
  const dLen = Math.hypot(targetDirX, targetDirY);
  const dirX = dLen > 0.001 ? targetDirX / dLen : 0;
  const dirY = dLen > 0.001 ? targetDirY / dLen : 0;
  let sx = dirX;
  let sy = dirY;

  // Внешние стены арены: отталкивание + скольжение вдоль стены при упирании
  const margin = TILE + entityRadius + 16;
  if (fromX < margin) {
    const p = (margin - fromX) / 28;
    sx += p * 1.4;
    if (dirX < -0.25) sy += (fromY < WORLD_H * 0.5 ? 1 : -1) * p * 1.1;
  }
  if (fromX > WORLD_W - margin) {
    const p = (fromX - (WORLD_W - margin)) / 28;
    sx -= p * 1.4;
    if (dirX > 0.25) sy += (fromY < WORLD_H * 0.5 ? 1 : -1) * p * 1.1;
  }
  if (fromY < margin) {
    const p = (margin - fromY) / 28;
    sy += p * 1.4;
    if (dirY < -0.25) sx += (fromX < WORLD_W * 0.5 ? 1 : -1) * p * 1.1;
  }
  if (fromY > WORLD_H - margin) {
    const p = (fromY - (WORLD_H - margin)) / 28;
    sy -= p * 1.4;
    if (dirY > 0.25) sx += (fromX < WORLD_W * 0.5 ? 1 : -1) * p * 1.1;
  }

  // Колонны, саркофаги и обелиск: ближайшая точка AABB + скольжение по касательной + упреждающий обход
  const avoidSurf = entityRadius + 24;
  const lookDist = 112;
  const pad = entityRadius + 6;
  for (const rect of OBSTACLES) {
    if (rect.kind !== 'pillar') continue;
    const pcx = rect.x + rect.w * 0.5;
    const pcy = rect.y + rect.h * 0.5;
    const cx = clamp(fromX, rect.x, rect.x + rect.w);
    const cy = clamp(fromY, rect.y, rect.y + rect.h);
    const rx = fromX - cx;
    const ry = fromY - cy;
    const dSurf = Math.hypot(rx, ry);

    if (dSurf < avoidSurf) {
      const nx = dSurf > 0.01 ? rx / dSurf : fromX >= pcx ? 1 : -1;
      const ny = dSurf > 0.01 ? ry / dSurf : fromY >= pcy ? 1 : -1;
      const push = (avoidSurf - dSurf) / avoidSurf;
      sx += nx * push * 1.65;
      sy += ny * push * 1.65;

      // Если вектор движения направлен в грань препятствия — гасим упор и сразу скользим вдоль касательной
      const intoWall = -(dirX * nx + dirY * ny);
      if (intoWall > 0.05) {
        const t1x = -ny;
        const t1y = nx;
        const offsetAlongT1 = (fromX - pcx) * t1x + (fromY - pcy) * t1y;
        const dirAlongT1 = dirX * t1x + dirY * t1y;
        let side;
        if (Math.abs(dirAlongT1) > 0.18) {
          side = dirAlongT1 >= 0 ? 1 : -1;
        } else if (Math.abs(offsetAlongT1) > 8) {
          side = offsetAlongT1 >= 0 ? 1 : -1;
        } else {
          side = strafeDir >= 0 ? 1 : -1;
        }
        sx += nx * intoWall * 1.1 + t1x * side * (1.25 + push * 1.4);
        sy += ny * intoWall * 1.1 + t1y * side * (1.25 + push * 1.4);
      }
    }

    // Упреждающий луч: видим препятствие заранее и плавно огибаем угол без остановки
    if (dLen > 0.001) {
      const inflated = {
        x: rect.x - pad,
        y: rect.y - pad,
        w: rect.w + pad * 2,
        h: rect.h + pad * 2
      };
      if (segmentIntersectsRect(fromX, fromY, fromX + dirX * lookDist, fromY + dirY * lookDist, inflated)) {
        const perpX = -dirY;
        const perpY = dirX;
        const sideOffset = (fromX - pcx) * perpX + (fromY - pcy) * perpY;
        let side = Math.abs(sideOffset) > 10 ? (sideOffset >= 0 ? 1 : -1) : strafeDir >= 0 ? 1 : -1;
        const testX = fromX + perpX * side * 72;
        const testY = fromY + perpY * side * 72;
        if (testX < TILE + 26 || testX > WORLD_W - TILE - 26 || testY < TILE + 26 || testY > WORLD_H - TILE - 26) {
          side *= -1;
        }
        const urgency = clamp(1 - dSurf / lookDist, 0.35, 1.0);
        sx += perpX * side * (1.35 + urgency * 1.15);
        sy += perpY * side * (1.35 + urgency * 1.15);
      }
    }
  }

  // Враги обходят враждебные полукруглые стены из магмы вместо того, чтобы упираться в них!
  for (const mw of magmaWalls) {
    if (mw.life <= 0) continue;
    if (selfId && selfId === mw.ownerId) continue;
    if (!mw.ownerIsPlayer) continue;
    const dx = fromX - mw.x;
    const dy = fromY - mw.y;
    const d = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const relAng = angleDiff(mw.angle, ang);
    const outerAvoid = mw.radius + (mw.thickness || 16) * 0.5 + entityRadius + 30;
    if (d < outerAvoid && Math.abs(relAng) <= mw.halfArc + 0.35) {
      const nx = d > 0.01 ? dx / d : Math.cos(mw.angle);
      const ny = d > 0.01 ? dy / d : Math.sin(mw.angle);
      const push = clamp((outerAvoid - d) / 48, 0.2, 1.0);
      // Выбираем ближайший свободный край полукруга для обхода (с защитой от застревания в стене арены)
      let tangentSide = relAng >= 0 ? 1 : -1;
      let tx = -ny * tangentSide;
      let ty = nx * tangentSide;
      const probeX = fromX + tx * 54;
      const probeY = fromY + ty * 54;
      if (
        probeX < margin ||
        probeX > WORLD_W - margin ||
        probeY < margin ||
        probeY > WORLD_H - margin
      ) {
        tangentSide *= -1;
        tx = -ny * tangentSide;
        ty = nx * tangentSide;
      }
      sx += nx * push * 1.45 + tx * (1.7 + push * 1.25);
      sy += ny * push * 1.45 + ty * (1.7 + push * 1.25);
    }
  }

  const selfEnt = selfId ? enemies.find((en) => en && en.id === selfId) : null;
  for (const other of enemies) {
    if (other.id === selfId || other.state === 'dead') continue;
    // Отталкиваемся только от союзников своей стороны, а не от врага, которого идём бить
    if (selfEnt && !isFriendly(selfEnt, other)) continue;
    const dx = fromX - other.x;
    const dy = fromY - other.y;
    const d = Math.hypot(dx, dy);
    if (d < 74 && d > 0.1) {
      const push = (74 - d) / 74;
      sx += (dx / d) * push * 1.4;
      sy += (dy / d) * push * 1.4;
    }
  }

  const len = Math.hypot(sx, sy);
  if (len < 0.001) return { vx: 0, vy: 0 };
  return { vx: (sx / len) * speed, vy: (sy / len) * speed };
}

function pickEnemyTarget(e) {
  const alive = [
    ...players.filter((p) => p.state !== 'dead'),
    ...archerClones.filter((c) => c.ownerIsPlayer && c.hp > 0 && c.life > 0),
    ...enemies.filter((sp) => (sp.isGetoSpirit || sp.isFpSkeleton) && sp.state !== 'dead')
  ];
  if (alive.length === 0) return null;
  if (alive.length === 1) return alive[0];

  let best = alive[0];
  let bestScore = Infinity;
  for (const p of alive) {
    let score = dist(e.x, e.y, p.x, p.y);
    if (p.id.startsWith('cl')) score -= 85;
    else if (p.state === 'drinking' || p.state === 'stagger') score -= 95;
    else if (p.state === 'recovery' && p.whiffed) score -= 70;
    else if (p.exhaustedTimer > 0) score -= 50;
    if (p.id === e.focusTargetId) score -= 18;
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  e.focusTargetId = best.id;
  return best;
}

function isBypassPointFree(px, py, radius) {
  const margin = TILE + radius + 10;
  if (px < margin || px > WORLD_W - margin || py < margin || py > WORLD_H - margin) {
    return false;
  }
  for (const rect of OBSTACLES) {
    if (rect.kind === 'pillar' && pointInRect(px, py, rect, radius + 6)) {
      return false;
    }
  }
  return true;
}

// Выбирает ближайший свободный край (конец дуги) стены магмы с отступом наружу,
// чтобы враг ближнего боя уверенно обходил барьер сбоку и не застревал у стен арены.
function computeMagmaBypassTarget(e, target, mw) {
  const rad = e.radius || 20;
  const bypassR = mw.radius + (mw.thickness || 16) * 0.5 + rad + 18;
  const margin = TILE + rad + 10;
  const arcPad = 0.28;

  const candidates = [
    {
      x: mw.x + Math.cos(mw.angle + mw.halfArc + arcPad) * bypassR,
      y: mw.y + Math.sin(mw.angle + mw.halfArc + arcPad) * bypassR
    },
    {
      x: mw.x + Math.cos(mw.angle - mw.halfArc - arcPad) * bypassR,
      y: mw.y + Math.sin(mw.angle - mw.halfArc - arcPad) * bypassR
    }
  ];

  let best = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const free = isBypassPointFree(c.x, c.y, rad);
    const score =
      dist(e.x, e.y, c.x, c.y) +
      dist(c.x, c.y, target.x, target.y) * 0.55 +
      (free ? 0 : 900);
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }

  // Если оба внешних края упёрлись в стену арены/колонну — берём точку чуть глубже за край дуги в пределах арены
  if (!best || bestScore >= 900) {
    const innerR = Math.max(24, mw.radius - 10);
    const altCandidates = [
      {
        x: clamp(mw.x + Math.cos(mw.angle + mw.halfArc + 0.55) * innerR, margin, WORLD_W - margin),
        y: clamp(mw.y + Math.sin(mw.angle + mw.halfArc + 0.55) * innerR, margin, WORLD_H - margin)
      },
      {
        x: clamp(mw.x + Math.cos(mw.angle - mw.halfArc - 0.55) * innerR, margin, WORLD_W - margin),
        y: clamp(mw.y + Math.sin(mw.angle - mw.halfArc - 0.55) * innerR, margin, WORLD_H - margin)
      }
    ];
    let altBest = altCandidates[0];
    let altScore = Infinity;
    for (const c of altCandidates) {
      const sc = dist(e.x, e.y, c.x, c.y) + dist(c.x, c.y, target.x, target.y) * 0.55;
      if (sc < altScore) {
        altScore = sc;
        altBest = c;
      }
    }
    return altBest;
  }

  return best;
}

function findIncomingThreatProjectile(e) {
  for (const pr of projectiles) {
    if (!pr.ownerIsPlayer) continue;
    const d = dist(pr.x, pr.y, e.x, e.y);
    if (d > 215 || d < 18) continue;
    const angleToMe = Math.atan2(e.y - pr.y, e.x - pr.x);
    if (Math.abs(angleDiff(pr.angle, angleToMe)) < 0.38) {
      return pr;
    }
  }
  return null;
}



function updateEnemy(e, dt) {
  if (e.state === 'dead') return;

  const cfg = window.EnemyCatalog.getArchetype(e.archetype);
  const ranged = isRangedEnemy(e);

  e.hurtFlash = Math.max(0, e.hurtFlash - dt);
  e.exhaustedTimer = Math.max(0, e.exhaustedTimer - dt);
  e.backstepCooldown = Math.max(0, e.backstepCooldown - dt);
  e.guardCooldown = Math.max(0, e.guardCooldown - dt);
  e.punishCooldown = Math.max(0, e.punishCooldown - dt);
  e.decisionCooldown = Math.max(0, e.decisionCooldown - dt);
  e.healCooldown = Math.max(0, e.healCooldown - dt);
  e.lungeCooldown = Math.max(0, (e.lungeCooldown || 0) - dt);
  e.comboHitExpire = Math.max(0, (e.comboHitExpire || 0) - dt);
  e.crossbowCooldown = Math.max(0, (e.crossbowCooldown || 0) - dt);
  e.slamCooldown = Math.max(0, (e.slamCooldown || 0) - dt);
  e.spinCooldown = Math.max(0, (e.spinCooldown || 0) - dt);
  e.skillCooldown = Math.max(0, (e.skillCooldown || 0) - dt);
  e.rmbCooldown = Math.max(0, (e.rmbCooldown || 0) - dt);
  e.armorPierceTimer = Math.max(0, (e.armorPierceTimer || 0) - dt);
  e.woundSlowTimer = Math.max(0, (e.woundSlowTimer || 0) - dt);
  e.voidSlowTimer = Math.max(0, (e.voidSlowTimer || 0) - dt);
  e.waxiddStickySlowTimer = Math.max(0, (e.waxiddStickySlowTimer || 0) - dt);
  e.gravPressSlowTimer = Math.max(0, (e.gravPressSlowTimer || 0) - dt);
  e._gravPressHardTimer = Math.max(0, (e._gravPressHardTimer || 0) - dt);
  e.gravUltSlowTimer = Math.max(0, (e.gravUltSlowTimer || 0) - dt);
  e.gravOverloadTimer = Math.max(0, (e.gravOverloadTimer || 0) - dt);
  e.strafeSwitchTimer -= dt;
  e.stanceTimer = (e.stanceTimer || 1.2) - dt;
  updateStatusEffects(e, dt);
  if (e.state === 'dead') return;

  // (Переход Железного Колосса на 50% ХП теперь обрабатывается в damageColossus)

  // Берсерк впадает в ярость при ≤45% ОЗ и выходит из неё, если вылечился выше 45%
  if (e.archetype === 'berserker' && !e.enraged && e.hp > 0 && e.hp <= e.maxHp * 0.45) {
    e.enraged = true;
    emitText(e.x, e.y - 38, 'ЯРОСТЬ!', '#ff5e47', 1.15);
    emitParticles(e.x, e.y, '#d6332c', 16, 40, 150, 0.25, 0.55, 3.8);
    emitLog(`${e.name} впадает в кровавую ярость!`, 'blood');
  } else if (e.archetype === 'berserker' && e.enraged && e.hp > e.maxHp * 0.45) {
    e.enraged = false;
    emitText(e.x, e.y - 38, 'ЯРОСТЬ СПАЛА', '#c7b8ad', 0.95);
    emitLog(`${e.name} восстановил здоровье — ярость спала.`, 'steel');
  }

  if (e.staminaDelay > 0) {
    e.staminaDelay -= dt;
  } else if (e.state === 'idle') {
    const regen = e.staminaRegen || cfg.staminaRegen || 26;
    e.stamina = Math.min(e.maxStamina, e.stamina + regen * dt);
  }

  if (e.isTrainingDummy && typeof updatePassiveTrainingDummy === 'function' && updatePassiveTrainingDummy(e, dt)) {
    return;
  }
  if (e.isTrainingDummy && typeof updateHeroDummySparring === 'function' && updateHeroDummySparring(e, dt)) {
    return;
  }

  // Пакет 4 JJK: ИИ проклятых духов Сугуру Гето (атакуют PvE-мобов/боссов и вражеских игроков в PvP)
  if (e.isGetoSpirit && typeof updateGetoSpiritAi === 'function') {
    updateGetoSpiritAi(e, dt);
    return;
  }

  // Падший Паладин: ИИ призванных тёмных скелетов (Мечник / Лучник)
  if (e.isFpSkeleton && typeof updateFpSkeletonAi === 'function') {
    updateFpSkeletonAi(e, dt);
    return;
  }

  // Пакет 3 JJK: враг, превращённый Махито в Слизня (−65% скорости, без атак/скиллов)
  if ((e.slimeTimer || 0) > 0) {
    e.state = 'idle';
    e.blocking = false;
    e.aiLabel = 'СЛИЗЕНЬ';
    e.aiLabelTone = 'stagger';
    const targetSlime = pickEnemyTarget(e);
    if (targetSlime) {
      const angAway = Math.atan2(e.y - targetSlime.y, e.x - targetSlime.x);
      const crawlSpd = (e.moveSpeed || 135) * 0.35;
      e.vx = lerp(e.vx, Math.cos(angAway) * crawlSpd, 6 * dt);
      e.vy = lerp(e.vy, Math.sin(angAway) * crawlSpd, 6 * dt);
      e.angle = rotateToward(e.angle, angAway, 6 * dt);
    } else {
      e.vx *= Math.pow(0.08, dt);
      e.vy *= Math.pow(0.08, dt);
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    resolveCircleRects(e);
    return;
  }

  const target = pickEnemyTarget(e);
  e._slotTarget = target || null;
  if (!target) {
    e.vx *= Math.pow(0.05, dt);
    e.vy *= Math.pow(0.05, dt);
    e.aiLabel = 'ПОБЕДИТЕЛЬ';
    e.aiLabelTone = '';
    return;
  }

  const d = dist(e.x, e.y, target.x, target.y);
  const angleToTarget = Math.atan2(target.y - e.y, target.x - e.x);
  const los = hasLineOfSight(e.x, e.y, target.x, target.y);

  if (e.archetype === 'miniboss_necro') {
    updateNecromancerAi(e, dt, target, d, angleToTarget, los);
    return;
  }
  if (e.archetype === 'bone_golem') {
    updateBoneGolemAi(e, dt, target, d, angleToTarget);
    return;
  }
  if (e.archetype === 'miniboss_paladin') {
    updatePaladinAi(e, dt, target, d, angleToTarget, los);
    return;
  }
  if (e.archetype === 'priest_light') {
    updatePriestLightAi(e, dt, target, d, angleToTarget);
    return;
  }
  if (e.archetype === 'boss_knight') {
    updateColossusAi(e, dt, target, d, angleToTarget, los);
    return;
  }
  if (e.archetype === 'imp_caster') {
    updateImpCasterAi(e, dt, target, d, angleToTarget);
    return;
  }

  if (target.blocking) {
    e.playerBlockTracker += dt;
  } else {
    e.playerBlockTracker = Math.max(0, e.playerBlockTracker - dt * 1.6);
  }

  const angleFromTargetToMe = Math.atan2(e.y - target.y, e.x - target.x);
  const relativeToTargetFacing = angleDiff(target.angle, angleFromTargetToMe);
  const isBehindTargetShield = Math.abs(relativeToTargetFacing) > 1.25;

  e.stateTimer += dt;

  if (e.state === 'drinking') {
    e.vx *= Math.pow(0.06, dt);
    e.vy *= Math.pow(0.06, dt);
    e.angle = rotateToward(e.angle, angleToTarget, 6 * dt);
    e.aiLabel = 'ПЬЁТ ЗЕЛЬЕ!';
    e.aiLabelTone = 'heal';

    if (!e.potionApplied && e.stateTimer >= e.stateDuration * 0.72) {
      e.potionApplied = true;
      e.potions = Math.max(0, e.potions - 1);
      const healAmt = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * 0.35));
      e.hp += healAmt;
      emitParticles(e.x, e.y, '#c93036', 16, 25, 115, 0.25, 0.58, 3.5);
      emitText(e.x, e.y - 32, `+${healAmt} ОЗ`, '#eb656a', 1.05);
      emitLog(`${e.name} восстановил ${healAmt} ОЗ.`, 'blood');
    }
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      e.decisionCooldown = 0.25;
    }
  } else if (e.state === 'windup') {
    const trackRate = ranged
      ? 3.8
      : e.isBoss
        ? 2.1
        : e.attackType === 'heavy'
          ? 2.4
          : e.attackType === 'punish'
            ? 5.2
            : 3.6;
    e.angle = rotateToward(e.angle, angleToTarget, trackRate * dt);
    e.attackOriginAngle = e.angle;

    if (ranged || e.attackType === 'boss_phase2' || e.attackType === 'boss_crossbow_load' || e.attackType === 'boss_crossbow_fire' || e.attackType === 'boss_slam') {
      e.vx *= Math.pow(0.08, dt);
      e.vy *= Math.pow(0.08, dt);
    } else {
      const stepSpeed = e.attackType === 'punish' ? 165 : e.attackType === 'heavy' || e.attackType === 'boss_spin' ? 35 : 55;
      e.vx = lerp(e.vx, Math.cos(e.attackOriginAngle) * stepSpeed, 9 * dt);
      e.vy = lerp(e.vy, Math.sin(e.attackOriginAngle) * stepSpeed, 9 * dt);
    }

    if (e.stateTimer >= e.stateDuration) {
      if (e.attackType === 'boss_phase2') {
        triggerBossPhase2Blast(e);
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.45;
        e.aiLabel = 'ФАЗА II';
        e.aiLabelTone = 'danger';
      } else if (e.attackType === 'boss_crossbow_load') {
        e.crossbowLoaded = true;
        e.state = 'idle';
        e.stateTimer = 0;
        e.decisionCooldown = 0.25;
        e.aiLabel = 'АРБАЛЕТ ГОТОВ';
        e.aiLabelTone = 'warn';
        emitSfx('armorClank');
        emitText(e.x, e.y - 42, 'АРБАЛЕТ ЗАРЯЖЕН!', '#f5c26b', 1.05);
        emitLog(`${e.name} зарядил тяжёлый арбалет и припрятал его!`, 'gold');
      } else if (e.attackType === 'red_demon_sweep' || e.attackType === 'red_demon_thrust') {
        // Удар рукой с размаху или колющий выпад рукой Большого Красного Демона + Горение!
        const isThrust = e.attackType === 'red_demon_thrust';
        const reach = isThrust ? 218 : 168;
        const arc = isThrust ? 0.9 : 2.4;
        const lunge = isThrust ? 280 : 120;
        e.vx = Math.cos(e.attackOriginAngle) * lunge;
        e.vy = Math.sin(e.attackOriginAngle) * lunge;
        emitSlash(e.x, e.y, e.attackOriginAngle, arc, e.swingDir, reach, 'rgba(255, 76, 48, 0.92)', 0.3);
        emitSfx(isThrust ? 'swingHeavy' : 'swing');
        emitShake(9, 0.24);
        emitParticles(e.x + Math.cos(e.attackOriginAngle) * 70, e.y + Math.sin(e.attackOriginAngle) * 70, '#ff4524', 18, 45, 210, 0.22, 0.5, 4.0);
        for (const p of players) {
          if (p.state === 'dead' || p.invulnTimer > 0) continue;
          const pd = dist(e.x, e.y, p.x, p.y);
          const angP = Math.atan2(p.y - e.y, p.x - e.x);
          if (pd <= reach + p.radius * 0.5 && Math.abs(angleDiff(e.attackOriginAngle, angP)) <= arc * 0.54) {
            p.vx += Math.cos(angP) * (isThrust ? 260 : 290);
            p.vy += Math.sin(angP) * (isThrust ? 260 : 290);
            if (isDevGodModeFor(p)) continue;
            let dmg = Math.max(12, Math.round((isThrust ? 42 : 40) * dmgScale));
            if (p.blocking && p.state === 'idle') dmg = Math.max(7, Math.round(dmg * 0.35));
            else {
              if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
              applyBurn(p, e, 2.7);
            }
            p.hp = Math.max(0, p.hp - dmg);
            p.hurtFlash = 0.28;
            stats.hitsTaken++;
            emitText(p.x, p.y - 36, isThrust ? `-${dmg} ПРОКОЛ ДЕМОНА!` : `-${dmg} РАЗМАХ ДЕМОНА!`, '#ff5c38', 1.18);
            if (p.hp <= 0) handleEntityDeath(p, e);
          }
        }
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.62;
      } else if (e.attackType === 'boss_crossbow_fire') {
        const B = window.BossCatalog.COLOSSUS;
        const spawnDist = e.radius + 14;
        spawnProjectile(
          e,
          'bolt',
          e.x + Math.cos(e.attackOriginAngle) * spawnDist,
          e.y + Math.sin(e.attackOriginAngle) * spawnDist,
          e.attackOriginAngle,
          e.attackDamage,
          B.crossbowBoltSpeed,
          B.crossbowBoltRadius
        );
        e.crossbowLoaded = false;
        e.crossbowCooldown = B.crossbowCooldown;
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.4;
        e.aiLabel = 'ВЫСТРЕЛ';
        e.aiLabelTone = '';
      } else if (e.attackType === 'boss_slam') {
        const B = window.BossCatalog.COLOSSUS;
        spawnGroundWave(e, e.attackOriginAngle, e.attackDamage);
        e.slamCooldown = B.slamCooldown;
        emitShake(7.5, 0.22);
        emitSfx('fireHit');
        emitParticles(
          e.x + Math.cos(e.attackOriginAngle) * 32,
          e.y + Math.sin(e.attackOriginAngle) * 32,
          '#ff7d38',
          16,
          40,
          180,
          0.2,
          0.42,
          3.6
        );
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.55;
        e.aiLabel = 'ОТКРЫТ';
        e.aiLabelTone = '';
      } else if (ranged) {
        // Выпуск одиночного снаряда, веера стрел или прямой очереди из 2 файерболов
        const spawnDist = e.radius + 12;
        const offsets = e.attackType === 'volley' ? [-0.22, 0, 0.22] : [0];
        for (const off of offsets) {
          const shotAngle = normalizeAngle(e.attackOriginAngle + off);
          spawnProjectile(
            e,
            cfg.projectileKind || 'arrow',
            e.x + Math.cos(shotAngle) * spawnDist,
            e.y + Math.sin(shotAngle) * spawnDist,
            shotAngle,
            e.attackDamage,
            cfg.projectileSpeed || 600,
            cfg.projectileRadius || 6
          );
        }
        if (e.burstLeft > 0) {
          // Второй файербол подряд по прямой с коротким доворотом на цель
          e.burstLeft--;
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.34;
          e.attackOriginAngle = angleToTarget;
          e.angle = angleToTarget;
          e.aiLabel = 'ВТОРОЙ ШАР!';
          e.aiLabelTone = 'danger';
        } else {
          e.state = 'recovery';
          e.stateTimer = 0;
          e.stateDuration = e.role === 'caster' ? 0.68 : 0.48;
          e.aiLabel = 'ПЕРЕЗАРЯДКА';
          e.aiLabelTone = '';
        }
      } else {
        e.state = 'active';
        e.stateTimer = 0;
        const isSpin = e.attackType === 'boss_spin' || e.attackType === 'enemy_spin';
        e.stateDuration = isSpin ? 0.38 : e.attackType === 'enemy_pierce' ? 0.2 : e.isBoss ? 0.14 : 0.12;
        if (e.attackType === 'boss_spin') e.spinCooldown = 3.8;
        const lunge =
          isSpin
            ? 120
            : e.attackType === 'enemy_pierce'
              ? 680
              : e.attackType === 'enemy_bash'
                ? 520
                : e.attackType === 'enemy_spear_pierce'
                  ? 460
                  : e.attackType === 'lunge'
              ? e.archetype === 'assassin'
                ? 440
                : 390
              : e.archetype === 'assassin'
                ? 295
                : e.archetype === 'spearman'
                  ? 220
                  : e.isBoss
                    ? e.attackType === 'boss_quick'
                      ? 230
                      : 195
                    : e.attackType === 'punish'
                      ? 340
                      : e.attackType === 'heavy' || e.attackType === 'sweep'
                        ? 215
                        : 230;
        e.vx = Math.cos(e.attackOriginAngle) * lunge;
        e.vy = Math.sin(e.attackOriginAngle) * lunge;

        const trailColor =
          isSpin
            ? 'rgba(255, 102, 58, 0.88)'
            : e.isBoss
              ? (e.bossPhase || 1) >= 2
                ? 'rgba(255, 126, 56, 0.88)'
                : 'rgba(245, 168, 72, 0.85)'
              : e.attackType === 'heavy' || e.attackType === 'sweep'
                ? 'rgba(220, 82, 58, 0.82)'
                : e.attackType === 'punish' || e.attackType === 'lunge'
                  ? 'rgba(240, 152, 74, 0.82)'
                  : e.archetype === 'assassin'
                    ? 'rgba(150, 205, 245, 0.8)'
                    : 'rgba(205, 198, 190, 0.72)';
        emitSlash(e.x, e.y, e.attackOriginAngle, e.attackArc, e.swingDir, e.attackReach, trailColor, isSpin ? 0.34 : 0.21);
      }
    }
  } else if (e.state === 'active') {
    e.vx *= Math.pow(0.06, dt);
    e.vy *= Math.pow(0.06, dt);
    if (e.attackType === 'boss_spin' || e.attackType === 'enemy_spin') {
      e.angle = normalizeAngle(e.angle + 15.5 * dt);
    }
    for (const p of players) {
      checkMeleeHit(e, p);
    }
    for (const sp of enemies) {
      if ((sp.isGetoSpirit || sp.isFpSkeleton) && sp.state !== 'dead') {
        checkMeleeHit(e, sp);
      }
    }
    for (const cl of archerClones) {
      if (cl.hp > 0 && dist(e.x, e.y, cl.x, cl.y) <= e.attackReach + cl.radius && !e.hitTargets.has(cl.id)) {
        const mwHit = findBlockingMagmaWall(e, e.x, e.y, cl.x, cl.y, 4);
        if (mwHit) {
          e.hitTargets.add(cl.id);
          emitMagmaWallMeleeBlock(e, mwHit, Math.atan2(cl.y - e.y, cl.x - e.x));
          continue;
        }
        e.hitTargets.add(cl.id);
        cl.hp = Math.max(0, cl.hp - e.attackDamage);
        emitParticles(cl.x, cl.y, '#7cd98c', 8, 25, 100, 0.18, 0.35, 3);
        emitText(cl.x, cl.y - 26, `-${e.attackDamage}`, '#9ae092', 0.85);
      }
    }
    if (e.stateTimer >= e.stateDuration) {
      if (e.comboLeft > 0 && e.stamina >= 14 && d < e.attackReach + 55) {
        // Второй быстрый удар в серии (читаемый замах с учётом сложности)
        const comboWindupMult = getDifficultyCfg().windupMult || 1;
        e.comboLeft--;
        e.state = 'windup';
        e.stateTimer = 0;
        e.stateDuration = (e.archetype === 'assassin' ? 0.26 : 0.36) * comboWindupMult;
        e.hitConnected = false;
        e.hitTargets.clear();
        e.swingDir *= -1;
        e.attackOriginAngle = angleToTarget;
        e.angle = angleToTarget;
        e.aiLabel = 'ВТОРОЙ УДАР!';
        e.aiLabelTone = 'danger';
        spendStamina(e, 14);
        emitSfx('swing');
      } else {
        e.comboLeft = 0;
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = e.isBoss
          ? e.attackType === 'heavy' || e.attackType === 'sweep'
            ? 0.82
            : 0.56
          : e.archetype === 'assassin'
            ? 0.28
            : e.attackType === 'heavy' || e.attackType === 'sweep'
              ? 0.62
              : e.attackType === 'punish' || e.attackType === 'lunge'
                ? 0.46
                : 0.4;
        e.aiLabel = 'ОТКРЫТ';
        e.aiLabelTone = '';
      }
    }
  } else if (e.state === 'recovery') {
    e.vx *= Math.pow(0.04, dt);
    e.vy *= Math.pow(0.04, dt);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      e.decisionCooldown = e.isBoss ? 0.3 : ranged ? 0.45 : 0.16;
    }
  } else if (e.state === 'backstep') {
    const spd = (e.archetype === 'assassin' ? 420 : 360) * (1 - (e.stateTimer / e.stateDuration) * 0.45);
    e.vx = Math.cos(e.backstepAngle) * spd;
    e.vy = Math.sin(e.backstepAngle) * spd;
    e.angle = rotateToward(e.angle, angleToTarget, 10 * dt);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      if (
        !ranged &&
        (target.state === 'active' || target.state === 'recovery') &&
        !target.hitConnected &&
        d < e.attackReach + 85 &&
        los &&
        !findBlockingMagmaWall(e, e.x, e.y, target.x, target.y, 6) &&
        e.stamina >= cfg.staminaCostLight
      ) {
        startEnemyAttack(e, 'punish', angleToTarget);
      }
    }
  } else if (e.state === 'guard') {
    e.vx *= Math.pow(0.08, dt);
    e.vy *= Math.pow(0.08, dt);
    e.angle = rotateToward(e.angle, angleToTarget, 9 * dt);
    e.aiLabel = 'В ЗАЩИТЕ';
    e.aiLabelTone = '';
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
  } else if (e.state === 'stagger') {
    e.vx *= Math.pow(0.03, dt);
    e.vy *= Math.pow(0.03, dt);
    e.aiLabel = 'ОГЛУШЁН!';
    e.aiLabelTone = 'stagger';
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      e.decisionCooldown = 0.25;
    }
  } else if (e.state === 'idle') {
    e.angle = rotateToward(e.angle, angleToTarget, (e.isBoss ? 6.5 : 9.5) * dt);

    // 1. Попытка выпить флягу лечения при низком здоровье на безопасной дистанции
    const safeHealDist = e.isBoss ? 120 : ranged ? 165 : 135;
    if (e.potions > 0 && e.hp <= e.maxHp * 0.45 && e.healCooldown <= 0 && d >= safeHealDist) {
      if (tryEnemyPotion(e)) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        resolveCircleRects(e);
        return;
      }
    }

    // Если мало HP и есть фляга, но игрок слишком близко — отпрыгнуть (если умеет)
    if (
      e.potions > 0 &&
      e.hp <= e.maxHp * 0.45 &&
      e.healCooldown <= 0 &&
      e.canBackstep &&
      e.backstepCooldown <= 0 &&
      d < safeHealDist &&
      e.stamina >= 18
    ) {
      const away = normalizeAngle(angleToTarget + PI + (Math.random() - 0.5) * 0.4);
      startEnemyBackstep(e, away);
    } else if (ranged) {
      // --- ЛОГИКА ЛУЧНИКА И МАГА ---
      if (e.strafeSwitchTimer <= 0 && los) {
        e.strafeDir *= -1;
        e.strafeSwitchTimer = 1.3 + Math.random() * 1.4;
      }

      const minR = e.minRange || 165;
      const maxR = e.maxRange || 420;
      const needStamina = e.stamina < cfg.staminaCostLight || e.exhaustedTimer > 0;

      // Активные умения врагов-дальников на Сложной сложности (Стена магмы, Огненная вспышка, Теневой клон)
      if (getDifficultyCfg().enemyActives && e.exhaustedTimer <= 0 && enemyGlobalSkillCd <= 0) {
        const incomingThreat = findIncomingThreatProjectile(e);
        if (e.archetype === 'mage') {
          // Вариация 1: летит опасный снаряд — мгновенно прикрываемся полукруглой Стеной магмы!
          if (incomingThreat && (e.rmbCooldown || 0) <= 0 && e.stamina >= 22) {
            const blockAngle = Math.atan2(incomingThreat.y - e.y, incomingThreat.x - e.x);
            spendStamina(e, 22);
            e.rmbCooldown = 8.0;
            enemyGlobalSkillCd = 2.6;
            e.angle = blockAngle;
            spawnMagmaWall(e, blockAngle);
            e.decisionCooldown = 0.35;
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            resolveCircleRects(e);
            return;
          } else if (e.decisionCooldown <= 0 && d < 112 && e.skillCooldown <= 0 && e.stamina >= 22) {
            // Вариация 2: враг подошёл вплотную — удар посохом (огненная вспышка + отталкивание)
            spendStamina(e, 22);
            e.skillCooldown = 8.5;
            enemyGlobalSkillCd = 2.6;
            const rad = 112;
            emitFireRing(e.x, e.y, rad, 0.32);
            emitSfx('fireHit');
            emitShake(5.5, 0.16);
            emitParticles(e.x, e.y, '#ff6829', 20, 55, 200, 0.22, 0.45, 3.6);
            emitText(e.x, e.y - 36, 'ОГНЕННАЯ ВСПЫШКА!', '#ff9645', 1.0);
            for (const p of players) {
              if (p.state === 'dead' || p.invulnTimer > 0) continue;
              const pd = dist(e.x, e.y, p.x, p.y);
              if (pd <= rad + p.radius) {
                const pa = pd > 1 ? Math.atan2(p.y - e.y, p.x - e.x) : angleToTarget;
                p.vx += Math.cos(pa) * 260;
                p.vy += Math.sin(pa) * 260;
                if (!isDevGodModeFor(p)) {
                  const dmg = Math.max(1, Math.round(12 * getDifficultyCfg().damageMult));
                  p.hp = Math.max(0, p.hp - dmg);
                  p.hurtFlash = 0.2;
                  emitText(p.x, p.y - 28, `-${dmg}`, '#ff8447', 0.98);
                  applyBurn(p, e, 2.7);
                  if (p.hp <= 0) handleEntityDeath(p, e);
                }
              }
            }
            e.decisionCooldown = 0.5;
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            resolveCircleRects(e);
            return;
          } else if (
            e.decisionCooldown <= 0 &&
            (e.rmbCooldown || 0) <= 0 &&
            e.stamina >= 22 &&
            (d < 215 || (los && d <= 410 && target.isPlayer && window.HeroCatalog.getHero(target.heroClass).isRanged && Math.random() < 0.35))
          ) {
            // Вариация 3: сближение врага ИЛИ перестрелка с дальником — ставит стенку и стреляет сквозь неё
            spendStamina(e, 22);
            e.rmbCooldown = 8.5;
            enemyGlobalSkillCd = 2.6;
            spawnMagmaWall(e, angleToTarget);
            e.decisionCooldown = 0.4;
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            resolveCircleRects(e);
            return;
          }
        } else if (e.archetype === 'archer') {
          const myClIdx = archerClones.findIndex((c) => c.ownerId === e.id && c.hp > 0 && c.life > 0);
          const wantEmergencySwap =
            myClIdx !== -1 &&
            (d < 120 || incomingThreat || (e.hp <= e.maxHp * 0.45 && d < 185));
          if (wantEmergencySwap) {
            const cl = archerClones[myClIdx];
            const ox = e.x;
            const oy = e.y;
            e.x = cl.x;
            e.y = cl.y;
            resolveCircleRects(e);
            archerClones.splice(myClIdx, 1);
            emitParticles(ox, oy, '#ff9c66', 14, 30, 120, 0.2, 0.44, 3.4);
            emitParticles(e.x, e.y, '#ffbe82', 14, 30, 120, 0.2, 0.44, 3.4);
            emitSfx('dodge');
            emitText(e.x, e.y - 34, 'ОБМЕН С КЛОНОМ!', '#ffaa70', 1.0);
            e.decisionCooldown = 0.35;
            return;
          } else if (myClIdx === -1 && e.skillCooldown <= 0 && e.stamina >= 22) {
            // Вариация 1: летит опасный снаряд — ставит клона ПЕРЕД собой, чтобы тот впитал урон, и отскакивает назад!
            // Вариация 2: сближение (d < 245) ИЛИ средняя/дальняя перестрелка (d <= 390 && los) — создаёт клона-приманку
            const interceptProj = !!incomingThreat;
            const tacticalCast =
              e.decisionCooldown <= 0 && (d < 245 || (los && d <= 390 && Math.random() < 0.35));
            if (interceptProj || tacticalCast) {
              spendStamina(e, 22);
              e.skillCooldown = 9.5;
              enemyGlobalSkillCd = 2.6;
              clSeqId++;
              const faceA = interceptProj
                ? Math.atan2(incomingThreat.y - e.y, incomingThreat.x - e.x)
                : angleToTarget;
              const spawnOffset = interceptProj ? 24 : 0;
              const clX = clamp(e.x + Math.cos(faceA) * spawnOffset, TILE + 20, WORLD_W - TILE - 20);
              const clY = clamp(e.y + Math.sin(faceA) * spawnOffset, TILE + 20, WORLD_H - TILE - 20);
              archerClones.push({
                id: `cl${clSeqId}`,
                ownerId: e.id,
                ownerName: e.name,
                ownerIsPlayer: false,
                team: 'ai',
                x: clX,
                y: clY,
                vx: 0,
                vy: 0,
                angle: faceA,
                radius: e.radius,
                moveSpeed: 118,
                strafeDir: Math.random() < 0.5 ? 1 : -1,
                strafeTimer: 1.0,
                hp: 52,
                maxHp: 52,
                life: 5.5,
                maxLife: 5.5,
                shotTimer: 0.7,
                hasShot: false
              });
              if (interceptProj) {
                const backA = normalizeAngle(faceA + PI);
                e.vx = Math.cos(backA) * 290;
                e.vy = Math.sin(backA) * 290;
                emitText(e.x, e.y - 34, 'КЛОН-ЩИТ!', '#ffaa70', 0.98);
              } else {
                emitText(e.x, e.y - 34, 'ТЕНЕВОЙ КЛОН!', '#ffaa70', 0.95);
              }
              emitSfx('dodge');
              e.decisionCooldown = 0.38;
            }
          }
        }
      }

      if (d < 115 && e.canBackstep && e.backstepCooldown <= 0 && e.stamina >= 18) {
        const away = normalizeAngle(angleToTarget + PI + (Math.random() - 0.5) * 0.6);
        startEnemyBackstep(e, away);
      } else if (!needStamina && los && d <= maxR && d >= 95 && e.decisionCooldown <= 0) {
        let shotType = target.state === 'drinking' ? 'punish' : 'slash';
        if (e.archetype === 'archer' && e.stamina >= cfg.staminaCostLight + 8 && Math.random() < 0.3) {
          shotType = 'volley';
        } else if (e.archetype === 'mage' && e.stamina >= cfg.staminaCostLight + 8 && Math.random() < 0.28) {
          shotType = 'fire_burst';
        }
        startEnemyAttack(e, shotType, angleToTarget);
      } else {
        const toX = Math.cos(angleToTarget);
        const toY = Math.sin(angleToTarget);
        const perpX = -toY * e.strafeDir;
        const perpY = toX * e.strafeDir;
        let desiredX = perpX;
        let desiredY = perpY;

        if (!los) {
          // Активно выходим из-за колонны на ближайшую чистую линию огня, чтобы помогать союзникам
          e.aiMode = 'STALK';
          e.aiLabel = 'ВЫХОДИТ НА ЛИНИЮ ОГНЯ';
          e.aiLabelTone = 'warn';
          let bestSide = e.strafeDir;
          const probeDists = [68, 125, 185];
          let foundSide = 0;
          for (const pd of probeDists) {
            for (const side of [e.strafeDir, -e.strafeDir]) {
              const px = e.x + -toY * side * pd + toX * (pd * 0.28);
              const py = e.y + toX * side * pd + toY * (pd * 0.28);
              if (px < TILE + 26 || px > WORLD_W - TILE - 26 || py < TILE + 26 || py > WORLD_H - TILE - 26) {
                continue;
              }
              let blocked = false;
              for (const rect of OBSTACLES) {
                if (rect.kind === 'pillar' && pointInRect(px, py, rect, e.radius + 4)) {
                  blocked = true;
                  break;
                }
              }
              if (!blocked && hasLineOfSight(px, py, target.x, target.y)) {
                foundSide = side;
                break;
              }
            }
            if (foundSide !== 0) break;
          }
          if (foundSide !== 0) {
            bestSide = foundSide;
            e.strafeDir = foundSide;
          }
          const peekX = -toY * bestSide;
          const peekY = toX * bestSide;
          const radialPush = d < 105 ? -0.35 : d > maxR - 40 ? 0.72 : 0.42;
          desiredX = peekX * 1.25 + toX * radialPush;
          desiredY = peekY * 1.25 + toY * radialPush;
        } else if (d < minR) {
          e.aiMode = 'RECOVER_STAMINA';
          e.aiLabel = 'ОТСТУПАЕТ';
          e.aiLabelTone = '';
          desiredX = -toX * 1.0 + perpX * 0.55;
          desiredY = -toY * 1.0 + perpY * 0.55;
        } else if (d > maxR - 40) {
          e.aiMode = 'STALK';
          e.aiLabel = 'ИЩЕТ ЛИНИЮ ОГНЯ';
          e.aiLabelTone = '';
          desiredX = toX * 0.95 + perpX * 0.45;
          desiredY = toY * 0.95 + perpY * 0.45;
        } else {
          e.aiMode = 'CIRCLE_FLANK';
          e.aiLabel = needStamina ? 'ПЕРЕВОДИТ ДУХ' : 'ВЫЦЕЛИВАЕТ';
          e.aiLabelTone = '';
          const radial = clamp((d - e.desiredDist) / 70, -0.6, 0.6);
          desiredX = toX * radial + perpX * 1.0;
          desiredY = toY * radial + perpY * 1.0;
        }

        const slowMult =
          (e.voidSlowTimer || 0) > 0
            ? 0.55
            : (e.waxiddStickySlowTimer || 0) > 0
              ? 0.65
              : (e.woundSlowTimer || 0) > 0
                ? 0.68
                : (e.slowTimer || 0) > 0
                  ? 0.72
                  : 1.0;
        const stylenismoSlowMult = typeof getStylenismoSpeedMult === 'function' ? getStylenismoSpeedMult(e) : 1.0;
        const steered = computeSteeredVelocity(e.x, e.y, desiredX, desiredY, e.moveSpeed * slowMult * stylenismoSlowMult, e.id, e.strafeDir, e.radius);
        e.vx = lerp(e.vx, steered.vx, 10 * dt);
        e.vy = lerp(e.vy, steered.vy, 10 * dt);
        if (Math.hypot(e.vx, e.vy) > 20) e.stepPhase += dt * 8.5;
      }
    } else {
      // --- ЛОГИКА БЛИЖНЕГО БОЯ (СТРАЖ, КОПЕЙЩИК, АССАСИН, БЕРСЕРК, БОСС) ---
      const magmaBlock = findBlockingMagmaWall(e, e.x, e.y, target.x, target.y, 6);
      const meleeClear = los && !magmaBlock;

      // Анти-кайт реакция на летящий снаряд игрока
      const incomingProj = e.exhaustedTimer <= 0 && e.stamina >= 18 ? findIncomingThreatProjectile(e) : null;
      if (incomingProj) {
        if (e.canGuard && e.guardCooldown <= 0) {
          e.angle = angleToTarget;
          e.state = 'guard';
          e.stateTimer = 0;
          e.stateDuration = 0.46;
          e.guardCooldown = e.isBoss ? 1.8 : 1.5;
          e.aiLabel = 'БЛОКИРУЕТ!';
          e.aiLabelTone = '';
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          resolveCircleRects(e);
          return;
        } else if (e.canBackstep && e.backstepCooldown <= 0) {
          const sideDir = Math.random() < 0.5 ? 1 : -1;
          const sideAngle = normalizeAngle(incomingProj.angle + sideDir * (PI * 0.48));
          startEnemyBackstep(e, sideAngle);
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          resolveCircleRects(e);
          return;
        }
      }

      e.aggressionTimer = (e.aggressionTimer || 0) + dt;
      const bias = clamp((cfg.aggressionBias || 0.65) + getDifficultyCfg().aggressionDelta, 0.25, 0.95);
      if (e.stanceTimer <= 0) {
        e.aiStance = Math.random() < (e.enraged ? 0.95 : bias) ? 'AGGRESSIVE' : 'DEFENSIVE';
        e.stanceTimer = e.aiStance === 'AGGRESSIVE' ? 1.8 + Math.random() * 1.5 : 1.2 + Math.random() * 1.1;
      }
      // Если игрок стоит пассивно и долго нет размена — враг принудительно идёт в натиск
      if (e.aggressionTimer >= 1.75 && e.exhaustedTimer <= 0 && e.stamina >= cfg.staminaCostLight) {
        e.aiStance = 'AGGRESSIVE';
      }

      const attackRange = e.attackReach + 12;
      const targetWhiffedNow =
        target.state === 'recovery' &&
        target.whiffed &&
        target.currentAttackId !== e.lastPlayerWhiffId;
      const targetVulnerable =
        targetWhiffedNow ||
        target.state === 'drinking' ||
        target.state === 'stagger' ||
        (target.exhaustedTimer > 0.35 && d < attackRange + 55);

      if (
        targetVulnerable &&
        meleeClear &&
        d < attackRange + 75 &&
        e.stamina >= cfg.staminaCostLight &&
        e.exhaustedTimer <= 0 &&
        e.punishCooldown <= 0 &&
        canMobStartAttackOn(e, target)
      ) {
        e.lastPlayerWhiffId = target.currentAttackId || 0;
        e.punishCooldown = e.isBoss ? 1.5 : 1.05;
        startEnemyAttack(e, 'punish', angleToTarget);
      } else if (
        target.state === 'windup' &&
        meleeClear &&
        d < 126 &&
        e.stamina >= 22 &&
        e.exhaustedTimer <= 0
      ) {
        const aimingAtMe = Math.abs(angleDiff(target.angle, angleFromTargetToMe)) < 0.9;
        if (aimingAtMe) {
          const defBonus = e.aiStance === 'DEFENSIVE' ? 0.25 : 0;
          if (e.canBackstep && e.backstepCooldown <= 0 && d > 52 && Math.random() < 0.65 + defBonus) {
            const away = normalizeAngle(angleToTarget + PI + (Math.random() - 0.5) * 0.45);
            startEnemyBackstep(e, away);
          } else if (e.canGuard && e.guardCooldown <= 0 && d <= 92 && Math.random() < 0.5 + defBonus) {
            e.state = 'guard';
            e.stateTimer = 0;
            e.stateDuration = 0.42;
            e.guardCooldown = e.isBoss ? 3.5 : e.archetype === 'skeleton_melee' ? window.BossCatalog.NECROMANCER.skeletonGuardCooldown : 2.4;
          }
        }
      } else {
        if (e.strafeSwitchTimer <= 0 && los) {
          e.strafeDir *= -1;
          e.strafeSwitchTimer = e.archetype === 'assassin' ? 0.75 + Math.random() * 0.8 : 1.1 + Math.random() * 1.4;
        }

        const minStamForAction = e.isBoss ? window.BossCatalog.COLOSSUS.quickStamina : cfg.staminaCostLight;
        if (e.stamina < minStamForAction || e.exhaustedTimer > 0) {
          e.aiMode = 'RECOVER_STAMINA';
          e.aiLabel = 'ПЕРЕВОДИТ ДУХ';
          e.aiLabelTone = '';
        } else if (e.isBoss && e.decisionCooldown <= 0) {
          // Специализированный ИИ Железного Колосса (Фаза I и Фаза II)
          const bossMove = window.BossCatalog.pickColossusAttack(e, target, d, los);
          if (bossMove) {
            startEnemyAttack(e, bossMove, angleToTarget);
            if (bossMove === 'boss_slam' && !los) {
              e.aiLabel = 'ЛОМАЕТ ПРЕГРАДУ!';
            }
          } else {
            e.aiMode = 'STALK';
            e.aiLabel = (e.bossPhase || 1) >= 2 ? 'ФАЗА II • НАТИСК' : 'ИДЁТ В НАТИСК';
            e.aiLabelTone = (e.bossPhase || 1) >= 2 ? 'danger' : 'warn';
          }
        } else if (target.blocking && d < attackRange + 75 && e.archetype !== 'berserker') {
          e.aiMode = 'CIRCLE_FLANK';
          e.aiLabel = 'ОБХОДИТ ЩИТ';
          e.aiLabelTone = 'warn';
          e.strafeDir = relativeToTargetFacing >= 0 ? 1 : -1;

          if (meleeClear && d < attackRange && e.decisionCooldown <= 0) {
            if (isBehindTargetShield) {
              startEnemyAttack(e, e.archetype === 'assassin' ? 'combo' : 'slash', angleToTarget);
            } else if (e.playerBlockTracker > 0.55 && e.stamina >= cfg.staminaCostHeavy) {
              startEnemyAttack(e, e.isBoss && Math.random() < 0.5 ? 'sweep' : 'heavy', angleToTarget);
              e.playerBlockTracker = 0;
            }
          }
        } else {
          const isAggressive = e.aiStance === 'AGGRESSIVE';
          if (isAggressive) {
            e.aiMode = 'STALK';
            e.aiLabel = e.enraged ? 'НЕСЁТСЯ В ЯРОСТИ' : 'ИДЁТ В НАТИСК';
            e.aiLabelTone = e.enraged ? 'danger' : 'warn';
          } else {
            e.aiMode = d > e.desiredDist + 45 || !meleeClear ? 'STALK' : 'CIRCLE_FLANK';
            e.aiLabel = 'ВЫЖИДАЕТ';
            e.aiLabelTone = '';
          }

          // Активные умения врагов ближнего боя на Сложной сложности (с общим анти-спамом 2.6с для толпы!)
          if (getDifficultyCfg().enemyActives && !e.isBoss && e.skillCooldown <= 0 && e.decisionCooldown <= 0 && enemyGlobalSkillCd <= 0 && meleeClear && canMobStartAttackOn(e, target)) {
            if (e.archetype === 'guard' && d >= 68 && d <= 165 && e.stamina >= 24) {
              e.skillCooldown = 8.0;
              enemyGlobalSkillCd = 2.6;
              startEnemyAttack(e, 'enemy_bash', angleToTarget);
            } else if (e.archetype === 'assassin' && d >= 65 && d <= 185 && e.stamina >= 30) {
              e.skillCooldown = 8.5;
              enemyGlobalSkillCd = 2.6;
              startEnemyAttack(e, 'enemy_pierce', angleToTarget);
            } else if (e.archetype === 'spearman' && d >= 95 && d <= 190 && e.stamina >= 26) {
              e.skillCooldown = 8.0;
              enemyGlobalSkillCd = 2.6;
              startEnemyAttack(e, 'enemy_spear_pierce', angleToTarget);
            } else if (e.archetype === 'berserker' && d <= 108 && e.stamina >= 28) {
              e.skillCooldown = 8.0;
              enemyGlobalSkillCd = 2.6;
              startEnemyAttack(e, 'enemy_spin', angleToTarget);
            }
          }

          // 1) Рывок-выпад со средней/дальней дистанции (наказывает стоящего или кайтящего игрока)
          const lungeMaxExtra = e.archetype === 'assassin' || e.archetype === 'spearman' ? 130 : 88;
          const canLunge =
            e.state === 'idle' &&
            !e.isBoss &&
            e.lungeCooldown <= 0 &&
            d >= attackRange + 10 &&
            d <= attackRange + lungeMaxExtra &&
            meleeClear &&
            e.decisionCooldown <= 0 &&
            e.stamina >= cfg.staminaCostLight + 6;

          if (canLunge && (isAggressive || e.aggressionTimer > 1.5)) {
            startEnemyAttack(e, 'lunge', angleToTarget);
          } else if (e.state === 'idle' && meleeClear && d < attackRange && e.decisionCooldown <= 0 && e.stamina >= cfg.staminaCostLight) {
            // 2) Выбор атаки из разнообразного пула
            const roll = Math.random();
            const canCombo =
              (e.archetype === 'assassin' || e.archetype === 'guard' || e.archetype === 'berserker') &&
              e.stamina >= cfg.staminaCostLight + 14;
            const canSweep =
              (e.isBoss || e.archetype === 'berserker') && e.stamina >= cfg.staminaCostHeavy;

            if (canSweep && roll < 0.28) {
              startEnemyAttack(e, 'sweep', angleToTarget);
            } else if (canCombo && roll < (e.archetype === 'assassin' ? 0.58 : 0.42)) {
              startEnemyAttack(e, 'combo', angleToTarget);
            } else if (roll < 0.68 && e.stamina >= cfg.staminaCostHeavy) {
              startEnemyAttack(e, 'heavy', angleToTarget);
            } else if (isAggressive || roll < 0.9) {
              startEnemyAttack(e, 'slash', angleToTarget);
            } else {
              e.strafeDir *= -1;
              e.decisionCooldown = 0.28;
            }
          }
        }

        if (e.state === 'idle') {
          let desiredX = 0;
          let desiredY = 0;
          const slowMult =
          (e.voidSlowTimer || 0) > 0
            ? 0.55
            : (e.waxiddStickySlowTimer || 0) > 0
              ? 0.65
              : (e.woundSlowTimer || 0) > 0
                ? 0.68
                : (e.slowTimer || 0) > 0
                  ? 0.72
                  : 1.0;
          const stylenismoSlowMult = typeof getStylenismoSpeedMult === 'function' ? getStylenismoSpeedMult(e) : 1.0;
          const speedBase = e.moveSpeed * (e.enraged ? 1.18 : 1.0) * slowMult * stylenismoSlowMult;
          let moveSpeed = speedBase;

          const toX = Math.cos(angleToTarget);
          const toY = Math.sin(angleToTarget);
          const perpX = -toY * e.strafeDir;
          const perpY = toX * e.strafeDir;

          if (magmaBlock) {
            // Умный обход «Стены магмы»: идём к ближайшему свободному краю дуги вместо удара лбом в центр
            const bypass = computeMagmaBypassTarget(e, target, magmaBlock.wall);
            desiredX = bypass.x - e.x;
            desiredY = bypass.y - e.y;
            moveSpeed = speedBase * 1.06;
            e.aiMode = 'STALK';
            e.aiLabel = 'ОБХОДИТ МАГМУ';
            e.aiLabelTone = 'warn';
          } else if (e.aiMode === 'RECOVER_STAMINA') {
            moveSpeed = speedBase * 0.82;
            if (d < 175) {
              desiredX = -toX * 0.9 + perpX * 0.45;
              desiredY = -toY * 0.9 + perpY * 0.45;
            } else {
              desiredX = perpX;
              desiredY = perpY;
            }
          } else if (e.aiMode === 'CIRCLE_FLANK') {
            moveSpeed = target.blocking ? speedBase * 1.12 : speedBase * 0.98;
            const targetRange = target.blocking ? Math.min(72, e.desiredDist) : e.desiredDist;
            const radial = clamp((d - targetRange) / 42, -0.75, 1.0);
            const flankWeight = e.archetype === 'assassin' ? 1.35 : 1.05;
            desiredX = toX * radial + perpX * flankWeight;
            desiredY = toY * radial + perpY * flankWeight;
          } else {
            // Натиск: уверенно сокращаем дистанцию прямо в зону удара (Берсерк ускоряется с дальней дистанции)
            const gapBoost = e.archetype === 'berserker' && d > 145 ? 1.18 : 1.0;
            moveSpeed = speedBase * (e.aiStance === 'AGGRESSIVE' ? 1.08 : 1.0) * gapBoost;
            const engageDist = Math.max(46, e.attackReach * 0.8);
            const radial = d > engageDist ? 1.05 : d < engageDist - 22 ? -0.35 : 0.35;
            desiredX = toX * radial + perpX * (e.archetype === 'assassin' ? 0.55 : 0.3);
            desiredY = toY * radial + perpY * (e.archetype === 'assassin' ? 0.55 : 0.3);
          }

          const steered = computeSteeredVelocity(e.x, e.y, desiredX, desiredY, moveSpeed, e.id, e.strafeDir, e.radius);
          e.vx = lerp(e.vx, steered.vx, 10 * dt);
          e.vy = lerp(e.vy, steered.vy, 10 * dt);
          if (Math.hypot(e.vx, e.vy) > 20) {
            e.stepPhase += dt * (e.isBoss ? 6.5 : 8.5);
          }
        }
      }
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}

function resolveAllOverlaps() {
  const all = [...players, ...enemies].filter((e) => e.state !== 'dead');
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      if (
        (a.state === 'skill_dash' && a.skillDashKind === 'assassin_pierce') ||
        (b.state === 'skill_dash' && b.skillDashKind === 'assassin_pierce')
      ) {
        continue;
      }
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius + 2;
      if (d < minDist && d > 0.001) {
        const overlap = (minDist - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        resolveCircleRects(a);
        resolveCircleRects(b);
      }
    }
  }
}


