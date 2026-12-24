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
    { action: 'extraSkill', label: 'Доп. умение (маги JJK)', secretOnly: true },
    { action: 'superSkill', label: 'Супер-приём (4-й слот JJK)', secretOnly: true },
    { action: 'jjkSlot1', label: 'Слот духа / техники 1', secretOnly: true },
    { action: 'jjkSlot2', label: 'Слот духа / техники 2', secretOnly: true },
    { action: 'jjkSlot3', label: 'Слот духа / техники 3', secretOnly: true },
    { action: 'jjkSlot4', label: 'Слот духа / техники 4', secretOnly: true },
    { action: 'jjkSlot5', label: 'Слот духа / техники 5', secretOnly: true },
    { action: 'potion', label: 'Выпить зелье' },
    { action: 'restart', label: 'Быстрый рестарт' },
    { action: 'network', label: 'Сетевое лобби' },
    { action: 'mute', label: 'Вкл / выкл звук' }
  ];

  const DEFAULTS = {
    musicEnabled: true,
    musicVolume: 0.45,
    sfxEnabled: true,
    sfxVolume: 0.85,
    showControlsHint: true,
    showCombatLog: true, // Боевой лог в левом верхнем углу
    showTelegraphs: true, // Подсказки прицеливания, каста заклинаний и телеграфов атак врагов
    showAimTrajectory: true, // Траектория выстрела для Лучника и Мага
    hideOpponentTrajectory: true, // Скрывать траекторию у соперников в PvP
    flashIntensity: 0.6, // Яркость ослепляющих вспышек (флешек) 0..1
    enableHitCinematics: true, // Кинематографичность при особых ударах (зум и замедление времени)
    separateSuperBtn: true, // Отдельная кнопка супер-приёмов (4-й слот HUD)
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
        if (typeof parsed.musicVolume === 'number' && !Number.isNaN(parsed.musicVolume)) {
          out.musicVolume = clamp(parsed.musicVolume, 0, 1);
        }
        if (typeof parsed.sfxEnabled === 'boolean') out.sfxEnabled = parsed.sfxEnabled;
        if (typeof parsed.sfxVolume === 'number' && !Number.isNaN(parsed.sfxVolume)) {
          out.sfxVolume = clamp(parsed.sfxVolume, 0, 1);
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
    set(patch) {
      Object.assign(state, patch);
      state.musicVolume = clamp(Number(state.musicVolume) || 0, 0, 1);
      state.sfxVolume = clamp(Number(state.sfxVolume) || 0, 0, 1);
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
