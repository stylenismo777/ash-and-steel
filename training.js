'use strict';
// ТРЕНИРОВОЧНАЯ АРЕНА (ПОЛИГОН): БЕССМЕРТНЫЙ МАНЕКЕН/СПАРРИНГ, ЗАМЕР ДПС, СМЕНА ГЕРОЯ НА ЛЕТУ

const TRAINING_ARENA_MAP_ID = 'castle_r1';
const TRAINING_DUMMY_HP = 500;
const TRAINING_COMBO_RESET_SEC = 3.5;
const TRAINING_DUMMY_REGEN_SEC = 3.0;
const TRAINING_JJK_DOMAIN_POOL = ['gojo', 'sukuna', 'yuta', 'mahito', 'geto', 'itadori', 'hakari'];

const TRAINING_HERO_SHORT_NAMES = {
  knight: 'Рыцарь',
  assassin: 'Ассасин',
  spearman: 'Копейщик',
  berserker: 'Берсерк',
  archer: 'Лучник',
  mage: 'Маг',
  samurai: 'Самурай',
  gojo: 'Годжо',
  sukuna: 'Сукуна',
  mahoraga: 'Махорага',
  itadori: 'Итадори',
  toji: 'Тодзи',
  mahito: 'Махито',
  kashimo: 'Касимо',
  hakari: 'Хакари',
  yuta: 'Юта',
  geto: 'Гето',
  fallen_paladin: 'НикитаМекс',
  waxidd: 'Waxidd',
  stylenismo: 'Stylenismo'
};

const trainingState = {
  active: false,
  dummyMode: 'passive', // 'passive' | 'sparring'
  dummyHeroId: 'guard', // 'guard' | любой heroId из HeroCatalog
  dummyHomeX: 624,
  dummyHomeY: 340,
  lastHitDamage: 0,
  comboDamage: 0,
  comboStartTime: 0,
  lastHitTime: -99,
  dps: 0,
  uiSyncAccum: 0,
  panelCollapsed: false,
  heroTab: 'base' // 'base' | 'jjk' | 'friends'
};

function isTrainingMode() {
  return gameMode === 'training';
}

function getTrainingDummy() {
  return enemies.find((e) => e && e.isTrainingDummy) || null;
}

function resetTrainingMetrics() {
  trainingState.lastHitDamage = 0;
  trainingState.comboDamage = 0;
  trainingState.comboStartTime = 0;
  trainingState.lastHitTime = -99;
  trainingState.dps = 0;
  if (ui.trainingDummySelect) {
    ui.trainingDummySelect.value = trainingState.dummyHeroId || 'guard';
  }
  syncTrainingStatsUi();
}

function deactivateTrainingMode() {
  trainingState.active = false;
  resetTrainingMetrics();
  if (ui.trainingPanel) {
    ui.trainingPanel.classList.add('hidden');
  }
}

function getTrainingDummyArchetypeForHero(heroId) {
  if (heroId === 'archer') return 'archer';
  if (heroId === 'mage') return 'mage';
  if (heroId === 'assassin' || heroId === 'toji') return 'assassin';
  if (heroId === 'spearman' || heroId === 'kashimo') return 'spearman';
  if (heroId === 'berserker' || heroId === 'mahoraga' || heroId === 'itadori' || heroId === 'hakari') return 'berserker';
  return 'guard';
}

function getTrainingDummyDisplayName(heroId, mode) {
  if (heroId && heroId !== 'guard' && window.HeroCatalog && window.HeroCatalog.HERO_CLASSES[heroId]) {
    const h = window.HeroCatalog.getHero(heroId);
    return mode === 'sparring' ? `${h.name} (СПАРРИНГ)` : `${h.name} (МАНЕКЕН)`;
  }
  return mode === 'sparring' ? 'СПАРРИНГ-СТРАЖ' : 'ТРЕНИРОВОЧНЫЙ МАНЕКЕН';
}

function createTrainingDummy(posX, posY) {
  const x = typeof posX === 'number' ? posX : trainingState.dummyHomeX;
  const y = typeof posY === 'number' ? posY : trainingState.dummyHomeY;
  const heroId = trainingState.dummyHeroId || 'guard';
  const isCustomHero =
    heroId !== 'guard' && window.HeroCatalog && !!window.HeroCatalog.HERO_CLASSES[heroId];
  const arch = isCustomHero ? getTrainingDummyArchetypeForHero(heroId) : 'guard';

  let e;
  if (isCustomHero) {
    // Создаём полноценного героя на базе createPlayer, чтобы работали ВСЕ его умения, техники и Территории!
    e = createPlayer('training_dummy', x, y, PI * 0.5, null, heroId);
    e.isPlayer = false;
    e.isTrainingDummy = true;
    e.isHeroDummy = true;
    e.archetype = arch;
    e.team = 'enemies';
    e.hp = TRAINING_DUMMY_HP;
    e.maxHp = TRAINING_DUMMY_HP;
    e.potions = 0;
    e.botInput = makeEmptyInput(PI * 0.5);
    e.botStrafeDir = Math.random() < 0.5 ? -1 : 1;
    e.botStrafeTimer = 1.4;
    e.botAttackCd = 0.65;
    e.botAltCd = 2.4;
    e.botSkillCd = 4.2;
    e.botExtraCd = 3.2;
    e.botDodgeCd = 2.5;
    e.botBlockTimer = 0;
    if (heroId === 'toji') {
      e.tojiWeapon = 'spear';
      e.weaponKind = 'toji_spear';
    }
    if (typeof YUTA_DEFAULT_TECH_BY_CLASS !== 'undefined' && YUTA_DEFAULT_TECH_BY_CLASS[heroId]) {
      e.jjkLastTech = YUTA_DEFAULT_TECH_BY_CLASS[heroId];
    }
  } else {
    e = createEnemy('training_dummy', x, y, 'guard', 1.0);
    e.isTrainingDummy = true;
    e.isHeroDummy = false;
    e.hp = TRAINING_DUMMY_HP;
    e.maxHp = TRAINING_DUMMY_HP;
    e.potions = 0;
    e.armor = 0;
    e.angle = PI * 0.5;
    e.targetAngle = PI * 0.5;
  }

  e.name = getTrainingDummyDisplayName(heroId, trainingState.dummyMode);
  e.aiLabel = trainingState.dummyMode === 'sparring' ? 'СПАРРИНГ' : 'МАНЕКЕН';
  e.aiLabelTone = trainingState.dummyMode === 'sparring' ? 'warn' : '';
  resolveCircleRects(e);
  return e;
}

