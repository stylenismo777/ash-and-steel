'use strict';
// ФИНАЛЬНЫЙ БОСС: ЖЕЛЕЗНЫЙ КОЛОСС -> ДЕМОН ПЕПЛА -> КРАСНЫЙ ДЕМОН

// ============================================================================
// ФИНАЛЬНЫЙ БОСС (ЗАЛ 7): ЖЕЛЕЗНЫЙ КОЛОСС → ДЕМОН ПЕПЛА → КРАСНЫЙ ДЕМОН
// ============================================================================
function spawnColossusTotems(boss, count) {
  colossusTotems.length = 0;
  const C = window.BossCatalog.COLOSSUS;
  for (let i = 0; i < count; i++) {
    let tx = WORLD_W * 0.5;
    let ty = WORLD_H * 0.5;
    for (let tries = 0; tries < 30; tries++) {
      const cx = TILE * 2.5 + Math.random() * (WORLD_W - TILE * 5);
      const cy = TILE * 2.6 + Math.random() * (WORLD_H - TILE * 5.2);
      const blocked = OBSTACLES.some((r) => pointInRect(cx, cy, r, 28));
      const tooClose = colossusTotems.some((o) => dist(cx, cy, o.x, o.y) < 130);
      if (!blocked && !tooClose) {
        tx = cx;
        ty = cy;
        break;
      }
    }
    cTotSeqId++;
    colossusTotems.push({
      id: `tot_${cTotSeqId}`,
      x: tx,
      y: ty,
      hp: C.totemHitsRequired,
      maxHp: C.totemHitsRequired,
      radius: 19,
      hurtFlash: 0
    });
    emitParticles(tx, ty, '#e03658', 14, 30, 140, 0.22, 0.5, 3.6);
  }
  emitSfx('fireball');
  emitShake(6, 0.25);
  emitText(boss.x, boss.y - 52, `ТОТЕМЫ БАРЬЕРА (${count})!`, '#ff5c7c', 1.25);
  emitLog(`На арене возникли ${count} тотема — пока они целы, босс неуязвим! (3 удара + кувырок от взрыва!)`, 'blood');
}

function hitColossusTotem(tot, attackerPlayer) {
  if (!tot || tot.hp <= 0) return;
  const C = window.BossCatalog.COLOSSUS;
  tot.hp = Math.max(0, tot.hp - 1);
  tot.hurtFlash = 0.22;
  emitSfx('armorClank');
  emitParticles(tot.x, tot.y, '#ff5c7c', 12, 35, 160, 0.2, 0.45, 3.4);

  if (tot.hp > 0) {
    emitText(tot.x, tot.y - 28, `ТОТЕМ: ${tot.hp}/${tot.maxHp}`, '#ff8ca2', 0.95);
    return;
  }

  // Тотем сломан! Взрыв появляется прямо ПОД ГЕРОЕМ, нанёсшим последний удар (только кувырок!)
  colossusTotems = colossusTotems.filter((t) => t.id !== tot.id);
  emitSfx('guardBreak');
  emitShake(7, 0.24);
  emitParticles(tot.x, tot.y, '#ff3355', 24, 50, 220, 0.25, 0.55, 4.2);
  emitText(tot.x, tot.y - 30, 'ТОТЕМ СЛОМАН!', '#ff96a8', 1.1);

  const targetP = attackerPlayer && attackerPlayer.isPlayer ? attackerPlayer : players.find((p) => p.state !== 'dead');
  if (targetP) {
    colossusTotemBlasts.push({
      x: targetP.x,
      y: targetP.y,
      radius: C.totemBlastRadius,
      timer: 0,
      delay: C.totemBlastDelay
    });
    emitText(targetP.x, targetP.y - 42, 'КУВЫРОК! ВЗРЫВ!', '#ff4d6d', 1.15);
  }

  const boss = enemies.find((en) => en.archetype === 'boss_knight' && en.state !== 'dead');
  if (boss && boss.colossusStage === 4) {
    boss.colossusStage4TotemsBroken = (boss.colossusStage4TotemsBroken || 0) + 1;
    // После слома 3 тотемов: шиповой шторм стихает, выходят Чёртики (2 в соло/дуо, 3 при 3 игроках)!
    if (boss.colossusStage4TotemsBroken === 3 && !boss.colossusImpsSpawned) {
      boss.colossusImpsSpawned = true;
      const door = window.MapCatalog.getDoorwayInfo(currentMap);
      const pCount = Math.max(1, Math.min(3, players.length));
      const ic = createEnemy(`imp_c_${waveNumber}`, door.cx - 48, TILE + 36, 'imp_caster', 1.0);
      const ib = createEnemy(`imp_b_${waveNumber}`, door.cx + 48, TILE + 36, 'imp_blade', 1.0);
      ic.angle = PI * 0.5;
      ib.angle = PI * 0.5;
      resolveCircleRects(ic);
      resolveCircleRects(ib);
      if (pCount >= 3) {
        const ib2 = createEnemy(`imp_b2_${waveNumber}`, door.cx, TILE + 54, 'imp_blade', 1.0);
        ib2.angle = PI * 0.5;
        resolveCircleRects(ib2);
        enemies.push(ic, ib, ib2);
        emitSfx('bossRoar');
        emitText(door.cx, TILE + 72, 'ВЫХОДЯТ ТРИ ЧЁРТИКА!', '#ff5c7c', 1.3);
        emitLog('3 тотема сломаны! Шиповой шторм стих — на арену выбегают Чёрт-чернокнижник и два Чёрта-клинка!', 'blood');
      } else {
        enemies.push(ic, ib);
        emitSfx('bossRoar');
        emitText(door.cx, TILE + 72, 'ВЫХОДЯТ ДВА ЧЁРТИКА!', '#ff5c7c', 1.3);
        emitLog('3 тотема сломаны! Шиповой шторм стих — на арену выбегают Чёрт-чернокнижник и Чёрт-клинок!', 'blood');
      }
    }
    // После слома всех 6 тотемов: Колосс достаёт ВТОРОЙ МЕЧ!
    if (colossusTotems.length === 0 && !boss.colossusDualSwords) {
      boss.colossusDualSwords = true;
      boss.moveSpeed = Math.round(146 * getDifficultyCfg().speedMult);
      boss.maxStamina = 140;
      boss.stamina = 140;
      boss.staminaRegen = 30;
      emitSfx('bossRoar');
      emitShake(9, 0.32);
      emitText(boss.x, boss.y - 54, 'ПАРНЫЕ МЕЧИ ПЕПЛА!', '#ff5c94', 1.35);
      emitLog('Все 6 тотемов уничтожены! Демон достаёт ВТОРОЙ МЕЧ — берегитесь двойных ударов с горением!', 'blood');
    }
  } else if (boss && colossusTotems.length === 0) {
    emitText(boss.x, boss.y - 48, 'БАРЬЕР СНЯТ!', '#f5d47a', 1.25);
    emitLog('Все тотемы разрушены — барьер Демона спал!', 'gold');
  }
}

function startColossusStage2Transition(boss) {
  const C = window.BossCatalog.COLOSSUS;
  boss.colossusStage = 2;
  boss.bossPhase = 2;
  boss.colossusShieldTimer = 0;
  boss.state = 'colossus_stage2_trans';
  boss.stateTimer = 0;
  boss.stateDuration = C.stage2TransDur || 2.4;
  boss.vx = 0;
  boss.vy = 0;
  boss.aiLabel = 'ПРОБУЖДЕНИЕ ПЛАМЕНИ (НЕУЯЗВИМ)';
  boss.aiLabelTone = 'danger';
  emitSfx('bossRoar');
  emitShake(7, 0.3);
  emitText(boss.x, boss.y - 54, 'КРАСНЫЙ КОЛОСС! ОТОЙДИТЕ!', '#ffd052', 1.35);
  emitLog('50% ОЗ! Железный Колосс укрылся барьером и пробуждает пламя — броня краснеет, меч растёт!', 'blood');
}

