'use strict';
// МИНИ-БОСС: ПАЛАДИН СВЕТА, СВЯЩЕННИКИ И 5 ЕПИСКОПОВ

// ============================================================================
// МИНИ-БОСС 5-ГО ЗАЛА: ПАЛАДИН СВЕТА (3 ФАЗЫ, СВЯЩЕННИКИ, КОПЬЯ, 5 ЕПИСКОПОВ)
// ============================================================================
function applyDisorient(target, duration) {
  if (!target || target.state === 'dead' || isDevNoDebuffsFor(target)) return;
  target.disorientTimer = Math.max(target.disorientTimer || 0, duration || 1.7);
  emitText(target.x, target.y - 44, 'ДЕЗОРИЕНТАЦИЯ!', '#ffd86b', 1.0);
}

function applyFlashBlind(target, duration) {
  if (!target || target.state === 'dead' || isDevNoDebuffsFor(target)) return;
  target.flashBlindTimer = Math.max(target.flashBlindTimer || 0, duration || 1.5);
}

function spawnPaladinPriests(paladin) {
  const pCount = Math.max(1, Math.min(3, players.length));
  const priestCount = pCount === 1 ? 2 : pCount === 2 ? 3 : 4;
  const door = window.MapCatalog.getDoorwayInfo(currentMap);
  for (let i = 0; i < priestCount; i++) {
    const offX = (i - (priestCount - 1) * 0.5) * 44;
    const sx = clamp(door.cx + offX, TILE * 2.5, WORLD_W - TILE * 2.5);
    const sy = TILE + 30 + (i % 2) * 18;
    const pr = createEnemy(`priest_${waveNumber}_${i + 1}`, sx, sy, 'priest_light', 1.0);
    pr.angle = PI * 0.5;
    pr.vy = 110;
    resolveCircleRects(pr);
    enemies.push(pr);
    emitParticles(sx, sy, '#ffe58a', 14, 30, 140, 0.25, 0.55, 3.6);
  }
  emitSfx('bossRoar');
  emitText(door.cx, TILE + 66, `ВЫХОДЯТ СВЯЩЕННИКИ (${priestCount})!`, '#ffe58a', 1.25);
  emitLog(`Из верхних ворот выходят ${priestCount} Священника Света — берегитесь лучей сверху!`, 'gold');
}

function startPaladinSkySpearCast(paladin) {
  const P = window.BossCatalog.PALADIN;
  const alivePlayers = players.filter((p) => p.state !== 'dead');
  let tgt = alivePlayers[0] || players[0];
  let bestD = Infinity;
  for (const p of alivePlayers) {
    const dd = dist(paladin.x, paladin.y, p.x, p.y);
    if (dd < bestD) {
      bestD = dd;
      tgt = p;
    }
  }
  const tx = tgt ? tgt.x : WORLD_W * 0.5;
  const ty = tgt ? tgt.y : WORLD_H * 0.5;

  const pCount = Math.max(1, Math.min(3, players.length));
  const shieldHp = (P.castShieldHpByPlayers && P.castShieldHpByPlayers[pCount - 1]) || P.castShieldHp;
  paladin.paladinShieldHp = shieldHp;
  paladin.paladinShieldMax = shieldHp;
  paladin.state = 'paladin_cast';
  paladin.stateTimer = 0;
  paladin.stateDuration = P.skySpearCastTime;
  paladin.vx = 0;
  paladin.vy = 0;
  paladin.aiLabel = 'КОПЬЁ НЕБЕС! (СБЕЙ ЩИТ)';
  paladin.aiLabelTone = 'danger';

  pssSeqId++;
  const spId = `pss${pssSeqId}`;
  paladin.paladinCastSpear = spId;
  paladinSkySpears.push({
    id: spId,
    ownerId: paladin.id,
    targetId: tgt ? tgt.id : '',
    x: tx,
    y: ty,
    radius: P.skySpearRadius,
    outerRadius: P.skySpearOuterRadius,
    timer: 0,
    delay: P.skySpearCastTime
  });
  emitSfx('fireball');
  emitShake(5, 0.2);
  emitText(paladin.x, paladin.y - 46, `ЩИТ ${shieldHp} • КОПЬЁ НЕБЕС!`, '#ffe27a', 1.2);
  emitLog(`Паладин укрылся золотым щитом (${shieldHp} ОЗ) и призывает Копьё Небес!`, 'blood');
}

function enterPaladinPhase2(paladin) {
  const P = window.BossCatalog.PALADIN;
  paladin.paladinPhase = 2;
  paladin.paladinHasShield = false;
  paladin.moveSpeed = Math.round(P.phase2Speed * getDifficultyCfg().speedMult);
  paladin.staminaRegen = P.phase2StaminaRegen;
  paladin.paladinRuneCd = 1.4;
  paladin.paladinDashCd = Math.min(paladin.paladinDashCd, 2.2);
  paladinDroppedShield = {
    x: clamp(paladin.x + Math.cos(paladin.angle + 1.1) * 30, TILE * 2, WORLD_W - TILE * 2),
    y: clamp(paladin.y + Math.sin(paladin.angle + 1.1) * 30, TILE * 2, WORLD_H - TILE * 2),
    angle: paladin.angle + 0.65
  };
  emitSfx('guardBreak');
  emitSfx('bossRoar');
  emitShake(8, 0.3);
  emitParticles(paladin.x, paladin.y, '#ffe27a', 24, 50, 220, 0.25, 0.6, 4.2);
  emitText(paladin.x, paladin.y - 50, 'ФАЗА II: ЩИТ СБРОШЕН!', '#ffe066', 1.3);
  emitLog('Паладин бросает щит на землю! Он ускоряется и расставляет золотые руны-ловушки!', 'blood');
}

