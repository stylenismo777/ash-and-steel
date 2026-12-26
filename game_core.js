'use strict';
// ЯДРО ИГРЫ: КОНСТАНТЫ, СОСТОЯНИЕ, DOM-КЭШ, ФАБРИКИ СУЩНОСТЕЙ И ХУКИ БУДУЩИХ СИСТЕМ

// ============================================================================
// КОНСТАНТЫ АРЕНЫ И БАЛАНСА
// ============================================================================
const CANVAS_W = 1152;
const CANVAS_H = 720;
const TILE = 48;
const COLS = CANVAS_W / TILE; // 24
const ROWS = CANVAS_H / TILE; // 15

const PI = Math.PI;
const TAU = Math.PI * 2;

// Изолированный баланс PvP-режима (применяется только при gameMode === 'pvp', не влияет на PvE)
const PVP_BALANCE = {
  maxHpMult: 1.35,
  startingPotions: 1,
  potionHealRatio: 0.35,
  staggerCounterMult: 1.3,
  parryStunDuration: 0.8,
  knightBashStunDuration: 0.6,

  archerLmbDamageMult: 0.78, // 32 -> 25
  archerVolleyDamageMult: 0.714, // 21 -> 15
  archerParalyzeSlowMult: 0.82, // -18% скорости
  archerParalyzeDuration: 0.7,
  archerCloneCooldown: 11.0,

  samuraiUltDamageMult: 0.7, // 54 -> 38
  samuraiUltWindup: 0.22,
  samuraiWoundSlowMult: 0.8, // -20% скорости
  samuraiWoundDuration: 1.6,

  mageMagmaWallDuration: 2.6,

  assassinLmbDamageMult: 1.12, // 18 -> 20

  // Баланс PvP для секретных героев «Магической битвы» (бодрый 2.5–4 минутный бой, −35% ОЗ пропорционально)
  jjkBaseHp: {
    gojo: 860,
    sukuna: 880,
    mahoraga: 850,
    itadori: 770,
    toji: 720,
    mahito: 820,
    kashimo: 830,
    hakari: 830,
    yuta: 850,
    geto: 820,
    fallen_paladin: 290,
    waxidd: 260,
    stylenismo: 275
  },
  jjkPotionHealRatio: 0.25,
  gojoBlueDamageMult: 1.0, // 20
  gojoRedDamageMult: 1.0, // 30
  gojoPurpleDamageMult: 0.9, // 56 -> 50
  gojoVoidStunDuration: 1.5,
  gojoVoidSlowMult: 0.65, // -35% (PvE -45% -> 0.55)
  sukunaSlashDamageMult: 1.0, // 24
  sukunaWorldSlashDamageMult: 0.92, // 44 -> 40
  sukunaRegenHeal: 6, // PvE 6
  sukunaShrineTickDmg: 14, // PvE 9 (интервал 0.75с за 10с)
  mahoragaLmbDamageMult: 0.88, // 29 -> 26
  mahoragaDashDamageMult: 0.82 // 26 -> 21
};

// Реестр всех героев «Магической битвы» (текущие 3 + слоты будущих пакетов)
const JJK_HERO_IDS = [
  'gojo',
  'sukuna',
  'mahoraga',
  'itadori',
  'toji',
  'mahito',
  'yuta',
  'geto',
  'kashimo',
  'hakari'
];

function isJjkHero(clsOrEntity) {
  if (!clsOrEntity) return false;
  if (typeof clsOrEntity === 'string') {
    return JJK_HERO_IDS.includes(clsOrEntity);
  }
  return !!(clsOrEntity.isPlayer && JJK_HERO_IDS.includes(clsOrEntity.heroClass));
}

function usesCursedEnergy(clsOrEntity) {
  if (!clsOrEntity) return false;
  const cls = typeof clsOrEntity === 'string' ? clsOrEntity : clsOrEntity.heroClass;
  return !!(cls && JJK_HERO_IDS.includes(cls) && cls !== 'toji');
}

const FRIENDS_HERO_IDS = ['fallen_paladin', 'waxidd', 'stylenismo'];

function isFriendsHero(clsOrEntity) {
  if (!clsOrEntity) return false;
  if (typeof clsOrEntity === 'string') {
    return FRIENDS_HERO_IDS.includes(clsOrEntity);
  }
  return !!(clsOrEntity.isPlayer && FRIENDS_HERO_IDS.includes(clsOrEntity.heroClass));
}

// ============================================================================
// АДАПТИВНЫЙ КРОСС-ТИРОВЫЙ БАЛАНС PVP (ТОЛЬКО gameMode === 'pvp')
// ============================================================================
function getHeroPvpTier(heroClass) {
  if (isJjkHero(heroClass)) return 'jjk';
  if (isFriendsHero(heroClass)) return 'friends';
  return 'classic';
}

function getPvpTierDmgMult(entity) {
  if (gameMode !== 'pvp' || !entity) return 1.0;
  if (typeof entity.pvpTierDmgMult === 'number' && entity.pvpTierDmgMult > 0) {
    return entity.pvpTierDmgMult;
  }
  if (entity.isPlayer && entity.id && typeof players !== 'undefined' && Array.isArray(players)) {
    const real = players.find((pl) => pl && pl.id === entity.id);
    if (real && typeof real.pvpTierDmgMult === 'number' && real.pvpTierDmgMult > 0) {
      return real.pvpTierDmgMult;
    }
  }
  if (entity.ownerId && typeof players !== 'undefined' && Array.isArray(players)) {
    const owner = players.find((pl) => pl && pl.id === entity.ownerId);
    if (owner && typeof owner.pvpTierDmgMult === 'number' && owner.pvpTierDmgMult > 0) {
      return owner.pvpTierDmgMult;
    }
  }
  return 1.0;
}

function getPvpTierHpMult(entity) {
  if (gameMode !== 'pvp' || !entity) return 1.0;
  if (typeof entity.pvpTierHpMult === 'number' && entity.pvpTierHpMult > 0) {
    return entity.pvpTierHpMult;
  }
  if (entity.isPlayer && entity.id && typeof players !== 'undefined' && Array.isArray(players)) {
    const real = players.find((pl) => pl && pl.id === entity.id);
    if (real && typeof real.pvpTierHpMult === 'number' && real.pvpTierHpMult > 0) {
      return real.pvpTierHpMult;
    }
  }
  return 1.0;
}

function applyPvpCrossTierBalance(opts = {}) {
  if (gameMode !== 'pvp' || typeof players === 'undefined' || !Array.isArray(players) || players.length === 0) {
    if (typeof players !== 'undefined' && Array.isArray(players)) {
      for (const p of players) {
        if (!p) continue;
        p.pvpTierDmgMult = 1.0;
        p.pvpTierHpMult = 1.0;
        p.pvpMatchTier = '';
      }
    }
    return '';
  }

  let hasJjk = false;
  let hasFriends = false;
  let hasClassic = false;
  for (const p of players) {
    if (!p) continue;
    const tier = getHeroPvpTier(p.heroClass);
    if (tier === 'jjk') hasJjk = true;
    else if (tier === 'friends') hasFriends = true;
    else hasClassic = true;
  }

  // Все игроки одного тира — классический баланс сохранён на 100%
  if ((hasJjk ? 1 : 0) + (hasFriends ? 1 : 0) + (hasClassic ? 1 : 0) <= 1) {
    const sameTier = hasJjk ? 'jjk' : hasFriends ? 'friends' : 'classic';
    for (const p of players) {
      if (!p) continue;
      p.pvpTierDmgMult = 1.0;
      p.pvpTierHpMult = 1.0;
      p.pvpMatchTier = sameTier;
    }
    return '';
  }

  let logMsg = '';
  if (hasJjk) {
    // Тир 3 — уровень Магической битвы (~720–880 ОЗ)
    for (const p of players) {
      if (!p) continue;
      const tier = getHeroPvpTier(p.heroClass);
      p.pvpMatchTier = 'jjk';
      if (tier === 'jjk') {
        p.pvpTierHpMult = 1.0;
        p.pvpTierDmgMult = 1.0;
      } else if (tier === 'friends') {
        const prevMax = p.maxHp;
        p.maxHp = Math.round(prevMax * 2.85);
        p.hp = p.maxHp;
        p.pvpTierHpMult = prevMax > 0 ? p.maxHp / prevMax : 2.85;
        p.pvpTierDmgMult = 1.35;
        p.attackDamage = Math.max(1, Math.round(p.attackDamage * p.pvpTierDmgMult));
      } else {
        const prevMax = p.maxHp;
        p.maxHp = clamp(Math.round(prevMax * 4.9), 700, 880);
        p.hp = p.maxHp;
        p.pvpTierHpMult = prevMax > 0 ? p.maxHp / prevMax : 4.9;
        p.pvpTierDmgMult = 1.5;
        p.attackDamage = Math.max(1, Math.round(p.attackDamage * p.pvpTierDmgMult));
      }
    }
    logMsg = 'Баланс арены: характеристики уравнены под уровень Магической битвы!';
  } else if (hasFriends && hasClassic) {
    // Тир 2 — уровень «Своих героев» (~260–290 ОЗ)
    for (const p of players) {
      if (!p) continue;
      const tier = getHeroPvpTier(p.heroClass);
      p.pvpMatchTier = 'friends';
      if (tier === 'friends') {
        p.pvpTierHpMult = 1.0;
        p.pvpTierDmgMult = 1.0;
      } else {
        const prevMax = p.maxHp;
        p.maxHp = clamp(Math.round(prevMax * 1.8), 240, 305);
        p.hp = p.maxHp;
        p.pvpTierHpMult = prevMax > 0 ? p.maxHp / prevMax : 1.8;
        p.pvpTierDmgMult = 1.18;
        p.attackDamage = Math.max(1, Math.round(p.attackDamage * p.pvpTierDmgMult));
      }
    }
    logMsg = 'Баланс арены: характеристики уравнены под дуэль с «Своими героями»!';
  }

  if (logMsg && !opts.silent && typeof emitLog === 'function') {
    emitLog(logMsg, 'gold');
  }
  return logMsg;
}

