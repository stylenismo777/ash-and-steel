'use strict';
// СЕТЕВАЯ РАССЫЛКА СОБЫТИЙ И СИНХРОНИЗАЦИЯ СНАПШОТОВ (ХОСТ <-> ГОСТИ)

function triggerHitCinematicLocal(x, y, dur = 0.5) {
  if (window.GameSettings.get().enableHitCinematics === false) return;
  hitCinematicFocus = { x, y };
  hitCinematicMax = dur;
  hitCinematicTimer = Math.max(hitCinematicTimer, dur);
}

function emitHitCinematic(x, y, dur = 0.5) {
  triggerHitCinematicLocal(x, y, dur);
  sendNetEvent({ k: 'hitCin', x: Math.round(x), y: Math.round(y), dur });
}

function clearColossusState() {
  colossusTotems.length = 0;
  colossusTotemBlasts.length = 0;
  colossusSpikes.length = 0;
  colossusFireRings.length = 0;
  colossusBlasters.length = 0;
  colossusDarkBeams.length = 0;
  colossusCutscene = null;
}

function clearPaladinState() {
  paladinBeams.length = 0;
  paladinSkySpears.length = 0;
  paladinSpearObstacles.length = 0;
  paladinDroppedShield = null;
  paladinRunes.length = 0;
  paladinThrownSpear = null;
  paladinCutscene = null;
  clearColossusState();
}

function spawnParticlesLocal(x, y, color, count, speedMin, speedMax, lifeMin, lifeMax, size = 3) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      life: lifeMin + Math.random() * (lifeMax - lifeMin),
      maxLife: lifeMax,
      color,
      size: size * (0.65 + Math.random() * 0.7)
    });
  }
}

function spawnSparksLocal(x, y, angle, color, count, speed = 240) {
  for (let i = 0; i < count; i++) {
    const a = angle + (Math.random() - 0.5) * 1.3;
    const spd = speed * (0.45 + Math.random() * 0.9);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      life: 0.16 + Math.random() * 0.22,
      maxLife: 0.38,
      color,
      size: 2.2 + Math.random() * 2.2
    });
  }
}

// Объёмные каменные осколки с подскоком, вращением и контактной тенью
function spawnDebrisLocal(x, y, count = 10, color = '#6e645b', speedMin = 85, speedMax = 260, size = 4.5) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    const maxLife = 0.45 + Math.random() * 0.42;
    particles.push({
      isDebris: true,
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      z: 3 + Math.random() * 8,
      vz: 95 + Math.random() * 145,
      rot: Math.random() * TAU,
      vrot: (Math.random() - 0.5) * 16,
      life: maxLife,
      maxLife,
      color,
      size: size * (0.65 + Math.random() * 0.75)
    });
  }
}

function addFloatingTextLocal(x, y, text, color = '#e4d8c8', scale = 1) {
  floatingTexts.push({
    x,
    y,
    text,
    color,
    scale,
    life: 0.95,
    maxLife: 0.95,
    vy: -36
  });
}

function addLogLocal(text, tone = '') {
  const el = document.createElement('div');
  el.className = `log-entry ${tone}`;
  el.textContent = text;
  ui.combatLog.prepend(el);
  while (ui.combatLog.children.length > 5) {
    ui.combatLog.lastElementChild.remove();
  }
}

function sendNetEvent(ev) {
  if (net.isHost()) {
    net.send({ t: 'ev', ev });
  }
}

function emitSfx(name) {
  sfx.playByName(name);
  sendNetEvent({ k: 'sfx', name });
}

function emitShake(intensity, duration) {
  shakeIntensity = Math.max(shakeIntensity, intensity);
  shakeTime = Math.max(shakeTime, duration);
  sendNetEvent({ k: 'shake', intensity, duration });
}

function emitHitstop(dur) {
  hitstopTimer = Math.max(hitstopTimer, dur);
  sendNetEvent({ k: 'hitstop', dur });
}

function emitSlash(x, y, angle, arc, dir, reach, color, life) {
  slashTrails.push({ x, y, angle, arc, dir, reach, color, life, maxLife: life });
  sendNetEvent({ k: 'slash', x, y, angle, arc, dir, reach, color, life });
}

function emitFireRing(x, y, maxRadius, life = 0.28, theme = 'flame') {
  fireRings.push({ x, y, maxRadius, life, maxLife: life, theme });
  sendNetEvent({ k: 'fireRing', x, y, maxRadius, life, theme });
}

function emitSparks(x, y, angle, color, count, speed) {
  spawnSparksLocal(x, y, angle, color, count, speed);
  sendNetEvent({ k: 'sparks', x, y, angle, color, count, speed });
}

function emitParticles(x, y, color, count, speedMin, speedMax, lifeMin, lifeMax, size) {
  spawnParticlesLocal(x, y, color, count, speedMin, speedMax, lifeMin, lifeMax, size);
  sendNetEvent({ k: 'particles', x, y, color, count, speedMin, speedMax, lifeMin, lifeMax, size });
}

function emitBlood(x, y, angle, heavy) {
  stampBloodDecal(x, y, angle, heavy);
  sendNetEvent({ k: 'blood', x, y, angle, heavy });
}

function emitGroundCrack(x1, y1, x2, y2, width, seed = 0) {
  stampGroundCrack(x1, y1, x2, y2, width, seed);
  sendNetEvent({ k: 'groundCrack', x1, y1, x2, y2, width, seed });
}

function emitWallCrack(x, y, angle) {
  stampWallCrack(x, y, angle);
  sendNetEvent({ k: 'wallCrack', x, y, angle });
}

function emitCraterCircle(x, y, radius) {
  stampCraterCircle(x, y, radius);
  sendNetEvent({ k: 'craterCircle', x, y, radius });
}

function emitImpactCrater(x, y, radius = 56, style = 'stone', seed = 0) {
  const finalSeed = seed || Math.floor(Math.random() * 900000) + 1;
  stampImpactCrater(x, y, radius, style, finalSeed);
  sendNetEvent({ k: 'impactCrater', x: Math.round(x), y: Math.round(y), radius: Math.round(radius), style, seed: finalSeed });
}

function emitDebris(x, y, count = 10, color = '#6e645b', speedMin = 85, speedMax = 260, size = 4.5) {
  spawnDebrisLocal(x, y, count, color, speedMin, speedMax, size);
  sendNetEvent({ k: 'debris', x: Math.round(x), y: Math.round(y), count, color, speedMin, speedMax, size });
}

function emitDestroyPillar(rect, customLog = null) {
  if (!rect || rect.kind !== 'pillar') return false;
  if (!destroyObstaclePillarLocal(rect.x, rect.y, rect.w, rect.h)) return false;
  sendNetEvent({ k: 'destroyPillar', x: rect.x, y: rect.y, w: rect.w, h: rect.h });
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  // Мощный разлёт каменных кирпичей, осколков, пыли и искр при обрушении колонны
  emitDebris(cx, cy, 18, '#6e645b', 110, 340, 5.4);
  emitParticles(cx, cy, '#4d453f', 10, 140, 440, 0.3, 0.74, 4.0);
  emitParticles(cx, cy, '#8c8176', 8, 120, 360, 0.32, 0.72, 3.6);
  emitParticles(cx, cy, '#7c7268', 8, 45, 165, 0.45, 0.86, 6.4);
  emitParticles(cx, cy, '#ff8438', 9, 85, 260, 0.22, 0.48, 3.2);
  emitShake(8.5, 0.26);
  emitSfx('guardBreak');
  emitText(cx, cy - 18, 'ПРЕГРАДА РАЗРУШЕНА!', '#ffb469', 1.05);
  if (customLog === null) {
    emitLog('Железный Колосс сокрушил каменную преграду на арене!', 'blood');
  } else if (customLog) {
    emitLog(customLog, 'gold');
  }
  return true;
}

function isBossTransitionInvuln(entity) {
  return !!(entity && entity.archetype === 'boss_knight' && entity.state === 'windup' && entity.attackType === 'boss_phase2');
}

function emitText(x, y, text, color, scale = 1) {
  addFloatingTextLocal(x, y, text, color, scale);
  sendNetEvent({ k: 'text', x, y, text, color, scale });
}

function emitLog(text, tone = '') {
  addLogLocal(text, tone);
  sendNetEvent({ k: 'log', text, tone });
}