function startPaladinPhase3Cutscene(paladin) {
  const P = window.BossCatalog.PALADIN;
  paladin.paladinPhase = 3;
  paladin.paladinHasShield = false;
  paladin.paladinShieldHp = 0;
  paladin.paladinShieldMax = 0;
  paladin.paladinCastSpear = null;
  paladin.hp = 1;
  paladin.state = 'collapsed';
  paladin.stateTimer = 0;
  paladin.vx = 0;
  paladin.vy = 0;
  paladin.aiLabel = 'ПОВЕРЖЕН?..';
  paladin.aiLabelTone = '';

  // Очищаем старых священников, лучи, руны и летящие копья перед 15-сек кат-сценой
  enemies = enemies.filter((en) => en.id === paladin.id);
  projectiles.length = 0;
  paladinBeams.length = 0;
  paladinSkySpears.length = 0;
  paladinRunes.length = 0;
  paladinThrownSpear = null;

  const door = window.MapCatalog.getDoorwayInfo(currentMap);
  const bishops = [];
  for (let i = 0; i < 5; i++) {
    const spreadA = -PI * 0.85 + (i / 4) * PI * 0.7;
    const offX = (i - 2) * 28;
    bishops.push({
      x: door.cx + offX,
      y: TILE + 12,
      startX: door.cx + offX,
      startY: TILE + 12,
      ringX: clamp(paladin.x + Math.cos(spreadA) * 98, TILE * 2.2, WORLD_W - TILE * 2.2),
      ringY: clamp(paladin.y + Math.sin(spreadA) * 98, TILE * 2.2, WORLD_H - TILE * 2.2),
      angle: PI * 0.5,
      visible: false,
      chanting: false
    });
  }

  paladinCutscene = {
    timer: 0,
    duration: P.cutsceneDuration, // 15.0 секунд
    paladinId: paladin.id,
    x: paladin.x,
    y: paladin.y,
    doorX: door.cx,
    doorY: TILE + 12,
    revived: false,
    roared: false,
    bishops
  };

  emitSfx('death');
  emitShake(9, 0.4);
  emitText(paladin.x, paladin.y - 54, 'ПАЛАДИН ПАЛ...', '#e8e0cc', 1.35);
  emitLog('Паладин рухнул на каменные плиты... Но верхние ворота часовни распахиваются!', 'gold');
}

function updatePaladinCutscene(dt) {
  if (!paladinCutscene) return false;
  const cs = paladinCutscene;
  const P = window.BossCatalog.PALADIN;
  cs.timer += dt;

  const paladin = enemies.find((en) => en.id === cs.paladinId);
  // Камера: сначала на теле (0-2с), потом ловит выход епископов (2-5.5с), потом фокус на воскрешении!
  let focusX = cs.x;
  let focusY = cs.y;
  if (cs.timer >= 1.8 && cs.timer < 5.0) {
    const k = clamp((cs.timer - 1.8) / 3.2, 0, 1);
    focusX = lerp(cs.doorX, cs.x, k);
    focusY = lerp(cs.doorY + 120, cs.y, k);
  }
  const targetCamX = clamp(focusX - CANVAS_W * 0.5, 0, Math.max(0, WORLD_W - CANVAS_W));
  const targetCamY = clamp(focusY - CANVAS_H * 0.5, 0, Math.max(0, WORLD_H - CANVAS_H));
  cam.x = lerp(cam.x, targetCamX, Math.min(1, dt * 4.5));
  cam.y = lerp(cam.y, targetCamY, Math.min(1, dt * 4.5));

  // В начале кат-сцены Паладина герои тоже плавно отходят на среднюю дистанцию (~210 px)
  if (cs.timer < 3.0) {
    const safeDist = 210;
    for (const p of players) {
      if (p.state === 'dead') continue;
      const dd = dist(p.x, p.y, cs.x, cs.y);
      if (dd < safeDist) {
        const awayA = dd > 1 ? Math.atan2(p.y - cs.y, p.x - cs.x) : PI * 0.5;
        const step = Math.min(safeDist - dd, 155 * dt);
        p.x = clamp(p.x + Math.cos(awayA) * step, TILE * 1.8, WORLD_W - TILE * 1.8);
        p.y = clamp(p.y + Math.sin(awayA) * step, TILE * 1.8, WORLD_H - TILE * 1.8);
        p.angle = Math.atan2(cs.y - p.y, cs.x - p.x);
        p.stepPhase += dt * 9;
        resolveCircleRects(p);
      }
    }
  }

  // Этап 1 (1.8с → 5.5с): 5 Епископов выходят из ворот и подходят полукругом к телу Паладина
  if (cs.timer >= 1.8 && cs.timer < 5.5) {
    const k = clamp((cs.timer - 1.8) / 3.7, 0, 1);
    for (const b of cs.bishops) {
      b.visible = true;
      b.chanting = false;
      b.x = lerp(b.startX, b.ringX, k);
      b.y = lerp(b.startY, b.ringY, k);
      b.angle = Math.atan2(cs.y - b.y, cs.x - b.x);
    }
  }
  // Этап 2 (5.5с → 10.6с): Епископы читают заклинание и воскрешают Паладина!
  else if (cs.timer >= 5.5 && cs.timer < 10.6) {
    for (const b of cs.bishops) {
      b.visible = true;
      b.chanting = true;
      b.x = b.ringX;
      b.y = b.ringY;
      b.angle = Math.atan2(cs.y - b.y, cs.x - b.x);
    }
    if (Math.random() < 0.25) {
      emitParticles(cs.x, cs.y, '#ffe58a', 4, 30, 150, 0.25, 0.6, 3.8);
    }
    if (!cs.revived && cs.timer >= 9.2 && paladin) {
      cs.revived = true;
      paladin.hp = Math.max(1, Math.round(paladin.maxHp * P.phase3ReviveHpRatio)); // 40% ХП!
      paladin.radius = P.phase3Radius;
      paladin.weaponKind = 'paladin_spear';
      paladin.moveSpeed = Math.round(P.phase3Speed * getDifficultyCfg().speedMult);
      paladin.staminaRegen = P.phase2StaminaRegen + 4;
      paladin.state = 'idle';
      paladin.stateTimer = 0;
      paladin.paladinDashCd = 2.6;
      paladin.paladinThrowCd = 3.2;
      paladin.aiLabel = 'ВОСКРЕСШИЙ!';
      paladin.aiLabelTone = 'danger';
      resolveCircleRects(paladin);
      emitFireRing(cs.x, cs.y, 195, 0.65);
      emitShake(13, 0.55);
      emitSfx('bossRoar');
      emitSfx('fireHit');
      emitParticles(cs.x, cs.y, '#fff0a6', 36, 60, 260, 0.35, 0.8, 4.6);
      emitText(cs.x, cs.y - 76, 'ЕПИСКОПЫ ВОСКРЕСИЛИ ПАЛАДИНА!', '#ffe580', 1.45);
      emitLog('ФАЗА III! Пять епископов воскресили Паладина Света (40% ОЗ) — он возвышается с Копьём Света!', 'blood');
    }
  }
  // Этап 3 (10.6с → 13.8с): Епископы убегают обратно в верхние ворота!
  else if (cs.timer >= 10.6 && cs.timer < 13.8) {
    const k = clamp((cs.timer - 10.6) / 3.2, 0, 1);
    for (const b of cs.bishops) {
      b.chanting = false;
      b.x = lerp(b.ringX, b.startX, k);
      b.y = lerp(b.ringY, b.startY, k);
      b.angle = Math.atan2(b.startY - b.y, b.startX - b.x);
      b.visible = k < 0.96;
    }
  }
  // Этап 4 (13.8с → 15.0с): Епископы скрылись, финальный клич Воскресшего Паладина
  else if (cs.timer >= 13.8) {
    for (const b of cs.bishops) b.visible = false;
    if (!cs.roared) {
      cs.roared = true;
      emitShake(8, 0.3);
      emitSfx('bossRoar');
      emitText(cs.x, cs.y - 74, 'СВЕТ НЕПОБЕДИМ!', '#fff2a8', 1.35);
    }
  }

  if (cs.timer >= cs.duration) {
    paladinCutscene = null;
    return false;
  }
  return true;
}