const MAP_STORAGE_KEY = 'ashsteel_map_v1';
let selectedMapPref = 'auto'; // 'auto' | 'courtyard' | 'crypt' | 'coliseum'
try {
  const savedMap = window.localStorage.getItem(MAP_STORAGE_KEY);
  if (savedMap === 'auto' || (window.MapCatalog && window.MapCatalog.MAPS[savedMap])) {
    selectedMapPref = savedMap;
  }
} catch (_err) {}

const CHAPTER_STORAGE_KEY = 'ashsteel_chapter_v1';
let selectedChapterId = 'castle'; // 'castle' | 'ch2_forest'
try {
  const savedChapter = window.localStorage.getItem(CHAPTER_STORAGE_KEY);
  if (
    savedChapter &&
    savedChapter !== 'ch2_forest' &&
    window.MapCatalog &&
    window.MapCatalog.CHAPTERS &&
    window.MapCatalog.CHAPTERS[savedChapter]
  ) {
    selectedChapterId = savedChapter;
  }
} catch (_err) {}

const DIFF_STORAGE_KEY = 'ashsteel_difficulty_v1';
let selectedDifficulty = 'normal'; // 'easy' | 'normal' | 'hard'
try {
  const savedDiff = window.localStorage.getItem(DIFF_STORAGE_KEY);
  if (window.EnemyCatalog && window.EnemyCatalog.DIFFICULTIES && window.EnemyCatalog.DIFFICULTIES[savedDiff]) {
    selectedDifficulty = savedDiff;
  }
} catch (_err) {}
if (window.ProgressStore) {
  const pData = window.ProgressStore.getData();
  if (
    pData &&
    pData.lastDifficulty &&
    window.EnemyCatalog &&
    window.EnemyCatalog.DIFFICULTIES &&
    window.EnemyCatalog.DIFFICULTIES[pData.lastDifficulty]
  ) {
    selectedDifficulty = pData.lastDifficulty;
  }
}

function getDifficultyCfg() {
  return window.EnemyCatalog.getDifficulty(selectedDifficulty);
}

// Скрытое состояние панели разработчика (не сохраняется, доступ по Ctrl+Shift+D и паролю)
const JJK_UNLOCK_STORAGE_KEY = 'ash_steel_jjk_unlocked';
let jjkHeroesUnlocked = false;
try {
  jjkHeroesUnlocked = window.localStorage.getItem(JJK_UNLOCK_STORAGE_KEY) === '1';
} catch (_err) {}

function isJjkUnlocked() {
  return !!jjkHeroesUnlocked;
}

function setJjkUnlocked() {
  jjkHeroesUnlocked = true;
  try {
    window.localStorage.setItem(JJK_UNLOCK_STORAGE_KEY, '1');
  } catch (_err) {}
}

const FRIENDS_UNLOCK_STORAGE_KEY = 'ash_steel_friends_unlocked';
let friendsHeroesUnlocked = false;
try {
  friendsHeroesUnlocked = window.localStorage.getItem(FRIENDS_UNLOCK_STORAGE_KEY) === '1';
} catch (_err) {}

function isFriendsHeroesUnlocked() {
  return !!friendsHeroesUnlocked;
}

function isChapter2Unlocked() {
  return !!(typeof devState !== 'undefined' && devState && devState.unlocked);
}

function setFriendsHeroesUnlocked() {
  friendsHeroesUnlocked = true;
  try {
    window.localStorage.setItem(FRIENDS_UNLOCK_STORAGE_KEY, '1');
  } catch (_err) {}
}

const devState = {
  accessLevel: 'none', // 'none' | 'secret' | 'full'
  unlocked: false,
  godMode: false,
  infStamina: false,
  noDebuffs: false,
  infSkills: false,
  guaranteedBarrel: false
};

function isDevGodModeFor(entity) {
  return !!(devState.godMode && entity && entity.isPlayer && entity.id === getMyPlayerId());
}

function isDevInfStaminaFor(entity) {
  return !!(devState.infStamina && entity && entity.isPlayer && entity.id === getMyPlayerId());
}

function isDevNoDebuffsFor(entity) {
  return !!(devState.noDebuffs && entity && entity.isPlayer && entity.id === getMyPlayerId());
}

function isDevInfSkillsFor(entity) {
  return !!(devState.infSkills && entity && entity.isPlayer && entity.id === getMyPlayerId());
}

let currentChapterId = 'castle';
let currentMapId = 'castle_r1';
let currentMap = window.MapCatalog.getRoom(currentMapId);
let WORLD_W = currentMap.worldW;
let WORLD_H = currentMap.worldH;
let BRAZIERS = currentMap.braziers;
let OBSTACLES = window.MapCatalog.buildObstaclesForMap(currentMapId);
let chapterRoomDeck = [];
let doorOpen = false;
let roomTransitionAlpha = 0;
const cam = { x: 0, y: 0 };

// ============================================================================
// DOM-ЭЛЕМЕНТЫ
// ============================================================================
const canvas = document.getElementById('arena-canvas');
const ctx = canvas.getContext('2d');