// ============================================================================
// СЕТЕВАЯ СИНХРОНИЗАЦИЯ (ХОСТ -> ГОСТИ, ГОСТИ -> ХОСТ)
// ============================================================================
function serializeEntity(e) {
  return {
    id: e.id,
    p: e.isPlayer ? 1 : 0,
    n: e.name,
    pal: e.palette || e.archetype || 'guard',
    arch: e.archetype || '',
    hc: e.heroClass || '',
    wk: e.weaponKind || '',
    boss: e.isBoss ? 1 : 0,
    bp: e.bossPhase || 1,
    cb: e.crossbowLoaded ? 1 : 0,
    np: e.necroPhase || 1,
    shHp: Math.round((e.necroShieldHp || 0) * 10) / 10,
    shMax: e.necroShieldMax || 0,
    shT: Math.round((e.necroShieldTimer || 0) * 10) / 10,
    shInv: e.necroShieldInvuln ? 1 : 0,
    nh: e.necroHitsLeft || 0,
    ga: e.golemAirborne ? 1 : 0,
    nau: Math.round((e.nauseaTimer || 0) * 100) / 100,
    inv: Math.round((e.invertTimer || 0) * 100) / 100,
    dis: Math.round((e.disorientTimer || 0) * 100) / 100,
    fls: Math.round((e.flashBlindTimer || 0) * 100) / 100,
    bfl: Math.round((e.blackFlashTimer || 0) * 100) / 100,
    ap: (e.armorPierceTimer || 0) > 0 ? 1 : 0,
    cSt: e.colossusStage || 1,
    cSh: Math.round((e.colossusShieldTimer || 0) * 100) / 100,
    cDd: e.colossusDodgeDir || 1,
    cDs: e.colossusDualSwords ? 1 : 0,
    cIn: e.colossusIntangible ? 1 : 0,
    cbL: e.crossbowLeftLoaded ? 1 : 0,
    cbR: e.crossbowRightLoaded ? 1 : 0,
    chg: Math.round((e.chargeTimer || 0) * 100) / 100,
    sUlt: e.samuraiUltActive ? 1 : 0,
    sStT: Math.round((e.samuraiStanceTimer || 0) * 10) / 10,
    sSt: e.samuraiStacks || 0,
    wSlw: (e.woundSlowTimer || 0) > 0 ? 1 : 0,
    vSlw: (e.voidSlowTimer || 0) > 0 ? 1 : 0,
    gInf: Math.round((e.gojoInfinityTimer || 0) * 100) / 100,
    gPur: Math.round((e.gojoPurpleCd || 0) * 10) / 10,
    gObCd: Math.round((e.gojoOrbitCd || 0) * 10) / 10,
    gRcCd: Math.round((e.gojoRedChargeCd || 0) * 10) / 10,
    gP2Cd: Math.round((e.gojoPurple200Cd || 0) * 10) / 10,
    gChK: e.gojoChargeKind || '',
    gChT: Math.round((e.gojoChargeTimer || 0) * 100) / 100,
    gObT: Math.round((e.gojoOrbitTimer || 0) * 100) / 100,
    gObA: Math.round((e.gojoOrbitAngle || 0) * 1000) / 1000,
    gObR: Math.round(e.gojoOrbitRadius || 75),
    gBrO: Math.round((e.gojoBrainOverheatTimer || 0) * 100) / 100,
    gRev: Math.round((e.gojoReverseTimer || 0) * 100) / 100,
    sChg: Math.round((e.sukunaCharge || 0) * 100) / 100,
    sStCd: Math.round((e.sukunaStormCd || 0) * 10) / 10,
    sStCh: Math.round((e.sukunaStormCharge || 0) * 100) / 100,
    sExh: Math.round((e.sukunaExhaustTimer || 0) * 100) / 100,
    mRot: Math.round((e.mahoWheelRot || 0) * 1000) / 1000,
    mFls: Math.round((e.mahoWheelFlash || 0) * 100) / 100,
    mBuf: Math.round((e.mahoAdaptBuffTimer || 0) * 100) / 100,
    mRr: Math.round((e.mahoRoarSpeedTimer || 0) * 100) / 100,
    jAdS: e.jjkAdaptStacks || 0,
    jAdC: e.jjkAdaptCat || '',
    jPr: e.jjkPierceReady ? 1 : 0,
    jLt: e.jjkLastTech || '',
    itBf: Math.round((e.itadoriBfCd || 0) * 100) / 100,
    tjW: e.tojiWeapon || 'dagger',
    tjAw: e.tojiAwakened ? 1 : 0,
    tjLg: Math.round((e.tojiAwakenLinger || 0) * 10) / 10,
    tjHc: e.tojiHitCount || 0,
    mhSt: e.mahitoStacks || 0,
    slm: Math.round((e.slimeTimer || 0) * 10) / 10,
    mhIm: Math.round((e.mahitoSlimeImmunity || 0) * 10) / 10,
    mhTf: Math.round((e.mahitoTrueFormTimer || 0) * 10) / 10,
    mhCr: (e.mahitoCurseTimer || 0) > 0 ? 1 : 0,
    ksAu: e.kashimoAuraActive ? 1 : 0,
    ksAm: Math.round((e.kashimoAmberTimer || 0) * 10) / 10,
    ksEx: Math.round((e.kashimoExhaustTimer || 0) * 10) / 10,
    ksSh: (e.kashimoShockTimer || 0) > 0 ? 1 : 0,
    ksSl: (e.kashimoAuraSlowTimer || 0) > 0 ? 1 : 0,
    ksCbCd: Math.round((e.kashimoChargedBoltCd || 0) * 10) / 10,
    ksChT: Math.round((e.kashimoChargeTimer || 0) * 100) / 100,
    ksInv: Math.round((e.kashimoInvertTimer || 0) * 100) / 100,
    invC: Math.round((e.invertControlTimer || 0) * 10) / 10,
    hkSt: e.hakariStance || 'phys',
    hkStT: Math.round((e.hakariStanceTimer || 0) * 10) / 10,
    hkHm: e.hakariLastHitMode || 'phys',
    hkJp: Math.round((e.hakariJackpotTimer || 0) * 10) / 10,
    hkBf: Math.round((e.hakariBuffTimer || 0) * 10) / 10,
    hkSh: Math.round(e.hakariShieldHp || 0),
    hkShT: Math.round((e.hakariShieldTimer || 0) * 10) / 10,
    hkPt: Math.round((e.hakariPity || 0) * 100) / 100,
    hkWk: (e.hakariWeakenTimer || 0) > 0 ? 1 : 0,
    hkUn: (e.hakariUnluckyTimer || 0) > 0 ? 1 : 0,
    ytCt: e.yutaCopiedTech || '',
    ytPl: e.isPlayer && e.heroClass === 'yuta' && Array.isArray(e.yutaTechPool) ? e.yutaTechPool : undefined,
    ytCd: Math.round((e.yutaCopyCd || 0) * 10) / 10,
    ytRx: e.isPlayer && e.heroClass === 'yuta' ? Math.round(e.yutaRikaX !== undefined ? e.yutaRikaX : e.x) : undefined,
    ytRy: e.isPlayer && e.heroClass === 'yuta' ? Math.round(e.yutaRikaY !== undefined ? e.yutaRikaY : e.y) : undefined,
    ytRt: Math.round((e.yutaRikaStrikeTimer || 0) * 100) / 100,
    ytRa: e.isPlayer && e.heroClass === 'yuta' ? Math.round((e.yutaRikaStrikeAngle || 0) * 100) / 100 : undefined,
    gtSp: e.getoSelectedSpirit || 0,
    gtHc: e.getoHitCount || 0,
    gtSw: Math.round((e.getoSwapCd || 0) * 10) / 10,
    gtSl: (e.getoSlowTimer || 0) > 0 ? 1 : 0,
    gCds:
      e.isPlayer && e.heroClass === 'geto' && e.getoSpiritCds
        ? Object.fromEntries(
            Object.entries(e.getoSpiritCds)
              .filter(([, v]) => typeof v === 'number' && v > 0.05)
              .map(([k, v]) => [k, Math.round(v * 10) / 10])
          )
        : undefined,
    dcT: e.isPlayer && (e.jjkDomCastTimer || 0) > 0 ? Math.round(e.jjkDomCastTimer * 100) / 100 : 0,
    dcM: e.isPlayer && (e.jjkDomCastTimer || 0) > 0 ? Math.round((e.jjkDomCastMax || 1.6) * 100) / 100 : 0,
    dcK: e.isPlayer && (e.jjkDomCastTimer || 0) > 0 ? e.jjkDomCastKind || '' : '',
    supCd: Math.round((e.superSkillCd || 0) * 10) / 10,
    supCT: (e.superCastTimer || 0) > 0 ? Math.round(e.superCastTimer * 100) / 100 : 0,
    supCM: (e.superCastTimer || 0) > 0 ? Math.round((e.superCastMax || 1) * 100) / 100 : 0,
    supCK: (e.superCastTimer || 0) > 0 ? e.superCastKind || '' : '',
    supCX: (e.superCastTimer || 0) > 0 ? Math.round(e.superCastX || 0) : 0,
    supCY: (e.superCastTimer || 0) > 0 ? Math.round(e.superCastY || 0) : 0,
    supCA: (e.superCastTimer || 0) > 0 ? Math.round((e.superCastAngle || 0) * 1000) / 1000 : 0,
    ytRkCd: Math.round((e.yutaRikaCooldown || 0) * 10) / 10,
    tjWnd: Math.round((e.tojiWindedTimer || 0) * 10) / 10,
    tjBlz: Math.round((e.tojiBlitzTimer || 0) * 100) / 100,
    mhWrm: Math.round((e.mahitoWormTimer || 0) * 100) / 100,
    mhExh: Math.round((e.mahitoExhaustTimer || 0) * 10) / 10,
    gtExh: Math.round((e.getoSuperExhaustTimer || 0) * 10) / 10,
    mhLpZ: Math.round((e.mahoragaLeapZ || 0) * 10) / 10,
    mhLExh: Math.round((e.mahoragaExhaustTimer || 0) * 10) / 10,
    hkGmT: Math.round((e.hakariGambleStanceTimer || 0) * 100) / 100,
    hkTrp: Math.round((e.hakariTripleTimer || 0) * 10) / 10,
    hkExh: Math.round((e.hakariExhaustTimer || 0) * 10) / 10,
    itExh: Math.round((e.itadoriExhaustTimer || 0) * 10) / 10,
    itDivM: Math.round((e.itadoriDivMarkTimer || 0) * 100) / 100,
    isGs: e.isGetoSpirit ? 1 : 0,
    isFpS: e.isFpSkeleton ? 1 : 0,
    fpSkK: e.fpSkeletonKind || '',
    fpSh: e.fpShards || 0,
    fpAs: Math.round((e.fpAscendTimer || 0) * 100) / 100,
    fpSd: Math.round(e.fpShieldHp || 0),
    fpSc: Math.round((e.fpSlamCharge || 0) * 100) / 100,
    fpCd: Math.round((e.fpSlamCd || 0) * 10) / 10,
    wxJz: Math.round((Number.isFinite(e.waxiddJumpZ) ? e.waxiddJumpZ : 0) * 10) / 10,
    spJz: Math.round((Number.isFinite(e.springJumpZ) ? e.springJumpZ : 0) * 10) / 10,
    wxSc: Math.round((Number.isFinite(e.waxiddStickyCd) ? e.waxiddStickyCd : 0) * 10) / 10,
    wxSl: (e.waxiddStickySlowTimer || 0) > 0 ? 1 : 0,
    stUs: Math.round((Number.isFinite(e.gravUltSlowTimer) ? e.gravUltSlowTimer : 0) * 100) / 100,
    stOv: Math.round((Number.isFinite(e.gravOverloadTimer) ? e.gravOverloadTimer : 0) * 100) / 100,
    stSt: Number.isFinite(e.gravStacks) ? e.gravStacks : 0,
    stOc: Number.isFinite(e.gravOrbCount) ? e.gravOrbCount : 0,
    stDr: Math.round((Number.isFinite(e.gravDrawTimer) ? e.gravDrawTimer : 0) * 100) / 100,
    spK: e.spiritKind || '',
    spT: e.spiritTier || '',
    owId: e.ownerId || '',
    tm: e.team || '',
    jAdM:
      e.isPlayer && e.heroClass === 'mahoraga' && e.jjkAdaptMap
        ? Object.fromEntries(
            Object.entries(e.jjkAdaptMap)
              .filter(([, v]) => v && v.stacks > 0)
              .map(([k, v]) => [k, [v.stacks, Math.round((typeof v.lastTick === 'number' ? v.lastTick : -99) * 10) / 10]])
          )
        : undefined,
    pPh: e.paladinPhase || 1,
    pSh: Math.round((e.paladinShieldHp || 0) * 10) / 10,
    pShM: e.paladinShieldMax || 0,
    pHs: e.paladinHasShield ? 1 : 0,
    pGi: e.paladinGiantActive ? 1 : 0,
    arm: e.armor || 0,
    enr: e.enraged ? 1 : 0,
    cr: (e.counterReadyTimer || 0) > 0 ? 1 : 0,
    brn: (e.burnTimer || 0) > 0 ? 1 : 0,
    bld: (e.bleedTimer || 0) > 0 ? 1 : 0,
    slw: (e.slowTimer || 0) > 0 ? 1 : 0,
    x: Math.round(e.x * 10) / 10,
    y: Math.round(e.y * 10) / 10,
    vx: Math.round(e.vx),
    vy: Math.round(e.vy),
    a: Math.round(e.angle * 1000) / 1000,
    r: e.radius,
    hp: Math.round(e.hp * 10) / 10,
    mhp: e.maxHp,
    st: Math.round(e.stamina * 10) / 10,
    mst: e.maxStamina,
    ex: Math.round(e.exhaustedTimer * 100) / 100,
    s: e.state,
    stT: Math.round(e.stateTimer * 1000) / 1000,
    stD: Math.round(e.stateDuration * 1000) / 1000,
    blk: e.blocking ? 1 : 0,
    bst: Math.round((e.blockStartTime || 0) * 100) / 100,
    sd: e.swingDir,
    at: e.attackType || 'slash',
    ar: e.attackReach,
    aa: e.attackArc,
    ao: Math.round(e.attackOriginAngle * 1000) / 1000,
    pot: e.potions || 0,
    skCd: Math.round((e.skillCooldown || 0) * 10) / 10,
    rCd: Math.round((e.rmbCooldown || 0) * 10) / 10,
    hf: Math.round(e.hurtFlash * 100) / 100,
    sp: Math.round(e.stepPhase * 100) / 100,
    aiM: e.aiMode || '',
    aiL: e.aiLabel || '',
    aiT: e.aiLabelTone || '',
    dd: e.desiredDist || 128,
    g: e.isPlayer ? e.gold || 0 : undefined,
    upg: e.isPlayer && e.upgrades ? e.upgrades : undefined,
    ms: e.isPlayer && e.matchStats ? e.matchStats : undefined,
    bls: e.isPlayer && Array.isArray(e.blessings) ? e.blessings : undefined,
    mpot: e.isPlayer ? e.maxPotions || 5 : undefined,
    swu: e.isPlayer && e.secondWindUsedThisRoom ? 1 : 0,
    pst: e.isPlayer && (e.predatorStepTimer || 0) > 0 ? 1 : 0
  };
}

