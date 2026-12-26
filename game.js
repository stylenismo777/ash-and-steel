'use strict';
// ТОЧКА ВХОДА: ЖИЗНЕННЫЙ ЦИКЛ МАТЧА, ВОЛНЫ, ГЛАВНЫЙ ЦИКЛ И ЗАПУСК

// ============================================================================
// ЗАПУСК И ПЕРЕЗАПУСК БОЯ (ХОСТ ИЛИ ОФФЛАЙН)
// ============================================================================
function spawnWave(wave) {
  enemies = [];
  projectiles = [];
  fireZones = [];
  groundWaves = [];
  magmaWalls = [];
  archerClones = [];
  clearPaladinState();
  if (typeof clearJjkWorldState === 'function') clearJjkWorldState();
  if (typeof resetJjkBattleTimers === 'function') resetJjkBattleTimers();
  if (typeof spawnCh2ArenaHazards === 'function') spawnCh2ArenaHazards(currentMap);
  enemyGlobalSkillCd = 0;
  doorOpen = false;
  const hasRangedPlayer = players.some((p) => window.HeroCatalog.getHero(p.heroClass).isRanged);
  const miniArch = currentMapId === 'castle_miniboss_paladin' ? 'miniboss_paladin' : 'miniboss_necro';
  const plan = window.EnemyCatalog.buildWavePlan(wave, players.length, hasRangedPlayer, miniArch);
  const total = plan.spawns.length;

  for (let i = 0; i < total; i++) {
    const sp = plan.spawns[i];
    const xFrac = (i + 1) / (total + 1);
    const xPos = clamp(WORLD_W * xFrac, TILE * 3.0, WORLD_W - TILE * 3.0);
    const yPos =
      sp.archetype === 'boss_knight'
        ? TILE * 4.2
        : clamp(TILE * (3.2 + (i % 2) * 1.4), TILE * 2.5, WORLD_H * 0.44);
    const en = createEnemy(`e${wave}_${i + 1}`, xPos, yPos, sp.archetype, sp.hpMult);
    en.angle = PI * 0.5;
    resolveCircleRects(en);
    enemies.push(en);
  }

  if (plan.isMiniBossWave) {
    const mbName = enemies[0] ? enemies[0].name : 'НЕКРОМАНТ ПЕПЛА';
    emitSfx('bossRoar');
    emitShake(6.5, 0.36);
    emitText(WORLD_W * 0.5, WORLD_H * 0.3, `ЗАЛ ${wave}: ${mbName}!`, '#d89bff', 1.4);
    emitLog(`Зал ${wave} — МИНИ-БОСС! ${currentMap.name}: ${mbName} выходит на арену.`, 'gold');
  } else if (plan.isBossWave) {
    emitSfx('bossRoar');
    emitShake(7.5, 0.42);
    emitText(WORLD_W * 0.5, WORLD_H * 0.3, `ЗАЛ ${wave}: ЖЕЛЕЗНЫЙ КОЛОСС!`, '#f0c26b', 1.45);
    emitLog(`Зал ${wave} — БОСС! ${currentMap.name}: Железный Колосс выходит на арену.`, 'gold');
  } else {
    const names = enemies.map((e) => e.name).join(', ');
    emitLog(`Зал ${wave} (${currentMap.name}): ${names}.`, 'gold');
  }
}

function placePlayersAtEntrance() {
  const baseY = WORLD_H - TILE - 64;
  const offsets = players.length === 1 ? [0] : players.length === 2 ? [-56, 56] : [-82, 0, 82];
  players.forEach((p, idx) => {
    p.x = clamp(WORLD_W * 0.5 + (offsets[idx] || 0), TILE * 2.5, WORLD_W - TILE * 2.5);
    p.y = baseY;
    p.vx = 0;
    p.vy = 0;
    p.angle = -PI * 0.5;
    p.targetX = p.x;
    p.targetY = p.y;
    p.targetAngle = p.angle;
    resolveCircleRects(p);
  });
}