const ui = {
  hpFill: document.getElementById('hp-fill'),
  hpTrail: document.getElementById('hp-trail'),
  hpText: document.getElementById('hp-text'),
  playerRoleTag: document.getElementById('player-role-tag'),
  staminaFill: document.getElementById('stamina-fill'),
  staminaTrail: document.getElementById('stamina-trail'),
  staminaText: document.getElementById('stamina-text'),
  staminaLabel: document.getElementById('stamina-label'),
  exhaustedTag: document.getElementById('exhausted-tag'),
  blessingsBar: document.getElementById('blessings-bar'),
  jjkSlotBar: document.getElementById('jjk-slot-bar'),
  mahoAdaptHud: document.getElementById('maho-adapt-hud'),
  fpShardsHud: document.getElementById('fp-shards-hud'),

  altarModal: document.getElementById('altar-modal'),
  altarCardsGrid: document.getElementById('altar-cards-grid'),
  altarTimer: document.getElementById('altar-timer'),
  altarStatus: document.getElementById('altar-status'),

  enemyPanel: document.getElementById('enemy-panel'),
  enemyName: document.getElementById('enemy-name'),
  pvpHeatBadge: document.getElementById('pvp-heat-badge'),
  matchBadge: document.getElementById('match-badge'),
  enemyHpFill: document.getElementById('enemy-hp-fill'),
  enemyHpTrail: document.getElementById('enemy-hp-trail'),
  enemyShieldWrap: document.getElementById('enemy-shield-wrap'),
  enemyShieldFill: document.getElementById('enemy-shield-fill'),
  enemyShieldText: document.getElementById('enemy-shield-text'),
  enemyStaminaFill: document.getElementById('enemy-stamina-fill'),
  enemyIntent: document.getElementById('enemy-intent'),
  alliesList: document.getElementById('allies-list'),

  inventoryPanel: document.getElementById('inventory-panel'),
  slotWeapon: document.getElementById('slot-weapon'),
  slotWeaponIcon: document.getElementById('slot-weapon-icon'),
  slotWeaponName: document.getElementById('slot-weapon-name'),
  slotWeaponMeta: document.getElementById('slot-weapon-meta'),
  slotShield: document.getElementById('slot-shield'),
  slotShieldIcon: document.getElementById('slot-shield-icon'),
  slotShieldName: document.getElementById('slot-shield-name'),
  slotShieldMeta: document.getElementById('slot-shield-meta'),
  slotSkill: document.getElementById('slot-skill'),
  slotSkillIcon: document.getElementById('slot-skill-icon'),
  slotSkillKey: document.getElementById('slot-skill-key'),
  slotSkillName: document.getElementById('slot-skill-name'),
  slotSkillMeta: document.getElementById('slot-skill-meta'),
  slotSuper: document.getElementById('slot-super'),
  slotSuperIcon: document.getElementById('slot-super-icon'),
  slotSuperKey: document.getElementById('slot-super-key'),
  slotSuperName: document.getElementById('slot-super-name'),
  slotSuperMeta: document.getElementById('slot-super-meta'),
  slotPotion: document.getElementById('slot-potion'),
  slotPotionKey: document.getElementById('slot-potion-key'),
  potionCount: document.getElementById('potion-count'),

  combatLog: document.getElementById('combat-log'),
  controlsHint: document.getElementById('controls-hint'),
  btnMenu: document.getElementById('btn-menu'),
  netDot: document.getElementById('net-dot'),

  overlay: document.getElementById('overlay'),
  overlaySubtitle: document.getElementById('overlay-subtitle'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayDesc: document.getElementById('overlay-desc'),
  overlayStats: document.getElementById('overlay-stats'),
  overlayBtn: document.getElementById('overlay-btn'),
  overlayChangeHeroBtn: document.getElementById('overlay-change-hero-btn'),
  overlayMenuBtn: document.getElementById('overlay-menu-btn'),

  // Главное меню и настройки
  mainMenu: document.getElementById('main-menu'),
  btnMenuPlay: document.getElementById('btn-menu-play'),
  btnMenuRestart: document.getElementById('btn-menu-restart'),
  btnMenuTraining: document.getElementById('btn-menu-training'),
  btnMenuCoop: document.getElementById('btn-menu-coop'),
  btnMenuProgress: document.getElementById('btn-menu-progress'),
  btnMenuSettings: document.getElementById('btn-menu-settings'),

  // Окно «Прогресс / Зал Славы»
  progressModal: document.getElementById('progress-modal'),
  btnProgressX: document.getElementById('btn-progress-x'),
  btnProgressClose: document.getElementById('btn-progress-close'),
  btnProgressReset: document.getElementById('btn-progress-reset'),
  progressContent: document.getElementById('progress-content'),

  // Тренировочная арена (Полигон)
  trainingPanel: document.getElementById('training-panel'),
  btnTrainingToggle: document.getElementById('btn-training-toggle'),
  trainingLastHit: document.getElementById('training-last-hit'),
  trainingComboDmg: document.getElementById('training-combo-dmg'),
  trainingDps: document.getElementById('training-dps'),
  btnTrainingPassive: document.getElementById('btn-training-passive'),
  btnTrainingSparring: document.getElementById('btn-training-sparring'),
  btnTrainingReset: document.getElementById('btn-training-reset'),
  btnTrainingMenu: document.getElementById('btn-training-menu'),
  trainingDummySelect: document.getElementById('training-dummy-select'),
  btnTrainingJjkSpawn: document.getElementById('btn-training-jjk-spawn'),
  btnTrainingJjkDomains: document.getElementById('btn-training-jjk-domains'),
  btnTrainingJjkReset: document.getElementById('btn-training-jjk-reset'),
  trainingHeroTabs: document.getElementById('training-hero-tabs'),
  trainingHeroSwitcher: document.getElementById('training-hero-switcher'),

  // Выбор героя
  heroSelectModal: document.getElementById('hero-select-modal'),
  heroSelectSubtitle: document.getElementById('hero-select-subtitle'),
  heroSelectTitle: document.getElementById('hero-select-title'),
  spectatorBar: document.getElementById('spectator-bar'),
  btnSpectatorHeroes: document.getElementById('btn-spectator-heroes'),
  btnSpectatorEndVote: document.getElementById('btn-spectator-end-vote'),
  endVoteBar: document.getElementById('end-vote-bar'),
  endVoteText: document.getElementById('end-vote-text'),
  endVoteActions: document.getElementById('end-vote-actions'),
  endVoteWaiting: document.getElementById('end-vote-waiting'),
  btnEndVoteYes: document.getElementById('btn-end-vote-yes'),
  btnEndVoteNo: document.getElementById('btn-end-vote-no'),
  btnHeroBackX: document.getElementById('btn-hero-back-x'),
  btnHeroBack: document.getElementById('btn-hero-back'),
  btnHeroTraining: document.getElementById('btn-hero-training'),
  btnHeroConfirm: document.getElementById('btn-hero-confirm'),
  matchSetupModal: document.getElementById('match-setup-modal'),
  setupHeroBadge: document.getElementById('setup-hero-badge'),
  setupChapterSubtitle: document.getElementById('setup-chapter-subtitle'),
  chapterSelectList: document.getElementById('chapter-select-list'),
  btnSetupX: document.getElementById('btn-setup-x'),
  btnSetupBack: document.getElementById('btn-setup-back'),
  btnSetupStart: document.getElementById('btn-setup-start'),
  heroList: document.getElementById('hero-list'),
  heroPreviewCanvas: document.getElementById('hero-preview-canvas'),
  btnRotLeft: document.getElementById('btn-rot-left'),
  btnRotAuto: document.getElementById('btn-rot-auto'),
  btnRotRight: document.getElementById('btn-rot-right'),
  heroInfoRole: document.getElementById('hero-info-role'),
  heroInfoName: document.getElementById('hero-info-name'),
  heroInfoDesc: document.getElementById('hero-info-desc'),
  hsHp: document.getElementById('hs-hp'),
  hsHpNum: document.getElementById('hs-hp-num'),
  hsStam: document.getElementById('hs-stam'),
  hsStamNum: document.getElementById('hs-stam-num'),
  hsSpd: document.getElementById('hs-spd'),
  hsSpdNum: document.getElementById('hs-spd-num'),
  hsDmg: document.getElementById('hs-dmg'),
  hsDmgNum: document.getElementById('hs-dmg-num'),
  heroLmbDesc: document.getElementById('hero-lmb-desc'),
  heroRmbDesc: document.getElementById('hero-rmb-desc'),
  heroSkillDesc: document.getElementById('hero-skill-desc'),
  heroPassiveDesc: document.getElementById('hero-passive-desc'),
  mapSelectList: document.getElementById('map-select-list'),
  pvpMapBar: document.getElementById('pvp-map-bar'),
  diffSelectList: document.getElementById('diff-select-list'),
  diffInfoBox: document.getElementById('diff-info-box'),
  btnHeroDetails: document.getElementById('btn-hero-details'),
  heroDetailsModal: document.getElementById('hero-details-modal'),
  btnHeroDetailsX: document.getElementById('btn-hero-details-x'),
  btnHeroDetailsClose: document.getElementById('btn-hero-details-close'),
  hdRole: document.getElementById('hd-role'),
  hdName: document.getElementById('hd-name'),
  hdDesc: document.getElementById('hd-desc'),
  hdStatsGrid: document.getElementById('hd-stats-grid'),
  hdAbilitiesGrid: document.getElementById('hd-abilities-grid'),

  settingsModal: document.getElementById('settings-modal'),
  btnSettingsX: document.getElementById('btn-settings-x'),
  btnSettingsClose: document.getElementById('btn-settings-close'),
  btnSettingsReset: document.getElementById('btn-settings-reset'),
  btnKeybindsReset: document.getElementById('btn-keybinds-reset'),
  btnMuteAll: document.getElementById('btn-mute-all'),
  btnSettingsFullscreen: document.getElementById('btn-settings-fullscreen'),
  settingsTabBtns: Array.from(document.querySelectorAll('.settings-tab-btn')),
  settingsTabPanels: Array.from(document.querySelectorAll('.settings-tab-panel')),
  devModal: document.getElementById('dev-modal'),
  btnDevX: document.getElementById('btn-dev-x'),
  btnDevClose: document.getElementById('btn-dev-close'),
  devLockView: document.getElementById('dev-lock-view'),
  devPassInput: document.getElementById('dev-pass-input'),
  btnDevUnlock: document.getElementById('btn-dev-unlock'),
  devPassErr: document.getElementById('dev-pass-err'),
  devSecretView: document.getElementById('dev-secret-view'),
  btnSecretUnlockJjk: document.getElementById('btn-secret-unlock-jjk'),
  secretJjkStatus: document.getElementById('secret-jjk-status'),
  btnDevSecretRelogin: document.getElementById('btn-dev-secret-relogin'),
  btnDevSecretClose: document.getElementById('btn-dev-secret-close'),
  devFriendsView: document.getElementById('dev-friends-view'),
  btnSecretUnlockFriends: document.getElementById('btn-secret-unlock-friends'),
  secretFriendsStatus: document.getElementById('secret-friends-status'),
  btnDevFriendsRelogin: document.getElementById('btn-dev-friends-relogin'),
  btnDevFriendsClose: document.getElementById('btn-dev-friends-close'),
  btnDevUnlockJjk: document.getElementById('btn-dev-unlock-jjk'),
  btnDevUnlockFriends: document.getElementById('btn-dev-unlock-friends'),
  devControlsView: document.getElementById('dev-controls-view'),
  devGodMode: document.getElementById('dev-god-mode'),
  devInfStamina: document.getElementById('dev-inf-stamina'),
  devNoDebuffs: document.getElementById('dev-no-debuffs'),
  devInfSkills: document.getElementById('dev-inf-skills'),
  btnDevSkipWave: document.getElementById('btn-dev-skip-wave'),
  btnDevBossP2: document.getElementById('btn-dev-boss-p2'),
  btnDevBossP3: document.getElementById('btn-dev-boss-p3'),
  devMinibossSelect: document.getElementById('dev-miniboss-select'),
  btnDevGotoMiniboss: document.getElementById('btn-dev-goto-miniboss'),
  devRoomSelect: document.getElementById('dev-room-select'),
  btnDevGotoRoom: document.getElementById('btn-dev-goto-room'),
  btnDevSpawnBarrel: document.getElementById('btn-dev-spawn-barrel'),
  devJjkMapSelect: document.getElementById('dev-jjk-map-select'),
  btnDevGotoJjkMap: document.getElementById('btn-dev-goto-jjk-map'),
  btnDevGotoBoss: document.getElementById('btn-dev-goto-boss'),
  btnDevColossusS4: document.getElementById('btn-dev-colossus-s4'),
  btnDevColossusS5: document.getElementById('btn-dev-colossus-s5'),
  setMasterVol: document.getElementById('set-master-vol'),
  setMasterVolVal: document.getElementById('set-master-vol-val'),
  btnTestMasterVol: document.getElementById('btn-test-master-vol'),
  setMusicEnabled: document.getElementById('set-music-enabled'),
  setMusicVol: document.getElementById('set-music-vol'),
  setMusicVolVal: document.getElementById('set-music-vol-val'),
  setSfxEnabled: document.getElementById('set-sfx-enabled'),
  setCombatVol: document.getElementById('set-combat-vol'),
  setCombatVolVal: document.getElementById('set-combat-vol-val'),
  btnTestCombatVol: document.getElementById('btn-test-combat-vol'),
  setSkillsVol: document.getElementById('set-skills-vol'),
  setSkillsVolVal: document.getElementById('set-skills-vol-val'),
  btnTestSkillsVol: document.getElementById('btn-test-skills-vol'),
  setEnvVol: document.getElementById('set-env-vol'),
  setEnvVolVal: document.getElementById('set-env-vol-val'),
  btnTestEnvVol: document.getElementById('btn-test-env-vol'),
  setFlashIntensity: document.getElementById('set-flash-intensity'),
  setFlashIntensityVal: document.getElementById('set-flash-intensity-val'),
  setHitCinematics: document.getElementById('set-hit-cinematics'),
  rowSeparateSuperBtn: document.getElementById('row-separate-super-btn'),
  setSeparateSuperBtn: document.getElementById('set-separate-super-btn'),
  labelSeparateSuperBtn: document.getElementById('label-separate-super-btn'),
  noteSeparateSuperBtn: document.getElementById('note-separate-super-btn'),
  controlsHintNote: document.getElementById('controls-hint-note'),
  setControlsHint: document.getElementById('set-controls-hint'),
  setCombatLog: document.getElementById('set-combat-log'),
  setTelegraphs: document.getElementById('set-telegraphs'),
  setAimTrajectory: document.getElementById('set-aim-trajectory'),
  setHideOppTrajectory: document.getElementById('set-hide-opp-trajectory'),
  setSimpleDescriptions: document.getElementById('set-simple-descriptions'),
  keybindsList: document.getElementById('keybinds-list'),

  // Сетевое лобби
  netModal: document.getElementById('net-modal'),
  netModalTitle: document.getElementById('net-modal-title'),
  btnNetClose: document.getElementById('btn-net-close'),
  netStatusBar: document.getElementById('net-status-bar'),
  netConnectedBox: document.getElementById('net-connected-box'),
  connectedSummary: document.getElementById('connected-summary'),
  connectedPing: document.getElementById('connected-ping'),
  lobbyRoomCodeWrap: document.getElementById('lobby-room-code-wrap'),
  lobbyRoomCode: document.getElementById('lobby-room-code'),
  btnLobbyCopyCode: document.getElementById('btn-lobby-copy-code'),
  lobbyPlayersList: document.getElementById('lobby-players-list'),
  lobbyModeSegmented: document.getElementById('lobby-mode-segmented'),
  lobbyModeReadonly: document.getElementById('lobby-mode-readonly'),
  btnLobbyModeCoop: document.getElementById('btn-lobby-mode-coop'),
  btnLobbyModePvp: document.getElementById('btn-lobby-mode-pvp'),
  lobbyPrepBox: document.getElementById('lobby-prep-box'),
  lobbyPveSettings: document.getElementById('lobby-pve-settings'),
  lobbyDiffList: document.getElementById('lobby-diff-list'),
  lobbyDiffReadonly: document.getElementById('lobby-diff-readonly'),
  lobbyPveStageSelect: document.getElementById('lobby-pve-stage-select'),
  lobbyPveStageReadonly: document.getElementById('lobby-pve-stage-readonly'),
  lobbyMapReadonly: document.getElementById('lobby-map-readonly'),
  lobbyCountdownBanner: document.getElementById('lobby-countdown-banner'),
  lobbyInMatchBox: document.getElementById('lobby-in-match-box'),
  lobbyInMatchText: document.getElementById('lobby-in-match-text'),
  btnLobbyReturnFromMatch: document.getElementById('btn-lobby-return-from-match'),
  btnDisconnect: document.getElementById('btn-disconnect'),
  netConnectPanels: document.getElementById('net-connect-panels'),

  // Компактная модалка досье героя в онлайн-лобби
  lobbyHeroInfoModal: document.getElementById('lobby-hero-info-modal'),
  btnLobbyHeroInfoX: document.getElementById('btn-lobby-hero-info-x'),
  btnLobbyHeroInfoClose: document.getElementById('btn-lobby-hero-info-close'),
  lhiRole: document.getElementById('lhi-role'),
  lhiName: document.getElementById('lhi-name'),
  lhiDesc: document.getElementById('lhi-desc'),
  lhiStatsGrid: document.getElementById('lhi-stats-grid'),
  lhiAbilitiesGrid: document.getElementById('lhi-abilities-grid'),

  tabQuick: document.getElementById('tab-quick'),
  tabManual: document.getElementById('tab-manual'),
  panelQuick: document.getElementById('panel-quick'),
  panelManual: document.getElementById('panel-manual'),

  btnCreateRoom: document.getElementById('btn-create-room'),
  roomCodeBox: document.getElementById('room-code-box'),
  roomCodeValue: document.getElementById('room-code-value'),
  btnCopyRoom: document.getElementById('btn-copy-room'),
  inputRoomCode: document.getElementById('input-room-code'),
  btnJoinRoom: document.getElementById('btn-join-room'),

  btnManualOffer: document.getElementById('btn-manual-offer'),
  manualOfferOut: document.getElementById('manual-offer-out'),
  btnCopyOffer: document.getElementById('btn-copy-offer'),
  manualAnswerIn: document.getElementById('manual-answer-in'),
  btnManualFinish: document.getElementById('btn-manual-finish'),
  manualOfferIn: document.getElementById('manual-offer-in'),
  btnManualAccept: document.getElementById('btn-manual-accept'),
  manualAnswerOut: document.getElementById('manual-answer-out'),
  btnCopyAnswer: document.getElementById('btn-copy-answer')
};


const sfx = new window.SoundEngine();

// ============================================================================
// СЕТЕВОЙ МЕНЕДЖЕР
// ============================================================================
const net = new window.NetManager();


// ============================================================================
// ЭФФЕКТЫ + СЕТЕВАЯ РАССЫЛКА СОБЫТИЙ
// ============================================================================
const particles = [];
const floatingTexts = [];
const ghosts = [];
const slashTrails = [];
const fireRings = [];
let groundWaves = [];
let gwSeqId = 0;
let magmaWalls = [];
let mwSeqId = 0;
let archerClones = [];
let clSeqId = 0;
let necroEruptions = [];
let erSeqId = 0;
let golemDrops = [];
let gdSeqId = 0;
let necroCutscene = null; // { timer, duration, x, y, necroId, spawnedGolem, sacSkeletons: [] }
let paladinBeams = []; // Лучи света от Священников
let pbSeqId = 0;
let paladinSkySpears = []; // Падающие с неба Копья Небес
let pssSeqId = 0;
let paladinSpearObstacles = []; // Воткнутые полубоком Копья Небес (физические преграды!)
let paladinDroppedShield = null; // Брошенный на землю щит во II фазе (декорация)
let paladinRunes = []; // До 6 золотых рун-ловушек во II фазе
let prnSeqId = 0;
let paladinThrownSpear = null; // Брошенное Копьё Света в III фазе («Молот Тора»)
let paladinCutscene = null; // 15с кат-сцена с 5 епископами при воскрешении
let colossusTotems = []; // Тотемы неуязвимости Демона (3 удара каждый, нити к боссу)
let cTotSeqId = 0;
let colossusTotemBlasts = []; // Взрывы прямо под героем, добившим тотем (только кувырок!)
let colossusSpikes = []; // Чёрные шипы (15 хаотичных на 30% ХП или точечные)
let colossusFireRings = []; // Кольца пламени на 3с после раскрутки Колосса
let colossusBlasters = []; // Гастер-бластеры (черепа с лучами на финальных 10% ХП, 20с, до 6 черепов!)
let cBlsSeqId = 0;
let colossusDarkBeams = []; // Тёмные лучи сверху от Чёрта-чернокнижника
let colossusCutscene = null; // Эпичные 10–13с кат-сцены Колосса (stage2 / demon / red_demon)
let jjkDomains = []; // Расширения территории героев «Магической битвы»
let jjkDomSeqId = 0;
let jjkSlashes = []; // Визуально-боевые разрезы Сукуны
let jjkSlSeqId = 0;
let jjkBolts = []; // Вспышки молний Хадзимэ Касимо
let jjkSuperEffects = []; // Мировые супер-эффекты 4-го слота JJK (Дракон Касимо, Узумаки Гето, Луч Юты, следы Тодзи)
let jjkSuperSeqId = 0;
let hitCinematicTimer = 0; // Кинематографичное замедление времени и приближение камеры при особых ударах
let hitCinematicMax = 0.5;
let hitCinematicFocus = { x: 0, y: 0 };
let enemyGlobalSkillCd = 0; // Анти-спам активок для толпы обычных мобов на Сложной сложности (2.6с)


// ============================================================================
// СОЗДАНИЕ СУЩНОСТЕЙ: ИГРОКИ (ДО 3) И УМНЫЕ ВРАГИ
// ============================================================================
const PLAYER_PRESETS = {
  p1: { name: 'РЫЦАРЬ ПЕПЛА', palette: 'steel' },
  p2: { name: 'КЛИНОК ЗАКАТА', palette: 'crimson' },
  p3: { name: 'СТРАЖ ИЗУМРУДА', palette: 'emerald' }
};

const HERO_STORAGE_KEY = 'ashsteel_hero_v1';
let savedLocalHero = 'knight';
try {
  const h = window.localStorage.getItem(HERO_STORAGE_KEY);
  if (h && window.HeroCatalog && window.HeroCatalog.HERO_CLASSES[h]) savedLocalHero = h;
} catch (_err) {}
if (window.ProgressStore) {
  const pData = window.ProgressStore.getData();
  if (
    pData &&
    pData.lastHero &&
    window.HeroCatalog &&
    window.HeroCatalog.HERO_CLASSES &&
    window.HeroCatalog.HERO_CLASSES[pData.lastHero]
  ) {
    savedLocalHero = pData.lastHero;
  }
}

if (window.HeroCatalog && window.HeroCatalog.HERO_CLASSES[savedLocalHero]) {
  const savedHeroObj = window.HeroCatalog.HERO_CLASSES[savedLocalHero];
  if (savedHeroObj.friendsSecret && !isFriendsHeroesUnlocked()) {
    savedLocalHero = 'knight';
  } else if (savedHeroObj.secret && !savedHeroObj.friendsSecret && !isJjkUnlocked()) {
    savedLocalHero = 'knight';
  }
}

const playerHeroChoices = {
  p1: savedLocalHero,
  p2: 'knight',
  p3: 'knight'
};

function createPlayer(id, x, y, angle, paletteOverride = null, heroClassOverride = null) {
  const preset = PLAYER_PRESETS[id] || PLAYER_PRESETS.p1;
  const palette = paletteOverride || preset.palette;
  const heroId = heroClassOverride || playerHeroChoices[id] || 'knight';
  const hero = window.HeroCatalog.getHero(heroId);
  const isPvp = gameMode === 'pvp';
  const baseMaxHp = isPvp
    ? PVP_BALANCE.jjkBaseHp && PVP_BALANCE.jjkBaseHp[hero.id]
      ? PVP_BALANCE.jjkBaseHp[hero.id]
      : Math.round(hero.hp * PVP_BALANCE.maxHpMult)
    : hero.hp;
  const startPotions = isPvp ? PVP_BALANCE.startingPotions : 2;
  return {
    id,
    isPlayer: true,
    heroClass: hero.id,
    weaponKind: hero.weaponKind,
    name: id === 'p1' ? hero.name : `${hero.name} (${id.toUpperCase()})`,
    team: id,
    palette, // 'steel' | 'crimson' | 'emerald'
    x,
    y,
    targetX: x,
    targetY: y,
    vx: 0,
    vy: 0,
    radius: hero.id === 'berserker' || hero.id === 'mahoraga' || hero.id === 'fallen_paladin' ? 19 : hero.id === 'assassin' ? 15 : 17,
    angle,
    targetAngle: angle,

    hp: baseMaxHp,
    maxHp: baseMaxHp,
    pvpTierDmgMult: 1.0,
    pvpTierHpMult: 1.0,
    pvpMatchTier: '',
    stamina: hero.stamina,
    maxStamina: hero.stamina,
    moveSpeed: hero.moveSpeed,
    dodgeCost: hero.dodgeCost,
    staminaDelay: 0,
    exhaustedTimer: 0,
    armor: hero.armor || 0,
    enraged: false,
    counterReadyTimer: 0,
    burnTimer: 0,
    burnTick: 0,
    burnOwner: null,
    bleedTimer: 0,
    bleedTick: 0,
    bleedOwner: null,
    slowTimer: 0,
    nauseaTimer: 0,
    invertTimer: 0,
    disorientTimer: 0,
    flashBlindTimer: 0,
    blackFlashTimer: 0,
    armorPierceTimer: 0,
    chargeTimer: 0,
    samuraiUltActive: false,
    samuraiStanceTimer: 0,
    samuraiStacks: 0,
    woundSlowTimer: 0,
    voidSlowTimer: 0,
    gojoInfinityTimer: 0,
    gojoInfinityCd: 0,
    gojoPurpleCd: 0,
    gojoComboLock: false,
    gojoOrbitCd: 0,
    gojoRedChargeCd: 0,
    gojoPurple200Cd: 0,
    gojoChargeKind: '',
    gojoChargeTimer: 0,
    gojoOrbitTimer: 0,
    gojoOrbitLockTimer: 0,
    gojoOrbitAngle: 0,
    gojoOrbitRadius: 75,
    gojoOrbitTick: 0,
    gojoBrainOverheatTimer: 0,
    gojoReverseTimer: 0,
    sukunaCharge: 0,
    sukunaHitCount: 0,
    sukunaLmbCd: 0,
    sukunaStormCd: 0,
    sukunaStormCharge: 0,
    sukunaExhaustTimer: 0,
    mahoWheelRot: 0,
    mahoWheelFlash: 0,
    mahoAdaptBuffTimer: 0,
    mahoRoarSpeedTimer: 0,
    mahoAdaptCd: 0,
    mahoAdaptStacks: { melee: 0, ranged: 0, dot: 0 },
    mahoTotalAdaptations: 0,
    jjkAdaptMap: {},
    jjkAdaptStacks: 0,
    jjkAdaptCat: '',
    jjkPierceReady: false,
    jjkLastTech: '',
    jjkFlaskTimer: 0,
    itadoriBfCd: 0,
    tojiWeapon: 'dagger',
    tojiAwakened: false,
    tojiAwakenLinger: 0,
    tojiHitCount: 0,
    mahitoStacks: 0,
    mahitoStackTimer: 0,
    slimeTimer: 0,
    mahitoSlimeImmunity: 0,
    mahitoTrueFormTimer: 0,
    mahitoCurseTimer: 0,
    mahitoCurseTick: 0,
    mahitoCurseOwner: null,
    kashimoAuraCycle: 0,
    kashimoAuraActive: false,
    kashimoAmberTimer: 0,
    kashimoExhaustTimer: 0,
    kashimoInvertIcd: 0,
    kashimoAuraPulseTick: 0,
    kashimoShockTimer: 0,
    kashimoShockTick: 0,
    kashimoShockIsUlt: false,
    kashimoShockOwner: null,
    kashimoAuraSlowTimer: 0,
    kashimoChargedBoltCd: 0,
    kashimoChargeTimer: 0,
    kashimoInvertTimer: 0,
    invertControlTimer: 0,
    hakariStance: 'phys',
    hakariStanceTimer: 0,
    hakariLastHitMode: 'phys',
    hakariJackpotTimer: 0,
    hakariBuffTimer: 0,
    hakariShieldHp: 0,
    hakariShieldTimer: 0,
    hakariPity: 0,
    hakariRegenAccum: 0,
    hakariWeakenTimer: 0,
    yutaCopiedTech: '',
    yutaTechPool: [],
    yutaCopyCd: 0,
    yutaRikaX: x,
    yutaRikaY: y,
    yutaRikaStrikeX: x,
    yutaRikaStrikeY: y,
    yutaRikaStrikeAngle: 0,
    yutaRikaStrikeTimer: 0,
    getoSelectedSpirit: 0,
    getoHitCount: 0,
    getoSwapCd: 0,
    getoSwitchCd: 0,
    getoSlowTimer: 0,
    getoSpiritCds: {},
    jjkDomCastTimer: 0,
    jjkDomCastMax: 0,
    jjkDomCastKind: '',
    jjkDomCastAim: 0,
    superSkillCd: 0,
    superCastTimer: 0,
    superCastMax: 0,
    superCastKind: '',
    superCastX: 0,
    superCastY: 0,
    superCastAngle: 0,
    yutaRikaCooldown: 0,
    tojiWindedTimer: 0,
    tojiBlitzTimer: 0,
    tojiBlitzHitsLeft: 0,
    tojiBlitzTick: 0,
    tojiBlitzTargetId: '',
    tojiBlitzAngle: 0,
    mahitoWormTimer: 0,
    mahitoExhaustTimer: 0,
    mahitoWormHitMap: null,
    getoSuperExhaustTimer: 0,
    mahoragaLeapZ: 0,
    mahoragaExhaustTimer: 0,
    hakariGambleStanceTimer: 0,
    hakariGambleBank: 0,
    hakariTripleTimer: 0,
    hakariExhaustTimer: 0,
    itadoriExhaustTimer: 0,
    itadoriDivMarkTimer: 0,
    itadoriDivMarkOwner: '',
    getoUzumakiTier: 0,
    getoUzumakiDmg: 0,
    getoUzumakiRadius: 110,
    getoUzumakiSpiritIds: [],
    isGetoSpirit: false,
    spiritKind: '',
    spiritTier: '',
    ownerId: '',
    spiritSpawnTime: 0,
    spiritAttackCd: 0,
    hakariUnluckyTimer: 0,
    fpShards: 0,
    fpHitCount: 0,
    fpAscendTimer: 0,
    waxiddRmbHolding: false,
    waxiddRmbHold: 0,
    waxiddStickyCd: 0,
    waxiddStickySlowTimer: 0,
    waxiddJumpZ: 0,
    waxiddJumpStartX: x,
    waxiddJumpStartY: y,
    waxiddJumpTargetX: x,
    waxiddJumpTargetY: y,
    waxiddJumpDur: 0.58,
    waxiddJumpElapsed: 0,
    gravPressSlowTimer: 0,
    gravUltSlowTimer: 0,
    gravOverloadTimer: 0,
    gravOverloadOwner: '',
    gravStacks: 0,
    gravStackOwner: '',
    gravOrbCount: 0,
    gravDrawTimer: 0,
    gravRmbHolding: false,
    gravRmbHold: 0,
    gravPressActive: false,
    gravPressTimer: 0,
    gravDrawArcId: '',
    fpShieldHp: 0,
    fpSlamCharge: 0,
    fpSlamCd: 0,
    fpBlockRetaliateCd: 0,
    isFpSkeleton: false,
    fpSkeletonKind: '',
    comboHitTargetId: '',
    comboHitExpire: 0,

    state: 'idle', // idle, windup, active, recovery, dodge, stagger, drinking, dead
    stateTimer: 0,
    stateDuration: 0,

    blocking: false,
    blockStartTime: 0,
    blockHoldDuration: 0,

    swingDir: 1,
    hitConnected: false,
    whiffed: false,
    currentAttackId: 0,
    attackType: 'slash',
    attackReach: hero.attackReach,
    attackArc: hero.attackArc,
    attackDamage: hero.attackDamage,
    attackOriginAngle: angle,
    hitTargets: new Set(),

    dodgeAngle: angle,
    invulnTimer: 0,

    potions: startPotions,
    maxPotions: 5,
    potionApplied: false,
    blessings: [],
    secondWindUsedThisRoom: false,
    predatorStepTimer: 0,
    predatorRollSeq: 0,
    predatorConsumedRollSeq: 0,
    altarHitCount: 0,
    altarSparkLastHitTime: -99,
    duelistBloodLastTime: -99,

    lastAtkSeq: 0,
    lastAltSeq: 0,
    lastSkillSeq: 0,
    lastExtraSkillSeq: 0,
    lastSuperSeq: 0,
    lastJjkSlotSeq: 0,
    lastDodgeSeq: 0,
    lastPotSeq: 0,
    skillCooldown: 0,
    rmbCooldown: 0,
    skillDashTimer: 0,
    skillDashAngle: 0,
    skillDashSpeed: 0,
    skillDashKind: '',
    skillDashHitIds: new Set(),

    hurtFlash: 0,
    stepPhase: 0,

    // База под будущие системы (магазин усилений и расширенная итоговая таблица)
    gold: 0,
    upgrades: createDefaultUpgrades(),
    matchStats: createEmptyMatchStats()
  };
}

function createEnemy(id, x, y, archetype = 'guard', hpMult = 1.0) {
  const cfg = window.EnemyCatalog.getArchetype(archetype);
  const diff = getDifficultyCfg();
  const hpBase = Math.max(35, Math.round(cfg.hp * hpMult * diff.hpMult));
  const enemyArmor = cfg.isBoss ? cfg.armor || 0 : diff.enemyPassives ? cfg.armor || 0 : 0;
  const enemyCanGuard = cfg.id === 'spearman' ? diff.enemyPassives : !!cfg.canGuard;
  const initAgg = clamp((cfg.aggressionBias || 0.65) + diff.aggressionDelta, 0.25, 0.95);

  return {
    id,
    isPlayer: false,
    archetype: cfg.id,
    role: cfg.role,
    isBoss: !!cfg.isBoss,
    weaponKind: cfg.weaponKind,
    name: cfg.name,
    team: 'ai',
    x,
    y,
    targetX: x,
    targetY: y,
    vx: 0,
    vy: 0,
    radius: cfg.radius,
    angle: PI,
    targetAngle: PI,

    hp: hpBase,
    maxHp: hpBase,
    stamina: cfg.stamina,
    maxStamina: cfg.stamina,
    staminaRegen: cfg.staminaRegen,
    staminaDelayBase: cfg.staminaDelay,
    staminaDelay: 0,
    exhaustedTimer: 0,
    armor: enemyArmor,
    enraged: false,
    burnTimer: 0,
    burnTick: 0,
    burnOwner: null,
    bleedTimer: 0,
    bleedTick: 0,
    bleedOwner: null,
    slowTimer: 0,
    nauseaTimer: 0,
    invertTimer: 0,
    disorientTimer: 0,
    flashBlindTimer: 0,
    blackFlashTimer: 0,
    armorPierceTimer: 0,
    chargeTimer: 0,
    samuraiUltActive: false,
    samuraiStanceTimer: 0,
    samuraiStacks: 0,
    woundSlowTimer: 0,
    voidSlowTimer: 0,
    gojoInfinityTimer: 0,
    gojoInfinityCd: 0,
    gojoPurpleCd: 0,
    gojoComboLock: false,
    gojoOrbitCd: 0,
    gojoRedChargeCd: 0,
    gojoPurple200Cd: 0,
    gojoChargeKind: '',
    gojoChargeTimer: 0,
    gojoOrbitTimer: 0,
    gojoOrbitLockTimer: 0,
    gojoOrbitAngle: 0,
    gojoOrbitRadius: 75,
    gojoOrbitTick: 0,
    gojoBrainOverheatTimer: 0,
    gojoReverseTimer: 0,
    sukunaCharge: 0,
    sukunaHitCount: 0,
    sukunaLmbCd: 0,
    sukunaStormCd: 0,
    sukunaStormCharge: 0,
    sukunaExhaustTimer: 0,
    mahoWheelRot: 0,
    mahoWheelFlash: 0,
    mahoAdaptBuffTimer: 0,
    mahoRoarSpeedTimer: 0,
    mahoAdaptCd: 0,
    mahoAdaptStacks: { melee: 0, ranged: 0, dot: 0 },
    mahoTotalAdaptations: 0,
    jjkAdaptMap: {},
    jjkAdaptStacks: 0,
    jjkAdaptCat: '',
    jjkPierceReady: false,
    jjkLastTech: '',
    jjkFlaskTimer: 0,
    itadoriBfCd: 0,
    tojiWeapon: 'dagger',
    tojiAwakened: false,
    tojiAwakenLinger: 0,
    tojiHitCount: 0,
    mahitoStacks: 0,
    mahitoStackTimer: 0,
    slimeTimer: 0,
    mahitoSlimeImmunity: 0,
    mahitoTrueFormTimer: 0,
    mahitoCurseTimer: 0,
    mahitoCurseTick: 0,
    mahitoCurseOwner: null,
    kashimoAuraCycle: 0,
    kashimoAuraActive: false,
    kashimoAmberTimer: 0,
    kashimoExhaustTimer: 0,
    kashimoInvertIcd: 0,
    kashimoAuraPulseTick: 0,
    kashimoShockTimer: 0,
    kashimoShockTick: 0,
    kashimoShockIsUlt: false,
    kashimoShockOwner: null,
    kashimoAuraSlowTimer: 0,
    kashimoChargedBoltCd: 0,
    kashimoChargeTimer: 0,
    kashimoInvertTimer: 0,
    invertControlTimer: 0,
    hakariStance: 'phys',
    hakariStanceTimer: 0,
    hakariLastHitMode: 'phys',
    hakariJackpotTimer: 0,
    hakariBuffTimer: 0,
    hakariShieldHp: 0,
    hakariShieldTimer: 0,
    hakariPity: 0,
    hakariRegenAccum: 0,
    hakariWeakenTimer: 0,
    yutaCopiedTech: '',
    yutaTechPool: [],
    yutaCopyCd: 0,
    yutaRikaX: x,
    yutaRikaY: y,
    yutaRikaStrikeX: x,
    yutaRikaStrikeY: y,
    yutaRikaStrikeAngle: 0,
    yutaRikaStrikeTimer: 0,
    getoSelectedSpirit: 0,
    getoHitCount: 0,
    getoSwapCd: 0,
    getoSwitchCd: 0,
    getoSlowTimer: 0,
    getoSpiritCds: {},
    jjkDomCastTimer: 0,
    jjkDomCastMax: 0,
    jjkDomCastKind: '',
    jjkDomCastAim: 0,
    superSkillCd: 0,
    superCastTimer: 0,
    superCastMax: 0,
    superCastKind: '',
    superCastX: 0,
    superCastY: 0,
    superCastAngle: 0,
    yutaRikaCooldown: 0,
    tojiWindedTimer: 0,
    tojiBlitzTimer: 0,
    tojiBlitzHitsLeft: 0,
    tojiBlitzTick: 0,
    tojiBlitzTargetId: '',
    tojiBlitzAngle: 0,
    mahitoWormTimer: 0,
    mahitoExhaustTimer: 0,
    mahitoWormHitMap: null,
    getoSuperExhaustTimer: 0,
    mahoragaLeapZ: 0,
    mahoragaExhaustTimer: 0,
    hakariGambleStanceTimer: 0,
    hakariGambleBank: 0,
    hakariTripleTimer: 0,
    hakariExhaustTimer: 0,
    itadoriExhaustTimer: 0,
    itadoriDivMarkTimer: 0,
    itadoriDivMarkOwner: '',
    getoUzumakiTier: 0,
    getoUzumakiDmg: 0,
    getoUzumakiRadius: 110,
    getoUzumakiSpiritIds: [],
    isGetoSpirit: false,
    spiritKind: '',
    spiritTier: '',
    ownerId: '',
    spiritSpawnTime: 0,
    spiritAttackCd: 0,
    hakariUnluckyTimer: 0,
    fpShards: 0,
    fpHitCount: 0,
    fpAscendTimer: 0,
    waxiddRmbHolding: false,
    waxiddRmbHold: 0,
    waxiddStickyCd: 0,
    waxiddStickySlowTimer: 0,
    waxiddJumpZ: 0,
    waxiddJumpStartX: x,
    waxiddJumpStartY: y,
    waxiddJumpTargetX: x,
    waxiddJumpTargetY: y,
    waxiddJumpDur: 0.58,
    waxiddJumpElapsed: 0,
    gravPressSlowTimer: 0,
    gravUltSlowTimer: 0,
    gravOverloadTimer: 0,
    gravOverloadOwner: '',
    gravStacks: 0,
    gravStackOwner: '',
    gravOrbCount: 0,
    gravDrawTimer: 0,
    gravRmbHolding: false,
    gravRmbHold: 0,
    gravPressActive: false,
    gravPressTimer: 0,
    gravDrawArcId: '',
    fpShieldHp: 0,
    fpSlamCharge: 0,
    fpSlamCd: 0,
    fpBlockRetaliateCd: 0,
    isFpSkeleton: false,
    fpSkeletonKind: '',
    comboHitTargetId: '',
    comboHitExpire: 0,
    burstLeft: 0,
    bossPhase: 1,
    phase2Triggered: false,
    crossbowLoaded: false,
    crossbowCooldown: 0,
    slamCooldown: 0,
    spinCooldown: 0,
    skillCooldown: !cfg.isBoss && !cfg.isSummon && !cfg.isGolem ? 5.0 + Math.random() * 2.5 : 2.5 + Math.random() * 2.0,
    rmbCooldown: 2.0,
    necroPhase: 1,
    necroShieldHp: 0,
    necroShieldMax: 0,
    necroShieldTimer: 0,
    necroShieldInvuln: false,
    necroDmgAccum: 0,
    necroSkullCd: 2.0,
    necroSummonCd: 1.0,
    necroPalmCd: 0,
    necroEruptCd: 1.5,
    necroHitsLeft: 0,
    golemAirborne: false,
    golemLeapCd: 4.5,
    paladinPhase: 1,
    paladinShieldHp: 0,
    paladinShieldMax: 0,
    paladinPriestsSpawned: false,
    paladinSpear1Done: false,
    paladinSpear2Done: false,
    paladinHasShield: archetype === 'miniboss_paladin',
    paladinDashCd: 2.6,
    paladinSlamCd: 3.8,
    paladinRuneCd: 2.0,
    paladinThrowCd: 3.0,
    paladinGiantStrikeDone: false,
    paladinGiantActive: false,
    paladinCastSpear: null,
    paladinDashHitIds: new Set(),
    paladinDashAngle: 0,
    priestBeamCd: 1.4 + Math.random() * 1.1,
    colossusStage: 1, // 1: обычный, 2: красный 50%, 3: демон 100%, 4: демон 30% + парные мечи, 5: красный демон 10%
    colossusShieldTimer: 0,
    colossusShieldCd: archetype === 'boss_knight' ? window.BossCatalog.COLOSSUS.shieldStartCooldown : 0,
    colossusDodgeCd: archetype === 'boss_knight' ? window.BossCatalog.COLOSSUS.dodgeStartCooldown : 0,
    colossusDefenseGap: 0,
    colossusDodgeAngle: 0,
    colossusDodgeDir: 1,
    colossusRangedHitTimes: [],
    colossusTotemIndex: 0,
    colossusStage4TotemsBroken: 0,
    colossusImpsSpawned: false,
    colossusDualSwords: false,
    colossusDualSecondPending: false,
    colossusDualGapTimer: 0,
    colossusSpikeStormCd: 0,
    colossusTargetedSpikeCd: 2.0,
    colossusBlasterPhaseTimer: 0,
    colossusBlasterSpawnCd: 0,
    colossusIntangible: false,
    crossbowLeftLoaded: false,
    crossbowRightLoaded: false,
    crossbowLeftCd: 2.2,
    crossbowRightCd: 4.5,
    impBeamCd: 1.5 + Math.random() * 0.8,

    potions: !cfg.isBoss && !cfg.isSummon && !cfg.isGolem ? 0 : cfg.potions || 0,
    potionApplied: false,
    healCooldown: 0,

    state: 'idle',
    stateTimer: 0,
    stateDuration: 0,

    attackType: 'slash',
    swingDir: 1,
    hitConnected: false,
    attackReach: cfg.attackReach,
    attackArc: cfg.attackArc,
    attackDamage: Math.max(1, Math.round(cfg.damageLight * diff.damageMult)),
    attackOriginAngle: PI,
    hitTargets: new Set(),

    moveSpeed: Math.round(cfg.moveSpeed * diff.speedMult),
    minRange: cfg.minRange || 0,
    maxRange: cfg.maxRange || cfg.attackReach,
    canGuard: enemyCanGuard,
    canBackstep: !!cfg.canBackstep,

    aiMode: 'STALK',
    aiStance: Math.random() < initAgg ? 'AGGRESSIVE' : 'DEFENSIVE',
    stanceTimer: 1.4 + Math.random() * 1.4,
    aggressionTimer: 0,
    comboLeft: 0,
    lungeCooldown: 0.6,
    aiLabel: 'ВЫЖИДАЕТ',
    aiLabelTone: '',
    strafeDir: Math.random() < 0.5 ? 1 : -1,
    strafeSwitchTimer: 1.2 + Math.random() * 0.8,
    decisionCooldown: 0.35 + Math.random() * 0.25,
    backstepCooldown: 0,
    guardCooldown: 0,
    punishCooldown: 0,
    playerBlockTracker: 0,
    desiredDist: cfg.desiredDist,
    lastPlayerWhiffId: 0,
    focusTargetId: 'p1',

    backstepAngle: 0,
    hurtFlash: 0,
    stepPhase: 0,

    // База под будущие системы (магазин усилений и расширенная итоговая таблица)
    gold: 0,
    upgrades: createDefaultUpgrades(),
    matchStats: createEmptyMatchStats()
  };
}


// ============================================================================
// ГЛОБАЛЬНОЕ СОСТОЯНИЕ ИГРЫ И ВВОД
// ============================================================================
let gameMode = 'solo'; // 'solo' | 'pvp' | 'coop'
let selectedLobbyMode = 'pvp';

// Состояние онлайн-лобби (авторитетное на хосте p1, синхронизируется гостям через lobby_state)
const LOBBY_COUNTDOWN_SEC = 3.0;
const onlineLobby = {
  active: false, // true, когда комната активна и игроки находятся в лобби (не в бою)
  phase: 'mode_select', // 'mode_select' | 'hero_select' | 'countdown' | 'in_match'
  mode: null, // null | 'coop' | 'pvp'
  difficulty: selectedDifficulty || 'normal',
  pveStage: 'castle_auto', // выбранный этап / стартовая арена PvE (без JJK)
  pvpMap: selectedMapPref || 'auto',
  countdown: 0,
  roomCode: '',
  pickSeq: 0,
  players: {}, // { p1: { id, heroId, heroChosen, picking, ready }, p2?, p3? }
  _lastCountdownCeil: 0
};
let lastAutoOpenedPickSeq = 0;
let heroSelectOnlineMode = false;
let heroSelectBrowseOnly = false;
let players = [];
let enemies = [];
let projectiles = [];
let fireZones = [];
let projSeqId = 0;
let fzSeqId = 0;

let gameTime = 0;
let pvpElapsed = 0;
let waveNumber = 1;
let waveClearTimer = 0;
let hitstopTimer = 0;
let shakeTime = 0;
let shakeIntensity = 0;
let showAiDebug = false;
let gameOver = false;
let attackSeqId = 0;
let endOverlayTimer = null;

// Флаги отслеживания прогресса и защиты от Dev-режима / двойной записи
let devTaintedRun = false;
let runRecorded = false;
let chapterVictoryRecorded = false;
let lastRecordedWaveInRun = 0;

function hasActiveDevCheats() {
  return !!(devState.godMode || devState.infStamina || devState.noDebuffs || devState.infSkills);
}

function markRunDevTainted() {
  if (devTaintedRun) return;
  devTaintedRun = true;
  if (typeof sendNetEvent === 'function' && net && net.isHost()) {
    sendNetEvent({ k: 'dev_taint' });
  }
}

function getLocalHeroIdForProgress() {
  const me = getMyPlayer();
  if (me && me.heroClass) return me.heroClass;
  const myId = getMyPlayerId();
  return playerHeroChoices[myId] || playerHeroChoices.p1 || savedLocalHero || 'knight';
}

let pvpScore = { p1: 0, p2: 0, p3: 0 };
let stats = {
  hitsLanded: 0,
  hitsTaken: 0,
  parries: 0,
  blocks: 0,
  punishesTaken: 0,
  dodges: 0,
  kills: 0
};

// Локальный ввод текущего игрока
const keys = new Set();
const mouse = { x: CANVAS_W * 0.6, y: CANVAS_H * 0.5, leftDown: false, rightDown: false };
const localInput = {
  ix: 0,
  iy: 0,
  aim: 0,
  aimDist: 160,
  atkHold: false,
  block: false,
  skillHold: false, extraSkill: false, superHold: false, separateSuper: true,
  atkSeq: 0,
  altSeq: 0,
  skillSeq: 0,
  extraSkillSeq: 0,
  superSeq: 0,
  jjkSlotSelect: -1,
  jjkSlotSeq: 0,
  dodgeSeq: 0,
  potSeq: 0
};

// Ввод удалённых игроков (хранится на хосте по ID: 'p2', 'p3')
function makeEmptyInput(defaultAim = PI) {
  return {
    ix: 0,
    iy: 0,
    aim: defaultAim,
    aimDist: 160,
    block: false,
    atkHold: false,
    skillHold: false, extraSkill: false, superHold: false, separateSuper: true,
    atkSeq: 0,
    altSeq: 0,
    skillSeq: 0,
    extraSkillSeq: 0,
    superSeq: 0,
  jjkSlotSelect: -1,
  jjkSlotSeq: 0,
    dodgeSeq: 0,
    potSeq: 0
  };
}

const remoteInputs = {
  p2: makeEmptyInput(PI),
  p3: makeEmptyInput(-PI * 0.5)
};

let snapSendAccum = 0;
let inputSendAccum = 0;

function getMyPlayerId() {
  return net.isGuest() ? net.myPlayerId || 'p2' : 'p1';
}

function getMyPlayer() {
  const id = getMyPlayerId();
  return players.find((p) => p.id === id) || players[0];
}

function getOtherPlayers() {
  const id = getMyPlayerId();
  return players.filter((p) => p.id !== id);
}

const PVE_MELEE_BALANCE_HEROES = new Set(['knight', 'assassin', 'spearman', 'berserker', 'samurai']);
function isMeleeHeroForPveBalance(p) {
  return !!(p && p.isPlayer && gameMode !== 'pvp' && PVE_MELEE_BALANCE_HEROES.has(p.heroClass));
}

function isFriendly(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.id && b.id && a.id === b.id) return true;
  const aSpirit = !!(a.isGetoSpirit || a.isFpSkeleton);
  const bSpirit = !!(b.isGetoSpirit || b.isFpSkeleton);
  if (aSpirit || bSpirit) {
    const aOwnerId = aSpirit ? a.ownerId : a.isPlayer || a.isHeroDummy ? a.id : '';
    const bOwnerId = bSpirit ? b.ownerId : b.isPlayer || b.isHeroDummy ? b.id : '';
    if (aOwnerId && bOwnerId) {
      if (aOwnerId === bOwnerId) return true;
      if (
        aOwnerId === 'training_dummy' ||
        bOwnerId === 'training_dummy' ||
        aOwnerId.startsWith('training_jjk_spar') ||
        bOwnerId.startsWith('training_jjk_spar')
      ) {
        return false;
      }
      if (gameMode === 'coop' || gameMode === 'solo' || gameMode === 'training') return true;
      return false;
    }
    return false;
  }
  if (a.isJjkDomainSpar || b.isJjkDomainSpar) return false;
  if (gameMode === 'coop' && a.isPlayer && b.isPlayer) return true;
  if (!a.isPlayer && !b.isPlayer) return true;
  return false;
}