function serializeProjectile(pr) {
  return {
    id: pr.id,
    k: pr.kind,
    x: Math.round(pr.x * 10) / 10,
    y: Math.round(pr.y * 10) / 10,
    vx: Math.round(pr.vx),
    vy: Math.round(pr.vy),
    a: Math.round(pr.angle * 1000) / 1000,
    r: pr.radius,
    ch: pr.charged ? 1 : 0,
    gE: pr.gravEmpowered ? 1 : 0
  };
}

function sendSnapshot() {
  if (!net.isHost()) return;
  net.send({
    t: 'snap',
    m: gameMode,
    map: currentMapId,
    door: doorOpen ? 1 : 0,
    diff: selectedDifficulty,
    gt: Math.round(gameTime * 100) / 100,
    pe: Math.round(pvpElapsed * 10) / 10,
    w: waveNumber,
    sc: pvpScore,
    go: gameOver ? 1 : 0,
    pl: players.map(serializeEntity),
    en: enemies.map(serializeEntity),
    pr: projectiles.map(serializeProjectile),
    fz: fireZones.map((z) => ({
      id: z.id,
      x: Math.round(z.x),
      y: Math.round(z.y),
      r: z.radius,
      l: Math.round(z.life * 100) / 100,
      ml: z.maxLife
    })),
    gw: groundWaves.map((w) => ({
      id: w.id,
      x: Math.round(w.x),
      y: Math.round(w.y),
      sx: Math.round(w.startX),
      sy: Math.round(w.startY),
      a: Math.round(w.angle * 1000) / 1000,
      w: w.width,
      th: w.theme || 'flame',
      sd: w.seed || 0
    })),
    mw: magmaWalls.map((m) => ({
      id: m.id,
      x: Math.round(m.x),
      y: Math.round(m.y),
      a: Math.round(m.angle * 1000) / 1000,
      r: m.radius,
      ha: m.halfArc,
      t: m.thickness,
      l: Math.round(m.life * 100) / 100,
      ml: m.maxLife
    })),
    cl: archerClones.map((c) => ({
      id: c.id,
      o: c.ownerId,
      x: Math.round(c.x),
      y: Math.round(c.y),
      a: Math.round(c.angle * 1000) / 1000,
      r: c.radius,
      l: Math.round(c.life * 100) / 100,
      ml: c.maxLife
    })),
    er: necroEruptions.map((er) => ({
      x: Math.round(er.x),
      y: Math.round(er.y),
      r: er.radius,
      t: Math.round(er.timer * 100) / 100,
      d: er.delay || 0.85
    })),
    gd: golemDrops.map((gd) => ({
      x: Math.round(gd.x),
      y: Math.round(gd.y),
      r: gd.radius,
      t: Math.round(gd.timer * 100) / 100,
      d: gd.airTime || 1.4
    })),
    cs: necroCutscene
      ? {
          x: Math.round(necroCutscene.x),
          y: Math.round(necroCutscene.y),
          t: Math.round(necroCutscene.timer * 100) / 100,
          d: necroCutscene.duration,
          s: necroCutscene.sacSkeletons.map((sk) => ({
            x: Math.round(sk.x),
            y: Math.round(sk.y),
            ang: Math.round((sk.angle || 0) * 100) / 100,
            ap: sk.appeared ? 1 : 0,
            a: sk.alive ? 1 : 0
          }))
        }
      : null,
    pBm: paladinBeams.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), r: b.radius, t: Math.round(b.timer * 100) / 100, d: b.delay })),
    pSp: paladinSkySpears.map((s) => ({ x: Math.round(s.x), y: Math.round(s.y), r: s.radius, or: s.outerRadius || 178, t: Math.round(s.timer * 100) / 100, d: s.delay })),
    pOb: paladinSpearObstacles.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y), w: o.w, h: o.h, td: o.tiltDir })),
    pDs: paladinDroppedShield ? { x: Math.round(paladinDroppedShield.x), y: Math.round(paladinDroppedShield.y), a: Math.round(paladinDroppedShield.angle * 100) / 100 } : null,
    pRn: paladinRunes.map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), r: r.radius, v: r.variant, at: Math.round((r.armTimer || 0) * 100) / 100 })),
    pTs: paladinThrownSpear ? { o: paladinThrownSpear.ownerId, x: Math.round(paladinThrownSpear.x), y: Math.round(paladinThrownSpear.y), a: Math.round(paladinThrownSpear.angle * 100) / 100, ph: paladinThrownSpear.phase } : null,
    pCs: paladinCutscene
      ? {
          x: Math.round(paladinCutscene.x),
          y: Math.round(paladinCutscene.y),
          t: Math.round(paladinCutscene.timer * 100) / 100,
          d: paladinCutscene.duration,
          b: paladinCutscene.bishops.map((bi) => ({ x: Math.round(bi.x), y: Math.round(bi.y), a: Math.round(bi.angle * 100) / 100, v: bi.visible ? 1 : 0, c: bi.chanting ? 1 : 0 }))
        }
      : null,
    cTot: colossusTotems.map((t) => ({ id: t.id, x: Math.round(t.x), y: Math.round(t.y), hp: t.hp, mhp: t.maxHp })),
    cTb: colossusTotemBlasts.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), r: b.radius, t: Math.round(b.timer * 100) / 100, d: b.delay })),
    cSp: colossusSpikes.map((s) => ({ x: Math.round(s.x), y: Math.round(s.y), r: s.radius, t: Math.round(s.timer * 100) / 100, d: s.delay })),
    cFr: colossusFireRings.map((f) => ({ x: Math.round(f.x), y: Math.round(f.y), r: f.radius, l: Math.round(f.life * 100) / 100, ml: f.maxLife, th: f.theme || 'flame' })),
    cBl: colossusBlasters.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), a: Math.round(b.angle * 1000) / 1000, t: Math.round(b.timer * 100) / 100, ct: b.chargeTime, ft: b.fireTime, w: b.width })),
    cDb: colossusDarkBeams.map((d) => ({ x: Math.round(d.x), y: Math.round(d.y), r: d.radius, t: Math.round(d.timer * 100) / 100, d: d.delay })),
    cCs: colossusCutscene ? { k: colossusCutscene.kind, x: Math.round(colossusCutscene.x), y: Math.round(colossusCutscene.y), t: Math.round(colossusCutscene.timer * 100) / 100, d: colossusCutscene.duration, ix: Math.round(colossusCutscene.impX), iy: Math.round(colossusCutscene.impY), iv: colossusCutscene.impVisible ? 1 : 0 } : null,
    jjkD: jjkDomains.map((d) => ({
      id: d.id,
      o: d.ownerId,
      on: d.ownerName || '',
      k: d.kind,
      fm: d.fullMap ? 1 : 0,
      wc: d.wonClash ? 1 : 0,
      x: Math.round(d.x),
      y: Math.round(d.y),
      r: d.radius,
      t: Math.round(d.timer * 100) / 100,
      md: d.maxDuration,
      csT: d.casinoSpinTimer ? Math.round(d.casinoSpinTimer * 100) / 100 : 0,
      csR: d.casinoResult || ''
    })),
    jjkS: jjkSlashes.map((s) => ({ x: Math.round(s.x), y: Math.round(s.y), a: Math.round(s.angle * 1000) / 1000, l: s.len, t: Math.round(s.timer * 100) / 100, mt: s.maxTimer, h: s.heavy ? 1 : 0, c: s.color || '#ff2e4c' })),
    jjkFx: (typeof jjkSuperEffects !== 'undefined' ? jjkSuperEffects : []).map((fx) => ({
      id: fx.id,
      k: fx.kind,
      ph: fx.phase || '',
      o: fx.ownerId || '',
      x: Math.round(fx.x || 0),
      y: Math.round(fx.y || 0),
      x2: Math.round(fx.x2 || 0),
      y2: Math.round(fx.y2 || 0),
      a: Math.round((fx.angle || 0) * 1000) / 1000,
      r: Math.round(fx.radius || 0),
      r1: Math.round(fx.r1 || 0),
      r2: Math.round(fx.r2 || 0),
      hw: Math.round(fx.halfWidth || 0),
      len: Math.round(fx.length || 0),
      tr: fx.tier || 0,
      t: Math.round((fx.timer || 0) * 100) / 100,
      mt: Math.round((fx.maxTimer || 1) * 100) / 100,
      c: fx.color || '',
      pts: Array.isArray(fx.points) ? fx.points.map((pt) => [Math.round(pt.x || 0), Math.round(pt.y || 0)]) : undefined
    })),
    wxM: (typeof waxiddMines !== 'undefined' ? waxiddMines : []).map((m) => ({
      id: m.id,
      o: m.ownerId,
      tm: m.team || '',
      x: Math.round(Number.isFinite(m.x) ? m.x : 0),
      y: Math.round(Number.isFinite(m.y) ? m.y : 0),
      at: Math.round((Number.isFinite(m.armTimer) ? m.armTimer : 0) * 100) / 100,
      am: m.armed ? 1 : 0,
      tr: m.triggered ? 1 : 0,
      tt: Math.round((Number.isFinite(m.triggerTimer) ? m.triggerTimer : 0) * 100) / 100,
      r: m.radius || 88,
      rr: m.triggerRadius || 64
    })),
    wxS: (typeof waxiddStickies !== 'undefined' ? waxiddStickies : []).map((st) => ({
      id: st.id,
      o: st.ownerId,
      tm: st.team || '',
      x: Math.round(Number.isFinite(st.x) ? st.x : 0),
      y: Math.round(Number.isFinite(st.y) ? st.y : 0),
      ti: st.targetId || '',
      sk: st.stuck ? 1 : 0,
      ld: st.landed ? 1 : 0,
      ft: Math.round((Number.isFinite(st.fuseTimer) ? st.fuseTimer : 0) * 100) / 100,
      r: st.radius || 92
    })),
    wxB: (typeof waxiddBarrages !== 'undefined' ? waxiddBarrages : []).map((b) => ({
      id: b.id,
      o: b.ownerId,
      tm: b.team || '',
      x: Math.round(Number.isFinite(b.x) ? b.x : 0),
      y: Math.round(Number.isFinite(b.y) ? b.y : 0),
      tx: Math.round(Number.isFinite(b.targetX) ? b.targetX : 0),
      ty: Math.round(Number.isFinite(b.targetY) ? b.targetY : 0),
      z: Math.round(Number.isFinite(b.z) ? b.z : 0),
      r: b.radius || 82,
      d: Math.round((Number.isFinite(b.delay) ? b.delay : 0) * 100) / 100,
      fl: b.fallen ? 1 : 0
    })),
    wxSl: (typeof waxiddSalutes !== 'undefined' ? waxiddSalutes : []).map((sal) => ({
      id: sal.id,
      o: sal.ownerId,
      x: Math.round(Number.isFinite(sal.x) ? sal.x : 0),
      y: Math.round(Number.isFinite(sal.y) ? sal.y : 0),
      t: Math.round((Number.isFinite(sal.timer) ? sal.timer : 0) * 100) / 100,
      mt: Number.isFinite(sal.maxTimer) ? sal.maxTimer : 0.6,
      r: sal.radius || 130
    })),
    stA: (typeof stylenismoArcs !== 'undefined' ? stylenismoArcs : []).map((a) => ({
      id: a.id || '',
      o: a.ownerId || '',
      tm: a.team || '',
      pts: Array.isArray(a.points)
        ? a.points.map((pt) => [
            Math.round(Number.isFinite(pt && pt.x) ? pt.x : 0),
            Math.round(Number.isFinite(pt && pt.y) ? pt.y : 0)
          ])
        : [],
      l: Math.round((Number.isFinite(a.life) ? a.life : 0) * 100) / 100,
      ml: Number.isFinite(a.maxLife) ? a.maxLife : 4.5,
      dr: a.drawing ? 1 : 0
    })),
    stC: (typeof stylenismoCages !== 'undefined' ? stylenismoCages : []).map((c) => ({
      id: c.id,
      o: c.ownerId,
      tm: c.team || '',
      ti: c.targetId || '',
      cx: Math.round(Number.isFinite(c.cx) ? c.cx : 0),
      cy: Math.round(Number.isFinite(c.cy) ? c.cy : 0),
      hs: Math.round((Number.isFinite(c.halfSize) ? c.halfSize : 20) * 10) / 10,
      shs: c.startHalfSize || 120,
      ehs: c.endHalfSize || 20,
      ws: c.weakSide || 0,
      t: Math.round((Number.isFinite(c.timer) ? c.timer : 0) * 100) / 100,
      mt: c.maxTimer || 2.0
    })),
    stBH: (typeof stylenismoBlackHoles !== 'undefined' ? stylenismoBlackHoles : []).map((bh) => ({
      id: bh.id,
      o: bh.ownerId,
      tm: bh.team || '',
      x: Math.round(Number.isFinite(bh.x) ? bh.x : 0),
      y: Math.round(Number.isFinite(bh.y) ? bh.y : 0),
      pr: bh.pullRadius || 540,
      cr: bh.coreRadius || 66,
      t: Math.round((Number.isFinite(bh.timer) ? bh.timer : 0) * 100) / 100,
      mt: bh.maxTimer || 4.2
    })),
    hzS: (typeof arenaSpringTraps !== 'undefined' ? arenaSpringTraps : []).map((s) => ({
      id: s.id || '',
      x: Math.round(s.x || 0),
      y: Math.round(s.y || 0),
      r: s.radius || 22,
      tr: s.triggered ? 1 : 0,
      ta: Math.round((s.triggerAnim || 0) * 100) / 100,
      a: Math.round((s.angle || 0) * 100) / 100,
      sd: s.seed || 0
    })),
    hzB: (typeof arenaRollingBarrels !== 'undefined' ? arenaRollingBarrels : []).map((b) => ({
      id: b.id || '',
      st: b.state || 'warn',
      sd: b.side || 'left',
      x: Math.round(b.x || 0),
      y: Math.round(b.y || 0),
      dx: b.dirX || 1,
      r: b.radius || 18,
      wt: Math.round((b.warnTimer || 0) * 100) / 100,
      wm: b.warnMax || 1.2,
      rt: Math.round((b.rot || 0) * 100) / 100
    })),
    jTc: Math.round((typeof jjkTripleClashTimer === 'number' ? jjkTripleClashTimer : 0) * 100) / 100,
    clash:
      typeof jjkDualClash !== 'undefined' && jjkDualClash && jjkDualClash.active
        ? {
            a: 1,
            d1: jjkDualClash.dom1Id,
            d2: jjkDualClash.dom2Id,
            o1: jjkDualClash.owner1Id,
            o2: jjkDualClash.owner2Id,
            r: Math.round(jjkDualClash.ratio * 1000) / 1000,
            t: Math.round(jjkDualClash.timer * 100) / 100,
            mt: jjkDualClash.maxTimer || 7.0
          }
        : null,
    shop: shopState && shopState.open ? shopState : null,
    altar:
      typeof altarState !== 'undefined' && altarState && altarState.open
        ? {
            open: true,
            w: altarState.wave,
            t: Math.ceil(altarState.timeLeft || 0),
            mt: altarState.maxTime || 30,
            off: altarState.offersByPlayer,
            ch: altarState.chosenByPlayer
          }
        : null,
    ev:
      typeof matchEndVote !== 'undefined' && matchEndVote.active
        ? {
            a: 1,
            iid: matchEndVote.initiatorId || '',
            in: matchEndVote.initiatorName || '',
            v: { ...matchEndVote.votes },
            t: Math.round((matchEndVote.timer || 0) * 10) / 10
          }
        : {
            a: 0,
            cd: typeof matchEndVote !== 'undefined' ? Math.round((matchEndVote.cooldown || 0) * 10) / 10 : 0
          }
  });
}