function advanceToNextRoom() {
  if (typeof resetAltarState === 'function') resetAltarState();
  const clearedBoss = waveNumber % 10 === 0;
  const clearedMiniBoss = waveNumber % 10 === 5;
  waveNumber++;
  if (
    hasStartedGame &&
    (gameMode === 'solo' || gameMode === 'coop') &&
    !devTaintedRun &&
    window.ProgressStore &&
    waveNumber > lastRecordedWaveInRun
  ) {
    window.ProgressStore.recordWaveReached(getLocalHeroIdForProgress(), waveNumber);
    lastRecordedWaveInRun = waveNumber;
  }
  doorOpen = false;
  roomTransitionAlpha = 0.92;

  const nextRoomId = pickRoomForWave(waveNumber);
  applyArenaMap(nextRoomId);
  renderStaticArena();

  particles.length = 0;
  floatingTexts.length = 0;
  ghosts.length = 0;
  slashTrails.length = 0;
  fireRings.length = 0;
  projectiles.length = 0;
  fireZones.length = 0;
  groundWaves.length = 0;
  magmaWalls.length = 0;
  archerClones.length = 0;
  necroEruptions.length = 0;
  golemDrops.length = 0;
  necroCutscene = null;
  clearPaladinState();
  if (typeof clearArenaHazards === 'function') clearArenaHazards();
  if (typeof clearJjkWorldState === 'function') clearJjkWorldState();
  if (typeof resetJjkBattleTimers === 'function') resetJjkBattleTimers();

  placePlayersAtEntrance();

  const maxHpBonus = clearedMiniBoss || clearedBoss ? 12 : 6;
  for (const p of players) {
    const potBonus = clearedMiniBoss ? 3 : clearedBoss ? 2 : 1;
    const maxPot = p.maxPotions || 5;
    p.maxHp += maxHpBonus;
    p.secondWindUsedThisRoom = false;
    p.predatorStepTimer = 0;
    if (p.state === 'dead') {
      p.state = 'idle';
      p.hp = clearedBoss ? p.maxHp : Math.round(p.maxHp * 0.65);
      p.stamina = p.maxStamina;
      p.potions = Math.min(maxPot, Math.max(1, p.potions + potBonus));
      emitText(p.x, p.y - 34, 'ВОЗРОЖДЁН!', '#8cc2eb', 1.1);
    } else {
      p.hp = clearedBoss ? p.maxHp : Math.min(p.maxHp, p.hp + 30 + maxHpBonus);
      p.potions = Math.min(maxPot, p.potions + potBonus);
    }
    emitText(p.x, p.y - 54, `+${maxHpBonus} МАКС. ОЗ!`, '#7fe0a0', 1.12);
    p.stamina = p.maxStamina;
    p.exhaustedTimer = 0;
    p.skillCooldown = 0;
    p.rmbCooldown = 0;
    p.gojoPurpleCd = 0;
    p.gojoInfinityCd = 0;
    p.gojoOrbitCd = 0;
    p.gojoRedChargeCd = 0;
    p.gojoPurple200Cd = 0;
    p.gojoChargeKind = '';
    p.gojoChargeTimer = 0;
    p.gojoOrbitTimer = 0;
    p.gojoOrbitLockTimer = 0;
    p.gojoBrainOverheatTimer = 0;
    p.gojoReverseTimer = 0;
    p.sukunaLmbCd = 0;
    p.sukunaStormCd = 0;
    p.sukunaStormCharge = 0;
    p.sukunaExhaustTimer = 0;
    p.mahoAdaptCd = 0;
    p.yutaCopyCd = 0;
    p.getoSwapCd = 0;
    p.itadoriBfCd = 0;
    p.kashimoExhaustTimer = 0;
    p.kashimoChargedBoltCd = 0;
    p.kashimoChargeTimer = 0;
    p.kashimoInvertTimer = 0;
    p.superSkillCd = 0;
    p.superCastTimer = 0;
    p.superCastMax = 0;
    p.superCastKind = '';
    p.waxiddStickyCd = 0;
    p.waxiddJumpZ = 0;
    p.springJumpZ = 0;
    p.springKnockTimer = 0;
    p.springKnockVx = 0;
    p.springKnockVy = 0;
    p.waxiddRmbHolding = false;
    p.waxiddRmbHold = 0;
    p.gravOrbCount = 0;
    p.gravDrawTimer = 0;
    p.gravRmbHolding = false;
    p.gravRmbHold = 0;
    p.gravPressActive = false;
    p.gravPressTimer = 0;
    p.gravDrawArcId = '';
    p.gravPressSlowTimer = 0;
    p._gravPressHardTimer = 0;
    p.gravUltSlowTimer = 0;
    p.gravOverloadTimer = 0;
    p.gravStacks = 0;
    p.yutaRikaCooldown = 0;
    p.tojiWindedTimer = 0;
    p.tojiBlitzTimer = 0;
    p.tojiBlitzHitsLeft = 0;
    p.mahitoWormTimer = 0;
    p.mahitoExhaustTimer = 0;
    p.getoSuperExhaustTimer = 0;
    p.mahoragaLeapZ = 0;
    p.mahoragaExhaustTimer = 0;
    p.hakariGambleStanceTimer = 0;
    p.hakariGambleBank = 0;
    p.hakariTripleTimer = 0;
    p.hakariExhaustTimer = 0;
    p.itadoriExhaustTimer = 0;
    p.itadoriDivMarkTimer = 0;
    p.itadoriDivMarkOwner = '';
    if (p.getoSpiritCds) p.getoSpiritCds = {};
    p.burnTimer = 0;
    p.bleedTimer = 0;
    p.slowTimer = 0;
    p.nauseaTimer = 0;
    p.invertTimer = 0;
    p.disorientTimer = 0;
    p.flashBlindTimer = 0;
    p.blackFlashTimer = 0;
    p.armorPierceTimer = 0;
    p.voidSlowTimer = 0;
    if (typeof resetMahoragaAdaptation === 'function') resetMahoragaAdaptation(p);
  }
  emitLog(`Закалка боем: все герои получают +${maxHpBonus} к макс. ОЗ!`, 'gold');

  snapCameraToMe();
  spawnWave(waveNumber);
  if (net.isHost()) sendSnapshot();
  syncHud();
}

function getCameraFocusPlayer() {
  const me = getMyPlayer();
  if (me && me.state !== 'dead') return me;
  const alive = players.find((p) => p && p.state !== 'dead');
  return alive || me || null;
}

function computeTargetCamera(focus) {
  let tx;
  let ty;
  if (WORLD_W <= CANVAS_W) {
    tx = -Math.round((CANVAS_W - WORLD_W) * 0.5);
  } else if (focus) {
    tx = clamp(focus.x - CANVAS_W * 0.5, 0, Math.max(0, WORLD_W - CANVAS_W));
  } else {
    tx = Math.round((WORLD_W - CANVAS_W) * 0.5);
  }
  if (WORLD_H <= CANVAS_H) {
    ty = -Math.round((CANVAS_H - WORLD_H) * 0.5);
  } else if (focus) {
    ty = clamp(focus.y - CANVAS_H * 0.5, 0, Math.max(0, WORLD_H - CANVAS_H));
  } else {
    ty = Math.round((WORLD_H - CANVAS_H) * 0.5);
  }
  return { x: tx, y: ty };
}

function snapCameraToMe() {
  const focus = getCameraFocusPlayer();
  const target = computeTargetCamera(focus);
  cam.x = target.x;
  cam.y = target.y;
}

function getConnectedPlayerIds() {
  const ids = ['p1'];
  if (net.isHost()) {
    for (const gid of net.getGuestIds()) {
      if (!ids.includes(gid)) ids.push(gid);
    }
  }
  return ids;
}

