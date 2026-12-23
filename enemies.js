(() => {
  'use strict';

  // ============================================================================
  // КАТАЛОГ АРХЕТИПОВ ПРОТИВНИКОВ И БОССА (ПЕПЕЛ И СТАЛЬ)
  // ============================================================================
  const MELEE_ARCHETYPES = ['guard', 'spearman', 'assassin', 'berserker'];
  const RANGED_ARCHETYPES = ['archer', 'mage'];

  const REGULAR_ARCHETYPES = [
    ...MELEE_ARCHETYPES,
    ...RANGED_ARCHETYPES
  ];

  const ENEMY_ARCHETYPES = {
    guard: {
      id: 'guard',
      name: 'ОПАЛЬНЫЙ СТРАЖ',
      role: 'melee',
      isBoss: false,
      radius: 19,
      hp: 130,
      stamina: 110,
      staminaRegen: 26,
      staminaDelay: 0.72,
      armor: 0.12,
      blockMult: 0.8,
      potions: 1,
      moveSpeed: 142,
      desiredDist: 86,
      aggressionBias: 0.58,
      attackReach: 82,
      attackArc: 1.65,
      damageLight: 30,
      damageHeavy: 42,
      damagePunish: 36,
      windupLight: 0.36,
      windupHeavy: 0.56,
      windupPunish: 0.26,
      staminaCostLight: 22,
      staminaCostHeavy: 34,
      canGuard: true,
      canBackstep: true,
      weaponKind: 'sword',
      colors: {
        cloak: '#4a1b1f',
        armor: '#353133',
        pauldron: '#574e4a',
        helm: '#4a4543',
        eye: 'rgba(218, 94, 62, 0.7)',
        blade: '#a9a29c'
      }
    },

    spearman: {
      id: 'spearman',
      name: 'КОПЕЙЩИК ПЕПЛА',
      role: 'polearm',
      isBoss: false,
      radius: 18,
      hp: 115,
      stamina: 105,
      staminaRegen: 27,
      staminaDelay: 0.7,
      armor: 0,
      potions: 1,
      moveSpeed: 146,
      desiredDist: 112,
      aggressionBias: 0.62,
      attackReach: 118,
      attackArc: 0.78,
      damageLight: 28,
      damageHeavy: 38,
      damagePunish: 34,
      windupLight: 0.34,
      windupHeavy: 0.52,
      windupPunish: 0.25,
      staminaCostLight: 20,
      staminaCostHeavy: 30,
      canGuard: true,
      hasBlockCounter: true,
      canBackstep: true,
      weaponKind: 'spear',
      colors: {
        cloak: '#3c2d20',
        armor: '#3b3733',
        pauldron: '#665b4e',
        helm: '#585148',
        eye: 'rgba(232, 168, 86, 0.75)',
        blade: '#c2bab0'
      }
    },

    archer: {
      id: 'archer',
      name: 'ЛУЧНИК ТЕНИ',
      role: 'ranged',
      isBoss: false,
      radius: 16,
      hp: 90,
      stamina: 95,
      staminaRegen: 28,
      staminaDelay: 0.65,
      armor: 0,
      potions: 1,
      moveSpeed: 158,
      desiredDist: 295,
      minRange: 175,
      maxRange: 440,
      attackReach: 440,
      attackArc: 0.35,
      damageLight: 24,
      damageHeavy: 24,
      damagePunish: 24,
      windupLight: 0.62,
      windupHeavy: 0.62,
      windupPunish: 0.5,
      staminaCostLight: 18,
      staminaCostHeavy: 18,
      projectileKind: 'arrow',
      projectileSpeed: 650,
      projectileRadius: 5,
      canGuard: false,
      canBackstep: true,
      weaponKind: 'bow',
      colors: {
        cloak: '#243326',
        armor: '#2c352d',
        pauldron: '#475749',
        helm: '#3c4a3e',
        eye: 'rgba(154, 224, 146, 0.78)',
        blade: '#8f6b47'
      }
    },

    mage: {
      id: 'mage',
      name: 'МАГ ОГНЯ',
      role: 'caster',
      isBoss: false,
      radius: 17,
      hp: 95,
      stamina: 100,
      staminaRegen: 25,
      staminaDelay: 0.78,
      armor: 0,
      potions: 1,
      moveSpeed: 132,
      desiredDist: 275,
      minRange: 165,
      maxRange: 420,
      attackReach: 420,
      attackArc: 0.45,
      damageLight: 24,
      damageHeavy: 24,
      damagePunish: 24,
      windupLight: 0.84,
      windupHeavy: 0.84,
      windupPunish: 0.72,
      staminaCostLight: 28,
      staminaCostHeavy: 28,
      projectileKind: 'fireball',
      projectileSpeed: 375,
      projectileRadius: 10,
      canGuard: false,
      canBackstep: true,
      weaponKind: 'staff',
      colors: {
        cloak: '#4a1412',
        armor: '#361a18',
        pauldron: '#753022',
        helm: '#52221c',
        eye: 'rgba(255, 168, 66, 0.92)',
        blade: '#a64d2e'
      }
    },

    assassin: {
      id: 'assassin',
      name: 'АССАСИН СУМЕРЕК',
      role: 'flanker',
      isBoss: false,
      radius: 15,
      hp: 85,
      stamina: 115,
      staminaRegen: 31,
      staminaDelay: 0.62,
      armor: 0,
      potions: 1,
      moveSpeed: 174,
      desiredDist: 62,
      aggressionBias: 0.78,
      attackReach: 70,
      attackArc: 1.4,
      damageLight: 19,
      damageHeavy: 25,
      damagePunish: 26,
      windupLight: 0.27,
      windupHeavy: 0.38,
      windupPunish: 0.23,
      staminaCostLight: 18,
      staminaCostHeavy: 26,
      canGuard: false,
      canBackstep: true,
      weaponKind: 'daggers',
      colors: {
        cloak: '#1b1d24',
        armor: '#252830',
        pauldron: '#3c424f',
        helm: '#2d323d',
        eye: 'rgba(130, 198, 255, 0.85)',
        blade: '#cfd9e3'
      }
    },

    berserker: {
      id: 'berserker',
      name: 'БЕРСЕРК КРОВИ',
      role: 'bruiser',
      isBoss: false,
      radius: 21,
      hp: 155,
      stamina: 130,
      staminaRegen: 29,
      staminaDelay: 0.65,
      armor: 0,
      potions: 1,
      moveSpeed: 154,
      desiredDist: 76,
      aggressionBias: 0.9,
      attackReach: 88,
      attackArc: 1.95,
      damageLight: 36,
      damageHeavy: 48,
      damagePunish: 40,
      windupLight: 0.36,
      windupHeavy: 0.54,
      windupPunish: 0.28,
      staminaCostLight: 22,
      staminaCostHeavy: 32,
      canGuard: false,
      canBackstep: false,
      weaponKind: 'axe',
      colors: {
        cloak: '#591618',
        armor: '#3b2424',
        pauldron: '#6e3430',
        helm: '#542c2a',
        eye: 'rgba(255, 86, 56, 0.92)',
        blade: '#b8a9a2'
      }
    },

    boss_knight: {
      id: 'boss_knight',
      name: 'ЖЕЛЕЗНЫЙ КОЛОСС',
      role: 'boss',
      isBoss: true,
      radius: 26,
      hp: 440,
      stamina: 85,
      staminaRegen: 19,
      staminaDelay: 0.95,
      armor: 0.22,
      potions: 0,
      moveSpeed: 114,
      desiredDist: 98,
      aggressionBias: 0.68,
      attackReach: 112,
      attackArc: 2.05,
      damageLight: 36,
      damageHeavy: 48,
      damagePunish: 40,
      windupLight: 0.54,
      windupHeavy: 0.78,
      windupPunish: 0.42,
      staminaCostLight: 30,
      staminaCostHeavy: 42,
      canGuard: true,
      canBackstep: false,
      weaponKind: 'greatsword',
      colors: {
        cloak: '#2a1216',
        armor: '#2c2c33',
        pauldron: '#5d5854',
        helm: '#47454a',
        eye: 'rgba(255, 162, 66, 0.96)',
        blade: '#d0c9be'
      }
    },

    // --- МИНИ-БОСС (ЗАЛ 5): НЕКРОМАНТ ПЕПЛА + СКЕЛЕТЫ + КОСТЯНОЙ ГОЛЕМ ---
    miniboss_necro: {
      id: 'miniboss_necro',
      name: 'НЕКРОМАНТ ПЕПЛА',
      role: 'miniboss',
      isBoss: true,
      isMiniBoss: true,
      radius: 20,
      hp: 340,
      stamina: 120,
      staminaRegen: 32,
      staminaDelay: 0.55,
      armor: 0,
      potions: 0,
      moveSpeed: 122,
      desiredDist: 250,
      aggressionBias: 0.72,
      attackReach: 86,
      attackArc: 1.9,
      damageLight: 12,
      damageHeavy: 16,
      damagePunish: 14,
      windupLight: 0.28,
      windupHeavy: 0.45,
      windupPunish: 0.24,
      staminaCostLight: 12,
      staminaCostHeavy: 18,
      canGuard: false,
      canBackstep: false,
      weaponKind: 'necro_staff',
      colors: {
        cloak: '#20112e',
        armor: '#291a38',
        pauldron: '#4d2c6e',
        helm: '#361f4d',
        eye: 'rgba(188, 118, 255, 0.98)',
        blade: '#9e6be8'
      }
    },

    skeleton_melee: {
      id: 'skeleton_melee',
      name: 'СКЕЛЕТ-ВОИН',
      role: 'skeleton',
      isBoss: false,
      isSkeleton: true,
      radius: 15,
      hp: 50,
      stamina: 70,
      staminaRegen: 22,
      staminaDelay: 0.85,
      armor: 0,
      potions: 0,
      moveSpeed: 142,
      desiredDist: 72,
      aggressionBias: 0.75,
      attackReach: 68,
      attackArc: 1.5,
      damageLight: 15,
      damageHeavy: 20,
      damagePunish: 16,
      windupLight: 0.36,
      windupHeavy: 0.52,
      windupPunish: 0.3,
      staminaCostLight: 18,
      staminaCostHeavy: 24,
      canGuard: true,
      canBackstep: false,
      weaponKind: 'sword',
      colors: {
        cloak: '#232028',
        armor: '#b8b2a6',
        pauldron: '#cfc8ba',
        helm: '#dcd6c8',
        eye: 'rgba(182, 112, 255, 0.9)',
        blade: '#9fa6ae'
      }
    },

    skeleton_archer: {
      id: 'skeleton_archer',
      name: 'СКЕЛЕТ-ЛУЧНИК',
      role: 'ranged',
      isBoss: false,
      isSkeleton: true,
      radius: 14,
      hp: 46,
      stamina: 75,
      staminaRegen: 22,
      staminaDelay: 0.85,
      armor: 0,
      potions: 0,
      moveSpeed: 130,
      minRange: 170,
      maxRange: 400,
      desiredDist: 280,
      aggressionBias: 0.65,
      attackReach: 400,
      attackArc: 0.38,
      damageLight: 14,
      damageHeavy: 14,
      damagePunish: 14,
      windupLight: 0.52,
      windupHeavy: 0.52,
      windupPunish: 0.44,
      staminaCostLight: 18,
      staminaCostHeavy: 18,
      canGuard: false,
      canBackstep: false,
      weaponKind: 'bow',
      projectileKind: 'arrow',
      projectileSpeed: 540,
      projectileRadius: 5,
      colors: {
        cloak: '#1f1c24',
        armor: '#b8b2a6',
        pauldron: '#c9c2b4',
        helm: '#dcd6c8',
        eye: 'rgba(182, 112, 255, 0.9)',
        blade: '#856b50'
      }
    },

    bone_golem: {
      id: 'bone_golem',
      name: 'КОСТЯНОЙ ГОЛЕМ',
      role: 'golem',
      isBoss: false,
      isGolem: true,
      radius: 44,
      hp: 320,
      stamina: 100,
      staminaRegen: 22,
      staminaDelay: 0.8,
      armor: 0.15,
      potions: 0,
      moveSpeed: 84,
      desiredDist: 115,
      aggressionBias: 0.85,
      attackReach: 145,
      attackArc: Math.PI * 2,
      damageLight: 46,
      damageHeavy: 54,
      damagePunish: 46,
      windupLight: 0.72,
      windupHeavy: 0.85,
      windupPunish: 0.65,
      staminaCostLight: 24,
      staminaCostHeavy: 32,
      canGuard: false,
      canBackstep: false,
      weaponKind: 'golem_fists',
      colors: {
        cloak: '#2a183b',
        armor: '#c2b9a8',
        pauldron: '#dcd4c4',
        helm: '#e8e2d5',
        eye: 'rgba(210, 128, 255, 0.98)',
        blade: '#cfc8ba'
      }
    },

    // =========================================================================
    // МИНИ-БОСС 5-ГО ЗАЛА: ПАЛАДИН СВЕТА И СВЯЩЕННИКИ
    // =========================================================================
    miniboss_paladin: {
      id: 'miniboss_paladin',
      name: 'ПАЛАДИН СВЕТА',
      role: 'miniboss_paladin',
      isBoss: true,
      isMiniBoss: true,
      radius: 23,
      hp: 410,
      stamina: 120,
      staminaRegen: 17, // В I фазе реген медленнее из-за тяжёлого щита; во II фазе ускоряется!
      staminaDelay: 0.9,
      armor: 0.14,
      potions: 0,
      moveSpeed: 126,
      desiredDist: 92,
      aggressionBias: 0.78,
      attackReach: 94,
      attackArc: 1.85,
      damageLight: 26,
      damageHeavy: 36,
      damagePunish: 30,
      windupLight: 0.42,
      windupHeavy: 0.62,
      windupPunish: 0.36,
      staminaCostLight: 22,
      staminaCostHeavy: 32,
      canGuard: true,
      canBackstep: false,
      weaponKind: 'paladin_mace',
      colors: {
        cloak: '#e8e2d2',
        armor: '#f0ece1',
        pauldron: '#dfb95b',
        helm: '#e8d08e',
        eye: 'rgba(255, 232, 138, 0.98)',
        blade: '#e6c467'
      }
    },

    priest_light: {
      id: 'priest_light',
      name: 'СВЯЩЕННИК СВЕТА',
      role: 'priest',
      isBoss: false,
      isSummon: true,
      radius: 17,
      hp: 140, // ~5 ударов обычного героя
      stamina: 80,
      staminaRegen: 22,
      staminaDelay: 0.8,
      armor: 0,
      potions: 0,
      moveSpeed: 102,
      desiredDist: 280,
      aggressionBias: 0.4,
      attackReach: 420,
      attackArc: 0.5,
      damageLight: 18,
      damageHeavy: 18,
      damagePunish: 18,
      windupLight: 0.65,
      windupHeavy: 0.65,
      windupPunish: 0.65,
      staminaCostLight: 14,
      staminaCostHeavy: 14,
      canGuard: false,
      canBackstep: false,
      weaponKind: 'priest_staff',
      colors: {
        cloak: '#dcd6c6',
        armor: '#cfc7b4',
        pauldron: '#d6b35c',
        helm: '#ebe4d2',
        eye: 'rgba(255, 236, 152, 0.95)',
        blade: '#e2c066'
      }
    },

    // =========================================================================
    // ПРИСЛУГА ДЕМОНИЧЕСКОГО КОЛОССА (7-Й ЗАЛ, ЭТАП 30% ХП)
    // =========================================================================
    imp_caster: {
      id: 'imp_caster',
      name: 'ЧЁРТ-ЧЕРНОКНИЖНИК',
      role: 'imp_caster',
      isBoss: false,
      isSummon: true,
      radius: 15,
      hp: 110,
      stamina: 90,
      staminaRegen: 24,
      staminaDelay: 0.7,
      armor: 0,
      potions: 0,
      moveSpeed: 122,
      desiredDist: 290,
      aggressionBias: 0.5,
      attackReach: 440,
      attackArc: 0.5,
      damageLight: 20,
      damageHeavy: 20,
      damagePunish: 20,
      windupLight: 0.6,
      windupHeavy: 0.6,
      windupPunish: 0.6,
      staminaCostLight: 14,
      staminaCostHeavy: 14,
      canGuard: false,
      canBackstep: false,
      weaponKind: 'necro_staff',
      colors: {
        cloak: '#240b16',
        armor: '#3b101e',
        pauldron: '#66182c',
        helm: '#4f1224',
        eye: 'rgba(255, 72, 118, 0.98)',
        blade: '#a82246'
      }
    },

    imp_blade: {
      id: 'imp_blade',
      name: 'ЧЁРТ-КЛИНОК',
      role: 'melee',
      isBoss: false,
      isSummon: true,
      radius: 15,
      hp: 125,
      stamina: 130,
      staminaRegen: 34,
      staminaDelay: 0.55,
      armor: 0,
      potions: 0,
      moveSpeed: 198,
      desiredDist: 72,
      aggressionBias: 0.92,
      attackReach: 74,
      attackArc: 1.5,
      damageLight: 22,
      damageHeavy: 28,
      damagePunish: 25,
      windupLight: 0.25,
      windupHeavy: 0.4,
      windupPunish: 0.22,
      staminaCostLight: 16,
      staminaCostHeavy: 24,
      canGuard: false,
      canBackstep: true,
      weaponKind: 'sword',
      colors: {
        cloak: '#1f0c14',
        armor: '#3a1420',
        pauldron: '#751c2c',
        helm: '#541422',
        eye: 'rgba(255, 118, 66, 0.98)',
        blade: '#d45858'
      }
    }
  };

  // Перетасованная колода обычных врагов — гарантирует разный порядок каждый забег
  let deck = [];

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function resetDeck() {
    deck = shuffle(REGULAR_ARCHETYPES);
  }

  function drawNextArchetype(excludeList = []) {
    if (deck.length === 0) {
      resetDeck();
    }
    const idx = deck.findIndex((a) => !excludeList.includes(a));
    if (idx !== -1) {
      return deck.splice(idx, 1)[0];
    }
    return deck.shift();
  }

  function drawFromPool(pool, excludeList = []) {
    if (deck.length === 0) {
      resetDeck();
    }
    const idx = deck.findIndex((a) => pool.includes(a) && !excludeList.includes(a));
    if (idx !== -1) {
      return deck.splice(idx, 1)[0];
    }
    const candidates = pool.filter((a) => !excludeList.includes(a));
    const src = candidates.length > 0 ? candidates : pool;
    return src[Math.floor(Math.random() * src.length)];
  }

  /**
   * План зала (волны) с учётом номера зала (1–10 в главе), количества игроков (1–3)
   * и наличия дальнобойных героев (Лучник / Маг) в отряде.
   * На каждом 5-м зале (5, 15, 25...) выходит Мини-Босс (Паладин Света или Некромант Пепла).
   * На каждом 10-м зале (10, 20, 30...) выходит Финальный Босс — Железный Колосс.
   */
  function buildWavePlan(wave, playerCount, hasRangedPlayer = false, miniBossArch = null) {
    const pCount = Math.max(1, Math.min(3, playerCount || 1));
    const cycle = Math.floor((wave - 1) / 10); // 0 для залов 1..10, 1 для 11..20 и т.д.
    const posInCycle = ((wave - 1) % 10) + 1; // 1..10
    const cycleHpBonus = 1 + cycle * 0.2;

    // Зал 10, 20, 30... — ФИНАЛЬНЫЙ БОСС
    if (posInCycle === 10) {
      const bossScale = pCount === 1 ? 1.0 : pCount === 2 ? 1.75 : 2.35;
      const list = [{ archetype: 'boss_knight', hpMult: bossScale * cycleHpBonus }];

      // Для 3 игроков добавляем 1 случайного помощника, чтобы босс не стоял в вечном фокусе троих
      if (pCount >= 3) {
        const helper = drawNextArchetype(['berserker']);
        list.push({ archetype: helper, hpMult: 0.9 * cycleHpBonus });
      }
      return { isBossWave: true, spawns: list };
    }

    // Зал 5, 15, 25... — МИНИ-БОСС (50/50 Некромант Пепла или Паладин Света)
    if (posInCycle === 5) {
      const miniScale = pCount === 1 ? 1.0 : pCount === 2 ? 1.65 : 2.2;
      const arch = miniBossArch === 'miniboss_paladin' ? 'miniboss_paladin' : 'miniboss_necro';
      return {
        isBossWave: true,
        isMiniBossWave: true,
        spawns: [{ archetype: arch, hpMult: miniScale * cycleHpBonus }]
      };
    }

    // Обычные залы 1..4 (до мини-босса) и 6..9 (после мини-босса, перед Колоссом)
    let count = 2;
    let hpMult = 0.7;

    if (pCount === 1) {
      if (posInCycle === 1) {
        count = 2;
        hpMult = 0.68;
      } else if (posInCycle === 2) {
        count = 3;
        hpMult = 0.68;
      } else if (posInCycle === 3) {
        count = 3;
        hpMult = 0.72;
      } else if (posInCycle === 4) {
        count = 4;
        hpMult = 0.72;
      } else if (posInCycle === 6) {
        // Лёгкая передышка после мини-босса
        count = 3;
        hpMult = 0.78;
      } else if (posInCycle === 7) {
        count = 4;
        hpMult = 0.8;
      } else if (posInCycle === 8) {
        count = 4;
        hpMult = 0.86;
      } else {
        // 9-й зал: предфинальное испытание элитного отряда (у игрока уже 2 Алтаря)
        count = 5;
        hpMult = 0.9;
      }
    } else if (pCount === 2) {
      if (posInCycle === 1) {
        count = 3;
        hpMult = 0.74;
      } else if (posInCycle <= 3) {
        count = 4;
        hpMult = 0.76;
      } else if (posInCycle === 4) {
        count = 5;
        hpMult = 0.78;
      } else if (posInCycle === 6) {
        count = 4;
        hpMult = 0.82;
      } else if (posInCycle === 7) {
        count = 5;
        hpMult = 0.85;
      } else if (posInCycle === 8) {
        count = 5;
        hpMult = 0.9;
      } else {
        count = 6;
        hpMult = 0.94;
      }
    } else {
      if (posInCycle === 1) {
        count = 4;
        hpMult = 0.86;
      } else if (posInCycle <= 3) {
        count = 5;
        hpMult = 0.9;
      } else if (posInCycle === 4) {
        count = 6;
        hpMult = 0.92;
      } else if (posInCycle === 6) {
        count = 5;
        hpMult = 0.96;
      } else if (posInCycle === 7) {
        count = 6;
        hpMult = 0.98;
      } else if (posInCycle === 8) {
        count = 6;
        hpMult = 1.03;
      } else {
        count = 7;
        hpMult = 1.06;
      }
    }

    const picked = [];
    const spawns = [];
    const guaranteeMixed = (hasRangedPlayer && count >= 2) || (posInCycle >= 6 && count >= 3);
    for (let i = 0; i < count; i++) {
      let arch;
      if (guaranteeMixed && i === 0) {
        // Гарантированный дальник (Лучник или Маг Огня)
        arch = drawFromPool(RANGED_ARCHETYPES, picked);
      } else if (guaranteeMixed && i === 1) {
        // Гарантированный ближник (Страж, Копейщик, Ассасин или Берсерк)
        arch = drawFromPool(MELEE_ARCHETYPES, picked);
      } else {
        arch = drawNextArchetype(picked);
      }
      picked.push(arch);
      spawns.push({ archetype: arch, hpMult: hpMult * cycleHpBonus });
    }

    return { isBossWave: false, spawns };
  }

  const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'];

  const DIFFICULTIES = {
    easy: {
      id: 'easy',
      name: 'Лёгкая',
      short: '−22% статы, без умений',
      hpMult: 0.78,
      damageMult: 0.78,
      speedMult: 0.9,
      aggressionDelta: -0.15,
      enemyPassives: false,
      enemyActives: false,
      summary: 'Ослабленные враги без пассивных и активных умений.',
      details: [
        'Здоровье и урон врагов снижены на 22%',
        'Скорость передвижения врагов −10%, ниже агрессия',
        'Пассивные и активные умения врагов отключены'
      ]
    },
    normal: {
      id: 'normal',
      name: 'Нормальная',
      short: '−10% ОЗ, −12% ур. + пассивки',
      hpMult: 0.90,
      damageMult: 0.88,
      speedMult: 1.0,
      aggressionDelta: 0,
      enemyPassives: true,
      enemyActives: false,
      summary: 'Сбалансированный режим: враги владеют классовыми пассивками, но без перекоса по урону.',
      details: [
        'Здоровье врагов −10%, урон −12%, скорость 100%',
        'Включены пассивки врагов: кровотечение, паралич, горение, контратака, вампиризм, латы',
        'Активные умения (E / стена магмы / клон) у врагов отключены'
      ]
    },
    hard: {
      id: 'hard',
      name: 'Сложная',
      short: '+5% ОЗ, +3% ур., все умения',
      hpMult: 1.05,
      damageMult: 1.03,
      speedMult: 1.05,
      aggressionDelta: 0.08,
      enemyPassives: true,
      enemyActives: true,
      summary: 'Настоящее испытание: усиленные враги используют и пассивки, и активные умения героев!',
      details: [
        'Здоровье врагов +5%, урон +3%, скорость +5%, повышенный натиск',
        'Включены все классовые пассивки врагов',
        'Включены активные умения врагов: таран, прокол, выпад, вихрь, стена магмы, вспышка и клон'
      ]
    }
  };

  function getDifficulty(id) {
    return DIFFICULTIES[id] || DIFFICULTIES.normal;
  }

  function getArchetype(id) {
    return ENEMY_ARCHETYPES[id] || ENEMY_ARCHETYPES.guard;
  }

  window.EnemyCatalog = {
    REGULAR_ARCHETYPES,
    ENEMY_ARCHETYPES,
    DIFFICULTY_ORDER,
    DIFFICULTIES,
    getDifficulty,
    getArchetype,
    resetDeck,
    drawNextArchetype,
    buildWavePlan
  };
})();