function applySnapshot(msg) {
  gameMode = msg.m;
  const mapChanged = !!(msg.map && msg.map !== currentMapId);
  if (mapChanged) {
    applyArenaMap(msg.map);
    renderStaticArena();
    particles.length = 0;
    floatingTexts.length = 0;
    ghosts.length = 0;
    slashTrails.length = 0;
    fireRings.length = 0;
    if (typeof jjkBolts !== 'undefined' && Array.isArray(jjkBolts)) jjkBolts.length = 0;
    if (typeof jjkDomainShatterEffects !== 'undefined' && Array.isArray(jjkDomainShatterEffects)) {
      jjkDomainShatterEffects.length = 0;
    }
    roomTransitionAlpha = 0.8;
  }
  doorOpen = !!msg.door;
  if (msg.diff && window.EnemyCatalog.DIFFICULTIES[msg.diff]) {
    selectedDifficulty = msg.diff;
  }
  gameTime = msg.gt;
  if (typeof msg.pe === 'number') pvpElapsed = msg.pe;
  waveNumber = msg.w || 1;
  if (
    gameMode === 'coop' &&
    !devTaintedRun &&
    window.ProgressStore &&
    waveNumber > lastRecordedWaveInRun
  ) {
    window.ProgressStore.recordWaveReached(getLocalHeroIdForProgress(), waveNumber);
    lastRecordedWaveInRun = waveNumber;
  }
  if (msg.sc) pvpScore = msg.sc;
  gameOver = !!msg.go;
  shopState = msg.shop || { open: false, wave: 0, offers: [] };
  if (msg.ev && typeof matchEndVote !== 'undefined') {
    if (msg.ev.a) {
      matchEndVote.active = true;
      matchEndVote.initiatorId = msg.ev.iid || '';
      matchEndVote.initiatorName = msg.ev.in || '';
      matchEndVote.votes = msg.ev.v && typeof msg.ev.v === 'object' ? { ...msg.ev.v } : {};
      matchEndVote.timer = typeof msg.ev.t === 'number' ? msg.ev.t : 0;
      matchEndVote.cooldown = 0;
    } else {
      matchEndVote.active = false;
      matchEndVote.initiatorId = '';
      matchEndVote.initiatorName = '';
      matchEndVote.votes = {};
      matchEndVote.timer = 0;
      matchEndVote.cooldown = typeof msg.ev.cd === 'number' ? msg.ev.cd : 0;
    }
  }

  players = reconcileList(players, msg.pl, true);
  enemies = reconcileList(enemies, msg.en, false);
  if (mapChanged && typeof snapCameraToMe === 'function') {
    snapCameraToMe();
  }

  if (typeof altarState !== 'undefined') {
    if (msg.altar && msg.altar.open) {
      if (!altarState.open && typeof _guestPendingPickId !== 'undefined') {
        _guestPendingPickId = null;
      }
      altarState = {
        open: true,
        wave: msg.altar.w || waveNumber,
        timeLeft: typeof msg.altar.t === 'number' ? msg.altar.t : 30,
        maxTime: msg.altar.mt || 30,
        offersByPlayer: msg.altar.off || {},
        chosenByPlayer: msg.altar.ch || {}
      };
      if (typeof syncAltarModalUi === 'function') syncAltarModalUi();
    } else if (altarState.open) {
      if (typeof resetAltarState === 'function') resetAltarState();
    }
  }

  const incomingPr = Array.isArray(msg.pr) ? msg.pr : [];
  const prById = new Map(projectiles.map((p) => [p.id, p]));
  projectiles = incomingPr.map((s) => {
    let pr = prById.get(s.id);
    if (!pr) {
      pr = {
        id: s.id,
        kind: s.k,
        x: s.x,
        y: s.y,
        targetX: s.x,
        targetY: s.y,
        vx: s.vx,
        vy: s.vy,
        angle: s.a,
        radius: s.r,
        charged: !!s.ch,
        gravEmpowered: !!s.gE
      };
    } else {
      pr.targetX = s.x;
      pr.targetY = s.y;
      pr.vx = s.vx;
      pr.vy = s.vy;
      pr.angle = s.a;
      pr.radius = s.r;
      pr.charged = !!s.ch;
      pr.gravEmpowered = !!s.gE;
    }
    return pr;
  });

  const incomingFz = Array.isArray(msg.fz) ? msg.fz : [];
  fireZones = incomingFz.map((z) => ({
    id: z.id,
    x: z.x,
    y: z.y,
    radius: z.r,
    life: z.l,
    maxLife: z.ml
  }));

  const incomingGw = Array.isArray(msg.gw) ? msg.gw : [];
  groundWaves = incomingGw.map((w) => ({
    id: w.id,
    x: w.x,
    y: w.y,
    startX: w.sx,
    startY: w.sy,
    angle: w.a,
    width: w.w,
    theme: w.th || 'flame',
    seed: w.sd || 0
  }));

  const incomingMw = Array.isArray(msg.mw) ? msg.mw : [];
  magmaWalls = incomingMw.map((m) => ({
    id: m.id,
    x: m.x,
    y: m.y,
    angle: m.a,
    radius: m.r,
    halfArc: m.ha,
    thickness: m.t,
    life: m.l,
    maxLife: m.ml
  }));

  const incomingCl = Array.isArray(msg.cl) ? msg.cl : [];
  archerClones = incomingCl.map((c) => ({
    id: c.id,
    ownerId: c.o,
    x: c.x,
    y: c.y,
    angle: c.a,
    radius: c.r,
    life: c.l,
    maxLife: c.ml,
    hp: 45
  }));

  const incomingEr = Array.isArray(msg.er) ? msg.er : [];
  necroEruptions = incomingEr.map((er) => ({
    x: er.x,
    y: er.y,
    radius: er.r,
    timer: er.t,
    delay: er.d || 0.85
  }));

  const incomingGd = Array.isArray(msg.gd) ? msg.gd : [];
  golemDrops = incomingGd.map((gd) => ({
    x: gd.x,
    y: gd.y,
    radius: gd.r,
    timer: gd.t,
    airTime: gd.d || 1.4
  }));

  necroCutscene = msg.cs
    ? {
        x: msg.cs.x,
        y: msg.cs.y,
        timer: msg.cs.t,
        duration: msg.cs.d,
        sacSkeletons: (msg.cs.s || []).map((sk) => ({
          x: sk.x,
          y: sk.y,
          angle: sk.ang || 0,
          appeared: sk.ap !== undefined ? !!sk.ap : true,
          alive: !!sk.a
        }))
      }
    : null;

  paladinBeams = (Array.isArray(msg.pBm) ? msg.pBm : []).map((b) => ({ x: b.x, y: b.y, radius: b.r, timer: b.t, delay: b.d || 0.92 }));
  paladinSkySpears = (Array.isArray(msg.pSp) ? msg.pSp : []).map((s) => ({ x: s.x, y: s.y, radius: s.r, outerRadius: s.or || 178, timer: s.t, delay: s.d || 3.15 }));
  paladinSpearObstacles = (Array.isArray(msg.pOb) ? msg.pOb : []).map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, tiltDir: o.td || 1 }));
  paladinDroppedShield = msg.pDs ? { x: msg.pDs.x, y: msg.pDs.y, angle: msg.pDs.a } : null;
  paladinRunes = (Array.isArray(msg.pRn) ? msg.pRn : []).map((r) => ({ x: r.x, y: r.y, radius: r.r, variant: r.v || 0, armTimer: r.at || 0 }));
  paladinThrownSpear = msg.pTs ? { ownerId: msg.pTs.o, x: msg.pTs.x, y: msg.pTs.y, angle: msg.pTs.a, phase: msg.pTs.ph } : null;
  paladinCutscene = msg.pCs
    ? {
        x: msg.pCs.x,
        y: msg.pCs.y,
        timer: msg.pCs.t,
        duration: msg.pCs.d,
        bishops: (msg.pCs.b || []).map((bi) => ({ x: bi.x, y: bi.y, angle: bi.a, visible: !!bi.v, chanting: !!bi.c }))
      }
    : null;

  colossusTotems = (Array.isArray(msg.cTot) ? msg.cTot : []).map((t) => ({ id: t.id, x: t.x, y: t.y, hp: t.hp, maxHp: t.mhp, radius: 19, hurtFlash: 0 }));
  colossusTotemBlasts = (Array.isArray(msg.cTb) ? msg.cTb : []).map((b) => ({ x: b.x, y: b.y, radius: b.r, timer: b.t, delay: b.d || 0.38 }));
  colossusSpikes = (Array.isArray(msg.cSp) ? msg.cSp : []).map((s) => ({ x: s.x, y: s.y, radius: s.r, timer: s.t, delay: s.d || 0.95 }));
  colossusFireRings = (Array.isArray(msg.cFr) ? msg.cFr : []).map((f) => ({ x: f.x, y: f.y, radius: f.r, life: f.l, maxLife: f.ml || 3.0, theme: f.th || 'flame' }));
  colossusBlasters = (Array.isArray(msg.cBl) ? msg.cBl : []).map((b) => ({ x: b.x, y: b.y, angle: b.a, timer: b.t, chargeTime: b.ct || 0.9, fireTime: b.ft || 0.46, width: b.w || 46 }));
  colossusDarkBeams = (Array.isArray(msg.cDb) ? msg.cDb : []).map((d) => ({ x: d.x, y: d.y, radius: d.r, timer: d.t, delay: d.d || 0.88 }));
  colossusCutscene = msg.cCs ? { kind: msg.cCs.k, x: msg.cCs.x, y: msg.cCs.y, timer: msg.cCs.t, duration: msg.cCs.d, impX: msg.cCs.ix, impY: msg.cCs.iy, impVisible: !!msg.cCs.iv } : null;
  jjkDomains = (Array.isArray(msg.jjkD) ? msg.jjkD : []).map((d) => ({
    id: d.id,
    ownerId: d.o,
    ownerName: d.on || '',
    kind: d.k,
    fullMap: !!d.fm,
    wonClash: !!d.wc,
    x: d.x,
    y: d.y,
    radius: d.r,
    timer: d.t,
    maxDuration: d.md || 3.5,
    casinoSpinTimer: d.csT || 0,
    casinoResult: d.csR || ''
  }));
  jjkSlashes = (Array.isArray(msg.jjkS) ? msg.jjkS : []).map((s) => ({ x: s.x, y: s.y, angle: s.a, len: s.l, timer: s.t, maxTimer: s.mt || 0.22, heavy: !!s.h, color: s.c || '#ff2e4c' }));
  if (typeof jjkSuperEffects !== 'undefined') {
    jjkSuperEffects = (Array.isArray(msg.jjkFx) ? msg.jjkFx : []).map((fx) => ({
      id: fx.id,
      kind: fx.k,
      phase: fx.ph || '',
      ownerId: fx.o || '',
      x: fx.x || 0,
      y: fx.y || 0,
      x2: fx.x2 || 0,
      y2: fx.y2 || 0,
      angle: fx.a || 0,
      radius: fx.r || 0,
      r1: fx.r1 || 0,
      r2: fx.r2 || 0,
      halfWidth: fx.hw || 0,
      length: fx.len || 0,
      tier: fx.tr || 0,
      timer: fx.t || 0,
      maxTimer: fx.mt || 1,
      color: fx.c || '',
      points: Array.isArray(fx.pts) ? fx.pts.map((pt) => ({ x: pt[0] || 0, y: pt[1] || 0 })) : undefined
    }));
  }
  if (typeof waxiddMines !== 'undefined') {
    waxiddMines = (Array.isArray(msg.wxM) ? msg.wxM : []).map((m) => ({
      id: m.id || '',
      ownerId: m.o || '',
      team: m.tm || '',
      x: Number.isFinite(m.x) ? m.x : 0,
      y: Number.isFinite(m.y) ? m.y : 0,
      armTimer: Number.isFinite(m.at) ? m.at : 0,
      armed: !!m.am,
      triggered: !!m.tr,
      triggerTimer: Number.isFinite(m.tt) ? m.tt : 0,
      radius: Number.isFinite(m.r) ? m.r : 88,
      triggerRadius: Number.isFinite(m.rr) ? m.rr : 64
    }));
  }
  if (typeof waxiddStickies !== 'undefined') {
    waxiddStickies = (Array.isArray(msg.wxS) ? msg.wxS : []).map((st) => ({
      id: st.id || '',
      ownerId: st.o || '',
      team: st.tm || '',
      x: Number.isFinite(st.x) ? st.x : 0,
      y: Number.isFinite(st.y) ? st.y : 0,
      targetId: st.ti || '',
      stuck: !!st.sk,
      landed: !!st.ld,
      fuseTimer: Number.isFinite(st.ft) ? st.ft : 0,
      radius: Number.isFinite(st.r) ? st.r : 92
    }));
  }
  if (typeof waxiddBarrages !== 'undefined') {
    waxiddBarrages = (Array.isArray(msg.wxB) ? msg.wxB : []).map((b) => ({
      id: b.id || '',
      ownerId: b.o || '',
      team: b.tm || '',
      x: Number.isFinite(b.x) ? b.x : 0,
      y: Number.isFinite(b.y) ? b.y : 0,
      targetX: Number.isFinite(b.tx) ? b.tx : 0,
      targetY: Number.isFinite(b.ty) ? b.ty : 0,
      z: Number.isFinite(b.z) ? b.z : 0,
      radius: Number.isFinite(b.r) ? b.r : 82,
      delay: Number.isFinite(b.d) ? b.d : 0,
      fallen: !!b.fl
    }));
  }
  if (typeof waxiddSalutes !== 'undefined') {
    waxiddSalutes = (Array.isArray(msg.wxSl) ? msg.wxSl : []).map((sal) => ({
      id: sal.id || '',
      ownerId: sal.o || '',
      x: Number.isFinite(sal.x) ? sal.x : 0,
      y: Number.isFinite(sal.y) ? sal.y : 0,
      timer: Number.isFinite(sal.t) ? sal.t : 0,
      maxTimer: Number.isFinite(sal.mt) ? sal.mt : 0.6,
      radius: Number.isFinite(sal.r) ? sal.r : 130
    }));
  }
  if (typeof stylenismoArcs !== 'undefined') {
    stylenismoArcs = (Array.isArray(msg.stA) ? msg.stA : []).map((a) => ({
      id: a.id || '',
      ownerId: a.o || '',
      team: a.tm || '',
      points: Array.isArray(a.pts)
        ? a.pts.map((pt) => ({
            x: Array.isArray(pt) && Number.isFinite(pt[0]) ? pt[0] : 0,
            y: Array.isArray(pt) && Number.isFinite(pt[1]) ? pt[1] : 0
          }))
        : [],
      life: Number.isFinite(a.l) ? a.l : 0,
      maxLife: Number.isFinite(a.ml) ? a.ml : 4.5,
      drawing: !!a.dr
    }));
  }
  if (typeof stylenismoCages !== 'undefined') {
    stylenismoCages = (Array.isArray(msg.stC) ? msg.stC : []).map((c) => ({
      id: c.id || '',
      ownerId: c.o || '',
      team: c.tm || '',
      targetId: c.ti || '',
      cx: Number.isFinite(c.cx) ? c.cx : 0,
      cy: Number.isFinite(c.cy) ? c.cy : 0,
      halfSize: Number.isFinite(c.hs) ? c.hs : 20,
      startHalfSize: Number.isFinite(c.shs) ? c.shs : 120,
      endHalfSize: Number.isFinite(c.ehs) ? c.ehs : 20,
      weakSide: Number.isFinite(c.ws) ? c.ws : 0,
      timer: Number.isFinite(c.t) ? c.t : 0,
      maxTimer: Number.isFinite(c.mt) ? c.mt : 2.0
    }));
  }
  if (typeof stylenismoBlackHoles !== 'undefined') {
    stylenismoBlackHoles = (Array.isArray(msg.stBH) ? msg.stBH : []).map((bh) => ({
      id: bh.id || '',
      ownerId: bh.o || '',
      team: bh.tm || '',
      x: Number.isFinite(bh.x) ? bh.x : 0,
      y: Number.isFinite(bh.y) ? bh.y : 0,
      pullRadius: Number.isFinite(bh.pr) ? bh.pr : 540,
      coreRadius: Number.isFinite(bh.cr) ? bh.cr : 66,
      timer: Number.isFinite(bh.t) ? bh.t : 0,
      maxTimer: Number.isFinite(bh.mt) ? bh.mt : 4.2
    }));
  }
  if (typeof arenaSpringTraps !== 'undefined') {
    arenaSpringTraps = (Array.isArray(msg.hzS) ? msg.hzS : []).map((s) => ({
      id: s.id || '',
      x: Number.isFinite(s.x) ? s.x : 0,
      y: Number.isFinite(s.y) ? s.y : 0,
      radius: Number.isFinite(s.r) ? s.r : 22,
      triggered: !!s.tr,
      triggerAnim: Number.isFinite(s.ta) ? s.ta : 0,
      angle: Number.isFinite(s.a) ? s.a : 0,
      seed: Number.isFinite(s.sd) ? s.sd : 0
    }));
  }
  if (typeof arenaRollingBarrels !== 'undefined') {
    arenaRollingBarrels = (Array.isArray(msg.hzB) ? msg.hzB : []).map((b) => ({
      id: b.id || '',
      state: b.st || 'warn',
      side: b.sd || 'left',
      x: Number.isFinite(b.x) ? b.x : 0,
      y: Number.isFinite(b.y) ? b.y : 0,
      dirX: Number.isFinite(b.dx) ? b.dx : 1,
      radius: Number.isFinite(b.r) ? b.r : 18,
      warnTimer: Number.isFinite(b.wt) ? b.wt : 0,
      warnMax: Number.isFinite(b.wm) ? b.wm : 1.2,
      rot: Number.isFinite(b.rt) ? b.rt : 0
    }));
  }
  if (typeof jjkTripleClashTimer !== 'undefined') {
    jjkTripleClashTimer = typeof msg.jTc === 'number' ? msg.jTc : 0;
  }
  if (typeof jjkDualClash !== 'undefined' && jjkDualClash) {
    if (msg.clash && msg.clash.a) {
      jjkDualClash.active = true;
      jjkDualClash.dom1Id = msg.clash.d1 || '';
      jjkDualClash.dom2Id = msg.clash.d2 || '';
      jjkDualClash.owner1Id = msg.clash.o1 || '';
      jjkDualClash.owner2Id = msg.clash.o2 || '';
      jjkDualClash.ratio = typeof msg.clash.r === 'number' ? msg.clash.r : 0.5;
      jjkDualClash.timer = typeof msg.clash.t === 'number' ? msg.clash.t : 0;
      jjkDualClash.maxTimer = msg.clash.mt || 7.0;
    } else {
      jjkDualClash.active = false;
    }
  }
}