function resetGame(overrideMode = null) {
  if (net.isGuest()) {
    net.send({ t: 'rematch' });
    addLogLocal('Запрос реванша отправлен хосту...', 'steel');
    return;
  }

  if (overrideMode) {
    gameMode = overrideMode;
  } else if (!net.isOnline() && gameMode !== 'training') {
    gameMode = 'solo';
  }

  if (gameMode !== 'training' && typeof deactivateTrainingMode === 'function') {
    deactivateTrainingMode();
  }

  if (endOverlayTimer) {
    clearTimeout(endOverlayTimer);
    endOverlayTimer = null;
  }

  doorOpen = false;
  roomTransitionAlpha = 0.6;
  let firstRoomId;
  if (gameMode === 'training') {
    currentChapterId = 'castle';
    firstRoomId = typeof TRAINING_ARENA_MAP_ID !== 'undefined' ? TRAINING_ARENA_MAP_ID : 'castle_r1';
  } else if (gameMode === 'pvp') {
    const jjkOk = typeof isJjkUnlocked === 'function' && isJjkUnlocked();
    const prefMap = window.MapCatalog.MAPS[selectedMapPref];
    const prefAllowed = !!prefMap && (jjkOk || !prefMap.isLargeJjkArena || (devState && devState.unlocked));
    firstRoomId =
      selectedMapPref === 'auto' || !prefAllowed
        ? window.MapCatalog.pickRandomPvpMapId(jjkOk)
        : selectedMapPref;
    currentChapterId = window.MapCatalog.getRoom(firstRoomId).chapterId || 'castle';
  } else {
    // PvE (Соло / Кооп): Глава I (Цитадель Пепла) или Глава II (Древний Лес Стихий)
    let pveStage = null;
    if (gameMode === 'coop' && typeof onlineLobby !== 'undefined' && onlineLobby && onlineLobby.pveStage) {
      pveStage = onlineLobby.pveStage;
    }
    let forcedStartRoom = null;
    if (pveStage === 'ch2_forest_auto') {
      currentChapterId = 'ch2_forest';
    } else if (pveStage === 'castle_auto') {
      currentChapterId = 'castle';
    } else if (pveStage && window.MapCatalog && window.MapCatalog.ROOMS[pveStage]) {
      const stRoom = window.MapCatalog.ROOMS[pveStage];
      currentChapterId = stRoom.chapterId || 'castle';
      forcedStartRoom = pveStage;
    } else {
      currentChapterId = selectedChapterId === 'ch2_forest' ? 'ch2_forest' : 'castle';
    }
    chapterRoomDeck = window.MapCatalog.buildChapterDeck(currentMapId, currentChapterId);
    if (forcedStartRoom) {
      chapterRoomDeck = [forcedStartRoom, ...chapterRoomDeck.filter((id) => id !== forcedStartRoom)];
    }
    firstRoomId = pickRoomForWave(1);
  }
  applyArenaMap(firstRoomId);
  renderStaticArena();
  if (typeof clearArenaHazards === 'function') clearArenaHazards();
  particles.length = 0;
  floatingTexts.length = 0;
  ghosts.length = 0;
  slashTrails.length = 0;
  fireRings.length = 0;
  projectiles.length = 0;
  fireZones.length = 0;
  groundWaves.length = 0;
  magmaWalls.length = 0;
  archerClones.length = 0;
  necroEruptions.length = 0;
  golemDrops.length = 0;
  necroCutscene = null;
  clearPaladinState();
  if (typeof clearJjkWorldState === 'function') clearJjkWorldState();
  if (typeof resetJjkBattleTimers === 'function') resetJjkBattleTimers();
  if (typeof resetAltarState === 'function') resetAltarState();
  if (typeof resetMatchEndVote === 'function') resetMatchEndVote();
  ui.combatLog.innerHTML = '';

  // Перемешиваем колоду врагов, чтобы каждый новый забег порядок был другим
  window.EnemyCatalog.resetDeck();

  gameTime = 0;
  pvpElapsed = 0;
  waveNumber = 1;
  waveClearTimer = 0;
  hitstopTimer = 0;
  shakeTime = 0;
  shakeIntensity = 0;
  gameOver = false;
  attackSeqId = 0;
  runRecorded = false;
  chapterVictoryRecorded = false;
  lastRecordedWaveInRun = 0;
  devTaintedRun = hasActiveDevCheats();

  stats = {
    hitsLanded: 0,
    hitsTaken: 0,
    parries: 0,
    blocks: 0,
    punishesTaken: 0,
    dodges: 0,
    kills: 0
  };
  shopState = { open: false, wave: 0, offers: [] };

  const activeIds = getConnectedPlayerIds();
  let pvpCrossTierLog = '';

  if (gameMode === 'training') {
    if (typeof setupTrainingArena === 'function') {
      setupTrainingArena();
    }
  } else if (gameMode === 'solo') {
    players = [createPlayer('p1', TILE * 5.0, WORLD_H * 0.5, 0)];
    enemies = [];
  } else if (gameMode === 'pvp') {
    // Расстановка для 2 или 3 дуэлянтов
    const pvpSpawns = {
      p1: { x: TILE * 4.8, y: WORLD_H * 0.5, a: 0 },
      p2: { x: WORLD_W - TILE * 4.8, y: WORLD_H * 0.5, a: PI },
      p3: { x: WORLD_W * 0.5, y: TILE * 3.2, a: PI * 0.5 }
    };
    if (activeIds.length >= 3) {
      pvpSpawns.p1 = { x: TILE * 5.0, y: WORLD_H * 0.68, a: -0.45 };
      pvpSpawns.p2 = { x: WORLD_W - TILE * 5.0, y: WORLD_H * 0.68, a: PI + 0.45 };
      pvpSpawns.p3 = { x: WORLD_W * 0.5, y: TILE * 3.0, a: PI * 0.5 };
    }
    players = activeIds.map((pid) => {
      const sp = pvpSpawns[pid] || pvpSpawns.p1;
      return createPlayer(pid, sp.x, sp.y, sp.a);
    });
    if (typeof applyPvpCrossTierBalance === 'function') {
      pvpCrossTierLog = applyPvpCrossTierBalance({ silent: true }) || '';
    }
    enemies = [];
  } else {
    // Кооператив для 2 или 3 союзников
    const coopSpawns =
      activeIds.length >= 3
        ? {
            p1: { x: TILE * 4.6, y: WORLD_H * 0.28, a: 0 },
            p2: { x: TILE * 4.6, y: WORLD_H * 0.5, a: 0 },
            p3: { x: TILE * 4.6, y: WORLD_H * 0.72, a: 0 }
          }
        : {
            p1: { x: TILE * 4.6, y: WORLD_H * 0.38, a: 0 },
            p2: { x: TILE * 4.6, y: WORLD_H * 0.62, a: 0 }
          };
    players = activeIds.map((pid) => {
      const sp = coopSpawns[pid] || coopSpawns.p1;
      return createPlayer(pid, sp.x, sp.y, sp.a);
    });
    enemies = [];
  }

  // Синхронизируем счётчики дискретных команд
  if (typeof resetJjkBattleTimers === 'function') resetJjkBattleTimers();
  for (const p of players) {
    const inp = p.id === 'p1' ? localInput : remoteInputs[p.id];
    if (inp) {
      p.lastAtkSeq = inp.atkSeq;
      p.lastAltSeq = inp.altSeq || 0;
      p.lastSkillSeq = inp.skillSeq || 0;
      p.lastExtraSkillSeq = inp.extraSkillSeq || 0;
      p.lastSuperSeq = inp.superSeq || 0;
      p.lastJjkSlotSeq = inp.jjkSlotSeq || 0;
      p.lastDodgeSeq = inp.dodgeSeq;
      p.lastPotSeq = inp.potSeq;
    }
  }

  ui.overlay.classList.add('hidden');
  ui.overlayTitle.classList.remove('victory');

  if (gameMode === 'solo' || gameMode === 'coop') {
    placePlayersAtEntrance();
  }
  snapCameraToMe();

  if (net.isHost()) {
    net.send({
      t: 'ev',
      ev: { k: 'reset', mode: gameMode, mapId: currentMapId, diff: selectedDifficulty, pvpScore, tainted: devTaintedRun }
    });
  }

  if (
    hasStartedGame &&
    (gameMode === 'solo' || gameMode === 'coop') &&
    !devTaintedRun &&
    window.ProgressStore
  ) {
    const heroId = getLocalHeroIdForProgress();
    window.ProgressStore.recordRunStart(heroId, selectedDifficulty);
    window.ProgressStore.recordWaveReached(heroId, 1);
    lastRecordedWaveInRun = 1;
  }

  const diffCfg = getDifficultyCfg();
  if (gameMode === 'training') {
    // Тренировочная арена уже инициализирована в setupTrainingArena()
  } else if (gameMode === 'solo') {
    addLogLocal(`Арена: ${currentMap.name} • Сложность: ${diffCfg.name}.`, 'steel');
    spawnWave(1);
  } else if (gameMode === 'pvp') {
    const label = players.length >= 3 ? 'Схватка 1×1×1 началась! Каждый сам за себя.' : 'Дуэль 1 на 1 началась!';
    emitLog(`Арена: ${currentMap.name}. ${label}`, 'gold');
    if (pvpCrossTierLog) {
      emitLog(pvpCrossTierLog, 'gold');
    }
  } else {
    emitLog(`Арена: ${currentMap.name} • Сложность: ${diffCfg.name}.`, 'steel');
    spawnWave(1);
  }

  if (net.isHost()) {
    sendSnapshot();
  }
  syncHud();
}


