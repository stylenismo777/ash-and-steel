(() => {
  'use strict';

  const TILE = 48;
  const DEFAULT_COLS = 24;
  const DEFAULT_ROWS = 15;
  const PI = Math.PI;
  const TAU = Math.PI * 2;

  function seededRand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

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

  // ============================================================================
  // ТЕМЫ ЛОКАЦИЙ
  // ============================================================================
  const CASTLE_THEME = {
    floorR: 40,
    floorG: 38,
    floorB: 39,
    wallBase: 46,
    blockBase: 58,
    mossChance: 0.08,
    mossColor: 'rgba(26, 34, 24, 0.28)',
    bloodDrops: 4,
    bloodAlpha: 0.22,
    centerRing: 'rgba(136, 118, 96, 0.2)',
    brazierGlowInner: '242, 146, 56',
    brazierGlowMid: '186, 86, 30',
    flameOuter: '#c44b1d',
    flameInner: '#f7c466',
    sparkA: '#eb9642',
    sparkB: '#f7cc74',
    windowLight: 'rgba(248, 214, 148, 0.16)',
    windowGlass: '#d9b56e'
  };

  // Светлая церковная тема для зала Паладина (5-й зал)
  const PALADIN_THEME = {
    floorR: 112,
    floorG: 104,
    floorB: 88,
    wallBase: 108,
    blockBase: 124,
    mossChance: 0.0,
    mossColor: 'rgba(64, 58, 44, 0.12)',
    bloodDrops: 0,
    bloodAlpha: 0.1,
    centerRing: 'rgba(222, 184, 96, 0.34)',
    brazierGlowInner: '255, 224, 132',
    brazierGlowMid: '226, 174, 72',
    flameOuter: '#dd9c2e',
    flameInner: '#fff6cc',
    sparkA: '#ffdc82',
    sparkB: '#fff8da',
    windowLight: 'rgba(255, 238, 176, 0.24)',
    windowGlass: '#f7dc8a'
  };

  // Мрачная проклятая тема для зала Некроманта (5-й зал)
  const NECRO_THEME = {
    floorR: 31,
    floorG: 27,
    floorB: 41,
    wallBase: 36,
    blockBase: 48,
    mossChance: 0.1,
    mossColor: 'rgba(26, 20, 44, 0.38)',
    bloodDrops: 4,
    bloodAlpha: 0.24,
    centerRing: 'rgba(154, 92, 224, 0.3)',
    brazierGlowInner: '196, 98, 255',
    brazierGlowMid: '112, 42, 192',
    flameOuter: '#6e24c9',
    flameInner: '#e4b2ff',
    sparkA: '#c67dff',
    sparkB: '#f2d9ff',
    windowLight: 'rgba(164, 98, 235, 0.18)',
    windowGlass: '#9d5ce6'
  };

  const CRYPT_THEME = {
    floorR: 20,
    floorG: 25,
    floorB: 31,
    wallBase: 26,
    blockBase: 35,
    mossChance: 0.22,
    mossColor: 'rgba(24, 48, 36, 0.44)',
    bloodDrops: 4,
    bloodAlpha: 0.2,
    centerRing: 'rgba(84, 126, 148, 0.18)',
    brazierGlowInner: '108, 186, 224',
    brazierGlowMid: '52, 108, 152',
    flameOuter: '#2d7aa6',
    flameInner: '#b5ebff',
    sparkA: '#6cc4eb',
    sparkB: '#b8ecff',
    puddles: true
  };

  const COLISEUM_THEME = {
    floorR: 54,
    floorG: 42,
    floorB: 32,
    wallBase: 48,
    blockBase: 62,
    mossChance: 0.03,
    mossColor: 'rgba(46, 34, 24, 0.28)',
    bloodDrops: 14,
    bloodAlpha: 0.34,
    centerRing: 'rgba(186, 86, 58, 0.3)',
    brazierGlowInner: '245, 118, 48',
    brazierGlowMid: '192, 54, 24',
    flameOuter: '#c42f1a',
    flameInner: '#ffd06b',
    sparkA: '#f06a32',
    sparkB: '#ffd06b',
    arenaSandRings: true
  };

  // Тема большой JJK PvP-арены: Станция Сибуя (подземка, холодный бетон и неон)
  const SHIBUYA_THEME = {
    floorR: 34,
    floorG: 39,
    floorB: 48,
    wallBase: 44,
    blockBase: 58,
    mossChance: 0.0,
    mossColor: 'rgba(28, 38, 52, 0.22)',
    bloodDrops: 6,
    bloodAlpha: 0.24,
    centerRing: 'rgba(116, 186, 240, 0.28)',
    brazierGlowInner: '126, 212, 255',
    brazierGlowMid: '62, 134, 214',
    flameOuter: '#3578c8',
    flameInner: '#d4f3ff',
    sparkA: '#78d4ff',
    sparkB: '#d8f4ff'
  };

  // Тема большой JJK PvP-арены: Руины Синдзюку (разрушенный перекрёсток, асфальт и пепел)
  const SHINJUKU_THEME = {
    floorR: 38,
    floorG: 36,
    floorB: 40,
    wallBase: 46,
    blockBase: 56,
    mossChance: 0.02,
    mossColor: 'rgba(34, 32, 36, 0.26)',
    bloodDrops: 10,
    bloodAlpha: 0.28,
    centerRing: 'rgba(218, 96, 114, 0.26)',
    brazierGlowInner: '255, 128, 72',
    brazierGlowMid: '188, 54, 48',
    flameOuter: '#b8322c',
    flameInner: '#ffcf7a',
    sparkA: '#ff7d48',
    sparkB: '#ffd88a'
  };

  function makeCornerBraziers(cols, rows) {
    const w = cols * TILE;
    const h = rows * TILE;
    return [
      { x: TILE * 2.2, y: TILE * 2.2 },
      { x: w - TILE * 2.2, y: TILE * 2.2 },
      { x: TILE * 2.2, y: h - TILE * 2.2 },
      { x: w - TILE * 2.2, y: h - TILE * 2.2 }
    ];
  }

  // ============================================================================
  // КАРТЫ ДЛЯ PVP-РЕЖИМА (ТРОННЫЙ ЗАЛ, СКЛЕП, КОЛИЗЕЙ + БОЛЬШИЕ АРЕНЫ JJK 36×24)
  // ============================================================================
  const PVP_MAP_ORDER = ['castle_boss', 'crypt', 'coliseum', 'shibuya_station', 'shinjuku_ruins'];

  const MAPS = {
    castle_boss: {
      id: 'castle_boss',
      chapterId: 'castle',
      name: 'Тронный зал Пепла',
      shortDesc: 'Просторный зал Замка, 6 колонн',
      isBossArena: true,
      cols: 32,
      rows: 20,
      theme: {
        ...CASTLE_THEME,
        floorR: 34,
        floorG: 31,
        floorB: 33,
        wallBase: 40,
        blockBase: 52,
        bloodDrops: 6,
        bloodAlpha: 0.26,
        centerRing: 'rgba(182, 102, 72, 0.22)'
      },
      blocks: [
        { c: 7, r: 4, w: 2, h: 2, style: 'throne_pillar' },
        { c: 23, r: 4, w: 2, h: 2, style: 'throne_pillar' },
        { c: 7, r: 9, w: 2, h: 2, style: 'throne_pillar' },
        { c: 23, r: 9, w: 2, h: 2, style: 'throne_pillar' },
        { c: 7, r: 14, w: 2, h: 2, style: 'throne_pillar' },
        { c: 23, r: 14, w: 2, h: 2, style: 'throne_pillar' }
      ],
      braziers: [
        ...makeCornerBraziers(32, 20),
        { x: 11.5 * TILE, y: TILE * 2.5 },
        { x: 20.5 * TILE, y: TILE * 2.5 },
        { x: 11.5 * TILE, y: 20 * TILE - TILE * 2.5 },
        { x: 20.5 * TILE, y: 20 * TILE - TILE * 2.5 }
      ],
      hasCenterGrate: true,
      hasCarpet: 'crimson',
      hasWindows: true,
      hasBookshelves: false,
      decorPreset: 'castle_boss'
    },

    crypt: {
      id: 'crypt',
      chapterId: 'crypt',
      name: 'Затопленный склеп',
      shortDesc: 'Просторный склеп, саркофаги и укрытия',
      cols: 26,
      rows: 16,
      theme: CRYPT_THEME,
      blocks: [
        { c: 6, r: 4, w: 2, h: 1, style: 'crypt_sarcophagus' },
        { c: 18, r: 4, w: 2, h: 1, style: 'crypt_sarcophagus' },
        { c: 6, r: 11, w: 2, h: 1, style: 'crypt_sarcophagus' },
        { c: 18, r: 11, w: 2, h: 1, style: 'crypt_sarcophagus' },
        { c: 10, r: 7, w: 1, h: 2, style: 'crypt_pillar' },
        { c: 15, r: 7, w: 1, h: 2, style: 'crypt_pillar' }
      ],
      braziers: [
        ...makeCornerBraziers(26, 16),
        { x: 13 * TILE, y: TILE * 2.1 },
        { x: 13 * TILE, y: 16 * TILE - TILE * 2.1 }
      ],
      hasCenterGrate: true,
      decorPreset: 'crypt'
    },

    coliseum: {
      id: 'coliseum',
      chapterId: 'coliseum',
      name: 'Кровавый колизей',
      shortDesc: 'Просторная арена, колонны и барьеры',
      cols: 26,
      rows: 16,
      theme: COLISEUM_THEME,
      blocks: [
        { c: 8, r: 5, w: 1, h: 1, style: 'coliseum_pillar' },
        { c: 17, r: 5, w: 1, h: 1, style: 'coliseum_pillar' },
        { c: 8, r: 10, w: 1, h: 1, style: 'coliseum_pillar' },
        { c: 17, r: 10, w: 1, h: 1, style: 'coliseum_pillar' },
        { c: 12, r: 4, w: 2, h: 1, style: 'coliseum_barrier' },
        { c: 12, r: 11, w: 2, h: 1, style: 'coliseum_barrier' }
      ],
      braziers: [
        ...makeCornerBraziers(26, 16),
        { x: TILE * 2.2, y: 8 * TILE },
        { x: 26 * TILE - TILE * 2.2, y: 8 * TILE }
      ],
      hasCenterGrate: false,
      decorPreset: 'coliseum'
    },

    shibuya_station: {
      id: 'shibuya_station',
      chapterId: 'jjk_shibuya',
      name: 'Станция Сибуя — 36×24',
      shortDesc: 'Большая арена — JJK • Подземка, колонны и платформы',
      isLargeJjkArena: true,
      cols: 36,
      rows: 24,
      theme: SHIBUYA_THEME,
      blocks: [
        // Симметричные разрушаемые колонны платформ подземки с широкими коридорами по центру и флангам
        { c: 8, r: 5, w: 2, h: 2, style: 'pillar' },
        { c: 17, r: 5, w: 2, h: 2, style: 'pillar' },
        { c: 26, r: 5, w: 2, h: 2, style: 'pillar' },
        { c: 8, r: 17, w: 2, h: 2, style: 'pillar' },
        { c: 17, r: 17, w: 2, h: 2, style: 'pillar' },
        { c: 26, r: 17, w: 2, h: 2, style: 'pillar' },
        // Боковые колонны-укрытия у входов на центральный перрон
        { c: 11, r: 11, w: 2, h: 2, style: 'pillar' },
        { c: 23, r: 11, w: 2, h: 2, style: 'pillar' }
      ],
      braziers: [
        ...makeCornerBraziers(36, 24),
        { x: 18 * TILE, y: TILE * 2.4 },
        { x: 18 * TILE, y: 24 * TILE - TILE * 2.4 },
        { x: 18 * TILE, y: 12 * TILE }
      ],
      hasCenterGrate: false,
      decorPreset: 'shibuya_station'
    },

    shinjuku_ruins: {
      id: 'shinjuku_ruins',
      chapterId: 'jjk_shinjuku',
      name: 'Руины Синдзюку — 36×24',
      shortDesc: 'Большая арена — JJK • Разрушенный перекрёсток и опоры',
      isLargeJjkArena: true,
      cols: 36,
      rows: 24,
      theme: SHINJUKU_THEME,
      blocks: [
        // Центральные разрушаемые опоры вокруг перекрёстка
        { c: 14, r: 8, w: 2, h: 2, style: 'pillar' },
        { c: 20, r: 8, w: 2, h: 2, style: 'pillar' },
        { c: 14, r: 14, w: 2, h: 2, style: 'pillar' },
        { c: 20, r: 14, w: 2, h: 2, style: 'pillar' },
        // Фланговые обломки и разрушаемые опоры зданий
        { c: 7, r: 6, w: 2, h: 2, style: 'pillar' },
        { c: 27, r: 6, w: 2, h: 2, style: 'pillar' },
        { c: 7, r: 16, w: 2, h: 2, style: 'pillar' },
        { c: 27, r: 16, w: 2, h: 2, style: 'pillar' },
        { c: 17, r: 3, w: 2, h: 1, style: 'barrier' },
        { c: 17, r: 20, w: 2, h: 1, style: 'barrier' }
      ],
      braziers: [
        ...makeCornerBraziers(36, 24),
        { x: 11 * TILE, y: 12 * TILE },
        { x: 25 * TILE, y: 12 * TILE }
      ],
      hasCenterGrate: false,
      decorPreset: 'shinjuku_ruins'
    }
  };

  // ============================================================================
  // ЭТАП I — ЦИТАДЕЛЬ ПЕПЛА (ЗАМОК):
  // Залы 1–4, 6–9 — 8 уникальных подкарт в стиле замка (без повторов за забег)
  // Зал 5 — 2 тематические карты Мини-Босса (Часовня Паладина / Темница Некроманта)
  // Зал 10 — Тронный зал Пепла (Финальная арена Босса)
  // ============================================================================
  const CASTLE_SUBROOMS = [
    'castle_r1',
    'castle_r2',
    'castle_r3',
    'castle_r4',
    'castle_r5',
    'castle_r6',
    'castle_r7',
    'castle_r8'
  ];

  const CASTLE_MINIBOSS_ROOMS = [
    'castle_miniboss_paladin',
    'castle_miniboss_necro'
  ];

  const ROOMS = {
    ...MAPS,

    castle_r1: {
      id: 'castle_r1',
      chapterId: 'castle',
      name: 'Цитадель Пепла — Зал колонн',
      cols: 26,
      rows: 16,
      theme: CASTLE_THEME,
      blocks: [
        { c: 6, r: 4, w: 1, h: 1, style: 'pillar' },
        { c: 19, r: 4, w: 1, h: 1, style: 'pillar' },
        { c: 6, r: 11, w: 1, h: 1, style: 'pillar' },
        { c: 19, r: 11, w: 1, h: 1, style: 'pillar' }
      ],
      braziers: makeCornerBraziers(26, 16),
      hasCenterGrate: true,
      hasCarpet: 'crimson',
      hasWindows: true,
      hasBookshelves: true,
      hasWallGrates: true,
      decorPreset: 'castle_hall'
    },

    castle_r2: {
      id: 'castle_r2',
      chapterId: 'castle',
      name: 'Цитадель Пепла — Библиотека',
      cols: 26,
      rows: 16,
      theme: {
        ...CASTLE_THEME,
        floorR: 45,
        floorG: 40,
        floorB: 37,
        wallBase: 48,
        blockBase: 56,
        bloodDrops: 2
      },
      blocks: [
        { c: 6, r: 5, w: 3, h: 1, style: 'bookshelf' },
        { c: 17, r: 5, w: 3, h: 1, style: 'bookshelf' },
        { c: 6, r: 10, w: 3, h: 1, style: 'bookshelf' },
        { c: 17, r: 10, w: 3, h: 1, style: 'bookshelf' }
      ],
      braziers: [
        ...makeCornerBraziers(26, 16),
        { x: 13 * TILE, y: 8 * TILE }
      ],
      hasCenterGrate: false,
      hasWindows: true,
      hasBookshelves: true,
      hasWallGrates: false,
      decorPreset: 'castle_library'
    },

    castle_r3: {
      id: 'castle_r3',
      chapterId: 'castle',
      name: 'Цитадель Пепла — Бастион стражи',
      cols: 26,
      rows: 16,
      theme: CASTLE_THEME,
      blocks: [
        { c: 5, r: 4, w: 3, h: 1, style: 'barrier' },
        { c: 18, r: 4, w: 3, h: 1, style: 'barrier' },
        { c: 5, r: 11, w: 3, h: 1, style: 'barrier' },
        { c: 18, r: 11, w: 3, h: 1, style: 'barrier' },
        { c: 12, r: 7, w: 2, h: 2, style: 'pedestal' }
      ],
      braziers: makeCornerBraziers(26, 16),
      hasCenterGrate: false,
      hasWindows: true,
      hasBookshelves: false,
      hasWallGrates: true,
      decorPreset: 'castle_bastion'
    },

    castle_r4: {
      id: 'castle_r4',
      chapterId: 'castle',
      name: 'Цитадель Пепла — Каменные переходы',
      cols: 26,
      rows: 16,
      theme: {
        ...CASTLE_THEME,
        floorR: 36,
        floorG: 36,
        floorB: 39,
        wallBase: 42,
        blockBase: 52,
        mossChance: 0.12
      },
      blocks: [
        { c: 6, r: 5, w: 3, h: 1, style: 'barrier' },
        { c: 17, r: 5, w: 3, h: 1, style: 'barrier' },
        { c: 11, r: 9, w: 4, h: 1, style: 'barrier' },
        { c: 4, r: 10, w: 1, h: 2, style: 'barrier' },
        { c: 21, r: 10, w: 1, h: 2, style: 'barrier' }
      ],
      braziers: [
        ...makeCornerBraziers(26, 16),
        { x: 13 * TILE, y: TILE * 3.0 }
      ],
      hasCenterGrate: false,
      hasWindows: true,
      hasBookshelves: false,
      hasWallGrates: true,
      decorPreset: 'castle_passages'
    },

    castle_r5: {
      id: 'castle_r5',
      chapterId: 'castle',
      name: 'Цитадель Пепла — Оружейная галерея',
      cols: 26,
      rows: 16,
      theme: CASTLE_THEME,
      blocks: [
        { c: 5, r: 4, w: 1, h: 2, style: 'armory_pillar' },
        { c: 20, r: 4, w: 1, h: 2, style: 'armory_pillar' },
        { c: 5, r: 10, w: 1, h: 2, style: 'armory_pillar' },
        { c: 20, r: 10, w: 1, h: 2, style: 'armory_pillar' },
        { c: 9, r: 4, w: 1, h: 1, style: 'pillar' },
        { c: 16, r: 4, w: 1, h: 1, style: 'pillar' },
        { c: 9, r: 11, w: 1, h: 1, style: 'pillar' },
        { c: 16, r: 11, w: 1, h: 1, style: 'pillar' }
      ],
      braziers: makeCornerBraziers(26, 16),
      hasCenterGrate: true,
      hasWindows: true,
      hasBookshelves: true,
      hasWallGrates: true,
      decorPreset: 'castle_armory'
    },

    castle_r6: {
      id: 'castle_r6',
      chapterId: 'castle',
      name: 'Цитадель Пепла — Тюрьма узников',
      cols: 26,
      rows: 16,
      theme: {
        ...CASTLE_THEME,
        floorR: 32,
        floorG: 33,
        floorB: 36,
        wallBase: 38,
        blockBase: 48,
        mossChance: 0.14,
        mossColor: 'rgba(22, 34, 28, 0.34)',
        bloodDrops: 7,
        bloodAlpha: 0.25
      },
      blocks: [
        { c: 4, r: 3, w: 3, h: 2, style: 'prison_cell' },
        { c: 19, r: 3, w: 3, h: 2, style: 'prison_cell' },
        { c: 4, r: 11, w: 3, h: 2, style: 'prison_cell' },
        { c: 19, r: 11, w: 3, h: 2, style: 'prison_cell' },
        { c: 10, r: 7, w: 1, h: 2, style: 'iron_cage' },
        { c: 15, r: 7, w: 1, h: 2, style: 'iron_cage' }
      ],
      braziers: makeCornerBraziers(26, 16),
      hasCenterGrate: true,
      hasWindows: false,
      hasBookshelves: false,
      hasWallGrates: true,
      decorPreset: 'castle_prison'
    },

    castle_r7: {
      id: 'castle_r7',
      chapterId: 'castle',
      name: 'Цитадель Пепла — Зал казней',
      cols: 26,
      rows: 16,
      theme: {
        ...CASTLE_THEME,
        floorR: 38,
        floorG: 33,
        floorB: 35,
        wallBase: 44,
        blockBase: 54,
        mossChance: 0.05,
        bloodDrops: 12,
        bloodAlpha: 0.3
      },
      blocks: [
        { c: 9, r: 5, w: 1, h: 1, style: 'scaffold_pillar' },
        { c: 16, r: 5, w: 1, h: 1, style: 'scaffold_pillar' },
        { c: 9, r: 10, w: 1, h: 1, style: 'scaffold_pillar' },
        { c: 16, r: 10, w: 1, h: 1, style: 'scaffold_pillar' },
        { c: 4, r: 7, w: 2, h: 2, style: 'execution_barrier' },
        { c: 20, r: 7, w: 2, h: 2, style: 'execution_barrier' }
      ],
      braziers: makeCornerBraziers(26, 16),
      hasCenterGrate: false,
      hasWindows: true,
      hasBookshelves: false,
      hasWallGrates: true,
      decorPreset: 'castle_execution'
    },

    castle_r8: {
      id: 'castle_r8',
      chapterId: 'castle',
      name: 'Цитадель Пепла — Плавильня пепла',
      cols: 26,
      rows: 16,
      theme: {
        ...CASTLE_THEME,
        floorR: 35,
        floorG: 31,
        floorB: 30,
        wallBase: 40,
        blockBase: 50,
        mossChance: 0.0,
        bloodDrops: 3,
        bloodAlpha: 0.2,
        brazierGlowInner: '255, 134, 48',
        brazierGlowMid: '204, 62, 18',
        flameOuter: '#d43d14',
        flameInner: '#ffd670'
      },
      blocks: [
        { c: 6, r: 4, w: 2, h: 1, style: 'forge_pillar' },
        { c: 18, r: 4, w: 2, h: 1, style: 'forge_pillar' },
        { c: 6, r: 11, w: 2, h: 1, style: 'forge_pillar' },
        { c: 18, r: 11, w: 2, h: 1, style: 'forge_pillar' },
        { c: 10, r: 7, w: 1, h: 2, style: 'anvil_block' },
        { c: 15, r: 7, w: 1, h: 2, style: 'anvil_block' }
      ],
      braziers: [
        ...makeCornerBraziers(26, 16),
        { x: 13 * TILE, y: TILE * 2.4 },
        { x: 13 * TILE, y: 16 * TILE - TILE * 2.4 }
      ],
      hasCenterGrate: true,
      hasWindows: false,
      hasBookshelves: false,
      hasWallGrates: true,
      decorPreset: 'castle_foundry'
    },

    // ЗАЛ 5А — ЧАСОВНЯ ПАЛАДИНА (светлая церковная арена, 28x18 = 1344x864)
    castle_miniboss_paladin: {
      id: 'castle_miniboss_paladin',
      chapterId: 'castle',
      miniBossVariant: 'paladin',
      name: 'Часовня Паладина',
      cols: 28,
      rows: 18,
      theme: PALADIN_THEME,
      blocks: [
        { c: 7, r: 5, w: 1, h: 2, style: 'chapel_pillar' },
        { c: 20, r: 5, w: 1, h: 2, style: 'chapel_pillar' },
        { c: 7, r: 11, w: 1, h: 2, style: 'chapel_pillar' },
        { c: 20, r: 11, w: 1, h: 2, style: 'chapel_pillar' },
        { c: 13, r: 2, w: 2, h: 1, style: 'altar' }
      ],
      braziers: [
        ...makeCornerBraziers(28, 18),
        { x: 10.5 * TILE, y: 9 * TILE },
        { x: 17.5 * TILE, y: 9 * TILE }
      ],
      hasCenterGrate: false,
      hasCarpet: 'gold',
      hasWindows: true,
      hasBookshelves: true,
      hasWallGrates: false,
      decorPreset: 'paladin_chapel'
    },

    // ЗАЛ 5Б — ТЕМНИЦА НЕКРОМАНТА (мрачная арена с цепями, решётками и тёмными коврами, 28x18 = 1344x864)
    castle_miniboss_necro: {
      id: 'castle_miniboss_necro',
      chapterId: 'castle',
      miniBossVariant: 'necromancer',
      name: 'Темница Некроманта',
      cols: 28,
      rows: 18,
      theme: NECRO_THEME,
      blocks: [
        { c: 6, r: 5, w: 2, h: 1, style: 'barrier' },
        { c: 20, r: 5, w: 2, h: 1, style: 'barrier' },
        { c: 6, r: 12, w: 2, h: 1, style: 'barrier' },
        { c: 20, r: 12, w: 2, h: 1, style: 'barrier' },
        { c: 13, r: 8, w: 2, h: 2, style: 'obelisk' }
      ],
      braziers: [
        ...makeCornerBraziers(28, 18),
        { x: 14 * TILE, y: TILE * 3.0 },
        { x: 14 * TILE, y: 18 * TILE - TILE * 3.0 }
      ],
      hasCenterGrate: false,
      hasCarpet: 'necro',
      hasWindows: true,
      hasBookshelves: false,
      hasWallGrates: true,
      decorPreset: 'necro_dungeon'
    }
  };

  function getMap(id) {
    return MAPS[id] || MAPS.castle_boss;
  }

  function getRoom(roomId) {
    const r = ROOMS[roomId] || MAPS[roomId] || ROOMS.castle_r1;
    const cols = r.cols || DEFAULT_COLS;
    const rows = r.rows || DEFAULT_ROWS;
    return {
      ...r,
      cols,
      rows,
      worldW: cols * TILE,
      worldH: rows * TILE
    };
  }

  function buildChapterDeck(avoidFirstId = null) {
    const deck = shuffle(CASTLE_SUBROOMS);
    if (avoidFirstId && deck.length > 1 && deck[0] === avoidFirstId) {
      const swapIdx = 1 + Math.floor(Math.random() * (deck.length - 1));
      const tmp = deck[0];
      deck[0] = deck[swapIdx];
      deck[swapIdx] = tmp;
    }
    return deck;
  }

  function pickMiniBossRoomId(preferred = 'auto') {
    if (preferred === 'paladin') return 'castle_miniboss_paladin';
    if (preferred === 'necro') return 'castle_miniboss_necro';
    return Math.random() < 0.5 ? 'castle_miniboss_paladin' : 'castle_miniboss_necro';
  }

  function getBossRoomId() {
    return 'castle_boss';
  }

  function pickRandomPvpMapId(includeJjk = false) {
    const pool = includeJjk
      ? PVP_MAP_ORDER
      : PVP_MAP_ORDER.filter((id) => !MAPS[id] || !MAPS[id].isLargeJjkArena);
    const list = pool.length ? pool : PVP_MAP_ORDER;
    return list[Math.floor(Math.random() * list.length)];
  }

  function getDoorwayInfo(room) {
    const w = room.worldW || (room.cols || DEFAULT_COLS) * TILE;
    const doorW = 116;
    return {
      x: w * 0.5 - doorW * 0.5,
      y: 0,
      w: doorW,
      h: TILE,
      cx: w * 0.5
    };
  }

  function buildObstaclesForMap(roomId) {
    const room = getRoom(roomId);
    const w = room.worldW;
    const h = room.worldH;
    const obs = [
      { x: 0, y: 0, w, h: TILE, kind: 'wall' },
      { x: 0, y: h - TILE, w, h: TILE, kind: 'wall' },
      { x: 0, y: TILE, w: TILE, h: h - TILE * 2, kind: 'wall' },
      { x: w - TILE, y: TILE, w: TILE, h: h - TILE * 2, kind: 'wall' }
    ];
    for (const b of room.blocks) {
      obs.push({
        x: b.c * TILE,
        y: b.r * TILE,
        w: (b.w || 1) * TILE,
        h: (b.h || 1) * TILE,
        kind: 'pillar',
        style: b.style || 'pillar'
      });
    }
    return obs;
  }

  // ============================================================================
  // ХЕЛПЕРЫ ХУДОЖЕСТВЕННОГО РЕНДЕРА АРЕН (ГЛАВА I И PVP)
  // ============================================================================
  function drawStoneBlock(c, x, y, w, h, seed, baseVal, isPillar = false, isCrypt = false, isPaladin = false) {
    const v = seededRand(seed);
    const rShift = isCrypt ? -4 : isPaladin ? 12 : 0;
    const gShift = isPaladin ? 6 : 0;
    const bShift = isCrypt ? 7 : isPaladin ? -10 : 0;
    const r0 = Math.min(245, Math.max(8, baseVal + rShift + Math.floor(v * 9)));
    const g0 = Math.min(245, Math.max(8, baseVal + gShift + Math.floor(v * 7) - 1));
    const b0 = Math.min(245, Math.max(8, baseVal + bShift + Math.floor(v * 7)));

    // Объёмный градиент верхней грани камня
    const topG = c.createLinearGradient(x, y, x + w, y + h);
    topG.addColorStop(0, `rgb(${Math.min(255, r0 + 10)}, ${Math.min(255, g0 + 10)}, ${Math.min(255, b0 + 10)})`);
    topG.addColorStop(0.55, `rgb(${r0}, ${g0}, ${b0})`);
    topG.addColorStop(1, `rgb(${Math.max(0, r0 - 12)}, ${Math.max(0, g0 - 12)}, ${Math.max(0, b0 - 12)})`);
    c.fillStyle = topG;
    c.fillRect(x, y, w, h);

    // Нижняя фронтальная грань (2.5D толщина стены/колонны)
    const frontH = isPillar ? 12 : 10;
    const frontG = c.createLinearGradient(x, y + h - frontH, x, y + h);
    frontG.addColorStop(0, isPaladin ? '#7b715c' : '#1f1d22');
    frontG.addColorStop(1, isPaladin ? '#4c4538' : '#0d0c10');
    c.fillStyle = frontG;
    c.fillRect(x, y + h - frontH, w, frontH);

    // Светлая верхняя и левая фаска
    c.fillStyle = isPaladin ? 'rgba(255, 250, 232, 0.32)' : 'rgba(255, 244, 224, 0.1)';
    c.fillRect(x + 2, y + 2, w - 4, 2.2);
    c.fillRect(x + 2, y + 2, 2, h - frontH - 2);

    if (isPillar) {
      c.strokeStyle = isPaladin
        ? 'rgba(242, 208, 128, 0.65)'
        : isCrypt
          ? 'rgba(116, 168, 192, 0.36)'
          : 'rgba(164, 148, 128, 0.34)';
      c.lineWidth = 1.6;
      c.strokeRect(x + 6, y + 6, w - 12, h - frontH - 8);

      const pcx = x + w * 0.5;
      const pcy = y + (h - frontH) * 0.5;
      const dr = Math.min(w, h - frontH) * 0.18;
      c.strokeStyle = isPaladin ? 'rgba(255, 232, 148, 0.5)' : 'rgba(255, 240, 215, 0.14)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(pcx, pcy - dr);
      c.lineTo(pcx + dr, pcy);
      c.lineTo(pcx, pcy + dr);
      c.lineTo(pcx - dr, pcy);
      c.closePath();
      c.stroke();

      c.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      c.lineWidth = 1;
      for (let sx = x + 16; sx < x + w - 8; sx += 16) {
        c.beginPath();
        c.moveTo(sx, y + h - frontH);
        c.lineTo(sx, y + h);
        c.stroke();
      }
    } else if (v > 0.58) {
      c.strokeStyle = isPaladin ? 'rgba(62, 54, 42, 0.32)' : 'rgba(6, 6, 8, 0.48)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x + 8 + v * 14, y + 6);
      c.lineTo(x + 12 + v * 16, y + 18);
      c.lineTo(x + 9 + v * 12, y + 28);
      c.stroke();
    }

    c.strokeStyle = isPaladin ? '#3e372b' : '#09090c';
    c.lineWidth = 1.5;
    c.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
  }

  // Зубчатая каменная стена (и современные бетонные стены для JJK-арен Сибуи/Синдзюку)
  function drawCastleWallTile(c, col, row, cols, rows, room) {
    const x = col * TILE;
    const y = row * TILE;
    const isPaladin = room.decorPreset === 'paladin_chapel';
    const isNecro = room.decorPreset === 'necro_dungeon';
    const isShibuya = room.decorPreset === 'shibuya_station';
    const isShinjuku = room.decorPreset === 'shinjuku_ruins';
    const seed = row * 41 + col * 19 + room.id.length * 7;
    const v = seededRand(seed);

    if (isShibuya) {
      // Тёмная бетонно-плиточная стена тоннеля метро Сибуя
      const base = 34 + Math.floor(v * 7);
      const g = c.createLinearGradient(x, y, x + TILE, y + TILE);
      g.addColorStop(0, `rgb(${base + 6}, ${base + 11}, ${base + 19})`);
      g.addColorStop(1, `rgb(${base - 8}, ${base - 5}, ${base + 2})`);
      c.fillStyle = g;
      c.fillRect(x, y, TILE, TILE);

      // Внутренняя грань и холодная металлическая кромка
      if (row === 0 && col > 0 && col < cols - 1) {
        c.fillStyle = 'rgba(8, 12, 20, 0.82)';
        c.fillRect(x, y + TILE - 12, TILE, 12);
        // Полоса линии метро вдоль стены
        c.fillStyle = 'rgba(72, 168, 224, 0.55)';
        c.fillRect(x, y + TILE - 15, TILE, 3);
      } else if (row === rows - 1 && col > 0 && col < cols - 1) {
        c.fillStyle = 'rgba(72, 168, 224, 0.42)';
        c.fillRect(x, y + 2, TILE, 3);
      } else if (col === 0 && row > 0 && row < rows - 1) {
        c.fillStyle = 'rgba(8, 12, 20, 0.8)';
        c.fillRect(x + TILE - 10, y, 10, TILE);
      } else if (col === cols - 1 && row > 0 && row < rows - 1) {
        c.fillStyle = 'rgba(8, 12, 20, 0.8)';
        c.fillRect(x, y, 10, TILE);
      }

      // Плиточные швы тоннеля и тёмный контур
      c.strokeStyle = 'rgba(8, 11, 18, 0.85)';
      c.lineWidth = 1.4;
      c.strokeRect(x + 0.7, y + 0.7, TILE - 1.4, TILE - 1.4);
      c.strokeStyle = 'rgba(130, 175, 215, 0.1)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x + 2, y + TILE * 0.5);
      c.lineTo(x + TILE - 2, y + TILE * 0.5);
      c.stroke();
      return;
    }

    if (isShinjuku) {
      // Разрушенная железобетонная стена-ограждение Синдзюку
      const base = 40 + Math.floor(v * 9);
      const g = c.createLinearGradient(x, y, x + TILE, y + TILE);
      g.addColorStop(0, `rgb(${base + 8}, ${base + 6}, ${base + 7})`);
      g.addColorStop(1, `rgb(${base - 10}, ${base - 11}, ${base - 9})`);
      c.fillStyle = g;
      c.fillRect(x, y, TILE, TILE);

      // 2.5D внутренняя грань бетонной плиты
      if (row === 0 && col > 0 && col < cols - 1) {
        c.fillStyle = 'rgba(10, 9, 12, 0.82)';
        c.fillRect(x, y + TILE - 12, TILE, 12);
        c.fillStyle = 'rgba(210, 195, 180, 0.14)';
        c.fillRect(x, y + TILE - 14, TILE, 2);
      } else if (row === rows - 1 && col > 0 && col < cols - 1) {
        c.fillStyle = 'rgba(210, 195, 180, 0.1)';
        c.fillRect(x, y + 1, TILE, 3);
      } else if (col === 0 && row > 0 && row < rows - 1) {
        c.fillStyle = 'rgba(10, 9, 12, 0.78)';
        c.fillRect(x + TILE - 9, y, 9, TILE);
      } else if (col === cols - 1 && row > 0 && row < rows - 1) {
        c.fillStyle = 'rgba(10, 9, 12, 0.78)';
        c.fillRect(x, y, 9, TILE);
      }

      // Трещины в бетоне и швы блоков
      c.strokeStyle = 'rgba(9, 8, 11, 0.88)';
      c.lineWidth = 1.5;
      c.strokeRect(x + 0.75, y + 0.75, TILE - 1.5, TILE - 1.5);
      if (v > 0.52) {
        c.strokeStyle = 'rgba(8, 7, 10, 0.65)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(x + 8 + v * 14, y + 6);
        c.lineTo(x + 16 + v * 12, y + 20);
        c.lineTo(x + 10 + v * 16, y + 34);
        c.stroke();
      }
      return;
    }

    const base = room.theme.wallBase;
    const r0 = base + (isPaladin ? 12 : isNecro ? -2 : 2) + Math.floor(v * 9);
    const g0 = base + (isPaladin ? 6 : isNecro ? -4 : 1) + Math.floor(v * 7);
    const b0 = base + (isPaladin ? -10 : isNecro ? 10 : 2) + Math.floor(v * 7);

    // Основной камень стены
    const g = c.createLinearGradient(x, y, x + TILE, y + TILE);
    g.addColorStop(0, `rgb(${Math.min(255, r0 + 10)}, ${Math.min(255, g0 + 10)}, ${Math.min(255, b0 + 10)})`);
    g.addColorStop(1, `rgb(${Math.max(0, r0 - 12)}, ${Math.max(0, g0 - 12)}, ${Math.max(0, b0 - 12)})`);
    c.fillStyle = g;
    c.fillRect(x, y, TILE, TILE);

    // Внутренний 2.5D откос стены (лицом внутрь комнаты)
    const innerDark = isPaladin ? 'rgba(66, 56, 40, 0.55)' : isNecro ? 'rgba(10, 6, 18, 0.78)' : 'rgba(12, 11, 14, 0.74)';
    if (row === 0 && col > 0 && col < cols - 1) {
      c.fillStyle = innerDark;
      c.fillRect(x, y + TILE - 13, TILE, 13);
      c.fillStyle = isPaladin ? 'rgba(255, 248, 224, 0.34)' : 'rgba(255, 244, 224, 0.12)';
      c.fillRect(x, y + TILE - 14, TILE, 2);
    } else if (row === rows - 1 && col > 0 && col < cols - 1) {
      c.fillStyle = isPaladin ? 'rgba(255, 248, 224, 0.25)' : 'rgba(255, 244, 224, 0.09)';
      c.fillRect(x, y + 1, TILE, 3);
    } else if (col === 0 && row > 0 && row < rows - 1) {
      c.fillStyle = innerDark;
      c.fillRect(x + TILE - 9, y, 9, TILE);
    } else if (col === cols - 1 && row > 0 && row < rows - 1) {
      c.fillStyle = innerDark;
      c.fillRect(x, y, 9, TILE);
    }

    // Внешние зубцы/мерлоны по краю стены (характерный силуэт концепт-артов)
    const isCorner = (row === 0 || row === rows - 1) && (col === 0 || col === cols - 1);
    const merlonColor = `rgb(${Math.min(255, r0 + 14)}, ${Math.min(255, g0 + 12)}, ${Math.min(255, b0 + 10)})`;
    c.strokeStyle = isPaladin ? '#3f3729' : '#0a090d';
    c.lineWidth = 1.3;
    if (isCorner) {
      c.fillStyle = merlonColor;
      c.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
      c.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
    } else if ((row === 0 || row === rows - 1) && col % 2 === 1) {
      const my = row === 0 ? y + 2 : y + TILE - 12;
      c.fillStyle = merlonColor;
      c.fillRect(x + 7, my, TILE - 14, 10);
      c.strokeRect(x + 7, my, TILE - 14, 10);
    } else if ((col === 0 || col === cols - 1) && row % 2 === 1) {
      const mx = col === 0 ? x + 2 : x + TILE - 12;
      c.fillStyle = merlonColor;
      c.fillRect(mx, y + 7, 10, TILE - 14);
      c.strokeRect(mx, y + 7, 10, TILE - 14);
    }

    // Шов каменной кладки и мелкая трещина
    c.strokeStyle = isPaladin ? 'rgba(56, 48, 36, 0.55)' : 'rgba(7, 6, 9, 0.85)';
    c.lineWidth = 1.4;
    c.strokeRect(x + 0.7, y + 0.7, TILE - 1.4, TILE - 1.4);
    if (v > 0.66) {
      c.strokeStyle = isPaladin ? 'rgba(60, 52, 40, 0.28)' : 'rgba(6, 5, 8, 0.45)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x + 10 + v * 12, y + 8);
      c.lineTo(x + 15 + v * 10, y + 20);
      c.lineTo(x + 11 + v * 14, y + 31);
      c.stroke();
    }
  }

  function drawBanner(c, x, y, color = '#6e1e20', trim = 'rgba(214, 168, 86, 0.72)', dir = 'down', withCross = false) {
    c.save();
    c.translate(x, y);
    if (dir === 'right') c.rotate(-PI * 0.5);
    else if (dir === 'left') c.rotate(PI * 0.5);
    else if (dir === 'up') c.rotate(PI);

    // Тень
    c.fillStyle = 'rgba(0, 0, 0, 0.42)';
    c.beginPath();
    c.moveTo(-10, 4);
    c.lineTo(13, 4);
    c.lineTo(13, 35);
    c.lineTo(1.5, 27);
    c.lineTo(-10, 35);
    c.closePath();
    c.fill();

    // Кованая перекладина
    c.fillStyle = '#473c32';
    c.fillRect(-14, -3, 28, 4);
    c.fillStyle = '#d4aa5a';
    c.beginPath();
    c.arc(-14, -1, 2.3, 0, TAU);
    c.arc(14, -1, 2.3, 0, TAU);
    c.fill();

    // Полотно знамени
    const bg = c.createLinearGradient(0, 1, 0, 34);
    bg.addColorStop(0, color);
    bg.addColorStop(1, '#1a0e10');
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(-11, 1);
    c.lineTo(11, 1);
    c.lineTo(11, 33);
    c.lineTo(0, 24.5);
    c.lineTo(-11, 33);
    c.closePath();
    c.fill();
    c.strokeStyle = trim;
    c.lineWidth = 1.4;
    c.stroke();

    // Эмблема (крест или геральдический ромб)
    c.fillStyle = trim;
    if (withCross) {
      c.fillRect(-1.5, 7, 3, 13);
      c.fillRect(-5.5, 11, 11, 2.8);
    } else {
      c.beginPath();
      c.moveTo(0, 8);
      c.lineTo(4.2, 13.5);
      c.lineTo(0, 19);
      c.lineTo(-4.2, 13.5);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function drawWallTorch(c, x, y, nx, ny, tone = false) {
    const mode = tone === true ? 'purple' : tone === 'cyan' ? 'cyan' : tone === 'purple' ? 'purple' : 'warm';
    c.save();
    // Мягкий ореол света, падающий на пол
    const lx = x + nx * 24;
    const ly = y + ny * 24;
    const g = c.createRadialGradient(lx, ly, 2, lx, ly, 66);
    if (mode === 'purple') {
      g.addColorStop(0, 'rgba(196, 102, 255, 0.34)');
      g.addColorStop(0.5, 'rgba(116, 46, 194, 0.12)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (mode === 'cyan') {
      g.addColorStop(0, 'rgba(108, 214, 245, 0.32)');
      g.addColorStop(0.5, 'rgba(46, 122, 168, 0.12)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      g.addColorStop(0, 'rgba(255, 174, 72, 0.32)');
      g.addColorStop(0.5, 'rgba(206, 98, 32, 0.1)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    c.fillStyle = g;
    c.beginPath();
    c.arc(lx, ly, 66, 0, TAU);
    c.fill();

    // Держатель и огонёк
    c.strokeStyle = '#38302c';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + nx * 8, y + ny * 8);
    c.stroke();

    const fx = x + nx * 9;
    const fy = y + ny * 9;
    c.fillStyle = mode === 'purple' ? '#8a34e6' : mode === 'cyan' ? '#2c8ec4' : '#e06324';
    c.beginPath();
    c.arc(fx, fy, 4.6, 0, TAU);
    c.fill();
    c.fillStyle = mode === 'purple' ? '#f0d4ff' : mode === 'cyan' ? '#ccf4ff' : '#fff0b2';
    c.beginPath();
    c.arc(fx, fy, 2.3, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawBookshelf(c, x, y, w, seed, vertical = false) {
    c.save();
    const bw = vertical ? 18 : w;
    const bh = vertical ? w : 18;
    // Тень
    c.fillStyle = 'rgba(0, 0, 0, 0.38)';
    c.fillRect(x + 3, y + 4, bw, bh);
    // Деревянный корпус
    c.fillStyle = '#472c1c';
    c.strokeStyle = '#140c08';
    c.lineWidth = 1.6;
    c.fillRect(x, y, bw, bh);
    c.strokeRect(x, y, bw, bh);
    c.fillStyle = '#2e1b11';
    c.fillRect(x + 2, y + 2, bw - 4, bh - 4);

    const bookColors = ['#8c2b2b', '#2f5a40', '#2d4672', '#a87c38', '#63326b', '#755c44'];
    let pos = 3;
    let idx = 0;
    const limit = (vertical ? bh : bw) - 5;
    while (pos < limit) {
      const thick = 4 + Math.floor(seededRand(seed + idx * 7) * 4);
      const len = Math.min(thick, limit - pos + 2);
      c.fillStyle = bookColors[Math.floor(seededRand(seed + idx * 13) * bookColors.length)];
      if (vertical) {
        c.fillRect(x + 3, y + pos, bw - 6, len);
        c.fillStyle = 'rgba(255, 226, 156, 0.28)';
        c.fillRect(x + 5, y + pos + 1, bw - 10, 1);
      } else {
        c.fillRect(x + pos, y + 3, len, bh - 6);
        c.fillStyle = 'rgba(255, 226, 156, 0.28)';
        c.fillRect(x + pos + 1, y + 5, 1, bh - 10);
      }
      pos += thick + 1;
      idx++;
    }
    c.restore();
  }

  function drawWallGrate(c, x, y, w, h) {
    c.save();
    c.fillStyle = '#09090c';
    c.fillRect(x, y, w, h);
    c.strokeStyle = '#5a565e';
    c.lineWidth = 2.1;
    for (let gx = x + 6; gx < x + w - 3; gx += 8) {
      c.beginPath();
      c.moveTo(gx, y + 1);
      c.lineTo(gx, y + h - 1);
      c.stroke();
    }
    c.strokeStyle = '#333036';
    c.lineWidth = 2;
    c.strokeRect(x, y, w, h);
    c.restore();
  }

  function drawArchedPassage(c, cx, cy, w, h, side = 'top', withBars = true, isPaladin = false) {
    c.save();
    c.translate(cx, cy);
    if (side === 'left') c.rotate(-PI * 0.5);
    else if (side === 'right') c.rotate(PI * 0.5);
    else if (side === 'bottom') c.rotate(PI);

    const hw = w * 0.5;
    const hh = h * 0.5;
    // Каменное обрамление арки
    c.fillStyle = isPaladin ? '#a89c80' : '#4a4648';
    c.strokeStyle = isPaladin ? '#4a4132' : '#0b0a0e';
    c.lineWidth = 1.8;
    c.fillRect(-hw - 8, -hh + 2, w + 16, h - 2);
    c.strokeRect(-hw - 8, -hh + 2, w + 16, h - 2);

    // Глубокий проём арки
    c.fillStyle = '#0b0a0f';
    c.beginPath();
    c.moveTo(-hw, hh);
    c.lineTo(-hw, -hh + 12);
    c.quadraticCurveTo(0, -hh - 2, hw, -hh + 12);
    c.lineTo(hw, hh);
    c.closePath();
    c.fill();

    if (withBars) {
      c.strokeStyle = '#5c5860';
      c.lineWidth = 2.2;
      for (let bx = -hw + 9; bx <= hw - 9; bx += 11) {
        c.beginPath();
        c.moveTo(bx, -hh + 8);
        c.lineTo(bx, hh - 2);
        c.stroke();
      }
      c.strokeStyle = '#38343a';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-hw + 2, 0);
      c.lineTo(hw - 2, 0);
      c.stroke();
    }

    c.strokeStyle = isPaladin ? '#c8a65a' : '#2a262a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-hw, hh);
    c.lineTo(-hw, -hh + 12);
    c.quadraticCurveTo(0, -hh - 2, hw, -hh + 12);
    c.lineTo(hw, hh);
    c.stroke();
    c.restore();
  }

  function drawGlowingWindow(c, cx, topY, lightColor, glassColor, isChapel = false) {
    c.save();
    const beamLen = isChapel ? 175 : 105;
    const tilt = isChapel ? 26 : 0;
    const grad = c.createLinearGradient(cx, topY + TILE, cx + tilt, topY + TILE + beamLen);
    grad.addColorStop(0, lightColor);
    grad.addColorStop(0.65, isChapel ? 'rgba(255, 240, 184, 0.08)' : 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(cx - (isChapel ? 26 : 16), topY + TILE);
    c.lineTo(cx + (isChapel ? 26 : 16), topY + TILE);
    c.lineTo(cx + (isChapel ? 54 : 34) + tilt, topY + TILE + beamLen);
    c.lineTo(cx - (isChapel ? 40 : 34) + tilt, topY + TILE + beamLen);
    c.closePath();
    c.fill();

    // Витражное арочное окно на стене
    const ww = isChapel ? 22 : 14;
    c.fillStyle = glassColor;
    c.globalAlpha = isChapel ? 0.88 : 0.78;
    c.beginPath();
    c.moveTo(cx - ww, topY + 36);
    c.lineTo(cx - ww, topY + 16);
    c.quadraticCurveTo(cx, topY + 6, cx + ww, topY + 16);
    c.lineTo(cx + ww, topY + 36);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;

    c.strokeStyle = isChapel ? '#5e4c2e' : '#1b181c';
    c.lineWidth = 2.2;
    c.stroke();
    c.beginPath();
    c.moveTo(cx, topY + 11);
    c.lineTo(cx, topY + 36);
    c.moveTo(cx - ww, topY + 24);
    c.lineTo(cx + ww, topY + 24);
    c.stroke();
    c.restore();
  }

  // ---- Компактные хелперы декора пола для 8 арен Главы I ----
  function drawTatteredCarpet(c, x, y, w, h, mainColor, borderColor, seed, horizontal = false, withCrossPattern = false) {
    c.save();
    // Тень под ковром
    c.fillStyle = 'rgba(0, 0, 0, 0.34)';
    c.fillRect(x - 2, y - 1, w + 5, h + 4);

    // Контур ковра с лёгкими рваными/обтрёпанными выемками
    c.fillStyle = mainColor;
    c.beginPath();
    const steps = 10;
    if (horizontal) {
      c.moveTo(x, y);
      for (let i = 1; i < steps; i++) {
        const px = x + (w * i) / steps;
        const n = seededRand(seed + i * 7) > 0.72 ? 5 : 0;
        c.lineTo(px, y + n);
      }
      c.lineTo(x + w, y);
      for (let i = 1; i < 6; i++) {
        const py = y + (h * i) / 6;
        const j = (seededRand(seed + 40 + i * 11) - 0.5) * 14;
        c.lineTo(x + w + j, py);
      }
      c.lineTo(x + w, y + h);
      for (let i = steps - 1; i > 0; i--) {
        const px = x + (w * i) / steps;
        const n = seededRand(seed + 80 + i * 9) > 0.72 ? 5 : 0;
        c.lineTo(px, y + h - n);
      }
      c.lineTo(x, y + h);
      for (let i = 5; i > 0; i--) {
        const py = y + (h * i) / 6;
        const j = (seededRand(seed + 120 + i * 13) - 0.5) * 12;
        c.lineTo(x + j, py);
      }
    } else {
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      for (let i = 1; i < steps; i++) {
        const py = y + (h * i) / steps;
        const n = seededRand(seed + i * 7) > 0.76 ? 6 : 0;
        c.lineTo(x + w - n, py);
      }
      c.lineTo(x + w, y + h);
      for (let i = 5; i > 0; i--) {
        const px = x + (w * i) / 6;
        const j = (seededRand(seed + 60 + i * 11) - 0.5) * 8;
        c.lineTo(px, y + h + j);
      }
      c.lineTo(x, y + h);
      for (let i = steps - 1; i > 0; i--) {
        const py = y + (h * i) / steps;
        const n = seededRand(seed + 90 + i * 9) > 0.76 ? 6 : 0;
        c.lineTo(x + n, py);
      }
    }
    c.closePath();
    c.fill();

    // Кайма
    c.strokeStyle = borderColor;
    c.lineWidth = 2;
    c.strokeRect(x + 6, y + 6, Math.max(4, w - 12), Math.max(4, h - 12));
    c.lineWidth = 0.9;
    c.strokeRect(x + 11, y + 11, Math.max(2, w - 22), Math.max(2, h - 22));

    // Внутренний орнамент
    c.globalAlpha = 0.38;
    if (!horizontal) {
      const cx = x + w * 0.5;
      for (let ry = y + 36; ry < y + h - 28; ry += 54) {
        if (withCrossPattern) {
          c.beginPath();
          c.moveTo(cx, ry - 14);
          c.lineTo(cx, ry + 14);
          c.moveTo(cx - 14, ry);
          c.lineTo(cx + 14, ry);
          c.stroke();
          c.beginPath();
          c.arc(cx, ry, 10, 0, TAU);
          c.stroke();
        } else {
          c.beginPath();
          c.moveTo(cx, ry - 12);
          c.lineTo(cx + 14, ry);
          c.lineTo(cx, ry + 12);
          c.lineTo(cx - 14, ry);
          c.closePath();
          c.stroke();
        }
      }
    }
    c.restore();
  }

  function drawOrnateRug(c, x, y, w, h, mainColor = '#6e2824', borderColor = 'rgba(218, 174, 92, 0.7)') {
    c.save();
    c.fillStyle = 'rgba(0, 0, 0, 0.34)';
    c.fillRect(x + 2, y + 3, w, h);
    c.fillStyle = mainColor;
    c.fillRect(x, y, w, h);
    c.strokeStyle = borderColor;
    c.lineWidth = 2;
    c.strokeRect(x + 4, y + 4, w - 8, h - 8);
    c.lineWidth = 1;
    c.strokeRect(x + 9, y + 9, w - 18, h - 18);
    // Центральный медальон
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const rx = Math.min(w * 0.24, 24);
    const ry = Math.min(h * 0.24, 18);
    c.globalAlpha = 0.5;
    c.beginPath();
    c.moveTo(cx, cy - ry);
    c.lineTo(cx + rx, cy);
    c.lineTo(cx, cy + ry);
    c.lineTo(cx - rx, cy);
    c.closePath();
    c.stroke();
    c.restore();
  }

  function drawFloorGrate(c, cx, cy, r, circular = false, glowingEmbers = false) {
    c.save();
    c.translate(cx, cy);
    if (circular) {
      // Каменный обод круглой решётки
      c.fillStyle = '#3c383a';
      c.strokeStyle = '#0c0b0e';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, r + 6, 0, TAU);
      c.fill();
      c.stroke();

      c.fillStyle = '#09080b';
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.fill();

      if (glowingEmbers) {
        const eg = c.createRadialGradient(0, 0, 2, 0, 0, r * 0.92);
        eg.addColorStop(0, 'rgba(255, 134, 42, 0.72)');
        eg.addColorStop(0.55, 'rgba(184, 58, 18, 0.36)');
        eg.addColorStop(1, 'rgba(16, 8, 8, 0)');
        c.fillStyle = eg;
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.fill();
      }

      c.save();
      c.beginPath();
      c.arc(0, 0, r - 1, 0, TAU);
      c.clip();
      c.strokeStyle = '#4e494d';
      c.lineWidth = 2.4;
      for (let i = -r; i <= r; i += 9) {
        c.beginPath();
        c.moveTo(i, -r);
        c.lineTo(i, r);
        c.moveTo(-r, i);
        c.lineTo(r, i);
        c.stroke();
      }
      c.restore();

      c.strokeStyle = '#2c292d';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.stroke();
    } else {
      c.fillStyle = '#393538';
      c.fillRect(-r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2);
      c.fillStyle = '#08080c';
      c.fillRect(-r, -r, r * 2, r * 2);
      c.strokeStyle = '#524d52';
      c.lineWidth = 2.2;
      for (let i = -r + 7; i <= r - 7; i += 9) {
        c.beginPath();
        c.moveTo(i, -r + 1);
        c.lineTo(i, r - 1);
        c.moveTo(-r + 1, i);
        c.lineTo(r - 1, i);
        c.stroke();
      }
      c.strokeStyle = '#1c191d';
      c.lineWidth = 2.6;
      c.strokeRect(-r, -r, r * 2, r * 2);
    }
    c.restore();
  }

  function drawWoodenTable(c, x, y, w, h, withWeapons = false, withBooks = false) {
    c.save();
    c.fillStyle = 'rgba(0, 0, 0, 0.38)';
    c.fillRect(x + 3, y + 4, w, h);
    c.fillStyle = '#5e3d26';
    c.strokeStyle = '#19100a';
    c.lineWidth = 1.6;
    c.fillRect(x, y, w, h);
    c.strokeRect(x, y, w, h);
    c.strokeStyle = 'rgba(255, 224, 180, 0.14)';
    c.lineWidth = 1;
    c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    if (withWeapons) {
      c.strokeStyle = '#b4bcc6';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x + 8, y + h * 0.38);
      c.lineTo(x + w - 10, y + h * 0.62);
      c.moveTo(x + 12, y + h * 0.7);
      c.lineTo(x + w - 14, y + h * 0.3);
      c.stroke();
    }
    if (withBooks) {
      c.fillStyle = '#d6c6a0';
      c.fillRect(x + 7, y + 4, 11, 8);
      c.fillStyle = '#7e2a28';
      c.fillRect(x + w - 17, y + 5, 9, 7);
    }
    c.restore();
  }

  function drawCandelabra(c, x, y) {
    c.save();
    const g = c.createRadialGradient(x, y, 1, x, y, 22);
    g.addColorStop(0, 'rgba(255, 198, 92, 0.28)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, 22, 0, TAU);
    c.fill();

    c.fillStyle = '#4e4234';
    c.beginPath();
    c.arc(x, y, 5, 0, TAU);
    c.fill();
    c.fillStyle = '#e8dec4';
    c.beginPath();
    c.arc(x, y, 2.4, 0, TAU);
    c.fill();
    c.fillStyle = '#ffcf64';
    c.beginPath();
    c.arc(x, y - 1, 1.5, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawRubbleCluster(c, cx, cy, count, radius, seed, baseShade = 64) {
    c.save();
    for (let i = 0; i < count; i++) {
      const a = seededRand(seed + i * 13) * TAU;
      const d = seededRand(seed + i * 29) * radius;
      const rx = cx + Math.cos(a) * d;
      const ry = cy + Math.sin(a) * d;
      const rw = 5 + seededRand(seed + i * 17) * 11;
      const rh = 4 + seededRand(seed + i * 23) * 8;
      const rot = seededRand(seed + i * 31) * TAU;
      const sh = baseShade + Math.floor((seededRand(seed + i * 37) - 0.4) * 26);

      c.save();
      c.translate(rx, ry);
      c.rotate(rot);
      c.fillStyle = 'rgba(0, 0, 0, 0.42)';
      c.fillRect(-rw * 0.5 + 2, -rh * 0.5 + 2.5, rw, rh);
      c.fillStyle = `rgb(${sh}, ${sh - 2}, ${sh - 3})`;
      c.strokeStyle = '#111014';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(-rw * 0.45, -rh * 0.5);
      c.lineTo(rw * 0.5, -rh * 0.34);
      c.lineTo(rw * 0.4, rh * 0.5);
      c.lineTo(-rw * 0.5, rh * 0.36);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  function drawFloorPit(c, cx, cy, r, seed) {
    c.save();
    // Тёмная выбоина/пролом в камне
    c.fillStyle = 'rgba(7, 6, 8, 0.85)';
    c.beginPath();
    const verts = 9;
    for (let i = 0; i < verts; i++) {
      const a = (TAU * i) / verts;
      const rr = r * (0.68 + seededRand(seed + i * 19) * 0.42);
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(130, 122, 114, 0.35)';
    c.lineWidth = 1.3;
    c.stroke();
    // Несколько трещин от выбоины
    c.strokeStyle = 'rgba(8, 7, 10, 0.8)';
    c.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      const a = seededRand(seed + 50 + i * 11) * TAU;
      const l = r * (1.2 + seededRand(seed + 70 + i * 7) * 0.9);
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7);
      c.lineTo(cx + Math.cos(a + 0.15) * l, cy + Math.sin(a + 0.15) * l);
      c.stroke();
    }
    c.restore();
  }

  function drawBonePile(c, cx, cy, seed) {
    c.save();
    c.translate(cx, cy);
    for (let i = 0; i < 6; i++) {
      const a = seededRand(seed + i * 11) * TAU;
      const d = seededRand(seed + i * 17) * 16;
      c.save();
      c.translate(Math.cos(a) * d, Math.sin(a) * d);
      c.rotate(seededRand(seed + i * 23) * TAU);
      c.fillStyle = 'rgba(196, 188, 172, 0.62)';
      c.fillRect(-9, -1.5, 18, 3);
      c.beginPath();
      c.arc(-9, -1.2, 2.2, 0, TAU);
      c.arc(-9, 1.2, 2.2, 0, TAU);
      c.arc(9, -1.2, 2.2, 0, TAU);
      c.arc(9, 1.2, 2.2, 0, TAU);
      c.fill();
      c.restore();
    }
    // Череп
    c.fillStyle = 'rgba(214, 206, 188, 0.78)';
    c.strokeStyle = '#15101c';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(2, -1, 5.5, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = '#140d1d';
    c.fillRect(0, -3, 1.8, 1.8);
    c.fillRect(3.2, -3, 1.8, 1.8);
    c.restore();
  }

  function drawHangingCage(c, cx, cy) {
    c.save();
    c.translate(cx, cy);
    c.fillStyle = 'rgba(0, 0, 0, 0.45)';
    c.beginPath();
    c.ellipse(4, 6, 17, 13, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(18, 15, 24, 0.72)';
    c.strokeStyle = '#565260';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 15, 0, TAU);
    c.fill();
    c.stroke();
    c.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      c.stroke();
    }
    c.fillStyle = '#383440';
    c.beginPath();
    c.arc(0, 0, 4, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawChandelier(c, cx, cy) {
    c.save();
    c.translate(cx, cy);
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 68);
    g.addColorStop(0, 'rgba(255, 188, 88, 0.28)');
    g.addColorStop(0.6, 'rgba(196, 98, 34, 0.08)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 68, 0, TAU);
    c.fill();

    c.strokeStyle = '#483c32';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(0, 0, 20, 0, TAU);
    c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6;
      const sx = Math.cos(a) * 20;
      const sy = Math.sin(a) * 20;
      c.strokeStyle = '#3c322b';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(sx, sy);
      c.stroke();
      c.fillStyle = '#f2b852';
      c.beginPath();
      c.arc(sx, sy, 3.2, 0, TAU);
      c.fill();
      c.fillStyle = '#fff5cc';
      c.beginPath();
      c.arc(sx, sy, 1.5, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawAshThrone(c, cx, topY) {
    c.save();
    c.translate(cx, topY);
    // 2-ступенчатый каменный подиум трона
    c.fillStyle = 'rgba(0, 0, 0, 0.45)';
    c.fillRect(-70, 2, 140, 64);
    c.fillStyle = '#3b373b';
    c.strokeStyle = '#110f13';
    c.lineWidth = 1.6;
    c.fillRect(-66, 0, 132, 60);
    c.strokeRect(-66, 0, 132, 60);
    c.fillStyle = '#494449';
    c.fillRect(-52, 0, 104, 46);
    c.strokeRect(-52, 0, 104, 46);
    // Красная дорожка на ступенях
    c.fillStyle = '#6c1b1e';
    c.fillRect(-26, 0, 52, 60);
    c.strokeStyle = 'rgba(218, 172, 86, 0.65)';
    c.lineWidth = 1.4;
    c.strokeRect(-22, 2, 44, 56);

    // Сам Трон Пепла (тёмное кованое железо и камень)
    c.fillStyle = '#1e1b20';
    c.strokeStyle = '#0a090c';
    c.lineWidth = 2;
    c.fillRect(-22, 4, 44, 34);
    c.strokeRect(-22, 4, 44, 34);
    // Подлокотники и спинка
    c.fillStyle = '#342f36';
    c.fillRect(-24, 6, 8, 30);
    c.fillRect(16, 6, 8, 30);
    c.fillStyle = '#5a191c';
    c.fillRect(-13, 12, 26, 20);
    // Корона-навершие на спинке
    c.fillStyle = '#b88d48';
    c.beginPath();
    c.moveTo(-12, 8);
    c.lineTo(-6, 2);
    c.lineTo(0, 6);
    c.lineTo(6, 2);
    c.lineTo(12, 8);
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawCastleWallDecor(c, room) {
    const w = room.worldW;
    const h = room.worldH;
    const th = room.theme;
    const preset = room.decorPreset || '';
    const isPaladin = preset === 'paladin_chapel';
    const isNecro = preset === 'necro_dungeon';

    // 1. Окна и лучи света на верхней стене
    if (room.hasWindows) {
      let winSpots;
      if (isPaladin) {
        winSpots = [w * 0.11, w * 0.24, w * 0.37, w * 0.5, w * 0.63, w * 0.76, w * 0.89];
      } else if (room.isBossArena) {
        winSpots = [w * 0.14, w * 0.28, w * 0.72, w * 0.86];
      } else if (isNecro) {
        winSpots = [w * 0.2, w * 0.8];
      } else {
        winSpots = [w * 0.18, w * 0.34, w * 0.66, w * 0.82];
      }
      for (const wx of winSpots) {
        drawGlowingWindow(
          c,
          wx,
          0,
          th.windowLight || 'rgba(248, 214, 148, 0.16)',
          th.windowGlass || '#d9b56e',
          isPaladin
        );
      }
    }

    // 2. Железные настенные решётки/бойницы
    if (room.hasWallGrates && !isPaladin) {
      const grateXs = isNecro
        ? [w * 0.12, w * 0.31, w * 0.69, w * 0.88]
        : [w * 0.26, w * 0.74];
      for (const gx of grateXs) {
        drawWallGrate(c, gx - 22, 13, 44, 20);
      }
    }

    // 3. Арочные/решётчатые проходы по периметру (по концептам)
    if (room.chapterId === 'castle') {
      if (preset === 'castle_bastion' || preset === 'necro_dungeon' || preset === 'castle_prison') {
        drawArchedPassage(c, w * 0.5, TILE * 0.5, 92, TILE - 6, 'top', true, false);
      }
      if (preset === 'castle_bastion' || preset === 'castle_armory' || preset === 'castle_prison') {
        drawArchedPassage(c, TILE * 0.5, h * 0.5, 86, TILE - 6, 'left', preset === 'castle_prison', false);
        drawArchedPassage(c, w - TILE * 0.5, h * 0.5, 86, TILE - 6, 'right', preset === 'castle_prison', false);
      }
    } else if (preset === 'crypt') {
      drawArchedPassage(c, w * 0.5, TILE * 0.5, 92, TILE - 6, 'top', true, false);
      drawArchedPassage(c, TILE * 0.5, h * 0.5, 84, TILE - 6, 'left', true, false);
      drawArchedPassage(c, w - TILE * 0.5, h * 0.5, 84, TILE - 6, 'right', true, false);
    } else if (preset === 'coliseum') {
      // Железные решётки гладиаторских ворот по бокам и сверху
      drawArchedPassage(c, w * 0.5, TILE * 0.5, 96, TILE - 6, 'top', true, false);
      drawArchedPassage(c, TILE * 0.5, h * 0.5, 108, TILE - 6, 'left', true, false);
      drawArchedPassage(c, w - TILE * 0.5, h * 0.5, 108, TILE - 6, 'right', true, false);
    }

    // 4. Настенные факелы (тёплые, фиолетовые в Темнице, бирюзовые в Склепе)
    if (room.chapterId === 'castle' && !isPaladin) {
      const torchTop = isNecro
        ? [w * 0.38, w * 0.62]
        : preset === 'castle_prison' || preset === 'castle_foundry'
          ? [w * 0.22, w * 0.38, w * 0.62, w * 0.78]
          : [w * 0.29, w * 0.71];
      for (const tx of torchTop) drawWallTorch(c, tx, TILE - 4, 0, 1, isNecro ? 'purple' : 'warm');
      if (
        preset === 'castle_bastion' ||
        preset === 'castle_armory' ||
        preset === 'castle_passages' ||
        preset === 'castle_prison' ||
        preset === 'castle_execution' ||
        preset === 'castle_foundry'
      ) {
        drawWallTorch(c, TILE - 4, h * 0.34, 1, 0, 'warm');
        drawWallTorch(c, TILE - 4, h * 0.66, 1, 0, 'warm');
        drawWallTorch(c, w - TILE + 4, h * 0.34, -1, 0, 'warm');
        drawWallTorch(c, w - TILE + 4, h * 0.66, -1, 0, 'warm');
      }
    } else if (preset === 'crypt') {
      for (const tx of [w * 0.24, w * 0.38, w * 0.62, w * 0.76]) {
        drawWallTorch(c, tx, TILE - 4, 0, 1, 'cyan');
      }
      drawWallTorch(c, TILE - 4, h * 0.32, 1, 0, 'cyan');
      drawWallTorch(c, TILE - 4, h * 0.68, 1, 0, 'cyan');
      drawWallTorch(c, w - TILE + 4, h * 0.32, -1, 0, 'cyan');
      drawWallTorch(c, w - TILE + 4, h * 0.68, -1, 0, 'cyan');
    } else if (preset === 'coliseum') {
      for (const tx of [w * 0.2, w * 0.38, w * 0.62, w * 0.8]) {
        drawWallTorch(c, tx, TILE - 4, 0, 1, 'warm');
      }
      drawWallTorch(c, TILE - 4, h * 0.28, 1, 0, 'warm');
      drawWallTorch(c, TILE - 4, h * 0.72, 1, 0, 'warm');
      drawWallTorch(c, w - TILE + 4, h * 0.28, -1, 0, 'warm');
      drawWallTorch(c, w - TILE + 4, h * 0.72, -1, 0, 'warm');
    }

    // 5. Знамёна на стенах (Тронный зал, Зал казней, Колизей и др.)
    if (room.chapterId === 'castle') {
      if (room.isBossArena) {
        for (const bx of [w * 0.14, w * 0.25, w * 0.75, w * 0.86]) {
          drawBanner(c, bx, TILE - 4, '#7a1c1e', 'rgba(222, 174, 86, 0.75)', 'down');
        }
        for (const by of [h * 0.28, h * 0.52, h * 0.74]) {
          drawBanner(c, TILE - 4, by, '#7a1c1e', 'rgba(222, 174, 86, 0.75)', 'right');
          drawBanner(c, w - TILE + 4, by, '#7a1c1e', 'rgba(222, 174, 86, 0.75)', 'left');
        }
        for (const bx of [w * 0.18, w * 0.32, w * 0.68, w * 0.82]) {
          drawBanner(c, bx, h - TILE + 4, '#7a1c1e', 'rgba(222, 174, 86, 0.75)', 'up');
        }
      } else if (preset === 'castle_execution') {
        for (const bx of [w * 0.24, w * 0.4, w * 0.6, w * 0.76]) {
          drawBanner(c, bx, TILE - 4, '#5e1417', 'rgba(186, 134, 72, 0.62)', 'down');
        }
        for (const by of [h * 0.24, h * 0.76]) {
          drawBanner(c, TILE - 4, by, '#5e1417', 'rgba(186, 134, 72, 0.6)', 'right');
          drawBanner(c, w - TILE + 4, by, '#5e1417', 'rgba(186, 134, 72, 0.6)', 'left');
        }
      } else if (isNecro) {
        drawBanner(c, w * 0.41, TILE - 4, '#361a52', 'rgba(196, 128, 255, 0.65)', 'down');
        drawBanner(c, w * 0.59, TILE - 4, '#361a52', 'rgba(196, 128, 255, 0.65)', 'down');
      } else if (!isPaladin && preset !== 'castle_passages' && preset !== 'castle_prison' && preset !== 'castle_foundry') {
        drawBanner(c, w * 0.41, TILE - 4, '#5e1e20', 'rgba(212, 166, 84, 0.62)', 'down');
        drawBanner(c, w * 0.59, TILE - 4, '#5e1e20', 'rgba(212, 166, 84, 0.62)', 'down');
      }
    } else if (preset === 'coliseum') {
      // Красные гладиаторские стяги Колизея
      for (const bx of [w * 0.14, w * 0.3, w * 0.7, w * 0.86]) {
        drawBanner(c, bx, TILE - 4, '#8b1e1b', 'rgba(226, 182, 92, 0.78)', 'down');
      }
      for (const bx of [w * 0.2, w * 0.36, w * 0.64, w * 0.8]) {
        drawBanner(c, bx, h - TILE + 4, '#8b1e1b', 'rgba(226, 182, 92, 0.72)', 'up');
      }
    }

    // 6. Книжные полки / щиты на стенах по пресетам
    if (preset === 'castle_hall') {
      drawBookshelf(c, TILE * 3.0, TILE - 4, 96, 11);
      drawBookshelf(c, w - TILE * 5.0, TILE - 4, 96, 23);
      drawBookshelf(c, TILE - 4, h * 0.5 - 48, 96, 37, true);
      drawBookshelf(c, w - TILE - 14, h * 0.5 - 48, 96, 51, true);
      drawWoodenTable(c, TILE * 3.2, h - TILE - 16, 92, 14, false, false);
      drawWoodenTable(c, w - TILE * 5.1, h - TILE - 16, 92, 14, false, false);
    } else if (preset === 'castle_library') {
      drawBookshelf(c, TILE * 3.2, TILE - 4, 116, 101);
      drawBookshelf(c, w - TILE * 5.6, TILE - 4, 116, 117);
      drawBookshelf(c, TILE - 4, h * 0.5 - 52, 104, 131, true);
      drawBookshelf(c, w - TILE - 14, h * 0.5 - 52, 104, 149, true);
    } else if (preset === 'castle_armory') {
      // Книжные полки в верхнем правом углу
      drawBookshelf(c, w - TILE * 6.2, TILE - 4, 96, 211);
      drawBookshelf(c, w - TILE * 4.0, TILE - 4, 72, 227);
      // Щиты и скрещённые мечи на верхней стене
      for (const sx of [w * 0.34, w * 0.42]) {
        c.save();
        c.fillStyle = '#5c626d';
        c.strokeStyle = '#c8a258';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(sx - 9, TILE - 16);
        c.lineTo(sx + 9, TILE - 16);
        c.lineTo(sx + 8, TILE - 4);
        c.lineTo(sx, TILE + 2);
        c.lineTo(sx - 8, TILE - 4);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
    } else if (preset === 'paladin_chapel') {
      drawBookshelf(c, TILE - 4, h * 0.5 - 38, 76, 301, true);
      drawBookshelf(c, w - TILE - 14, h * 0.5 - 38, 76, 317, true);
    } else if (preset === 'shibuya_station') {
      // Настенные станционные светильники, табло линии метро и вентрешётки Сибуи
      c.save();
      const lampXs = [w * 0.14, w * 0.32, w * 0.5, w * 0.68, w * 0.86];
      for (const lx of lampXs) {
        // Холодный конус света от верхней и нижней стены
        const gTop = c.createRadialGradient(lx, TILE + 12, 4, lx, TILE + 48, 125);
        gTop.addColorStop(0, 'rgba(168, 224, 255, 0.22)');
        gTop.addColorStop(0.55, 'rgba(88, 168, 232, 0.08)');
        gTop.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = gTop;
        c.fillRect(lx - 130, TILE, 260, 175);

        const gBot = c.createRadialGradient(lx, h - TILE - 12, 4, lx, h - TILE - 48, 125);
        gBot.addColorStop(0, 'rgba(168, 224, 255, 0.2)');
        gBot.addColorStop(0.55, 'rgba(88, 168, 232, 0.07)');
        gBot.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = gBot;
        c.fillRect(lx - 130, h - TILE - 175, 260, 175);

        // Корпус люминесцентной лампы на стене
        c.fillStyle = '#0f141e';
        c.fillRect(lx - 34, TILE - 11, 68, 7);
        c.fillStyle = '#c8f0ff';
        c.fillRect(lx - 30, TILE - 9, 60, 3);

        c.fillStyle = '#0f141e';
        c.fillRect(lx - 34, h - TILE + 4, 68, 7);
        c.fillStyle = '#c8f0ff';
        c.fillRect(lx - 30, h - TILE + 6, 60, 3);
      }

      // Станционные таблички «SHIBUYA B5F» на верхней стене
      for (const sx of [w * 0.23, w * 0.77]) {
        c.fillStyle = '#111827';
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 1.6;
        c.fillRect(sx - 44, 10, 88, 20);
        c.strokeRect(sx - 44, 10, 88, 20);
        c.fillStyle = '#e0f2fe';
        c.font = 'bold 10px Consolas, monospace';
        c.textAlign = 'center';
        c.fillText('SHIBUYA B5F', sx, 23);
      }

      // Вентиляционные решётки в боковых стенах тоннеля
      for (const gy of [h * 0.28, h * 0.5, h * 0.72]) {
        drawWallGrate(c, 10, gy - 22, 24, 44);
        drawWallGrate(c, w - 34, gy - 22, 24, 44);
      }
      c.restore();
    } else if (preset === 'shinjuku_ruins') {
      // Настенный декор Синдзюку: разбитые уличные прожекторы и тлеющие отблески пожаров по периметру
      c.save();
      const glowSpots = [
        [w * 0.22, TILE + 8, 'rgba(255, 118, 56, 0.18)'],
        [w * 0.78, TILE + 8, 'rgba(255, 92, 64, 0.16)'],
        [w * 0.26, h - TILE - 8, 'rgba(255, 128, 62, 0.15)'],
        [w * 0.74, h - TILE - 8, 'rgba(220, 62, 74, 0.17)']
      ];
      for (const [gx, gy, col] of glowSpots) {
        const rg = c.createRadialGradient(gx, gy, 6, gx, gy, 130);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = rg;
        c.beginPath();
        c.arc(gx, gy, 130, 0, TAU);
        c.fill();
      }
      // Торчащая арматура из разбитых бетонных стен
      c.strokeStyle = '#1b191d';
      c.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const rx = TILE * (4 + i * 4);
        c.beginPath();
        c.moveTo(rx, TILE - 2);
        c.lineTo(rx + (i % 2 === 0 ? 7 : -6), TILE + 12);
        c.moveTo(rx + 6, h - TILE + 2);
        c.lineTo(rx + (i % 2 === 0 ? -5 : 8), h - TILE - 11);
        c.stroke();
      }
      c.restore();
    }
  }

  function drawFloorProps(c, room) {
    const w = room.worldW;
    const h = room.worldH;
    const preset = room.decorPreset || 'castle_hall';
    const seedBase = room.id.length * 97 + room.cols * 13;

    // 1. Уникальные ковры и планировка пола по 8 комнатам Главы I
    if (preset === 'castle_hall') {
      // Порванный красный ковёр по центру сверху вниз
      drawTatteredCarpet(c, w * 0.5 - 46, TILE + 6, 92, h - TILE * 2 - 12, 'rgba(118, 28, 30, 0.78)', 'rgba(218, 172, 86, 0.62)', 17);
      // Канделябры/свечи по бокам от 4 колонн
      for (const b of room.blocks) {
        const bx = b.c * TILE;
        const by = b.r * TILE + TILE * 0.5;
        drawCandelabra(c, bx - 12, by);
        drawCandelabra(c, bx + TILE + 12, by);
      }
    } else if (preset === 'castle_library') {
      // Тёплое янтарное свечение от центральной жаровни
      const lg = c.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, 290);
      lg.addColorStop(0, 'rgba(255, 176, 76, 0.22)');
      lg.addColorStop(0.5, 'rgba(202, 108, 38, 0.08)');
      lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = lg;
      c.fillRect(TILE, TILE, w - TILE * 2, h - TILE * 2);

      // 4 узорных бордово-золотых ковра вокруг центральной зоны
      drawOrnateRug(c, w * 0.5 - 74, TILE * 2.1, 148, 86, 'rgba(116, 34, 30, 0.78)');
      drawOrnateRug(c, w * 0.5 - 74, h - TILE * 2.1 - 86, 148, 86, 'rgba(116, 34, 30, 0.78)');
      drawOrnateRug(c, TILE * 2.6, h * 0.5 - 56, 86, 112, 'rgba(116, 34, 30, 0.76)');
      drawOrnateRug(c, w - TILE * 2.6 - 86, h * 0.5 - 56, 86, 112, 'rgba(116, 34, 30, 0.76)');

      // Столы и разбросанные пергаменты/раскрытые книги
      drawWoodenTable(c, w * 0.36, TILE + 8, 54, 24, false, true);
      drawWoodenTable(c, w * 0.58, h - TILE - 32, 62, 24, false, true);
      for (let i = 0; i < 14; i++) {
        const px = TILE * 2.4 + seededRand(seedBase + 200 + i * 19) * (w - TILE * 4.8);
        const py = TILE * 2.2 + seededRand(seedBase + 300 + i * 29) * (h - TILE * 4.4);
        const ang = seededRand(seedBase + 400 + i * 11) * TAU;
        c.save();
        c.translate(px, py);
        c.rotate(ang);
        c.fillStyle = 'rgba(222, 206, 170, 0.72)';
        c.strokeStyle = 'rgba(62, 46, 28, 0.65)';
        c.lineWidth = 0.8;
        c.fillRect(-5.5, -4, 11, 8);
        c.strokeRect(-5.5, -4, 11, 8);
        if (i % 3 === 0) {
          c.strokeStyle = 'rgba(72, 48, 28, 0.55)';
          c.beginPath();
          c.moveTo(0, -4);
          c.lineTo(0, 4);
          c.stroke();
        }
        c.restore();
      }
    } else if (preset === 'castle_bastion') {
      // 4 рваных красных ковровых дорожки от 4 сторон к центральному постаменту
      drawTatteredCarpet(c, w * 0.5 - 40, TILE + 4, 80, TILE * 5.2, 'rgba(118, 28, 30, 0.76)', 'rgba(208, 158, 82, 0.55)', 31);
      drawTatteredCarpet(c, w * 0.5 - 40, h - TILE * 6.2 - 4, 80, TILE * 5.2, 'rgba(118, 28, 30, 0.76)', 'rgba(208, 158, 82, 0.55)', 47);
      drawTatteredCarpet(c, TILE + 4, h * 0.5 - 38, TILE * 5.4, 76, 'rgba(118, 28, 30, 0.74)', 'rgba(208, 158, 82, 0.52)', 61, true);
      drawTatteredCarpet(c, w - TILE * 6.4 - 4, h * 0.5 - 38, TILE * 5.4, 76, 'rgba(118, 28, 30, 0.74)', 'rgba(208, 158, 82, 0.52)', 79, true);

      // Оружейные столы у стен
      drawWoodenTable(c, w - TILE * 6.8, TILE + 8, 72, 22, true, false);
      drawWoodenTable(c, w - TILE * 7.2, h - TILE - 30, 72, 22, true, false);
      drawWoodenTable(c, TILE + 8, TILE * 4.4, 22, 68, true, false);
      drawWoodenTable(c, w - TILE - 30, h - TILE * 6.0, 22, 68, true, false);

      // Каменные обломки и выбоина в полу
      drawFloorPit(c, TILE * 6.4, h - TILE * 2.5, 18, 91);
      drawRubbleCluster(c, TILE * 6.5, TILE * 2.2, 6, 32, 103, 72);
      drawRubbleCluster(c, w - TILE * 5.8, TILE * 6.5, 7, 36, 119, 68);
      drawRubbleCluster(c, TILE * 6.2, h - TILE * 2.4, 5, 28, 131, 66);
    } else if (preset === 'castle_passages') {
      // Россыпи каменных обломков, сколы и выбоины в углах
      drawRubbleCluster(c, w - TILE * 2.6, TILE * 2.6, 10, 46, 201, 68);
      drawRubbleCluster(c, TILE * 2.3, TILE * 6.8, 7, 36, 217, 64);
      drawRubbleCluster(c, TILE * 8.2, h - TILE * 2.2, 8, 38, 233, 66);
      drawRubbleCluster(c, w - TILE * 6.8, h - TILE * 2.6, 7, 34, 249, 62);
      drawFloorPit(c, w - TILE * 3.8, TILE * 4.8, 14, 261);
      drawFloorPit(c, TILE * 9.5, TILE * 7.6, 13, 277);
    } else if (preset === 'castle_armory') {
      // Декоративный узорный ковёр под центральной круглой решёткой с жаром
      drawOrnateRug(c, w * 0.5 - 128, h * 0.5 - 48, 256, 96, 'rgba(98, 66, 46, 0.78)', 'rgba(218, 174, 96, 0.68)');
      // Верстак, сундуки, ящики у стен
      drawWoodenTable(c, w * 0.44, TILE + 10, 68, 24, true, true);
      drawWoodenTable(c, w * 0.28, TILE + 12, 56, 20, false, false);
      // Деревянные ящики в верхнем правом и нижнем правом углах
      for (const [cx, cy] of [[w - TILE * 3.8, TILE + 18], [w - TILE * 3.1, TILE + 26], [w - TILE * 5.2, h - TILE - 32]]) {
        c.fillStyle = 'rgba(0, 0, 0, 0.36)';
        c.fillRect(cx + 3, cy + 4, 22, 20);
        c.fillStyle = '#6b472a';
        c.strokeStyle = '#1d120a';
        c.lineWidth = 1.4;
        c.fillRect(cx, cy, 22, 20);
        c.strokeRect(cx, cy, 22, 20);
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + 22, cy + 20);
        c.stroke();
      }
      // Наковальня у нижней левой стены
      const ax = TILE * 5.6;
      const ay = h - TILE - 22;
      c.save();
      c.translate(ax, ay);
      c.fillStyle = 'rgba(0, 0, 0, 0.44)';
      c.beginPath();
      c.ellipse(2, 4, 17, 10, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#4c4e56';
      c.strokeStyle = '#111115';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-14, -6);
      c.lineTo(10, -6);
      c.lineTo(18, 0);
      c.lineTo(10, 6);
      c.lineTo(-14, 6);
      c.lineTo(-10, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    } else if (preset === 'paladin_chapel') {
      // Ступени вокруг алтаря (3-ступенчатое мраморное возвышение под блоком c:13, r:2, w:2, h:1)
      const ax = 13 * TILE;
      const ay = 2 * TILE;
      const aw = 2 * TILE;
      const ah = TILE;
      for (let st = 3; st >= 1; st--) {
        const padX = st * 22;
        const padY = st * 14;
        c.fillStyle = st === 3 ? '#8d836d' : st === 2 ? '#a2967e' : '#b8ab92';
        c.strokeStyle = 'rgba(92, 76, 46, 0.72)';
        c.lineWidth = 1.6;
        c.fillRect(ax - padX, ay - 8, aw + padX * 2, ah + padY + 8);
        c.strokeRect(ax - padX, ay - 8, aw + padX * 2, ah + padY + 8);
      }
      // Золотой ковёр с орнаментом креста от нижнего входа к ступеням алтаря
      drawTatteredCarpet(
        c,
        w * 0.5 - 48,
        ay + ah + 42,
        96,
        h - TILE - (ay + ah + 42) - 4,
        'rgba(182, 146, 68, 0.78)',
        'rgba(255, 240, 176, 0.85)',
        311,
        false,
        true
      );
    } else if (preset === 'necro_dungeon') {
      // Потёртый фиолетовый ковёр от входа к верхним решётчатым воротам
      drawTatteredCarpet(
        c,
        w * 0.5 - 48,
        TILE + 4,
        96,
        h - TILE * 2 - 8,
        'rgba(58, 28, 86, 0.78)',
        'rgba(166, 108, 232, 0.62)',
        401
      );
      // Фиолетовый магический ореол вокруг центрального обелиска
      const og = c.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, 190);
      og.addColorStop(0, 'rgba(176, 78, 255, 0.28)');
      og.addColorStop(0.55, 'rgba(98, 34, 168, 0.1)');
      og.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = og;
      c.beginPath();
      c.arc(w * 0.5, h * 0.5, 190, 0, TAU);
      c.fill();

      // Боковые квадратные железные решётки в полу
      drawFloorGrate(c, TILE * 3.5, h * 0.5, 32, false, false);
      drawFloorGrate(c, w - TILE * 3.5, h * 0.5, 32, false, false);

      // Кучки костей и черепов в углах и у обелиска
      drawBonePile(c, TILE * 3.2, TILE * 3.0, 501);
      drawBonePile(c, w - TILE * 3.4, h - TILE * 2.8, 521);
      drawBonePile(c, w * 0.5 - 64, h * 0.5 - 12, 541);
      drawBonePile(c, w * 0.5 + 62, h * 0.5 + 32, 561);

      // Железные клетки в верхнем правом и нижнем левом углах
      drawHangingCage(c, w - TILE * 2.8, TILE * 3.4);
      drawHangingCage(c, TILE * 2.8, h - TILE * 3.4);

      // Свисающие цепи на стенах и у барьеров
      c.save();
      c.strokeStyle = 'rgba(92, 88, 108, 0.72)';
      c.lineWidth = 2.4;
      c.setLineDash([5, 4]);
      for (let i = 0; i < 6; i++) {
        const sx = i < 3 ? TILE : w - TILE;
        const sy = TILE * (3.5 + (i % 3) * 4.8);
        const ex = sx + (i < 3 ? 82 : -82);
        const ey = sy + 24;
        c.beginPath();
        c.moveTo(sx, sy);
        c.quadraticCurveTo((sx + ex) * 0.5, sy + 22, ex, ey);
        c.stroke();
      }
      c.setLineDash([]);
      c.restore();
    } else if (preset === 'castle_boss') {
      // Широкий торжественный красный ковёр от нижнего входа к трону
      drawTatteredCarpet(
        c,
        w * 0.5 - 54,
        TILE + 4,
        108,
        h - TILE * 2 - 8,
        'rgba(122, 24, 28, 0.82)',
        'rgba(222, 174, 86, 0.72)',
        601
      );
      // Трон Пепла на подиуме у верхней стены
      drawAshThrone(c, w * 0.5, TILE + 2);
      // Висячие кованые люстры в верхних углах
      drawChandelier(c, TILE * 4.4, TILE * 3.1);
      drawChandelier(c, w - TILE * 4.4, TILE * 3.1);
      // 2 выбоины в каменном полу (как на концепте)
      drawFloorPit(c, w * 0.34, h - TILE * 3.2, 22, 621);
      drawFloorPit(c, w * 0.68, h * 0.58, 18, 641);
    } else if (preset === 'castle_prison') {
      // Тюрьма узников: цепи, кандалы на полу, кости у камер, выбоины
      c.save();
      c.strokeStyle = 'rgba(104, 108, 118, 0.62)';
      c.lineWidth = 2.4;
      c.setLineDash([5, 4]);
      const chainLines = [
        [TILE * 2.2, TILE * 4.5, TILE * 4.0, TILE * 5.2],
        [w - TILE * 2.2, TILE * 4.5, w - TILE * 4.0, TILE * 5.2],
        [TILE * 2.4, h - TILE * 4.4, TILE * 4.2, h - TILE * 5.1],
        [w - TILE * 2.4, h - TILE * 4.4, w - TILE * 4.2, h - TILE * 5.1],
        [TILE * 8.0, TILE * 7.8, TILE * 10.0, TILE * 8.2],
        [w - TILE * 8.0, TILE * 7.8, w - TILE * 10.0, TILE * 8.2]
      ];
      for (const [x1, y1, x2, y2] of chainLines) {
        c.beginPath();
        c.moveTo(x1, y1);
        c.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + 14, x2, y2);
        c.stroke();
      }
      c.setLineDash([]);
      // Кандалы (железные кольца на концах цепей)
      c.strokeStyle = '#6c707a';
      c.lineWidth = 2;
      for (const [x1, y1] of [[TILE * 2.2, TILE * 4.5], [w - TILE * 2.2, TILE * 4.5], [TILE * 8.0, TILE * 7.8], [w - TILE * 8.0, TILE * 7.8]]) {
        c.beginPath();
        c.arc(x1, y1, 5, 0, TAU);
        c.stroke();
      }
      c.restore();

      // Кучки костей и выбоины
      drawBonePile(c, TILE * 3.0, TILE * 6.4, 811);
      drawBonePile(c, w - TILE * 3.0, h - TILE * 6.2, 823);
      drawBonePile(c, w * 0.5, TILE * 3.2, 839);
      drawFloorPit(c, TILE * 8.5, TILE * 3.6, 14, 851);
      drawFloorPit(c, w - TILE * 8.5, h - TILE * 3.5, 15, 863);
    } else if (preset === 'castle_execution') {
      // Зал казней: центральный проходимый каменный помост/эшафот 6×4 тайлов (c=10..16, r=6..10)
      const px = 9.5 * TILE;
      const py = 5.5 * TILE;
      const pw = 7 * TILE;
      const ph = 5 * TILE;

      c.save();
      // Нижняя ступенька эшафота (проходима по 4 сторонам)
      c.fillStyle = 'rgba(0, 0, 0, 0.36)';
      c.fillRect(px - 10, py - 8, pw + 24, ph + 22);
      c.fillStyle = '#3d373a';
      c.strokeStyle = '#121014';
      c.lineWidth = 2;
      c.fillRect(px - 8, py - 8, pw + 16, ph + 16);
      c.strokeRect(px - 8, py - 8, pw + 16, ph + 16);

      // Верхняя площадка эшафота (тёмные каменные и дубовые доски)
      c.fillStyle = '#4a4042';
      c.fillRect(px + 6, py + 6, pw - 12, ph - 12);
      c.strokeStyle = 'rgba(18, 14, 18, 0.8)';
      c.lineWidth = 1.6;
      c.strokeRect(px + 6, py + 6, pw - 12, ph - 12);

      // Внутренний дощатый настил
      c.fillStyle = '#3c2920';
      c.fillRect(px + 20, py + 18, pw - 40, ph - 36);
      c.strokeStyle = 'rgba(18, 10, 8, 0.65)';
      c.lineWidth = 1.2;
      for (let dy = py + 32; dy < py + ph - 18; dy += 16) {
        c.beginPath();
        c.moveTo(px + 20, dy);
        c.lineTo(px + pw - 20, dy);
        c.stroke();
      }
      c.strokeStyle = '#18100c';
      c.lineWidth = 1.8;
      c.strokeRect(px + 20, py + 18, pw - 40, ph - 36);

      // Багровые потёки и центральная плаха (декоративная на полу)
      const cx = w * 0.5;
      const cy = h * 0.5;
      c.fillStyle = 'rgba(104, 16, 20, 0.48)';
      c.beginPath();
      c.ellipse(cx + 8, cy + 6, 44, 24, 0.25, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(84, 12, 16, 0.42)';
      c.beginPath();
      c.ellipse(cx - 26, cy - 12, 24, 14, -0.4, 0, TAU);
      c.fill();

      // Колода-плаха в центре помоста (низкая, проходимая)
      c.fillStyle = '#5a3a26';
      c.strokeStyle = '#160d08';
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(cx, cy, 18, 13, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(206, 174, 138, 0.24)';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(cx, cy, 11, 7.5, 0, 0, TAU);
      c.stroke();

      // Цепи от угловых столбов эшафота к полу
      c.strokeStyle = 'rgba(98, 96, 106, 0.66)';
      c.lineWidth = 2.2;
      c.setLineDash([5, 4]);
      const corners = [
        [9.5 * TILE, 5.5 * TILE, 7.6 * TILE, 4.2 * TILE],
        [16.5 * TILE, 5.5 * TILE, 18.4 * TILE, 4.2 * TILE],
        [9.5 * TILE, 10.5 * TILE, 7.6 * TILE, 11.8 * TILE],
        [16.5 * TILE, 10.5 * TILE, 18.4 * TILE, 11.8 * TILE]
      ];
      for (const [x1, y1, x2, y2] of corners) {
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
      }
      c.setLineDash([]);
      c.restore();

      drawRubbleCluster(c, TILE * 3.2, TILE * 3.0, 6, 30, 901, 66);
      drawRubbleCluster(c, w - TILE * 3.2, h - TILE * 3.0, 6, 30, 919, 64);
    } else if (preset === 'castle_foundry') {
      // Плавильня пепла: безопасные декоративные каналы с тлеющей лавой под решётками + россыпи углей
      const drawLavaTrench = (tx, ty, tw, th) => {
        c.save();
        c.fillStyle = '#2a2424';
        c.fillRect(tx - 4, ty - 4, tw + 8, th + 8);
        c.fillStyle = '#180907';
        c.fillRect(tx, ty, tw, th);

        // Тлеющая лава под решёткой
        const lg = c.createLinearGradient(tx, ty, tx + tw, ty + th);
        lg.addColorStop(0, 'rgba(186, 44, 14, 0.72)');
        lg.addColorStop(0.5, 'rgba(255, 134, 34, 0.85)');
        lg.addColorStop(1, 'rgba(176, 38, 12, 0.72)');
        c.fillStyle = lg;
        c.fillRect(tx + 3, ty + 3, tw - 6, th - 6);

        // Яркая жилка расплава
        c.fillStyle = 'rgba(255, 214, 102, 0.45)';
        if (tw >= th) {
          c.fillRect(tx + 8, ty + th * 0.42, tw - 16, Math.max(3, th * 0.16));
        } else {
          c.fillRect(tx + tw * 0.42, ty + 8, Math.max(3, tw * 0.16), th - 16);
        }

        // Железная решётка поверх канала (безопасно для ходьбы)
        c.strokeStyle = '#3f3a3c';
        c.lineWidth = 2.4;
        if (tw >= th) {
          for (let gx = tx + 10; gx < tx + tw - 4; gx += 12) {
            c.beginPath();
            c.moveTo(gx, ty);
            c.lineTo(gx, ty + th);
            c.stroke();
          }
          c.beginPath();
          c.moveTo(tx, ty + th * 0.5);
          c.lineTo(tx + tw, ty + th * 0.5);
          c.stroke();
        } else {
          for (let gy = ty + 10; gy < ty + th - 4; gy += 12) {
            c.beginPath();
            c.moveTo(tx, gy);
            c.lineTo(tx + tw, gy);
            c.stroke();
          }
          c.beginPath();
          c.moveTo(tx + tw * 0.5, ty);
          c.lineTo(tx + tw * 0.5, ty + th);
          c.stroke();
        }
        c.strokeStyle = '#141112';
        c.lineWidth = 2;
        c.strokeRect(tx, ty, tw, th);
        c.restore();
      };

      // Мягкий жар от центральной плавильной решётки
      const fg = c.createRadialGradient(w * 0.5, h * 0.5, 22, w * 0.5, h * 0.5, 220);
      fg.addColorStop(0, 'rgba(255, 118, 36, 0.26)');
      fg.addColorStop(0.55, 'rgba(186, 54, 16, 0.08)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = fg;
      c.beginPath();
      c.arc(w * 0.5, h * 0.5, 220, 0, TAU);
      c.fill();

      // Боковые лавовые каналы под решётками
      drawLavaTrench(TILE * 2.4, TILE * 6.0, 28, TILE * 4.0);
      drawLavaTrench(w - TILE * 2.4 - 28, TILE * 6.0, 28, TILE * 4.0);
      drawLavaTrench(TILE * 9.5, TILE * 2.6, TILE * 7.0, 24);
      drawLavaTrench(TILE * 9.5, h - TILE * 2.6 - 24, TILE * 7.0, 24);

      // Россыпи тлеющих углей и пепла
      c.save();
      for (let i = 0; i < 28; i++) {
        const ux = TILE * 2.2 + seededRand(seedBase + 710 + i * 17) * (w - TILE * 4.4);
        const uy = TILE * 2.2 + seededRand(seedBase + 820 + i * 23) * (h - TILE * 4.4);
        const ur = 2 + seededRand(seedBase + 930 + i * 11) * 3.5;
        c.fillStyle = i % 3 === 0 ? 'rgba(255, 124, 38, 0.62)' : 'rgba(24, 18, 18, 0.65)';
        c.beginPath();
        c.arc(ux, uy, ur, 0, TAU);
        c.fill();
      }
      c.restore();
    } else if (preset === 'crypt') {
      // Затопленный склеп (PvP): холодный бирюзовый ореол, корни из трещин, кости и сырые стоки
      const cg = c.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, 250);
      cg.addColorStop(0, 'rgba(78, 178, 214, 0.16)');
      cg.addColorStop(0.6, 'rgba(32, 86, 118, 0.06)');
      cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = cg;
      c.beginPath();
      c.arc(w * 0.5, h * 0.5, 250, 0, TAU);
      c.fill();

      // Корни и водоросли из углов стен
      c.save();
      c.strokeStyle = 'rgba(28, 52, 42, 0.58)';
      c.lineWidth = 2.4;
      const rootAnchors = [
        [TILE, TILE * 3.2, 1, 0.4],
        [TILE, h - TILE * 3.2, 1, -0.4],
        [w - TILE, TILE * 3.2, -1, 0.4],
        [w - TILE, h - TILE * 3.2, -1, -0.4]
      ];
      for (let i = 0; i < rootAnchors.length; i++) {
        const [rx, ry, dx, dy] = rootAnchors[i];
        c.beginPath();
        c.moveTo(rx, ry);
        c.quadraticCurveTo(rx + dx * 48, ry + dy * 18, rx + dx * 86, ry + dy * 52);
        c.stroke();
        c.beginPath();
        c.moveTo(rx + dx * 34, ry + dy * 12);
        c.quadraticCurveTo(rx + dx * 56, ry - dy * 12, rx + dx * 74, ry + dy * 8);
        c.stroke();
      }
      c.restore();

      // Кучки костей по краям склепа
      for (let i = 0; i < 6; i++) {
        drawBonePile(
          c,
          TILE * 2.4 + seededRand(seedBase + 500 + i * 29) * (w - TILE * 4.8),
          TILE * 2.4 + seededRand(seedBase + 600 + i * 37) * (h - TILE * 4.8),
          700 + i * 17
        );
      }
    } else if (preset === 'coliseum') {
      // Кровавый колизей (PvP): песчано-каменная арена с концентрическими кольцами и следами схваток
      const cx = w * 0.5;
      const cy = h * 0.5;
      c.save();
      // Тёплое песчаное покрытие в центре арены
      const sg = c.createRadialGradient(cx, cy, 40, cx, cy, 360);
      sg.addColorStop(0, 'rgba(136, 102, 68, 0.24)');
      sg.addColorStop(0.65, 'rgba(104, 72, 48, 0.14)');
      sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = sg;
      c.beginPath();
      c.arc(cx, cy, 360, 0, TAU);
      c.fill();

      // Внутренний гладиаторский медальон и дорожки от ворот
      c.strokeStyle = 'rgba(198, 146, 86, 0.22)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, 92, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(cx, cy, 104, 0, TAU);
      c.stroke();

      // Дорожки от боковых гладиаторских ворот к центру
      c.fillStyle = 'rgba(128, 30, 26, 0.2)';
      c.fillRect(TILE + 6, cy - 30, cx - TILE - 110, 60);
      c.fillRect(cx + 104, cy - 30, cx - TILE - 110, 60);
      c.restore();

      // Каменные обломки по углам арены
      drawRubbleCluster(c, TILE * 3.0, TILE * 2.8, 6, 30, 941, 74);
      drawRubbleCluster(c, w - TILE * 3.0, TILE * 2.8, 6, 30, 953, 74);
      drawRubbleCluster(c, TILE * 3.0, h - TILE * 2.8, 6, 30, 967, 74);
      drawRubbleCluster(c, w - TILE * 3.0, h - TILE * 2.8, 6, 30, 977, 74);
    } else if (preset === 'shibuya_station') {
      // СТАНЦИЯ СИБУЯ (36×24 = 1728×1152): ночной перрон метро, рельсы со шпалами, тактильная плитка и проклятая энергия
      const trackH = TILE * 2.55; // Верхний и нижний ж/д пути вдоль стен (r = 1..3.55 и r = 20.45..23)
      const topTrackY = TILE;
      const botTrackY = h - TILE - trackH;
      const platTopY = topTrackY + trackH;
      const platBotY = botTrackY;

      // Хелпер отрисовки ж/д пути (щебень, шпалы, два стальных рельса)
      const drawSubwayTrack = (ty, th, seedOff) => {
        c.save();
        // Тёмное углубление пути
        c.fillStyle = '#11151d';
        c.fillRect(TILE, ty, w - TILE * 2, th);

        // Тёмный гравий / балласт
        for (let i = 0; i < 240; i++) {
          const gx = TILE + 6 + seededRand(seedOff + i * 13) * (w - TILE * 2 - 12);
          const gy = ty + 6 + seededRand(seedOff + 500 + i * 17) * (th - 12);
          const gr = 1.6 + seededRand(seedOff + 900 + i * 7) * 2.4;
          const sh = 24 + Math.floor(seededRand(seedOff + 1300 + i * 11) * 22);
          c.fillStyle = `rgb(${sh}, ${sh + 3}, ${sh + 8})`;
          c.fillRect(gx, gy, gr * 1.4, gr);
        }

        // Железобетонные/деревянные шпалы по всей длине станции
        for (let sx = TILE + 12; sx < w - TILE - 12; sx += 26) {
          c.fillStyle = '#232024';
          c.strokeStyle = '#0a0b0e';
          c.lineWidth = 1;
          c.fillRect(sx, ty + 14, 10, th - 28);
          c.strokeRect(sx, ty + 14, 10, th - 28);
          // Болты крепления рельсов
          c.fillStyle = '#525866';
          c.fillRect(sx + 2, ty + 25, 6, 4);
          c.fillRect(sx + 2, ty + th - 29, 6, 4);
        }

        // Два стальных рельса с металлическим бликом и тёмным контуром
        const railYs = [ty + 27, ty + th - 27];
        for (const ry of railYs) {
          c.fillStyle = '#090b10';
          c.fillRect(TILE, ry - 4, w - TILE * 2, 8);
          c.fillStyle = '#5a6678';
          c.fillRect(TILE, ry - 2.4, w - TILE * 2, 4.8);
          c.fillStyle = '#a8c2dc';
          c.fillRect(TILE, ry - 1.6, w - TILE * 2, 1.5);
        }

        // Тень от края платформы на пути
        const edgeGrad = c.createLinearGradient(0, ty, 0, ty + th);
        edgeGrad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
        edgeGrad.addColorStop(0.22, 'rgba(0, 0, 0, 0)');
        edgeGrad.addColorStop(0.78, 'rgba(0, 0, 0, 0)');
        edgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
        c.fillStyle = edgeGrad;
        c.fillRect(TILE, ty, w - TILE * 2, th);
        c.restore();
      };

      drawSubwayTrack(topTrackY, trackH, 1100);
      drawSubwayTrack(botTrackY, trackH, 2200);

      // Кромки перрона и жёлтые тактильные предупредительные полосы вдоль обоих путей
      c.save();
      const drawPlatformEdge = (edgeY, isTopEdge) => {
        const curbY = isTopEdge ? edgeY : edgeY - 10;
        const tactileY = isTopEdge ? edgeY + 14 : edgeY - 30;
        // Бетонный бордюр перрона
        c.fillStyle = '#475264';
        c.fillRect(TILE, curbY, w - TILE * 2, 10);
        c.strokeStyle = '#0c1018';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(TILE, edgeY);
        c.lineTo(w - TILE, edgeY);
        c.stroke();

        // Предупредительная тёмная подложка + ярко-жёлтая тактильная плитка
        c.fillStyle = '#141820';
        c.fillRect(TILE, tactileY - 2, w - TILE * 2, 20);
        c.fillStyle = '#d4a62a';
        c.fillRect(TILE, tactileY, w - TILE * 2, 16);

        // Рельефные тактильные швы и пупырышки
        c.strokeStyle = 'rgba(24, 18, 8, 0.55)';
        c.lineWidth = 1.2;
        for (let tx = TILE; tx < w - TILE; tx += 32) {
          c.beginPath();
          c.moveTo(tx, tactileY);
          c.lineTo(tx, tactileY + 16);
          c.stroke();
          // Тактильные полоски-пупырышки
          c.fillStyle = 'rgba(255, 232, 130, 0.52)';
          c.fillRect(tx + 5, tactileY + 3, 22, 2.5);
          c.fillRect(tx + 5, tactileY + 10.5, 22, 2.5);
        }
      };
      drawPlatformEdge(platTopY, true);
      drawPlatformEdge(platBotY, false);

      // Центральная разметка перрона (направляющая линия + зоны посадки)
      const cy = h * 0.5;
      c.strokeStyle = 'rgba(130, 178, 224, 0.16)';
      c.lineWidth = 2;
      c.strokeRect(TILE * 2.5, platTopY + 46, w - TILE * 5, platBotY - platTopY - 92);

      // Отблески холодных станционных ламп на плитке вдоль центрального коридора
      const lightXs = [w * 0.18, w * 0.34, w * 0.5, w * 0.66, w * 0.82];
      for (const lx of lightXs) {
        const lg = c.createRadialGradient(lx, cy, 10, lx, cy, 170);
        lg.addColorStop(0, 'rgba(168, 226, 255, 0.13)');
        lg.addColorStop(0.55, 'rgba(92, 166, 232, 0.05)');
        lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = lg;
        c.beginPath();
        c.ellipse(lx, cy, 180, 115, 0, 0, TAU);
        c.fill();
      }

      // Лёгкий фиолетово-лазурный налёт проклятой энергии (инцидент в Сибуе)
      const cursedSpots = [
        [w * 0.5, cy, 240, 'rgba(138, 92, 246, 0.11)', 'rgba(56, 189, 248, 0.06)'],
        [w * 0.28, cy - 110, 150, 'rgba(56, 189, 248, 0.09)', 'rgba(138, 92, 246, 0.04)'],
        [w * 0.72, cy + 110, 160, 'rgba(168, 85, 247, 0.09)', 'rgba(56, 189, 248, 0.04)']
      ];
      for (const [cx0, cy0, rad, colA, colB] of cursedSpots) {
        const cg = c.createRadialGradient(cx0, cy0, 12, cx0, cy0, rad);
        cg.addColorStop(0, colA);
        cg.addColorStop(0.55, colB);
        cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = cg;
        c.beginPath();
        c.arc(cx0, cy0, rad, 0, TAU);
        c.fill();
      }

      // Трещины на плитке перрона от схваток магов
      const crackCenters = [
        [w * 0.36, cy - 65, 68],
        [w * 0.64, cy + 55, 74],
        [w * 0.5, cy + 140, 56],
        [w * 0.22, cy + 95, 52]
      ];
      for (let ci = 0; ci < crackCenters.length; ci++) {
        const [kx, ky, kr] = crackCenters[ci];
        c.strokeStyle = 'rgba(8, 10, 16, 0.72)';
        c.lineWidth = 1.6;
        for (let b = 0; b < 5; b++) {
          const a = (TAU / 5) * b + seededRand(3300 + ci * 19 + b * 7) * 0.7;
          const l1 = kr * (0.35 + seededRand(3400 + ci * 11 + b) * 0.35);
          const l2 = kr * (0.65 + seededRand(3500 + ci * 13 + b) * 0.4);
          c.beginPath();
          c.moveTo(kx, ky);
          c.lineTo(kx + Math.cos(a) * l1, ky + Math.sin(a) * l1);
          c.lineTo(kx + Math.cos(a + 0.25) * l2, ky + Math.sin(a + 0.25) * l2);
          c.stroke();
        }
      }
      c.restore();
    } else if (preset === 'shinjuku_ruins') {
      // РУИНЫ СИНДЗЮКУ (36×24 = 1728×1152): разрушенный перекрёсток мегаполиса, зебра, воронки, арматура и пепел
      const cx = w * 0.5;
      const cy = h * 0.5;
      const roadHalfW = TILE * 4.2; // Вертикальная магистраль (ширина ~403px)
      const roadHalfH = TILE * 3.6; // Горизонтальная магистраль (высота ~345px)

      c.save();
      // 1. Тротуарные кварталы в 4 углах арены (светлее асфальта, с плиткой и бетонным бордюром)
      const quadrants = [
        [TILE, TILE, cx - roadHalfW - TILE, cy - roadHalfH - TILE],
        [cx + roadHalfW, TILE, w - TILE - (cx + roadHalfW), cy - roadHalfH - TILE],
        [TILE, cy + roadHalfH, cx - roadHalfW - TILE, h - TILE - (cy + roadHalfH)],
        [cx + roadHalfW, cy + roadHalfH, w - TILE - (cx + roadHalfW), h - TILE - (cy + roadHalfH)]
      ];
      for (const [qx, qy, qw, qh] of quadrants) {
        c.fillStyle = '#36343a';
        c.fillRect(qx, qy, qw, qh);
        // Сетка тротуарной плитки
        c.strokeStyle = 'rgba(16, 15, 20, 0.52)';
        c.lineWidth = 1.2;
        for (let sx = qx; sx <= qx + qw; sx += 36) {
          c.beginPath();
          c.moveTo(sx, qy);
          c.lineTo(sx, qy + qh);
          c.stroke();
        }
        for (let sy = qy; sy <= qy + qh; sy += 36) {
          c.beginPath();
          c.moveTo(qx, sy);
          c.lineTo(qx + qw, sy);
          c.stroke();
        }
        // Бетонный бордюр тротуара
        c.strokeStyle = '#5a5660';
        c.lineWidth = 5;
        c.strokeRect(qx + 2.5, qy + 2.5, qw - 5, qh - 5);
        c.strokeStyle = '#111014';
        c.lineWidth = 2;
        c.strokeRect(qx, qy, qw, qh);
      }

      // 2. Тёмный асфальт проезжей части перекрёстка
      c.fillStyle = '#1e1d22';
      c.fillRect(TILE, cy - roadHalfH, w - TILE * 2, roadHalfH * 2);
      c.fillRect(cx - roadHalfW, TILE, roadHalfW * 2, h - TILE * 2);

      // Зернистая фактура и потёртости асфальта
      for (let i = 0; i < 320; i++) {
        const ax = TILE + 8 + seededRand(4100 + i * 17) * (w - TILE * 2 - 16);
        const ay = TILE + 8 + seededRand(4500 + i * 23) * (h - TILE * 2 - 16);
        const onRoad = Math.abs(ax - cx) < roadHalfW || Math.abs(ay - cy) < roadHalfH;
        if (!onRoad) continue;
        const sh = 20 + Math.floor(seededRand(4900 + i * 11) * 26);
        c.fillStyle = `rgba(${sh}, ${sh}, ${sh + 3}, 0.55)`;
        c.fillRect(ax, ay, 2 + seededRand(5100 + i) * 3, 2 + seededRand(5300 + i) * 2.5);
      }

      // 3. Выцветшая белая и жёлтая дорожная разметка + 4 пешеходные «зебры» вокруг центра
      // Пунктирные разделители полос на 4 рукавах дороги
      c.fillStyle = 'rgba(218, 214, 202, 0.36)';
      // Левый и правый рукав
      for (let lx = TILE + 24; lx < cx - roadHalfW - 68; lx += 52) {
        c.fillRect(lx, cy - 3, 28, 6);
      }
      for (let lx = cx + roadHalfW + 46; lx < w - TILE - 28; lx += 52) {
        c.fillRect(lx, cy - 3, 28, 6);
      }
      // Верхний и нижний рукав
      for (let ly = TILE + 24; ly < cy - roadHalfH - 64; ly += 50) {
        c.fillRect(cx - 3, ly, 6, 26);
      }
      for (let ly = cy + roadHalfH + 42; ly < h - TILE - 28; ly += 50) {
        c.fillRect(cx - 3, ly, 6, 26);
      }

      // Пешеходные «зебры» на всех 4 сторонах перекрёстка
      c.fillStyle = 'rgba(226, 222, 210, 0.42)';
      // Левая и правая вертикальные зебры
      for (let zy = cy - roadHalfH + 18; zy < cy + roadHalfH - 22; zy += 32) {
        c.fillRect(cx - roadHalfW - 52, zy, 44, 16);
        c.fillRect(cx + roadHalfW + 8, zy, 44, 16);
      }
      // Верхняя и нижняя горизонтальные зебры
      for (let zx = cx - roadHalfW + 20; zx < cx + roadHalfW - 24; zx += 34) {
        c.fillRect(zx, cy - roadHalfH - 50, 18, 42);
        c.fillRect(zx, cy + roadHalfH + 8, 18, 42);
      }

      // Стоп-линии перед зебрами
      c.fillStyle = 'rgba(220, 214, 202, 0.32)';
      c.fillRect(cx - roadHalfW - 64, cy - roadHalfH + 10, 5, roadHalfH * 2 - 20);
      c.fillRect(cx + roadHalfW + 59, cy - roadHalfH + 10, 5, roadHalfH * 2 - 20);
      c.fillRect(cx - roadHalfW + 10, cy - roadHalfH - 62, roadHalfW * 2 - 20, 5);
      c.fillRect(cx - roadHalfW + 10, cy + roadHalfH + 57, roadHalfW * 2 - 20, 5);

      // 4. Воронки и ветвящиеся трещины от прошлых битв в Синдзюку
      const craters = [
        [cx - 18, cy + 12, 92],
        [cx - 310, cy - 64, 58],
        [cx + 320, cy + 72, 66],
        [cx + 125, cy - 260, 52],
        [cx - 155, cy + 250, 54]
      ];
      for (let ci = 0; ci < craters.length; ci++) {
        const [kx, ky, kr] = craters[ci];
        const cg = c.createRadialGradient(kx, ky, 6, kx, ky, kr);
        cg.addColorStop(0, 'rgba(8, 7, 9, 0.78)');
        cg.addColorStop(0.55, 'rgba(18, 15, 18, 0.42)');
        cg.addColorStop(1, 'rgba(18, 15, 18, 0)');
        c.fillStyle = cg;
        c.beginPath();
        c.arc(kx, ky, kr, 0, TAU);
        c.fill();

        // Трещины, расходящиеся от воронки
        c.strokeStyle = 'rgba(6, 5, 8, 0.88)';
        c.lineWidth = 1.8;
        for (let b = 0; b < 7; b++) {
          const a = (TAU / 7) * b + seededRand(6100 + ci * 17 + b * 5) * 0.5;
          const r1 = kr * (0.4 + seededRand(6200 + ci * 13 + b) * 0.35);
          const r2 = kr * (0.8 + seededRand(6300 + ci * 11 + b) * 0.5);
          c.beginPath();
          c.moveTo(kx, ky);
          c.lineTo(kx + Math.cos(a) * r1, ky + Math.sin(a) * r1);
          c.lineTo(kx + Math.cos(a + 0.22) * r2, ky + Math.sin(a + 0.22) * r2);
          c.stroke();
        }
      }

      // 5. Обломки бетона с торчащей гнутой арматурой
      const debrisSpots = [
        [TILE * 4.5, TILE * 3.8, 7101],
        [w - TILE * 4.6, TILE * 4.0, 7207],
        [TILE * 4.8, h - TILE * 3.9, 7309],
        [w - TILE * 4.5, h - TILE * 4.2, 7411],
        [cx - 210, cy - 190, 7517],
        [cx + 220, cy + 195, 7621],
        [cx + 240, cy - 185, 7727],
        [cx - 235, cy + 185, 7831]
      ];
      for (const [dx, dy, dSeed] of debrisSpots) {
        drawRubbleCluster(c, dx, dy, 7, 34, dSeed, 62);
        // Торчащие стальные прутья арматуры
        c.strokeStyle = '#18161a';
        c.lineWidth = 2.0;
        c.lineCap = 'round';
        for (let r = 0; r < 3; r++) {
          const a = seededRand(dSeed + 40 + r * 9) * TAU;
          const len = 14 + seededRand(dSeed + 80 + r * 7) * 18;
          const ox = dx + (seededRand(dSeed + 120 + r) - 0.5) * 16;
          const oy = dy + (seededRand(dSeed + 160 + r) - 0.5) * 16;
          c.beginPath();
          c.moveTo(ox, oy);
          c.lineTo(ox + Math.cos(a) * len, oy + Math.sin(a) * len);
          c.stroke();
          // Ржавый отблеск на арматуре
          c.strokeStyle = 'rgba(138, 74, 52, 0.55)';
          c.lineWidth = 0.9;
          c.beginPath();
          c.moveTo(ox, oy);
          c.lineTo(ox + Math.cos(a) * len * 0.8, oy + Math.sin(a) * len * 0.8);
          c.stroke();
          c.strokeStyle = '#18161a';
          c.lineWidth = 2.0;
        }
      }

      // 6. Тлеющие угольки и пепел на асфальте
      for (let i = 0; i < 42; i++) {
        const ex = TILE * 2 + seededRand(8100 + i * 19) * (w - TILE * 4);
        const ey = TILE * 2 + seededRand(8500 + i * 23) * (h - TILE * 4);
        const er = 1.6 + seededRand(8900 + i * 7) * 2.6;
        if (i % 4 === 0) {
          const eg = c.createRadialGradient(ex, ey, 0.5, ex, ey, er * 4.5);
          eg.addColorStop(0, 'rgba(255, 134, 56, 0.45)');
          eg.addColorStop(1, 'rgba(255, 68, 28, 0)');
          c.fillStyle = eg;
          c.beginPath();
          c.arc(ex, ey, er * 4.5, 0, TAU);
          c.fill();
          c.fillStyle = '#ffb85c';
        } else {
          c.fillStyle = 'rgba(130, 126, 136, 0.28)';
        }
        c.beginPath();
        c.arc(ex, ey, er, 0, TAU);
        c.fill();
      }
      c.restore();
    }
  }

  // ============================================================================
  // СПЕЦИАЛИЗИРОВАННЫЙ РЕНДЕР ВСЕХ 9 СТИЛЕЙ ПРЕПЯТСТВИЙ (b.style)
  // ============================================================================
  function drawObstacleBlock(c, b, room) {
    const x = b.c * TILE;
    const y = b.r * TILE;
    const bw = (b.w || 1) * TILE;
    const bh = (b.h || 1) * TILE;
    const style = b.style || 'pillar';
    const isCrypt = room.chapterId === 'crypt';
    const isPaladin = room.decorPreset === 'paladin_chapel';
    const isNecro = room.decorPreset === 'necro_dungeon';
    const isShibuya = room.decorPreset === 'shibuya_station';
    const isShinjuku = room.decorPreset === 'shinjuku_ruins';
    const seed = b.c * 17 + b.r * 53 + room.id.length * 13;

    // 1. Падающая объёмная тень на пол
    c.save();
    c.fillStyle = isPaladin ? 'rgba(42, 34, 22, 0.36)' : 'rgba(0, 0, 0, 0.52)';
    c.beginPath();
    c.moveTo(x + bw, y + 6);
    c.lineTo(x + bw + 16, y + 18);
    c.lineTo(x + bw + 16, y + bh + 15);
    c.lineTo(x + 12, y + bh + 15);
    c.lineTo(x, y + bh);
    c.closePath();
    c.fill();
    c.restore();

    c.save();
    if (style === 'bookshelf') {
      // Массивный тёмно-деревянный книжный стеллаж (3×1) с цветными корешками книг сверху
      c.fillStyle = '#4e311d';
      c.fillRect(x, y, bw, bh);
      // Нижняя фронтальная стенка
      c.fillStyle = '#2b190e';
      c.fillRect(x, y + bh - 12, bw, 12);
      // Внутренняя ниша с рядами книг
      c.fillStyle = '#22130b';
      c.fillRect(x + 5, y + 5, bw - 10, bh - 20);
      const bookColors = ['#8c2b2b', '#2e5940', '#2c4673', '#b0823a', '#64326d', '#7b5e46', '#9a472a'];
      let bx = x + 7;
      let idx = 0;
      while (bx < x + bw - 9) {
        if ((bx - x) % 46 < 5 && bx > x + 16) {
          // Деревянная перегородка секции
          c.fillStyle = '#5a3a22';
          c.fillRect(bx, y + 5, 4, bh - 20);
          bx += 5;
          continue;
        }
        const kw = 4 + Math.floor(seededRand(seed + idx * 7) * 4);
        const drawW = Math.min(kw, x + bw - 7 - bx);
        c.fillStyle = bookColors[Math.floor(seededRand(seed + idx * 13) * bookColors.length)];
        c.fillRect(bx, y + 7, drawW, bh - 24);
        c.fillStyle = 'rgba(255, 232, 168, 0.25)';
        c.fillRect(bx + 1, y + 9, Math.max(1, drawW - 2), 2);
        bx += kw + 1;
        idx++;
      }
      // Верхний деревянный бортик и светлая фаска
      c.strokeStyle = '#724c2e';
      c.lineWidth = 2;
      c.strokeRect(x + 2, y + 2, bw - 4, bh - 14);
      c.strokeStyle = '#120a06';
      c.lineWidth = 1.8;
      c.strokeRect(x + 0.9, y + 0.9, bw - 1.8, bh - 1.8);
    } else if (style === 'barrier' && !isShinjuku) {
      // Низкая каменная барьерная стена с угловыми тумбами на концах и сколами
      const horiz = bw >= bh;
      const base = isNecro ? 48 : room.theme.blockBase;
      const r0 = base + (isNecro ? 0 : 4);
      const g0 = base + (isNecro ? -4 : 3);
      const b0 = base + (isNecro ? 12 : 4);
      c.fillStyle = `rgb(${r0}, ${g0}, ${b0})`;
      c.fillRect(x, y, bw, bh);
      // Фронтальная грань
      c.fillStyle = isNecro ? '#181326' : '#222024';
      c.fillRect(x, y + bh - 10, bw, 10);
      // Каменные швы
      c.strokeStyle = 'rgba(8, 7, 10, 0.65)';
      c.lineWidth = 1.4;
      if (horiz) {
        for (let sx = x + TILE; sx < x + bw; sx += TILE) {
          c.beginPath();
          c.moveTo(sx, y);
          c.lineTo(sx, y + bh);
          c.stroke();
        }
      } else {
        for (let sy = y + TILE; sy < y + bh; sy += TILE) {
          c.beginPath();
          c.moveTo(x, sy);
          c.lineTo(x + bw, sy);
          c.stroke();
        }
      }
      // Угловые каменные тумбы на концах барьера
      const cap = 16;
      const drawCap = (cx0, cy0) => {
        c.fillStyle = `rgb(${r0 + 12}, ${g0 + 10}, ${b0 + 10})`;
        c.fillRect(cx0, cy0, cap, cap);
        c.strokeStyle = '#0e0d12';
        c.lineWidth = 1.4;
        c.strokeRect(cx0, cy0, cap, cap);
      };
      if (horiz) {
        drawCap(x + 2, y + 2);
        drawCap(x + bw - cap - 2, y + 2);
      } else {
        drawCap(x + 2, y + 2);
        drawCap(x + 2, y + bh - cap - 10);
      }
      // Фаска и обводка
      c.fillStyle = 'rgba(255, 246, 232, 0.14)';
      c.fillRect(x + 2, y + 2, bw - 4, 2.2);
      c.strokeStyle = '#0b0a0e';
      c.lineWidth = 1.8;
      c.strokeRect(x + 0.9, y + 0.9, bw - 1.8, bh - 1.8);
    } else if (style === 'pedestal') {
      // Центральный каменный постамент 2×2 с 4 угловыми тумбами и трещинами
      const base = room.theme.blockBase + 10;
      const g = c.createLinearGradient(x, y, x + bw, y + bh);
      g.addColorStop(0, `rgb(${base + 14}, ${base + 12}, ${base + 10})`);
      g.addColorStop(1, `rgb(${base - 10}, ${base - 12}, ${base - 12})`);
      c.fillStyle = g;
      c.fillRect(x, y, bw, bh);
      c.fillStyle = '#201e22';
      c.fillRect(x, y + bh - 12, bw, 12);
      c.strokeStyle = 'rgba(18, 16, 20, 0.6)';
      c.lineWidth = 1.5;
      c.strokeRect(x + 10, y + 10, bw - 20, bh - 26);
      // 4 угловые тумбы
      const cap = 18;
      const corners = [
        [x + 2, y + 2],
        [x + bw - cap - 2, y + 2],
        [x + 2, y + bh - cap - 8],
        [x + bw - cap - 2, y + bh - cap - 8]
      ];
      for (const [cx0, cy0] of corners) {
        c.fillStyle = `rgb(${base + 18}, ${base + 16}, ${base + 14})`;
        c.fillRect(cx0, cy0, cap, cap);
        c.strokeStyle = '#111014';
        c.lineWidth = 1.5;
        c.strokeRect(cx0, cy0, cap, cap);
      }
      // Трещина на поверхности
      c.strokeStyle = 'rgba(12, 10, 14, 0.55)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x + bw * 0.28, y + bh * 0.32);
      c.lineTo(x + bw * 0.48, y + bh * 0.44);
      c.lineTo(x + bw * 0.62, y + bh * 0.38);
      c.stroke();
      c.strokeStyle = '#0c0b0f';
      c.lineWidth = 1.8;
      c.strokeRect(x + 0.9, y + 0.9, bw - 1.8, bh - 1.8);
    } else if (style === 'armory_pillar') {
      // Каменная колонна 1×2 + прикреплённая сбоку деревянная оружейная стойка
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 6, true, false, false);
      const rackOnRight = x < room.worldW * 0.5;
      const rx = rackOnRight ? x + bw - 12 : x + 2;
      c.fillStyle = '#4e311d';
      c.strokeStyle = '#140c07';
      c.lineWidth = 1.4;
      c.fillRect(rx, y + 10, 10, bh - 24);
      c.strokeRect(rx, y + 10, 10, bh - 24);
      // Мечи/алебарды/копья в стойке
      for (let i = 0; i < 4; i++) {
        const wy = y + 18 + i * 16;
        c.strokeStyle = '#cfd7e0';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(rx + (rackOnRight ? 3 : 7), wy);
        c.lineTo(rx + (rackOnRight ? 16 : -6), wy - 4);
        c.stroke();
        c.fillStyle = '#c89b4a';
        c.fillRect(rx + 3, wy - 2, 4, 4);
      }
    } else if (style === 'chapel_pillar') {
      // Светло-мраморная колонна 1×2 с золотой окантовкой и золотым знаменем с крестом
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase, true, false, true);
      // Золотая верхняя кайма
      c.strokeStyle = 'rgba(246, 212, 118, 0.85)';
      c.lineWidth = 2;
      c.strokeRect(x + 4, y + 4, bw - 8, bh - 18);
      // Свисающее вниз золотое знамя с крестом
      drawBanner(c, x + bw * 0.5, y + bh - 12, '#c89b3c', 'rgba(255, 246, 206, 0.9)', 'down', true);
    } else if (style === 'altar') {
      // Мраморный алтарь Паладина 2×1 с золотым рельефом и подсвечниками
      const g = c.createLinearGradient(x, y, x, y + bh);
      g.addColorStop(0, '#ded4bc');
      g.addColorStop(0.7, '#c2b69a');
      g.addColorStop(1, '#786c54');
      c.fillStyle = g;
      c.fillRect(x, y, bw, bh);
      c.fillStyle = '#5e533e';
      c.fillRect(x, y + bh - 10, bw, 10);
      // Золотая окантовка и рельеф креста
      c.strokeStyle = '#e6be62';
      c.lineWidth = 2.2;
      c.strokeRect(x + 5, y + 4, bw - 10, bh - 16);
      const acx = x + bw * 0.5;
      const acy = y + (bh - 10) * 0.5;
      c.fillStyle = '#f2cc6c';
      c.fillRect(acx - 2, acy - 10, 4, 20);
      c.fillRect(acx - 9, acy - 2, 18, 4);
      // Маленькие золотые подсвечники по краям
      drawCandelabra(c, x + 14, y + 14);
      drawCandelabra(c, x + bw - 14, y + 14);
      c.strokeStyle = '#3f3626';
      c.lineWidth = 1.8;
      c.strokeRect(x + 0.9, y + 0.9, bw - 1.8, bh - 1.8);
    } else if (style === 'obelisk') {
      // Тёмный рунический обелиск Некроманта 2×2 со светящейся фиолетовой руной
      const ocx = x + bw * 0.5;
      const ocy = y + bh * 0.5;
      // Ступенчатое основание
      c.fillStyle = '#241c32';
      c.fillRect(x, y, bw, bh);
      c.fillStyle = '#140e1e';
      c.fillRect(x, y + bh - 12, bw, 12);
      c.strokeStyle = '#09060e';
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, bw - 2, bh - 2);

      // Внутренняя скошенная стела обелиска
      const pad = 12;
      const og = c.createLinearGradient(x + pad, y + pad, x + bw - pad, y + bh - pad);
      og.addColorStop(0, '#44355e');
      og.addColorStop(0.5, '#2b2040');
      og.addColorStop(1, '#191128');
      c.fillStyle = og;
      c.beginPath();
      c.moveTo(x + pad + 8, y + pad);
      c.lineTo(x + bw - pad - 8, y + pad);
      c.lineTo(x + bw - pad, y + pad + 10);
      c.lineTo(x + bw - pad, y + bh - pad - 10);
      c.lineTo(x + bw - pad - 8, y + bh - pad - 4);
      c.lineTo(x + pad + 8, y + bh - pad - 4);
      c.lineTo(x + pad, y + bh - pad - 10);
      c.lineTo(x + pad, y + pad + 10);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(176, 108, 255, 0.55)';
      c.lineWidth = 1.6;
      c.stroke();

      // Светящаяся фиолетовая руна в центре
      const rg = c.createRadialGradient(ocx, ocy - 4, 2, ocx, ocy - 4, 28);
      rg.addColorStop(0, 'rgba(226, 152, 255, 0.72)');
      rg.addColorStop(0.55, 'rgba(146, 56, 232, 0.28)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(ocx, ocy - 4, 28, 0, TAU);
      c.fill();

      c.strokeStyle = '#e8b6ff';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(ocx, ocy - 18);
      c.lineTo(ocx, ocy + 10);
      c.moveTo(ocx - 10, ocy - 8);
      c.lineTo(ocx, ocy - 16);
      c.lineTo(ocx + 10, ocy - 8);
      c.moveTo(ocx - 9, ocy + 2);
      c.lineTo(ocx + 9, ocy - 4);
      c.stroke();
    } else if (style === 'throne_pillar') {
      // Массивная замковая колонна Тронного зала 2×2 с тяжёлой базой и отблесками огня
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 4, true, false, false);
      // Внутренняя квадратная капитель и тёплый отблеск огня
      c.strokeStyle = 'rgba(222, 162, 92, 0.36)';
      c.lineWidth = 1.8;
      c.strokeRect(x + 12, y + 12, bw - 24, bh - 30);
      const fg = c.createRadialGradient(x + bw * 0.5, y + bh * 0.45, 4, x + bw * 0.5, y + bh * 0.45, bw * 0.65);
      fg.addColorStop(0, 'rgba(255, 164, 72, 0.14)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = fg;
      c.fillRect(x + 4, y + 4, bw - 8, bh - 16);
    } else if (style === 'prison_cell') {
      // Тюремная камера-клетка (3×2) с каменной рамой, решёткой, цепями и костями внутри
      c.fillStyle = '#2d2d32';
      c.fillRect(x, y, bw, bh);
      c.fillStyle = '#18181c';
      c.fillRect(x, y + bh - 10, bw, 10);
      // Глубокий тёмный интерьер камеры
      c.fillStyle = '#0c0c10';
      c.fillRect(x + 7, y + 7, bw - 14, bh - 20);
      // Кости и солома внутри камеры
      c.fillStyle = 'rgba(182, 168, 138, 0.42)';
      c.fillRect(x + 14, y + bh - 28, 18, 5);
      c.fillRect(x + bw - 34, y + 16, 14, 4);
      c.fillStyle = 'rgba(206, 198, 180, 0.56)';
      c.beginPath();
      c.arc(x + 24, y + 22, 4.5, 0, TAU);
      c.fill();
      // Железные прутья решётки сверху
      c.strokeStyle = '#626670';
      c.lineWidth = 2.4;
      for (let gx = x + 14; gx < x + bw - 10; gx += 12) {
        c.beginPath();
        c.moveTo(gx, y + 5);
        c.lineTo(gx, y + bh - 12);
        c.stroke();
      }
      // Поперечные железные стяжки и замок
      c.strokeStyle = '#40444d';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x + 6, y + bh * 0.36);
      c.lineTo(x + bw - 6, y + bh * 0.36);
      c.moveTo(x + 6, y + bh * 0.64);
      c.lineTo(x + bw - 6, y + bh * 0.64);
      c.stroke();
      // Замок-засов
      c.fillStyle = '#807668';
      c.strokeStyle = '#101014';
      c.lineWidth = 1.3;
      c.fillRect(x + bw * 0.5 - 6, y + bh - 18, 12, 9);
      c.strokeRect(x + bw * 0.5 - 6, y + bh - 18, 12, 9);
      // Обводка камеры
      c.strokeStyle = '#0a0a0d';
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    } else if (style === 'iron_cage') {
      // Кованая железная клетка-одиночка (1×2)
      c.fillStyle = '#14151a';
      c.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      // Кости внутри
      c.fillStyle = 'rgba(198, 190, 174, 0.5)';
      c.fillRect(x + 12, y + bh * 0.52, 18, 3);
      c.beginPath();
      c.arc(x + bw * 0.5, y + bh * 0.36, 4.2, 0, TAU);
      c.fill();
      // Прутья клетки
      c.strokeStyle = '#6c727e';
      c.lineWidth = 2.4;
      for (let gx = x + 10; gx < x + bw - 6; gx += 10) {
        c.beginPath();
        c.moveTo(gx, y + 3);
        c.lineTo(gx, y + bh - 5);
        c.stroke();
      }
      for (let gy = y + 16; gy < y + bh - 10; gy += 22) {
        c.beginPath();
        c.moveTo(x + 4, gy);
        c.lineTo(x + bw - 4, gy);
        c.stroke();
      }
      // Кованая рама и заклёпки
      c.strokeStyle = '#484d57';
      c.lineWidth = 3.2;
      c.strokeRect(x + 3, y + 3, bw - 6, bh - 6);
      c.strokeStyle = '#09090d';
      c.lineWidth = 1.6;
      c.strokeRect(x + 0.8, y + 0.8, bw - 1.6, bh - 1.6);
    } else if (style === 'scaffold_pillar') {
      // Столб эшафота: каменный цоколь + дубовый брус + железное кольцо
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 2, false, false, false);
      c.fillStyle = '#4a2e1d';
      c.strokeStyle = '#140c08';
      c.lineWidth = 1.8;
      c.fillRect(x + 8, y + 6, bw - 16, bh - 16);
      c.strokeRect(x + 8, y + 6, bw - 16, bh - 16);
      // Железный обруч и кольцо для цепей
      c.strokeStyle = '#6b6f78';
      c.lineWidth = 2;
      c.strokeRect(x + 11, y + 9, bw - 22, bh - 22);
      c.beginPath();
      c.arc(x + bw * 0.5, y + bh * 0.44, 5, 0, TAU);
      c.stroke();
    } else if (style === 'execution_barrier') {
      // Массивная деревянная колода/барьер с железными обручами и следами крови
      c.fillStyle = '#3c2518';
      c.fillRect(x, y, bw, bh);
      c.fillStyle = '#22140d';
      c.fillRect(x, y + bh - 12, bw, 12);
      // Брёвна
      c.strokeStyle = '#180e09';
      c.lineWidth = 1.6;
      for (let by = y + 16; by < y + bh - 12; by += 16) {
        c.beginPath();
        c.moveTo(x + 3, by);
        c.lineTo(x + bw - 3, by);
        c.stroke();
      }
      // Железные скобы
      c.fillStyle = '#585c66';
      c.fillRect(x + 10, y + 4, 8, bh - 16);
      c.fillRect(x + bw - 18, y + 4, 8, bh - 16);
      // Пятно старой крови
      c.fillStyle = 'rgba(110, 16, 20, 0.55)';
      c.beginPath();
      c.ellipse(x + bw * 0.5, y + bh * 0.44, 16, 10, 0.3, 0, TAU);
      c.fill();
      c.strokeStyle = '#0e0907';
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    } else if (style === 'forge_pillar') {
      // Колонна-дымоход Плавильни с раскалённой решёткой топки
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase - 4, false, false, false);
      // Кованая накладка
      c.fillStyle = '#262326';
      c.strokeStyle = '#0e0c0e';
      c.lineWidth = 1.6;
      c.fillRect(x + 6, y + 6, bw - 12, bh - 18);
      c.strokeRect(x + 6, y + 6, bw - 12, bh - 18);
      // Раскалённая топка внутри
      const fg = c.createLinearGradient(x + 12, y + 10, x + bw - 12, y + bh - 16);
      fg.addColorStop(0, '#c83b12');
      fg.addColorStop(0.5, '#ff9c34');
      fg.addColorStop(1, '#b83210');
      c.fillStyle = fg;
      c.fillRect(x + 12, y + 10, bw - 24, bh - 26);
      // Решётка топки
      c.strokeStyle = '#221e20';
      c.lineWidth = 2.2;
      for (let gx = x + 20; gx < x + bw - 14; gx += 12) {
        c.beginPath();
        c.moveTo(gx, y + 10);
        c.lineTo(gx, y + bh - 16);
        c.stroke();
      }
    } else if (style === 'anvil_block') {
      // Каменный постамент с массивной кузнечной наковальней
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 2, false, false, false);
      const cx = x + bw * 0.5;
      const cy = y + bh * 0.46;
      // Стальная наковальня сверху
      c.fillStyle = '#4f545e';
      c.strokeStyle = '#0e0f14';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(cx - 12, cy - 26);
      c.lineTo(cx + 12, cy - 26);
      c.lineTo(cx + 10, cy + 12);
      c.lineTo(cx, cy + 28);
      c.lineTo(cx - 10, cy + 12);
      c.closePath();
      c.fill();
      c.stroke();
      // Светлый блик металла
      c.fillStyle = 'rgba(255, 210, 150, 0.28)';
      c.fillRect(cx - 7, cy - 22, 5, 30);
    } else if (style === 'crypt_sarcophagus') {
      // Каменный саркофаг Затопленного склепа с резной крышкой и бирюзовой руной
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 4, false, true, false);
      c.fillStyle = '#24313b';
      c.strokeStyle = '#0c1116';
      c.lineWidth = 1.6;
      c.fillRect(x + 7, y + 6, bw - 14, bh - 18);
      c.strokeRect(x + 7, y + 6, bw - 14, bh - 18);
      // Резная крестовина крышки саркофага
      const scx = x + bw * 0.5;
      const scy = y + (bh - 10) * 0.5;
      c.strokeStyle = 'rgba(118, 198, 228, 0.42)';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x + 14, scy);
      c.lineTo(x + bw - 14, scy);
      c.moveTo(scx - 16, y + 10);
      c.lineTo(scx - 16, y + bh - 16);
      c.stroke();
      // Мох на углу саркофага
      c.fillStyle = 'rgba(32, 68, 52, 0.58)';
      c.beginPath();
      c.arc(x + 12, y + 11, 7, 0, TAU);
      c.fill();
    } else if (style === 'crypt_pillar') {
      // Замшелая колонна склепа 1×2 с бирюзовой окантовкой
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 6, true, true, false);
      c.strokeStyle = 'rgba(104, 186, 218, 0.45)';
      c.lineWidth = 1.6;
      c.strokeRect(x + 5, y + 5, bw - 10, bh - 18);
      c.fillStyle = 'rgba(28, 66, 48, 0.52)';
      c.beginPath();
      c.arc(x + bw - 10, y + 14, 8, 0, TAU);
      c.arc(x + 11, y + bh - 22, 6, 0, TAU);
      c.fill();
    } else if (style === 'coliseum_pillar') {
      // Мощная песчано-мраморная колонна Колизея
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 10, true, false, false);
      c.strokeStyle = 'rgba(224, 178, 102, 0.55)';
      c.lineWidth = 1.8;
      c.strokeRect(x + 5, y + 5, bw - 10, bh - 18);
      // Бронзовая накладка в центре
      c.fillStyle = '#8b683c';
      c.beginPath();
      c.arc(x + bw * 0.5, y + (bh - 10) * 0.5, 6, 0, TAU);
      c.fill();
    } else if (style === 'coliseum_barrier') {
      // Низкий гладиаторский каменный барьер с бронзовыми накладками
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 6, false, false, false);
      c.fillStyle = '#755634';
      c.strokeStyle = '#1c140c';
      c.lineWidth = 1.4;
      c.fillRect(x + 8, y + 5, 10, bh - 18);
      c.strokeRect(x + 8, y + 5, 10, bh - 18);
      c.fillRect(x + bw - 18, y + 5, 10, bh - 18);
      c.strokeRect(x + bw - 18, y + 5, 10, bh - 18);
      c.strokeStyle = 'rgba(218, 168, 92, 0.45)';
      c.lineWidth = 1.5;
      c.strokeRect(x + 4, y + 4, bw - 8, bh - 16);
    } else if (isShibuya && style === 'pillar') {
      // Бетонная колонна метро Сибуя с тёмным контуром, 2.5D гранью и полосами разметки станции
      const topG = c.createLinearGradient(x, y, x + bw, y + bh);
      topG.addColorStop(0, '#505c6e');
      topG.addColorStop(0.55, '#3b4554');
      topG.addColorStop(1, '#262d38');
      c.fillStyle = topG;
      c.fillRect(x, y, bw, bh);

      // Фронтальная 2.5D грань
      const frontH = 14;
      c.fillStyle = '#181e28';
      c.fillRect(x, y + bh - frontH, bw, frontH);

      // Станционная цветная полоса линии метро (голубо-жёлтая разметка на колонне)
      c.fillStyle = '#d4a62a';
      c.fillRect(x + 4, y + bh - frontH - 7, bw - 8, 5);
      c.fillStyle = '#38bdf8';
      c.fillRect(x + 4, y + bh - frontH - 12, bw - 8, 3);

      // Внутренние швы облицовочных панелей и светлая фаска
      c.strokeStyle = 'rgba(180, 220, 255, 0.18)';
      c.lineWidth = 1.4;
      c.strokeRect(x + 6, y + 6, bw - 12, bh - frontH - 18);
      c.fillStyle = 'rgba(205, 234, 255, 0.14)';
      c.fillRect(x + 2, y + 2, bw - 4, 2.5);

      // Мелкая трещина от боя
      c.strokeStyle = 'rgba(8, 10, 14, 0.72)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x + 12, y + 14);
      c.lineTo(x + 28, y + 26);
      c.lineTo(x + 22, y + 40);
      c.stroke();

      // Чёткий тёмный лайнарт
      c.strokeStyle = '#090b10';
      c.lineWidth = 2.0;
      c.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    } else if (isShinjuku && style === 'pillar') {
      // Разрушенная железобетонная опора здания в Синдзюку со сколами и торчащей арматурой
      const topG = c.createLinearGradient(x, y, x + bw, y + bh);
      topG.addColorStop(0, '#545058');
      topG.addColorStop(0.55, '#3c3940');
      topG.addColorStop(1, '#252328');
      c.fillStyle = topG;
      c.fillRect(x, y, bw, bh);

      const frontH = 14;
      c.fillStyle = '#17151a';
      c.fillRect(x, y + bh - frontH, bw, frontH);

      // Внутренний выщербленный контур и трещины бетона
      c.strokeStyle = 'rgba(10, 9, 12, 0.78)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x + 14, y + 10);
      c.lineTo(x + bw * 0.48, y + bh * 0.38);
      c.lineTo(x + bw - 14, y + 22);
      c.moveTo(x + bw * 0.48, y + bh * 0.38);
      c.lineTo(x + bw * 0.56, y + bh - frontH - 6);
      c.stroke();

      // Торчащие стальные прутья арматуры на углах опоры
      c.strokeStyle = '#141216';
      c.lineWidth = 2.1;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x + 12, y + 10);
      c.lineTo(x - 6, y - 4);
      c.moveTo(x + bw - 12, y + 14);
      c.lineTo(x + bw + 7, y + 4);
      c.moveTo(x + bw - 14, y + bh - frontH - 8);
      c.lineTo(x + bw + 6, y + bh - frontH + 2);
      c.stroke();

      // Светлая фаска и чёткий тёмный лайнарт
      c.fillStyle = 'rgba(235, 224, 214, 0.14)';
      c.fillRect(x + 2, y + 2, bw - 4, 2.2);
      c.strokeStyle = '#09080c';
      c.lineWidth = 2.0;
      c.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    } else if (isShinjuku && style === 'barrier') {
      // Дорожный бетонный отбойник Синдзюку с потёртой жёлто-чёрной полосой
      const bg = c.createLinearGradient(x, y, x, y + bh);
      bg.addColorStop(0, '#5a575e');
      bg.addColorStop(0.7, '#3d3b42');
      bg.addColorStop(1, '#1c1a20');
      c.fillStyle = bg;
      c.fillRect(x, y, bw, bh);

      // Жёлто-чёрные диагональные полосы дорожного ограждения
      c.save();
      c.beginPath();
      c.rect(x + 5, y + 6, bw - 10, 12);
      c.clip();
      c.fillStyle = '#c89e2c';
      c.fillRect(x + 5, y + 6, bw - 10, 12);
      c.fillStyle = '#18161a';
      for (let sx = x - 12; sx < x + bw + 12; sx += 18) {
        c.beginPath();
        c.moveTo(sx, y + 18);
        c.lineTo(sx + 8, y + 18);
        c.lineTo(sx + 16, y + 6);
        c.lineTo(sx + 8, y + 6);
        c.closePath();
        c.fill();
      }
      c.restore();

      c.strokeStyle = '#0a090d';
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    } else {
      // Стандартная резная каменная колонна ('pillar')
      drawStoneBlock(c, x, y, bw, bh, seed, room.theme.blockBase + 6, true, isCrypt, isPaladin);
    }
    c.restore();
  }

  function renderMapToCanvas(c, roomId) {
    const room = getRoom(roomId);
    const th = room.theme;
    const cols = room.cols;
    const rows = room.rows;
    const w = room.worldW;
    const h = room.worldH;
    const isCrypt = room.chapterId === 'crypt';
    const isPaladin = room.decorPreset === 'paladin_chapel';
    const isNecro = room.decorPreset === 'necro_dungeon';
    const isShibuya = room.decorPreset === 'shibuya_station';
    const isShinjuku = room.decorPreset === 'shinjuku_ruins';

    c.clearRect(0, 0, w, h);

    // 1. Плиты пола с фасками, вариацией тона, трещинами и мраморными прожилками
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * TILE;
        const y = r * TILE;
        const seed = r * 73 + col * 31 + (isCrypt ? 19 : room.chapterId === 'coliseum' ? 41 : 7) + room.id.length * 11;
        const v = seededRand(seed);
        const dv = Math.floor(v * (isPaladin ? 12 : isShibuya ? 7 : isShinjuku ? 8 : 11));

        c.fillStyle = `rgb(${th.floorR + dv}, ${th.floorG + dv}, ${th.floorB + dv})`;
        c.fillRect(x, y, TILE, TILE);

        // Широкая плитка платформы метро Сибуя (швы каждые 2 тайла + холодный блик)
        if (isShibuya) {
          c.strokeStyle = 'rgba(12, 16, 26, 0.45)';
          c.lineWidth = 1.2;
          if (col % 2 === 0) {
            c.beginPath();
            c.moveTo(x + 0.5, y);
            c.lineTo(x + 0.5, y + TILE);
            c.stroke();
          }
          if (r % 2 === 0) {
            c.beginPath();
            c.moveTo(x, y + 0.5);
            c.lineTo(x + TILE, y + 0.5);
            c.stroke();
          }
          c.fillStyle = 'rgba(175, 220, 255, 0.032)';
          c.fillRect(x + 2, y + 2, TILE - 4, 2);
          continue;
        }

        // Тёмный асфальт / тротуарная подложка Синдзюку (без замковых плит)
        if (isShinjuku) {
          if (v > 0.78) {
            c.strokeStyle = 'rgba(10, 9, 12, 0.5)';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(x + 8, y + 10 + v * 16);
            c.lineTo(x + 24, y + 18 + v * 14);
            c.stroke();
          }
          continue;
        }

        // Мраморные прожилки для Часовни Паладина
        if (isPaladin && v > 0.35) {
          c.strokeStyle = 'rgba(164, 152, 128, 0.28)';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x + 4, y + 10 + v * 20);
          c.quadraticCurveTo(x + TILE * 0.5, y + 6 + seededRand(seed + 2) * 32, x + TILE - 4, y + 14 + seededRand(seed + 3) * 26);
          c.stroke();
        }

        // Шов между плитами
        c.strokeStyle = isPaladin
          ? 'rgba(84, 74, 58, 0.36)'
          : isNecro
            ? 'rgba(8, 5, 14, 0.8)'
            : 'rgba(10, 9, 12, 0.74)';
        c.lineWidth = 1.5;
        c.strokeRect(x + 0.75, y + 0.75, TILE - 1.5, TILE - 1.5);

        // Светлая верхняя и левая фаска плиты
        c.fillStyle = isPaladin ? 'rgba(255, 250, 232, 0.16)' : 'rgba(255, 244, 224, 0.045)';
        c.fillRect(x + 2, y + 2, TILE - 4, 2);
        c.fillRect(x + 2, y + 2, 1.8, TILE - 4);

        // Мелкие трещины в камне
        const crackThresh = room.decorPreset === 'castle_passages' ? 0.55 : isPaladin ? 0.92 : 0.72;
        if (v > crackThresh) {
          c.strokeStyle = isPaladin ? 'rgba(92, 82, 66, 0.25)' : 'rgba(9, 9, 11, 0.55)';
          c.lineWidth = 1;
          c.beginPath();
          const cx = x + 10 + seededRand(seed + 1) * 26;
          const cy = y + 8 + seededRand(seed + 2) * 28;
          c.moveTo(cx, cy);
          c.lineTo(cx + (seededRand(seed + 3) - 0.5) * 18, cy + (seededRand(seed + 4) - 0.5) * 18);
          c.lineTo(cx + (seededRand(seed + 5) - 0.5) * 24, cy + (seededRand(seed + 6) - 0.5) * 24);
          c.stroke();
        } else if (v < th.mossChance) {
          c.fillStyle = th.mossColor;
          c.beginPath();
          c.arc(x + 12 + v * 60, y + 14 + v * 50, 7 + v * 20, 0, TAU);
          c.fill();
        }
      }
    }

    // Лужи воды в Затопленном склепе (PvP) — тёмная вода с мягкими бирюзовыми бликами
    if (th.puddles) {
      for (let i = 0; i < 9; i++) {
        const px = TILE * 2.4 + seededRand(310 + i * 13) * (w - TILE * 4.8);
        const py = TILE * 2.4 + seededRand(410 + i * 17) * (h - TILE * 4.8);
        const rx = 26 + seededRand(i) * 30;
        const ry = 15 + seededRand(i + 5) * 18;
        const rot = seededRand(i + 2) * PI;
        c.fillStyle = 'rgba(18, 42, 62, 0.48)';
        c.beginPath();
        c.ellipse(px, py, rx, ry, rot, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(114, 198, 228, 0.22)';
        c.lineWidth = 1.2;
        c.stroke();
        // Водный блик
        c.strokeStyle = 'rgba(176, 232, 250, 0.24)';
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(px - rx * 0.2, py - ry * 0.2, rx * 0.42, ry * 0.24, rot, 0, PI);
        c.stroke();
      }
    }

    // Декор пола (ковры, ступени алтаря, трон, обломки, кости, клетки, люстры и т.д.)
    drawFloorProps(c, room);

    // 2. Центральная разметка арены и центральная решётка
    c.save();
    c.translate(w / 2, h / 2);
    const outerR = room.isBossArena ? 248 : th.arenaSandRings ? 236 : 174;
    const outerR2 = outerR + 14;

    if ((room.chapterId !== 'castle' || room.isBossArena || isPaladin || isNecro) && !room.isLargeJjkArena) {
      c.strokeStyle = th.centerRing;
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(0, 0, outerR, 0, TAU);
      c.stroke();

      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(0, 0, outerR2, 0, TAU);
      c.stroke();

      for (let k = 0; k < 8; k++) {
        const a = (TAU / 8) * k;
        c.beginPath();
        c.moveTo(Math.cos(a) * (outerR - 7), Math.sin(a) * (outerR - 7));
        c.lineTo(Math.cos(a) * (outerR2 + 5), Math.sin(a) * (outerR2 + 5));
        c.stroke();
      }
    }

    if (room.hasCenterGrate) {
      if (room.decorPreset === 'castle_armory' || room.decorPreset === 'castle_foundry') {
        drawFloorGrate(c, 0, 0, 44, true, true);
      } else if (room.isBossArena) {
        drawFloorGrate(c, 0, 0, 46, true, false);
      } else if (room.decorPreset === 'crypt') {
        drawFloorGrate(c, 0, 0, 36, true, false);
      } else {
        drawFloorGrate(c, 0, 0, 32, false, false);
      }
    }
    c.restore();

    // 3. Декали старой крови
    for (let i = 0; i < th.bloodDrops; i++) {
      const bx = TILE * 2 + seededRand(100 + i * 7) * (w - TILE * 4);
      const by = TILE * 2 + seededRand(200 + i * 11) * (h - TILE * 4);
      c.fillStyle = `rgba(68, 14, 16, ${th.bloodAlpha})`;
      c.beginPath();
      c.ellipse(bx, by, 9 + seededRand(i) * 12, 5 + seededRand(i + 9) * 8, seededRand(i + 3) * PI, 0, TAU);
      c.fill();
    }

    // 4. Глубокие тени от всех стен (ambient occlusion по периметру)
    const wallShadow = 28;
    const shadowAlpha = isPaladin ? 0.36 : 0.72;
    let grad = c.createLinearGradient(0, TILE, 0, TILE + wallShadow);
    grad.addColorStop(0, `rgba(0,0,0,${shadowAlpha})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(TILE, TILE, w - TILE * 2, wallShadow);

    grad = c.createLinearGradient(TILE, 0, TILE + wallShadow, 0);
    grad.addColorStop(0, `rgba(0,0,0,${shadowAlpha * 0.76})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(TILE, TILE, wallShadow, h - TILE * 2);

    grad = c.createLinearGradient(w - TILE, 0, w - TILE - 18, 0);
    grad.addColorStop(0, `rgba(0,0,0,${shadowAlpha * 0.58})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(w - TILE - 18, TILE, 18, h - TILE * 2);

    grad = c.createLinearGradient(0, h - TILE, 0, h - TILE - 18);
    grad.addColorStop(0, `rgba(0,0,0,${shadowAlpha * 0.62})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(TILE, h - TILE - 18, w - TILE * 2, 18);

    // 5. Периметр стен (зубчатый dark-fantasy стиль для всех арен)
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const isWall = r === 0 || r === rows - 1 || col === 0 || col === cols - 1;
        if (!isWall) continue;
        drawCastleWallTile(c, col, r, cols, rows, room);
      }
    }

    // Настенный декор (витражи, факелы, решётки, арки, полки, знамёна)
    drawCastleWallDecor(c, room);

    // Нижняя арка входа (для замка/склепа/колизея; на JJK-аренах урбанистический периметр без замковой решётки)
    const door = getDoorwayInfo(room);
    if (room.chapterId === 'castle') {
      const bars = room.decorPreset === 'castle_bastion' || room.decorPreset === 'castle_armory' || room.decorPreset === 'castle_prison';
      drawArchedPassage(c, door.cx, h - TILE * 0.5, door.w - 16, TILE - 6, 'bottom', bars, isPaladin);
    } else if (!room.isLargeJjkArena) {
      drawArchedPassage(c, door.cx, h - TILE * 0.5, door.w - 16, TILE - 6, 'bottom', true, false);
    }

    // 6. Специализированные препятствия (колонны, стеллажи, барьеры, постамент, алтарь, обелиск и др.)
    for (const b of room.blocks) {
      drawObstacleBlock(c, b, room);
    }
  }

  window.MapCatalog = {
    TILE,
    MAP_ORDER: PVP_MAP_ORDER,
    PVP_MAP_ORDER,
    MAPS,
    ROOMS,
    CASTLE_SUBROOMS,
    CASTLE_MINIBOSS_ROOMS,
    getMap,
    getRoom,
    buildChapterDeck,
    pickMiniBossRoomId,
    getBossRoomId,
    getDoorwayInfo,
    pickRandomMapId: pickRandomPvpMapId,
    pickRandomPvpMapId,
    buildObstaclesForMap,
    renderMapToCanvas
  };
})();