function reconcileList(currentList, incoming, isPlayerList) {
  const byId = new Map(currentList.map((e) => [e.id, e]));
  return incoming.map((s) => {
    let e = byId.get(s.id);
    if (!e) {
      e = isPlayerList
        ? createPlayer(s.id, s.x, s.y, s.a, s.pal, s.hc || 'knight')
        : createEnemy(s.id, s.x, s.y, s.arch || s.pal, 1.0);
    }
    e.name = s.n;
    e.palette = s.pal;
    e.enraged = !!s.enr;
    e.burnTimer = s.brn ? 0.5 : 0;
    e.bleedTimer = s.bld ? 0.5 : 0;
    e.slowTimer = s.slw ? 0.5 : 0;
    e.armorPierceTimer = s.ap ? 0.5 : 0;
    e.chargeTimer = s.chg || 0;
    e.samuraiUltActive = !!s.sUlt;
    e.samuraiStanceTimer = s.sStT || 0;
    e.samuraiStacks = s.sSt || 0;
    e.woundSlowTimer = s.wSlw ? 0.5 : 0;
    e.voidSlowTimer = s.vSlw ? 0.5 : 0;
    e.gojoInfinityTimer = s.gInf || 0;
    e.gojoPurpleCd = s.gPur || 0;
    e.gojoOrbitCd = s.gObCd || 0;
    e.gojoRedChargeCd = s.gRcCd || 0;
    e.gojoPurple200Cd = s.gP2Cd || 0;
    e.gojoChargeKind = s.gChK || '';
    e.gojoChargeTimer = s.gChT || 0;
    e.gojoOrbitTimer = s.gObT || 0;
    e.gojoOrbitAngle = s.gObA || 0;
    e.gojoOrbitRadius = s.gObR || 75;
    e.gojoBrainOverheatTimer = s.gBrO || 0;
    e.gojoReverseTimer = s.gRev || 0;
    e.sukunaCharge = s.sChg || 0;
    e.sukunaStormCd = s.sStCd || 0;
    e.sukunaStormCharge = s.sStCh || 0;
    e.sukunaExhaustTimer = s.sExh || 0;
    e.mahoWheelRot = s.mRot || 0;
    e.mahoWheelFlash = s.mFls || 0;
    e.mahoAdaptBuffTimer = s.mBuf || 0;
    e.mahoRoarSpeedTimer = s.mRr || 0;
    e.jjkAdaptStacks = s.jAdS || 0;
    e.jjkAdaptCat = s.jAdC || '';
    e.jjkPierceReady = !!s.jPr;
    e.jjkLastTech = s.jLt || '';
    e.itadoriBfCd = s.itBf || 0;
    e.tojiWeapon = s.tjW || 'dagger';
    e.tojiAwakened = !!s.tjAw;
    e.tojiAwakenLinger = s.tjLg || 0;
    e.tojiHitCount = s.tjHc || 0;
    e.mahitoStacks = s.mhSt || 0;
    e.slimeTimer = s.slm || 0;
    e.mahitoSlimeImmunity = s.mhIm || 0;
    e.mahitoTrueFormTimer = s.mhTf || 0;
    e.mahitoCurseTimer = s.mhCr ? 0.5 : 0;
    e.kashimoAuraActive = !!s.ksAu;
    e.kashimoAmberTimer = s.ksAm || 0;
    e.kashimoExhaustTimer = s.ksEx || 0;
    e.kashimoShockTimer = s.ksSh ? 0.5 : 0;
    e.kashimoAuraSlowTimer = s.ksSl ? 0.5 : 0;
    e.kashimoChargedBoltCd = s.ksCbCd || 0;
    e.kashimoChargeTimer = s.ksChT || 0;
    e.kashimoInvertTimer = s.ksInv || 0;
    e.invertControlTimer = s.invC || 0;
    e.hakariStance = s.hkSt || 'phys';
    e.hakariStanceTimer = s.hkStT || 0;
    e.hakariLastHitMode = s.hkHm || 'phys';
    e.hakariJackpotTimer = s.hkJp || 0;
    e.hakariBuffTimer = s.hkBf || 0;
    e.hakariShieldHp = s.hkSh || 0;
    e.hakariShieldTimer = s.hkShT || 0;
    e.hakariPity = s.hkPt || 0;
    e.hakariWeakenTimer = s.hkWk ? 0.5 : 0;
    e.hakariUnluckyTimer = s.hkUn ? 0.5 : 0;
    e.yutaCopiedTech = s.ytCt || '';
    if (Array.isArray(s.ytPl)) e.yutaTechPool = s.ytPl.slice();
    e.yutaCopyCd = s.ytCd || 0;
    if (typeof s.ytRx === 'number') e.yutaRikaX = s.ytRx;
    if (typeof s.ytRy === 'number') e.yutaRikaY = s.ytRy;
    e.yutaRikaStrikeTimer = s.ytRt || 0;
    if (typeof s.ytRa === 'number') e.yutaRikaStrikeAngle = s.ytRa;
    e.getoSelectedSpirit = s.gtSp || 0;
    e.getoHitCount = s.gtHc || 0;
    e.getoSwapCd = s.gtSw || 0;
    e.getoSlowTimer = s.gtSl ? 0.5 : 0;
    if (s.gCds && typeof s.gCds === 'object') {
      e.getoSpiritCds = { ...s.gCds };
    } else if (e.heroClass === 'geto') {
      e.getoSpiritCds = {};
    }
    e.jjkDomCastTimer = s.dcT || 0;
    e.jjkDomCastMax = s.dcM || 0;
    e.jjkDomCastKind = s.dcK || '';
    e.superSkillCd = s.supCd || 0;
    e.superCastTimer = s.supCT || 0;
    e.superCastMax = s.supCM || 0;
    e.superCastKind = s.supCK || '';
    e.superCastX = s.supCX || 0;
    e.superCastY = s.supCY || 0;
    e.superCastAngle = s.supCA || 0;
    e.yutaRikaCooldown = s.ytRkCd || 0;
    e.tojiWindedTimer = s.tjWnd || 0;
    e.tojiBlitzTimer = s.tjBlz || 0;
    e.mahitoWormTimer = s.mhWrm || 0;
    e.mahitoExhaustTimer = s.mhExh || 0;
    e.getoSuperExhaustTimer = s.gtExh || 0;
    e.mahoragaLeapZ = s.mhLpZ || 0;
    e.mahoragaExhaustTimer = s.mhLExh || 0;
    e.hakariGambleStanceTimer = s.hkGmT || 0;
    e.hakariTripleTimer = s.hkTrp || 0;
    e.hakariExhaustTimer = s.hkExh || 0;
    e.itadoriExhaustTimer = s.itExh || 0;
    e.itadoriDivMarkTimer = s.itDivM || 0;
    e.isGetoSpirit = !!s.isGs;
    e.isFpSkeleton = !!s.isFpS;
    e.fpSkeletonKind = s.fpSkK || '';
    e.fpShards = s.fpSh || 0;
    e.fpAscendTimer = s.fpAs || 0;
    e.fpShieldHp = s.fpSd || 0;
    e.fpSlamCharge = s.fpSc || 0;
    e.fpSlamCd = s.fpCd || 0;
    e.waxiddJumpZ = s.wxJz || 0;
    e.springJumpZ = s.spJz || 0;
    e.waxiddStickyCd = s.wxSc || 0;
    e.waxiddStickySlowTimer = s.wxSl ? 0.5 : 0;
    e.gravUltSlowTimer = s.stUs || 0;
    e.gravOverloadTimer = s.stOv || 0;
    e.gravStacks = s.stSt || 0;
    e.gravOrbCount = s.stOc || 0;
    e.gravDrawTimer = s.stDr || 0;
    e.spiritKind = s.spK || '';
    e.spiritTier = s.spT || '';
    e.ownerId = s.owId || '';
    if (s.tm) e.team = s.tm;
    if (s.jAdM && typeof s.jAdM === 'object') {
      const rebuilt = {};
      for (const [k, raw] of Object.entries(s.jAdM)) {
        const st = Array.isArray(raw) ? raw[0] : raw;
        const lt = Array.isArray(raw) && typeof raw[1] === 'number' ? raw[1] : -99;
        if (st > 0) rebuilt[k] = { stacks: st, lastHit: gameTime, lastTick: lt, decayAccum: 0 };
      }
      e.jjkAdaptMap = rebuilt;
    } else if (e.heroClass === 'mahoraga') {
      e.jjkAdaptMap = {};
    }
    if (isPlayerList) {
      e.heroClass = s.hc || e.heroClass || 'knight';
      e.weaponKind = s.wk || window.HeroCatalog.getHero(e.heroClass).weaponKind;
      e.counterReadyTimer = s.cr ? 0.5 : 0;
      e.nauseaTimer = s.nau || 0;
      e.invertTimer = s.inv || 0;
      e.disorientTimer = s.dis || 0;
      e.flashBlindTimer = s.fls || 0;
      e.blackFlashTimer = s.bfl || 0;
    } else {
      e.archetype = s.arch || s.pal || 'guard';
      e.weaponKind = s.wk || window.EnemyCatalog.getArchetype(e.archetype).weaponKind;
      e.isBoss = !!s.boss;
      e.bossPhase = s.bp || 1;
      e.crossbowLoaded = !!s.cb;
      e.colossusStage = s.cSt || 1;
      e.colossusShieldTimer = s.cSh || 0;
      e.colossusDodgeDir = s.cDd || 1;
      e.colossusDualSwords = !!s.cDs;
      e.colossusIntangible = !!s.cIn;
      e.crossbowLeftLoaded = !!s.cbL;
      e.crossbowRightLoaded = !!s.cbR;
      e.necroPhase = s.np || 1;
      e.necroShieldHp = s.shHp || 0;
      e.necroShieldMax = s.shMax || 0;
      e.necroShieldTimer = s.shT || 0;
      e.necroShieldInvuln = !!s.shInv;
      e.necroHitsLeft = s.nh || 0;
      e.golemAirborne = !!s.ga;
      e.paladinPhase = s.pPh || 1;
      e.paladinShieldHp = s.pSh || 0;
      e.paladinShieldMax = s.pShM || 0;
      e.paladinHasShield = !!s.pHs;
      e.paladinGiantActive = !!s.pGi;
      e.armor = s.arm || 0;
    }
    e.targetX = s.x;
    e.targetY = s.y;
    e.targetAngle = s.a;
    if (dist(e.x, e.y, s.x, s.y) > 160) {
      e.x = s.x;
      e.y = s.y;
      e.angle = s.a;
    }
    e.vx = s.vx;
    e.vy = s.vy;
    e.radius = s.r;
    e.hp = s.hp;
    e.maxHp = s.mhp;
    e.stamina = s.st;
    e.maxStamina = s.mst;
    e.exhaustedTimer = s.ex;
    e.state = s.s;
    e.stateTimer = s.stT;
    e.stateDuration = s.stD;
    e.blocking = !!s.blk;
    e.blockStartTime = s.bst;
    e.swingDir = s.sd;
    e.attackType = s.at;
    e.attackReach = s.ar;
    e.attackArc = s.aa;
    e.attackOriginAngle = s.ao;
    e.potions = s.pot;
    e.skillCooldown = s.skCd || 0;
    e.rmbCooldown = s.rCd || 0;
    e.hurtFlash = s.hf;
    e.stepPhase = s.sp;
    e.aiMode = s.aiM;
    e.aiLabel = s.aiL;
    e.aiLabelTone = s.aiT;
    e.desiredDist = s.dd;
    if (isPlayerList) {
      if (typeof s.g === 'number') e.gold = s.g;
      if (s.upg) e.upgrades = s.upg;
      if (s.ms) e.matchStats = s.ms;
      if (Array.isArray(s.bls)) e.blessings = s.bls.slice();
      if (typeof s.mpot === 'number') e.maxPotions = s.mpot;
      e.secondWindUsedThisRoom = !!s.swu;
      e.predatorStepTimer = s.pst ? 0.5 : 0;
    }
    return e;
  });
}