function getBossDamageTargets() {
  const out = [];
  for (const p of players) {
    if (p && p.state !== 'dead') out.push(p);
  }
  for (const en of enemies) {
    if (en && (en.isFpSkeleton || en.isGetoSpirit) && en.state !== 'dead') out.push(en);
  }
  return out;
}


// ============================================================================
// БАЗА ПОД БУДУЩИЕ СИСТЕМЫ: РЕЖИМЫ, МАГАЗИН УСИЛЕНИЙ, СТАТИСТИКА МАТЧА
// ============================================================================
const GAME_MODES = {
  solo: {
    id: 'solo',
    label: 'Одиночная',
    hasWaves: true,
    allowRespawn: false,
    friendlyFire: false,
    useShop: true,
    trackSummary: true
  },
  coop: {
    id: 'coop',
    label: 'Кооператив',
    hasWaves: true,
    allowRespawn: false,
    friendlyFire: false,
    useShop: true,
    trackSummary: true
  },
  pvp: {
    id: 'pvp',
    label: 'PvP Арена',
    hasWaves: false,
    allowRespawn: false,
    friendlyFire: true,
    useShop: false,
    trackSummary: true
  },
  // Зарезервированный профиль для будущей тренировочной арены
  training: {
    id: 'training',
    label: 'Тренировочная арена',
    hasWaves: false,
    allowRespawn: true,
    friendlyFire: false,
    useShop: true,
    trackSummary: false
  }
};