function switchTrainingDummyHero(heroId) {
  if (!isTrainingMode()) return;
  const nextId =
    heroId && heroId !== 'guard' && window.HeroCatalog && window.HeroCatalog.HERO_CLASSES[heroId]
      ? heroId
      : 'guard';
  trainingState.dummyHeroId = nextId;

  const oldDummy = getTrainingDummy();
  const dx = oldDummy ? oldDummy.x : trainingState.dummyHomeX;
  const dy = oldDummy ? oldDummy.y : trainingState.dummyHomeY;
  enemies = enemies.filter((e) => !e || !e.isTrainingDummy);
  const nextDummy = createTrainingDummy(dx, dy);
  enemies.push(nextDummy);

  emitParticles(nextDummy.x, nextDummy.y, '#c084fc', 16, 30, 140, 0.2, 0.45, 3.2);
  emitText(nextDummy.x, nextDummy.y - 44, nextDummy.name, '#e9d5ff', 1.0);
  emitSfx('block');
  addLogLocal(`Полигон: образ манекена — ${nextDummy.name}.`, 'steel');
  syncTrainingPanelUi();
}

function setupTrainingArena() {
  trainingState.active = true;
  trainingState.dummyHomeX = WORLD_W * 0.5;
  trainingState.dummyHomeY = WORLD_H * 0.45;
  resetTrainingMetrics();

  const p1 = createPlayer('p1', WORLD_W * 0.5, WORLD_H * 0.45 + 158, -PI * 0.5);
  resolveCircleRects(p1);
  players = [p1];
  enemies = [createTrainingDummy()];
  doorOpen = false;

  trainingState.heroTab = getTrainingHeroTabForHero(p1.heroClass);
  renderTrainingHeroSwitcher();
  syncTrainingPanelUi();
  if (ui.trainingPanel) {
    ui.trainingPanel.classList.remove('hidden');
  }
  setTrainingPanelCollapsed(false);
  addLogLocal('Полигон готов: отрабатывайте комбо, умения, парирование и увороты.', 'gold');
}

function startTrainingMode(heroIdOverride = null) {
  if (net.isOnline()) {
    const msg = 'Тренировочная арена доступна только в одиночном режиме.';
    addLogLocal(msg, 'blood');
    const me = getMyPlayer();
    if (me) emitText(me.x, me.y - 44, 'ТОЛЬКО В ОДИНОЧНОМ РЕЖИМЕ', '#ff9261', 1.0);
    return false;
  }

  sfx.ensureContext();
  if (heroIdOverride && window.HeroCatalog && window.HeroCatalog.HERO_CLASSES[heroIdOverride]) {
    playerHeroChoices.p1 = heroIdOverride;
    try {
      window.localStorage.setItem(HERO_STORAGE_KEY, heroIdOverride);
    } catch (_err) {}
  }

  closeMainMenu();
  closeHeroSelect();
  closeMatchSetup();
  closeSettingsModal();
  closeNetModal();
  if (ui.overlay) ui.overlay.classList.add('hidden');

  hasStartedGame = true;
  resetGame('training');
  return true;
}

function exitTrainingToMenu() {
  deactivateTrainingMode();
  hasStartedGame = false;
  gameMode = 'solo';
  if (ui.overlay) ui.overlay.classList.add('hidden');
  openMainMenu();
}

function setTrainingDummyMode(mode) {
  if (!isTrainingMode()) return;
  const nextMode = mode === 'sparring' ? 'sparring' : 'passive';
  trainingState.dummyMode = nextMode;

  const dummy = getTrainingDummy();
  if (dummy) {
    dummy.name = getTrainingDummyDisplayName(trainingState.dummyHeroId, nextMode);
    dummy.state = 'idle';
    dummy.stateTimer = 0;
    dummy.stateDuration = 0;
    dummy.attackType = 'light';
    dummy.blocking = false;
    dummy.blockHoldDuration = 0;
    dummy.vx = 0;
    dummy.vy = 0;
    dummy.comboLeft = 0;
    dummy.decisionCooldown = 0.25;
    if (dummy.hitTargets && typeof dummy.hitTargets.clear === 'function') {
      dummy.hitTargets.clear();
    }
    if (dummy.isHeroDummy) {
      dummy.botBlockTimer = 0;
      dummy.botAttackCd = 0.5;
      if (dummy.botInput) {
        dummy.botInput.ix = 0;
        dummy.botInput.iy = 0;
        dummy.botInput.block = false;
        dummy.botInput.atkHold = false;
      }
    }
    dummy.aiLabel = nextMode === 'sparring' ? 'СПАРРИНГ' : 'МАНЕКЕН';
    dummy.aiLabelTone = nextMode === 'sparring' ? 'warn' : '';
    emitText(
      dummy.x,
      dummy.y - 44,
      nextMode === 'sparring' ? 'РЕЖИМ: СПАРРИНГ' : 'РЕЖИМ: МАНЕКЕН',
      nextMode === 'sparring' ? '#f0a15c' : '#9ad4ff',
      1.05
    );
  }
  addLogLocal(
    nextMode === 'sparring'
      ? 'Полигон: Спарринг-страж перешёл в боевой режим — тренируйте парирование и перекаты!'
      : 'Полигон: Манекен переведён в пассивный режим.',
    'steel'
  );
  syncTrainingPanelUi();
}

function clearEntityDebuffsForTraining(ent) {
  if (!ent) return;
  ent.burnTimer = 0;
  ent.burnTick = 0;
  ent.bleedTimer = 0;
  ent.bleedTick = 0;
  ent.slowTimer = 0;
  ent.nauseaTimer = 0;
  ent.invertTimer = 0;
  ent.disorientTimer = 0;
  ent.flashBlindTimer = 0;
  ent.blackFlashTimer = 0;
  ent.armorPierceTimer = 0;
  ent.woundSlowTimer = 0;
  ent.voidSlowTimer = 0;
  ent.waxiddStickySlowTimer = 0;
  ent.gravPressSlowTimer = 0;
  ent._gravPressHardTimer = 0;
  ent.gravUltSlowTimer = 0;
  ent.gravOverloadTimer = 0;
  ent.gravStacks = 0;
  ent.samuraiStacks = 0;
  ent.itadoriDivMarkTimer = 0;
  ent.itadoriDivMarkOwner = '';
}