function handleEntityDeath(victim, killer) {
  if (typeof isHakariJackpotImmortal === 'function' && isHakariJackpotImmortal(victim)) {
    victim.hp = Math.max(1, victim.hp);
    return;
  }
  if (typeof tryTriggerGetoSpiritSwap === 'function' && tryTriggerGetoSpiritSwap(victim, Math.max(1, victim.maxHp))) {
    victim.hp = Math.max(1, victim.hp);
    return;
  }
  if (victim.isGetoSpirit) {
    victim.state = 'dead';
    victim.hp = 0;
    emitParticles(victim.x, victim.y, '#9333ea', 16, 30, 145, 0.2, 0.48, 3.4);
    emitSfx('dodge');
    return;
  }
  if (victim.isFpSkeleton && typeof onFallenPaladinSkeletonDeath === 'function') {
    onFallenPaladinSkeletonDeath(victim);
    return;
  }
  if (gameMode === 'training' && typeof handleTrainingEntityDeath === 'function' && handleTrainingEntityDeath(victim, killer)) {
    return;
  }
  if (typeof tryTriggerSecondWind === 'function' && tryTriggerSecondWind(victim)) {
    return;
  }
  victim.state = 'dead';
  victim.blocking = false;
  victim.mahoragaLeapZ = 0;
  victim.waxiddJumpZ = 0;
  victim.springJumpZ = 0;
  victim.springKnockTimer = 0;
  victim.waxiddRmbHolding = false;
  victim.waxiddRmbHold = 0;
  victim.gravRmbHolding = false;
  victim.gravRmbHold = 0;
  if (typeof abortOrFinalizeStylenismoDraw === 'function') {
    abortOrFinalizeStylenismoDraw(victim, true);
  }
  victim.gravDrawTimer = 0;
  victim.gravDrawArcId = '';
  victim.mahoragaExhaustTimer = 0;
  victim.hakariGambleStanceTimer = 0;
  victim.hakariGambleBank = 0;
  victim.hakariTripleTimer = 0;
  victim.hakariExhaustTimer = 0;
  victim.itadoriExhaustTimer = 0;
  victim.itadoriDivMarkTimer = 0;
  victim.itadoriDivMarkOwner = '';
  if (victim.isPlayer && typeof resetMahoragaAdaptation === 'function') {
    resetMahoragaAdaptation(victim);
  }
  emitHitstop(0.11);
  emitShake(10, 0.35);
  const bloodAngle =
    killer && typeof killer.x === 'number' && typeof killer.y === 'number'
      ? Math.atan2(victim.y - killer.y, victim.x - killer.x)
      : typeof victim.angle === 'number'
        ? victim.angle + PI
        : 0;
  emitBlood(victim.x, victim.y, bloodAngle, true);
  emitParticles(victim.x, victim.y, '#9c171b', 26, 40, 220, 0.3, 0.75, 4);

  if (!victim.isPlayer) {
    stats.kills++;
    if (killer && killer.isPlayer) recordPlayerStat(killer, 'kills', 1);
    if (gameMode === 'solo' || gameMode === 'coop') {
      if (!devTaintedRun && window.ProgressStore) {
        window.ProgressStore.recordKill(victim.archetype);
      }
      if (gameMode === 'coop') {
        sendNetEvent({ k: 'kill', arch: victim.archetype, tainted: devTaintedRun });
      }
    }
    emitLog(`${victim.name} повержен!`, 'gold');
    // «Кровь битвы»: убийство обычного моба ближником в PvE восстанавливает +6 ОЗ
    const isRegularMob =
      !victim.isBoss &&
      !victim.isTrainingDummy &&
      victim.archetype !== 'miniboss_necro' &&
      victim.archetype !== 'miniboss_paladin' &&
      victim.archetype !== 'boss_knight';
    if (isRegularMob && killer && typeof isMeleeHeroForPveBalance === 'function' && isMeleeHeroForPveBalance(killer)) {
      const killerEnt = players.find((pl) => pl.id === killer.id) || killer;
      if (killerEnt && killerEnt.state !== 'dead' && killerEnt.hp > 0) {
        const bloodHeal = Math.min(6, Math.max(0, killerEnt.maxHp - killerEnt.hp));
        if (bloodHeal > 0) {
          killerEnt.hp += bloodHeal;
          emitParticles(killerEnt.x, killerEnt.y, '#7fe0a0', 8, 20, 95, 0.16, 0.36, 2.6);
          emitText(killerEnt.x, killerEnt.y - 38, `+${bloodHeal} ОЗ`, '#7fe0a0', 0.9);
        }
      }
    }
  } else {
    recordPlayerStat(victim, 'deaths', 1);
    if (gameMode === 'pvp' && killer && killer.isPlayer && killer.id !== victim.id) {
      recordPlayerStat(killer, 'kills', 1);
    }
    emitLog(`${victim.name} пал на каменные плиты!`, 'blood');
  }

  if (victim.archetype === 'bone_golem') {
    // Если игрок убил Костяного Голема раньше 40 секунд — неуязвимый щит Некроманта сразу спадает!
    for (const en of enemies) {
      if (en.archetype === 'miniboss_necro' && en.state !== 'dead' && en.necroShieldInvuln) {
        en.necroShieldInvuln = false;
        en.necroShieldTimer = 0;
        en.necroShieldHp = 0;
        en.necroShieldMax = 0;
        en.necroDesperateFinal = true;
        en.necroEruptCd = 0.6;
        en.necroSummonCd = 0.4;
        emitSfx('guardBreak');
        emitShake(7, 0.25);
        emitText(en.x, en.y - 46, 'ЩИТ СПАЛ! ОН В ЯРОСТИ — 3 УДАРА!', '#f5d47a', 1.2);
        emitLog('Костяной Голем повержен раньше срока — щит спал, но Некромант снова бьёт шипами и призывает скелета!', 'gold');
      }
    }
  }

  if (killer && killer.isPlayer && killer.heroClass === 'fallen_paladin' && typeof onFallenPaladinKill === 'function') {
    onFallenPaladinKill(killer, victim);
  }
  if (victim && victim.heroClass === 'waxidd' && typeof onWaxiddDeath === 'function') {
    onWaxiddDeath(victim);
  }

  if (gameMode === 'solo' || gameMode === 'coop') {
    const alivePlayers = players.filter((p) => p.state !== 'dead');
    const aliveEnemies = enemies.filter((e) => e.state !== 'dead' && !e.isGetoSpirit && !e.isFpSkeleton);

    if (alivePlayers.length === 0) {
      gameOver = true;
      emitSfx('death');
      const payload = {
        mode: gameMode,
        winner: 'ai',
        wave: waveNumber,
        difficulty: selectedDifficulty,
        time: gameTime,
        stats: { ...stats },
        playerStats: buildPlayerStatsPayload()
      };
      if (gameMode === 'coop') sendNetEvent({ k: 'end', payload });
      scheduleEndOverlay(payload);
    } else if (aliveEnemies.length === 0) {
      const posInCycle = ((waveNumber - 1) % 10) + 1;
      const wasBossWave = posInCycle === 10;
      const wasMiniBossWave = posInCycle === 5;
      const isAltarWave = posInCycle === 3 || posInCycle === 6;
      emitSfx('victory');
      emitSfx('guardBreak');
      if (wasBossWave) {
        doorOpen = true;
        if (!chapterVictoryRecorded) {
          chapterVictoryRecorded = true;
          if (!devTaintedRun && window.ProgressStore) {
            window.ProgressStore.recordPveVictory(getLocalHeroIdForProgress(), selectedDifficulty, gameTime);
          } else if (devTaintedRun) {
            emitLog('Прогресс не записан: в этом забеге использовалась панель разработчика.', 'steel');
          }
          if (gameMode === 'coop') {
            sendNetEvent({
              k: 'pve_victory',
              difficulty: selectedDifficulty,
              durationSec: gameTime,
              tainted: devTaintedRun
            });
          }
        }
        emitLog(`БОСС ПОВЕРЖЕН! Зал ${waveNumber} пройден — войдите в верхние ворота для следующего круга!`, 'gold');
        emitText(WORLD_W * 0.5, WORLD_H * 0.35, 'БОСС ПОВЕРЖЕН! ▲ ВОРОТА ОТКРЫТЫ', '#f5d47a', 1.45);
      } else if (wasMiniBossWave) {
        doorOpen = true;
        emitLog(`МИНИ-БОСС ПОВЕРЖЕН! Вы получите +3 фляги при переходе в следующий зал!`, 'gold');
        emitText(WORLD_W * 0.5, WORLD_H * 0.35, 'МИНИ-БОСС ПОВЕРЖЕН! (+3 ХИЛКИ) ▲', '#e0a8ff', 1.4);
      } else if (isAltarWave) {
        const altarOpened = typeof openAltarForCycle === 'function' && openAltarForCycle();
        if (altarOpened) {
          doorOpen = false;
          const altarLabel = posInCycle === 3 ? 'АЛТАРЬ УСИЛЕНИЙ (1/2)!' : 'АЛТАРЬ УСИЛЕНИЙ (2/2)!';
          emitText(WORLD_W * 0.5, WORLD_H * 0.35, altarLabel, '#f5d47a', 1.35);
        } else {
          doorOpen = true;
          emitLog(`Зал ${waveNumber} зачищен! Пройдите в верхние ворота, чтобы идти дальше.`, 'gold');
          emitText(WORLD_W * 0.5, TILE + 76, 'ПРОХОД ОТКРЫТ ▲', '#f5d47a', 1.35);
        }
      } else {
        doorOpen = true;
        emitLog(`Зал ${waveNumber} зачищен! Пройдите в верхние ворота, чтобы идти дальше.`, 'gold');
        emitText(WORLD_W * 0.5, TILE + 76, 'ПРОХОД ОТКРЫТ ▲', '#f5d47a', 1.35);
      }
    } else if (victim.isPlayer) {
      emitLog(`${victim.name} пал! Зачистите волну, чтобы поднять его.`, 'blood');
    }
  } else if (gameMode === 'pvp') {
    const alivePlayers = players.filter((p) => p.state !== 'dead');
    if (alivePlayers.length <= 1) {
      gameOver = true;
      const winner = alivePlayers[0] ? alivePlayers[0].id : killer && killer.isPlayer ? killer.id : 'p1';
      pvpScore[winner] = (pvpScore[winner] || 0) + 1;
      emitSfx('death');
      const payload = {
        mode: 'pvp',
        winner,
        playerCount: players.length,
        pvpScore: { ...pvpScore },
        difficulty: selectedDifficulty,
        tainted: devTaintedRun,
        time: gameTime,
        stats: { ...stats },
        playerStats: buildPlayerStatsPayload()
      };
      sendNetEvent({ k: 'end', payload });
      scheduleEndOverlay(payload);
    } else {
      emitLog(`Осталось дуэлянтов в живых: ${alivePlayers.length}!`, 'gold');
    }
  }
}