function startColossusCutscene(boss, kind) {
  const C = window.BossCatalog.COLOSSUS;
  if (kind === 'stage2') {
    startColossusStage2Transition(boss);
    return;
  }
  boss.colossusShieldTimer = 0;
  boss.state = kind === 'demon' ? 'collapsed' : 'idle';
  boss.stateTimer = 0;
  boss.vx = 0;
  boss.vy = 0;
  projectiles.length = 0;
  colossusSpikes.length = 0;
  colossusBlasters.length = 0;
  colossusTotemBlasts.length = 0;

  const door = window.MapCatalog.getDoorwayInfo(currentMap);
  const dur = kind === 'demon' ? C.demonCutsceneDur : C.redDemonCutsceneDur;

  if (kind === 'demon') {
    boss.colossusStage = 3;
    boss.bossPhase = 3;
    boss.hp = 1;
    boss.aiLabel = 'ПОВЕРЖЕН?..';
    boss.aiLabelTone = '';
    enemies = enemies.filter((en) => en.id === boss.id);
    colossusTotems.length = 0;
    emitLog('Железный Колосс пал... Но из теней к нему подбегает маленький Чертёнок!', 'blood');
  } else if (kind === 'red_demon') {
    boss.colossusStage = 5;
    boss.bossPhase = 5;
    boss.colossusDualSwords = false;
    boss.aiLabel = 'ОБЛИК КРАСНОГО ДЕМОНА!';
    boss.aiLabelTone = 'danger';
    enemies = enemies.filter((en) => en.id === boss.id);
    colossusTotems.length = 0;
    colossusDarkBeams.length = 0;
    emitLog('10% ОЗ! Демон вспыхивает и вырастает в гигантского КРАСНОГО ДЕМОНА! Берегитесь 20с обстрела черепов!', 'blood');
  }

  colossusCutscene = {
    kind,
    timer: 0,
    duration: dur,
    bossId: boss.id,
    x: boss.x,
    y: boss.y,
    doorX: door.cx,
    doorY: TILE + 18,
    transformed: false,
    impX: door.cx,
    impY: TILE + 18,
    impVisible: false
  };

  emitSfx('bossRoar');
  emitShake(9, 0.42);
}

