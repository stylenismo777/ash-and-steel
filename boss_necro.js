'use strict';
// МИНИ-БОСС: НЕКРОМАНТ ПЕПЛА И КОСТЯНОЙ ГОЛЕМ

// ============================================================================
// МИНИ-БОСС НЕКРОМАНТ ПЕПЛА (3 ФАЗЫ, КАТ-СЦЕНА, ПОДЗЕМНЫЕ ШИПЫ, КОСТЯНОЙ ГОЛЕМ)
// ============================================================================
function teleportNecroFarFrom(necro, attacker) {
  const ax = attacker ? attacker.x : WORLD_W * 0.5;
  const ay = attacker ? attacker.y : WORLD_H * 0.5;
  const candidates = [
    { x: TILE * 3.2, y: TILE * 3.2 },
    { x: WORLD_W - TILE * 3.2, y: TILE * 3.2 },
    { x: TILE * 3.2, y: WORLD_H - TILE * 3.2 },
    { x: WORLD_W - TILE * 3.2, y: WORLD_H - TILE * 3.2 },
    { x: WORLD_W * 0.5, y: TILE * 3.0 },
    { x: WORLD_W * 0.5, y: WORLD_H - TILE * 3.0 }
  ];
  let best = candidates[0];
  let bestD = -1;
  for (const c of candidates) {
    const d = dist(c.x, c.y, ax, ay);
    if (d > bestD) {
      bestD = d;
      best = c;
    }
  }
  emitParticles(necro.x, necro.y, '#b46eff', 18, 40, 180, 0.25, 0.5, 3.8);
  necro.x = best.x;
  necro.y = best.y;
  necro.vx = 0;
  necro.vy = 0;
  resolveCircleRects(necro);
  emitParticles(necro.x, necro.y, '#e2b3ff', 20, 40, 180, 0.25, 0.55, 4.0);
  emitSfx('dodge');
}

function startNecroPhase3Cutscene(necro) {
  const N = window.BossCatalog.NECROMANCER;
  necro.necroPhase = 3;
  necro.necroShieldInvuln = true;
  necro.necroShieldHp = 9999;
  necro.necroShieldMax = 9999;
  necro.necroShieldTimer = N.phase3ShieldDuration;
  necro.necroHitsLeft = N.phase3HitsRequired;
  necro.necroSkullCd = 2.0;
  necro.state = 'idle';
  necro.vx = 0;
  necro.vy = 0;
  necro.aiLabel = 'РИТУАЛ ПРИЗЫВА!';
  necro.aiLabelTone = 'danger';

  // Очищаем старых мелких скелетов и снаряды для чистой кат-сцены
  enemies = enemies.filter((en) => en.id === necro.id);
  projectiles.length = 0;
  necroEruptions.length = 0;

  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.48;
  // 15 жертвенных скелетов ближнего боя тесно в два кольца вокруг пентаграммы
  const sacSkeletons = [];
  for (let i = 0; i < 15; i++) {
    const isInner = i < 5;
    const a = isInner ? (TAU / 5) * i : (TAU / 10) * (i - 5) + 0.16;
    const r = isInner ? 50 : 94;
    sacSkeletons.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      baseX: cx + Math.cos(a) * r,
      baseY: cy + Math.sin(a) * r,
      angle: a + PI,
      appearAt: 0.15 + i * 0.11,
      appeared: false,
      alive: true
    });
  }

  necroCutscene = {
    timer: 0,
    duration: N.cutsceneDuration,
    x: cx,
    y: cy,
    necroId: necro.id,
    spawnedGolem: false,
    roaredGolem: false,
    sacSkeletons
  };

  emitSfx('bossRoar');
  emitShake(8, 0.45);
  emitText(cx, cy - 110, 'РИТУАЛ ЖЕРТВОПРИНОШЕНИЯ...', '#d89bff', 1.3);
  emitLog('ФАЗА III! Некромант приносит в жертву 15 скелетов в пентаграмме — пробуждается КОСТЯНОЙ ГОЛЕМ!', 'blood');
}