function interpolateGuestEntities(dt) {
  const posRate = clamp(dt * 20, 0, 1);
  const angRate = clamp(dt * 22, 0, 1);
  const myId = getMyPlayerId();

  for (const e of [...players, ...enemies]) {
    e.x = lerp(e.x, e.targetX, posRate);
    e.y = lerp(e.y, e.targetY, posRate);
    if (e.id === myId && (e.state === 'idle' || e.state === 'drinking')) {
      e.angle = lerpAngle(e.angle, localInput.aim, clamp(dt * 28, 0, 1));
    } else {
      e.angle = lerpAngle(e.angle, e.targetAngle, angRate);
    }
    if (e.state === 'dodge' && Math.random() < 0.45) {
      ghosts.push({
        x: e.x,
        y: e.y,
        angle: e.angle,
        life: 0.14,
        maxLife: 0.14,
        color:
          e.palette === 'crimson'
            ? 'rgba(205, 130, 120, 0.26)'
            : e.palette === 'emerald'
              ? 'rgba(120, 205, 155, 0.26)'
              : 'rgba(170, 182, 196, 0.26)'
      });
    }
  }

  for (const pr of projectiles) {
    pr.x = lerp(pr.x + pr.vx * dt, pr.targetX, clamp(dt * 18, 0, 1));
    pr.y = lerp(pr.y + pr.vy * dt, pr.targetY, clamp(dt * 18, 0, 1));
    if (pr.kind === 'fireball' && Math.random() < 0.5) {
      particles.push({
        x: pr.x,
        y: pr.y,
        vx: (Math.random() - 0.5) * 30,
        vy: (Math.random() - 0.5) * 30,
        life: 0.2,
        maxLife: 0.2,
        color: Math.random() < 0.5 ? '#ff5924' : '#ffba49',
        size: 3
      });
    }
  }
}