function getGameModeCfg(mode = gameMode) {
  return GAME_MODES[mode] || GAME_MODES.solo;
}

function createEmptyMatchStats() {
  return {
    damageDealt: 0,
    damageTaken: 0,
    bossDamage: 0,
    kills: 0,
    parries: 0,
    blocks: 0,
    deaths: 0,
    healsUsed: 0
  };
}

function recordPlayerStat(playerOrId, key, delta = 1) {
  if (!playerOrId || !key || !delta) return;
  const pid = typeof playerOrId === 'string' ? playerOrId : playerOrId.isPlayer ? playerOrId.id : null;
  if (!pid) return;
  const p = players.find((pl) => pl.id === pid);
  if (!p || !p.isPlayer) return;
  if (!p.matchStats) p.matchStats = createEmptyMatchStats();
  if (typeof p.matchStats[key] === 'number') {
    p.matchStats[key] += delta;
  }
}

function recordPlayerDamage(attackerOrProxy, target, amount) {
  if (!attackerOrProxy || !attackerOrProxy.isPlayer) return;
  const dmg = Math.max(0, Math.round(amount || 0));
  if (dmg <= 0) return;
  if (target && isFriendly(attackerOrProxy, target)) return;
  recordPlayerStat(attackerOrProxy, 'damageDealt', dmg);
  if (typeof onTrainingDamageRecorded === 'function') {
    onTrainingDamageRecorded(attackerOrProxy, target, dmg);
  }
  if (
    target &&
    !target.isPlayer &&
    (target.isBoss ||
      target.archetype === 'miniboss_necro' ||
      target.archetype === 'miniboss_paladin' ||
      target.archetype === 'boss_knight' ||
      target.archetype === 'bone_golem')
  ) {
    recordPlayerStat(attackerOrProxy, 'bossDamage', dmg);
  }
}