function damagePaladin(paladin, rawDmg, attacker) {
  if (!paladin || paladin.archetype !== 'miniboss_paladin' || paladin.state === 'dead') return false;
  const P = window.BossCatalog.PALADIN;
  if (paladinCutscene || paladin.state === 'collapsed') {
    emitText(paladin.x, paladin.y - 44, 'НЕУЯЗВИМ!', '#ffe27a', 0.9);
    return true;
  }

  // Щит при касте Копья Небес (100 урона — если сбить, каст прерывается и Паладин в стане!)
  if ((paladin.paladinShieldHp || 0) > 0) {
    const prevShield = paladin.paladinShieldHp;
    paladin.paladinShieldHp = Math.max(0, paladin.paladinShieldHp - rawDmg);
    recordPlayerDamage(attacker, paladin, prevShield - paladin.paladinShieldHp);
    emitSfx('block');
    emitParticles(paladin.x, paladin.y, '#ffe27a', 10, 30, 145, 0.18, 0.38, 3.2);
    if (paladin.paladinShieldHp <= 0) {
      paladin.paladinShieldMax = 0;
      // Срываем падающее Копьё Небес!
      if (paladin.paladinCastSpear) {
        paladinSkySpears = paladinSkySpears.filter((s) => s.id !== paladin.paladinCastSpear);
        paladin.paladinCastSpear = null;
      }
      paladin.state = 'stagger';
      paladin.stateTimer = 0;
      paladin.stateDuration = 1.0;
      paladin.aiLabel = 'КАСТ СОРВАН!';
      paladin.aiLabelTone = 'stagger';
      emitSfx('guardBreak');
      emitShake(7, 0.24);
      emitText(paladin.x, paladin.y - 46, 'ЩИТ СБИТ! КОПЬЁ СОРВАНО!', '#ffe88a', 1.2);
      emitLog('Золотой щит Паладина сбит — падение Копья Небес прервано!', 'gold');
    } else {
      emitText(paladin.x, paladin.y - 40, `-${rawDmg} ЩИТ (${Math.ceil(paladin.paladinShieldHp)})`, '#ffd86b', 0.96);
    }
    return true;
  }

  // Броня уже учтена в вызывающем коде (с учётом пробития брони и магического огня)
  const dmg = Math.max(1, Math.round(rawDmg));
  const prevHp = paladin.hp;
  paladin.hp = Math.max(0, paladin.hp - dmg);
  recordPlayerDamage(attacker, paladin, prevHp - paladin.hp);
  paladin.hurtFlash = 0.24;
  emitText(paladin.x, paladin.y - 32, `-${dmg}`, '#e86868', 1.0);

  // 75% ХП: выходят Священники Света из верхних ворот
  if (!paladin.paladinPriestsSpawned && paladin.paladinPhase === 1 && paladin.hp > 0 && paladin.hp <= paladin.maxHp * P.priestsHpRatio) {
    paladin.paladinPriestsSpawned = true;
    spawnPaladinPriests(paladin);
  }

  // 63% ХП: первое Копьё Небес со щитом 100 ОЗ
  if (!paladin.paladinSpear1Done && paladin.paladinPhase === 1 && paladin.hp > paladin.maxHp * P.phase2HpRatio && paladin.hp <= paladin.maxHp * P.skySpear1HpRatio) {
    paladin.paladinSpear1Done = true;
    startPaladinSkySpearCast(paladin);
  }

  // 50% ХП: Фаза II (сбрасывает щит, ускоряется, руны-ловушки)
  if (paladin.paladinPhase === 1 && paladin.hp > 0 && paladin.hp <= paladin.maxHp * P.phase2HpRatio) {
    enterPaladinPhase2(paladin);
  }

  // 28% ХП во II фазе: второе Копьё Небес со щитом 100 ОЗ
  if (!paladin.paladinSpear2Done && paladin.paladinPhase === 2 && paladin.hp > 0 && paladin.hp <= paladin.maxHp * P.skySpear2HpRatio) {
    paladin.paladinSpear2Done = true;
    startPaladinSkySpearCast(paladin);
  }

  // 0 ХП в I–II фазе -> неожиданная III фаза (15-сек кат-сцена с 5 епископами!)
  if (paladin.hp <= 0 && paladin.paladinPhase < 3) {
    startPaladinPhase3Cutscene(paladin);
    return true;
  }

  // В III фазе на ≤10% ХП — готовим один гигантский удар копьём ×3!
  if (paladin.paladinPhase === 3 && !paladin.paladinGiantStrikeDone && paladin.hp > 0 && paladin.hp <= paladin.maxHp * P.phase3GiantStrikeHpRatio) {
    paladin.paladinGiantPending = true;
  }

  // Истинная смерть в III фазе
  if (paladin.hp <= 0 && paladin.paladinPhase >= 3) {
    paladinThrownSpear = null;
    handleEntityDeath(paladin, attacker);
  }
  return true;
}