function updateNecroCutscene(dt) {
  if (!necroCutscene) return false;
  const cs = necroCutscene;
  cs.timer += dt;

  // Фокусируем камеру на центре пентаграммы во время кат-сцены
  const targetCamX = clamp(cs.x - CANVAS_W * 0.5, 0, Math.max(0, WORLD_W - CANVAS_W));
  const targetCamY = clamp(cs.y - CANVAS_H * 0.5, 0, Math.max(0, WORLD_H - CANVAS_H));
  cam.x = lerp(cam.x, targetCamX, Math.min(1, dt * 6));
  cam.y = lerp(cam.y, targetCamY, Math.min(1, dt * 6));

  // Этап 1 (0.15с → 1.8с): каскадный призыв 15 скелетов-воинов с фиолетовыми вспышками
  for (const sk of cs.sacSkeletons) {
    if (!sk.appeared && cs.timer >= sk.appearAt) {
      sk.appeared = true;
      emitParticles(sk.x, sk.y, '#b675ff', 7, 25, 110, 0.2, 0.45, 3.0);
    }
    // Этап 2 (2.4с → 4.8с): скелеты дрожат и стягиваются к центру пентаграммы
    if (sk.appeared && sk.alive && cs.timer >= 2.4 && cs.timer < 4.85) {
      const pull = clamp((cs.timer - 2.4) / 2.45, 0, 1);
      const jitter = (1 - pull) * 2.5 + pull * 5.0;
      sk.x = lerp(sk.baseX, cs.x, pull * 0.58) + (Math.random() - 0.5) * jitter;
      sk.y = lerp(sk.baseY, cs.y, pull * 0.58) + (Math.random() - 0.5) * jitter;
      if (Math.random() < 0.08) {
        emitParticles(sk.x, sk.y, '#c882ff', 2, 20, 90, 0.2, 0.4, 2.5);
      }
    }
  }

  // Этап 3 (4.85с): жертвоприношение всех 15 скелетов -> восстаёт гигантский Костяной Голем!
  if (!cs.spawnedGolem && cs.timer >= 4.85) {
    cs.spawnedGolem = true;
    for (const sk of cs.sacSkeletons) {
      sk.alive = false;
      emitParticles(sk.x, sk.y, '#dcd4c4', 8, 50, 190, 0.28, 0.6, 3.6);
      emitParticles(sk.x, sk.y, '#c882ff', 10, 40, 210, 0.3, 0.65, 4.0);
    }
    emitFireRing(cs.x, cs.y, 185, 0.65);
    emitCraterCircle(cs.x, cs.y, 105);
    emitShake(13, 0.55);
    emitSfx('fireHit');
    emitSfx('guardBreak');
    emitSfx('bossRoar');

    const pCount = Math.max(1, Math.min(3, players.length));
    const golemScale = pCount === 1 ? 1.0 : pCount === 2 ? 1.6 : 2.1;
    const golem = createEnemy(`golem_${waveNumber}`, cs.x, cs.y, 'bone_golem', golemScale);
    resolveCircleRects(golem);
    enemies.push(golem);
    emitText(cs.x, cs.y - 78, 'КОСТЯНОЙ ГОЛЕМ ВОССТАЛ!', '#e2b3ff', 1.45);
  }

  // Этап 4 (6.3с): повторный боевой клич Голема перед возвратом управления
  if (cs.spawnedGolem && !cs.roaredGolem && cs.timer >= 6.35) {
    cs.roaredGolem = true;
    emitShake(7, 0.3);
    emitSfx('bossRoar');
    emitParticles(cs.x, cs.y, '#c882ff', 18, 45, 200, 0.25, 0.55, 4.0);
  }

  if (cs.timer >= cs.duration) {
    necroCutscene = null;
    return false;
  }
  return true;
}