function createDefaultUpgrades() {
  return {
    dmgMult: 1,
    hpBonus: 0,
    staminaBonus: 0,
    speedMult: 1,
    cdMult: 1,
    lifesteal: 0,
    purchased: []
  };
}

function recalcPlayerModifiers(p) {
  if (!p || !p.isPlayer) return;
  const hero = window.HeroCatalog.getHero(p.heroClass || 'knight');
  const upg = p.upgrades || createDefaultUpgrades();
  const prevMaxHp = p.maxHp || hero.maxHp;
  const nextMaxHp = Math.max(1, Math.round(hero.maxHp + (upg.hpBonus || 0)));
  if (nextMaxHp !== prevMaxHp) {
    const diff = nextMaxHp - prevMaxHp;
    p.maxHp = nextMaxHp;
    if (diff > 0 && p.state !== 'dead') {
      p.hp = Math.min(p.maxHp, p.hp + diff);
    } else if (p.hp > p.maxHp) {
      p.hp = p.maxHp;
    }
  }
  p.maxStamina = Math.max(10, Math.round(hero.maxStamina + (upg.staminaBonus || 0)));
  if (p.stamina > p.maxStamina) p.stamina = p.maxStamina;
  p.moveSpeed = Math.round(hero.moveSpeed * (upg.speedMult || 1));
  p.attackDamage = Math.round(hero.attackDamage * (upg.dmgMult || 1));
}