function updatePaladinBeams(dt) {
  const P = window.BossCatalog.PALADIN;
  const dmgScale = getDifficultyCfg().damageMult;
  for (let i = paladinBeams.length - 1; i >= 0; i--) {
    const bm = paladinBeams[i];
    bm.timer += dt;
    if (bm.timer >= bm.delay) {
      emitFireRing(bm.x, bm.y, bm.radius, 0.28);
      emitSfx('fireHit');
      emitParticles(bm.x, bm.y, '#fff0a6', 14, 30, 160, 0.2, 0.45, 3.2);
      for (const p of players) {
        if (p.state === 'dead' || p.invulnTimer > 0) continue;
        if (dist(bm.x, bm.y, p.x, p.y) <= bm.radius + p.radius * 0.55) {
          if (isDevGodModeFor(p)) {
            emitText(p.x, p.y - 30, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.9);
            continue;
          }
          const fullDmg = Math.max(6, Math.round(P.priestBeamDamage * dmgScale));
          let dmg = p.blocking && p.state === 'idle' ? Math.max(3, Math.round(fullDmg * 0.35)) : fullDmg;
          if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          dmg = mitigateAltarHazardDamage(p, dmg);
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.22;
          stats.hitsTaken++;
          emitText(p.x, p.y - 30, `-${dmg} ЛУЧ СВЕТА`, '#ffe580', 1.0);
          if (p.hp <= 0) handleEntityDeath(p, { x: bm.x, y: bm.y, isPlayer: false, name: 'Священник Света' });
        }
      }
      paladinBeams.splice(i, 1);
    }
  }
}

function updatePaladinSkySpears(dt) {
  const P = window.BossCatalog.PALADIN;
  const dmgScale = getDifficultyCfg().damageMult;
  for (let i = paladinSkySpears.length - 1; i >= 0; i--) {
    const sp = paladinSkySpears[i];
    sp.timer += dt;
    // Первые 0.55с слегка подстраиваем точку падения, потом фиксируем, чтобы игрок успел убежать!
    if (sp.timer < 0.55) {
      const tgt = players.find((p) => p.id === sp.targetId && p.state !== 'dead') || players.find((p) => p.state !== 'dead');
      if (tgt) {
        sp.x = lerp(sp.x, tgt.x, Math.min(1, dt * 4.5));
        sp.y = lerp(sp.y, tgt.y, Math.min(1, dt * 4.5));
      }
    }
    if (sp.timer >= sp.delay) {
      const ix = clamp(sp.x, TILE * 2.4, WORLD_W - TILE * 2.4);
      const iy = clamp(sp.y, TILE * 2.4, WORLD_H - TILE * 2.4);

      // Спадает щит Паладина после атаки
      const pal = enemies.find((en) => en.id === sp.ownerId);
      if (pal && pal.archetype === 'miniboss_paladin') {
        pal.paladinShieldHp = 0;
        pal.paladinShieldMax = 0;
        pal.paladinCastSpear = null;
        if (pal.state === 'paladin_cast') {
          pal.state = 'recovery';
          pal.stateTimer = 0;
          pal.stateDuration = 0.45;
        }
      }

      emitFireRing(ix, iy, sp.radius, 0.48);
      emitImpactCrater(ix, iy, sp.radius * 0.72, 'holy');
      emitDebris(ix, iy, 16, '#8c8476', 95, 285, 4.8);
      emitSfx('fireHit');
      emitSfx('guardBreak');
      emitShake(11, 0.38);
      emitParticles(ix, iy, '#fff0a6', 32, 60, 260, 0.3, 0.7, 4.4);
      emitText(ix, iy - 46, 'КОПЬЁ НЕБЕС!', '#fff0a6', 1.3);

      // Урон игрокам в основном радиусе (полный) и во внешнем подрадиусе (сниженный)
      const outerR = sp.outerRadius || P.skySpearOuterRadius || sp.radius * 1.5;
      for (const p of players) {
        if (p.state === 'dead' || p.invulnTimer > 0) continue;
        const d = dist(ix, iy, p.x, p.y);
        const inInner = d <= sp.radius + p.radius * 0.5;
        const inOuter = !inInner && d <= outerR + p.radius * 0.5;
        if (inInner || inOuter) {
          const pa = d > 1 ? Math.atan2(p.y - iy, p.x - ix) : 0;
          const kb = inInner ? 300 : 185;
          p.vx += Math.cos(pa) * kb;
          p.vy += Math.sin(pa) * kb;
          if (isDevGodModeFor(p)) {
            emitText(p.x, p.y - 30, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.9);
            continue;
          }
          const baseD = inInner ? P.skySpearDamage : P.skySpearOuterDamage;
          let dmg = Math.max(8, Math.round(baseD * dmgScale));
          if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          dmg = mitigateAltarHazardDamage(p, dmg);
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = inInner ? 0.3 : 0.2;
          stats.hitsTaken++;
          emitText(p.x, p.y - 34, inInner ? `-${dmg}` : `-${dmg} ВОЛНА`, inInner ? '#ff7847' : '#ffd875', inInner ? 1.2 : 1.0);
          if (p.hp <= 0) handleEntityDeath(p, pal || { x: ix, y: iy, isPlayer: false, name: 'Паладин Света' });
        }
      }

      // Оставляем детальное Копьё Небес воткнутым ПОЛУБОКОМ как физическую преграду (колонну)!
      const obsRect = {
        x: Math.round(ix - P.skySpearObstacleW * 0.5),
        y: Math.round(iy - P.skySpearObstacleH * 0.5),
        w: P.skySpearObstacleW,
        h: P.skySpearObstacleH,
        isSpearObstacle: true
      };
      OBSTACLES.push(obsRect);
      paladinSpearObstacles.push({
        id: sp.id,
        x: ix,
        y: iy,
        w: P.skySpearObstacleW,
        h: P.skySpearObstacleH,
        tiltDir: paladinSpearObstacles.length % 2 === 0 ? 1 : -1
      });
      // Выталкиваем всех, кто оказался внутри нового копья-преграды
      for (const ent of [...players, ...enemies]) {
        if (ent.state !== 'dead') resolveCircleRects(ent);
      }
      paladinSkySpears.splice(i, 1);
    }
  }
}