function damageNecromancer(necro, rawDmg, attacker) {
  if (necro && necro.archetype === 'miniboss_paladin') {
    return damagePaladin(necro, rawDmg, attacker);
  }
  if (necro && necro.archetype === 'boss_knight') {
    return damageColossus(necro, rawDmg, attacker);
  }
  if (!necro || necro.archetype !== 'miniboss_necro' || necro.state === 'dead') return false;
  const N = window.BossCatalog.NECROMANCER;
  if (necroCutscene) {
    emitText(necro.x, necro.y - 40, 'НЕУЯЗВИМ!', '#d699ff', 0.9);
    return true;
  }

  if (necro.necroShieldInvuln) {
    emitSfx('armorClank');
    emitSparks(necro.x, necro.y, Math.random() * TAU, '#c98aff', 8, 190);
    emitText(necro.x, necro.y - 44, `ЩИТ (${Math.ceil(necro.necroShieldTimer)}с)`, '#c98aff', 0.95);
    return true;
  }

  if (necro.necroShieldHp > 0) {
    const prevShield = necro.necroShieldHp;
    necro.necroShieldHp = Math.max(0, necro.necroShieldHp - rawDmg);
    recordPlayerDamage(attacker, necro, prevShield - necro.necroShieldHp);
    emitSfx('block');
    emitParticles(necro.x, necro.y, '#b675ff', 10, 30, 140, 0.18, 0.36, 3);
    if (necro.necroShieldHp <= 0) {
      necro.necroShieldTimer = 0;
      necro.necroShieldMax = 0;
      emitSfx('guardBreak');
      emitShake(6, 0.2);
      emitText(necro.x, necro.y - 44, 'ЩИТ ПРОБИТ!', '#e6b8ff', 1.15);
      emitLog('Фиолетовый щит Некроманта сбит!', 'gold');
    } else {
      emitText(necro.x, necro.y - 38, `-${rawDmg} ЩИТ (${Math.ceil(necro.necroShieldHp)})`, '#c682ff', 0.95);
    }
    return true;
  }

  // Финал III фазы (после спада 40с щита): ровно 3 удара, телепорт после каждого!
  if (necro.necroPhase === 3 && necro.necroHitsLeft > 0) {
    necro.necroHitsLeft--;
    recordPlayerDamage(attacker, necro, Math.max(1, Math.round(rawDmg)));
    necro.hurtFlash = 0.28;
    emitSfx('hit');
    emitShake(6, 0.18);
    if (necro.necroHitsLeft <= 0) {
      necro.hp = 0;
      // Костяной Голем и мелкие скелеты погибают автоматически при смерти Некроманта!
      for (const en of enemies) {
        if (
          !en.isFpSkeleton &&
          (en.archetype === 'bone_golem' || en.archetype === 'skeleton_melee' || en.archetype === 'skeleton_archer') &&
          en.state !== 'dead'
        ) {
          en.hp = 0;
          en.state = 'dead';
          emitParticles(en.x, en.y, '#dcd4c4', 20, 50, 210, 0.28, 0.6, 4.0);
          emitText(en.x, en.y - 34, 'РАССЫПАЛСЯ!', '#e2b3ff', 1.05);
        }
      }
      handleEntityDeath(necro, attacker);
    } else {
      necro.hp = Math.max(1, Math.round(necro.maxHp * 0.03 * necro.necroHitsLeft));
      teleportNecroFarFrom(necro, attacker);
      emitText(necro.x, necro.y - 44, `ОСТАЛОСЬ УДАРОВ: ${necro.necroHitsLeft}`, '#e6b8ff', 1.15);
      emitLog(`Некромант телепортируется! Осталось ударов: ${necro.necroHitsLeft}.`, 'gold');
    }
    return true;
  }

  const prevHp = necro.hp;
  necro.hp = Math.max(1, necro.hp - rawDmg);
  recordPlayerDamage(attacker, necro, prevHp - necro.hp);
  necro.hurtFlash = 0.24;
  emitText(necro.x, necro.y - 30, `-${rawDmg}`, '#e86868', 1.0);

  // Фаза I: пробиваемый фиолетовый щит (масштабируется от числа игроков: 70/115/155 триггер, 50/80/110 щит)
  if (necro.necroPhase === 1) {
    const pCount = Math.max(1, Math.min(3, players.length));
    const triggerDmg = (N.shieldTriggerByPlayers && N.shieldTriggerByPlayers[pCount - 1]) || N.shieldTriggerDamage;
    const shieldHp = (N.shieldHpByPlayers && N.shieldHpByPlayers[pCount - 1]) || N.shieldHp;
    necro.necroDmgAccum += prevHp - necro.hp;
    if (necro.necroDmgAccum >= triggerDmg && necro.hp > necro.maxHp * N.phase2HpRatio) {
      necro.necroDmgAccum = 0;
      necro.necroShieldHp = shieldHp;
      necro.necroShieldMax = shieldHp;
      necro.necroShieldTimer = N.shieldDuration;
      emitSfx('fireball');
      emitText(necro.x, necro.y - 46, `ЩИТ: ${shieldHp} ОЗ!`, '#c682ff', 1.15);
      emitLog(`Некромант активировал щит (${shieldHp} урона для пробития, ${N.shieldDuration} с)!`, 'blood');
    }
  }

  // Фаза II при ≤ 50% ОЗ
  if (necro.necroPhase === 1 && necro.hp <= necro.maxHp * N.phase2HpRatio) {
    necro.necroPhase = 2;
    necro.necroShieldHp = 0;
    necro.necroShieldMax = 0;
    necro.necroShieldTimer = 0;
    necro.moveSpeed = Math.round(N.phase2Speed * getDifficultyCfg().speedMult);
    emitShake(7, 0.25);
    emitSfx('bossRoar');
    emitText(necro.x, necro.y - 48, 'ФАЗА II: ГНЕВ ТЬМЫ!', '#d682ff', 1.25);
    emitLog('Некромант переходит во II фазу — ускоряется и бьёт шипами из-под земли!', 'blood');
  }

  // Фаза III при ≤ 10% ОЗ -> кат-сцена 15 скелетов + пентаграмма -> Костяной Голем
  if (necro.necroPhase < 3 && necro.hp <= necro.maxHp * N.phase3HpRatio) {
    startNecroPhase3Cutscene(necro);
  }
  return true;
}