function scheduleEndOverlay(payload) {
  if (endOverlayTimer) clearTimeout(endOverlayTimer);
  endOverlayTimer = setTimeout(() => {
    endOverlayTimer = null;
    showEndOverlay(payload);
  }, 650);
}

// ============================================================================
// ГОЛОСОВАНИЕ ЗА ДОСРОЧНОЕ ЗАВЕРШЕНИЕ ОНЛАЙН-БОЯ (АВТОРИТЕТНЫЙ ХОСТ)
// ============================================================================
function endMatchByConsensus() {
  if (gameOver) return;
  gameOver = true;
  if (typeof resetMatchEndVote === 'function') resetMatchEndVote();
  const payload = {
    mode: gameMode,
    winner: 'consensus',
    consensus: true,
    wave: waveNumber,
    playerCount: players.length,
    pvpScore: { ...pvpScore },
    difficulty: selectedDifficulty,
    tainted: devTaintedRun,
    time: gameTime,
    stats: { ...stats },
    playerStats: buildPlayerStatsPayload()
  };
  sendNetEvent({ k: 'end', payload });
  scheduleEndOverlay(payload);
}

function startMatchEndVote(pid) {
  if (!net.isHost()) return;
  if (!hasStartedGame || gameOver) return;
  if (typeof matchEndVote === 'undefined') return;
  if (matchEndVote.active || (matchEndVote.cooldown || 0) > 0) return;

  const initiator = players.find((p) => p && p.id === pid);
  if (!initiator || initiator.state !== 'dead') return;

  const initName = initiator.name || String(initiator.id || 'Игрок').toUpperCase();
  matchEndVote.active = true;
  matchEndVote.initiatorId = initiator.id;
  matchEndVote.initiatorName = initName;
  matchEndVote.timer = matchEndVote.maxTimer || 20;
  matchEndVote.votes = {};
  matchEndVote.votes[initiator.id] = true;

  emitLog(`${initName} предлагает завершить бой досрочно (нужно согласие всех игроков).`, 'gold');

  if (players.length > 0 && players.every((pl) => matchEndVote.votes[pl.id] === true)) {
    matchEndVote.active = false;
    matchEndVote.timer = 0;
    matchEndVote.votes = {};
    emitLog('Бой завершён досрочно по общему согласию всех игроков!', 'gold');
    endMatchByConsensus();
  }
  sendSnapshot();
}