function updatePaladinRunes(dt) {
  const P = window.BossCatalog.PALADIN;
  const dmgScale = getDifficultyCfg().damageMult;
  for (let i = paladinRunes.length - 1; i >= 0; i--) {
    const rn = paladinRunes[i];
    rn.armTimer = Math.max(0, (rn.armTimer || 0) - dt);
    if (rn.armTimer > 0) continue; // 0.65с на активацию руны после установки

    let triggered = false;
    for (const p of players) {
      if (p.state === 'dead' || p.invulnTimer > 0) continue;
      if (dist(rn.x, rn.y, p.x, p.y) <= rn.radius + p.radius * 0.4) {
        triggered = true;
        emitFireRing(rn.x, rn.y, rn.radius * 1.45, 0.34);
        emitImpactCrater(rn.x, rn.y, Math.min(54, rn.radius * 0.85), 'holy');
        emitDebris(rn.x, rn.y, 8, '#8a8274', 75, 210, 3.8);
        emitSfx('fireHit');
        emitShake(6, 0.2);
        emitParticles(rn.x, rn.y, '#ffe670', 22, 40, 190, 0.25, 0.55, 3.8);
        if (!isDevGodModeFor(p)) {
          let dmg = Math.max(8, Math.round(P.runeDamage * dmgScale));
          if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          dmg = mitigateAltarHazardDamage(p, dmg);
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.24;
          p.state = 'stagger';
          p.stateTimer = 0;
          p.stateDuration = P.runeStagger;
          applyFlashBlind(p, P.runeFlashDuration);
          stats.hitsTaken++;
          emitText(p.x, p.y - 36, `-${dmg} ОСЛЕПЛЁН!`, '#ffe66d', 1.15);
          if (p.hp <= 0) handleEntityDeath(p, { x: rn.x, y: rn.y, isPlayer: false, name: 'Золотая руна Паладина' });
        } else {
          applyFlashBlind(p, P.runeFlashDuration);
          emitText(p.x, p.y - 32, 'РУНА (ВСПЫШКА)!', '#ffe66d', 1.0);
        }
        break;
      }
    }
    if (triggered) {
      paladinRunes.splice(i, 1);
    }
  }
}

function updatePaladinThrownSpear(dt) {
  if (!paladinThrownSpear) return;
  const ts = paladinThrownSpear;
  const P = window.BossCatalog.PALADIN;
  const dmgScale = getDifficultyCfg().damageMult;
  const pal = enemies.find((en) => en.id === ts.ownerId && en.state !== 'dead');
  if (!pal) {
    paladinThrownSpear = null;
    return;
  }

  if (ts.phase === 'out') {
    const step = P.spearThrowSpeed * dt;
    ts.x += Math.cos(ts.angle) * step;
    ts.y += Math.sin(ts.angle) * step;
    ts.traveled += step;

    // Попадание по пути вперёд
    for (const p of players) {
      if (p.state === 'dead' || p.invulnTimer > 0 || ts.hitOutIds.has(p.id)) continue;
      if (dist(ts.x, ts.y, p.x, p.y) <= 22 + p.radius) {
        ts.hitOutIds.add(p.id);
        if (!isDevGodModeFor(p)) {
          let dmg = Math.max(10, Math.round(P.spearThrowDamage * dmgScale));
          if (p.blocking && p.state === 'idle') dmg = Math.max(5, Math.round(dmg * 0.35));
          else if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.24;
          stats.hitsTaken++;
          emitSfx('hit');
          emitText(p.x, p.y - 30, `-${dmg} КОПЬЁ!`, '#ffe580', 1.1);
          if (p.hp <= 0) handleEntityDeath(p, pal);
        }
      }
    }

    // Проверка столкновения со стеной или пределом дальности -> втыкается!
    const hitWall =
      ts.x < TILE + 18 ||
      ts.x > WORLD_W - TILE - 18 ||
      ts.y < TILE + 18 ||
      ts.y > WORLD_H - TILE - 18 ||
      OBSTACLES.some((r) => pointInRect(ts.x, ts.y, r, 4));
    if (hitWall || ts.traveled >= 430) {
      ts.phase = 'stuck';
      ts.timer = 0;
      emitSfx('armorClank');
      emitParticles(ts.x, ts.y, '#ffe580', 14, 30, 150, 0.2, 0.45, 3.2);
    }
  } else if (ts.phase === 'stuck') {
    ts.timer += dt;
    if (ts.timer >= P.spearStickTime) {
      ts.phase = 'return';
      emitSfx('swingHeavy');
      emitText(pal.x, pal.y - 54, 'ВОЗВРАТ КОПЬЯ!', '#fff0a6', 1.05);
    }
  } else if (ts.phase === 'return') {
    const angBack = Math.atan2(pal.y - ts.y, pal.x - ts.x);
    ts.angle = angBack;
    const step = P.spearReturnSpeed * dt;
    ts.x += Math.cos(angBack) * step;
    ts.y += Math.sin(angBack) * step;

    // Ранит любого игрока на линии притяжения обратно в руку Паладина!
    for (const p of players) {
      if (p.state === 'dead' || p.invulnTimer > 0 || ts.hitReturnIds.has(p.id)) continue;
      if (dist(ts.x, ts.y, p.x, p.y) <= 24 + p.radius) {
        ts.hitReturnIds.add(p.id);
        if (!isDevGodModeFor(p)) {
          let dmg = Math.max(10, Math.round(P.spearReturnDamage * dmgScale));
          if (p.blocking && p.state === 'idle') dmg = Math.max(6, Math.round(dmg * 0.4));
          else if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.26;
          stats.hitsTaken++;
          emitSfx('hit');
          emitShake(5, 0.16);
          emitText(p.x, p.y - 34, `-${dmg} ВОЗВРАТ!`, '#ff9c54', 1.15);
          if (p.hp <= 0) handleEntityDeath(p, pal);
        }
      }
    }

    if (dist(ts.x, ts.y, pal.x, pal.y) <= pal.radius + 20) {
      emitSfx('armorClank');
      emitParticles(pal.x, pal.y, '#ffe580', 12, 30, 140, 0.2, 0.4, 3.2);
      paladinThrownSpear = null;
    }
  }
}