function updateNecroEruptions(dt) {
  const N = window.BossCatalog.NECROMANCER;
  const dmgScale = getDifficultyCfg().damageMult;
  for (let i = necroEruptions.length - 1; i >= 0; i--) {
    const er = necroEruptions[i];
    er.timer += dt;
    if (er.timer >= er.delay) {
      emitFireRing(er.x, er.y, er.radius, 0.34);
      emitImpactCrater(er.x, er.y, Math.min(52, er.radius * 0.78), 'necro');
      emitDebris(er.x, er.y, 9, '#5c5468', 75, 220, 4.0);
      emitSfx('fireHit');
      emitShake(6.5, 0.2);
      emitParticles(er.x, er.y, '#b46eff', 22, 50, 220, 0.24, 0.52, 4.0);
      for (const p of getBossDamageTargets()) {
        if (p.state === 'dead' || p.invulnTimer > 0) continue;
        const d = dist(er.x, er.y, p.x, p.y);
        if (d <= er.radius + p.radius * 0.6) {
          const pushA = d > 1 ? Math.atan2(p.y - er.y, p.x - er.x) : 0;
          p.vx += Math.cos(pushA) * 210;
          p.vy += Math.sin(pushA) * 210;
          if (isDevGodModeFor(p)) {
            emitText(p.x, p.y - 30, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.9);
            continue;
          }
          const fullDmg = mitigateAltarHazardDamage(p, Math.max(8, Math.round(N.eruptDamage * dmgScale)));
          if (p.isPlayer && p.blocking && p.state === 'idle') {
            // При блоке проходит 30% урона!
            const chip = Math.max(3, Math.round(fullDmg * N.eruptBlockRatio));
            p.hp = Math.max(0, p.hp - chip);
            p.hurtFlash = 0.2;
            if (!isDevInfStaminaFor(p)) {
              p.stamina = Math.max(0, p.stamina - 22);
              p.staminaDelay = 0.7;
            }
            emitText(p.x, p.y - 32, `-${chip} БЛОК (30%)`, '#d699ff', 0.95);
          } else {
            let dmg = fullDmg;
            if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
            p.hp = Math.max(0, p.hp - dmg);
            p.hurtFlash = 0.26;
            if (p.isPlayer) stats.hitsTaken++;
            emitText(p.x, p.y - 34, `-${dmg} ШИПЫ!`, '#d88aff', 1.1);
          }
          if (p.hp <= 0) handleEntityDeath(p, { x: er.x, y: er.y, isPlayer: false, name: 'Некромант Пепла' });
        }
      }
      necroEruptions.splice(i, 1);
    }
  }
}

function updateGolemDrops(dt) {
  const N = window.BossCatalog.NECROMANCER;
  const dmgScale = getDifficultyCfg().damageMult;
  for (let i = golemDrops.length - 1; i >= 0; i--) {
    const gd = golemDrops[i];
    gd.timer += dt;
    const golem = enemies.find((en) => en.id === gd.golemId && en.state !== 'dead');
    if (!golem) {
      golemDrops.splice(i, 1);
      continue;
    }
    // Первые 0.72 сек зона падения следит за целью, затем фиксируется, чтобы игрок успел перекатиться!
    if (gd.timer < N.golemLeapLockTime) {
      const tgt = players.find((p) => p.id === gd.targetId && p.state !== 'dead') || players.find((p) => p.state !== 'dead');
      if (tgt) {
        gd.x = lerp(gd.x, tgt.x, Math.min(1, dt * 6));
        gd.y = lerp(gd.y, tgt.y, Math.min(1, dt * 6));
      }
    }
    if (gd.timer >= gd.airTime) {
      golem.golemAirborne = false;
      golem.x = clamp(gd.x, TILE + golem.radius + 8, WORLD_W - TILE - golem.radius - 8);
      golem.y = clamp(gd.y, TILE + golem.radius + 8, WORLD_H - TILE - golem.radius - 8);
      resolveCircleRects(golem);
      golem.state = 'recovery';
      golem.stateTimer = 0;
      golem.stateDuration = 0.7;
      golem.golemLeapCd = N.golemLeapCooldown;

      emitFireRing(golem.x, golem.y, gd.radius, 0.36);
      emitImpactCrater(golem.x, golem.y, gd.radius * 0.82, 'stone');
      emitDebris(golem.x, golem.y, 16, '#78726e', 95, 280, 4.8);
      emitSfx('fireHit');
      emitSfx('guardBreak');
      emitShake(10, 0.3);
      emitParticles(golem.x, golem.y, '#dcd4c4', 24, 60, 260, 0.25, 0.58, 4.4);

      for (const p of getBossDamageTargets()) {
        if (p.state === 'dead' || p.invulnTimer > 0) continue;
        const d = dist(golem.x, golem.y, p.x, p.y);
        if (d <= gd.radius + p.radius * 0.6) {
          const pushA = d > 1 ? Math.atan2(p.y - golem.y, p.x - golem.x) : 0;
          p.vx += Math.cos(pushA) * 320;
          p.vy += Math.sin(pushA) * 320;
          if (isDevGodModeFor(p)) {
            emitText(p.x, p.y - 30, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.9);
            continue;
          }
          let dmg = Math.max(10, Math.round(N.golemLeapDamage * dmgScale));
          if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtFlash = 0.3;
          if (p.isPlayer) stats.hitsTaken++;
          emitText(p.x, p.y - 34, `-${dmg} ОБВАЛ!`, '#ff664d', 1.2);
          if (p.hp <= 0) handleEntityDeath(p, golem);
        }
      }
      golemDrops.splice(i, 1);
    }
  }
}

