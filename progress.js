(() => {
  'use strict';

  const STORAGE_KEY = 'ash_steel_progress_v1';

  const HERO_IDS = ['knight', 'assassin', 'spearman', 'berserker', 'archer', 'mage', 'samurai'];
  const SECRET_HERO_IDS = [
    'gojo',
    'sukuna',
    'mahoraga',
    'itadori',
    'toji',
    'mahito',
    'kashimo',
    'hakari',
    'yuta',
    'geto'
  ];
  const FRIENDS_HERO_IDS = ['fallen_paladin', 'waxidd', 'stylenismo'];
  const ALL_HERO_IDS = [...HERO_IDS, ...SECRET_HERO_IDS, ...FRIENDS_HERO_IDS];
  const DIFF_IDS = ['easy', 'normal', 'hard'];
  const DIFF_RANK = { easy: 1, normal: 2, hard: 3 };

  function toNonNegInt(val, maxVal = Infinity) {
    const n = Math.floor(Number(val));
    if (!Number.isFinite(n) || n < 0) return 0;
    return n > maxVal ? maxVal : n;
  }

  function toValidTime(val) {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.round(n * 10) / 10;
  }

  function isValidHero(id) {
    return typeof id === 'string' && ALL_HERO_IDS.includes(id);
  }

  function isValidDiff(id) {
    return typeof id === 'string' && DIFF_IDS.includes(id);
  }

  function createEmptyHeroProgress() {
    return {
      wins: 0,
      bestDiff: null,
      bestWave: 0,
      pvpWins: 0,
      pvpLosses: 0
    };
  }

  function createDefaultData() {
    const heroes = {};
    for (const hid of ALL_HERO_IDS) {
      heroes[hid] = createEmptyHeroProgress();
    }
    return {
      lastHero: 'knight',
      lastDifficulty: 'normal',
      totals: {
        runsStarted: 0,
        runsWon: 0,
        bestWave: 0,
        killsTotal: 0,
        necroKills: 0,
        paladinKills: 0,
        colossusKills: 0,
        pvpMatches: 0,
        pvpWins: 0,
        pvpLosses: 0,
        bestTimeByDiff: {
          easy: null,
          normal: null,
          hard: null
        }
      },
      heroes
    };
  }

  function normalizeData(raw) {
    const out = createDefaultData();
    if (!raw || typeof raw !== 'object') return out;

    if (isValidHero(raw.lastHero)) out.lastHero = raw.lastHero;
    if (isValidDiff(raw.lastDifficulty)) out.lastDifficulty = raw.lastDifficulty;

    if (raw.totals && typeof raw.totals === 'object') {
      const t = raw.totals;
      out.totals.runsStarted = toNonNegInt(t.runsStarted);
      out.totals.runsWon = toNonNegInt(t.runsWon);
      out.totals.bestWave = toNonNegInt(t.bestWave, 10);
      out.totals.killsTotal = toNonNegInt(t.killsTotal);
      out.totals.necroKills = toNonNegInt(t.necroKills);
      out.totals.paladinKills = toNonNegInt(t.paladinKills);
      out.totals.colossusKills = toNonNegInt(t.colossusKills);
      out.totals.pvpMatches = toNonNegInt(t.pvpMatches);
      out.totals.pvpWins = toNonNegInt(t.pvpWins);
      out.totals.pvpLosses = toNonNegInt(t.pvpLosses);
      if (t.bestTimeByDiff && typeof t.bestTimeByDiff === 'object') {
        for (const d of DIFF_IDS) {
          out.totals.bestTimeByDiff[d] = toValidTime(t.bestTimeByDiff[d]);
        }
      }
    }

    if (raw.heroes && typeof raw.heroes === 'object') {
      for (const hid of ALL_HERO_IDS) {
        const src = raw.heroes[hid];
        if (!src || typeof src !== 'object') continue;
        const dst = out.heroes[hid];
        dst.wins = toNonNegInt(src.wins);
        dst.bestDiff = isValidDiff(src.bestDiff) ? src.bestDiff : null;
        dst.bestWave = toNonNegInt(src.bestWave, 10);
        dst.pvpWins = toNonNegInt(src.pvpWins);
        dst.pvpLosses = toNonNegInt(src.pvpLosses);
      }
    }

    return out;
  }

  let state = createDefaultData();

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state = createDefaultData();
        return state;
      }
      const parsed = JSON.parse(raw);
      state = normalizeData(parsed);
    } catch (_err) {
      state = createDefaultData();
    }
    return state;
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function reset() {
    state = createDefaultData();
    save();
    return state;
  }

  function getData() {
    return state;
  }

  function setLastChoice(heroId, difficulty) {
    let changed = false;
    if (isValidHero(heroId) && state.lastHero !== heroId) {
      state.lastHero = heroId;
      changed = true;
    }
    if (isValidDiff(difficulty) && state.lastDifficulty !== difficulty) {
      state.lastDifficulty = difficulty;
      changed = true;
    }
    if (changed) save();
    return state;
  }

  function recordRunStart(heroId, difficulty) {
    state.totals.runsStarted++;
    if (isValidHero(heroId)) state.lastHero = heroId;
    if (isValidDiff(difficulty)) state.lastDifficulty = difficulty;
    save();
    return state;
  }

  function recordWaveReached(heroId, waveNumber) {
    const w = toNonNegInt(waveNumber, 10);
    if (w <= 0) return state;
    let changed = false;
    if (w > state.totals.bestWave) {
      state.totals.bestWave = w;
      changed = true;
    }
    if (isValidHero(heroId) && w > state.heroes[heroId].bestWave) {
      state.heroes[heroId].bestWave = w;
      changed = true;
    }
    if (changed) save();
    return state;
  }

  function recordKill(archetype) {
    state.totals.killsTotal++;
    if (archetype === 'miniboss_necro') {
      state.totals.necroKills++;
    } else if (archetype === 'miniboss_paladin') {
      state.totals.paladinKills++;
    } else if (archetype === 'boss_knight') {
      state.totals.colossusKills++;
    }
    save();
    return state;
  }

  function recordPveVictory(heroId, difficulty, durationSec) {
    const diff = isValidDiff(difficulty) ? difficulty : 'normal';
    state.totals.runsWon++;
    state.totals.bestWave = 10;

    const cleanTime = toValidTime(durationSec);
    if (cleanTime !== null) {
      const prevBest = state.totals.bestTimeByDiff[diff];
      if (prevBest === null || cleanTime < prevBest) {
        state.totals.bestTimeByDiff[diff] = cleanTime;
      }
    }

    if (isValidHero(heroId)) {
      const h = state.heroes[heroId];
      h.wins++;
      h.bestWave = 10;
      if (!h.bestDiff || DIFF_RANK[diff] > DIFF_RANK[h.bestDiff]) {
        h.bestDiff = diff;
      }
    }

    save();
    return state;
  }

  function recordPvpResult(heroId, isWin) {
    const won = !!isWin;
    state.totals.pvpMatches++;
    if (won) {
      state.totals.pvpWins++;
    } else {
      state.totals.pvpLosses++;
    }
    if (isValidHero(heroId)) {
      if (won) {
        state.heroes[heroId].pvpWins++;
      } else {
        state.heroes[heroId].pvpLosses++;
      }
    }
    save();
    return state;
  }

  function getAchievements() {
    const t = state.totals;
    let heroesWonCount = 0;
    let hasHardWin = t.bestTimeByDiff.hard !== null;

    for (const hid of HERO_IDS) {
      const h = state.heroes[hid];
      if (h && h.wins > 0) heroesWonCount++;
      if (h && h.bestDiff === 'hard') hasHardWin = true;
    }

    const bossesDefeated =
      (t.necroKills > 0 ? 1 : 0) + (t.paladinKills > 0 ? 1 : 0) + (t.colossusKills > 0 ? 1 : 0);

    return [
      {
        id: 'citadel_conqueror',
        title: 'Покоритель Цитадели',
        desc: 'Пройти Главу I на любой сложности.',
        unlocked: t.runsWon >= 1,
        progress: t.runsWon >= 1 ? 'Выполнено' : '0 / 1'
      },
      {
        id: 'ash_tempered',
        title: 'Закалённый в пепле',
        desc: 'Пройти Главу I на «Сложной» сложности.',
        unlocked: hasHardWin,
        progress: hasHardWin ? 'Выполнено' : '0 / 1'
      },
      {
        id: 'blade_master',
        title: 'Мастер клинков',
        desc: 'Пройти Главу I за 3 или более разных героев.',
        unlocked: heroesWonCount >= 3,
        progress: `${Math.min(3, heroesWonCount)} / 3`
      },
      {
        id: 'seven_paths_legend',
        title: 'Легенда семи путей',
        desc: 'Пройти Главу I за всех 7 героев.',
        unlocked: heroesWonCount >= HERO_IDS.length,
        progress: `${Math.min(HERO_IDS.length, heroesWonCount)} / ${HERO_IDS.length}`
      },
      {
        id: 'boss_hunter',
        title: 'Охотник на боссов',
        desc: 'Победить Некроманта, Паладина и Железного Колосса.',
        unlocked: bossesDefeated >= 3,
        progress: `${bossesDefeated} / 3`
      },
      {
        id: 'arena_duelist',
        title: 'Дуэлянт арены',
        desc: 'Выиграть 3 матча в PvP.',
        unlocked: t.pvpWins >= 3,
        progress: `${Math.min(3, t.pvpWins)} / 3`
      }
    ];
  }

  // Первичная загрузка при подключении модуля
  load();

  window.ProgressStore = {
    STORAGE_KEY,
    HERO_IDS,
    DIFF_IDS,
    DIFF_RANK,
    load,
    save,
    reset,
    getData,
    setLastChoice,
    recordRunStart,
    recordWaveReached,
    recordKill,
    recordPveVictory,
    recordPvpResult,
    getAchievements
  };
})();