function createTrainingJjkSparBot(slotIdx, heroId, x, y) {
  const botId = `training_jjk_spar_${slotIdx}`;
  const e = createPlayer(botId, x, y, PI * 0.5, null, heroId);
  e.isPlayer = false;
  e.isTrainingDummy = true;
  e.isHeroDummy = true;
  e.isJjkDomainSpar = true;
  e.archetype = getTrainingDummyArchetypeForHero(heroId);
  e.team = `jjk_spar_${slotIdx}`;
  e.hp = TRAINING_DUMMY_HP;
  e.maxHp = TRAINING_DUMMY_HP;
  e.potions = 0;
  e.botInput = makeEmptyInput(PI * 0.5);
  e.botStrafeDir = Math.random() < 0.5 ? -1 : 1;
  e.botStrafeTimer = 1.2;
  e.botAttackCd = 0.65;
  e.botAltCd = 2.4;
  e.botSkillCd = 6.5;
  e.botExtraCd = 3.2;
  e.botDodgeCd = 2.5;
  e.botBlockTimer = 0;
  if (typeof YUTA_DEFAULT_TECH_BY_CLASS !== 'undefined' && YUTA_DEFAULT_TECH_BY_CLASS[heroId]) {
    e.jjkLastTech = YUTA_DEFAULT_TECH_BY_CLASS[heroId];
  }
  const h = window.HeroCatalog ? window.HeroCatalog.getHero(heroId) : null;
  e.name = h ? `${h.name} (JJK)` : `JJK-Спарринг ${slotIdx}`;
  e.aiLabel = 'JJK-СПАРРИНГ';
  e.aiLabelTone = 'warn';
  resolveCircleRects(e);
  return e;
}

function getTrainingJjkSparBots() {
  return enemies.filter((e) => e && e.isJjkDomainSpar);
}

function spawnTrainingJjkDomainSpars() {
  if (!isTrainingMode()) return;
  if (typeof isJjkUnlocked === 'function' && !isJjkUnlocked()) return;
  const me = getMyPlayer();
  const myHero = me ? me.heroClass : '';

  const pool = TRAINING_JJK_DOMAIN_POOL.filter(
    (hid) => hid !== myHero && window.HeroCatalog && window.HeroCatalog.HERO_CLASSES[hid]
  );
  // Перемешиваем пул и берём 3 разных героев с Территориями
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const chosen = pool.slice(0, 3);
  if (chosen.length === 0) return;

  enemies = enemies.filter((e) => !e || (!e.isTrainingDummy && !e.isJjkDomainSpar && !e.isGetoSpirit && !e.isFpSkeleton));
  projectiles.length = 0;
  if (typeof clearJjkWorldState === 'function') clearJjkWorldState();
  if (typeof clearArenaFractures === 'function') clearArenaFractures();

  const spots = [
    { x: WORLD_W * 0.5, y: WORLD_H * 0.28 },
    { x: WORLD_W * 0.3, y: WORLD_H * 0.54 },
    { x: WORLD_W * 0.7, y: WORLD_H * 0.54 }
  ];
  const names = [];
  for (let i = 0; i < chosen.length; i++) {
    const sp = spots[i % spots.length];
    const bot = createTrainingJjkSparBot(i + 1, chosen[i], sp.x, sp.y);
    enemies.push(bot);
    names.push(TRAINING_HERO_SHORT_NAMES[chosen[i]] || bot.name);
    emitParticles(bot.x, bot.y, '#c084fc', 16, 30, 150, 0.2, 0.45, 3.2);
    emitText(bot.x, bot.y - 44, bot.name, '#e9d5ff', 1.0);
  }

  emitSfx('bossRoar');
  addLogLocal(`Полигон: призваны 3 JJK-спарринга (FFA) — ${names.join(', ')}!`, 'gold');
  syncTrainingPanelUi();
}

function triggerTrainingJjkDomains() {
  if (!isTrainingMode()) return;
  if (typeof isJjkUnlocked === 'function' && !isJjkUnlocked()) return;
  let bots = getTrainingJjkSparBots();
  if (bots.length === 0) {
    spawnTrainingJjkDomainSpars();
    bots = getTrainingJjkSparBots();
  }

  // Очищаем старые Территории, чтобы гарантировать чистую одновременную Битву Территорий
  if (typeof clearJjkWorldState === 'function') clearJjkWorldState();

  // Восстанавливаем энергию и КД игроку, чтобы он сразу мог раскрыть свою Территорию
  const me = getMyPlayer();
  if (me) {
    me.stamina = me.maxStamina;
    me.exhaustedTimer = 0;
    me.staminaDelay = 0;
    me.skillCooldown = 0;
    me.rmbCooldown = 0;
    me.superSkillCd = 0;
    me.gojoBrainOverheatTimer = 0;
    me.sukunaExhaustTimer = 0;
    me.mahitoExhaustTimer = 0;
    me.getoSuperExhaustTimer = 0;
    me.mahoragaExhaustTimer = 0;
    me.hakariExhaustTimer = 0;
    me.hakariJackpotTimer = 0;
    me.itadoriExhaustTimer = 0;
    emitParticles(me.x, me.y, '#ffe07d', 16, 30, 140, 0.2, 0.45, 3.2);
    emitText(me.x, me.y - 46, 'ТЕРРИТОРИЯ ГОТОВА!', '#ffe07d', 1.1);
  }

  for (const bot of bots) {
    bot.hp = bot.maxHp;
    bot.stamina = bot.maxStamina;
    bot.exhaustedTimer = 0;
    bot.staminaDelay = 0;
    bot.skillCooldown = 0;
    bot.rmbCooldown = 0;
    bot.gojoBrainOverheatTimer = 0;
    bot.sukunaExhaustTimer = 0;
    bot.mahitoExhaustTimer = 0;
    bot.getoSuperExhaustTimer = 0;
    bot.hakariExhaustTimer = 0;
    bot.hakariJackpotTimer = 0;
    bot.itadoriExhaustTimer = 0;
    bot.jjkDomCastTimer = 0;
    bot.blocking = false;
    bot.state = 'idle';
    bot.stateTimer = 0;

    const aim = me ? Math.atan2(me.y - bot.y, me.x - bot.x) : bot.angle || 0;
    if (bot.heroClass === 'mahito' && typeof tryMahitoDomain === 'function') {
      tryMahitoDomain(bot, aim);
    } else if (typeof tryPlayerSkill === 'function') {
      tryPlayerSkill(bot, aim, { separateSuper: true, aim });
    }
  }

  addLogLocal('Полигон: одновременное Раскрытие Территорий запущено! Жмите E для Битвы Территорий!', 'gold');
  syncHud();
}