function updateNecromancerAi(e, dt, target, d, angleToTarget, los) {
  const N = window.BossCatalog.NECROMANCER;
  const dmgScale = getDifficultyCfg().damageMult;

  e.necroSkullCd = Math.max(0, (e.necroSkullCd || 0) - dt);
  e.necroSummonCd = Math.max(0, (e.necroSummonCd || 0) - dt);
  e.necroPalmCd = Math.max(0, (e.necroPalmCd || 0) - dt);
  e.necroEruptCd = Math.max(0, (e.necroEruptCd || 0) - dt);

  // Таймер фиолетового щита (Фаза I — 11с, Фаза III — 40с)
  if (e.necroShieldTimer > 0) {
    e.necroShieldTimer = Math.max(0, e.necroShieldTimer - dt);
    if (e.necroShieldTimer <= 0) {
      const wasInvuln = e.necroShieldInvuln;
      e.necroShieldHp = 0;
      e.necroShieldMax = 0;
      e.necroShieldInvuln = false;
      emitSfx('guardBreak');
      emitText(e.x, e.y - 44, wasInvuln ? 'ЩИТ СПАЛ! 3 УДАРА!' : 'ЩИТ СПАЛ', '#e6b8ff', 1.1);
      if (wasInvuln) emitLog('Неуязвимый щит Некроманта спал — нанесите ему 3 удара!', 'gold');
    }
  }

  e.angle = rotateToward(e.angle, angleToTarget, 8 * dt);

  // 1. Удар рукой при сближении (непарируемый, сильный отброс; в III фазе 0 урона и без оглушения)
  if (
    d <= N.palmRange + target.radius &&
    e.necroPalmCd <= 0 &&
    (target.isPlayer || target.isFpSkeleton || target.isGetoSpirit) &&
    target.state !== 'dead' &&
    !findBlockingMagmaWall(e, e.x, e.y, target.x, target.y, 4)
  ) {
    e.necroPalmCd = N.palmCooldown;
    const pushA = d > 1 ? Math.atan2(target.y - e.y, target.x - e.x) : angleToTarget;
    target.vx += Math.cos(pushA) * N.palmKnockback;
    target.vy += Math.sin(pushA) * N.palmKnockback;
    emitSfx('swingHeavy');
    emitParticles(target.x, target.y, '#b675ff', 14, 50, 210, 0.2, 0.42, 3.6);
    emitShake(5, 0.16);

    if (e.necroPhase >= 3) {
      emitText(target.x, target.y - 34, 'ОТБРОШЕН!', '#c98aff', 1.0);
    } else if (!isDevGodModeFor(target)) {
      const inFront = Math.abs(angleDiff(target.angle, Math.atan2(e.y - target.y, e.x - target.x))) <= 1.25;
      if (target.isPlayer && target.blocking && target.state === 'idle' && inFront) {
        const chip = Math.max(1, Math.round(N.palmBlockChip * dmgScale));
        target.hp = Math.max(0, target.hp - chip);
        target.hurtFlash = 0.15;
        emitText(target.x, target.y - 34, `-${chip} ОТБРОС!`, '#d699ff', 0.98);
      } else {
        const dmg = Math.max(4, Math.round(N.palmDamage * dmgScale));
        target.hp = Math.max(0, target.hp - dmg);
        target.hurtFlash = 0.22;
        target.state = 'stagger';
        target.stateTimer = 0;
        target.stateDuration = N.palmStagger;
        emitText(target.x, target.y - 34, `-${dmg} ОТБРОС + ОГЛУШ.!`, '#d682ff', 1.05);
      }
      if (target.hp <= 0) handleEntityDeath(target, e);
    }
    e.aiLabel = 'ОТТАЛКИВАЕТ!';
    e.aiLabelTone = 'danger';
  }

  // 2. Фаза I: призыв пачки скелетов (2 соло / 4 вдвоём / 6 втроём; если остался 1 и живёт > 15с — переспавн до полной пачки!)
  if (e.necroPhase === 1) {
    const pCount = Math.max(1, Math.min(3, players.length));
    const packPairs = pCount; // 1+1, 2+2, 3+3
    const maxAliveSkel = packPairs * 2;
    const aliveSkelList = enemies.filter(
      (en) => en.state !== 'dead' && !en.isFpSkeleton && (en.archetype === 'skeleton_melee' || en.archetype === 'skeleton_archer')
    );
    const aliveSkel = aliveSkelList.length;

    const packCd = pCount === 1 ? N.summonCooldownSolo : N.summonCooldownCoop;
    if (aliveSkel > 0) {
      // Пока хоть один скелет из пачки жив, КД нового призыва НЕ тикает (отсчёт пойдёт строго после зачистки пачки!)
      e._necroHadSkel = true;
      e.necroSummonCd = Math.max(e.necroSummonCd || 0, packCd);
    }

    const needFullRespawn = aliveSkel === 0 && e.necroSummonCd <= 0;

    if (needFullRespawn) {
      for (let k = 0; k < packPairs; k++) {
        const a1 = Math.random() * TAU;
        const sx1 = clamp(e.x + Math.cos(a1) * 78, TILE * 2, WORLD_W - TILE * 2);
        const sy1 = clamp(e.y + Math.sin(a1) * 78, TILE * 2, WORLD_H - TILE * 2);
        const mSk = createEnemy(`sk_m_${Date.now()}_${k}`, sx1, sy1, 'skeleton_melee', 1.0);
        mSk.state = 'recovery';
        mSk.stateTimer = 0;
        mSk.stateDuration = 0.85;
        mSk.decisionCooldown = 0.95;
        resolveCircleRects(mSk);
        enemies.push(mSk);
      }
      for (let k = 0; k < packPairs; k++) {
        const a2 = Math.random() * TAU;
        const sx2 = clamp(e.x + Math.cos(a2) * 86, TILE * 2, WORLD_W - TILE * 2);
        const sy2 = clamp(e.y + Math.sin(a2) * 86, TILE * 2, WORLD_H - TILE * 2);
        const aSk = createEnemy(`sk_a_${Date.now()}_${k}`, sx2, sy2, 'skeleton_archer', 1.0);
        aSk.state = 'recovery';
        aSk.stateTimer = 0;
        aSk.stateDuration = 0.85;
        aSk.decisionCooldown = 0.95;
        resolveCircleRects(aSk);
        enemies.push(aSk);
      }
      e.necroPartialPackTimer = 0;
      e.necroSummonCd = packCd;
      emitSfx('fireball');
      emitParticles(e.x, e.y, '#9e6be8', 18, 40, 170, 0.22, 0.5, 3.6);
      emitText(e.x, e.y - 42, 'ПРИЗЫВ СКЕЛЕТОВ!', '#c682ff', 1.05);
    }
  }

  // 2б. Финал III фазы (если Голем убит раньше спада щита): призывает 1 случайного скелета строго после паузы 8.5с
  if (e.necroPhase === 3 && e.necroDesperateFinal) {
    const aliveSkel = enemies.filter((en) => en.state !== 'dead' && !en.isFpSkeleton && (en.archetype === 'skeleton_melee' || en.archetype === 'skeleton_archer')).length;
    const maxFinSkel = Math.max(1, Math.min(3, players.length));
    if (aliveSkel >= maxFinSkel) {
      e.necroSummonCd = Math.max(e.necroSummonCd || 0, 8.5);
    } else if (e.necroSummonCd <= 0) {
      const a1 = Math.random() * TAU;
      const sx = clamp(e.x + Math.cos(a1) * 78, TILE * 2, WORLD_W - TILE * 2);
      const sy = clamp(e.y + Math.sin(a1) * 78, TILE * 2, WORLD_H - TILE * 2);
      const arch = Math.random() < 0.5 ? 'skeleton_melee' : 'skeleton_archer';
      const sk = createEnemy(`sk_fin_${Date.now()}`, sx, sy, arch, 1.0);
      sk.state = 'recovery';
      sk.stateTimer = 0;
      sk.stateDuration = 0.85;
      sk.decisionCooldown = 0.95;
      resolveCircleRects(sk);
      enemies.push(sk);
      e.necroSummonCd = 8.5;
      emitSfx('fireball');
      emitParticles(e.x, e.y, '#b675ff', 14, 35, 150, 0.2, 0.45, 3.4);
      emitText(e.x, e.y - 42, arch === 'skeleton_melee' ? 'ПРИЗЫВ: СКЕЛЕТ-ВОИН!' : 'ПРИЗЫВ: СКЕЛЕТ-ЛУЧНИК!', '#d699ff', 1.0);
    }
  }

  // 3. Фаза II (и финал III фазы при раннем убийстве Голема): атака костяными шипами из-под земли под КАЖДЫМ живым игроком!
  if ((e.necroPhase === 2 || (e.necroPhase === 3 && e.necroDesperateFinal)) && e.necroEruptCd <= 0) {
    e.necroEruptCd = N.eruptCooldown;
    for (const p of players) {
      if (p.state === 'dead') continue;
      erSeqId++;
      necroEruptions.push({
        id: `er${erSeqId}`,
        x: p.x,
        y: p.y,
        radius: N.eruptRadius,
        timer: 0,
        delay: N.eruptDelay
      });
    }
    emitSfx('swingHeavy');
    emitText(e.x, e.y - 42, 'ШИПЫ ИЗ-ПОД ЗЕМЛИ!', '#d88aff', 1.05);
    e.aiLabel = 'ШИПЫ ТЬМЫ!';
    e.aiLabelTone = 'danger';
  }

  // 4. Самонаводящийся череп проклятия (все 3 фазы, во II фазе чаще)
  if (e.necroSkullCd <= 0 && los) {
    e.necroSkullCd =
      e.necroPhase === 2 ? N.skullCooldownP2 : e.necroPhase === 3 ? N.skullCooldownP3 : N.skullCooldownP1;
    spawnProjectile(
      e,
      'skull',
      e.x + Math.cos(angleToTarget) * (e.radius + 14),
      e.y + Math.sin(angleToTarget) * (e.radius + 14),
      angleToTarget,
      Math.max(4, Math.round(N.skullDamage * dmgScale)),
      N.skullSpeed,
      9
    );
    e.aiLabel = 'ПРОКЛЯТЫЙ ЧЕРЕП!';
    e.aiLabelTone = 'warn';
  }

  // Передвижение (держит дистанцию, во II фазе быстро маневрирует)
  if (e.strafeSwitchTimer <= 0) {
    e.strafeDir *= -1;
    e.strafeSwitchTimer = 1.2 + Math.random() * 1.1;
  }
  const toX = Math.cos(angleToTarget);
  const toY = Math.sin(angleToTarget);
  const perpX = -toY * e.strafeDir;
  const perpY = toX * e.strafeDir;
  const radial = d < 185 ? -1.0 : d > 330 ? 0.65 : 0.0;
  const steered = computeSteeredVelocity(
    e.x,
    e.y,
    toX * radial + perpX * 1.0,
    toY * radial + perpY * 1.0,
    e.moveSpeed,
    e.id,
    e.strafeDir,
    e.radius
  );
  e.vx = lerp(e.vx, steered.vx, 9 * dt);
  e.vy = lerp(e.vy, steered.vy, 9 * dt);
  if (Math.hypot(e.vx, e.vy) > 20) e.stepPhase += dt * 8;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}