function handleNetworkEvent(ev) {
  switch (ev.k) {
    case 'sfx':
      sfx.playByName(ev.name);
      break;
    case 'shake':
      shakeIntensity = Math.max(shakeIntensity, ev.intensity);
      shakeTime = Math.max(shakeTime, ev.duration);
      break;
    case 'hitstop':
      hitstopTimer = Math.max(hitstopTimer, ev.dur);
      break;
    case 'slash':
      slashTrails.push({
        x: ev.x,
        y: ev.y,
        angle: ev.angle,
        arc: ev.arc,
        dir: ev.dir,
        reach: ev.reach,
        color: ev.color,
        life: ev.life,
        maxLife: ev.life
      });
      break;
    case 'fireRing':
      fireRings.push({
        x: ev.x,
        y: ev.y,
        maxRadius: ev.maxRadius,
        life: ev.life,
        maxLife: ev.life,
        theme: ev.theme || 'flame'
      });
      break;
    case 'barrelBoom':
      if (typeof spawnBarrelExplosionLocal === 'function') {
        spawnBarrelExplosionLocal(ev.x, ev.y, ev.radius, ev.seed);
      }
      break;
    case 'sparks':
      spawnSparksLocal(ev.x, ev.y, ev.angle, ev.color, ev.count, ev.speed);
      break;
    case 'particles':
      spawnParticlesLocal(ev.x, ev.y, ev.color, ev.count, ev.speedMin, ev.speedMax, ev.lifeMin, ev.lifeMax, ev.size);
      break;
    case 'blood':
      stampBloodDecal(ev.x, ev.y, ev.angle, ev.heavy);
      break;
    case 'groundCrack':
      stampGroundCrack(ev.x1, ev.y1, ev.x2, ev.y2, ev.width, ev.seed || 0);
      break;
    case 'wallCrack':
      stampWallCrack(ev.x, ev.y, ev.angle);
      break;
    case 'craterCircle':
      stampCraterCircle(ev.x, ev.y, ev.radius);
      break;
    case 'impactCrater':
      stampImpactCrater(ev.x, ev.y, ev.radius, ev.style || 'stone', ev.seed || 0);
      break;
    case 'debris':
      spawnDebrisLocal(ev.x, ev.y, ev.count || 10, ev.color || '#6e645b', ev.speedMin || 85, ev.speedMax || 260, ev.size || 4.5);
      break;
    case 'hitCin':
      triggerHitCinematicLocal(ev.x, ev.y, ev.dur || 0.5);
      break;
    case 'destroyPillar':
      destroyObstaclePillarLocal(ev.x, ev.y, ev.w, ev.h);
      break;
    case 'text':
      addFloatingTextLocal(ev.x, ev.y, ev.text, ev.color, ev.scale);
      break;
    case 'log':
      addLogLocal(ev.text, ev.tone);
      break;
    case 'kashimoBolt':
      if (typeof spawnKashimoBoltLocal === 'function') {
        spawnKashimoBoltLocal(ev.x1, ev.y1, ev.x2, ev.y2, ev.color || '#60efff', ev.width || 4.2, ev.life || 0.28);
      }
      break;
    case 'sukunaStorm':
      if (window.JjkRenderer && window.JjkRenderer.triggerSukunaStormOverlay) {
        if (ev.phase === 'clear') {
          window.JjkRenderer.clearSukunaStormOverlay();
        } else {
          window.JjkRenderer.triggerSukunaStormOverlay(ev.phase || 'telegraph', ev.dur || 0.8, ev.seed || 1);
        }
      }
      break;
    case 'domainShatter':
      if (typeof triggerDomainShatterLocal === 'function') {
        triggerDomainShatterLocal(ev.x || 0, ev.y || 0, ev.colors || null, ev.centers || null);
      }
      break;
    case 'reset':
      if (endOverlayTimer) {
        clearTimeout(endOverlayTimer);
        endOverlayTimer = null;
      }
      gameMode = ev.mode;
      if (ev.mapId) applyArenaMap(ev.mapId);
      if (ev.diff && window.EnemyCatalog.DIFFICULTIES[ev.diff]) selectedDifficulty = ev.diff;
      if (ev.pvpScore) pvpScore = ev.pvpScore;
      runRecorded = false;
      chapterVictoryRecorded = false;
      lastRecordedWaveInRun = 0;
      devTaintedRun = !!ev.tainted;
      if (ev.mode === 'coop' && !devTaintedRun && window.ProgressStore) {
        const heroId = getLocalHeroIdForProgress();
        window.ProgressStore.recordRunStart(heroId, selectedDifficulty);
        window.ProgressStore.recordWaveReached(heroId, 1);
        lastRecordedWaveInRun = 1;
      }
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
      if (typeof resetAltarState === 'function') resetAltarState();
      if (typeof resetMatchEndVote === 'function') resetMatchEndVote();
      ui.combatLog.innerHTML = '';
      ui.overlay.classList.add('hidden');
      ui.overlayTitle.classList.remove('victory');
      onlineLobby.active = false;
      onlineLobby.phase = 'in_match';
      onlineLobby.countdown = 0;
      hasStartedGame = true;
      closeHeroDetails();
      closeHeroSelect();
      closeMainMenu();
      closeNetModal(true);
      syncLobbyUi();
      break;
    case 'return_lobby':
      if (endOverlayTimer) {
        clearTimeout(endOverlayTimer);
        endOverlayTimer = null;
      }
      if (typeof resetMatchEndVote === 'function') resetMatchEndVote();
      ui.overlay.classList.add('hidden');
      closeHeroDetails();
      closeHeroSelect();
      closeMainMenu();
      onlineLobby.active = true;
      onlineLobby.countdown = 0;
      openNetModal(false);
      syncLobbyUi();
      break;
    case 'dev_taint':
      devTaintedRun = true;
      break;
    case 'kill':
      if (gameMode === 'coop' && !devTaintedRun && !ev.tainted && window.ProgressStore) {
        window.ProgressStore.recordKill(ev.arch);
      }
      break;
    case 'pve_victory':
      if (gameMode === 'coop' && !chapterVictoryRecorded) {
        chapterVictoryRecorded = true;
        if (!devTaintedRun && !ev.tainted && window.ProgressStore) {
          window.ProgressStore.recordPveVictory(
            getLocalHeroIdForProgress(),
            ev.difficulty || selectedDifficulty,
            ev.durationSec
          );
        }
      }
      break;
    case 'end':
      scheduleEndOverlay(ev.payload);
      break;
    default:
      break;
  }
}