function updateColossusCutscene(dt) {
  if (!colossusCutscene) return false;
  const cs = colossusCutscene;
  const C = window.BossCatalog.COLOSSUS;
  cs.timer += dt;
  const boss = enemies.find((en) => en.id === cs.bossId);

  const targetCamX = clamp(cs.x - CANVAS_W * 0.5, 0, Math.max(0, WORLD_W - CANVAS_W));
  const targetCamY = clamp(cs.y - CANVAS_H * 0.5, 0, Math.max(0, WORLD_H - CANVAS_H));
  cam.x = lerp(cam.x, targetCamX, Math.min(1, dt * 4.5));
  cam.y = lerp(cam.y, targetCamY, Math.min(1, dt * 4.5));

  // В начале кат-сцены герои сами плавно отходят от тела босса на среднюю дистанцию (~215 px), без телепорта!
  if (cs.timer < 3.2) {
    const safeDist = 215;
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

  if (cs.kind === 'stage2') {
    if (Math.random() < 0.3) emitParticles(cs.x, cs.y, '#ffaa38', 4, 35, 160, 0.25, 0.55, 3.8);
    if (!cs.transformed && cs.timer >= 5.5 && boss) {
      cs.transformed = true;
      boss.crossbowLoaded = true;
      boss.moveSpeed = Math.round(126 * getDifficultyCfg().speedMult);
      emitFireRing(cs.x, cs.y, 210, 0.65);
      emitCraterCircle(cs.x, cs.y, 130);
      emitDebris(cs.x, cs.y, 20, '#6c6258', 110, 320, 5.2);
      emitShake(13, 0.5);
      emitSfx('fireHit');
      emitSfx('bossRoar');
      emitText(cs.x, cs.y - 60, 'КРАСНЫЙ КОЛОСС • МЕЧ ПЛАМЕНИ!', '#ffd052', 1.45);
    }
  } else if (cs.kind === 'demon') {
    // 1.5с → 5.0с: Чертёнок подбегает к телу Колосса
    if (cs.timer >= 1.5 && cs.timer < 5.0) {
      const k = clamp((cs.timer - 1.5) / 3.5, 0, 1);
      cs.impVisible = true;
      cs.impX = lerp(cs.doorX, cs.x + 42, k);
      cs.impY = lerp(cs.doorY, cs.y - 12, k);
    } else if (cs.timer >= 5.0 && cs.timer < 9.0) {
      cs.impVisible = true;
      cs.impX = cs.x + 42;
      cs.impY = cs.y - 12;
      if (Math.random() < 0.35) {
        emitParticles(cs.x, cs.y, Math.random() < 0.5 ? '#c432ff' : '#ff2945', 5, 40, 180, 0.25, 0.6, 4.0);
      }
    } else if (cs.timer >= 9.0) {
      cs.impVisible = false;
      if (!cs.transformed && boss) {
        cs.transformed = true;
        const pCount = Math.max(1, Math.min(3, players.length));
        const mult = pCount === 1 ? 1.0 : pCount === 2 ? 1.6 : 2.1;
        const newMax = Math.round(C.demonBaseHpSolo * mult * getDifficultyCfg().hpMult);
        boss.maxHp = newMax;
        boss.hp = newMax;
        boss.state = 'idle';
        boss.stateTimer = 0;
        boss.name = 'ДЕМОН ПЕПЛА';
        boss.moveSpeed = Math.round(132 * getDifficultyCfg().speedMult);
        boss.crossbowLoaded = false;
        boss.crossbowLeftLoaded = true;
        boss.crossbowRightLoaded = true;
        boss.crossbowLeftCd = 0;
        boss.crossbowRightCd = 0;
        boss.colossusTotemIndex = 0;
        boss.aiLabel = 'ДЕМОНИЧЕСКАЯ ФОРМА!';
        boss.aiLabelTone = 'danger';
        // «Второе дыхание» игрокам: +1 фляга (до 5) и +20% макс. ОЗ!
        for (const p of players) {
          if (p.state === 'dead') continue;
          p.potions = Math.min(5, p.potions + 1);
          const bonusHeal = Math.round(p.maxHp * 0.2);
          p.hp = Math.min(p.maxHp, p.hp + bonusHeal);
          emitText(p.x, p.y - 44, `ВТОРОЕ ДЫХАНИЕ! +1 ФЛЯГА, +${bonusHeal} ОЗ`, '#7fe0a0', 1.1);
        }
        emitFireRing(cs.x, cs.y, 240, 0.7, 'demon');
        emitCraterCircle(cs.x, cs.y, 145);
        emitDebris(cs.x, cs.y, 24, '#5a4e54', 120, 360, 5.5);
        emitShake(14, 0.55);
        emitSfx('fireHit');
        emitSfx('bossRoar');
        emitText(cs.x, cs.y - 68, 'ПЕРЕРОЖДЕНИЕ: ДЕМОН ПЕПЛА!', '#ff4d79', 1.5);
      }
    }
  } else if (cs.kind === 'red_demon') {
    if (Math.random() < 0.4) emitParticles(cs.x, cs.y, '#ff2a2a', 5, 45, 200, 0.25, 0.6, 4.4);
    if (!cs.transformed && cs.timer >= 5.2 && boss) {
      cs.transformed = true;
      boss.name = 'КРАСНЫЙ ДЕМОН ПЕПЛА';
      boss.radius = C.redDemonRadius;
      boss.colossusIntangible = true;
      boss.colossusBlasterPhaseTimer = C.blasterPhaseDuration; // 20 секунд Гастер-бластеров!
      boss.colossusBlasterSpawnCd = 0.6;
      boss.aiLabel = 'ОБСТРЕЛ ЧЕРЕПОВ (20с)!';
      boss.aiLabelTone = 'danger';
      emitFireRing(cs.x, cs.y, 250, 0.7, 'red_demon');
      emitImpactCrater(cs.x, cs.y, 135, 'fire');
      emitDebris(cs.x, cs.y, 24, '#5e4c48', 120, 360, 5.4);
      emitShake(14, 0.55);
      emitSfx('bossRoar');
      emitSfx('fireHit');
      emitText(cs.x, cs.y - 84, 'КРАСНЫЙ ДЕМОН ВОССТАЛ!', '#ff3838', 1.55);
    }
    if (cs.transformed && boss) {
      // Плавно отлетает ко входу (верхний центр арены)
      boss.x = lerp(boss.x, WORLD_W * 0.5, Math.min(1, dt * 2.5));
      boss.y = lerp(boss.y, TILE * 2.8, Math.min(1, dt * 2.5));
      cs.x = boss.x;
      cs.y = boss.y;
    }
  }

  if (cs.timer >= cs.duration) {
    colossusCutscene = null;
    return false;
  }
  return true;
}

function damageColossus(boss, rawDmg, attacker) {
  if (!boss || boss.archetype !== 'boss_knight' || boss.state === 'dead') return false;
  const C = window.BossCatalog.COLOSSUS;
  if (colossusCutscene || boss.state === 'collapsed' || boss.state === 'colossus_stage2_trans' || boss.colossusIntangible) {
    emitSfx('armorClank');
    emitText(boss.x, boss.y - 46, boss.state === 'colossus_stage2_trans' ? 'БАРЬЕР (НЕУЯЗВИМ)!' : 'НЕОСЯЗАЕМ!', '#ffd06b', 0.95);
    return true;
  }
  if (colossusTotems.length > 0) {
    emitSfx('armorClank');
    emitSparks(boss.x, boss.y, Math.random() * TAU, '#ff5c7c', 8, 180);
    emitText(boss.x, boss.y - 48, `СЛОМАЙТЕ ТОТЕМЫ (${colossusTotems.length})!`, '#ff6b8b', 1.0);
    return true;
  }

  // Броня уже учтена в вызывающем коде (с учётом пробития брони и магического огня)
  const dmg = Math.max(1, Math.round(rawDmg));
  const prevHp = boss.hp;
  boss.hp = Math.max(0, boss.hp - dmg);
  recordPlayerDamage(attacker, boss, prevHp - boss.hp);
  boss.hurtFlash = 0.24;
  emitText(boss.x, boss.y - 34, `-${dmg}`, '#e86868', 1.0);

  const st = boss.colossusStage || 1;
  // Этап 1 → 2 при ≤50% ХП (10с кат-сцена: красная броня + жёлтый меч +20%)
  if (st === 1 && boss.hp > 0 && boss.hp <= boss.maxHp * C.stage2HpRatio) {
    startColossusCutscene(boss, 'stage2');
    return true;
  }
  // Этап 2 → 3 при 0% ХП (13с кат-сцена с Чертёнком → Демон 100% ХП!)
  if (st <= 2 && boss.hp <= 0) {
    startColossusCutscene(boss, 'demon');
    return true;
  }
  // Этап 3 (Демон): каждые 20% ХП (80%, 60%, 40%) — 4 тотема!
  if (st === 3 && boss.hp > boss.maxHp * C.stage4HpRatio) {
    const idx = boss.colossusTotemIndex || 0;
    if (idx < C.totemThresholds.length && boss.hp <= boss.maxHp * C.totemThresholds[idx]) {
      boss.colossusTotemIndex = idx + 1;
      spawnColossusTotems(boss, 4);
    }
  }
  // Этап 3 → 4 при ≤30% ХП: 6 тотемов + 15 хаотичных чёрных шипов!
  if (st === 3 && boss.hp > 0 && boss.hp <= boss.maxHp * C.stage4HpRatio) {
    boss.colossusStage = 4;
    boss.colossusStage4TotemsBroken = 0;
    boss.colossusImpsSpawned = false;
    boss.colossusSpikeStormCd = 0.4;
    spawnColossusTotems(boss, 6);
    emitLog('30% ОЗ! 6 тотемов и шторм из 15 чёрных шипов по всей арене!', 'blood');
    return true;
  }
  // Этап 4 → 5 при ≤10% ХП: 10с кат-сцена → Большой Красный Демон + 20с Гастер-бластеры!
  if (st === 4 && boss.hp > 0 && boss.hp <= boss.maxHp * C.stage5HpRatio) {
    boss.hp = Math.max(1, Math.round(boss.maxHp * C.stage5HpRatio));
    startColossusCutscene(boss, 'red_demon');
    return true;
  }
  // Финальная смерть Красного Демона (Этап 5)
  if (st >= 5 && boss.hp <= 0) {
    clearColossusState();
    handleEntityDeath(boss, attacker);
  }
  return true;
}

function updateColossusHazards(dt) {
  const C = window.BossCatalog.COLOSSUS;
  const dmgScale = getDifficultyCfg().damageMult;

  for (const tot of colossusTotems) {
    tot.hurtFlash = Math.max(0, (tot.hurtFlash || 0) - dt);
  }

  // 1. Взрывы тотемов прямо под героем (уворот ТОЛЬКО кувырком!)
  for (let i = colossusTotemBlasts.length - 1; i >= 0; i--) {
    const tb = colossusTotemBlasts[i];
    tb.timer += dt;
    if (tb.timer >= tb.delay) {
      emitFireRing(tb.x, tb.y, tb.radius, 0.34, 'demon');
      emitImpactCrater(tb.x, tb.y, Math.min(62, tb.radius * 0.58), 'necro');
      emitDebris(tb.x, tb.y, 9, '#5e525c', 80, 220, 4.0);
      emitSfx('fireHit');
      emitShake(8, 0.22);
      emitParticles(tb.x, tb.y, '#ff3355', 24, 60, 240, 0.22, 0.5, 4.0);
      for (const p of players) {
        if (p.state === 'dead' || p.invulnTimer > 0) continue; // Кувырок (invulnTimer > 0) полностью спасает!
        if (dist(tb.x, tb.y, p.x, p.y) <= tb.radius + p.radius * 0.4) {
          if (isDevGodModeFor(p)) continue;
          let dmg = Math.max(10, Math.round(C.totemBlastDamage * dmgScale));
          if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          dmg = mitigateAltarHazardDamage(p, dmg);
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.28;
          stats.hitsTaken++;
          emitText(p.x, p.y - 34, `-${dmg} ВЗРЫВ ТОТЕМА!`, '#ff4d6d', 1.15);
          if (p.hp <= 0) handleEntityDeath(p, { x: tb.x, y: tb.y, isPlayer: false, name: 'Взрыв тотема' });
        }
      }
      colossusTotemBlasts.splice(i, 1);
    }
  }

  // 2. Чёрные шипы (15 хаотичных или точечных — чистый урон, без DoT)
  for (let i = colossusSpikes.length - 1; i >= 0; i--) {
    const sp = colossusSpikes[i];
    sp.timer += dt;
    if (sp.timer >= sp.delay) {
      emitParticles(sp.x, sp.y, '#221826', 14, 30, 160, 0.2, 0.45, 3.8);
      emitParticles(sp.x, sp.y, '#c42b4b', 8, 30, 140, 0.18, 0.4, 3.0);
      for (const p of players) {
        if (p.state === 'dead' || p.invulnTimer > 0) continue;
        if (dist(sp.x, sp.y, p.x, p.y) <= sp.radius + p.radius * 0.45) {
          if (isDevGodModeFor(p)) continue;
          let dmg = Math.max(8, Math.round(C.spikeDamage * dmgScale));
          if (p.blocking && p.state === 'idle') dmg = Math.max(5, Math.round(dmg * 0.4));
          else if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          dmg = mitigateAltarHazardDamage(p, dmg);
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.24;
          stats.hitsTaken++;
          emitSfx('hit');
          emitText(p.x, p.y - 30, `-${dmg} ШИП`, '#ff5c7c', 1.0);
          if (p.hp <= 0) handleEntityDeath(p, { x: sp.x, y: sp.y, isPlayer: false, name: 'Чёрные шипы' });
        }
      }
      colossusSpikes.splice(i, 1);
    }
  }

  // 3. Кольца пламени на 3с после раскрутки Колосса (накладывают Горение!)
  for (let i = colossusFireRings.length - 1; i >= 0; i--) {
    const fr = colossusFireRings[i];
    fr.life -= dt;
    if (fr.life <= 0) {
      colossusFireRings.splice(i, 1);
      continue;
    }
    for (const p of players) {
      if (p.state === 'dead' || p.invulnTimer > 0) continue;
      const d = dist(fr.x, fr.y, p.x, p.y);
      if (d <= fr.radius + p.radius * 0.3 && d >= fr.radius - 34) {
        applyBurn(p, { x: fr.x, y: fr.y, isPlayer: false, name: 'Кольцо пламени' }, 2.7);
      }
    }
  }

  // 4. Тёмные лучи сверху от Чёрта-чернокнижника
  for (let i = colossusDarkBeams.length - 1; i >= 0; i--) {
    const db = colossusDarkBeams[i];
    db.timer += dt;
    if (db.timer >= db.delay) {
      emitFireRing(db.x, db.y, db.radius, 0.28, 'demon');
      emitSfx('fireHit');
      emitParticles(db.x, db.y, '#c42b6b', 14, 30, 160, 0.2, 0.45, 3.4);
      for (const p of players) {
        if (p.state === 'dead' || p.invulnTimer > 0) continue;
        if (dist(db.x, db.y, p.x, p.y) <= db.radius + p.radius * 0.5) {
          if (isDevGodModeFor(p)) continue;
          let dmg = Math.max(6, Math.round(20 * dmgScale));
          if (p.blocking && p.state === 'idle') dmg = Math.max(4, Math.round(dmg * 0.35));
          else if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          dmg = mitigateAltarHazardDamage(p, dmg);
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.22;
          stats.hitsTaken++;
          emitText(p.x, p.y - 30, `-${dmg} ТЁМНЫЙ ЛУЧ`, '#ff5c94', 1.0);
          if (p.hp <= 0) handleEntityDeath(p, { x: db.x, y: db.y, isPlayer: false, name: 'Чёрт-чернокнижник' });
        }
      }
      colossusDarkBeams.splice(i, 1);
    }
  }

  // 5. Гастер-бластеры (черепа с лазерными лучами, как у Санса в Undertale!)
  for (let i = colossusBlasters.length - 1; i >= 0; i--) {
    const bl = colossusBlasters[i];
    bl.timer += dt;
    if (!bl.fired && bl.timer >= bl.chargeTime) {
      bl.fired = true;
      emitSfx('fireHit');
      emitShake(6, 0.16);
    }
    if (bl.fired && bl.timer < bl.chargeTime + bl.fireTime) {
      // Проверка попадания луча по игрокам (расстояние от точки до луча)
      const dx = Math.cos(bl.angle);
      const dy = Math.sin(bl.angle);
      for (const p of players) {
        if (p.state === 'dead' || p.invulnTimer > 0 || bl.hitIds.has(p.id)) continue;
        const relX = p.x - bl.x;
        const relY = p.y - bl.y;
        const proj = relX * dx + relY * dy;
        if (proj < 0) continue;
        const perp = Math.abs(relX * -dy + relY * dx);
        if (perp <= bl.width * 0.5 + p.radius * 0.55) {
          bl.hitIds.add(p.id);
          if (isDevGodModeFor(p)) continue;
          let dmg = Math.max(10, Math.round(C.blasterDamage * dmgScale));
          if (p.blocking && p.state === 'idle') dmg = Math.max(6, Math.round(dmg * 0.45));
          else if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          dmg = mitigateAltarHazardDamage(p, dmg);
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.28;
          stats.hitsTaken++;
          emitText(p.x, p.y - 34, `-${dmg} ЛУЧ!`, '#ff4757', 1.15);
          if (p.hp <= 0) handleEntityDeath(p, { x: bl.x, y: bl.y, isPlayer: false, name: 'Череп-бластер' });
        }
      }
    }
    if (bl.timer >= bl.chargeTime + bl.fireTime) {
      colossusBlasters.splice(i, 1);
    }
  }
}

function spawnGasterBlasterWave(count, speedFactor) {
  const C = window.BossCatalog.COLOSSUS;
  const aliveP = players.filter((p) => p.state !== 'dead');
  for (let i = 0; i < count; i++) {
    const tgt = aliveP[i % Math.max(1, aliveP.length)] || players[0];
    const side = Math.floor(Math.random() * 4);
    let bx, by;
    if (side === 0) {
      bx = TILE * 2 + Math.random() * (WORLD_W - TILE * 4);
      by = TILE * 1.8;
    } else if (side === 1) {
      bx = TILE * 2 + Math.random() * (WORLD_W - TILE * 4);
      by = WORLD_H - TILE * 1.8;
    } else if (side === 2) {
      bx = TILE * 1.8;
      by = TILE * 2 + Math.random() * (WORLD_H - TILE * 4);
    } else {
      bx = WORLD_W - TILE * 1.8;
      by = TILE * 2 + Math.random() * (WORLD_H - TILE * 4);
    }
    const ang = tgt ? Math.atan2(tgt.y - by, tgt.x - bx) + (Math.random() - 0.5) * 0.14 : PI * 0.5;
    cBlsSeqId++;
    colossusBlasters.push({
      id: `bl_${cBlsSeqId}`,
      x: bx,
      y: by,
      angle: ang,
      timer: 0,
      chargeTime: clamp(1.15 - speedFactor * 0.42, 0.62, 1.15),
      fireTime: 0.46,
      width: C.blasterBeamWidth,
      fired: false,
      hitIds: new Set()
    });
  }
  emitSfx('swingHeavy');
}

function updateImpCasterAi(e, dt, target, d, angleToTarget) {
  e.impBeamCd = Math.max(0, (e.impBeamCd || 0) - dt);
  e.angle = rotateToward(e.angle, angleToTarget, 6 * dt);
  if (e.impBeamCd <= 0 && target && target.state !== 'dead') {
    e.impBeamCd = 2.9 + Math.random() * 0.7;
    colossusDarkBeams.push({
      x: target.x,
      y: target.y,
      radius: 52,
      timer: 0,
      delay: 0.88
    });
    emitSfx('fireball');
    e.aiLabel = 'ТЁМНЫЙ ЛУЧ!';
    e.aiLabelTone = 'danger';
  } else {
    e.aiLabel = 'КОЛДУЕТ';
    e.aiLabelTone = 'warn';
  }
  const toX = Math.cos(angleToTarget);
  const toY = Math.sin(angleToTarget);
  const radial = d < 220 ? -0.9 : d > 360 ? 0.6 : 0;
  if (e.strafeSwitchTimer <= 0) {
    e.strafeDir *= -1;
    e.strafeSwitchTimer = 1.3 + Math.random() * 1.0;
  }
  const steered = computeSteeredVelocity(e.x, e.y, toX * radial - toY * e.strafeDir * 0.8, toY * radial + toX * e.strafeDir * 0.8, e.moveSpeed, e.id, e.strafeDir, e.radius);
  e.vx = lerp(e.vx, steered.vx, 7 * dt);
  e.vy = lerp(e.vy, steered.vy, 7 * dt);
  if (Math.hypot(e.vx, e.vy) > 12) e.stepPhase += dt * 6;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}

function isColossusFrontShieldBlocking(boss, sourceX, sourceY) {
  if (!boss || boss.archetype !== 'boss_knight' || boss.state === 'dead') return false;
  if ((boss.colossusStage || 1) > 2) return false;
  if ((boss.colossusShieldTimer || 0) <= 0) return false;
  const angToSrc = Math.atan2(sourceY - boss.y, sourceX - boss.x);
  const halfArc = (window.BossCatalog && window.BossCatalog.COLOSSUS && window.BossCatalog.COLOSSUS.shieldArcHalf) || 1.31;
  return Math.abs(angleDiff(boss.angle, angToSrc)) <= halfArc;
}

function recordColossusRangedHit(boss) {
  if (!boss || boss.archetype !== 'boss_knight' || (boss.colossusStage || 1) > 2) return;
  if (!Array.isArray(boss.colossusRangedHitTimes)) boss.colossusRangedHitTimes = [];
  boss.colossusRangedHitTimes.push(gameTime);
}

function updateColossusAi(e, dt, target, d, angleToTarget, los) {
  const C = window.BossCatalog.COLOSSUS;
  const dmgScale = getDifficultyCfg().damageMult;
  const st = e.colossusStage || 1;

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
      emitDebris(e.x, e.y, 18, '#6e645b', 95, 290, 5.0);
      emitShake(11, 0.38);
      emitSfx('fireHit');
      emitSfx('bossRoar');
      emitText(e.x, e.y - 58, 'МЕЧ ПЛАМЕНИ ПРОБУЖДЁН!', '#ffd052', 1.35);
    }
    return;
  }

  // ЭТАП 5: 20-секундная фаза Гастер-бластеров (Красный Демон неосязаем у входа!)
  if (st === 5 && (e.colossusBlasterPhaseTimer || 0) > 0) {
    e.colossusBlasterPhaseTimer = Math.max(0, e.colossusBlasterPhaseTimer - dt);
    e.colossusBlasterSpawnCd = Math.max(0, (e.colossusBlasterSpawnCd || 0) - dt);
    e.vx = 0;
    e.vy = 0;
    e.angle = PI * 0.5;
    const elapsed = C.blasterPhaseDuration - e.colossusBlasterPhaseTimer;
    const progress = clamp(elapsed / C.blasterPhaseDuration, 0, 1); // 0..1 за 20с
    // Нарастание от 1 → 2 → 3 → 4 → 5 → 6 черепов одновременно!
    const waveCount = Math.min(6, 1 + Math.floor(progress * 5.6));
    e.aiLabel = `ЧЕРЕПА-БЛАСТЕРЫ (${Math.ceil(e.colossusBlasterPhaseTimer)}с)`;
    e.aiLabelTone = 'danger';
    if (e.colossusBlasterSpawnCd <= 0) {
      spawnGasterBlasterWave(waveCount, progress);
      e.colossusBlasterSpawnCd = clamp(2.1 - progress * 0.75, 1.25, 2.1);
    }
    if (e.colossusBlasterPhaseTimer <= 0) {
      e.colossusIntangible = false;
      e.state = 'idle';
      e.stateTimer = 0;
      e.moveSpeed = Math.round(108 * getDifficultyCfg().speedMult);
      emitShake(10, 0.35);
      emitSfx('bossRoar');
      emitText(e.x, e.y - 68, 'ДОБЕЙТЕ КРАСНОГО ДЕМОНА!', '#ff5252', 1.4);
      emitLog('Обстрел черепов окончен! Красный Демон спускается на арену с 10% ОЗ — берегитесь его ударов с задержкой!', 'gold');
    }
    return;
  }

  // ЭТАП 4 (30% ХП): 15 хаотичных чёрных шипов, пока не сломано 3 тотема; после 3 тотемов — точечные шипы по КД
  if (st === 4) {
    if (colossusTotems.length > 0 && (e.colossusStage4TotemsBroken || 0) < 3) {
      e.colossusSpikeStormCd = Math.max(0, (e.colossusSpikeStormCd || 0) - dt);
      if (e.colossusSpikeStormCd <= 0 && colossusSpikes.length < C.spikeStormCount) {
        const toAdd = Math.min(5, C.spikeStormCount - colossusSpikes.length);
        for (let k = 0; k < toAdd; k++) {
          colossusSpikes.push({
            x: TILE * 2.2 + Math.random() * (WORLD_W - TILE * 4.4),
            y: TILE * 2.2 + Math.random() * (WORLD_H - TILE * 4.4),
            radius: C.spikeRadius,
            timer: 0,
            delay: C.spikeDelay
          });
        }
        e.colossusSpikeStormCd = 0.75;
      }
    } else if (e.colossusImpsSpawned) {
      e.colossusTargetedSpikeCd = Math.max(0, (e.colossusTargetedSpikeCd || 0) - dt);
      if (e.colossusTargetedSpikeCd <= 0 && target && target.state !== 'dead') {
        e.colossusTargetedSpikeCd = C.targetedSpikeCooldown;
        colossusSpikes.push({
          x: target.x,
          y: target.y,
          radius: C.spikeRadius,
          timer: 0,
          delay: C.spikeDelay
        });
      }
    }
  }

  // Независимая перезарядка двух маленьких боковых арбалетов Демона (стреляют в разное время!)
  if (st === 3 || st === 4) {
    if (!e.crossbowLeftLoaded) {
      e.crossbowLeftCd = Math.max(0, (e.crossbowLeftCd || 0) - dt);
      if (e.crossbowLeftCd <= 0) {
        e.crossbowLeftLoaded = true;
        emitParticles(e.x, e.y, '#ff5c8a', 6, 20, 80, 0.18, 0.35, 2.8);
      }
    }
    if (!e.crossbowRightLoaded) {
      e.crossbowRightCd = Math.max(0, (e.crossbowRightCd || 0) - dt);
      if (e.crossbowRightCd <= 0) {
        e.crossbowRightLoaded = true;
        emitParticles(e.x, e.y, '#ff5c8a', 6, 20, 80, 0.18, 0.35, 2.8);
      }
    }
  }

  // Пауза между 1-м и 2-м ударом парных мечей (0.38с — читаемое окно для уворота/блока!)
  if (e.colossusDualSecondPending) {
    e.colossusDualGapTimer -= dt;
    e.angle = rotateToward(e.angle, angleToTarget, 8 * dt);
    e.vx *= Math.pow(0.08, dt);
    e.vy *= Math.pow(0.08, dt);
    if (e.colossusDualGapTimer <= 0) {
      e.colossusDualSecondPending = false;
      e.swingDir = e.swingDir === 1 ? -1 : 1;
      e.state = 'windup';
      e.stateTimer = 0;
      e.stateDuration = 0.32;
      e.attackType = 'demon_dual_2';
      e.attackReach = 126;
      e.attackArc = 2.05;
      e.attackDamage = Math.round(30 * dmgScale);
      e.attackOriginAngle = angleToTarget;
      e.aiLabel = 'ВТОРОЙ МЕЧ!';
      e.aiLabelTone = 'danger';
      emitSfx('swing');
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    resolveCircleRects(e);
    return;
  }

  // Тикаем КД и таймеры фронтального щита и бокового уклонения (ТОЛЬКО на Фазах 1–2)
  if (st <= 2) {
    e.colossusShieldCd = Math.max(0, (e.colossusShieldCd || 0) - dt);
    e.colossusDodgeCd = Math.max(0, (e.colossusDodgeCd || 0) - dt);
    e.colossusDefenseGap = Math.max(0, (e.colossusDefenseGap || 0) - dt);
    if ((e.colossusShieldTimer || 0) > 0) {
      e.colossusShieldTimer = Math.max(0, e.colossusShieldTimer - dt);
    }
    if (Array.isArray(e.colossusRangedHitTimes) && e.colossusRangedHitTimes.length > 0) {
      const win = C.shieldRangedWindow || 3.5;
      e.colossusRangedHitTimes = e.colossusRangedHitTimes.filter((ts) => gameTime - ts <= win);
    }
  } else {
    e.colossusShieldTimer = 0;
  }

  e.stateTimer += dt;
  if (e.state === 'colossus_dodge_windup') {
    e.vx *= Math.pow(0.05, dt);
    e.vy *= Math.pow(0.05, dt);
    e.angle = rotateToward(e.angle, angleToTarget, 6.0 * dt);
    e.aiLabel = 'РЫВОК В СТОРОНУ!';
    e.aiLabelTone = 'warn';
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'colossus_dodge';
      e.stateTimer = 0;
      e.stateDuration = C.dodgeDuration || 0.32;
      emitSfx('dodge');
      emitParticles(e.x, e.y + 8, st === 2 ? '#ff8438' : '#8c8882', 12, 35, 135, 0.2, 0.45, 3.8);
    }
  } else if (e.state === 'colossus_dodge') {
    const dur = Math.max(0.05, e.stateDuration || 0.32);
    const p = clamp(e.stateTimer / dur, 0, 1);
    const avgSpd = (C.dodgeDistance || 125) / dur;
    const spd = avgSpd * (1.28 - 0.56 * p);
    e.vx = Math.cos(e.colossusDodgeAngle || angleToTarget) * spd;
    e.vy = Math.sin(e.colossusDodgeAngle || angleToTarget) * spd;
    e.angle = rotateToward(e.angle, angleToTarget, 6.5 * dt);
    e.aiLabel = 'УКЛОНЕНИЕ!';
    e.aiLabelTone = 'warn';
    e.stepPhase += dt * 12;
    if (Math.random() < 18 * dt) {
      particles.push({
        x: e.x + (Math.random() - 0.5) * 18,
        y: e.y + 8 + (Math.random() - 0.5) * 10,
        vx: -e.vx * 0.14 + (Math.random() - 0.5) * 28,
        vy: -e.vy * 0.14 + (Math.random() - 0.5) * 28,
        life: 0.22,
        maxLife: 0.22,
        color: st === 2 ? '#ff8c38' : '#8b8e96',
        size: 3.4
      });
    }
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      e.decisionCooldown = 0.22;
    }
  } else if (e.state === 'windup') {
    e.vx *= Math.pow(0.06, dt);
    e.vy *= Math.pow(0.06, dt);
    e.angle = rotateToward(e.angle, angleToTarget, (e.attackType === 'red_demon_delay' ? 3.2 : 4.5) * dt);
    e.attackOriginAngle = e.angle;

    if (e.stateTimer >= e.stateDuration) {
      if (e.attackType === 'red_demon_delay') {
        // Удар руками Большого Красного Демона после Elden Ring задержки (delay) + Горение!
        emitFireRing(e.x, e.y, C.redDemonSlamRadius, 0.4, 'red_demon');
        emitImpactCrater(e.x, e.y, 102, 'fire');
        emitDebris(e.x, e.y, 18, '#61524e', 100, 310, 5.2);
        emitSfx('fireHit');
        emitSfx('guardBreak');
        emitShake(12, 0.32);
        emitParticles(e.x, e.y, '#ff4524', 28, 60, 260, 0.25, 0.6, 4.6);
        for (const p of players) {
          if (p.state === 'dead' || p.invulnTimer > 0) continue;
          const pd = dist(e.x, e.y, p.x, p.y);
          if (pd <= C.redDemonSlamRadius + p.radius * 0.5) {
            const pa = pd > 1 ? Math.atan2(p.y - e.y, p.x - e.x) : angleToTarget;
            p.vx += Math.cos(pa) * 320;
            p.vy += Math.sin(pa) * 320;
            if (isDevGodModeFor(p)) continue;
            let dmg = Math.max(14, Math.round(C.redDemonSlamDamage * dmgScale));
            if (p.blocking && p.state === 'idle') dmg = Math.max(8, Math.round(dmg * 0.35));
            else {
              if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
              applyBurn(p, e, 2.7);
            }
            p.hp = Math.max(0, p.hp - dmg);
            p.hurtFlash = 0.3;
            stats.hitsTaken++;
            emitText(p.x, p.y - 38, `-${dmg} УДАР ДЕМОНА!`, '#ff5238', 1.2);
            if (p.hp <= 0) handleEntityDeath(p, e);
          }
        }
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.72;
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
            const mwHit = findBlockingMagmaWall(e, e.x, e.y, p.x, p.y, 4);
            if (mwHit) {
              emitMagmaWallMeleeBlock(e, mwHit, angP);
              continue;
            }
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
        const isDemon = st >= 3;
        let sideSign = 0;
        if (isDemon) {
          // Стреляем ТОЛЬКО одним заряженным боковым арбалетом, второй остаётся заряжен на потом!
          if (e.crossbowLeftLoaded) {
            e.crossbowLeftLoaded = false;
            e.crossbowLeftCd = 5.4;
            sideSign = -1;
          } else if (e.crossbowRightLoaded) {
            e.crossbowRightLoaded = false;
            e.crossbowRightCd = 5.4;
            sideSign = 1;
          }
        }
        const perp = e.attackOriginAngle + PI * 0.5;
        const sx = e.x + Math.cos(e.attackOriginAngle) * (e.radius + 12) + Math.cos(perp) * sideSign * 22;
        const sy = e.y + Math.sin(e.attackOriginAngle) * (e.radius + 12) + Math.sin(perp) * sideSign * 22;
        spawnProjectile(e, isDemon ? 'demon_bolt' : 'bolt', sx, sy, e.attackOriginAngle, Math.round((isDemon ? 28 : 30) * dmgScale), 720, 7);
        e.crossbowCooldown = isDemon ? 2.6 : 4.2;
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.34;
      } else if (e.attackType === 'boss_slam') {
        const slamDmg = Number.isFinite(e.attackDamage) && e.attackDamage > 0
          ? e.attackDamage
          : Math.round(C.slamDamage * dmgScale);
        spawnGroundWave(e, e.attackOriginAngle, slamDmg);
        e.slamCooldown = C.slamCooldown;
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.52;
      } else {
        // Мечи / раскрутка / парные мечи
        e.state = 'active';
        e.stateTimer = 0;
        e.stateDuration = 0.14;
        e.hitConnected = false;
        e.hitTargets.clear();
        const lunge = e.attackType === 'boss_spin' ? 65 : 185;
        e.vx = Math.cos(e.attackOriginAngle) * lunge;
        e.vy = Math.sin(e.attackOriginAngle) * lunge;
        const col = st >= 3 ? 'rgba(255, 68, 108, 0.9)' : st === 2 ? 'rgba(255, 224, 96, 0.9)' : 'rgba(226, 214, 198, 0.85)';
        emitSlash(e.x, e.y, e.attackOriginAngle, e.attackArc, e.swingDir, e.attackReach, col, 0.26);
        emitSfx(e.attackType === 'boss_spin' || e.attackType === 'heavy' ? 'swingHeavy' : 'swing');
        // Начиная со 2-го этапа (50% ХП) раскрутка оставляет кольцо пламени на 3с!
        if (e.attackType === 'boss_spin' && st >= 2) {
          const ringTheme = st >= 5 ? 'red_demon' : st >= 3 ? 'demon' : 'flame';
          colossusFireRings.push({ x: e.x, y: e.y, radius: C.spinFireRingRadius, life: C.spinFireRingDuration, maxLife: C.spinFireRingDuration, theme: ringTheme });
          emitParticles(e.x, e.y, ringTheme === 'demon' ? '#ff4d8c' : ringTheme === 'red_demon' ? '#ff3858' : '#ff6824', 22, 40, 180, 0.25, 0.6, 3.8);
        }
      }
    }
  } else if (e.state === 'active') {
    e.vx *= Math.pow(0.08, dt);
    e.vy *= Math.pow(0.08, dt);
    for (const p of players) {
      const prevHp = p.hp;
      checkMeleeHit(e, p);
      // Парные мечи (Этап 4 после 6 тотемов): непроблокированный удар накладывает красное Горение!
      if (e.colossusDualSwords && p.hp < prevHp && !(p.blocking && p.state === 'idle')) {
        applyBurn(p, e, 2.7);
      }
    }
    if (e.stateTimer >= e.stateDuration) {
      // Паттерн Демона: промахнулся мечом -> если заряжен хотя бы один боковой арбалет, сразу вскидывает его (0.38с телеграф, можно увернуться!)
      if ((st === 3 || st === 4) && !e.hitConnected && (e.crossbowLeftLoaded || e.crossbowRightLoaded) && los && e.attackType !== 'demon_dual_1') {
        e.state = 'windup';
        e.stateTimer = 0;
        e.stateDuration = 0.38;
        e.attackType = 'boss_crossbow_fire';
        e.attackOriginAngle = angleToTarget;
        e.aiLabel = 'ВЫСТРЕЛ ПОСЛЕ ПРОМАХА!';
        e.aiLabelTone = 'danger';
        emitSfx('bow');
        emitText(e.x, e.y - 46, 'БОКОВОЙ АРБАЛЕТ!', '#ff6b9e', 0.95);
      } else if (e.attackType === 'demon_dual_1') {
        // Запускаем читаемую паузу 0.38с перед вторым мечом!
        e.colossusDualSecondPending = true;
        e.colossusDualGapTimer = C.dualComboGap;
        e.state = 'idle';
        e.stateTimer = 0;
      } else {
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = e.colossusDualSwords ? 0.36 : 0.48;
      }
    }
  } else if (e.state === 'recovery' || e.state === 'stagger') {
    e.vx *= Math.pow(0.04, dt);
    e.vy *= Math.pow(0.04, dt);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      e.decisionCooldown = e.colossusDualSwords ? 0.22 : 0.32;
    }
  } else if (e.state === 'idle') {
    const idleTurnRate = st <= 2 && (e.colossusShieldTimer || 0) > 0 ? 2.1 : e.colossusDualSwords ? 7.0 : 5.2;
    e.angle = rotateToward(e.angle, angleToTarget, idleTurnRate * dt);
    const colossusMagmaBlock = findBlockingMagmaWall(e, e.x, e.y, target.x, target.y, 6);

    if (st === 5) {
      // Финал: Большой Красный Демон — 3 атаки с Elden Ring-задержкой (удар об землю, размах рукой, колющий выпад!) + Горение
      if (e.decisionCooldown <= 0 && d <= 210) {
        const roll = Math.random();
        e.swingDir = e.swingDir === 1 ? -1 : 1;
        e.state = 'windup';
        e.stateTimer = 0;
        e.attackOriginAngle = angleToTarget;
        if (d > 142 || (roll < 0.36 && d > 90)) {
          // Колющий выпад рукой (как у копья!)
          e.stateDuration = 0.72;
          e.attackType = 'red_demon_thrust';
          e.attackReach = 218;
          e.attackArc = 0.9;
          e.aiLabel = 'КОЛЮЩИЙ ВЫПАД ДЕМОНА!';
          e.aiLabelTone = 'danger';
        } else if (roll < 0.68) {
          // Удар рукой с размаху
          e.stateDuration = 0.78;
          e.attackType = 'red_demon_sweep';
          e.attackReach = 168;
          e.attackArc = 2.4;
          e.aiLabel = 'РАЗМАХ РУКОЙ (ЗАДЕРЖКА)!';
          e.aiLabelTone = 'danger';
        } else {
          // Удар двумя руками об землю с Elden Ring задержкой (delay)
          e.stateDuration = C.redDemonDelayWindup;
          e.attackType = 'red_demon_delay';
          e.attackReach = C.redDemonSlamRadius;
          e.attackArc = TAU;
          e.aiLabel = 'УДАР ОБ ЗЕМЛЮ (ЗАДЕРЖКА)...';
          e.aiLabelTone = 'danger';
        }
        emitSfx('swingHeavy');
      } else {
        e.aiLabel = 'КРАСНЫЙ ДЕМОН НАСТУПАЕТ';
        e.aiLabelTone = 'danger';
        const steered = computeSteeredVelocity(e.x, e.y, Math.cos(angleToTarget), Math.sin(angleToTarget), e.moveSpeed, e.id, 1, e.radius);
        e.vx = lerp(e.vx, steered.vx, 7 * dt);
        e.vy = lerp(e.vy, steered.vy, 7 * dt);
        if (Math.hypot(e.vx, e.vy) > 15) e.stepPhase += dt * 5.5;
      }
    } else {
      // Этапы 1–4: Колосс и Демон
      if (st <= 2 && (e.colossusShieldTimer || 0) > 0) {
        // Во время фронтального щита Колосс медленнее поворачивается (можно обойти в фланг/спину!) и теснит врага
        let moveDirX = Math.cos(angleToTarget);
        let moveDirY = Math.sin(angleToTarget);
        if (colossusMagmaBlock) {
          const bypass = computeMagmaBypassTarget(e, target, colossusMagmaBlock.wall);
          moveDirX = bypass.x - e.x;
          moveDirY = bypass.y - e.y;
        }
        e.aiLabel = st === 2 ? 'ПЕПЕЛЬНЫЙ ЩИТ!' : 'ЖЕЛЕЗНЫЙ ЩИТ!';
        e.aiLabelTone = 'warn';
        const steered = computeSteeredVelocity(e.x, e.y, moveDirX, moveDirY, e.moveSpeed * 0.72, e.id, 1, e.radius);
        e.vx = lerp(e.vx, steered.vx, 7 * dt);
        e.vy = lerp(e.vy, steered.vy, 7 * dt);
        if (Math.hypot(e.vx, e.vy) > 15) e.stepPhase += dt * 4.8;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        resolveCircleRects(e);
        return;
      }

      // Тактические скиллы Фаз 1–2 против безнаказанного расстрела с дистанции
      if (st <= 2 && (e.colossusDefenseGap || 0) <= 0) {
        const threatPr = findIncomingThreatProjectile(e);
        const targetHero = target && target.isPlayer ? window.HeroCatalog.getHero(target.heroClass) : null;
        const rangedAiming = !!(targetHero && targetHero.isRanged && d > (C.dodgeTriggerDist || 190) && target.state === 'windup');

        if ((e.colossusDodgeCd || 0) <= 0 && (threatPr || rangedAiming)) {
          let side = Math.random() < 0.5 ? -1 : 1;
          const tryAng1 = normalizeAngle(angleToTarget + side * 0.92);
          const tryAng2 = normalizeAngle(angleToTarget - side * 0.92);
          let chosenAng = tryAng1;
          if (typeof isBypassPointFree === 'function') {
            const ok1 = isBypassPointFree(e.x + Math.cos(tryAng1) * 95, e.y + Math.sin(tryAng1) * 95, e.radius);
            const ok2 = isBypassPointFree(e.x + Math.cos(tryAng2) * 95, e.y + Math.sin(tryAng2) * 95, e.radius);
            if (!ok1 && ok2) {
              side = -side;
              chosenAng = tryAng2;
            }
          }
          e.state = 'colossus_dodge_windup';
          e.stateTimer = 0;
          e.stateDuration = C.dodgeTelegraph || 0.18;
          e.colossusDodgeAngle = chosenAng;
          e.colossusDodgeDir = side;
          e.colossusDodgeCd = C.dodgeCooldown || 8.0;
          e.colossusDefenseGap = C.defenseGlobalGap || 2.5;
          e.aiLabel = 'РЫВОК В СТОРОНУ!';
          e.aiLabelTone = 'warn';
          emitText(e.x, e.y - 46, 'УКЛОНЕНИЕ!', st === 2 ? '#ffb85c' : '#c8d6e6', 0.98);
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          resolveCircleRects(e);
          return;
        }

        const rangedHits = (e.colossusRangedHitTimes || []).length;
        const targetAttackingFar =
          d > (C.shieldTriggerDist || 240) &&
          (target.state === 'windup' || target.state === 'active' || target.state === 'charging');
        if ((e.colossusShieldCd || 0) <= 0 && (rangedHits >= (C.shieldRangedHitsTrigger || 2) || targetAttackingFar)) {
          e.colossusShieldTimer = C.shieldDuration || 2.2;
          e.colossusShieldCd = C.shieldCooldown || 9.5;
          e.colossusDefenseGap = C.defenseGlobalGap || 2.5;
          e.colossusRangedHitTimes = [];
          e.aiLabel = st === 2 ? 'ПЕПЕЛЬНЫЙ ЩИТ!' : 'ЖЕЛЕЗНЫЙ ЩИТ!';
          e.aiLabelTone = 'warn';
          emitSfx('block');
          emitParticles(
            e.x + Math.cos(e.angle) * 28,
            e.y + Math.sin(e.angle) * 28,
            st === 2 ? '#ff8833' : '#b8c8dc',
            14,
            30,
            140,
            0.2,
            0.45,
            3.4
          );
          emitText(e.x, e.y - 48, st === 2 ? 'ПЕПЕЛЬНЫЙ ЩИТ!' : 'ЖЕЛЕЗНЫЙ ЩИТ!', st === 2 ? '#ff9d42' : '#c8d8eb', 1.05);
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          resolveCircleRects(e);
          return;
        }
      }

      const swordReach = st >= 2 ? 132 : 112;
      const canFireCrossbow = st >= 3 ? (e.crossbowLeftLoaded || e.crossbowRightLoaded) && (e.crossbowCooldown || 0) <= 0 : st === 2 && (e.crossbowCooldown || 0) <= 0;
      if (e.decisionCooldown <= 0 && canFireCrossbow && los && d >= 185 && d <= 480) {
        e.state = 'windup';
        e.stateTimer = 0;
        e.stateDuration = 0.44;
        e.attackType = 'boss_crossbow_fire';
        e.attackOriginAngle = angleToTarget;
        e.aiLabel = st >= 3 ? 'БОКОВОЙ АРБАЛЕТ!' : 'АРБАЛЕТ (ПАРАЛИЧ)!';
        e.aiLabelTone = 'danger';
        emitSfx('bow');
      } else if (e.decisionCooldown <= 0 && st >= 2 && (e.slamCooldown || 0) <= 0 && d >= 110 && d <= 360) {
        e.state = 'windup';
        e.stateTimer = 0;
        e.stateDuration = 0.62;
        e.attackType = 'boss_slam';
        e.attackReach = C.slamRange;
        e.attackDamage = Math.round(C.slamDamage * dmgScale);
        e.attackOriginAngle = angleToTarget;
        e.aiLabel = 'РАСКОЛ ЗЕМЛИ!';
        e.aiLabelTone = 'danger';
        emitSfx('swingHeavy');
      } else if (e.decisionCooldown <= 0 && !colossusMagmaBlock && d <= swordReach + 12) {
        const roll = Math.random();
        e.swingDir = e.swingDir === 1 ? -1 : 1;
        if (e.colossusDualSwords && roll < 0.55) {
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.32;
          e.attackType = 'demon_dual_1';
          e.attackReach = 126;
          e.attackArc = 2.0;
          e.attackDamage = Math.round(28 * dmgScale);
          e.attackOriginAngle = angleToTarget;
          e.aiLabel = 'ДВОЙНОЙ УДАР!';
          e.aiLabelTone = 'danger';
        } else if (roll < 0.34 && (e.spinCooldown || 0) <= 0) {
          e.spinCooldown = 4.6;
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.62;
          e.attackType = 'boss_spin';
          e.attackReach = st >= 2 ? 124 : 114;
          e.attackArc = TAU;
          e.attackDamage = Math.round(36 * dmgScale);
          e.attackOriginAngle = angleToTarget;
          e.aiLabel = st >= 2 ? 'ОГНЕННАЯ РАСКРУТКА!' : 'РАСКРУТКА 360°!';
          e.aiLabelTone = 'danger';
        } else {
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = roll < 0.7 ? 0.42 : 0.64;
          e.attackType = roll < 0.7 ? 'light' : 'heavy';
          e.attackReach = swordReach;
          e.attackArc = 2.05;
          e.attackDamage = Math.round((roll < 0.7 ? 34 : 44) * dmgScale);
          e.attackOriginAngle = angleToTarget;
          e.aiLabel = roll < 0.7 ? 'УДАР МЕЧОМ' : 'ТЯЖЁЛЫЙ УДАР!';
          e.aiLabelTone = roll < 0.7 ? 'warn' : 'danger';
        }
      } else {
        let moveDirX = Math.cos(angleToTarget);
        let moveDirY = Math.sin(angleToTarget);
        if (colossusMagmaBlock) {
          const bypass = computeMagmaBypassTarget(e, target, colossusMagmaBlock.wall);
          moveDirX = bypass.x - e.x;
          moveDirY = bypass.y - e.y;
          e.aiLabel = 'ОБХОДИТ МАГМУ';
          e.aiLabelTone = 'warn';
        } else {
          e.aiLabel = colossusTotems.length > 0 ? 'В БАРЬЕРЕ ТОТЕМОВ' : st >= 3 ? 'ДЕМОН НАСТУПАЕТ' : 'НАТИСК КОЛОССА';
          e.aiLabelTone = st >= 2 ? 'danger' : 'warn';
        }
        const steered = computeSteeredVelocity(e.x, e.y, moveDirX, moveDirY, e.moveSpeed, e.id, 1, e.radius);
        e.vx = lerp(e.vx, steered.vx, 7 * dt);
        e.vy = lerp(e.vy, steered.vy, 7 * dt);
        if (Math.hypot(e.vx, e.vy) > 15) e.stepPhase += dt * 6;
      }
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}