function updateBoneGolemAi(e, dt, target, d, angleToTarget) {
  const N = window.BossCatalog.NECROMANCER;
  const dmgScale = getDifficultyCfg().damageMult;
  e.golemLeapCd = Math.max(0, (e.golemLeapCd || 0) - dt);

  if (e.golemAirborne) {
    e.vx = 0;
    e.vy = 0;
    e.aiLabel = 'В ПРЫЖКЕ!';
    e.aiLabelTone = 'danger';
    return;
  }

  e.stateTimer += dt;
  if (e.state === 'windup') {
    e.vx *= Math.pow(0.06, dt);
    e.vy *= Math.pow(0.06, dt);
    e.angle = rotateToward(e.angle, angleToTarget, 3 * dt);
    if (e.stateTimer >= e.stateDuration) {
      // Удар руками об землю!
      emitFireRing(e.x, e.y, N.golemSlamRadius, 0.34);
      emitImpactCrater(e.x, e.y, Math.min(78, N.golemSlamRadius * 0.72), 'stone');
      emitDebris(e.x, e.y, 14, '#78726e', 85, 250, 4.5);
      emitSfx('fireHit');
      emitSfx('guardBreak');
      emitShake(9, 0.25);
      emitParticles(e.x, e.y, '#dcd4c4', 20, 50, 220, 0.22, 0.5, 4.2);
      for (const p of getBossDamageTargets()) {
        if (p.state === 'dead' || p.invulnTimer > 0) continue;
        const pd = dist(e.x, e.y, p.x, p.y);
        if (pd <= N.golemSlamRadius + p.radius * 0.5) {
          const pa = pd > 1 ? Math.atan2(p.y - e.y, p.x - e.x) : angleToTarget;
          p.vx += Math.cos(pa) * 310;
          p.vy += Math.sin(pa) * 310;
          if (isDevGodModeFor(p)) {
            emitText(p.x, p.y - 30, 'НЕУЯЗВИМОСТЬ', '#9ad4ff', 0.9);
            continue;
          }
          const fullDmg = Math.max(10, Math.round(N.golemSlamDamage * dmgScale));
          if (p.isPlayer && p.blocking && p.state === 'idle') {
            const chip = Math.max(6, Math.round(fullDmg * 0.28));
            p.hp = Math.max(0, p.hp - chip);
            p.hurtFlash = 0.2;
            emitText(p.x, p.y - 32, `-${chip} БЛОК`, '#ff9c66', 0.98);
          } else {
            let dmg = fullDmg;
            if (p.armor > 0 && p.state !== 'stagger') dmg = Math.max(1, Math.round(dmg * (1 - p.armor)));
            p.hp = Math.max(0, p.hp - dmg);
            p.hurtFlash = 0.28;
            p.state = 'stagger';
            p.stateTimer = 0;
            p.stateDuration = N.golemSlamStagger;
            if (p.isPlayer) stats.hitsTaken++;
            emitText(p.x, p.y - 36, `-${dmg} ОГЛУШЁН!`, '#ff664d', 1.15);
          }
          if (p.hp <= 0) handleEntityDeath(p, e);
        }
      }
      e.state = 'recovery';
      e.stateTimer = 0;
      e.stateDuration = 0.68;
      e.aiLabel = 'ОТКРЫТ';
      e.aiLabelTone = '';
    }
  } else if (e.state === 'recovery' || e.state === 'stagger') {
    e.vx *= Math.pow(0.04, dt);
    e.vy *= Math.pow(0.04, dt);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
      e.decisionCooldown = 0.35;
    }
  } else if (e.state === 'idle') {
    e.angle = rotateToward(e.angle, angleToTarget, 5 * dt);
    if (e.decisionCooldown <= 0 && e.golemLeapCd <= 0 && d >= 135) {
      // Прыжок наверх с исчезновением с карты и зоной падения над героем!
      e.golemAirborne = true;
      gdSeqId++;
      golemDrops.push({
        id: `gd${gdSeqId}`,
        golemId: e.id,
        targetId: target.id,
        x: target.x,
        y: target.y,
        radius: N.golemLeapRadius,
        timer: 0,
        airTime: N.golemLeapAirTime
      });
      emitParticles(e.x, e.y, '#dcd4c4', 18, 40, 180, 0.22, 0.48, 4.0);
      emitSfx('swingHeavy');
      emitText(e.x, e.y - 40, 'ПРЫЖОК ВВЕРХ!', '#ff9c66', 1.1);
      return;
    } else if (e.decisionCooldown <= 0 && d <= N.golemSlamRadius - 10) {
      e.state = 'windup';
      e.stateTimer = 0;
      e.stateDuration = 0.72;
      e.attackType = 'golem_slam';
      e.attackReach = N.golemSlamRadius;
      e.attackArc = TAU;
      e.attackOriginAngle = angleToTarget;
      e.aiLabel = 'УДАР ПО ЗЕМЛЕ!';
      e.aiLabelTone = 'danger';
      emitSfx('swingHeavy');
    } else {
      e.aiLabel = 'НАСТУПАЕТ';
      e.aiLabelTone = 'warn';
      const steered = computeSteeredVelocity(
        e.x,
        e.y,
        Math.cos(angleToTarget),
        Math.sin(angleToTarget),
        e.moveSpeed,
        e.id,
        1,
        e.radius
      );
      e.vx = lerp(e.vx, steered.vx, 7 * dt);
      e.vy = lerp(e.vy, steered.vy, 7 * dt);
      if (Math.hypot(e.vx, e.vy) > 15) e.stepPhase += dt * 5.5;
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}