// Состояние магазина усилений (синхронизируется хостом в снапшоте)
let shopState = {
  open: false,
  wave: 0,
  offers: []
};

// Авторитетное состояние голосования за досрочное завершение онлайн-боя (синхронизируется в снапшоте)
let matchEndVote = {
  active: false,
  initiatorId: '',
  initiatorName: '',
  votes: {},
  timer: 0,
  maxTimer: 20,
  cooldown: 0
};

function resetMatchEndVote() {
  matchEndVote.active = false;
  matchEndVote.initiatorId = '';
  matchEndVote.initiatorName = '';
  matchEndVote.votes = {};
  matchEndVote.timer = 0;
  matchEndVote.cooldown = 0;
}

// Единый фасад для подключения будущих модулей (training.js, shop.js, summary_ui.js)
window.AshSteel = {
  GAME_MODES,
  getGameModeCfg,
  createEmptyMatchStats,
  recordPlayerStat,
  recordPlayerDamage,
  createDefaultUpgrades,
  recalcPlayerModifiers,
  getShopState: () => shopState,
  setShopState: (next) => {
    shopState = next || { open: false, wave: 0, offers: [] };
  },
  getPlayers: () => players,
  getEnemies: () => enemies,
  getGameMode: () => gameMode,
  getWaveNumber: () => waveNumber
};