function resetTrainingJjkSpars() {
  if (!isTrainingMode()) return;
  enemies = enemies.filter((e) => !e || (!e.isTrainingDummy && !e.isJjkDomainSpar && !e.isGetoSpirit && !e.isFpSkeleton));
  projectiles.length = 0;
  if (typeof clearJjkWorldState === 'function') clearJjkWorldState();
  if (typeof clearArenaFractures === 'function') clearArenaFractures();

  const dummy = createTrainingDummy();
  enemies.push(dummy);
  emitSfx('block');
  emitParticles(dummy.x, dummy.y, '#ebd094', 14, 25, 120, 0.18, 0.4, 3.0);
  addLogLocal('Полигон: JJK-спарринги убраны, возвращён обычный режим манекена.', 'steel');
  syncTrainingPanelUi();
}

function resetTrainingCooldownsAndVitals() {
  if (!isTrainingMode()) return;
  const me = getMyPlayer();
  if (me) {
    me.hp = me.maxHp;
    me.stamina = me.maxStamina;
    me.exhaustedTimer = 0;
    me.potions = 2;
    me.skillCooldown = 0;
    me.rmbCooldown = 0;
    me.superSkillCd = 0;
    me.mahoragaExhaustTimer = 0;
    me.mahoragaLeapZ = 0;
    me.waxiddJumpZ = 0;
    me.waxiddStickyCd = 0;
    me.waxiddRmbHolding = false;
    me.waxiddRmbHold = 0;
    me.gravOrbCount = 0;
    me.gravDrawTimer = 0;
    me.gravRmbHolding = false;
    me.gravRmbHold = 0;
    me.gravPressActive = false;
    me.gravPressTimer = 0;
    me.gravDrawArcId = '';
    me.hakariExhaustTimer = 0;
    me.hakariGambleStanceTimer = 0;
    me.hakariGambleBank = 0;
    me.hakariTripleTimer = 0;
    me.itadoriExhaustTimer = 0;
    me.gojoPurpleCd = 0;
    me.gojoOrbitCd = 0;
    me.gojoRedChargeCd = 0;
    me.gojoPurple200Cd = 0;
    me.gojoChargeKind = '';
    me.gojoChargeTimer = 0;
    me.gojoOrbitTimer = 0;
    me.gojoOrbitLockTimer = 0;
    me.gojoBrainOverheatTimer = 0;
    me.gojoReverseTimer = 0;
    me.gojoInfinityCd = 0;
    me.gojoInfinityTimer = 0;
    me.sukunaLmbCd = 0;
    me.sukunaStormCd = 0;
    me.sukunaStormCharge = 0;
    me.sukunaExhaustTimer = 0;
    me.mahoAdaptCd = 0;
    me.mahoAdaptBuffTimer = 0;
    me.yutaExtraCd = 0;
    me.getoSwapCd = 0;
    me.itadoriBfCd = 0;
    me.kashimoExhaustTimer = 0;
    me.kashimoChargedBoltCd = 0;
    me.kashimoChargeTimer = 0;
    me.kashimoInvertTimer = 0;
    if (typeof resetLocalScreenCssFx === 'function') resetLocalScreenCssFx();
    if (typeof resetMahoragaAdaptation === 'function') resetMahoragaAdaptation(me);
    me.counterReadyTimer = 0;
    me.enraged = false;
    me.samuraiUltActive = false;
    me.samuraiStanceTimer = 0;
    if (
      me.state === 'stagger' ||
      me.state === 'dead' ||
      me.state === 'waxidd_jump' ||
      me.state === 'waxidd_ult_cast' ||
      me.state === 'grav_draw' ||
      me.state === 'grav_ult_cast'
    ) {
      me.state = 'idle';
      me.stateTimer = 0;
    }
    clearEntityDebuffsForTraining(me);
    me._gravBhPending = null;
    if (typeof clearWaxiddWorldState === 'function') clearWaxiddWorldState();
    if (typeof clearStylenismoWorldState === 'function') clearStylenismoWorldState();
    emitParticles(me.x, me.y, '#7fe0a0', 14, 30, 130, 0.2, 0.45, 3);
    emitText(me.x, me.y - 38, 'ОЗ И КД СБРОШЕНЫ', '#7fe0a0', 1.0);
  }

  const dummy = getTrainingDummy();
  if (dummy) {
    dummy.hp = dummy.maxHp;
    dummy.stamina = dummy.maxStamina;
    dummy.gravOrbCount = 0;
    dummy.gravDrawTimer = 0;
    dummy.gravRmbHolding = false;
    dummy.gravRmbHold = 0;
    dummy.gravPressActive = false;
    dummy.gravPressTimer = 0;
    dummy.gravDrawArcId = '';
    dummy._gravBhPending = null;
    if (dummy.state === 'grav_draw' || dummy.state === 'grav_ult_cast') {
      dummy.state = 'idle';
      dummy.stateTimer = 0;
    }
    clearEntityDebuffsForTraining(dummy);
  }

  if (typeof clearArenaFractures === 'function') {
    clearArenaFractures();
  }
  resetTrainingMetrics();
  emitSfx('potion');
  syncHud();
}