function sendGuestInput(force = false) {
  if (!net.isGuest()) return;
  if (!force && inputSendAccum < 0.025) return;
  inputSendAccum = 0;
  net.send({
    t: 'in',
    ix: localInput.ix,
    iy: localInput.iy,
    aim: Math.round(localInput.aim * 1000) / 1000,
    ad: Math.round(localInput.aimDist || 160),
    blk: localInput.block ? 1 : 0,
    ah: localInput.atkHold ? 1 : 0,
    skh: localInput.skillHold ? 1 : 0,
    exh: localInput.extraSkill ? 1 : 0,
    suph: localInput.superHold ? 1 : 0,
    ssb: localInput.separateSuper ? 1 : 0,
    atk: localInput.atkSeq,
    alt: localInput.altSeq,
    sk: localInput.skillSeq,
    exk: localInput.extraSkillSeq,
    sup: localInput.superSeq,
    jsl: localInput.jjkSlotSelect,
    jss: localInput.jjkSlotSeq,
    ddg: localInput.dodgeSeq,
    pot: localInput.potSeq
  });
}

// Привязка обработчиков NetManager
net.onStatus = (text, tone) => {
  ui.netStatusBar.textContent = text;
  ui.netStatusBar.className = `net-status ${tone || 'info'}`;
  syncLobbyUi();
};

net.onPing = (rtt) => {
  ui.connectedPing.textContent = rtt == null ? 'PING: —' : `PING: ${rtt} мс`;
  syncLobbyUi();
};

net.onConnected = (role) => {
  pvpScore = { p1: 0, p2: 0, p3: 0 };
  closeMainMenu();
  if (role === 'host') {
    if (!onlineLobby.active && onlineLobby.phase !== 'in_match') {
      initHostLobbyOnRoomCreated(net.roomCode || '');
    }
    if (onlineLobby.phase !== 'in_match') {
      openNetModal(false);
    }
    syncLobbyUi();
  } else {
    onlineLobby.active = true;
    onlineLobby.roomCode = net.roomCode || '';
    lastAutoOpenedPickSeq = 0;
    net.send({ t: 'lobby_hello' });
    openNetModal(false);
    syncLobbyUi();
  }
};

net.onGuestJoined = (guestId) => {
  if (!isLobbyHost()) {
    syncLobbyUi();
    return;
  }

  // Если матч уже идёт — добавляем нового игрока прямо в активный бой (поддержка 3-го игрока на лету)
  if (onlineLobby.phase === 'in_match' && hasStartedGame && !gameOver) {
    let joinHero = playerHeroChoices[guestId] || 'knight';
    if (gameMode === 'coop' && typeof findFirstFreeCoopHero === 'function') {
      const usedInMatch = new Set(players.map((pl) => pl.heroClass).filter(Boolean));
      if (usedInMatch.has(joinHero)) {
        joinHero = findFirstFreeCoopHero(usedInMatch);
        playerHeroChoices[guestId] = joinHero;
      }
    }
    onlineLobby.players[guestId] = {
      id: guestId,
      heroId: joinHero,
      heroChosen: true,
      picking: false,
      ready: true
    };
    if (!players.some((p) => p.id === guestId)) {
      remoteInputs[guestId] = makeEmptyInput(PI);
      const spawnPos =
        gameMode === 'coop'
          ? { x: TILE * 4.6, y: WORLD_H * 0.72, a: 0 }
          : { x: WORLD_W * 0.5, y: TILE * 3.0, a: PI * 0.5 };
      const newPlayer = createPlayer(guestId, spawnPos.x, spawnPos.y, spawnPos.a);
      players.push(newPlayer);

      if (gameMode === 'coop') {
        for (const e of enemies) {
          if (e.state !== 'dead') {
            e.maxHp = Math.round(e.maxHp * 1.3);
            e.hp = Math.round(e.hp * 1.3);
          }
        }
      }
      emitLog(`${newPlayer.name} вступил на арену! Игроков: ${players.length}/3`, 'gold');
    }
    net.sendTo(guestId, {
      t: 'ev',
      ev: { k: 'reset', mode: gameMode, mapId: currentMapId, diff: selectedDifficulty, pvpScore, tainted: devTaintedRun }
    });
    broadcastLobbyState();
    sendSnapshot();
    syncLobbyUi();
    return;
  }

  // Иначе мы в фазе лобби
  if (!onlineLobby.players.p1) {
    initHostLobbyOnRoomCreated(net.roomCode || '');
  }
  onlineLobby.players[guestId] = {
    id: guestId,
    heroId: null,
    heroChosen: false,
    picking: onlineLobby.phase === 'hero_select' || onlineLobby.phase === 'countdown',
    ready: false
  };
  if (onlineLobby.phase === 'countdown') {
    onlineLobby.phase = 'hero_select';
    onlineLobby.countdown = 0;
    onlineLobby._lastCountdownCeil = 0;
  }
  broadcastLobbyState();
  syncLobbyUi();
};

net.onGuestLeft = (guestId) => {
  if (isLobbyHost()) {
    delete onlineLobby.players[guestId];
    if (onlineLobby.phase === 'in_match') {
      const idx = players.findIndex((p) => p.id === guestId);
      if (idx !== -1) {
        const leftName = players[idx].name;
        players.splice(idx, 1);
        emitLog(`${leftName} покинул арену.`, 'blood');
        if (typeof altarState !== 'undefined' && altarState.open) {
          delete altarState.offersByPlayer[guestId];
          delete altarState.chosenByPlayer[guestId];
          if (typeof checkAltarCompletionOnHost === 'function') checkAltarCompletionOnHost();
        }
        if (typeof matchEndVote !== 'undefined' && matchEndVote.active) {
          delete matchEndVote.votes[guestId];
          if (players.length > 0 && players.every((pl) => matchEndVote.votes[pl.id] === true)) {
            matchEndVote.active = false;
            matchEndVote.timer = 0;
            matchEndVote.votes = {};
            emitLog('Бой завершён досрочно по общему согласию всех игроков!', 'gold');
            if (typeof endMatchByConsensus === 'function') endMatchByConsensus();
          }
        }
        sendSnapshot();
      }
    } else {
      checkLobbyCountdownOnHost();
    }
    broadcastLobbyState();
  }
  syncLobbyUi();
};

net.onDisconnected = (reason) => {
  const wasInMatch = hasStartedGame && onlineLobby.phase === 'in_match';
  if (typeof resetMatchEndVote === 'function') resetMatchEndVote();
  resetOnlineLobbyState();
  closeHeroDetails();
  closeHeroSelect();
  syncLobbyUi();
  addLogLocal(reason || 'Сетевая сессия завершена.', 'blood');
  if (wasInMatch) {
    resetGame('solo');
  }
};

net.onMessage = (msg, fromPlayerId) => {
  if (msg.t === 'in' && net.isHost()) {
    const pid = fromPlayerId || 'p2';
    if (!remoteInputs[pid]) remoteInputs[pid] = makeEmptyInput(PI);
    remoteInputs[pid] = {
      ix: clamp(Number(msg.ix) || 0, -1, 1),
      iy: clamp(Number(msg.iy) || 0, -1, 1),
      aim: Number(msg.aim) || 0,
      aimDist: clamp(Number(msg.ad) || 160, 0, 2400),
      block: !!msg.blk,
      atkHold: !!msg.ah,
      skillHold: !!msg.skh,
      extraSkill: !!msg.exh,
      superHold: !!msg.suph,
      separateSuper: msg.ssb === undefined ? true : !!msg.ssb,
      atkSeq: Number(msg.atk) || 0,
      altSeq: Number(msg.alt) || 0,
      skillSeq: Number(msg.sk) || 0,
      extraSkillSeq: Number(msg.exk) || 0,
      superSeq: Number(msg.sup) || 0,
      jjkSlotSelect: typeof msg.jsl === 'number' ? msg.jsl : -1,
      jjkSlotSeq: Number(msg.jss) || 0,
      dodgeSeq: Number(msg.ddg) || 0,
      potSeq: Number(msg.pot) || 0
    };
  } else if (msg.t === 'hero' && net.isHost()) {
    const pid = fromPlayerId || 'p2';
    if (msg.hid && window.HeroCatalog.HERO_CLASSES[msg.hid]) {
      const coopNoDup =
        (onlineLobby && onlineLobby.active && onlineLobby.mode !== 'pvp') ||
        (!onlineLobby.active && gameMode === 'coop');
      if (coopNoDup && typeof getTakenCoopHeroesMap === 'function') {
        const taken = getTakenCoopHeroesMap(pid);
        if (!taken[msg.hid]) {
          playerHeroChoices[pid] = msg.hid;
        }
      } else {
        playerHeroChoices[pid] = msg.hid;
      }
    }
  } else if (msg.t === 'lobby_state' && net.isGuest()) {
    applyLobbyStateFromHost(msg.state);
  } else if (msg.t === 'lobby_hello' && isLobbyHost()) {
    broadcastLobbyState(fromPlayerId || 'p2');
  } else if (msg.t === 'lobby_hero_pick' && isLobbyHost()) {
    handleLobbyHeroPickOnHost(fromPlayerId || 'p2', msg.hid);
  } else if (msg.t === 'lobby_unpick' && isLobbyHost()) {
    handleLobbyUnpickOnHost(fromPlayerId || 'p2');
  } else if (msg.t === 'lobby_pick_cancel' && isLobbyHost()) {
    handleLobbyPickCancelOnHost(fromPlayerId || 'p2');
  } else if (msg.t === 'lobby_ready' && isLobbyHost()) {
    handleLobbyReadyOnHost(fromPlayerId || 'p2', !!msg.ready);
  } else if (msg.t === 'lobby_return' && isLobbyHost()) {
    if (gameOver) {
      const gTag = String(fromPlayerId || 'p2').toUpperCase();
      emitLog(`Игрок ${gTag} предлагает вернуться в лобби.`, 'steel');
    }
  } else if (msg.t === 'snap' && net.isGuest()) {
    applySnapshot(msg);
  } else if (msg.t === 'ev' && net.isGuest()) {
    handleNetworkEvent(msg.ev);
  } else if (msg.t === 'rematch' && net.isHost()) {
    const gTag = String(fromPlayerId || 'p2').toUpperCase();
    emitLog(`Игрок ${gTag} предлагает начать заново (рестарт запускает хост).`, 'gold');
  } else if (msg.t === 'altar_pick' && net.isHost()) {
    const pid = fromPlayerId || 'p2';
    if (typeof handleAltarPickOnHost === 'function') {
      handleAltarPickOnHost(pid, msg.bid);
    }
  } else if (msg.t === 'end_vote_start' && net.isHost()) {
    const pid = fromPlayerId || 'p2';
    if (typeof startMatchEndVote === 'function') {
      startMatchEndVote(pid);
    }
  } else if (msg.t === 'end_vote_cast' && net.isHost()) {
    const pid = fromPlayerId || 'p2';
    if (typeof castMatchEndVote === 'function') {
      castMatchEndVote(pid, !!msg.agree);
    }
  }
};


