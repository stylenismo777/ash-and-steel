(() => {
  'use strict';

  // ============================================================================
  // ГЛАВА II — «ДРЕВНИЙ ЛЕС СТИХИЙ» (КАТАЛОГ И РЕГИСТРАЦИЯ 11 КАРТ)
  // Подключается сразу после maps.js (и после maps_ch2_forest.js / maps_ch2_bosses.js).
  // ============================================================================
  const MC = window.MapCatalog;
  if (!MC) return;

  const TILE = MC.TILE || 48;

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

  function makePillar(c, r, w, h, visualKind) {
    return {
      c,
      r,
      w,
      h,
      kind: 'pillar',
      visualKind,
      style: visualKind
    };
  }

  function makeCornerLights(cols, rows, kind = 'campfire') {
    const w = cols * TILE;
    const h = rows * TILE;
    return [
      { x: TILE * 2.15, y: TILE * 2.15, kind },
      { x: w - TILE * 2.15, y: TILE * 2.15, kind },
      { x: TILE * 2.15, y: h - TILE * 2.15, kind },
      { x: w - TILE * 2.15, y: h - TILE * 2.15, kind }
    ];
  }

  const CH2_CHAPTER_ID = 'ch2_forest';

  const CH2_SUBROOMS = [
    'forest_glade',
    'forest_goblin_camp',
    'forest_druid_ruins',
    'forest_swamp',
    'forest_wolf_gorge',
    'forest_sacred_meadow'
  ];

  const CH2_MINIBOSS_ROOMS = [
    'forest_spirit_fire',
    'forest_spirit_water',
    'forest_spirit_earth',
    'forest_spirit_wind'
  ];

  const CH2_BOSS_ROOM = 'forest_world_tree';

  const CH2_ALL_ROOMS = [...CH2_SUBROOMS, ...CH2_MINIBOSS_ROOMS, CH2_BOSS_ROOM];

  // ============================================================================
  // ОПИСАНИЕ ВСЕХ 11 КАРТ ГЛАВЫ II
  // ============================================================================
  const CH2_ROOMS = {
    // 1. Сумеречная Опушка (30×20, средняя, forest)
    forest_glade: {
      id: 'forest_glade',
      chapterId: CH2_CHAPTER_ID,
      kind: 'normal',
      surfaceKind: 'forest',
      name: 'Сумеречная Опушка',
      shortDesc: 'Средняя лесная поляна со старыми дубами и мшистыми пнями',
      cols: 30,
      rows: 20,
      tile: TILE,
      decorPreset: 'forest_glade',
      theme: {
        surfaceKind: 'forest',
        floorR: 33,
        floorG: 48,
        floorB: 32,
        wallBase: 26,
        blockBase: 36,
        wallColor: '#162618',
        wallBorder: '#0b140d',
        groutColor: 'rgba(14, 24, 14, 0.25)',
        mossChance: 0.24,
        mossColor: 'rgba(54, 96, 46, 0.34)',
        bloodDrops: 2,
        bloodAlpha: 0.16,
        centerRing: 'rgba(136, 188, 118, 0.26)',
        brazierGlowInner: '246, 174, 78',
        brazierGlowMid: '188, 102, 34',
        flameOuter: '#c85b22',
        flameInner: '#ffe08a',
        sparkA: '#f2aa4e',
        sparkB: '#ffe294'
      },
      pillars: [
        makePillar(6, 4, 1, 1, 'tree'),
        makePillar(23, 4, 1, 1, 'tree'),
        makePillar(5, 13, 1, 1, 'stump'),
        makePillar(24, 13, 1, 1, 'stump'),
        makePillar(14, 6, 2, 1, 'boulder'),
        makePillar(10, 14, 1, 1, 'tree'),
        makePillar(19, 14, 1, 1, 'tree')
      ],
      braziers: [
        ...makeCornerLights(30, 20, 'campfire'),
        { x: 15 * TILE, y: TILE * 2.2, kind: 'campfire' }
      ]
    },

    // 2. Гоблинская Застава (26×18, компактная, dirt)
    forest_goblin_camp: {
      id: 'forest_goblin_camp',
      chapterId: CH2_CHAPTER_ID,
      kind: 'normal',
      surfaceKind: 'dirt',
      name: 'Гоблинская Застава',
      shortDesc: 'Компактный лагерь среди частоколов, тотемов и костров',
      cols: 26,
      rows: 18,
      tile: TILE,
      decorPreset: 'forest_goblin_camp',
      theme: {
        surfaceKind: 'dirt',
        floorR: 54,
        floorG: 43,
        floorB: 31,
        wallBase: 44,
        blockBase: 52,
        wallColor: '#291c12',
        wallBorder: '#140d08',
        groutColor: 'rgba(22, 14, 9, 0.28)',
        mossChance: 0.08,
        mossColor: 'rgba(58, 72, 34, 0.26)',
        bloodDrops: 5,
        bloodAlpha: 0.22,
        centerRing: 'rgba(208, 128, 62, 0.28)',
        brazierGlowInner: '255, 148, 56',
        brazierGlowMid: '198, 74, 24',
        flameOuter: '#cf421b',
        flameInner: '#ffd46e',
        sparkA: '#ff8a3d',
        sparkB: '#ffd97a'
      },
      pillars: [
        makePillar(5, 4, 1, 1, 'totem'),
        makePillar(20, 4, 1, 1, 'totem'),
        makePillar(6, 12, 1, 1, 'stump'),
        makePillar(19, 12, 1, 1, 'stump'),
        makePillar(10, 7, 1, 1, 'totem'),
        makePillar(15, 7, 1, 1, 'totem')
      ],
      braziers: [
        ...makeCornerLights(26, 18, 'campfire'),
        { x: 13 * TILE, y: 9 * TILE, kind: 'campfire' }
      ]
    },

    // 3. Руины Друидов (33×22, просторная, stone)
    forest_druid_ruins: {
      id: 'forest_druid_ruins',
      chapterId: CH2_CHAPTER_ID,
      kind: 'normal',
      surfaceKind: 'stone',
      name: 'Руины Друидов',
      shortDesc: 'Просторное древнее капище с рунными менгирами и каменными плитами',
      cols: 33,
      rows: 22,
      tile: TILE,
      decorPreset: 'forest_druid_ruins',
      theme: {
        surfaceKind: 'stone',
        floorR: 43,
        floorG: 50,
        floorB: 46,
        wallBase: 40,
        blockBase: 54,
        wallColor: '#1f2824',
        wallBorder: '#0e1411',
        groutColor: 'rgba(12, 18, 15, 0.44)',
        mossChance: 0.2,
        mossColor: 'rgba(52, 108, 72, 0.34)',
        bloodDrops: 2,
        bloodAlpha: 0.14,
        centerRing: 'rgba(118, 224, 178, 0.3)',
        brazierGlowInner: '122, 238, 188',
        brazierGlowMid: '52, 158, 118',
        flameOuter: '#2d9e76',
        flameInner: '#c8ffea',
        sparkA: '#72ebc0',
        sparkB: '#d6fff0'
      },
      pillars: [
        makePillar(6, 5, 1, 1, 'menhir'),
        makePillar(26, 5, 1, 1, 'menhir'),
        makePillar(6, 16, 1, 1, 'menhir'),
        makePillar(26, 16, 1, 1, 'menhir'),
        makePillar(15, 5, 2, 1, 'obelisk'),
        makePillar(11, 11, 1, 1, 'menhir'),
        makePillar(21, 11, 1, 1, 'menhir')
      ],
      braziers: [
        ...makeCornerLights(33, 22, 'crystal'),
        { x: 16.5 * TILE, y: 11 * TILE, kind: 'altar' }
      ]
    },

    // 4. Туманная Топь (31×21, средняя, swamp)
    forest_swamp: {
      id: 'forest_swamp',
      chapterId: CH2_CHAPTER_ID,
      kind: 'normal',
      surfaceKind: 'swamp',
      name: 'Туманная Топь',
      shortDesc: 'Вязкое болото с корягами, замшелыми деревьями и гнилостными огоньками',
      cols: 31,
      rows: 21,
      tile: TILE,
      decorPreset: 'forest_swamp',
      theme: {
        surfaceKind: 'swamp',
        floorR: 28,
        floorG: 42,
        floorB: 34,
        wallBase: 24,
        blockBase: 34,
        wallColor: '#122119',
        wallBorder: '#08100c',
        groutColor: 'rgba(10, 20, 15, 0.3)',
        mossChance: 0.32,
        mossColor: 'rgba(48, 110, 68, 0.38)',
        bloodDrops: 1,
        bloodAlpha: 0.14,
        centerRing: 'rgba(110, 198, 128, 0.24)',
        brazierGlowInner: '142, 232, 118',
        brazierGlowMid: '64, 148, 56',
        flameOuter: '#429e38',
        flameInner: '#d8ff9e',
        sparkA: '#8be673',
        sparkB: '#dcffab',
        puddles: true
      },
      pillars: [
        makePillar(5, 5, 1, 1, 'tree'),
        makePillar(25, 5, 1, 1, 'tree'),
        makePillar(6, 15, 1, 1, 'tree'),
        makePillar(24, 15, 1, 1, 'tree'),
        makePillar(10, 12, 1, 1, 'stump'),
        makePillar(20, 12, 1, 1, 'stump'),
        makePillar(15, 5, 1, 1, 'boulder')
      ],
      braziers: [
        ...makeCornerLights(31, 21, 'crystal'),
        { x: 15.5 * TILE, y: TILE * 2.2, kind: 'crystal' }
      ]
    },

    // 5. Волчье Ущелье (34×19, вытянутая, stone)
    forest_wolf_gorge: {
      id: 'forest_wolf_gorge',
      chapterId: CH2_CHAPTER_ID,
      kind: 'normal',
      surfaceKind: 'stone',
      name: 'Волчье Ущелье',
      shortDesc: 'Вытянутое скалистое ущелье с валунами и узкими флангами',
      cols: 34,
      rows: 19,
      tile: TILE,
      decorPreset: 'forest_wolf_gorge',
      theme: {
        surfaceKind: 'stone',
        floorR: 46,
        floorG: 47,
        floorB: 49,
        wallBase: 44,
        blockBase: 58,
        wallColor: '#23262a',
        wallBorder: '#101215',
        groutColor: 'rgba(14, 16, 20, 0.42)',
        mossChance: 0.12,
        mossColor: 'rgba(54, 78, 56, 0.28)',
        bloodDrops: 4,
        bloodAlpha: 0.2,
        centerRing: 'rgba(156, 174, 192, 0.24)',
        brazierGlowInner: '234, 162, 86',
        brazierGlowMid: '176, 94, 42',
        flameOuter: '#b85424',
        flameInner: '#ffde98',
        sparkA: '#eba052',
        sparkB: '#ffe2a6'
      },
      pillars: [
        makePillar(6, 4, 2, 1, 'boulder'),
        makePillar(26, 4, 2, 1, 'boulder'),
        makePillar(7, 13, 2, 1, 'boulder'),
        makePillar(25, 13, 2, 1, 'boulder'),
        makePillar(16, 6, 1, 2, 'tree'),
        makePillar(12, 12, 1, 1, 'boulder'),
        makePillar(21, 12, 1, 1, 'boulder')
      ],
      braziers: [
        ...makeCornerLights(34, 19, 'campfire'),
        { x: 17 * TILE, y: TILE * 2.1, kind: 'campfire' },
        { x: 17 * TILE, y: 19 * TILE - TILE * 2.1, kind: 'campfire' }
      ]
    },

    // 6. Священная Поляна (36×24, большая, forest)
    forest_sacred_meadow: {
      id: 'forest_sacred_meadow',
      chapterId: CH2_CHAPTER_ID,
      kind: 'normal',
      surfaceKind: 'forest',
      name: 'Священная Поляна',
      shortDesc: 'Просторная солнечная поляна с вековыми деревьями и древними менгирами',
      cols: 36,
      rows: 24,
      tile: TILE,
      decorPreset: 'forest_sacred_meadow',
      theme: {
        surfaceKind: 'forest',
        floorR: 38,
        floorG: 56,
        floorB: 36,
        wallBase: 30,
        blockBase: 42,
        wallColor: '#1a2e1b',
        wallBorder: '#0c180e',
        groutColor: 'rgba(18, 30, 16, 0.22)',
        mossChance: 0.26,
        mossColor: 'rgba(72, 126, 58, 0.34)',
        bloodDrops: 1,
        bloodAlpha: 0.12,
        centerRing: 'rgba(222, 206, 126, 0.3)',
        brazierGlowInner: '248, 224, 128',
        brazierGlowMid: '188, 162, 66',
        flameOuter: '#c4a234',
        flameInner: '#fff7c4',
        sparkA: '#f5dc78',
        sparkB: '#fff9d6'
      },
      pillars: [
        makePillar(6, 5, 1, 1, 'tree'),
        makePillar(29, 5, 1, 1, 'tree'),
        makePillar(6, 18, 1, 1, 'tree'),
        makePillar(29, 18, 1, 1, 'tree'),
        makePillar(13, 8, 1, 1, 'menhir'),
        makePillar(22, 8, 1, 1, 'menhir'),
        makePillar(13, 15, 1, 1, 'menhir'),
        makePillar(22, 15, 1, 1, 'menhir')
      ],
      braziers: [
        ...makeCornerLights(36, 24, 'altar'),
        { x: 18 * TILE, y: TILE * 2.3, kind: 'crystal' },
        { x: 18 * TILE, y: 24 * TILE - TILE * 2.3, kind: 'crystal' }
      ]
    },

    // ========================================================================
    // 4 АРЕНЫ МИНИ-БОССОВ — ДУХОВ СТИХИЙ (5-Я КОМНАТА ГЛАВЫ II)
    // ========================================================================

    // 7. Горнило Лесного Огня (32×21, fire, ash)
    forest_spirit_fire: {
      id: 'forest_spirit_fire',
      chapterId: CH2_CHAPTER_ID,
      kind: 'miniboss',
      element: 'fire',
      isMiniBossArena: true,
      miniBossVariant: 'spirit_fire',
      surfaceKind: 'ash',
      name: 'Горнило Лесного Огня',
      shortDesc: 'Выжженная просека Духа Огня с обсидиановыми обелисками и тлеющими трещинами',
      cols: 32,
      rows: 21,
      tile: TILE,
      decorPreset: 'forest_spirit_fire',
      theme: {
        surfaceKind: 'ash',
        floorR: 46,
        floorG: 30,
        floorB: 26,
        wallBase: 38,
        blockBase: 48,
        wallColor: '#261412',
        wallBorder: '#120807',
        groutColor: 'rgba(18, 8, 6, 0.56)',
        mossChance: 0.0,
        mossColor: 'rgba(44, 24, 18, 0.25)',
        bloodDrops: 2,
        bloodAlpha: 0.16,
        centerRing: 'rgba(255, 116, 46, 0.38)',
        brazierGlowInner: '255, 134, 48',
        brazierGlowMid: '214, 58, 22',
        flameOuter: '#d93816',
        flameInner: '#ffe082',
        sparkA: '#ff7d38',
        sparkB: '#ffe28a'
      },
      pillars: [
        makePillar(6, 5, 1, 1, 'obelisk'),
        makePillar(25, 5, 1, 1, 'obelisk'),
        makePillar(6, 15, 1, 1, 'obelisk'),
        makePillar(25, 15, 1, 1, 'obelisk'),
        makePillar(11, 10, 1, 1, 'obelisk'),
        makePillar(20, 10, 1, 1, 'obelisk')
      ],
      braziers: [
        ...makeCornerLights(32, 21, 'campfire'),
        { x: 16 * TILE, y: TILE * 2.1, kind: 'altar' },
        { x: 16 * TILE, y: 21 * TILE - TILE * 2.1, kind: 'altar' }
      ]
    },

    // 8. Озеро Тихих Вод (32×21, water, marble)
    forest_spirit_water: {
      id: 'forest_spirit_water',
      chapterId: CH2_CHAPTER_ID,
      kind: 'miniboss',
      element: 'water',
      isMiniBossArena: true,
      miniBossVariant: 'spirit_water',
      surfaceKind: 'marble',
      name: 'Озеро Тихих Вод',
      shortDesc: 'Светлое святилище Духа Воды среди зеркальной глади и хрустальных колонн',
      cols: 32,
      rows: 21,
      tile: TILE,
      decorPreset: 'forest_spirit_water',
      theme: {
        surfaceKind: 'marble',
        floorR: 72,
        floorG: 94,
        floorB: 104,
        wallBase: 58,
        blockBase: 76,
        wallColor: '#1c333f',
        wallBorder: '#0d1b24',
        groutColor: 'rgba(32, 58, 72, 0.36)',
        mossChance: 0.04,
        mossColor: 'rgba(54, 118, 114, 0.24)',
        bloodDrops: 0,
        bloodAlpha: 0.08,
        centerRing: 'rgba(136, 224, 255, 0.42)',
        brazierGlowInner: '132, 228, 255',
        brazierGlowMid: '56, 152, 214',
        flameOuter: '#2d8ac8',
        flameInner: '#d8f8ff',
        sparkA: '#7ad8ff',
        sparkB: '#e0f9ff',
        puddles: true
      },
      pillars: [
        makePillar(6, 5, 1, 1, 'menhir'),
        makePillar(25, 5, 1, 1, 'menhir'),
        makePillar(6, 15, 1, 1, 'menhir'),
        makePillar(25, 15, 1, 1, 'menhir'),
        makePillar(11, 10, 1, 1, 'menhir'),
        makePillar(20, 10, 1, 1, 'menhir')
      ],
      braziers: [
        ...makeCornerLights(32, 21, 'crystal'),
        { x: 16 * TILE, y: TILE * 2.1, kind: 'crystal' },
        { x: 16 * TILE, y: 21 * TILE - TILE * 2.1, kind: 'crystal' }
      ]
    },

    // 9. Каменный Кряж (30×21, earth, stone)
    forest_spirit_earth: {
      id: 'forest_spirit_earth',
      chapterId: CH2_CHAPTER_ID,
      kind: 'miniboss',
      element: 'earth',
      isMiniBossArena: true,
      miniBossVariant: 'spirit_earth',
      surfaceKind: 'stone',
      name: 'Каменный Кряж',
      shortDesc: 'Монументальное плато Духа Земли с массивными глыбами и рунами',
      cols: 30,
      rows: 21,
      tile: TILE,
      decorPreset: 'forest_spirit_earth',
      theme: {
        surfaceKind: 'stone',
        floorR: 54,
        floorG: 49,
        floorB: 42,
        wallBase: 48,
        blockBase: 64,
        wallColor: '#2a2620',
        wallBorder: '#14110e',
        groutColor: 'rgba(18, 15, 12, 0.5)',
        mossChance: 0.1,
        mossColor: 'rgba(72, 92, 52, 0.28)',
        bloodDrops: 2,
        bloodAlpha: 0.16,
        centerRing: 'rgba(218, 178, 98, 0.36)',
        brazierGlowInner: '234, 192, 102',
        brazierGlowMid: '164, 118, 48',
        flameOuter: '#a67628',
        flameInner: '#ffebb0',
        sparkA: '#e0b45c',
        sparkB: '#fff0be'
      },
      pillars: [
        makePillar(5, 5, 2, 1, 'boulder'),
        makePillar(23, 5, 2, 1, 'boulder'),
        makePillar(5, 15, 2, 1, 'boulder'),
        makePillar(23, 15, 2, 1, 'boulder'),
        makePillar(14, 4, 2, 1, 'boulder'),
        makePillar(14, 16, 2, 1, 'boulder')
      ],
      braziers: [
        ...makeCornerLights(30, 21, 'altar'),
        { x: 15 * TILE, y: TILE * 2.1, kind: 'altar' }
      ]
    },

    // 10. Вершина Ветров (34×22, wind, stone)
    forest_spirit_wind: {
      id: 'forest_spirit_wind',
      chapterId: CH2_CHAPTER_ID,
      kind: 'miniboss',
      element: 'wind',
      isMiniBossArena: true,
      miniBossVariant: 'spirit_wind',
      surfaceKind: 'stone',
      name: 'Вершина Ветров',
      shortDesc: 'Высокогорное плато Духа Ветра, овеваемое бирюзовыми потоками',
      cols: 34,
      rows: 22,
      tile: TILE,
      decorPreset: 'forest_spirit_wind',
      theme: {
        surfaceKind: 'stone',
        floorR: 56,
        floorG: 64,
        floorB: 68,
        wallBase: 52,
        blockBase: 68,
        wallColor: '#242d33',
        wallBorder: '#11161a',
        groutColor: 'rgba(18, 26, 30, 0.36)',
        mossChance: 0.05,
        mossColor: 'rgba(78, 134, 118, 0.24)',
        bloodDrops: 0,
        bloodAlpha: 0.1,
        centerRing: 'rgba(178, 244, 224, 0.38)',
        brazierGlowInner: '176, 248, 228',
        brazierGlowMid: '84, 184, 168',
        flameOuter: '#42a898',
        flameInner: '#e4fff8',
        sparkA: '#9af0dc',
        sparkB: '#ecfffa'
      },
      pillars: [
        makePillar(6, 5, 1, 1, 'obelisk'),
        makePillar(27, 5, 1, 1, 'obelisk'),
        makePillar(6, 16, 1, 1, 'obelisk'),
        makePillar(27, 16, 1, 1, 'obelisk'),
        makePillar(12, 10, 1, 1, 'obelisk'),
        makePillar(21, 10, 1, 1, 'obelisk')
      ],
      braziers: [
        ...makeCornerLights(34, 22, 'crystal'),
        { x: TILE * 2.2, y: 11 * TILE, kind: 'crystal' },
        { x: 34 * TILE - TILE * 2.2, y: 11 * TILE, kind: 'crystal' }
      ]
    },

    // ========================================================================
    // ФИНАЛЬНАЯ 10-Я АРЕНА ГЛАВЫ II
    // ========================================================================

    // 11. Сердце Мирового Древа (36×24, boss, forest)
    forest_world_tree: {
      id: 'forest_world_tree',
      chapterId: CH2_CHAPTER_ID,
      kind: 'boss',
      element: 'world_tree',
      isBossArena: true,
      surfaceKind: 'forest',
      name: 'Сердце Мирового Древа',
      shortDesc: 'Величественное святилище у корней Мирового Древа с золотыми рунами жизни',
      cols: 36,
      rows: 24,
      tile: TILE,
      decorPreset: 'forest_world_tree',
      theme: {
        surfaceKind: 'forest',
        floorR: 34,
        floorG: 50,
        floorB: 35,
        wallBase: 32,
        blockBase: 46,
        wallColor: '#1b2618',
        wallBorder: '#0b120a',
        groutColor: 'rgba(16, 26, 14, 0.3)',
        mossChance: 0.24,
        mossColor: 'rgba(78, 134, 62, 0.34)',
        bloodDrops: 0,
        bloodAlpha: 0.1,
        centerRing: 'rgba(246, 212, 112, 0.42)',
        brazierGlowInner: '255, 224, 118',
        brazierGlowMid: '196, 148, 48',
        flameOuter: '#cf9624',
        flameInner: '#fff7c4',
        sparkA: '#ffd872',
        sparkB: '#fff9d4'
      },
      pillars: [
        makePillar(7, 5, 2, 1, 'tree'),
        makePillar(27, 5, 2, 1, 'tree'),
        makePillar(7, 18, 2, 1, 'tree'),
        makePillar(27, 18, 2, 1, 'tree'),
        makePillar(17, 4, 2, 1, 'obelisk')
      ],
      braziers: [
        ...makeCornerLights(36, 24, 'altar'),
        { x: 12 * TILE, y: TILE * 2.2, kind: 'crystal' },
        { x: 24 * TILE, y: TILE * 2.2, kind: 'crystal' },
        { x: 12 * TILE, y: 24 * TILE - TILE * 2.2, kind: 'crystal' },
        { x: 24 * TILE, y: 24 * TILE - TILE * 2.2, kind: 'crystal' }
      ]
    }
  };

  // Приводим blocks <-> pillars к единому массиву и регистрируем все 11 карт в MapCatalog.ROOMS
  for (const id of CH2_ALL_ROOMS) {
    const room = CH2_ROOMS[id];
    room.blocks = room.pillars;
    MC.ROOMS[id] = room;
  }

  // Реестр глав PvE
  MC.CHAPTERS = {
    castle: {
      id: 'castle',
      numeral: 'I',
      title: 'Глава I: Цитадель Пепла',
      shortTitle: 'Цитадель Пепла',
      subtitle: 'ЭТАП I: ЦИТАДЕЛЬ ПЕПЛА',
      desc: 'Каменные залы древней цитадели, Паладин Света, Некромант и Железный Колосс.',
      subrooms: MC.CASTLE_SUBROOMS || [],
      minibossRooms: MC.CASTLE_MINIBOSS_ROOMS || [],
      bossRoom: 'castle_boss'
    },
    ch2_forest: {
      id: CH2_CHAPTER_ID,
      numeral: 'II',
      title: 'Глава II: Древний Лес',
      shortTitle: 'Древний Лес Стихий',
      subtitle: 'ЭТАП II: ДРЕВНИЙ ЛЕС СТИХИЙ',
      desc: '6 лесных арен с ловушками и бочками, 4 арены Духов Стихий и Сердце Мирового Древа.',
      subrooms: CH2_SUBROOMS,
      minibossRooms: CH2_MINIBOSS_ROOMS,
      bossRoom: CH2_BOSS_ROOM
    }
  };
  MC.CHAPTER_ORDER = ['castle', CH2_CHAPTER_ID];
  MC.CH2_SUBROOMS = CH2_SUBROOMS;
  MC.CH2_MINIBOSS_ROOMS = CH2_MINIBOSS_ROOMS;
  MC.CH2_BOSS_ROOM = CH2_BOSS_ROOM;
  MC.CH2_ALL_ROOMS = CH2_ALL_ROOMS;

  // Оборачиваем методы MapCatalog с поддержкой Главы II (не ломая Главу I и PvP)
  const origBuildObstaclesForMap = MC.buildObstaclesForMap;
  const origRenderMapToCanvas = MC.renderMapToCanvas;
  const origBuildChapterDeck = MC.buildChapterDeck;
  const origPickMiniBossRoomId = MC.pickMiniBossRoomId;
  const origGetBossRoomId = MC.getBossRoomId;

  MC.buildObstaclesForMap = function buildObstaclesForMapWithCh2(roomId) {
    const room = MC.getRoom(roomId);
    if (!room || room.chapterId !== CH2_CHAPTER_ID) {
      return origBuildObstaclesForMap(roomId);
    }
    const w = room.worldW;
    const h = room.worldH;
    const obs = [
      { x: 0, y: 0, w, h: TILE, kind: 'wall' },
      { x: 0, y: h - TILE, w, h: TILE, kind: 'wall' },
      { x: 0, y: TILE, w: TILE, h: h - TILE * 2, kind: 'wall' },
      { x: w - TILE, y: TILE, w: TILE, h: h - TILE * 2, kind: 'wall' }
    ];
    const list = room.pillars || room.blocks || [];
    for (const b of list) {
      obs.push({
        x: b.c * TILE,
        y: b.r * TILE,
        w: (b.w || 1) * TILE,
        h: (b.h || 1) * TILE,
        kind: b.kind || 'pillar',
        style: b.style || b.visualKind || 'tree',
        visualKind: b.visualKind || b.style || 'tree'
      });
    }
    return obs;
  };

  MC.renderMapToCanvas = function renderMapToCanvasWithCh2(ctx, mapId) {
    const room = MC.getRoom(mapId);
    if (room && room.chapterId === CH2_CHAPTER_ID) {
      if (room.kind === 'normal') {
        if (window.Ch2ForestRenderer && typeof window.Ch2ForestRenderer.renderMap === 'function') {
          window.Ch2ForestRenderer.renderMap(ctx, room);
          return;
        }
      } else {
        if (window.Ch2BossMapsRenderer && typeof window.Ch2BossMapsRenderer.renderMap === 'function') {
          window.Ch2BossMapsRenderer.renderMap(ctx, room);
          return;
        }
      }
    }
    origRenderMapToCanvas(ctx, mapId);
  };

  MC.buildChapterDeck = function buildChapterDeckWithCh2(avoidFirstId = null, chapterId = 'castle') {
    if (chapterId === CH2_CHAPTER_ID) {
      const deck = shuffle(CH2_SUBROOMS);
      if (avoidFirstId && deck.length > 1 && deck[0] === avoidFirstId) {
        const swapIdx = 1 + Math.floor(Math.random() * (deck.length - 1));
        const tmp = deck[0];
        deck[0] = deck[swapIdx];
        deck[swapIdx] = tmp;
      }
      return deck;
    }
    return origBuildChapterDeck(avoidFirstId);
  };

  MC.pickMiniBossRoomId = function pickMiniBossRoomIdWithCh2(preferred = 'auto', chapterId = 'castle') {
    if (chapterId === CH2_CHAPTER_ID) {
      if (preferred && CH2_MINIBOSS_ROOMS.includes(preferred)) {
        return preferred;
      }
      const byElement = {
        fire: 'forest_spirit_fire',
        water: 'forest_spirit_water',
        earth: 'forest_spirit_earth',
        wind: 'forest_spirit_wind'
      };
      if (preferred && byElement[preferred]) {
        return byElement[preferred];
      }
      return CH2_MINIBOSS_ROOMS[Math.floor(Math.random() * CH2_MINIBOSS_ROOMS.length)];
    }
    return origPickMiniBossRoomId(preferred);
  };

  MC.getBossRoomId = function getBossRoomIdWithCh2(chapterId = 'castle') {
    if (chapterId === CH2_CHAPTER_ID) {
      return CH2_BOSS_ROOM;
    }
    return origGetBossRoomId();
  };
})();