function castMatchEndVote(pid, agree) {
  if (!net.isHost()) return;
  if (typeof matchEndVote === 'undefined' || !matchEndVote.active || gameOver) return;

  const voter = players.find((p) => p && p.id === pid);
  if (!voter) return;

  if (!agree) {
    matchEndVote.active = false;
    matchEndVote.initiatorId = '';
    matchEndVote.initiatorName = '';
    matchEndVote.votes = {};
    matchEndVote.timer = 0;
    matchEndVote.cooldown = 12;
    emitLog(`${voter.name} против досрочного завершения боя.`, 'steel');
    sendSnapshot();
    return;
  }

  matchEndVote.votes[pid] = true;
  if (players.length > 0 && players.every((pl) => matchEndVote.votes[pl.id] === true)) {
    matchEndVote.active = false;
    matchEndVote.timer = 0;
    matchEndVote.votes = {};
    emitLog('Бой завершён досрочно по общему согласию всех игроков!', 'gold');
    endMatchByConsensus();
  }
  sendSnapshot();
}

function updateMatchEndVote(dt) {
  if (!net.isHost() || typeof matchEndVote === 'undefined') return;
  if (matchEndVote.cooldown > 0) {
    matchEndVote.cooldown = Math.max(0, matchEndVote.cooldown - dt);
  }
  if (!matchEndVote.active) return;
  if (gameOver) {
    if (typeof resetMatchEndVote === 'function') resetMatchEndVote();
    return;
  }
  matchEndVote.timer = Math.max(0, matchEndVote.timer - dt);
  if (matchEndVote.timer <= 0) {
    matchEndVote.active = false;
    matchEndVote.initiatorId = '';
    matchEndVote.initiatorName = '';
    matchEndVote.votes = {};
    matchEndVote.cooldown = 10;
    emitLog('Время голосования за завершение боя истекло.', 'steel');
    sendSnapshot();
  }
}

function formatPvpScore(scoreObj, count) {
  if (count >= 3) {
    return `${scoreObj.p1 || 0} : ${scoreObj.p2 || 0} : ${scoreObj.p3 || 0}`;
  }
  return `${scoreObj.p1 || 0} : ${scoreObj.p2 || 0}`;
}

function buildPlayerStatsPayload() {
  return players.map((p) => {
    const hero = window.HeroCatalog.getHero(p.heroClass || 'knight');
    const ms = p.matchStats || createEmptyMatchStats();
    return {
      id: p.id,
      name: p.name,
      heroClass: p.heroClass || 'knight',
      heroName: hero ? hero.name : 'ГЕРОЙ',
      palette: p.palette || 'steel',
      damageDealt: Math.round(ms.damageDealt || 0),
      kills: ms.kills || 0,
      parries: ms.parries || 0,
      blocks: ms.blocks || 0,
      deaths: ms.deaths || 0
    };
  });
}

function formatMatchTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  if (s >= 60) {
    const mins = Math.floor(s / 60);
    const rem = Math.floor(s % 60);
    return `${mins}м ${rem < 10 ? '0' : ''}${rem}с`;
  }
  return `${s.toFixed(1)} с`;
}

function escapeStatHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatStatNumber(num) {
  return Math.round(Number(num) || 0).toLocaleString('ru-RU');
}