function switchTrainingHero(heroId) {
  if (!isTrainingMode()) return;
  if (!window.HeroCatalog || !window.HeroCatalog.HERO_CLASSES[heroId]) return;

  const old = getMyPlayer();
  const x = old ? old.x : WORLD_W * 0.5;
  const y = old ? old.y : WORLD_H * 0.45 + 158;
  const angle = old ? old.angle : -PI * 0.5;

  playerHeroChoices.p1 = heroId;
  try {
    window.localStorage.setItem(HERO_STORAGE_KEY, heroId);
  } catch (_err) {}

  // Снимаем классовые объекты и суммонов предыдущего героя
  archerClones.length = 0;
  magmaWalls.length = 0;
  projectiles.length = 0;
  enemies = enemies.filter((e) => !e || (!e.isFpSkeleton && !e.isGetoSpirit));
  if (typeof clearJjkWorldState === 'function') clearJjkWorldState();

  const nextPlayer = createPlayer('p1', x, y, angle, null, heroId);
  nextPlayer.lastAtkSeq = localInput.atkSeq;
  nextPlayer.lastAltSeq = localInput.altSeq || 0;
  nextPlayer.lastSkillSeq = localInput.skillSeq || 0;
  nextPlayer.lastExtraSkillSeq = localInput.extraSkillSeq || 0;
  nextPlayer.lastSuperSeq = localInput.superSeq || 0;
  nextPlayer.lastDodgeSeq = localInput.dodgeSeq;
  nextPlayer.lastPotSeq = localInput.potSeq;
  resolveCircleRects(nextPlayer);

  players = [nextPlayer];

  const hero = window.HeroCatalog.getHero(heroId);
  emitParticles(nextPlayer.x, nextPlayer.y, '#ebd094', 16, 35, 145, 0.2, 0.45, 3.2);
  emitText(nextPlayer.x, nextPlayer.y - 42, hero.name, '#ebd094', 1.05);
  emitSfx('block');
  addLogLocal(`Полигон: выбран герой ${hero.name}.`, 'gold');

  trainingState.heroTab = getTrainingHeroTabForHero(heroId);
  renderTrainingHeroSwitcher();
  syncTrainingPanelUi();
  syncHud();
}

function onTrainingDamageRecorded(attacker, target, dmg) {
  if (!isTrainingMode() || !target || !target.isTrainingDummy) return;
  const amount = Math.max(0, Math.round(dmg || 0));
  if (amount <= 0) return;

  const gap = gameTime - trainingState.lastHitTime;
  if (trainingState.comboDamage <= 0 || gap > TRAINING_COMBO_RESET_SEC) {
    trainingState.comboDamage = 0;
    trainingState.comboStartTime = gameTime;
  }

  trainingState.lastHitDamage = amount;
  trainingState.comboDamage += amount;
  trainingState.lastHitTime = gameTime;

  const span = gameTime - trainingState.comboStartTime;
  trainingState.dps = span < 0.25 ? trainingState.comboDamage : trainingState.comboDamage / span;
  if (ui.trainingDummySelect) {
    ui.trainingDummySelect.value = trainingState.dummyHeroId || 'guard';
  }
  syncTrainingStatsUi();
}

function handleTrainingEntityDeath(victim) {
  if (!isTrainingMode() || !victim) return false;

  if (victim.isTrainingDummy) {
    victim.hp = victim.maxHp;
    victim.stamina = victim.maxStamina;
    victim.state = 'idle';
    victim.stateTimer = 0;
    victim.hurtFlash = 0.15;
    clearEntityDebuffsForTraining(victim);
    emitParticles(victim.x, victim.y, '#ebd094', 14, 30, 125, 0.2, 0.45, 3);
    emitText(victim.x, victim.y - 42, 'МАНЕКЕН: ОЗ 100%', '#ebd094', 0.95);
    return true;
  }

  if (victim.isPlayer) {
    victim.hp = victim.maxHp;
    victim.stamina = victim.maxStamina;
    victim.exhaustedTimer = 0;
    victim.blocking = false;
    victim.state = 'idle';
    victim.stateTimer = 0;
    victim.invulnTimer = 0.7;
    clearEntityDebuffsForTraining(victim);
    emitSfx('potion');
    emitParticles(victim.x, victim.y, '#7fe0a0', 18, 35, 150, 0.22, 0.5, 3.2);
    emitText(victim.x, victim.y - 44, 'ТРЕНИРОВКА: ОЗ ВОССТАНОВЛЕНО', '#7fe0a0', 1.05);
    addLogLocal('Тренировка: здоровье игрока восстановлено до 100%.', 'steel');
    return true;
  }

  return false;
}

