(() => {
  'use strict';

  const STORAGE_KEY = 'ashsteel_settings_v1';

  const DEFAULT_KEYBINDS = {
    moveUp: 'KeyW',
    moveDown: 'KeyS',
    moveLeft: 'KeyA',
    moveRight: 'KeyD',
    dodge: 'Space',
    skill: 'KeyE',
    extraSkill: 'KeyQ',
    superSkill: 'KeyR',
    jjkSlot1: 'Digit1',
    jjkSlot2: 'Digit2',
    jjkSlot3: 'Digit3',
    jjkSlot4: 'Digit4',
    jjkSlot5: 'Digit5',
    potion: 'KeyF',
    restart: 'Backspace',
    network: 'KeyN',
    mute: 'KeyM'
  };

  const KEYBIND_LABELS = [
    { action: 'moveUp', label: 'Шаг вверх' },
    { action: 'moveDown', label: 'Шаг вниз' },
    { action: 'moveLeft', label: 'Шаг влево' },
    { action: 'moveRight', label: 'Шаг вправо' },
    { action: 'dodge', label: 'Уворот / перекат' },
    { action: 'skill', label: 'Особое умение' },
    { action: 'extraSkill', label: 'Доп. умение', jjkOnly: true },
    { action: 'superSkill', label: 'Супер-приём (R)', secretAny: true },
    { action: 'jjkSlot1', label: 'Слот духа / техники 1', jjkOnly: true },
    { action: 'jjkSlot2', label: 'Слот духа / техники 2', jjkOnly: true },
    { action: 'jjkSlot3', label: 'Слот духа / техники 3', jjkOnly: true },
    { action: 'jjkSlot4', label: 'Слот духа / техники 4', jjkOnly: true },
    { action: 'jjkSlot5', label: 'Слот духа / техники 5', jjkOnly: true },
    { action: 'potion', label: 'Выпить зелье' },
    { action: 'restart', label: 'Быстрый рестарт' },
    { action: 'network', label: 'Сетевое лобби' },
    { action: 'mute', label: 'Вкл / выкл звук' }
  ];

  const DEFAULTS = {
    masterVol: 1.0, // Общая громкость (0..1)
    musicEnabled: true,
    musicVol: 0.45, // Музыка и эмбиент (0..1)
    musicVolume: 0.45, // Совместимость со старым ключом
    sfxEnabled: true,
    sfxVolume: 0.85, // Совместимость со старым ключом
    combatVol: 1.0, // Удары, оружие, блок, парирование (0..1)
    skillsVol: 1.0, // Способности, магия, взрывы, рёв боссов (0..1)
    envVol: 1.0, // Окружение, перекаты, зелья, интерфейс (0..1)
    showControlsHint: true,
    showCombatLog: true, // Боевой лог в левом верхнем углу
    showTelegraphs: true, // Подсказки прицеливания, каста заклинаний и телеграфов атак врагов
    showAimTrajectory: true, // Траектория выстрела для Лучника и Мага
    hideOpponentTrajectory: true, // Скрывать траекторию у соперников в PvP
    flashIntensity: 0.6, // Яркость ослепляющих вспышек (флешек) 0..1
    enableHitCinematics: true, // Кинематографичность при особых ударах (зум и замедление времени)
    separateSuperBtn: true, // Отдельная кнопка супер-приёмов (4-й слот HUD)
    simpleDescriptions: false, // Упрощённое описание способностей героев (коротко и без лишних цифр)
    keybinds: { ...DEFAULT_KEYBINDS }
  };

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function formatKeyCode(code) {
    if (!code) return '—';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code === 'Mouse1') return 'СКМ';
    if (code === 'Mouse3') return 'Мышь 4';
    if (code === 'Mouse4') return 'Мышь 5';
    if (code.startsWith('Mouse')) {
      const idx = Number(code.slice(5));
      return Number.isFinite(idx) ? `Мышь ${idx + 1}` : code;
    }
    const map = {
      Space: 'Пробел',
      ShiftLeft: 'L.Shift',
      ShiftRight: 'R.Shift',
      ControlLeft: 'L.Ctrl',
      ControlRight: 'R.Ctrl',
      AltLeft: 'L.Alt',
      AltRight: 'R.Alt',
      Tab: 'Tab',
      Enter: 'Enter',
      Backspace: 'Back',
      ArrowUp: '↑',
      ArrowDown: '↓',
      ArrowLeft: '←',
      ArrowRight: '→',
      BracketLeft: '[',
      BracketRight: ']',
      Semicolon: ';',
      Quote: "'",
      Comma: ',',
      Period: '.',
      Slash: '/'
    };
    return map[code] || code;
  }

  function loadSettings() {
    const out = {
      ...DEFAULTS,
      keybinds: { ...DEFAULT_KEYBINDS }
    };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return out;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.musicEnabled === 'boolean') out.musicEnabled = parsed.musicEnabled;
        if (typeof parsed.musicVol === 'number' && !Number.isNaN(parsed.musicVol)) {
          out.musicVol = clamp(parsed.musicVol, 0, 1);
          out.musicVolume = out.musicVol;
        } else if (typeof parsed.musicVolume === 'number' && !Number.isNaN(parsed.musicVolume)) {
          out.musicVol = clamp(parsed.musicVolume, 0, 1);
          out.musicVolume = out.musicVol;
        }
        if (typeof parsed.sfxEnabled === 'boolean') out.sfxEnabled = parsed.sfxEnabled;
        const hasLegacySfxVol = typeof parsed.sfxVolume === 'number' && !Number.isNaN(parsed.sfxVolume);
        if (hasLegacySfxVol) {
          out.sfxVolume = clamp(parsed.sfxVolume, 0, 1);
        }
        const hasNewChannels =
          typeof parsed.masterVol === 'number' ||
          typeof parsed.combatVol === 'number' ||
          typeof parsed.skillsVol === 'number' ||
          typeof parsed.envVol === 'number';
        if (typeof parsed.masterVol === 'number' && !Number.isNaN(parsed.masterVol)) {
          out.masterVol = clamp(parsed.masterVol, 0, 1);
        }
        if (typeof parsed.combatVol === 'number' && !Number.isNaN(parsed.combatVol)) {
          out.combatVol = clamp(parsed.combatVol, 0, 1);
        } else if (!hasNewChannels && hasLegacySfxVol) {
          // Миграция старого сохранения: переносим общий sfxVolume на каналы эффектов
          out.combatVol = out.sfxVolume;
        }
        if (typeof parsed.skillsVol === 'number' && !Number.isNaN(parsed.skillsVol)) {
          out.skillsVol = clamp(parsed.skillsVol, 0, 1);
        } else if (!hasNewChannels && hasLegacySfxVol) {
          out.skillsVol = out.sfxVolume;
        }
        if (typeof parsed.envVol === 'number' && !Number.isNaN(parsed.envVol)) {
          out.envVol = clamp(parsed.envVol, 0, 1);
        } else if (!hasNewChannels && hasLegacySfxVol) {
          out.envVol = out.sfxVolume;
        }
        if (typeof parsed.showControlsHint === 'boolean') out.showControlsHint = parsed.showControlsHint;
        if (typeof parsed.showCombatLog === 'boolean') out.showCombatLog = parsed.showCombatLog;
        if (typeof parsed.showTelegraphs === 'boolean') out.showTelegraphs = parsed.showTelegraphs;
        if (typeof parsed.showAimTrajectory === 'boolean') out.showAimTrajectory = parsed.showAimTrajectory;
        if (typeof parsed.hideOpponentTrajectory === 'boolean') {
          out.hideOpponentTrajectory = parsed.hideOpponentTrajectory;
        }
        if (typeof parsed.flashIntensity === 'number' && !Number.isNaN(parsed.flashIntensity)) {
          out.flashIntensity = clamp(parsed.flashIntensity, 0, 1);
        }
        if (typeof parsed.enableHitCinematics === 'boolean') {
          out.enableHitCinematics = parsed.enableHitCinematics;
        }
        if (typeof parsed.separateSuperBtn === 'boolean') {
          out.separateSuperBtn = parsed.separateSuperBtn;
        }
        if (typeof parsed.simpleDescriptions === 'boolean') {
          out.simpleDescriptions = parsed.simpleDescriptions;
        }
        if (parsed.keybinds && typeof parsed.keybinds === 'object') {
          const hadExtraSkill =
            typeof parsed.keybinds.extraSkill === 'string' && !!parsed.keybinds.extraSkill;
          const hadSuperSkill =
            typeof parsed.keybinds.superSkill === 'string' && !!parsed.keybinds.superSkill;
          const hadJjkSlots =
            typeof parsed.keybinds.jjkSlot1 === 'string' && !!parsed.keybinds.jjkSlot1;
          for (const key of Object.keys(DEFAULT_KEYBINDS)) {
            if (typeof parsed.keybinds[key] === 'string' && parsed.keybinds[key]) {
              out.keybinds[key] = parsed.keybinds[key];
            }
          }
          // Миграция для старых сохранений: подтягиваем KeyQ для доп. умения, освобождая его от зелья
          if (!hadExtraSkill) {
            if (out.keybinds.potion === 'KeyQ') {
              out.keybinds.potion = 'KeyF';
            }
            out.keybinds.extraSkill = 'KeyQ';
          }
          // Миграция под 4-ю кнопку супер-приёмов (KeyR): переносим быстрый рестарт со старого KeyR на Backspace
          if (!hadSuperSkill) {
            if (out.keybinds.restart === 'KeyR') {
              out.keybinds.restart = 'Backspace';
            }
            out.keybinds.superSkill = 'KeyR';
          }
          // Миграция под слоты 1–5 (Юта/Гето): если зелье было на дефолтном Digit3, переносим на KeyF
          if (!hadJjkSlots) {
            if (out.keybinds.potion === 'Digit3') {
              out.keybinds.potion = 'KeyF';
            }
            out.keybinds.jjkSlot1 = 'Digit1';
            out.keybinds.jjkSlot2 = 'Digit2';
            out.keybinds.jjkSlot3 = 'Digit3';
            out.keybinds.jjkSlot4 = 'Digit4';
            out.keybinds.jjkSlot5 = 'Digit5';
          }
        }
      }
    } catch (_err) {}
    return out;
  }

  function saveSettings(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {}
  }

  const state = loadSettings();
  const listeners = new Set();

  function notify() {
    saveSettings(state);
    for (const fn of listeners) {
      try {
        fn(state);
      } catch (_err) {}
    }
  }

  window.GameSettings = {
    KEYBIND_LABELS,
    DEFAULT_KEYBINDS,
    formatKeyCode,
    get() {
      return state;
    },
    getBind(action) {
      return (state.keybinds && state.keybinds[action]) || DEFAULT_KEYBINDS[action] || '';
    },
    set(patch) {
      Object.assign(state, patch);
      if ('musicVol' in patch && !('musicVolume' in patch)) {
        state.musicVolume = state.musicVol;
      } else if ('musicVolume' in patch && !('musicVol' in patch)) {
        state.musicVol = state.musicVolume;
      }
      state.masterVol = clamp(Number(state.masterVol) || 0, 0, 1);
      state.musicVol = clamp(Number(state.musicVol) || 0, 0, 1);
      state.musicVolume = state.musicVol;
      state.sfxVolume = clamp(Number(state.sfxVolume) || 0, 0, 1);
      state.combatVol = clamp(Number(state.combatVol) || 0, 0, 1);
      state.skillsVol = clamp(Number(state.skillsVol) || 0, 0, 1);
      state.envVol = clamp(Number(state.envVol) || 0, 0, 1);
      if ('flashIntensity' in patch) {
        state.flashIntensity = clamp(Number(state.flashIntensity) || 0, 0, 1);
      }
      notify();
    },
    setKeybind(action, code) {
      if (!(action in DEFAULT_KEYBINDS) || !code) return;
      const oldCode = state.keybinds[action];
      // Если клавиша уже занята другим действием — меняем их местами
      for (const other of Object.keys(state.keybinds)) {
        if (other !== action && state.keybinds[other] === code) {
          state.keybinds[other] = oldCode;
        }
      }
      state.keybinds[action] = code;
      notify();
    },
    resetKeybinds() {
      state.keybinds = { ...DEFAULT_KEYBINDS };
      notify();
    },
    reset() {
      Object.assign(state, DEFAULTS);
      state.keybinds = { ...DEFAULT_KEYBINDS };
      notify();
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})();