function showEndOverlay(payload) {
  ui.overlay.classList.remove('hidden');
  if (ui.overlayChangeHeroBtn) {
    ui.overlayChangeHeroBtn.textContent =
      typeof isInOnlineRoom === 'function' && isInOnlineRoom() ? 'ВЕРНУТЬСЯ В ЛОББИ' : 'ВЫБРАТЬ ДРУГОГО ГЕРОЯ';
  }
  const myId = getMyPlayerId();
  const overlayCard = ui.overlay ? ui.overlay.querySelector('.overlay-card') : null;
  const diffCfg = window.EnemyCatalog.getDifficulty(payload.difficulty || selectedDifficulty);
  const diffName = diffCfg ? diffCfg.name : 'Нормальная';
  const pStats = Array.isArray(payload.playerStats) && payload.playerStats.length > 0 ? payload.playerStats : buildPlayerStatsPayload();

  if (payload.mode === 'pvp') {
    if (overlayCard) overlayCard.classList.remove('wide');
    ui.overlayStats.classList.remove('coop-mode');
    const isConsensus = !!payload.consensus;
    const iWon = !isConsensus && payload.winner === myId;
    if (!isConsensus && !runRecorded && !devTaintedRun && !payload.tainted && window.ProgressStore) {
      runRecorded = true;
      window.ProgressStore.recordPvpResult(getLocalHeroIdForProgress(), iWon);
    }
    pvpScore = payload.pvpScore || pvpScore;
    const pCount = payload.playerCount || players.length;
    const scoreStr = formatPvpScore(pvpScore, pCount);
    if (isConsensus) {
      ui.overlaySubtitle.textContent = 'Матч завершён досрочно по соглашению всех сторон';
      ui.overlayTitle.textContent = 'БОЙ ЗАВЕРШЁН';
      ui.overlayTitle.classList.remove('victory');
      ui.overlayDesc.textContent = `${pCount >= 3 ? 'Схватка 1×1×1' : 'Дуэль 1 на 1'} • Общий счёт ${scoreStr} • Ничья по общему согласию.`;
    } else {
      ui.overlaySubtitle.textContent = `${pCount >= 3 ? 'СХВАТКА 1×1×1' : 'ДУЭЛЬ 1 НА 1'} • СЧЁТ ${scoreStr}`;
      ui.overlayTitle.textContent = iWon ? 'ВЫ ПОБЕДИЛИ' : 'ВЫ ПАЛИ';
      ui.overlayTitle.classList.toggle('victory', iWon);
      ui.overlayDesc.textContent = iWon
        ? 'Ваша сталь оказалась быстрее и точнее в этом раунде.'
        : 'Соперники переиграли вас. Поднимите щит и возьмите реванш!';
    }
    ui.overlayBtn.textContent = net.isGuest() ? 'ЗАПРОСИТЬ РЕВАНШ [R]' : 'СЛЕДУЮЩИЙ РАУНД [R]';
    ui.overlayStats.innerHTML = `
      <div class="stat-cell"><span>Время раунда</span><strong>${formatMatchTime(payload.time)}</strong></div>
      <div class="stat-cell"><span>Общий счёт</span><strong>${scoreStr}</strong></div>
      <div class="stat-cell"><span>Парирований (матч)</span><strong>${payload.stats.parries}</strong></div>
      <div class="stat-cell"><span>Блоков щитом</span><strong>${payload.stats.blocks}</strong></div>
    `;
  } else if (payload.mode === 'coop') {
    if (overlayCard) overlayCard.classList.add('wide');
    ui.overlayStats.classList.add('coop-mode');
    const isConsensus = !!payload.consensus;
    const isVictory = !isConsensus && payload.winner === 'players';
    if (isConsensus) {
      ui.overlaySubtitle.textContent = 'Матч завершён досрочно по соглашению всех сторон';
      ui.overlayTitle.textContent = 'БОЙ ЗАВЕРШЁН';
      ui.overlayTitle.classList.remove('victory');
      ui.overlayDesc.textContent = `Кооперативный забег остановлен на зале ${payload.wave || waveNumber} по общему согласию отряда.`;
    } else {
      ui.overlaySubtitle.textContent = `КООПЕРАТИВ • ЗАЛ ${payload.wave || waveNumber}`;
      ui.overlayTitle.textContent = isVictory ? 'ПОБЕДА ОТРЯДА' : 'ОТРЯД ПАЛ';
      ui.overlayTitle.classList.toggle('victory', isVictory);
      ui.overlayDesc.textContent = isVictory
        ? `Отряд покорил зал ${payload.wave || waveNumber} и сразил ${payload.stats.kills} противников!`
        : `Вы продержались до зала ${payload.wave || waveNumber} и сразили ${payload.stats.kills} стражей.`;
    }
    ui.overlayBtn.textContent = net.isGuest() ? 'ПРЕДЛОЖИТЬ РЕСТАРТ [R]' : 'НАЧАТЬ ЗАНОВО [R]';

    const rows = pStats.slice().sort((a, b) => {
      if ((b.damageDealt || 0) !== (a.damageDealt || 0)) return (b.damageDealt || 0) - (a.damageDealt || 0);
      if ((b.kills || 0) !== (a.kills || 0)) return (b.kills || 0) - (a.kills || 0);
      return String(a.id).localeCompare(String(b.id));
    });
    const maxDmg = rows.reduce((m, r) => Math.max(m, r.damageDealt || 0), 0);
    const mvpId = maxDmg > 0 && rows.length > 0 ? rows[0].id : null;

    const rowsHtml = rows
      .map((r) => {
        const isMe = r.id === myId;
        const isMvp = mvpId && r.id === mvpId;
        const pal = r.palette === 'crimson' || r.palette === 'emerald' ? r.palette : 'steel';
        const rowClasses = [isMe ? 'coop-row-me' : '', isMvp ? 'coop-row-mvp' : ''].filter(Boolean).join(' ');
        const mvpBadge = isMvp ? '<span class="mvp-badge" title="Наибольший урон в забеге">👑 MVP</span>' : '';
        const youBadge = isMe ? '<span class="you-badge">ВЫ</span>' : '';
        return `
          <tr class="${rowClasses}">
            <td class="coop-col-player">
              <div class="coop-player-cell">
                <span class="palette-dot palette-${pal}"></span>
                <div class="coop-player-meta">
                  <div class="coop-player-name">${escapeStatHtml(r.name)}${youBadge}${mvpBadge}</div>
                  <div class="coop-player-class">${escapeStatHtml(r.heroName || '')}</div>
                </div>
              </div>
            </td>
            <td class="coop-col-num coop-col-dmg">${formatStatNumber(r.damageDealt)}</td>
            <td class="coop-col-num">${r.kills || 0}</td>
            <td class="coop-col-num">${r.parries || 0}</td>
            <td class="coop-col-num coop-col-deaths">${r.deaths || 0}</td>
          </tr>
        `;
      })
      .join('');

    ui.overlayStats.innerHTML = `
      <div class="coop-run-meta">
        <span>Зал: <strong>${payload.wave || waveNumber}</strong></span>
        <span>Сложность: <strong>${escapeStatHtml(diffName)}</strong></span>
        <span>Время: <strong>${formatMatchTime(payload.time)}</strong></span>
      </div>
      <div class="coop-table-wrap">
        <table class="coop-stats-table">
          <thead>
            <tr>
              <th class="coop-col-player">Игрок</th>
              <th class="coop-col-num">Урон</th>
              <th class="coop-col-num">Убийства</th>
              <th class="coop-col-num">Парир.</th>
              <th class="coop-col-num">Смерти</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  } else {
    if (overlayCard) overlayCard.classList.remove('wide');
    ui.overlayStats.classList.remove('coop-mode');
    const isVictory = payload.winner === 'players';
    const myStat = pStats.find((r) => r.id === myId) || pStats[0] || createEmptyMatchStats();
    ui.overlaySubtitle.textContent = `ОДИНОЧНАЯ АРЕНА • ЗАЛ ${payload.wave || waveNumber}`;
    ui.overlayTitle.textContent = isVictory ? 'ПОБЕДА' : 'ВЫ ПАЛИ';
    ui.overlayTitle.classList.toggle('victory', isVictory);
    ui.overlayDesc.textContent = `Вы дошли до зала ${payload.wave || waveNumber} и сразили ${payload.stats.kills} противников. В новом забеге порядок врагов изменится!`;
    ui.overlayBtn.textContent = 'НОВЫЙ ЗАБЕГ';
    ui.overlayStats.innerHTML = `
      <div class="stat-cell"><span>Зал</span><strong>${payload.wave || waveNumber}</strong></div>
      <div class="stat-cell"><span>Сложность</span><strong>${escapeStatHtml(diffName)}</strong></div>
      <div class="stat-cell"><span>Время</span><strong>${formatMatchTime(payload.time)}</strong></div>
      <div class="stat-cell"><span>Урон</span><strong>${formatStatNumber(myStat.damageDealt)}</strong></div>
      <div class="stat-cell"><span>Убийства</span><strong>${myStat.kills != null ? myStat.kills : payload.stats.kills}</strong></div>
      <div class="stat-cell"><span>Парирования</span><strong>${myStat.parries != null ? myStat.parries : payload.stats.parries}</strong></div>
    `;
  }
}


// ============================================================================
// ГЛАВНЫЙ ЦИКЛ
// ============================================================================
let lastFrameTime = performance.now();

function refreshLocalMovementInput() {
  const modalOpen = isAnyModalOpen();
  const kb = window.GameSettings.get().keybinds;
  let ix = 0;
  let iy = 0;
  if (!modalOpen) {
    if (keys.has(kb.moveUp) || keys.has('ArrowUp')) iy -= 1;
    if (keys.has(kb.moveDown) || keys.has('ArrowDown')) iy += 1;
    if (keys.has(kb.moveLeft) || keys.has('ArrowLeft')) ix -= 1;
    if (keys.has(kb.moveRight) || keys.has('ArrowRight')) ix += 1;
  }
  localInput.ix = ix;
  localInput.iy = iy;
  localInput.block = !modalOpen && mouse.rightDown;
  localInput.atkHold = !modalOpen && mouse.leftDown;
  localInput.skillHold = !modalOpen && keys.has(kb.skill || 'KeyE');
  localInput.extraSkill = !modalOpen && keys.has(kb.extraSkill || 'KeyQ');
  localInput.superHold = !modalOpen && keys.has(kb.superSkill || 'KeyR');
  localInput.separateSuper = window.GameSettings.get().separateSuperBtn !== false;

  const me = getMyPlayer();
  if (me) {
    localInput.aim = Math.atan2(mouse.y - me.y, mouse.x - me.x);
    localInput.aimDist = clamp(Math.round(dist(me.x, me.y, mouse.x, mouse.y)), 0, 2400);
  }
}

function tick(now) {
  try {
  const rawDt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  const wMouseStart =
    typeof screenToWorld === 'function'
      ? screenToWorld(mouse.screenX ?? CANVAS_W * 0.5, mouse.screenY ?? CANVAS_H * 0.5)
      : { x: (mouse.screenX ?? CANVAS_W * 0.5) + cam.x, y: (mouse.screenY ?? CANVAS_H * 0.5) + cam.y };
  mouse.x = wMouseStart.x;
  mouse.y = wMouseStart.y;
  refreshLocalMovementInput();

  // Ставим боевую симуляцию на паузу, пока игроки находятся в онлайн-лобби или в меню одиночной игры
  const pausedInLobby = typeof isOnlineLobbyPaused === 'function' && isOnlineLobbyPaused();
  const pausedInSolo = !net.isOnline() && (!hasStartedGame || isAnyModalOpen());
  const simPaused = pausedInLobby || pausedInSolo;

  // Анимация и вращение стоячей модельки в окне выбора героя
  if (isHeroSelectOpen() && previewCtx) {
    previewTime += rawDt;
    if (previewAutoRotate && !previewDragActive) {
      previewYaw += rawDt * 0.65;
    }
    window.HeroCatalog.drawHeroFullBody(
      previewCtx,
      ui.heroPreviewCanvas.width,
      ui.heroPreviewCanvas.height,
      previewHeroId,
      previewYaw,
      previewTime
    );
  }

  if (shakeTime > 0 && !simPaused) {
    shakeTime = Math.max(0, shakeTime - rawDt);
    if (shakeTime === 0) shakeIntensity = 0;
  }

  if (hitCinematicTimer > 0 && !simPaused) {
    hitCinematicTimer = Math.max(0, hitCinematicTimer - rawDt);
  }
  const simDt =
    hitCinematicTimer > 0 && window.GameSettings.get().enableHitCinematics !== false ? rawDt * 0.36 : rawDt;

  if (pausedInLobby) {
    if (typeof updateOnlineLobbyCountdown === 'function') updateOnlineLobbyCountdown(rawDt);
    updateEffects(rawDt);
  } else if (pausedInSolo) {
    // Живые жаровни на фоне главного меню
    updateEffects(rawDt);
  } else if (net.isGuest()) {
    inputSendAccum += rawDt;
    sendGuestInput(false);

    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - rawDt);
    } else {
      interpolateGuestEntities(rawDt);
      updateEffects(rawDt);
      if (typeof updateJjkDomainShatterEffects === 'function') updateJjkDomainShatterEffects(rawDt);
    }
  } else {
    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - rawDt);
    } else {
      if (!gameOver) {
        gameTime += simDt;
      }

      if (necroCutscene) {
        updateNecroCutscene(rawDt);
        updateEffects(rawDt);
      } else if (paladinCutscene) {
        updatePaladinCutscene(rawDt);
        updateEffects(rawDt);
      } else if (colossusCutscene) {
        updateColossusCutscene(rawDt);
        updateEffects(rawDt);
      } else if (typeof isAltarModalOpen === 'function' && isAltarModalOpen()) {
        updateAltarTimer(rawDt);
        updateEffects(rawDt);
      } else {
        for (const p of players) {
          const inp = p.id === 'p1' ? localInput : remoteInputs[p.id] || makeEmptyInput(PI);
          updatePlayer(p, inp, simDt);
        }
        if (enemyGlobalSkillCd > 0) {
          enemyGlobalSkillCd = Math.max(0, enemyGlobalSkillCd - simDt);
        }
        for (const e of enemies) {
          updateEnemy(e, simDt);
        }
        updateProjectiles(simDt);
        if (!necroCutscene && !paladinCutscene && !colossusCutscene) {
          updateFireZones(simDt);
          updateGroundWaves(simDt);
          updateMagmaWalls(simDt);
          if (typeof updateJjkWorldEffects === 'function') updateJjkWorldEffects(simDt);
          if (typeof updateWaxiddWorld === 'function') updateWaxiddWorld(simDt);
          if (typeof updateStylenismoWorld === 'function') updateStylenismoWorld(simDt);
          if (typeof updateJjkBattleTimers === 'function') updateJjkBattleTimers(simDt);
          updateArcherClones(simDt);
          updateNecroEruptions(simDt);
          updateGolemDrops(simDt);
          updatePaladinBeams(simDt);
          updatePaladinSkySpears(simDt);
          updatePaladinRunes(simDt);
          updatePaladinThrownSpear(simDt);
          updateColossusHazards(simDt);
          if (typeof updateArenaHazards === 'function') updateArenaHazards(simDt);
          resolveAllOverlaps();
          if (gameMode === 'training' && typeof updateTrainingSystem === 'function') {
            updateTrainingSystem(simDt);
          }
        }

        if ((gameMode === 'solo' || gameMode === 'coop') && !gameOver && doorOpen) {
          const door = window.MapCatalog.getDoorwayInfo(currentMap);
          const steppedIn = players.some(
            (p) => p.state !== 'dead' && Math.abs(p.x - door.cx) <= door.w * 0.48 && p.y <= TILE + p.radius + 14
          );
          if (steppedIn) {
            advanceToNextRoom();
          }
        }

        updateEffects(simDt);
      }
    }

    if (net.isHost()) {
      updateMatchEndVote(rawDt);
      snapSendAccum += rawDt;
      if (snapSendAccum >= 1 / 30) {
        snapSendAccum = 0;
        sendSnapshot();
      }
    }
  }

  if (roomTransitionAlpha > 0) {
    roomTransitionAlpha = Math.max(0, roomTransitionAlpha - rawDt * 2.2);
  }
  const focusForCam = getCameraFocusPlayer();
  const targetCam = computeTargetCamera(focusForCam);
  if (WORLD_W > CANVAS_W) {
    cam.x = lerp(cam.x, targetCam.x, Math.min(1, rawDt * 9));
  } else {
    cam.x = targetCam.x;
  }
  if (WORLD_H > CANVAS_H) {
    cam.y = lerp(cam.y, targetCam.y, Math.min(1, rawDt * 9));
  } else {
    cam.y = targetCam.y;
  }
  const wMouseEnd =
    typeof screenToWorld === 'function'
      ? screenToWorld(mouse.screenX ?? CANVAS_W * 0.5, mouse.screenY ?? CANVAS_H * 0.5)
      : { x: (mouse.screenX ?? CANVAS_W * 0.5) + cam.x, y: (mouse.screenY ?? CANVAS_H * 0.5) + cam.y };
  mouse.x = wMouseEnd.x;
  mouse.y = wMouseEnd.y;

  render();
  syncHud();
  } catch (err) {
    console.error('[Ash & Steel tick error]', err);
  } finally {
    requestAnimationFrame(tick);
  }
}


// Инициализация
applySettingsToUi(window.GameSettings.get());
resetGame('solo');
syncLobbyUi();
openMainMenu();
requestAnimationFrame(tick);