function updatePaladinAi(e, dt, target, d, angleToTarget, los) {
  const P = window.BossCatalog.PALADIN;
  const dmgScale = getDifficultyCfg().damageMult;
  const ph = e.paladinPhase || 1;
  const speedUp = ph >= 2 ? 0.84 : 1.0;

  e.paladinDashCd = Math.max(0, (e.paladinDashCd || 0) - dt);
  e.paladinSlamCd = Math.max(0, (e.paladinSlamCd || 0) - dt);
  e.paladinRuneCd = Math.max(0, (e.paladinRuneCd || 0) - dt);
  e.paladinThrowCd = Math.max(0, (e.paladinThrowCd || 0) - dt);
  e.stateTimer += dt;

  if (e.state === 'collapsed') {
    e.vx = 0;
    e.vy = 0;
    return;
  }

  // Короткий неуязвимый переход на 50% ХП прямо в бою (игрок свободно двигается и уходит из зоны!)
  if (e.state === 'colossus_stage2_trans') {
    e.stateTimer += dt;
    e.vx = 0;
    e.vy = 0;
    if (Math.random() < 0.35) {
      emitParticles(e.x, e.y, '#ffaa38', 3, 30, 150, 0.22, 0.5, 3.6);
    }
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      e.crossbowLoaded = true;
      e.moveSpeed = Math.round(126 * getDifficultyCfg().speedMult);
      emitFireRing(e.x, e.y, 175, 0.55);
      emitCraterCircle(e.x, e.y, 110);
      emitShake(11, 0.38);
      emitSfx('fireHit');
      emitSfx('bossRoar');
      emitText(e.x, e.y - 58, 'МЕЧ ПЛАМЕНИ ПРОБУЖДЁН!', '#ffd052', 1.35);
    }
    return;
  }

  if (e.state === 'paladin_cast') {
    e.vx *= Math.pow(0.05, dt);
    e.vy *= Math.pow(0.05, dt);
    e.angle = rotateToward(e.angle, angleToTarget, 3 * dt);
    if (e.stateTimer >= e.stateDuration + 0.15) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
    return;
  }

  if (e.state === 'paladin_dash') {
    e.vx = Math.cos(e.paladinDashAngle) * P.dashSpeed;
    e.vy = Math.sin(e.paladinDashAngle) * P.dashSpeed;
    e.angle = e.paladinDashAngle;
    if (Math.random() < 36 * dt) {
      ghosts.push({ x: e.x, y: e.y, angle: e.angle, color: 'rgba(255, 224, 122, 0.36)', life: 0.18, maxLife: 0.18 });
    }
    for (const p of players) {
      if (p.state === 'dead' || p.invulnTimer > 0 || e.paladinDashHitIds.has(p.id)) continue;
      if (dist(e.x, e.y, p.x, p.y) <= e.radius + p.radius + 12) {
        e.paladinDashHitIds.add(p.id);
        p.vx += Math.cos(e.paladinDashAngle) * 280;
        p.vy += Math.sin(e.paladinDashAngle) * 280;
        if (!isDevGodModeFor(p)) {
          const baseD = ph === 3 ? P.dashDamageP3 : ph === 2 ? P.dashDamageP2 : P.dashDamageP1;
          let dmg = Math.max(10, Math.round(baseD * dmgScale));
          if (p.blocking && p.state === 'idle') dmg = Math.max(6, Math.round(dmg * 0.4));
          else if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.26;
          applyDisorient(p, P.disorientDuration);
          stats.hitsTaken++;
          emitSfx('hit');
          emitShake(7, 0.2);
          emitText(p.x, p.y - 30, `-${dmg} ТАРАН!`, '#ffd466', 1.15);
          if (p.hp <= 0) handleEntityDeath(p, e);
        } else {
          applyDisorient(p, P.disorientDuration);
          emitText(p.x, p.y - 30, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.9);
        }
      }
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    resolveCircleRects(e);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'recovery';
      e.stateTimer = 0;
      e.stateDuration = ph >= 2 ? 0.36 : 0.48;
      e.aiLabel = 'ОТКРЫТ';
      e.aiLabelTone = '';
    }
    return;
  }

  if (e.state === 'windup') {
    e.vx *= Math.pow(0.06, dt);
    e.vy *= Math.pow(0.06, dt);
    e.angle = rotateToward(e.angle, angleToTarget, (e.attackType === 'paladin_giant' ? 2.6 : 5.5) * dt);
    e.attackOriginAngle = e.angle;
    if (e.stateTimer >= e.stateDuration) {
      if (e.attackType === 'paladin_slam') {
        emitFireRing(e.x, e.y, P.slamRadius, 0.36);
        emitSfx('fireHit');
        emitSfx('guardBreak');
        emitShake(9, 0.25);
        emitParticles(e.x, e.y, '#ffe580', 24, 50, 220, 0.24, 0.52, 4.0);
        for (const p of players) {
          if (p.state === 'dead' || p.invulnTimer > 0) continue;
          const pd = dist(e.x, e.y, p.x, p.y);
          if (pd <= P.slamRadius + p.radius * 0.5) {
            const pa = pd > 1 ? Math.atan2(p.y - e.y, p.x - e.x) : angleToTarget;
            p.vx += Math.cos(pa) * P.slamKnockback;
            p.vy += Math.sin(pa) * P.slamKnockback;
            if (!isDevGodModeFor(p)) {
              let dmg = Math.max(10, Math.round(P.slamDamage * dmgScale));
              if (p.blocking && p.state === 'idle') dmg = Math.max(5, Math.round(dmg * 0.35));
              else {
                if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
                p.state = 'stagger';
                p.stateTimer = 0;
                p.stateDuration = P.slamStagger;
              }
              p.hp = Math.max(0, p.hp - dmg);
              p.hurtFlash = 0.26;
              stats.hitsTaken++;
              emitText(p.x, p.y - 34, `-${dmg} УДАРНАЯ АУРА!`, '#ffe066', 1.12);
              if (p.hp <= 0) handleEntityDeath(p, e);
            }
          }
        }
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.52 * speedUp;
      } else if (e.attackType === 'paladin_giant') {
        // Колоссальный удар копьём ×3 (на ≤10% ХП): блок/парирование пропускают 50% урона!
        emitSlash(e.x, e.y, e.attackOriginAngle, P.giantStrikeArc, 1, P.giantStrikeReach, 'rgba(255, 232, 128, 0.95)', 0.34);
        emitFireRing(e.x + Math.cos(e.attackOriginAngle) * 110, e.y + Math.sin(e.attackOriginAngle) * 110, 130, 0.4);
        emitSfx('swingHeavy');
        emitSfx('guardBreak');
        emitShake(13, 0.38);
        for (const p of players) {
          if (p.state === 'dead' || p.invulnTimer > 0) continue;
          const pd = dist(e.x, e.y, p.x, p.y);
          const angToP = Math.atan2(p.y - e.y, p.x - e.x);
          if (pd <= P.giantStrikeReach + p.radius && Math.abs(angleDiff(e.attackOriginAngle, angToP)) <= P.giantStrikeArc * 0.52) {
            if (isDevGodModeFor(p)) {
              emitText(p.x, p.y - 32, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.9);
              continue;
            }
            const fullDmg = Math.max(18, Math.round(P.giantStrikeDamage * dmgScale));
            const isBlocking = p.blocking && p.state === 'idle';
            let dmg = isBlocking ? Math.max(10, Math.round(fullDmg * P.giantStrikeBlockRatio)) : fullDmg;
            if (!isBlocking && p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
            p.hp = Math.max(0, p.hp - dmg);
            p.hurtFlash = 0.32;
            p.vx += Math.cos(angToP) * 320;
            p.vy += Math.sin(angToP) * 320;
            stats.hitsTaken++;
            emitText(p.x, p.y - 38, isBlocking ? `-${dmg} ПРОБИЛО БЛОК (50%)!` : `-${dmg} КАРА НЕБЕС!`, '#ffe266', 1.25);
            if (p.hp <= 0) handleEntityDeath(p, e);
          }
        }
        e.paladinGiantActive = false;
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.65;
      } else if (e.attackType === 'paladin_throw') {
        // Бросок Копья Света («Молот Тора»)!
        paladinThrownSpear = {
          ownerId: e.id,
          x: e.x + Math.cos(e.attackOriginAngle) * (e.radius + 16),
          y: e.y + Math.sin(e.attackOriginAngle) * (e.radius + 16),
          angle: e.attackOriginAngle,
          traveled: 0,
          phase: 'out',
          timer: 0,
          hitOutIds: new Set(),
          hitReturnIds: new Set()
        };
        e.paladinThrowCd = P.spearThrowCooldown;
        emitSfx('swingHeavy');
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.38;
      } else {
        // Классический удар булавой / с разворота / выпад копьём / круговой взмах
        e.state = 'active';
        e.stateTimer = 0;
        e.stateDuration = 0.14;
        e.hitConnected = false;
        e.hitTargets.clear();
        const lunge = e.attackType === 'paladin_spin' ? 75 : 210;
        e.vx = Math.cos(e.attackOriginAngle) * lunge;
        e.vy = Math.sin(e.attackOriginAngle) * lunge;
        emitSlash(e.x, e.y, e.attackOriginAngle, e.attackArc, e.swingDir, e.attackReach, 'rgba(255, 224, 128, 0.85)', 0.24);
        emitSfx(e.attackType === 'paladin_spin' ? 'swingHeavy' : 'swing');
      }
    }
  } else if (e.state === 'active') {
    e.vx *= Math.pow(0.08, dt);
    e.vy *= Math.pow(0.08, dt);
    for (const p of players) {
      checkMeleeHit(e, p);
    }
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'recovery';
      e.stateTimer = 0;
      e.stateDuration = (e.attackType === 'paladin_spin' ? 0.5 : 0.38) * speedUp;
    }
  } else if (e.state === 'recovery' || e.state === 'stagger') {
    e.vx *= Math.pow(0.04, dt);
    e.vy *= Math.pow(0.04, dt);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      e.decisionCooldown = 0.22 * speedUp;
    }
  } else if (e.state === 'idle') {
    e.angle = rotateToward(e.angle, angleToTarget, (ph >= 2 ? 7.5 : 5.5) * dt);

    const paladinMagmaBlock = findBlockingMagmaWall(e, e.x, e.y, target.x, target.y, 6);
    // В III фазе на ≤10% ХП — немедленный гигантский удар копьём ×3!
    if (ph === 3 && e.paladinGiantPending && !e.paladinGiantStrikeDone && !paladinThrownSpear) {
      e.paladinGiantPending = false;
      e.paladinGiantStrikeDone = true;
      e.paladinGiantActive = true;
      e.state = 'windup';
      e.stateTimer = 0;
      e.stateDuration = 1.05;
      e.attackType = 'paladin_giant';
      e.attackReach = P.giantStrikeReach;
      e.attackArc = P.giantStrikeArc;
      e.attackOriginAngle = angleToTarget;
      e.aiLabel = 'КОПЬЁ ×3 — КАРА НЕБЕС!';
      e.aiLabelTone = 'danger';
      emitSfx('bossRoar');
      emitText(e.x, e.y - 68, 'КОПЬЁ СВЕТА ×3!', '#fff299', 1.35);
    }
    // Во II фазе: постановка золотых рун-ловушек (до 6 штук на арене, разные глифы!)
    else if (ph === 2 && e.paladinRuneCd <= 0 && paladinRunes.length < P.maxRunes) {
      e.paladinRuneCd = P.runeCooldown;
      prnSeqId++;
      const a = angleToTarget + (Math.random() - 0.5) * 1.4;
      const distR = clamp(d * 0.65, 85, 220);
      const rx = clamp(e.x + Math.cos(a) * distR, TILE * 2.3, WORLD_W - TILE * 2.3);
      const ry = clamp(e.y + Math.sin(a) * distR, TILE * 2.3, WORLD_H - TILE * 2.3);
      paladinRunes.push({
        id: `rn${prnSeqId}`,
        x: rx,
        y: ry,
        radius: P.runeRadius,
        variant: prnSeqId % 6, // 6 разных текстур рун!
        armTimer: 0.65
      });
      emitSfx('fireball');
      emitParticles(rx, ry, '#ffe670', 12, 20, 110, 0.2, 0.45, 3.0);
      emitText(rx, ry - 26, 'РУНА СВЕТА', '#ffe57f', 0.85);
    }
    // В III фазе: бросок Копья Света («Молот Тора») на средней/дальней дистанции
    else if (ph === 3 && e.decisionCooldown <= 0 && e.paladinThrowCd <= 0 && !paladinThrownSpear && d >= 165 && los) {
      e.state = 'windup';
      e.stateTimer = 0;
      e.stateDuration = 0.52;
      e.attackType = 'paladin_throw';
      e.attackOriginAngle = angleToTarget;
      e.aiLabel = 'БРОСОК КОПЬЯ!';
      e.aiLabelTone = 'danger';
      emitSfx('swingHeavy');
    }
    // Дэш (щитом / плечом / копьём) — накладывает дезориентацию!
    else if (e.decisionCooldown <= 0 && e.paladinDashCd <= 0 && d >= 140 && d <= 360 && los && !paladinThrownSpear) {
      e.paladinDashCd = ph === 3 ? P.dashCooldownP3 : ph === 2 ? P.dashCooldownP2 : P.dashCooldownP1;
      e.state = 'paladin_dash';
      e.stateTimer = 0;
      e.stateDuration = P.dashDuration;
      e.paladinDashAngle = angleToTarget;
      e.paladinDashHitIds = new Set();
      e.aiLabel = ph === 3 ? 'НЕБЕСНЫЙ РЫВОК!' : ph === 2 ? 'ТАРАН ПЛЕЧОМ!' : 'ТАРАН ЩИТОМ!';
      e.aiLabelTone = 'danger';
      emitSfx('swingHeavy');
      emitText(e.x, e.y - 44, e.aiLabel, '#ffe066', 1.0);
    }
    // Удар об землю с ударной аурой (I и II фаза)
    else if (ph <= 2 && e.decisionCooldown <= 0 && e.paladinSlamCd <= 0 && d <= P.slamRadius + 10) {
      e.paladinSlamCd = P.slamCooldown * speedUp;
      e.state = 'windup';
      e.stateTimer = 0;
      e.stateDuration = 0.62 * speedUp;
      e.attackType = 'paladin_slam';
      e.attackReach = P.slamRadius;
      e.attackArc = TAU;
      e.attackOriginAngle = angleToTarget;
      e.aiLabel = 'УДАР ОБ ЗЕМЛЮ!';
      e.aiLabelTone = 'danger';
      emitSfx('swingHeavy');
    }
    // Ближние атаки булавой (I–II фаза) или копьём (III фаза, если копьё в руке)
    else if (e.decisionCooldown <= 0 && !paladinThrownSpear && !paladinMagmaBlock && d <= (ph === 3 ? 132 : 102)) {
      const roll = Math.random();
      e.swingDir = e.swingDir === 1 ? -1 : 1;
      if (roll < 0.42) {
        // Удар с разворота булавой / круговой взмах копьём 360°
        e.state = 'windup';
        e.stateTimer = 0;
        e.stateDuration = (ph === 3 ? 0.48 : 0.56) * speedUp;
        e.attackType = 'paladin_spin';
        e.attackReach = ph === 3 ? 136 : 104;
        e.attackArc = ph === 3 ? TAU : 4.2;
        e.attackDamage = Math.round((ph === 3 ? 34 : 32) * dmgScale);
        e.attackOriginAngle = angleToTarget;
        e.aiLabel = ph === 3 ? 'СВЯТОЙ ВИХРЬ!' : 'УДАР С РАЗВОРОТА!';
        e.aiLabelTone = 'danger';
      } else {
        // Классический удар булавой или дальний выпад копьём
        e.state = 'windup';
        e.stateTimer = 0;
        e.stateDuration = (ph === 3 ? 0.36 : 0.42) * speedUp;
        e.attackType = 'light';
        e.attackReach = ph === 3 ? 142 : 98;
        e.attackArc = ph === 3 ? 1.25 : 1.85;
        e.attackDamage = Math.round((ph === 3 ? 32 : 26) * dmgScale);
        e.attackOriginAngle = angleToTarget;
        e.aiLabel = ph === 3 ? 'ВЫПАД КОПЬЁМ!' : 'УДАР БУЛАВОЙ!';
        e.aiLabelTone = 'warn';
      }
    } else {
      let moveDirX = Math.cos(angleToTarget);
      let moveDirY = Math.sin(angleToTarget);
      if (paladinMagmaBlock) {
        const bypass = computeMagmaBypassTarget(e, target, paladinMagmaBlock.wall);
        moveDirX = bypass.x - e.x;
        moveDirY = bypass.y - e.y;
        e.aiLabel = 'ОБХОДИТ МАГМУ';
        e.aiLabelTone = 'warn';
      } else {
        e.aiLabel = paladinThrownSpear ? 'ЖДЁТ КОПЬЁ' : ph === 3 ? 'НАТИСК СВЕТА' : 'НАСТУПАЕТ';
        e.aiLabelTone = ph === 3 ? 'danger' : 'warn';
      }
      const steered = computeSteeredVelocity(
        e.x,
        e.y,
        moveDirX,
        moveDirY,
        e.moveSpeed,
        e.id,
        1,
        e.radius
      );
      e.vx = lerp(e.vx, steered.vx, 8 * dt);
      e.vy = lerp(e.vy, steered.vy, 8 * dt);
      if (Math.hypot(e.vx, e.vy) > 15) e.stepPhase += dt * (ph >= 2 ? 8 : 6.2);
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}

function updatePriestLightAi(e, dt, target, d, angleToTarget) {
  const P = window.BossCatalog.PALADIN;
  e.priestBeamCd = Math.max(0, (e.priestBeamCd || 0) - dt);
  e.angle = rotateToward(e.angle, angleToTarget, 6 * dt);

  // Священники только кастуют узкие лучи света сверху прямо под игроком (других атак нет)
  if (e.priestBeamCd <= 0 && target && target.state !== 'dead') {
    e.priestBeamCd = P.priestBeamCooldown + Math.random() * 0.7;
    pbSeqId++;
    paladinBeams.push({
      id: `pb${pbSeqId}`,
      x: target.x,
      y: target.y,
      radius: P.priestBeamRadius,
      timer: 0,
      delay: P.priestBeamDelay
    });
    emitSfx('fireball');
    emitParticles(e.x, e.y, '#fff0a6', 8, 20, 90, 0.2, 0.4, 2.8);
    e.aiLabel = 'ЛУЧ СВЕТА!';
    e.aiLabelTone = 'warn';
  } else {
    e.aiLabel = 'МОЛИТСЯ';
    e.aiLabelTone = '';
  }

  // Держат дистанцию
  const toX = Math.cos(angleToTarget);
  const toY = Math.sin(angleToTarget);
  const radial = d < 210 ? -0.9 : d > 360 ? 0.65 : 0.0;
  if (e.strafeSwitchTimer <= 0) {
    e.strafeDir *= -1;
    e.strafeSwitchTimer = 1.4 + Math.random() * 1.2;
  }
  const steered = computeSteeredVelocity(
    e.x,
    e.y,
    toX * radial - toY * e.strafeDir * 0.75,
    toY * radial + toX * e.strafeDir * 0.75,
    e.moveSpeed,
    e.id,
    e.strafeDir,
    e.radius
  );
  e.vx = lerp(e.vx, steered.vx, 7 * dt);
  e.vy = lerp(e.vy, steered.vy, 7 * dt);
  if (Math.hypot(e.vx, e.vy) > 12) e.stepPhase += dt * 6;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}