function updatePassiveTrainingDummy(e, dt) {
  if (!isTrainingMode() || !e || !e.isTrainingDummy || e.isJjkDomainSpar) return false;
  if (trainingState.dummyMode !== 'passive') return false;

  if (e.hp <= 0) {
    handleTrainingEntityDeath(e);
  }

  e.vx *= Math.pow(0.035, dt);
  e.vy *= Math.pow(0.035, dt);

  if (e.state === 'stagger') {
    e.stateTimer += dt;
    e.aiLabel = 'ОГЛУШЁН!';
    e.aiLabelTone = 'stagger';
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
  } else {
    e.state = 'idle';
    e.stateTimer = 0;
    e.aiLabel = 'МАНЕКЕН';
    e.aiLabelTone = '';
    // Фиксированный взгляд вниз, чтобы удобно проверять удары спереди и заход в фланг/спину
    e.angle = rotateToward(e.angle, PI * 0.5, 4.5 * dt);
  }

  // Мягкий возврат в центр арены, если манекена далеко оттолкнули
  const dxHome = trainingState.dummyHomeX - e.x;
  const dyHome = trainingState.dummyHomeY - e.y;
  const distHome = Math.hypot(dxHome, dyHome);
  const speed = Math.hypot(e.vx, e.vy);
  if (distHome > 44 && speed < 32 && e.state !== 'stagger') {
    const pull = Math.min(130, distHome * 1.45);
    e.vx = lerp(e.vx, (dxHome / distHome) * pull, Math.min(1, dt * 5));
    e.vy = lerp(e.vy, (dyHome / distHome) * pull, Math.min(1, dt * 5));
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
  return true;
}

// Спарринг-ИИ для манекена в образе любого из 17 героев (и 3 JJK-спаррингов FFA): использует настоящие атаки, ПКМ, E (Территории) и Q!
function updateHeroDummySparring(e, dt) {
  if (!isTrainingMode() || !e || !e.isTrainingDummy || !e.isHeroDummy) return false;
  if (!e.isJjkDomainSpar && trainingState.dummyMode !== 'sparring') return false;

  if (e.hp <= 1) {
    handleTrainingEntityDeath(e);
  }

  let target = getMyPlayer();
  {
    let best = null;
    let bestD = Infinity;
    for (const cand of [...players, ...enemies]) {
      if (!cand || cand.id === e.id || cand.state === 'dead') continue;
      if (isFriendly(e, cand)) continue;
      const d = dist(e.x, e.y, cand.x, cand.y);
      if (d < bestD) {
        bestD = d;
        best = cand;
      }
    }
    target = best || target;
  }
  if (!e.botInput) e.botInput = makeEmptyInput(e.angle || PI * 0.5);
  const inp = e.botInput;
  inp.ix = 0;
  inp.iy = 0;
  inp.atkHold = false;
  inp.block = false;

  if (!target || target.state === 'dead') {
    updatePlayer(e, inp, dt);
    return true;
  }

  const hero = window.HeroCatalog.getHero(e.heroClass);
  const dx = target.x - e.x;
  const dy = target.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const aim = Math.atan2(dy, dx);
  inp.aim = aim;
  inp.aimDist = d;

  const isRangedCls =
    e.heroClass === 'gojo' ||
    e.heroClass === 'sukuna' ||
    e.heroClass === 'mage' ||
    e.heroClass === 'archer' ||
    e.heroClass === 'geto' ||
    e.heroClass === 'waxidd' ||
    e.heroClass === 'stylenismo';
  const prefMin = isRangedCls ? 185 : Math.max(44, (hero.attackReach || 64) * 0.65);
  const prefMax = isRangedCls ? 310 : Math.max(58, (hero.attackReach || 64) * 0.96);

  e.botStrafeTimer = (e.botStrafeTimer || 0) - dt;
  if (e.botStrafeTimer <= 0) {
    e.botStrafeTimer = 1.1 + Math.random() * 1.3;
    e.botStrafeDir = Math.random() < 0.5 ? -1 : 1;
  }

  // Движение + стрейф на комфортной дистанции класса
  let moveX = 0;
  let moveY = 0;
  const dirX = dx / d;
  const dirY = dy / d;
  const strafeX = -dirY * (e.botStrafeDir || 1);
  const strafeY = dirX * (e.botStrafeDir || 1);
  if (d > prefMax) {
    moveX = dirX * 0.85 + strafeX * 0.35;
    moveY = dirY * 0.85 + strafeY * 0.35;
  } else if (d < prefMin) {
    moveX = -dirX * 0.78 + strafeX * 0.55;
    moveY = -dirY * 0.78 + strafeY * 0.55;
  } else {
    moveX = strafeX * 0.8;
    moveY = strafeY * 0.8;
  }
  const mLen = Math.hypot(moveX, moveY) || 1;
  inp.ix = moveX / mLen;
  inp.iy = moveY / mLen;

  e.botAttackCd = Math.max(0, (e.botAttackCd || 0) - dt);
  e.botAltCd = Math.max(0, (e.botAltCd || 0) - dt);
  e.botSkillCd = Math.max(0, (e.botSkillCd || 0) - dt);
  e.botExtraCd = Math.max(0, (e.botExtraCd || 0) - dt);
  e.botDodgeCd = Math.max(0, (e.botDodgeCd || 0) - dt);
  e.botBlockTimer = Math.max(0, (e.botBlockTimer || 0) - dt);

  const canBlockCls =
    hero.offhandKind === 'shield' ||
    hero.offhandKind === 'parry_blade' ||
    hero.offhandKind === 'counter_block' ||
    hero.offhandKind === 'guard_only';

  // Реакция на атаку игрока: блок или перекат
  if ((target.state === 'windup' || target.state === 'active') && d < 125) {
    if (canBlockCls && e.botBlockTimer <= 0 && Math.random() < 0.35) {
      e.botBlockTimer = 0.45;
    } else if (e.botDodgeCd <= 0 && e.stamina >= (hero.dodgeCost || 24) && Math.random() < 0.25) {
      e.botDodgeCd = 2.8 + Math.random() * 1.4;
      inp.dodgeSeq = (inp.dodgeSeq || 0) + 1;
    }
  }
  if (e.botBlockTimer > 0 && canBlockCls) {
    inp.block = true;
  }

  // E — Умение / Расширение территории (раз в несколько секунд, когда нет КД)
  if (e.botSkillCd <= 0 && (e.skillCooldown || 0) <= 0 && d < (isRangedCls ? 460 : 280)) {
    e.botSkillCd = 4.5 + Math.random() * 2.5;
    inp.skillSeq = (inp.skillSeq || 0) + 1;
  }
  // ПКМ — Фирменная техника (Красный, Фуга, Кровавые копья, Молния, Призыв духа, Удар Рики, Смена оружия/стойки и т.д.)
  else if (!canBlockCls && e.botAltCd <= 0 && (e.rmbCooldown || 0) <= 0 && d < (isRangedCls ? 460 : 260)) {
    e.botAltCd = e.heroClass === 'toji' || e.heroClass === 'hakari' ? 4.2 + Math.random() * 2.5 : 2.6 + Math.random() * 1.6;
    inp.altSeq = (inp.altSeq || 0) + 1;
  }
  // Q — Доп. умение (Юта кастует украденную технику, Гето меняет духа)
  else if ((e.heroClass === 'yuta' || e.heroClass === 'geto') && e.botExtraCd <= 0) {
    e.botExtraCd = e.heroClass === 'geto' ? 4.0 + Math.random() * 2.0 : 3.2 + Math.random() * 1.8;
    inp.extraSkillSeq = (inp.extraSkillSeq || 0) + 1;
  }
  // ЛКМ — Основная атака (Синий Годжо, Разрез Сукуны, выстрелы, ближний бой)
  else if (e.botAttackCd <= 0 && (isRangedCls ? d < 460 : d <= prefMax + 32)) {
    e.botAttackCd = isRangedCls ? 0.72 + Math.random() * 0.4 : 0.45 + Math.random() * 0.28;
    inp.atkSeq = (inp.atkSeq || 0) + 1;
  }

  e.aiLabel = 'СПАРРИНГ';
  e.aiLabelTone = 'warn';
  updatePlayer(e, inp, dt);
  return true;
}

function updateTrainingSystem(dt) {
  if (!isTrainingMode()) return;

  const idleSec = gameTime - trainingState.lastHitTime;
  const dummy = getTrainingDummy();

  // Авто-восстановление HP манекена, если по нему не били 3 секунды
  if (dummy && dummy.hp < dummy.maxHp && idleSec >= TRAINING_DUMMY_REGEN_SEC) {
    dummy.hp = dummy.maxHp;
    dummy.stamina = dummy.maxStamina;
    clearEntityDebuffsForTraining(dummy);
    emitParticles(dummy.x, dummy.y, '#ebd094', 10, 20, 95, 0.18, 0.4, 2.6);
    emitText(dummy.x, dummy.y - 40, 'ОЗ 100%', '#ebd094', 0.9);
  }

  // Авто-сброс серии и ДПС через 3.5 секунды без ударов
  if (trainingState.comboDamage > 0 && idleSec >= TRAINING_COMBO_RESET_SEC) {
    trainingState.comboDamage = 0;
    trainingState.dps = 0;
    syncTrainingStatsUi();
    return;
  }

  trainingState.uiSyncAccum += dt;
  if (trainingState.uiSyncAccum >= 0.12) {
    trainingState.uiSyncAccum = 0;
    if (trainingState.comboDamage > 0) {
      const span = gameTime - trainingState.comboStartTime;
      trainingState.dps = span < 0.25 ? trainingState.comboDamage : trainingState.comboDamage / span;
      syncTrainingStatsUi();
    }
  }
}

function syncTrainingStatsUi() {
  if (ui.trainingLastHit) ui.trainingLastHit.textContent = String(Math.round(trainingState.lastHitDamage));
  if (ui.trainingComboDmg) ui.trainingComboDmg.textContent = String(Math.round(trainingState.comboDamage));
  if (ui.trainingDps) ui.trainingDps.textContent = String(Math.round(trainingState.dps));
}

function isTrainingFriendsUnlocked() {
  return (
    (typeof isFriendsUnlocked === 'function' && isFriendsUnlocked()) ||
    (typeof isFriendsHeroesUnlocked === 'function' && isFriendsHeroesUnlocked()) ||
    (window.HeroCatalog &&
      typeof window.HeroCatalog.isFriendsHeroesUnlocked === 'function' &&
      window.HeroCatalog.isFriendsHeroesUnlocked())
  );
}

function getTrainingHeroTabForHero(heroId) {
  if (!window.HeroCatalog) return 'base';
  if (Array.isArray(window.HeroCatalog.FRIENDS_HERO_ORDER) && window.HeroCatalog.FRIENDS_HERO_ORDER.includes(heroId)) {
    return 'friends';
  }
  if (Array.isArray(window.HeroCatalog.SECRET_HERO_ORDER) && window.HeroCatalog.SECRET_HERO_ORDER.includes(heroId)) {
    return 'jjk';
  }
  return 'base';
}

function getAvailableTrainingHeroTabs() {
  if (!window.HeroCatalog) return [];
  const tabs = [
    {
      id: 'base',
      label: 'Базовые',
      heroes: Array.isArray(window.HeroCatalog.HERO_ORDER) ? window.HeroCatalog.HERO_ORDER : []
    }
  ];
  const jjkOpen = typeof isJjkUnlocked === 'function' && isJjkUnlocked();
  if (jjkOpen && Array.isArray(window.HeroCatalog.SECRET_HERO_ORDER) && window.HeroCatalog.SECRET_HERO_ORDER.length > 0) {
    tabs.push({
      id: 'jjk',
      label: 'Маг. битва',
      heroes: window.HeroCatalog.SECRET_HERO_ORDER
    });
  }
  if (
    isTrainingFriendsUnlocked() &&
    Array.isArray(window.HeroCatalog.FRIENDS_HERO_ORDER) &&
    window.HeroCatalog.FRIENDS_HERO_ORDER.length > 0
  ) {
    tabs.push({
      id: 'friends',
      label: 'Свои',
      heroes: window.HeroCatalog.FRIENDS_HERO_ORDER
    });
  }
  return tabs;
}

function setTrainingPanelCollapsed(collapsed) {
  trainingState.panelCollapsed = !!collapsed;
  if (ui.trainingPanel) {
    ui.trainingPanel.classList.toggle('collapsed', trainingState.panelCollapsed);
  }
  const toggleBtn = ui.btnTrainingToggle || document.getElementById('btn-training-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = trainingState.panelCollapsed ? '◀' : '▶';
    const lbl = trainingState.panelCollapsed ? 'Развернуть панель Полигона' : 'Свернуть панель Полигона';
    toggleBtn.title = lbl;
    toggleBtn.setAttribute('aria-label', lbl);
  }
}

function renderTrainingHeroSwitcher() {
  if (!ui.trainingHeroSwitcher || !window.HeroCatalog) return;
  const me = getMyPlayer();
  const activeHero = me ? me.heroClass : playerHeroChoices.p1 || 'knight';
  const tabs = getAvailableTrainingHeroTabs();
  if (tabs.length === 0) return;

  if (!tabs.some((t) => t.id === trainingState.heroTab)) {
    const heroTab = getTrainingHeroTabForHero(activeHero);
    trainingState.heroTab = tabs.some((t) => t.id === heroTab) ? heroTab : tabs[0].id;
  }

  const tabsEl = ui.trainingHeroTabs || document.getElementById('training-hero-tabs');
  if (tabsEl) {
    if (tabs.length <= 1) {
      tabsEl.classList.add('hidden');
      tabsEl.innerHTML = '';
    } else {
      tabsEl.classList.remove('hidden');
      tabsEl.innerHTML = tabs
        .map((t) => {
          const isAct = t.id === trainingState.heroTab ? 'active' : '';
          return `<button class="training-hero-tab ${isAct}" data-tab="${t.id}" role="tab" aria-selected="${t.id === trainingState.heroTab ? 'true' : 'false'}">${t.label}</button>`;
        })
        .join('');
      for (const tabBtn of tabsEl.querySelectorAll('.training-hero-tab')) {
        tabBtn.addEventListener('click', () => {
          trainingState.heroTab = tabBtn.dataset.tab || 'base';
          renderTrainingHeroSwitcher();
        });
      }
    }
  }

  const currentTab = tabs.find((t) => t.id === trainingState.heroTab) || tabs[0];
  const switcherHeroes = currentTab ? currentTab.heroes : window.HeroCatalog.HERO_ORDER;
  ui.trainingHeroSwitcher.innerHTML = switcherHeroes.map((hid) => {
    const label = TRAINING_HERO_SHORT_NAMES[hid] || window.HeroCatalog.getHero(hid).name;
    const isAct = hid === activeHero ? 'active' : '';
    return `<button class="training-hero-btn ${isAct}" data-hero="${hid}" title="Сменить героя: ${label}">${label}</button>`;
  }).join('');

  for (const btn of ui.trainingHeroSwitcher.querySelectorAll('.training-hero-btn')) {
    btn.addEventListener('click', () => {
      switchTrainingHero(btn.dataset.hero);
    });
  }
  renderTrainingDummySelector();
}

function renderTrainingDummySelector() {
  if (!ui.trainingDummySelect || !window.HeroCatalog) return;
  const visibleHeroes = window.HeroCatalog.getVisibleHeroOrder
    ? window.HeroCatalog.getVisibleHeroOrder()
    : window.HeroCatalog.HERO_ORDER;
  if (trainingState.dummyHeroId !== 'guard' && !visibleHeroes.includes(trainingState.dummyHeroId)) {
    trainingState.dummyHeroId = 'guard';
  }
  const opts = [
    '<option value="guard">Страж (обычный манекен)</option>',
    ...visibleHeroes.map((hid) => {
      const h = window.HeroCatalog.getHero(hid);
      const shortName = TRAINING_HERO_SHORT_NAMES[hid] || h.name;
      return `<option value="${hid}">${shortName} — ${h.name}</option>`;
    })
  ];
  ui.trainingDummySelect.innerHTML = opts.join('');
  ui.trainingDummySelect.value = trainingState.dummyHeroId || 'guard';
}

function syncTrainingJjkBlockVisibility() {
  const unlocked = typeof isJjkUnlocked === 'function' && isJjkUnlocked();
  for (const id of ['training-jjk-label', 'training-jjk-box']) {
    const el = document.getElementById(id);
    if (el) el.style.display = unlocked ? '' : 'none';
  }
}

function syncTrainingPanelUi() {
  syncTrainingJjkBlockVisibility();
  if (ui.btnTrainingToggle) {
  ui.btnTrainingToggle.addEventListener('click', () => {
    setTrainingPanelCollapsed(!trainingState.panelCollapsed);
  });
}
if (ui.btnTrainingPassive) {
    ui.btnTrainingPassive.classList.toggle('active', trainingState.dummyMode === 'passive');
  }
  if (ui.btnTrainingSparring) {
    ui.btnTrainingSparring.classList.toggle('active', trainingState.dummyMode === 'sparring');
  }
  if (ui.trainingHeroSwitcher) {
    const me = getMyPlayer();
    const activeHero = me ? me.heroClass : playerHeroChoices.p1 || 'knight';
    for (const btn of ui.trainingHeroSwitcher.querySelectorAll('.training-hero-btn')) {
      btn.classList.toggle('active', btn.dataset.hero === activeHero);
    }
  }
  if (ui.trainingDummySelect) {
    ui.trainingDummySelect.value = trainingState.dummyHeroId || 'guard';
  }
  syncTrainingStatsUi();
}

function syncTrainingEntryButtons() {
  const online = net.isOnline();
  if (ui.btnMenuTraining) {
    ui.btnMenuTraining.classList.toggle('is-disabled', online);
    ui.btnMenuTraining.title = online
      ? 'Доступно только в одиночном режиме (отключитесь от сети)'
      : 'Запустить Тренировочную арену (Полигон) за текущего героя';
  }
  if (ui.btnHeroTraining) {
    ui.btnHeroTraining.classList.toggle('is-disabled', online);
    ui.btnHeroTraining.title = online
      ? 'Доступно только в одиночном режиме (отключитесь от сети)'
      : 'Испытать осматриваемого героя на Полигоне';
  }
}

// Обработчики кнопок панели Полигона и точек входа
if (ui.btnMenuTraining) {
  ui.btnMenuTraining.addEventListener('click', () => {
    startTrainingMode();
  });
}
if (ui.btnHeroTraining) {
  ui.btnHeroTraining.addEventListener('click', () => {
    startTrainingMode(previewHeroId);
  });
}
if (ui.btnTrainingToggle) {
  ui.btnTrainingToggle.addEventListener('click', () => {
    setTrainingPanelCollapsed(!trainingState.panelCollapsed);
  });
}
if (ui.btnTrainingPassive) {
  ui.btnTrainingPassive.addEventListener('click', () => setTrainingDummyMode('passive'));
}
if (ui.btnTrainingSparring) {
  ui.btnTrainingSparring.addEventListener('click', () => setTrainingDummyMode('sparring'));
}
if (ui.btnTrainingReset) {
  ui.btnTrainingReset.addEventListener('click', resetTrainingCooldownsAndVitals);
}
if (ui.btnTrainingMenu) {
  ui.btnTrainingMenu.addEventListener('click', exitTrainingToMenu);
}
if (ui.trainingDummySelect) {
  ui.trainingDummySelect.addEventListener('change', () => {
    switchTrainingDummyHero(ui.trainingDummySelect.value);
  });
}
if (ui.btnTrainingJjkSpawn) {
  ui.btnTrainingJjkSpawn.addEventListener('click', spawnTrainingJjkDomainSpars);
}
if (ui.btnTrainingJjkDomains) {
  ui.btnTrainingJjkDomains.addEventListener('click', triggerTrainingJjkDomains);
}
if (ui.btnTrainingJjkReset) {
  ui.btnTrainingJjkReset.addEventListener('click', resetTrainingJjkSpars);
}
