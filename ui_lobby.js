'use strict';
// МЕНЮ, ЭКРАНЫ ВЫБОРА, НАСТРОЙКИ, DEV-ПАНЕЛЬ, ЛОББИ И ОБРАБОТЧИКИ ВВОДА


function isInOnlineRoom() {
  if (net.isOnline()) return true;
  if (net.role === 'host' && net.transport === 'peerjs' && net.peer && net.roomCode) return true;
  return false;
}

function isLobbyHost() {
  return net.role === 'host' && isInOnlineRoom();
}

function isOnlineLobbyPaused() {
  return isInOnlineRoom() && onlineLobby.active && onlineLobby.phase !== 'in_match';
}

// ============================================================================
// ЗАПРЕТ ОДИНАКОВЫХ ГЕРОЕВ В КООПЕ (PvE) И ГОТОВНОСТЬ ГОСТЕЙ
// ============================================================================
function isCoopNoDuplicatesActive() {
  return isInOnlineRoom() && onlineLobby.mode !== 'pvp';
}

function getTakenCoopHeroesMap(excludePid = null) {
  const taken = {};
  if (!isCoopNoDuplicatesActive()) return taken;
  for (const pid of ['p1', 'p2', 'p3']) {
    if (pid === excludePid) continue;
    const slot = onlineLobby.players[pid];
    if (slot && slot.heroId) {
      taken[slot.heroId] = pid;
    }
  }
  return taken;
}

function findFirstFreeCoopHero(usedSet) {
  const order = (window.HeroCatalog && Array.isArray(window.HeroCatalog.HERO_ORDER))
    ? window.HeroCatalog.HERO_ORDER
    : ['knight', 'assassin', 'spearman', 'berserker', 'archer', 'mage', 'samurai'];
  for (const hid of order) {
    if (!usedSet.has(hid)) return hid;
  }
  return order[0] || 'knight';
}

function resolveCoopDuplicateHeroesOnHost() {
  if (!isLobbyHost() || onlineLobby.mode === 'pvp') return false;
  const used = new Set();
  let changed = false;
  for (const pid of ['p1', 'p2', 'p3']) {
    const slot = onlineLobby.players[pid];
    if (!slot) continue;
    let hid = slot.heroId;
    if (!hid || !window.HeroCatalog || !window.HeroCatalog.HERO_CLASSES[hid]) {
      continue;
    }
    if (used.has(hid)) {
      const freeHero = findFirstFreeCoopHero(used);
      slot.heroId = freeHero;
      slot.heroChosen = true;
      slot.ready = false;
      playerHeroChoices[pid] = freeHero;
      hid = freeHero;
      changed = true;
    }
    used.add(hid);
  }
  return changed;
}

function getLobbyGuestReadiness() {
  const guestSlots = ['p2', 'p3'].map((id) => onlineLobby.players[id]).filter(Boolean);
  const totalGuests = guestSlots.length;
  const readyGuests = guestSlots.filter((s) => s.heroChosen && !s.picking && s.ready).length;
  return {
    totalGuests,
    readyGuests,
    allGuestsReady: totalGuests >= 1 && readyGuests === totalGuests
  };
}

// ============================================================================
// ФИЛЬТРАЦИЯ КАРТ ДЛЯ PvP И PvE (JJK ТОЛЬКО В PvP И ТОЛЬКО ПРИ isJjkUnlocked)
// ============================================================================
function getVisiblePvpMapIds() {
  if (!window.MapCatalog || !Array.isArray(window.MapCatalog.MAP_ORDER)) return [];
  const jjkUnlocked = typeof isJjkUnlocked === 'function' && isJjkUnlocked();
  return window.MapCatalog.MAP_ORDER.filter((id) => {
    const m = window.MapCatalog.getMap(id);
    return jjkUnlocked || !(m && m.isLargeJjkArena);
  });
}

function sanitizePvpMapId(mapId) {
  if (!mapId || mapId === 'auto') return 'auto';
  const visible = getVisiblePvpMapIds();
  return visible.includes(mapId) ? mapId : 'auto';
}

function getPveStageOptions() {
  const ch2Unlocked = typeof isChapter2Unlocked === 'function' && isChapter2Unlocked();
  const opts = [{ id: 'castle_auto', label: 'Глава I: Цитадель Пепла (Авто)' }];
  if (ch2Unlocked) {
    opts.push({ id: 'ch2_forest_auto', label: 'Глава II: Древний Лес (Авто)' });
  }
  if (window.MapCatalog && Array.isArray(window.MapCatalog.CASTLE_SUBROOMS)) {
    for (const rid of window.MapCatalog.CASTLE_SUBROOMS) {
      const r = window.MapCatalog.ROOMS && window.MapCatalog.ROOMS[rid];
      if (!r || r.isLargeJjkArena) continue;
      opts.push({ id: rid, label: `Глава I — ${r.name}` });
    }
  }
  if (ch2Unlocked && window.MapCatalog && Array.isArray(window.MapCatalog.CH2_SUBROOMS)) {
    for (const rid of window.MapCatalog.CH2_SUBROOMS) {
      const r = window.MapCatalog.ROOMS && window.MapCatalog.ROOMS[rid];
      if (!r || r.isLargeJjkArena) continue;
      opts.push({ id: rid, label: `Глава II — ${r.name}` });
    }
  }
  return opts;
}

function sanitizePveStageId(stageId) {
  const opts = getPveStageOptions();
  return opts.some((o) => o.id === stageId) ? stageId : 'castle_auto';
}

// ============================================================================
// СОСТОЯНИЕ 360°-ПОДИУМОВ ОНЛАЙН-ЛОББИ (RAF ТОЛЬКО КОГДА ЛОББИ ВИДИМО)
// ============================================================================
const lobbyPodiumState = {
  p1: { yaw: 0.25, auto: true, dragging: false, lastX: 0 },
  p2: { yaw: -0.22, auto: true, dragging: false, lastX: 0 },
  p3: { yaw: 0.12, auto: true, dragging: false, lastX: 0 }
};
let lobbyPodiumRafId = null;
let lobbyPodiumLastTs = 0;
let lobbyPodiumTime = 0;
let lobbyPodiumLayoutKey = '';
let lobbyPodiumDraggingPid = null;
let guestAutoPickedKey = '';

function isLobbyPodiumVisible() {
  if (!ui.netModal || !ui.netConnectedBox) return false;
  if (ui.netModal.classList.contains('hidden')) return false;
  if (ui.netConnectedBox.classList.contains('hidden')) return false;
  if (onlineLobby.phase === 'in_match') return false;
  return true;
}

function stopLobbyPodiumLoop() {
  if (lobbyPodiumRafId !== null) {
    cancelAnimationFrame(lobbyPodiumRafId);
    lobbyPodiumRafId = null;
  }
  lobbyPodiumLastTs = 0;
  lobbyPodiumDraggingPid = null;
  for (const pid of ['p1', 'p2', 'p3']) {
    lobbyPodiumState[pid].dragging = false;
  }
}

function renderLobbyPodiumFrame(ts) {
  lobbyPodiumRafId = null;
  if (!isLobbyPodiumVisible()) {
    lobbyPodiumLastTs = 0;
    return;
  }
  const dt = lobbyPodiumLastTs ? Math.min(0.05, Math.max(0.001, (ts - lobbyPodiumLastTs) / 1000)) : 0.016;
  lobbyPodiumLastTs = ts;
  lobbyPodiumTime += dt;

  const drawer =
    window.HeroPreview3D && (window.HeroPreview3D.drawHero3D || window.HeroPreview3D.drawHeroFullBody);
  if (drawer && ui.lobbyPlayersList) {
    const canvases = ui.lobbyPlayersList.querySelectorAll('canvas.lobby-podium-canvas');
    for (const c of canvases) {
      const pid = c.dataset.pid;
      const heroId = c.dataset.heroId;
      const st = lobbyPodiumState[pid];
      if (!st || !heroId) continue;
      if (st.auto && !st.dragging) {
        st.yaw += dt * 0.55;
      }
      const cCtx = c.getContext('2d');
      if (cCtx) {
        drawer(cCtx, c.width, c.height, heroId, st.yaw, lobbyPodiumTime);
      }
    }
  }
  lobbyPodiumRafId = requestAnimationFrame(renderLobbyPodiumFrame);
}

function startLobbyPodiumLoop() {
  if (!isLobbyPodiumVisible()) {
    stopLobbyPodiumLoop();
    return;
  }
  if (lobbyPodiumRafId === null) {
    lobbyPodiumLastTs = 0;
    lobbyPodiumRafId = requestAnimationFrame(renderLobbyPodiumFrame);
  }
}

window.addEventListener('pointermove', (e) => {
  if (!lobbyPodiumDraggingPid) return;
  const st = lobbyPodiumState[lobbyPodiumDraggingPid];
  if (!st || !st.dragging) return;
  const dx = e.clientX - st.lastX;
  st.lastX = e.clientX;
  st.yaw += dx * 0.016;
});

window.addEventListener('pointerup', () => {
  if (!lobbyPodiumDraggingPid) return;
  const st = lobbyPodiumState[lobbyPodiumDraggingPid];
  if (st) st.dragging = false;
  lobbyPodiumDraggingPid = null;
});

window.addEventListener('pointercancel', () => {
  if (!lobbyPodiumDraggingPid) return;
  const st = lobbyPodiumState[lobbyPodiumDraggingPid];
  if (st) st.dragging = false;
  lobbyPodiumDraggingPid = null;
});

function resetOnlineLobbyState() {
  stopLobbyPodiumLoop();
  closeLobbyHeroInfo();
  onlineLobby.active = false;
  onlineLobby.phase = 'mode_select';
  onlineLobby.mode = null;
  onlineLobby.difficulty = selectedDifficulty || 'normal';
  onlineLobby.pveStage = 'castle_auto';
  onlineLobby.pvpMap = sanitizePvpMapId(selectedMapPref || 'auto');
  onlineLobby.countdown = 0;
  onlineLobby.roomCode = '';
  onlineLobby.pickSeq = 0;
  onlineLobby.players = {};
  onlineLobby._lastCountdownCeil = 0;
  lastAutoOpenedPickSeq = 0;
  heroSelectOnlineMode = false;
  lobbyPodiumLayoutKey = '';
  guestAutoPickedKey = '';
}

function serializeLobbyState() {
  const playersCopy = {};
  for (const pid of ['p1', 'p2', 'p3']) {
    const slot = onlineLobby.players[pid];
    if (slot) {
      playersCopy[pid] = {
        id: slot.id,
        heroId: slot.heroId || null,
        heroChosen: !!slot.heroChosen,
        picking: !!slot.picking,
        ready: !!slot.ready
      };
    }
  }
  return {
    active: !!onlineLobby.active,
    phase: onlineLobby.phase,
    mode: onlineLobby.mode,
    difficulty: onlineLobby.difficulty,
    pveStage: sanitizePveStageId(onlineLobby.pveStage || 'castle_auto'),
    pvpMap: sanitizePvpMapId(onlineLobby.pvpMap || 'auto'),
    countdown: Math.round((onlineLobby.countdown || 0) * 10) / 10,
    roomCode: onlineLobby.roomCode || net.roomCode || '',
    pickSeq: onlineLobby.pickSeq || 0,
    players: playersCopy
  };
}

function broadcastLobbyState(targetPlayerId = null) {
  if (!isLobbyHost()) return;
  const payload = { t: 'lobby_state', state: serializeLobbyState() };
  if (targetPlayerId) {
    net.sendTo(targetPlayerId, payload);
  } else {
    net.send(payload);
  }
}

function initHostLobbyOnRoomCreated(roomCode = '') {
  const defaultHero = savedLocalHero || playerHeroChoices.p1 || 'knight';
  const defaultMode = selectedLobbyMode === 'pvp' ? 'pvp' : 'coop';
  onlineLobby.active = true;
  onlineLobby.phase = 'hero_select';
  onlineLobby.mode = defaultMode;
  selectedLobbyMode = defaultMode;
  onlineLobby.difficulty = selectedDifficulty || 'normal';
  onlineLobby.pveStage = 'castle_auto';
  onlineLobby.pvpMap = sanitizePvpMapId(selectedMapPref || 'auto');
  selectedMapPref = onlineLobby.pvpMap;
  onlineLobby.countdown = 0;
  onlineLobby.roomCode = roomCode || net.roomCode || '';
  onlineLobby.pickSeq = 1;
  onlineLobby._lastCountdownCeil = 0;
  onlineLobby.players = {
    p1: { id: 'p1', heroId: defaultHero, heroChosen: true, picking: false, ready: false }
  };
  playerHeroChoices.p1 = defaultHero;
  for (const gid of net.getGuestIds()) {
    const gHero = playerHeroChoices[gid] || 'knight';
    onlineLobby.players[gid] = { id: gid, heroId: gHero, heroChosen: true, picking: false, ready: false };
  }
  resolveCoopDuplicateHeroesOnHost();
  lastAutoOpenedPickSeq = onlineLobby.pickSeq;
  pvpScore = { p1: 0, p2: 0, p3: 0 };
  broadcastLobbyState();
  syncLobbyUi();
}

function checkLobbyCountdownOnHost() {
  if (!isLobbyHost()) return;
  // Авто-старт по таймеру отключён: матч запускает строго хост кнопкой «НАЧАТЬ БОЙ»
  if (onlineLobby.phase === 'countdown') {
    onlineLobby.phase = 'hero_select';
    onlineLobby.countdown = 0;
    onlineLobby._lastCountdownCeil = 0;
  }
}

function hostStartMatchFromLobby() {
  if (!isLobbyHost()) return;
  if (onlineLobby.phase === 'in_match') return;
  const p1Slot = onlineLobby.players.p1;
  if (!p1Slot || !p1Slot.heroChosen || p1Slot.picking) return;
  const { allGuestsReady } = getLobbyGuestReadiness();
  if (!allGuestsReady) return;
  if (onlineLobby.mode !== 'pvp') {
    resolveCoopDuplicateHeroesOnHost();
  }
  sfx.ensureContext();
  sfx.playByName('parry');
  launchOnlineMatchFromLobby();
}

function launchOnlineMatchFromLobby() {
  if (!isLobbyHost()) return;
  stopLobbyPodiumLoop();
  closeLobbyHeroInfo();
  const mode = onlineLobby.mode === 'pvp' ? 'pvp' : 'coop';
  if (mode === 'coop') {
    resolveCoopDuplicateHeroesOnHost();
  }
  onlineLobby.phase = 'in_match';
  onlineLobby.active = false;
  onlineLobby.countdown = 0;
  onlineLobby._lastCountdownCeil = 0;

  for (const pid of ['p1', 'p2', 'p3']) {
    const slot = onlineLobby.players[pid];
    if (slot && slot.heroId && window.HeroCatalog.HERO_CLASSES[slot.heroId]) {
      playerHeroChoices[pid] = slot.heroId;
    }
  }
  selectedLobbyMode = mode;
  if (mode === 'coop' && onlineLobby.difficulty && window.EnemyCatalog.DIFFICULTIES[onlineLobby.difficulty]) {
    selectedDifficulty = onlineLobby.difficulty;
  }
  if (mode === 'pvp') {
    onlineLobby.pvpMap = sanitizePvpMapId(onlineLobby.pvpMap || 'auto');
    selectedMapPref = onlineLobby.pvpMap;
  }
  if (mode !== gameMode) {
    pvpScore = { p1: 0, p2: 0, p3: 0 };
  }

  hasStartedGame = true;
  closeHeroDetails();
  closeHeroSelect();
  closeMainMenu();
  closeNetModal(true);
  broadcastLobbyState();
  resetGame(mode);
  syncLobbyUi();
}

function updateOnlineLobbyCountdown(dt) {
  if (!isInOnlineRoom() || onlineLobby.phase !== 'countdown') return;
  if (isLobbyHost()) {
    onlineLobby.countdown = Math.max(0, onlineLobby.countdown - dt);
    const ceil = Math.ceil(onlineLobby.countdown);
    if (ceil !== onlineLobby._lastCountdownCeil && ceil > 0) {
      onlineLobby._lastCountdownCeil = ceil;
      broadcastLobbyState();
      syncLobbyUi();
    }
    if (onlineLobby.countdown <= 0) {
      launchOnlineMatchFromLobby();
    }
  } else if (net.isGuest()) {
    const prevCeil = Math.ceil(onlineLobby.countdown);
    onlineLobby.countdown = Math.max(0.1, onlineLobby.countdown - dt);
    const nextCeil = Math.ceil(onlineLobby.countdown);
    if (nextCeil !== prevCeil && ui.lobbyCountdownBanner) {
      ui.lobbyCountdownBanner.textContent = `ВСЕ ГОТОВЫ! ЗАПУСК ЧЕРЕЗ ${nextCeil}...`;
    }
  }
}

function hostSelectLobbyMode(mode) {
  if (!isLobbyHost()) return;
  if (mode !== 'coop' && mode !== 'pvp') return;
  onlineLobby.mode = mode;
  selectedLobbyMode = mode;
  onlineLobby.phase = 'hero_select';
  onlineLobby.countdown = 0;
  onlineLobby._lastCountdownCeil = 0;
  if (mode === 'pvp') {
    onlineLobby.pvpMap = sanitizePvpMapId(onlineLobby.pvpMap || selectedMapPref || 'auto');
    selectedMapPref = onlineLobby.pvpMap;
  }

  const connectedIds = ['p1', ...net.getGuestIds()];
  for (const pid of connectedIds) {
    if (!onlineLobby.players[pid]) {
      const defHero = pid === 'p1' ? savedLocalHero || playerHeroChoices.p1 || 'knight' : playerHeroChoices[pid] || 'knight';
      onlineLobby.players[pid] = {
        id: pid,
        heroId: defHero,
        heroChosen: true,
        picking: false,
        ready: false
      };
    } else {
      onlineLobby.players[pid].ready = false;
      if (!onlineLobby.players[pid].heroId) {
        const defHero = pid === 'p1' ? savedLocalHero || playerHeroChoices.p1 || 'knight' : playerHeroChoices[pid] || 'knight';
        onlineLobby.players[pid].heroId = defHero;
        onlineLobby.players[pid].heroChosen = true;
        onlineLobby.players[pid].picking = false;
      }
    }
  }
  if (mode === 'coop') {
    resolveCoopDuplicateHeroesOnHost();
  }
  broadcastLobbyState();
  syncLobbyUi();
}

function hostSwitchLobbyMode() {
  if (!isLobbyHost()) return;
  const nextMode = onlineLobby.mode === 'pvp' ? 'coop' : 'pvp';
  hostSelectLobbyMode(nextMode);
}

function hostSetLobbyDifficulty(diffId) {
  if (!isLobbyHost()) return;
  if (!window.EnemyCatalog || !window.EnemyCatalog.DIFFICULTIES[diffId]) return;
  onlineLobby.difficulty = diffId;
  selectedDifficulty = diffId;
  try {
    window.localStorage.setItem(DIFF_STORAGE_KEY, selectedDifficulty);
  } catch (_err) {}
  broadcastLobbyState();
  syncLobbyUi();
}

function hostSetLobbyPveStage(stageId) {
  if (!isLobbyHost()) return;
  onlineLobby.pveStage = sanitizePveStageId(stageId);
  broadcastLobbyState();
  syncLobbyUi();
}

function hostSetLobbyPvpMap(mapId) {
  if (!isLobbyHost()) return;
  onlineLobby.pvpMap = sanitizePvpMapId(mapId || 'auto');
  selectedMapPref = onlineLobby.pvpMap;
  try {
    window.localStorage.setItem(MAP_STORAGE_KEY, selectedMapPref);
  } catch (_err) {}
  broadcastLobbyState();
  syncLobbyUi();
}

function handleLobbyHeroPickOnHost(pid, hid) {
  if (!isLobbyHost()) return;
  if (!hid || !window.HeroCatalog || !window.HeroCatalog.HERO_CLASSES[hid]) return;
  if (!onlineLobby.players[pid]) {
    onlineLobby.players[pid] = { id: pid, heroId: null, heroChosen: false, picking: false, ready: false };
  }
  const slot = onlineLobby.players[pid];

  // Авторитетная проверка запрета дублей в коопе (PvE)
  if (onlineLobby.mode !== 'pvp') {
    const takenMap = getTakenCoopHeroesMap(pid);
    if (takenMap[hid]) {
      if (!slot.heroId || !slot.heroChosen) {
        const used = new Set(Object.keys(takenMap));
        hid = findFirstFreeCoopHero(used);
      } else {
        // Отклоняем попытку выбрать уже занятого героя (защита от одновременного клика)
        slot.picking = false;
        broadcastLobbyState();
        syncLobbyUi();
        return;
      }
    }
  }

  slot.heroId = hid;
  slot.heroChosen = true;
  slot.picking = false;
  slot.ready = false;
  playerHeroChoices[pid] = hid;
  checkLobbyCountdownOnHost();
  broadcastLobbyState();
  syncLobbyUi();
}

function handleLobbyUnpickOnHost(pid) {
  if (!isLobbyHost()) return;
  const slot = onlineLobby.players[pid];
  if (!slot) return;
  slot.ready = false;
  slot.picking = true;
  checkLobbyCountdownOnHost();
  broadcastLobbyState();
  syncLobbyUi();
}

function handleLobbyPickCancelOnHost(pid) {
  if (!isLobbyHost()) return;
  const slot = onlineLobby.players[pid];
  if (!slot) return;
  slot.picking = false;
  checkLobbyCountdownOnHost();
  broadcastLobbyState();
  syncLobbyUi();
}

function handleLobbyReadyOnHost(pid, ready) {
  if (!isLobbyHost()) return;
  // Готовность переключают только гости (p2, p3); хост запускает бой кнопкой «НАЧАТЬ БОЙ»
  if (pid === 'p1') return;
  const slot = onlineLobby.players[pid];
  const slotsCount = ['p1', 'p2', 'p3'].filter((id) => !!onlineLobby.players[id]).length;
  if (!slot || !slot.heroChosen || slot.picking || slotsCount < 2) return;
  slot.ready = !!ready;
  checkLobbyCountdownOnHost();
  broadcastLobbyState();
  syncLobbyUi();
}

function returnOnlineMatchToLobby() {
  if (!isLobbyHost()) {
    if (net.isGuest()) {
      net.send({ t: 'lobby_return' });
    }
    return;
  }
  if (endOverlayTimer) {
    clearTimeout(endOverlayTimer);
    endOverlayTimer = null;
  }
  if (typeof resetMatchEndVote === 'function') resetMatchEndVote();
  ui.overlay.classList.add('hidden');
  closeHeroDetails();
  closeLobbyHeroInfo();
  closeHeroSelect();
  closeMainMenu();

  onlineLobby.active = true;
  onlineLobby.mode = onlineLobby.mode === 'pvp' ? 'pvp' : 'coop';
  onlineLobby.phase = 'hero_select';
  onlineLobby.countdown = 0;
  onlineLobby._lastCountdownCeil = 0;

  const connectedIds = ['p1', ...net.getGuestIds()];
  const nextPlayers = {};
  for (const pid of connectedIds) {
    const prev = onlineLobby.players[pid];
    const hid = (prev && prev.heroId) || playerHeroChoices[pid] || 'knight';
    nextPlayers[pid] = {
      id: pid,
      heroId: hid,
      heroChosen: true,
      picking: false,
      ready: false
    };
  }
  onlineLobby.players = nextPlayers;
  if (onlineLobby.mode !== 'pvp') {
    resolveCoopDuplicateHeroesOnHost();
  }
  sendNetEvent({ k: 'return_lobby' });
  broadcastLobbyState();
  openNetModal(false);
  syncLobbyUi();
}

function applyLobbyStateFromHost(st) {
  if (!st || typeof st !== 'object') return;
  onlineLobby.active = !!st.active;
  onlineLobby.phase = st.phase || 'hero_select';
  onlineLobby.mode = st.mode || 'coop';
  if (onlineLobby.mode) selectedLobbyMode = onlineLobby.mode;
  if (st.difficulty && window.EnemyCatalog && window.EnemyCatalog.DIFFICULTIES[st.difficulty]) {
    onlineLobby.difficulty = st.difficulty;
    selectedDifficulty = st.difficulty;
  }
  if (st.pveStage) {
    onlineLobby.pveStage = sanitizePveStageId(st.pveStage);
  }
  if (st.pvpMap) {
    onlineLobby.pvpMap = sanitizePvpMapId(st.pvpMap);
  }
  onlineLobby.countdown = Number(st.countdown) || 0;
  onlineLobby.roomCode = st.roomCode || net.roomCode || '';
  onlineLobby.pickSeq = Number(st.pickSeq) || 0;
  onlineLobby.players = st.players && typeof st.players === 'object' ? st.players : {};

  for (const pid of ['p1', 'p2', 'p3']) {
    const slot = onlineLobby.players[pid];
    if (slot && slot.heroId && window.HeroCatalog && window.HeroCatalog.HERO_CLASSES[slot.heroId]) {
      playerHeroChoices[pid] = slot.heroId;
    }
  }

  // Если гость только вошёл и у него ещё не выставлен герой — подставляем его последнего героя сразу на подиум
  const myId = getMyPlayerId();
  const mySlot = onlineLobby.players[myId];
  const autoKey = `${onlineLobby.roomCode}_${myId}`;
  if (
    net.isGuest() &&
    onlineLobby.active &&
    onlineLobby.phase !== 'in_match' &&
    mySlot &&
    (!mySlot.heroChosen || !mySlot.heroId) &&
    guestAutoPickedKey !== autoKey
  ) {
    guestAutoPickedKey = autoKey;
    let defHero = savedLocalHero || 'knight';
    if (onlineLobby.mode !== 'pvp') {
      const takenMap = getTakenCoopHeroesMap(myId);
      if (takenMap[defHero]) {
        defHero = findFirstFreeCoopHero(new Set(Object.keys(takenMap)));
      }
    }
    mySlot.heroId = defHero;
    mySlot.heroChosen = true;
    mySlot.picking = false;
    playerHeroChoices[myId] = defHero;
    net.send({ t: 'lobby_hero_pick', hid: defHero });
  }

  syncLobbyUi();
  if (isHeroSelectOpen() && heroSelectOnlineMode) {
    renderHeroListButtons();
    syncHeroConfirmButton();
  }
}

function toggleMyLobbyReady() {
  if (!isInOnlineRoom()) return;
  if (isLobbyHost()) {
    hostStartMatchFromLobby();
    return;
  }
  const myId = getMyPlayerId();
  const mySlot = onlineLobby.players[myId];
  const slotsCount = ['p1', 'p2', 'p3'].filter((id) => !!onlineLobby.players[id]).length;
  if (!mySlot || !mySlot.heroChosen || mySlot.picking || slotsCount < 2) return;
  const nextReady = !mySlot.ready;
  sfx.ensureContext();
  if (net.isGuest()) {
    mySlot.ready = nextReady;
    net.send({ t: 'lobby_ready', ready: nextReady });
    syncLobbyUi();
  }
}

function openLobbyHeroPicker() {
  if (!isInOnlineRoom()) return;
  closeLobbyHeroInfo();
  if (isLobbyHost()) {
    handleLobbyUnpickOnHost('p1');
  } else if (net.isGuest()) {
    const mySlot = onlineLobby.players[getMyPlayerId()];
    if (mySlot) {
      mySlot.ready = false;
      mySlot.picking = true;
    }
    net.send({ t: 'lobby_unpick' });
  }
  openHeroSelect(true);
}

function renderLobbyDiffButtons() {
  if (!ui.lobbyDiffList || !window.EnemyCatalog) return;
  ui.lobbyDiffList.innerHTML = window.EnemyCatalog.DIFFICULTY_ORDER.map((id) => {
    const d = window.EnemyCatalog.getDifficulty(id);
    const active = onlineLobby.difficulty === d.id ? 'active' : '';
    return `
      <button type="button" class="lobby-pill-btn diff-${d.id} ${active}" data-lobby-diff="${d.id}" title="${d.short}">
        ${d.name}
      </button>
    `;
  }).join('');

  for (const btn of ui.lobbyDiffList.querySelectorAll('.lobby-pill-btn')) {
    btn.addEventListener('click', () => {
      hostSetLobbyDifficulty(btn.dataset.lobbyDiff);
    });
  }
}

function renderLobbyPveStageSelect() {
  if (!ui.lobbyPveStageSelect) return;
  const opts = getPveStageOptions();
  const cur = sanitizePveStageId(onlineLobby.pveStage || 'castle_auto');
  onlineLobby.pveStage = cur;
  if (ui.lobbyPveStageSelect.options.length !== opts.length) {
    ui.lobbyPveStageSelect.innerHTML = opts
      .map((o) => `<option value="${o.id}">${o.label}</option>`)
      .join('');
  }
  ui.lobbyPveStageSelect.value = cur;
}

function syncLobbyPodiumsDom(connectedIds, myId, pings, showReadyState, totalPlayers, isPrep) {
  if (!ui.lobbyPlayersList) return;
  const showWaitingSlot = connectedIds.length === 1;
  const layoutKey = `${connectedIds.join(',')}|${myId}|${showWaitingSlot ? 'w' : ''}`;

  if (lobbyPodiumLayoutKey !== layoutKey) {
    lobbyPodiumLayoutKey = layoutKey;
    const colsClass = connectedIds.length >= 3 ? 'cols-3' : 'cols-2';
    ui.lobbyPlayersList.className = `lobby-podiums-grid ${colsClass}`;

    let html = connectedIds
      .map((pid) => {
        const preset = PLAYER_PRESETS[pid] || { palette: 'steel' };
        const roleLabel = pid === 'p1' ? 'ХОСТ (P1)' : pid === 'p2' ? 'ГОСТЬ (P2)' : 'ГОСТЬ (P3)';
        const isMe = pid === myId;
        const youTag = isMe ? '<span class="you-badge">ВЫ</span>' : '';
        const actionsHtml = isMe
          ? `
            <div class="lobby-podium-btn-row">
              <button type="button" class="lobby-podium-btn" data-podium-action="pick" data-pid="${pid}">Выбрать героя</button>
              <button type="button" class="lobby-podium-btn" data-podium-action="info" data-pid="${pid}">Подробнее</button>
            </div>
            <button type="button" id="btn-lobby-ready" class="primary-btn lobby-ready-btn">ГОТОВ</button>
          `
          : `
            <div class="lobby-podium-btn-row single">
              <button type="button" class="lobby-podium-btn" data-podium-action="info" data-pid="${pid}">Подробнее</button>
            </div>
          `;

        return `
          <div class="lobby-podium-card ${isMe ? 'is-me' : ''}" data-podium-pid="${pid}">
            <div class="lobby-podium-head">
              <div class="lobby-podium-identity">
                <span class="palette-dot palette-${preset.palette}"></span>
                <span class="lobby-podium-role">${roleLabel}</span>
                ${youTag}
                <span class="lobby-slot-ping" data-podium-ping="${pid}"></span>
              </div>
              <span class="lobby-status-badge" data-podium-status="${pid}">ВЫБИРАЕТ</span>
            </div>
            <div class="lobby-podium-stage">
              <canvas class="lobby-podium-canvas" width="250" height="295" data-pid="${pid}" data-hero-id="knight" title="Потяните, чтобы повернуть героя"></canvas>
            </div>
            <div class="lobby-podium-meta">
              <div class="lobby-podium-hero-name" data-podium-hero-name="${pid}">—</div>
              <div class="lobby-podium-hero-role" data-podium-hero-role="${pid}"></div>
            </div>
            <div class="lobby-podium-actions">
              ${actionsHtml}
            </div>
          </div>
        `;
      })
      .join('');

    if (showWaitingSlot) {
      html += `
        <div class="lobby-podium-card empty">
          <div class="lobby-podium-empty-inner">
            <div class="lobby-podium-empty-icon">+</div>
            <div class="lobby-podium-empty-title">ОЖИДАНИЕ ДРУГА</div>
            <div class="lobby-podium-empty-sub">Отправьте код комнаты (до 3 игроков)</div>
          </div>
        </div>
      `;
    }

    ui.lobbyPlayersList.innerHTML = html;

    // Привязываем вращение мышкой / тачем для каждого подиума
    for (const c of ui.lobbyPlayersList.querySelectorAll('canvas.lobby-podium-canvas')) {
      c.addEventListener('pointerdown', (e) => {
        const pid = c.dataset.pid;
        const st = lobbyPodiumState[pid];
        if (!st) return;
        st.dragging = true;
        st.auto = false;
        st.lastX = e.clientX;
        lobbyPodiumDraggingPid = pid;
      });
    }

    // Привязываем кнопки «Выбрать героя» и «Подробнее»
    for (const btn of ui.lobbyPlayersList.querySelectorAll('[data-podium-action]')) {
      btn.addEventListener('click', () => {
        const act = btn.dataset.podiumAction;
        const pid = btn.dataset.pid;
        if (act === 'pick') {
          openLobbyHeroPicker();
        } else if (act === 'info') {
          const sl = onlineLobby.players[pid];
          const hid = (sl && sl.heroId) || playerHeroChoices[pid] || 'knight';
          openLobbyHeroInfo(hid);
        }
      });
    }

    // Актуализируем ссылку ui.btnLobbyReady и обработчик клика
    ui.btnLobbyReady = document.getElementById('btn-lobby-ready');
    if (ui.btnLobbyReady) {
      ui.btnLobbyReady.addEventListener('click', () => {
        toggleMyLobbyReady();
      });
    }
  }

  // Точечное обновление данных каждого подиума без пересоздания <canvas>
  for (const pid of connectedIds) {
    const slot = onlineLobby.players[pid];
    const card = ui.lobbyPlayersList.querySelector(`.lobby-podium-card[data-podium-pid="${pid}"]`);
    if (!card || !slot) continue;

    const isHostSlot = pid === 'p1';
    const isReady = !isHostSlot && !!slot.ready && showReadyState;
    card.classList.toggle('is-ready', isReady);

    const pingEl = card.querySelector(`[data-podium-ping="${pid}"]`);
    if (pingEl) {
      pingEl.textContent = pid !== 'p1' && pings[pid] != null ? `${pings[pid]} мс` : '';
    }

    const statusEl = card.querySelector(`[data-podium-status="${pid}"]`);
    if (statusEl) {
      statusEl.classList.toggle('hidden', !showReadyState);
      if (showReadyState) {
        if (isHostSlot) {
          statusEl.textContent = slot.picking ? 'ВЫБИРАЕТ' : 'ХОСТ';
          statusEl.classList.toggle('ready', false);
          statusEl.classList.toggle('picking', !!slot.picking);
          statusEl.classList.toggle('host', !slot.picking);
        } else {
          statusEl.textContent = isReady ? 'ГОТОВ' : 'ВЫБИРАЕТ';
          statusEl.classList.toggle('ready', isReady);
          statusEl.classList.toggle('picking', !isReady);
          statusEl.classList.toggle('host', false);
        }
      }
    }

    const heroId = (slot.heroId && window.HeroCatalog && window.HeroCatalog.HERO_CLASSES[slot.heroId])
      ? slot.heroId
      : playerHeroChoices[pid] || 'knight';
    const h = window.HeroCatalog ? window.HeroCatalog.getHero(heroId) : null;

    const c = card.querySelector('canvas.lobby-podium-canvas');
    if (c) {
      c.dataset.heroId = heroId;
    }

    const nameEl = card.querySelector(`[data-podium-hero-name="${pid}"]`);
    const roleEl = card.querySelector(`[data-podium-hero-role="${pid}"]`);
    if (nameEl) {
      nameEl.textContent = slot.picking ? 'Выбирает героя...' : h ? h.name : '—';
      nameEl.classList.toggle('picking', !!slot.picking);
    }
    if (roleEl) {
      roleEl.textContent = slot.picking ? '' : h ? h.shortRole : '';
    }
  }

  // Обновление состояния акцентной кнопки: у хоста «НАЧАТЬ БОЙ», у гостей «ГОТОВ / ОТМЕНА»
  ui.btnLobbyReady = document.getElementById('btn-lobby-ready');
  if (ui.btnLobbyReady) {
    ui.btnLobbyReady.classList.toggle('hidden', !isPrep);
    if (isPrep) {
      const mySlot = onlineLobby.players[myId];
      const amHost = isLobbyHost();
      if (amHost) {
        const { totalGuests, readyGuests, allGuestsReady } = getLobbyGuestReadiness();
        ui.btnLobbyReady.classList.remove('is-ready');
        if (totalPlayers < 2 || totalGuests < 1) {
          ui.btnLobbyReady.disabled = true;
          ui.btnLobbyReady.classList.remove('is-start-ready');
          ui.btnLobbyReady.textContent = 'ЖДЁМ ДРУГА (2+)';
        } else if (!mySlot || !mySlot.heroChosen || mySlot.picking) {
          ui.btnLobbyReady.disabled = true;
          ui.btnLobbyReady.classList.remove('is-start-ready');
          ui.btnLobbyReady.textContent = 'ВЫБЕРИТЕ ГЕРОЯ';
        } else if (!allGuestsReady) {
          ui.btnLobbyReady.disabled = true;
          ui.btnLobbyReady.classList.remove('is-start-ready');
          ui.btnLobbyReady.textContent = `ОЖИДАНИЕ ГОТОВНОСТИ (${readyGuests}/${totalGuests})...`;
        } else {
          ui.btnLobbyReady.disabled = false;
          ui.btnLobbyReady.classList.add('is-start-ready');
          ui.btnLobbyReady.textContent = 'НАЧАТЬ БОЙ ▶';
        }
      } else {
        ui.btnLobbyReady.classList.remove('is-start-ready');
        if (totalPlayers < 2) {
          ui.btnLobbyReady.disabled = true;
          ui.btnLobbyReady.classList.remove('is-ready');
          ui.btnLobbyReady.textContent = 'ЖДЁМ ДРУГА (2+)';
        } else if (!mySlot || !mySlot.heroChosen || mySlot.picking) {
          ui.btnLobbyReady.disabled = true;
          ui.btnLobbyReady.classList.remove('is-ready');
          ui.btnLobbyReady.textContent = 'ВЫБЕРИТЕ ГЕРОЯ';
        } else if (mySlot.ready) {
          ui.btnLobbyReady.disabled = false;
          ui.btnLobbyReady.classList.add('is-ready');
          ui.btnLobbyReady.textContent = 'ОТМЕНА';
        } else {
          ui.btnLobbyReady.disabled = false;
          ui.btnLobbyReady.classList.remove('is-ready');
          ui.btnLobbyReady.textContent = 'ГОТОВ';
        }
      }
    }
  }
}

function syncLobbyUi() {
  const online = net.isOnline();
  const inRoom = isInOnlineRoom();
  const isHostRoom = isLobbyHost();
  const isWaitingHost = !online && net.role === 'host' && (net.peer || net.rtc);

  ui.netDot.className = `status-dot ${online ? 'online' : isWaitingHost ? 'waiting' : 'offline'}`;
  ui.netDot.classList.toggle('hidden', !online && !isWaitingHost);

  if (ui.netModalTitle) {
    ui.netModalTitle.textContent = inRoom ? 'ЛОББИ КОМНАТЫ' : 'ОНЛАЙН-АРЕНА';
  }
  const netCard = ui.netModal ? ui.netModal.querySelector('.net-card') : null;
  if (netCard) {
    netCard.classList.toggle('net-card-lobby', inRoom);
  }
  if (ui.netStatusBar) {
    const isErr = ui.netStatusBar.classList.contains('err');
    ui.netStatusBar.classList.toggle('hidden', inRoom && !isErr);
  }
  ui.netConnectedBox.classList.toggle('hidden', !inRoom);
  ui.netConnectPanels.classList.toggle('hidden', inRoom);

  if (inRoom) {
    const myId = getMyPlayerId();
    const connectedIds = ['p1', 'p2', 'p3'].filter((id) => !!onlineLobby.players[id]);
    if (connectedIds.length === 0) {
      connectedIds.push(myId || 'p1');
    }
    const totalPlayers = Math.max(1, connectedIds.length);
    const roleStr = isHostRoom ? 'ХОСТ (P1)' : `ГОСТЬ (${myId.toUpperCase()})`;
    ui.connectedSummary.textContent = `${roleStr} • ${totalPlayers}/3`;

    const codeStr = onlineLobby.roomCode || net.roomCode || '';
    if (ui.lobbyRoomCodeWrap && ui.lobbyRoomCode) {
      ui.lobbyRoomCodeWrap.classList.toggle('hidden', !codeStr);
      if (codeStr) ui.lobbyRoomCode.textContent = codeStr;
    }

    const isInMatch = onlineLobby.phase === 'in_match';
    const isPrep = !isInMatch;
    const isPvp = onlineLobby.mode === 'pvp';
    const pings = net.getGuestPings();

    // Подиумы игроков с 360°-модельками
    if (ui.lobbyPlayersList) {
      ui.lobbyPlayersList.classList.toggle('hidden', isInMatch);
      if (!isInMatch) {
        syncLobbyPodiumsDom(connectedIds, myId, pings, true, totalPlayers, isPrep);
      }
    }

    // Статус ожидания запуска от хоста (показывается гостям, когда все гости готовы)
    if (ui.lobbyCountdownBanner) {
      const { allGuestsReady } = getLobbyGuestReadiness();
      const showWaitingHostStart = isPrep && !isHostRoom && allGuestsReady;
      ui.lobbyCountdownBanner.classList.toggle('hidden', !showWaitingHostStart);
      if (showWaitingHostStart) {
        ui.lobbyCountdownBanner.textContent = 'ВСЕ ГОТОВЫ! ОЖИДАНИЕ ЗАПУСКА ОТ ХОСТА...';
      }
    }

    // Нижняя панель настроек матча (интерактивна ТОЛЬКО у хоста; у гостей — только чтение)
    if (ui.lobbyPrepBox) {
      ui.lobbyPrepBox.classList.toggle('hidden', !isPrep);
      if (isPrep) {
        if (ui.lobbyModeSegmented) {
          ui.lobbyModeSegmented.classList.toggle('hidden', !isHostRoom);
        }
        if (ui.lobbyModeReadonly) {
          ui.lobbyModeReadonly.classList.toggle('hidden', isHostRoom);
          if (!isHostRoom) {
            ui.lobbyModeReadonly.textContent = isPvp ? 'Дуэль (PvP)' : 'Кооп (PvE)';
          }
        }
        if (ui.btnLobbyModeCoop) {
          ui.btnLobbyModeCoop.classList.toggle('active', !isPvp);
          ui.btnLobbyModeCoop.disabled = !isHostRoom;
        }
        if (ui.btnLobbyModePvp) {
          ui.btnLobbyModePvp.classList.toggle('active', isPvp);
          ui.btnLobbyModePvp.disabled = !isHostRoom;
        }

        // PvE: сложность и этап/арена (БЕЗ JJK)
        if (ui.lobbyPveSettings) {
          ui.lobbyPveSettings.classList.toggle('hidden', isPvp);
          if (!isPvp) {
            if (ui.lobbyDiffList) ui.lobbyDiffList.classList.toggle('hidden', !isHostRoom);
            if (ui.lobbyDiffReadonly) ui.lobbyDiffReadonly.classList.toggle('hidden', isHostRoom);
            if (isHostRoom) {
              renderLobbyDiffButtons();
            } else if (ui.lobbyDiffReadonly) {
              const d = window.EnemyCatalog.getDifficulty(onlineLobby.difficulty || 'normal');
              ui.lobbyDiffReadonly.textContent = d.name;
            }

            if (ui.lobbyPveStageSelect) ui.lobbyPveStageSelect.classList.toggle('hidden', !isHostRoom);
            if (ui.lobbyPveStageReadonly) ui.lobbyPveStageReadonly.classList.toggle('hidden', isHostRoom);
            if (isHostRoom) {
              renderLobbyPveStageSelect();
            } else if (ui.lobbyPveStageReadonly) {
              const opts = getPveStageOptions();
              const cur = sanitizePveStageId(onlineLobby.pveStage || 'castle_auto');
              const found = opts.find((o) => o.id === cur);
              ui.lobbyPveStageReadonly.textContent = found ? found.label : 'Этап I: Цитадель Пепла';
            }
          }
        }

        // PvP: выбор PvP-арены (JJK только при isJjkUnlocked)
        if (ui.pvpMapBar) {
          ui.pvpMapBar.classList.toggle('hidden', !isPvp);
          if (isPvp) {
            const safeMap = sanitizePvpMapId(onlineLobby.pvpMap || 'auto');
            if (safeMap !== onlineLobby.pvpMap) {
              onlineLobby.pvpMap = safeMap;
            }
            if (ui.mapSelectList) ui.mapSelectList.classList.toggle('hidden', !isHostRoom);
            if (ui.lobbyMapReadonly) ui.lobbyMapReadonly.classList.toggle('hidden', isHostRoom);
            if (isHostRoom) {
              selectedMapPref = safeMap;
              renderMapSelectButtons();
            } else if (ui.lobbyMapReadonly) {
              const mName =
                safeMap === 'auto'
                  ? 'Авто (случайная)'
                  : window.MapCatalog && window.MapCatalog.MAPS[safeMap]
                    ? window.MapCatalog.MAPS[safeMap].name
                    : safeMap;
              ui.lobbyMapReadonly.textContent = mName;
            }
          }
        }
      }
    }

    if (ui.lobbyInMatchBox) {
      ui.lobbyInMatchBox.classList.toggle('hidden', !isInMatch);
      if (isInMatch) {
        if (ui.lobbyInMatchText) {
          ui.lobbyInMatchText.textContent = `Идёт бой • Режим: ${gameMode === 'pvp' ? 'Дуэль (PvP)' : 'Кооп (PvE)'}.`;
        }
        if (ui.btnLobbyReturnFromMatch) {
          ui.btnLobbyReturnFromMatch.classList.toggle('hidden', !isHostRoom);
        }
      }
    }

    if (isLobbyPodiumVisible()) {
      startLobbyPodiumLoop();
    } else {
      stopLobbyPodiumLoop();
    }
  } else {
    stopLobbyPodiumLoop();
  }
  if (typeof syncTrainingEntryButtons === 'function') syncTrainingEntryButtons();
}

let hasStartedGame = false;
let netOpenedFromMenu = false;
let settingsOpenedFromMenu = false;
let progressOpenedFromMenu = false;
let progressResetArmed = false;
let progressResetTimer = null;
let previewHeroId = playerHeroChoices.p1 || 'knight';
let previewYaw = 0.25;
let previewAutoRotate = true;
let previewDragActive = false;
let previewDragLastX = 0;
let previewTime = 0;
const previewCtx = ui.heroPreviewCanvas ? ui.heroPreviewCanvas.getContext('2d') : null;

function isMainMenuOpen() {
  return !ui.mainMenu.classList.contains('hidden');
}

function isHeroSelectOpen() {
  return !ui.heroSelectModal.classList.contains('hidden');
}

function isMatchSetupOpen() {
  return ui.matchSetupModal && !ui.matchSetupModal.classList.contains('hidden');
}

function isDevModalOpen() {
  return ui.devModal && !ui.devModal.classList.contains('hidden');
}

function isSettingsOpen() {
  return !ui.settingsModal.classList.contains('hidden');
}

function isProgressModalOpen() {
  return !!(ui.progressModal && !ui.progressModal.classList.contains('hidden'));
}

function isNetModalOpen() {
  return !ui.netModal.classList.contains('hidden');
}

function isAnyModalOpen() {
  return (
    isMainMenuOpen() ||
    isHeroSelectOpen() ||
    isMatchSetupOpen() ||
    isHeroDetailsOpen() ||
    isLobbyHeroInfoOpen() ||
    isSettingsOpen() ||
    isProgressModalOpen() ||
    isNetModalOpen() ||
    isDevModalOpen() ||
    (typeof isAltarModalOpen === 'function' && isAltarModalOpen())
  );
}

const PROGRESS_DIFF_META = {
  easy: { label: 'Лёгкая', icon: '🛡', cls: 'medal-easy' },
  normal: { label: 'Обычная', icon: '⚔', cls: 'medal-normal' },
  hard: { label: 'Сложная', icon: '♛', cls: 'medal-hard' }
};

let heroSelectPage = 0;

function getHeroSelectPages() {
  const pages = [
    { id: 'classic', label: 'Классика', heroes: window.HeroCatalog.HERO_ORDER || [] }
  ];
  if (isJjkUnlocked() && Array.isArray(window.HeroCatalog.SECRET_HERO_ORDER) && window.HeroCatalog.SECRET_HERO_ORDER.length > 0) {
    pages.push({ id: 'jjk', label: 'Магическая битва', heroes: window.HeroCatalog.SECRET_HERO_ORDER });
  }
  if (isFriendsHeroesUnlocked() && Array.isArray(window.HeroCatalog.FRIENDS_HERO_ORDER) && window.HeroCatalog.FRIENDS_HERO_ORDER.length > 0) {
    pages.push({ id: 'friends', label: 'Свои герои', heroes: window.HeroCatalog.FRIENDS_HERO_ORDER });
  }
  return pages;
}

function syncHeroConfirmButton() {
  if (!ui.btnHeroConfirm) return;
  if (heroSelectBrowseOnly) {
    ui.btnHeroConfirm.disabled = false;
    ui.btnHeroConfirm.textContent = '👁 ВЕРНУТЬСЯ К ПРОСМОТРУ БОЯ';
    ui.btnHeroConfirm.title = 'Закрыть справочник и вернуться к наблюдению за боем';
    return;
  }
  if (heroSelectOnlineMode && isCoopNoDuplicatesActive()) {
    const takenMap = getTakenCoopHeroesMap(getMyPlayerId());
    const ownerPid = takenMap[previewHeroId];
    if (ownerPid) {
      ui.btnHeroConfirm.disabled = true;
      ui.btnHeroConfirm.textContent = `ЗАНЯТ (${ownerPid.toUpperCase()})`;
      ui.btnHeroConfirm.title = 'Этот герой уже выбран союзником';
      return;
    }
  }
  ui.btnHeroConfirm.disabled = false;
  ui.btnHeroConfirm.textContent = heroSelectOnlineMode ? 'ВЫБРАТЬ ГЕРОЯ' : 'ДАЛЕЕ: СЛОЖНОСТЬ ▶';
  ui.btnHeroConfirm.title = '';
}

function renderHeroListButtons() {
  const progData = window.ProgressStore ? window.ProgressStore.getData() : null;
  const pages = getHeroSelectPages();
  if (heroSelectPage >= pages.length || heroSelectPage < 0) {
    heroSelectPage = 0;
  }
  const activePage = pages[heroSelectPage] || pages[0];
  const pageHeroes = activePage ? activePage.heroes : [];
  const takenMap = heroSelectOnlineMode && isCoopNoDuplicatesActive() ? getTakenCoopHeroesMap(getMyPlayerId()) : {};

  const itemsHtml = pageHeroes.map((hid) => {
    const h = window.HeroCatalog.getHero(hid);
    const active = hid === previewHeroId ? 'active' : '';
    const takenBy = takenMap[hid] || '';
    const takenCls = takenBy ? 'hero-taken' : '';
    const takenBadge = takenBy
      ? `<div class="hero-taken-badge" title="Этот герой уже выбран союзником">ЗАНЯТ (${takenBy.toUpperCase()})</div>`
      : '';
    const hp = progData && progData.heroes ? progData.heroes[hid] : null;
    const diffMeta = hp && hp.bestDiff ? PROGRESS_DIFF_META[hp.bestDiff] : null;
    const winsBadge =
      hp && hp.wins > 0
        ? `<em class="hero-wins-count" title="Побед в Главе I: ${hp.wins}">×${hp.wins}</em>`
        : '';
    const medalHtml = diffMeta
      ? `<div class="hero-medal ${diffMeta.cls}" title="Глава I пройдена (${diffMeta.label})">${diffMeta.icon} ${diffMeta.label}</div>`
      : '';
    return `
      <button class="hero-item ${active} ${takenCls}" data-hero="${hid}">
        <div class="hero-item-head">
          <strong>${h.name}</strong>
          ${winsBadge}
        </div>
        <span>${h.shortRole}</span>
        ${takenBadge}
        ${medalHtml}
      </button>
    `;
  }).join('');

  const pagerHtml =
    pages.length > 1
      ? `
      <div class="hero-page-bar">
        <button type="button" class="hero-page-btn" data-dir="-1" title="Предыдущая страница">◀</button>
        <span class="hero-page-num" title="${activePage.label}">${activePage.label} (${heroSelectPage + 1}/${pages.length})</span>
        <button type="button" class="hero-page-btn" data-dir="1" title="Следующая страница">▶</button>
      </div>
    `
      : '';

  ui.heroList.innerHTML = itemsHtml + pagerHtml;

  for (const btn of ui.heroList.querySelectorAll('.hero-item')) {
    btn.addEventListener('click', () => {
      selectPreviewHero(btn.dataset.hero);
    });
  }

  for (const pbtn of ui.heroList.querySelectorAll('.hero-page-btn')) {
    pbtn.addEventListener('click', () => {
      const dir = Number(pbtn.dataset.dir) || 1;
      heroSelectPage = (heroSelectPage + dir + pages.length) % pages.length;
      renderHeroListButtons();
    });
  }
}

function getDisplayHeroForUi(hero) {
  return window.HeroSimpleCatalog && typeof window.HeroSimpleCatalog.getDisplayHero === 'function'
    ? window.HeroSimpleCatalog.getDisplayHero(hero)
    : hero;
}

function selectPreviewHero(hid) {
  previewHeroId = window.HeroCatalog.getHero(hid).id;
  const pages = getHeroSelectPages();
  const foundIdx = pages.findIndex((pg) => pg.heroes.includes(previewHeroId));
  heroSelectPage = foundIdx >= 0 ? foundIdx : 0;
  const h = getDisplayHeroForUi(window.HeroCatalog.getHero(previewHeroId));
  renderHeroListButtons();

  ui.heroInfoRole.textContent = h.shortRole.toUpperCase();
  ui.heroInfoName.textContent = h.name;
  ui.heroInfoDesc.textContent = h.desc;

  ui.hsHp.style.width = `${h.statsBars.hp}%`;
  ui.hsHpNum.textContent = String(h.hp);
  ui.hsStam.style.width = `${h.statsBars.stam}%`;
  ui.hsStamNum.textContent = String(h.stamina);
  ui.hsSpd.style.width = `${h.statsBars.spd}%`;
  ui.hsSpdNum.textContent = String(h.moveSpeed);
  ui.hsDmg.style.width = `${h.statsBars.dmg}%`;
  ui.hsDmgNum.textContent = String(h.attackDamage);

  ui.heroLmbDesc.textContent = h.lmbDesc;
  ui.heroRmbDesc.textContent = h.rmbDesc;
  if (ui.heroSkillDesc) {
    const skillText = h.skillDesc || '—';
    ui.heroSkillDesc.textContent = h.superDesc ? `${skillText} • R: ${h.superDesc}` : skillText;
  }
  if (ui.heroPassiveDesc) ui.heroPassiveDesc.textContent = h.passiveDesc || '—';
  syncHeroConfirmButton();
}

function renderMapSelectButtons() {
  if (!ui.mapSelectList) return;
  const visibleMapIds = getVisiblePvpMapIds();
  selectedMapPref = sanitizePvpMapId(selectedMapPref);
  try {
    window.localStorage.setItem(MAP_STORAGE_KEY, selectedMapPref);
  } catch (_err) {}

  const options = [
    { id: 'auto', name: 'Авто', desc: 'Случайная PvP-арена', isJjk: false },
    ...visibleMapIds.map((id) => {
      const m = window.MapCatalog.getMap(id);
      return { id: m.id, name: m.name.replace(/\s*—\s*36×24$/, ''), desc: m.shortDesc, isJjk: !!m.isLargeJjkArena };
    })
  ];
  ui.mapSelectList.innerHTML = options
    .map(
      (opt) => `
        <button type="button" class="lobby-pill-btn map-btn ${opt.isJjk ? 'map-btn-jjk' : ''} ${selectedMapPref === opt.id ? 'active' : ''}" data-map="${opt.id}" title="${opt.desc}">
          ${opt.name}
        </button>
      `
    )
    .join('');

  for (const btn of ui.mapSelectList.querySelectorAll('.map-btn')) {
    btn.addEventListener('click', () => {
      selectedMapPref = sanitizePvpMapId(btn.dataset.map);
      try {
        window.localStorage.setItem(MAP_STORAGE_KEY, selectedMapPref);
      } catch (_err) {}
      if (isLobbyHost()) {
        hostSetLobbyPvpMap(selectedMapPref);
      } else {
        renderMapSelectButtons();
      }
    });
  }
}

function renderDiffInfoBox(diffId) {
  if (!ui.diffInfoBox) return;
  const d = window.EnemyCatalog.getDifficulty(diffId);
  ui.diffInfoBox.innerHTML = `
    <div class="diff-info-head">
      <strong>${d.name.toUpperCase()}</strong>
      <span>${d.summary}</span>
    </div>
    <ul class="diff-info-list">
      ${d.details.map((line) => `<li>${line}</li>`).join('')}
    </ul>
  `;
}

function renderDiffSelectButtons() {
  if (!ui.diffSelectList) return;
  ui.diffSelectList.innerHTML = window.EnemyCatalog.DIFFICULTY_ORDER.map((id) => {
    const d = window.EnemyCatalog.getDifficulty(id);
    return `
      <button class="diff-btn diff-${d.id} ${selectedDifficulty === d.id ? 'active' : ''}" data-diff="${d.id}">
        <strong>${d.name}</strong>
        <span>${d.short}</span>
      </button>
    `;
  }).join('');

  for (const btn of ui.diffSelectList.querySelectorAll('.diff-btn')) {
    btn.addEventListener('click', () => {
      selectedDifficulty = btn.dataset.diff;
      try {
        window.localStorage.setItem(DIFF_STORAGE_KEY, selectedDifficulty);
      } catch (_err) {}
      if (window.ProgressStore) {
        window.ProgressStore.setLastChoice(playerHeroChoices.p1, selectedDifficulty);
      }
      renderDiffSelectButtons();
      renderDiffInfoBox(selectedDifficulty);
    });
    btn.addEventListener('mouseenter', () => renderDiffInfoBox(btn.dataset.diff));
    btn.addEventListener('focus', () => renderDiffInfoBox(btn.dataset.diff));
    btn.addEventListener('mouseleave', () => renderDiffInfoBox(selectedDifficulty));
  }

  renderDiffInfoBox(selectedDifficulty);
}

function openHeroSelect(forOnline = false, browseOnly = false) {
  heroSelectBrowseOnly = !!browseOnly;
  heroSelectOnlineMode = !heroSelectBrowseOnly && !!forOnline;
  const myId = getMyPlayerId();
  const me = typeof getMyPlayer === 'function' ? getMyPlayer() : null;
  const lobbySlot = heroSelectOnlineMode ? onlineLobby.players[myId] : null;
  previewHeroId = heroSelectBrowseOnly
    ? (me && me.heroClass) || playerHeroChoices[myId] || savedLocalHero || 'knight'
    : (lobbySlot && lobbySlot.heroId) || playerHeroChoices[myId] || savedLocalHero || 'knight';
  previewYaw = 0.25;
  selectPreviewHero(previewHeroId);
  if (!heroSelectBrowseOnly) {
    closeMainMenu();
    closeMatchSetup();
  }
  if (heroSelectOnlineMode) {
    stopLobbyPodiumLoop();
    closeLobbyHeroInfo();
    ui.netModal.classList.add('hidden');
  }

  if (ui.heroSelectTitle) {
    ui.heroSelectTitle.textContent = heroSelectBrowseOnly ? 'СПРАВОЧНИК ГЕРОЕВ' : 'ВЫБОР ГЕРОЯ';
  }
  if (ui.heroSelectSubtitle) {
    ui.heroSelectSubtitle.textContent = heroSelectBrowseOnly
      ? 'РЕЖИМ НАБЛЮДЕНИЯ • БОЙ ПРОДОЛЖАЕТСЯ НА ФОНЕ'
      : heroSelectOnlineMode
        ? 'ОНЛАЙН-ЛОББИ • ВЫБЕРИТЕ ГЕРОЯ ДЛЯ МАТЧА'
        : '7 КЛАССОВ • ОСМОТРИТЕ ГЕРОЯ ПЕРЕД БОЕМ';
  }
  if (ui.btnHeroBack) {
    ui.btnHeroBack.textContent = heroSelectBrowseOnly
      ? '◀ К ПРОСМОТРУ БОЯ'
      : heroSelectOnlineMode
        ? '◀ НАЗАД В ЛОББИ'
        : 'НАЗАД В МЕНЮ';
  }
  syncHeroConfirmButton();
  if (ui.btnHeroTraining) {
    const hideTraining = heroSelectOnlineMode || heroSelectBrowseOnly;
    ui.btnHeroTraining.classList.toggle('hidden', hideTraining);
    const footer = ui.btnHeroTraining.closest('.hero-footer');
    if (footer) footer.classList.toggle('hero-footer-3', !hideTraining);
  }

  if (typeof syncTrainingEntryButtons === 'function') syncTrainingEntryButtons();
  ui.heroSelectModal.classList.remove('hidden');
}

function renderChapterSelectButtons() {
  if (!ui.chapterSelectList || !window.MapCatalog || !window.MapCatalog.CHAPTERS) return;
  const order = window.MapCatalog.CHAPTER_ORDER || ['castle', 'ch2_forest'];
  const ch2Unlocked = typeof isChapter2Unlocked === 'function' && isChapter2Unlocked();
  if (!window.MapCatalog.CHAPTERS[selectedChapterId] || (selectedChapterId === 'ch2_forest' && !ch2Unlocked)) {
    selectedChapterId = 'castle';
  }
  const activeCh = window.MapCatalog.CHAPTERS[selectedChapterId] || window.MapCatalog.CHAPTERS.castle;
  if (ui.setupChapterSubtitle && activeCh) {
    ui.setupChapterSubtitle.textContent = activeCh.subtitle || activeCh.title.toUpperCase();
  }
  ui.chapterSelectList.innerHTML = order
    .map((cid) => {
      const ch = window.MapCatalog.CHAPTERS[cid];
      if (!ch) return '';
      const isLocked = cid === 'ch2_forest' && !ch2Unlocked;
      if (isLocked) {
        return `
        <button type="button" class="chapter-btn chapter-${ch.id} locked" data-chapter="${ch.id}" disabled title="Глава II пока закрыта (в разработке)">
          <strong>🔒 ${ch.title}</strong>
          <span>В разработке • Скоро откроется</span>
        </button>
      `;
      }
      return `
        <button type="button" class="chapter-btn chapter-${ch.id} ${selectedChapterId === ch.id ? 'active' : ''}" data-chapter="${ch.id}">
          <strong>${ch.title}</strong>
          <span>${ch.desc}</span>
        </button>
      `;
    })
    .join('');

  for (const btn of ui.chapterSelectList.querySelectorAll('.chapter-btn')) {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.chapter;
      if (!window.MapCatalog.CHAPTERS[cid]) return;
      if (cid === 'ch2_forest' && !(typeof isChapter2Unlocked === 'function' && isChapter2Unlocked())) return;
      selectedChapterId = cid;
      try {
        window.localStorage.setItem(CHAPTER_STORAGE_KEY, selectedChapterId);
      } catch (_err) {}
      renderChapterSelectButtons();
    });
  }
}

function openMatchSetup() {
  const h = window.HeroCatalog.getHero(previewHeroId);
  if (ui.setupHeroBadge) ui.setupHeroBadge.textContent = h.name;
  renderChapterSelectButtons();
  renderDiffSelectButtons();
  closeHeroSelect();
  if (ui.matchSetupModal) ui.matchSetupModal.classList.remove('hidden');
}

function closeMatchSetup() {
  if (ui.matchSetupModal) ui.matchSetupModal.classList.add('hidden');
}

function syncDevWaveBtn() {
  if (!ui.btnDevSkipWave) return;
  const canSkip = hasStartedGame && !gameOver && (gameMode === 'solo' || gameMode === 'coop') && !net.isGuest();
  ui.btnDevSkipWave.disabled = !canSkip;
  ui.btnDevSkipWave.textContent = canSkip
    ? `ПРОПУСТИТЬ ВОЛНУ (${waveNumber} → ${waveNumber + 1}) ▶`
    : 'ПРОПУСТИТЬ ВОЛНУ (ТОЛЬКО В БОЮ)';

  const activeBoss = enemies.find(
    (e) => e.state !== 'dead' && (e.isBoss || e.archetype === 'miniboss_necro' || e.archetype === 'miniboss_paladin')
  );
  const active3Phase = enemies.find(
    (e) =>
      e.state !== 'dead' &&
      (e.archetype === 'miniboss_necro' || e.archetype === 'miniboss_paladin' || e.archetype === 'boss_knight')
  );
  const activeColossus = enemies.find((e) => e.state !== 'dead' && e.archetype === 'boss_knight');
  if (ui.btnDevBossP2) {
    ui.btnDevBossP2.disabled = !canSkip || !activeBoss;
  }
  if (ui.btnDevBossP3) {
    ui.btnDevBossP3.disabled = !canSkip || !active3Phase;
  }
  if (ui.btnDevGotoMiniboss) {
    ui.btnDevGotoMiniboss.disabled = !canSkip;
  }
  if (ui.btnDevGotoRoom) {
    ui.btnDevGotoRoom.disabled = !canSkip;
  }
  if (ui.btnDevGotoBoss) {
    ui.btnDevGotoBoss.disabled = !canSkip;
  }
  if (ui.btnDevColossusS4) {
    ui.btnDevColossusS4.disabled = !canSkip || !activeColossus;
  }
  if (ui.btnDevColossusS5) {
    ui.btnDevColossusS5.disabled = !canSkip || !activeColossus;
  }
  if (ui.devMinibossSelect) {
    ui.devMinibossSelect.value = devState.miniBossPref || 'auto';
  }
  if (ui.btnDevGotoJjkMap) {
    ui.btnDevGotoJjkMap.disabled = net.isGuest();
  }
  if (ui.btnDevSpawnBarrel) {
    ui.btnDevSpawnBarrel.disabled = net.isGuest();
    const inActiveBattle = hasStartedGame && !gameOver && players.length > 0;
    if (!inActiveBattle && devState.guaranteedBarrel) {
      ui.btnDevSpawnBarrel.textContent = '✓ Бочка гарантирована (через 2с в Гл. II)';
    } else {
      ui.btnDevSpawnBarrel.textContent = 'Запустить бочку (Гл. II)';
    }
  }
}

function devSpawnBarrel() {
  if (net.isGuest()) return;
  const inActiveBattle = hasStartedGame && !gameOver && players.length > 0;
  if (inActiveBattle) {
    markRunDevTainted();
    if (typeof spawnRollingBarrel === 'function') {
      spawnRollingBarrel(currentMap);
      emitText(WORLD_W * 0.5, WORLD_H * 0.25, 'БОЧКА ЗАПУЩЕНА!', '#ff9648', 1.15);
    }
    closeDevModal();
  } else {
    devState.guaranteedBarrel = true;
    syncDevWaveBtn();
    addLogLocal('[DEV] Гарантированная бочка активирована: вылетит через 2.0с после старта арены Главы II.', 'gold');
  }
}

function devSkipWave() {
  if (!hasStartedGame || gameOver || net.isGuest() || (gameMode !== 'solo' && gameMode !== 'coop')) return;
  markRunDevTainted();
  advanceToNextRoom();
  syncDevWaveBtn();
}

function devGotoMiniBoss() {
  if (!hasStartedGame || gameOver || net.isGuest() || (gameMode !== 'solo' && gameMode !== 'coop')) return;
  markRunDevTainted();
  if (ui.devMinibossSelect) {
    devState.miniBossPref = ui.devMinibossSelect.value || 'auto';
  }
  waveNumber = 4;
  advanceToNextRoom();
  syncDevWaveBtn();
  closeDevModal();
}

function devGotoBoss() {
  if (!hasStartedGame || gameOver || net.isGuest() || (gameMode !== 'solo' && gameMode !== 'coop')) return;
  markRunDevTainted();
  waveNumber = 9;
  advanceToNextRoom();
  syncDevWaveBtn();
  closeDevModal();
}

function devGotoRoom() {
  if (!hasStartedGame || gameOver || net.isGuest() || (gameMode !== 'solo' && gameMode !== 'coop')) return;
  const roomId = ui.devRoomSelect ? ui.devRoomSelect.value : 'castle_r1';
  const roomObj = roomId && window.MapCatalog.ROOMS ? window.MapCatalog.ROOMS[roomId] : null;
  if (!roomObj) return;
  markRunDevTainted();

  const targetChapter = roomObj.chapterId || 'castle';
  if (targetChapter !== currentChapterId) {
    currentChapterId = targetChapter;
    chapterRoomDeck = window.MapCatalog.buildChapterDeck(null, currentChapterId);
  }

  // Если это арена мини-босса или босса — переносимся напрямую в неё без подмены на колоду обычных залов
  if (roomObj.kind === 'miniboss' || roomObj.kind === 'boss' || roomObj.isMiniBossArena || roomObj.isBossArena) {
    waveNumber = roomObj.kind === 'boss' || roomObj.isBossArena ? 10 : 5;
    doorOpen = false;
    roomTransitionAlpha = 0.85;
    applyArenaMap(roomId);
    renderStaticArena();
    if (typeof clearArenaHazards === 'function') clearArenaHazards();
    placePlayersAtEntrance();
    snapCameraToMe();
    spawnWave(waveNumber);
    if (net.isHost()) sendSnapshot();
    syncHud();
    syncDevWaveBtn();
    closeDevModal();
    return;
  }

  chapterRoomDeck = [roomId, ...chapterRoomDeck.filter((id) => id !== roomId)];
  if (waveNumber % 10 === 4 || waveNumber % 10 === 9) {
    waveNumber = Math.max(0, waveNumber - 1);
  }
  advanceToNextRoom();
  syncDevWaveBtn();
  closeDevModal();
}

function devGotoJjkMap() {
  if (net.isGuest()) return;
  const mapId = ui.devJjkMapSelect ? ui.devJjkMapSelect.value : 'shibuya_station';
  const mapObj = window.MapCatalog && window.MapCatalog.MAPS[mapId];
  if (!mapObj) return;
  selectedMapPref = mapId;
  try {
    window.localStorage.setItem(MAP_STORAGE_KEY, selectedMapPref);
  } catch (_err) {}
  renderMapSelectButtons();
  if (hasStartedGame && !gameOver) {
    markRunDevTainted();
    applyArenaMap(mapId);
    renderStaticArena();
    if (typeof clearProjectilesAndZones === 'function') {
      clearProjectilesAndZones();
    } else {
      projectiles.length = 0;
      slashTrails.length = 0;
      fireZones.length = 0;
      if (typeof jjkDomains !== 'undefined') jjkDomains.length = 0;
      if (typeof jjkSlashes !== 'undefined') jjkSlashes.length = 0;
    }
    const spawns = currentMap.spawns || [];
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p || p.state === 'dead') continue;
      const sp = spawns[i % Math.max(1, spawns.length)] || { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
    }
    emitLog(`[DEV] Загружена JJK-арена: ${mapObj.name}.`, 'gold');
  } else {
    addLogLocal(`[DEV] Выбрана JJK-арена для PvP: ${mapObj.name}.`, 'gold');
  }
  closeDevModal();
}

function devSetBossPhase(targetPhase) {
  if (!hasStartedGame || gameOver || net.isGuest() || (gameMode !== 'solo' && gameMode !== 'coop')) return;
  markRunDevTainted();
  const necro = enemies.find((e) => e.state !== 'dead' && e.archetype === 'miniboss_necro');
  if (necro) {
    const N = window.BossCatalog.NECROMANCER;
    if (targetPhase === 2) {
      necro.necroPhase = 2;
      necro.necroShieldHp = 0;
      necro.necroShieldMax = 0;
      necro.necroShieldTimer = 0;
      necro.necroShieldInvuln = false;
      necro.hp = Math.min(necro.hp, Math.max(1, Math.floor(necro.maxHp * N.phase2HpRatio)));
      necro.moveSpeed = Math.round(N.phase2Speed * getDifficultyCfg().speedMult);
      necro.necroEruptCd = 0.25;
      emitShake(6, 0.2);
      emitSfx('bossRoar');
      emitText(necro.x, necro.y - 48, 'ФАЗА II: ГНЕВ ТЬМЫ!', '#d682ff', 1.25);
      emitLog('[DEV] Некромант переведён во II фазу.', 'gold');
      closeDevModal();
      return;
    }
    if (targetPhase === 3) {
      necro.hp = Math.max(1, Math.floor(necro.maxHp * N.phase3HpRatio));
      startNecroPhase3Cutscene(necro);
      emitLog('[DEV] Некромант переведён в III фазу (кат-сцена + Костяной Голем).', 'gold');
      closeDevModal();
      return;
    }
  }
  const paladin = enemies.find((e) => e.state !== 'dead' && e.archetype === 'miniboss_paladin');
  if (paladin) {
    const P = window.BossCatalog.PALADIN;
    if (targetPhase === 2) {
      paladin.hp = Math.min(paladin.hp, Math.max(1, Math.floor(paladin.maxHp * P.phase2HpRatio)));
      enterPaladinPhase2(paladin);
      emitLog('[DEV] Паладин переведён во II фазу (щит сброшен + руны).', 'gold');
      closeDevModal();
      return;
    }
    if (targetPhase === 3) {
      startPaladinPhase3Cutscene(paladin);
      emitLog('[DEV] Паладин переведён в III фазу (15с кат-сцена 5 епископов).', 'gold');
      closeDevModal();
      return;
    }
  }
  const colossus = enemies.find((e) => e.state !== 'dead' && e.isBoss && e.archetype === 'boss_knight');
  if (colossus) {
    const C = window.BossCatalog.COLOSSUS;
    if (targetPhase === 2) {
      colossus.hp = Math.max(1, Math.floor(colossus.maxHp * C.stage2HpRatio));
      startColossusCutscene(colossus, 'stage2');
      closeDevModal();
    } else if (targetPhase === 3) {
      startColossusCutscene(colossus, 'demon');
      closeDevModal();
    } else if (targetPhase === 4) {
      colossus.colossusStage = 4;
      colossus.name = 'ДЕМОН ПЕПЛА';
      colossus.hp = Math.max(1, Math.floor(colossus.maxHp * C.stage4HpRatio));
      colossus.colossusStage4TotemsBroken = 0;
      colossus.colossusImpsSpawned = false;
      colossus.colossusSpikeStormCd = 0.2;
      spawnColossusTotems(colossus, 6);
      emitLog('[DEV] Демон переведён в этап 30% (6 тотемов + 15 шипов).', 'gold');
      closeDevModal();
    } else if (targetPhase === 5) {
      colossus.hp = Math.max(1, Math.floor(colossus.maxHp * C.stage5HpRatio));
      startColossusCutscene(colossus, 'red_demon');
      closeDevModal();
    }
  }
}

function syncSecretJjkUi() {
  const unlocked = isJjkUnlocked();
  if (ui.btnSecretUnlockJjk) {
    ui.btnSecretUnlockJjk.disabled = unlocked;
    ui.btnSecretUnlockJjk.textContent = unlocked
      ? 'Секретные герои открыты!'
      : 'Открыть секретных героев (Магическая битва)';
  }
  if (ui.secretJjkStatus) {
    ui.secretJjkStatus.classList.toggle('hidden', !unlocked);
  }
  if (ui.btnDevUnlockJjk) {
    ui.btnDevUnlockJjk.disabled = unlocked;
    ui.btnDevUnlockJjk.textContent = unlocked
      ? '✓ Секретные герои (Магическая битва) открыты'
      : 'Открыть секретных героев (Магическая битва)';
  }
}

function handleUnlockJjkHeroes() {
  if (!isJjkUnlocked()) {
    setJjkUnlocked();
    sfx.ensureContext();
    sfx.playByName('parry');
    addLogLocal('Открыты все 10 секретных героев Магической битвы: Годжо, Сукуна, Махорага, Юдзи Итадори, Тодзи Фусигуро, Махито, Хадзимэ Касимо, Киндзи Хакари, Юта Оккоцу и Сугуру Гето!', 'gold');
  }
  syncSecretJjkUi();
  renderMapSelectButtons();
  if (window.GameSettings) {
    applySettingsToUi(window.GameSettings.get());
  }
  if (isHeroSelectOpen()) renderHeroListButtons();
  if (isProgressModalOpen()) renderProgressModal();
  if (typeof renderTrainingHeroSwitcher === 'function') renderTrainingHeroSwitcher();
  if (typeof syncTrainingJjkBlockVisibility === 'function') syncTrainingJjkBlockVisibility();
}

function syncSecretFriendsUi() {
  const unlocked = isFriendsHeroesUnlocked();
  if (ui.btnSecretUnlockFriends) {
    ui.btnSecretUnlockFriends.disabled = unlocked;
    ui.btnSecretUnlockFriends.textContent = unlocked
      ? 'Свои герои открыты!'
      : 'Открыть героев друзей (Свои герои)';
  }
  if (ui.secretFriendsStatus) {
    ui.secretFriendsStatus.classList.toggle('hidden', !unlocked);
  }
  if (ui.btnDevUnlockFriends) {
    ui.btnDevUnlockFriends.disabled = unlocked;
    ui.btnDevUnlockFriends.textContent = unlocked
      ? '✓ Герои друзей (код 777) открыты'
      : 'Открыть героев друзей (код 777)';
  }
}

function handleUnlockFriendsHeroes() {
  if (!isFriendsHeroesUnlocked()) {
    setFriendsHeroesUnlocked();
    sfx.ensureContext();
    sfx.playByName('parry');
    addLogLocal('Открыта секретная вкладка «Свои герои» (код 777): НикитаМекс, Waxidd и Stylenismo доступны в выборе героев и на Полигоне!', 'gold');
  }
  syncSecretFriendsUi();
  if (window.GameSettings) {
    applySettingsToUi(window.GameSettings.get());
  }
  if (isHeroSelectOpen()) renderHeroListButtons();
  if (isProgressModalOpen()) renderProgressModal();
  if (typeof renderTrainingHeroSwitcher === 'function') renderTrainingHeroSwitcher();
}

function openDevModal() {
  if (!ui.devModal) return;
  syncSecretJjkUi();
  syncSecretFriendsUi();
  if (devState.accessLevel === 'full' || devState.unlocked) {
    ui.devLockView.classList.add('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    if (ui.devFriendsView) ui.devFriendsView.classList.add('hidden');
    ui.devControlsView.classList.remove('hidden');
    ui.devGodMode.checked = devState.godMode;
    ui.devInfStamina.checked = devState.infStamina;
    if (ui.devNoDebuffs) ui.devNoDebuffs.checked = devState.noDebuffs;
    if (ui.devInfSkills) ui.devInfSkills.checked = devState.infSkills;
    syncDevWaveBtn();
  } else if (devState.accessLevel === 'secret' && ui.devSecretView) {
    ui.devLockView.classList.add('hidden');
    ui.devControlsView.classList.add('hidden');
    if (ui.devFriendsView) ui.devFriendsView.classList.add('hidden');
    ui.devSecretView.classList.remove('hidden');
  } else if (devState.accessLevel === 'friends' && ui.devFriendsView) {
    ui.devLockView.classList.add('hidden');
    ui.devControlsView.classList.add('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    ui.devFriendsView.classList.remove('hidden');
  } else {
    ui.devLockView.classList.remove('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    if (ui.devFriendsView) ui.devFriendsView.classList.add('hidden');
    ui.devControlsView.classList.add('hidden');
    ui.devPassErr.classList.add('hidden');
    ui.devPassInput.value = '';
    setTimeout(() => ui.devPassInput && ui.devPassInput.focus(), 30);
  }
  ui.devModal.classList.remove('hidden');
}

function closeDevModal() {
  if (ui.devModal) ui.devModal.classList.add('hidden');
}

function tryUnlockDevPanel() {
  if (!ui.devPassInput) return;
  const code = ui.devPassInput.value.trim();
  if (code === '322') {
    devState.accessLevel = 'secret';
    ui.devPassErr.classList.add('hidden');
    ui.devLockView.classList.add('hidden');
    ui.devControlsView.classList.add('hidden');
    if (ui.devFriendsView) ui.devFriendsView.classList.add('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.remove('hidden');
    syncSecretJjkUi();
  } else if (code === '777') {
    devState.accessLevel = 'friends';
    ui.devPassErr.classList.add('hidden');
    ui.devLockView.classList.add('hidden');
    ui.devControlsView.classList.add('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    if (ui.devFriendsView) ui.devFriendsView.classList.remove('hidden');
    syncSecretFriendsUi();
  } else if (code === '223') {
    devState.accessLevel = 'full';
    devState.unlocked = true;
    ui.devPassErr.classList.add('hidden');
    ui.devLockView.classList.add('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    if (ui.devFriendsView) ui.devFriendsView.classList.add('hidden');
    ui.devControlsView.classList.remove('hidden');
    ui.devGodMode.checked = devState.godMode;
    ui.devInfStamina.checked = devState.infStamina;
    if (ui.devNoDebuffs) ui.devNoDebuffs.checked = devState.noDebuffs;
    if (ui.devInfSkills) ui.devInfSkills.checked = devState.infSkills;
    syncSecretJjkUi();
    syncSecretFriendsUi();
    syncDevWaveBtn();
    renderChapterSelectButtons();
    if (typeof renderLobbyUi === 'function') renderLobbyUi();
  } else {
    ui.devPassErr.classList.remove('hidden');
    ui.devPassInput.select();
  }
}

function lockEscapeInFullscreen() {
  try {
    if (navigator.keyboard && typeof navigator.keyboard.lock === 'function') {
      navigator.keyboard.lock(['Escape']).catch(() => {});
    }
  } catch (_) {}
}

function unlockEscapeFromFullscreen() {
  try {
    if (navigator.keyboard && typeof navigator.keyboard.unlock === 'function') {
      navigator.keyboard.unlock();
    }
  } catch (_) {}
}

function syncFullscreenButtons() {
  const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (isFs) lockEscapeInFullscreen();
  else unlockEscapeFromFullscreen();
  if (ui.btnSettingsFullscreen) {
    ui.btnSettingsFullscreen.textContent = isFs ? 'Выйти из полного экрана' : 'Включить полный экран';
  }
}

function toggleFullscreen() {
  const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (isFs) {
    unlockEscapeFromFullscreen();
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } else {
    const targetEl = document.documentElement;
    if (targetEl.requestFullscreen) {
      targetEl.requestFullscreen()
        .then(() => lockEscapeInFullscreen())
        .catch(() => {});
    } else if (targetEl.webkitRequestFullscreen) {
      targetEl.webkitRequestFullscreen();
      lockEscapeInFullscreen();
    }
  }
}

let currentHeroDetailsId = null;
let currentLobbyHeroInfoId = null;

function isHeroDetailsOpen() {
  return ui.heroDetailsModal && !ui.heroDetailsModal.classList.contains('hidden');
}

function openHeroDetails(heroId) {
  if (!ui.heroDetailsModal) return;
  const rawHero = window.HeroCatalog.getHero(heroId);
  currentHeroDetailsId = rawHero.id;
  const h = getDisplayHeroForUi(rawHero);
  const det = h.details || {};
  ui.hdRole.textContent = h.shortRole.toUpperCase();
  ui.hdName.textContent = h.name;
  ui.hdDesc.textContent = h.desc;

  const statItems = [
    { label: 'Здоровье', val: `${h.hp} ОЗ` },
    { label: 'Выносливость', val: h.rageStamina ? `${h.stamina} / ${h.rageStamina}` : `${h.stamina}` },
    { label: 'Скорость', val: `${h.moveSpeed} px/с` },
    { label: 'Перекат', val: `${h.dodgeCost} вын.` },
    { label: 'Базовый урон', val: h.rageDamage ? `${h.attackDamage} / ${h.rageDamage}` : `${h.attackDamage}` },
    { label: 'Дальность', val: `${h.attackReach} px` },
    { label: 'Парирование', val: h.canParry ? 'Да (0.20 с)' : 'Нет' },
    { label: 'Физ. броня', val: h.armor ? `−${Math.round(h.armor * 100)}%` : '0%' }
  ];
  ui.hdStatsGrid.innerHTML = statItems
    .map(
      (st) => `
        <div class="hd-stat-pill">
          <span>${st.label}</span>
          <strong>${st.val}</strong>
        </div>
      `
    )
    .join('');

  const cards = [
    { key: 'ЛКМ', cls: '', data: det.lmb || { title: 'Основная атака', tag: '', bullets: [h.lmbDesc] } },
    { key: 'ПКМ', cls: '', data: det.rmb || { title: 'Особый приём / блок', tag: '', bullets: [h.rmbDesc] } },
    { key: 'E', cls: '', data: det.skill || { title: h.skillName || 'Особое умение', tag: '', bullets: [h.skillDesc || '—'] } }
  ];
  if (det.super || h.superName || h.superDesc) {
    cards.push({
      key: 'R',
      cls: 'hd-super',
      data: det.super || { title: h.superName || 'Супер-приём', tag: '', bullets: [h.superDesc || '—'] }
    });
  }
  cards.push({
    key: 'ПАССИВКА',
    cls: 'hd-passive',
    data: det.passive || { title: 'Пассивное умение', tag: '', bullets: [h.passiveDesc] }
  });
  ui.hdAbilitiesGrid.innerHTML = cards
    .map(
      (c) => `
        <div class="hd-ability-card ${c.cls}">
          <div class="hd-ability-top">
            <span class="hd-ability-key">${c.key}</span>
            <span class="hd-ability-tag">${c.data.tag || ''}</span>
          </div>
          <h4>${c.data.title}</h4>
          <ul class="hd-ability-list">
            ${(c.data.bullets || []).map((b) => `<li>${b}</li>`).join('')}
          </ul>
        </div>
      `
    )
    .join('');

  ui.heroDetailsModal.classList.remove('hidden');
}

function closeHeroDetails() {
  if (ui.heroDetailsModal) ui.heroDetailsModal.classList.add('hidden');
}

function isLobbyHeroInfoOpen() {
  return !!(ui.lobbyHeroInfoModal && !ui.lobbyHeroInfoModal.classList.contains('hidden'));
}

function openLobbyHeroInfo(heroId) {
  if (!ui.lobbyHeroInfoModal || !window.HeroCatalog) return;
  const rawHero = window.HeroCatalog.getHero(heroId || 'knight');
  currentLobbyHeroInfoId = rawHero.id;
  const h = getDisplayHeroForUi(rawHero);
  const det = h.details || {};
  if (ui.lhiRole) ui.lhiRole.textContent = (h.shortRole || '').toUpperCase();
  if (ui.lhiName) ui.lhiName.textContent = h.name;
  if (ui.lhiDesc) ui.lhiDesc.textContent = h.desc || '';

  const energyLabel = usesCursedEnergy(h.id) ? 'Прокл. энергия' : 'Выносливость';
  const statItems = [
    { label: 'Здоровье', val: `${h.hp} ОЗ` },
    { label: energyLabel, val: h.rageStamina ? `${h.stamina} / ${h.rageStamina}` : `${h.stamina}` },
    { label: 'Скорость', val: `${h.moveSpeed} px/с` },
    { label: 'Перекат', val: `${h.dodgeCost} вын.` },
    { label: 'Базовый урон', val: h.rageDamage ? `${h.attackDamage} / ${h.rageDamage}` : `${h.attackDamage}` },
    { label: 'Дальность', val: `${h.attackReach} px` },
    { label: 'Парирование', val: h.canParry ? 'Да (0.20 с)' : 'Нет' },
    { label: 'Физ. броня', val: h.armor ? `−${Math.round(h.armor * 100)}%` : '0%' }
  ];
  if (ui.lhiStatsGrid) {
    ui.lhiStatsGrid.innerHTML = statItems
      .map(
        (st) => `
          <div class="hd-stat-pill">
            <span>${st.label}</span>
            <strong>${st.val}</strong>
          </div>
        `
      )
      .join('');
  }

  const cards = [
    { key: 'ЛКМ', cls: '', data: det.lmb || { title: 'Основная атака', tag: '', bullets: [h.lmbDesc] } },
    { key: 'ПКМ', cls: '', data: det.rmb || { title: 'Особый приём / блок', tag: '', bullets: [h.rmbDesc] } },
    { key: 'E', cls: '', data: det.skill || { title: h.skillName || 'Особое умение', tag: '', bullets: [h.skillDesc || '—'] } }
  ];
  if (det.super || h.superName || h.superDesc) {
    cards.push({
      key: 'R',
      cls: 'hd-super',
      data: det.super || { title: h.superName || 'Супер-приём', tag: '', bullets: [h.superDesc || '—'] }
    });
  }
  cards.push({
    key: 'ПАССИВКА',
    cls: 'hd-passive',
    data: det.passive || { title: 'Пассивное умение', tag: '', bullets: [h.passiveDesc || '—'] }
  });

  if (ui.lhiAbilitiesGrid) {
    ui.lhiAbilitiesGrid.innerHTML = cards
      .map(
        (c) => `
          <div class="hd-ability-card ${c.cls}">
            <div class="hd-ability-top">
              <span class="hd-ability-key">${c.key}</span>
              <span class="hd-ability-tag">${c.data.tag || ''}</span>
            </div>
            <h4>${c.data.title}</h4>
            <ul class="hd-ability-list">
              ${(c.data.bullets || []).map((b) => `<li>${b}</li>`).join('')}
            </ul>
          </div>
        `
      )
      .join('');
  }

  ui.lobbyHeroInfoModal.classList.remove('hidden');
}

function closeLobbyHeroInfo() {
  if (ui.lobbyHeroInfoModal) ui.lobbyHeroInfoModal.classList.add('hidden');
}

function closeHeroSelect() {
  heroSelectBrowseOnly = false;
  closeHeroDetails();
  ui.heroSelectModal.classList.add('hidden');
}

function openMainMenu() {
  const inActiveMatch = hasStartedGame && !gameOver;
  ui.btnMenuPlay.textContent = inActiveMatch ? 'ПРОДОЛЖИТЬ' : 'ИГРАТЬ';
  ui.btnMenuRestart.classList.toggle('hidden', !inActiveMatch);
  if (typeof syncTrainingEntryButtons === 'function') syncTrainingEntryButtons();
  ui.mainMenu.classList.remove('hidden');
}

function closeMainMenu() {
  ui.mainMenu.classList.add('hidden');
}

let activeSettingsTab = 'tab-audio';

function switchSettingsTab(tabId) {
  activeSettingsTab = tabId || 'tab-audio';
  listeningKeybindAction = null;
  if (ui.settingsTabBtns) {
    for (const btn of ui.settingsTabBtns) {
      const isAct = btn.dataset.settingsTab === activeSettingsTab;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    }
  }
  if (ui.settingsTabPanels) {
    for (const panel of ui.settingsTabPanels) {
      panel.classList.toggle('hidden', panel.id !== activeSettingsTab);
    }
  }
}

function openSettingsModal(fromMenu = isMainMenuOpen()) {
  settingsOpenedFromMenu = !!fromMenu;
  switchSettingsTab(activeSettingsTab);
  applySettingsToUi(window.GameSettings.get());
  ui.settingsModal.classList.remove('hidden');
}

function closeSettingsModal(suppressMenuReturn = false) {
  const wasOpen = isSettingsOpen();
  const shouldReturnToMenu = wasOpen && !suppressMenuReturn && (settingsOpenedFromMenu || !hasStartedGame);
  settingsOpenedFromMenu = false;
  listeningKeybindAction = null;
  ui.settingsModal.classList.add('hidden');
  if (shouldReturnToMenu && !isMainMenuOpen()) {
    openMainMenu();
  }
}

function disarmProgressReset() {
  progressResetArmed = false;
  if (progressResetTimer) {
    clearTimeout(progressResetTimer);
    progressResetTimer = null;
  }
  if (ui.btnProgressReset) {
    ui.btnProgressReset.textContent = 'Сбросить прогресс';
    ui.btnProgressReset.classList.remove('armed');
  }
}

function formatProgressDuration(sec) {
  if (sec === null || sec === undefined) return '—';
  return typeof formatMatchTime === 'function' ? formatMatchTime(sec) : `${Number(sec).toFixed(1)} с`;
}

let progressActiveTab = 'achievements';
let progressHeroesFilter = 'classic';
let progressTabsBound = false;

function bindProgressTabsOnce() {
  if (progressTabsBound || !ui.progressContent) return;
  progressTabsBound = true;
  ui.progressContent.addEventListener('click', (ev) => {
    const tabBtn = ev.target.closest('[data-progress-tab]');
    if (tabBtn) {
      const nextTab = tabBtn.getAttribute('data-progress-tab');
      if (nextTab === 'achievements' || nextTab === 'heroes') {
        if (progressActiveTab !== nextTab) {
          progressActiveTab = nextTab;
          renderProgressModal();
        }
      }
      return;
    }
    const groupBtn = ev.target.closest('[data-progress-hero-group]');
    if (groupBtn) {
      const nextGroup = groupBtn.getAttribute('data-progress-hero-group');
      if (nextGroup === 'classic' || nextGroup === 'jjk' || nextGroup === 'friends') {
        if (progressHeroesFilter !== nextGroup) {
          progressHeroesFilter = nextGroup;
          renderProgressModal();
        }
      }
    }
  });
}

function renderProgressModal() {
  if (!ui.progressContent || !window.ProgressStore) return;
  bindProgressTabsOnce();
  const data = window.ProgressStore.getData();
  const t = data.totals;
  const achs = window.ProgressStore.getAchievements();
  const unlockedCount = achs.filter((a) => a.unlocked).length;
  const pvpWinrate = t.pvpMatches > 0 ? `${Math.round((t.pvpWins / t.pvpMatches) * 100)}%` : '—';
  const jjkUnlocked = isJjkUnlocked();
  const friendsUnlocked = isFriendsHeroesUnlocked();
  if (progressHeroesFilter === 'jjk' && !jjkUnlocked) progressHeroesFilter = 'classic';
  if (progressHeroesFilter === 'friends' && !friendsUnlocked) progressHeroesFilter = 'classic';

  const classicOrder = window.HeroCatalog.HERO_ORDER || [];
  const secretOrder = window.HeroCatalog.SECRET_HERO_ORDER || [];
  const friendsOrder = window.HeroCatalog.FRIENDS_HERO_ORDER || [];
  const activeHeroesOrder =
    jjkUnlocked && progressHeroesFilter === 'jjk'
      ? secretOrder
      : friendsUnlocked && progressHeroesFilter === 'friends'
        ? friendsOrder
        : classicOrder;

  let tabBodyHtml = '';
  if (progressActiveTab === 'heroes') {
    const heroesHtml = activeHeroesOrder
      .map((hid) => {
        const h = window.HeroCatalog.getHero(hid);
        const hp = (data.heroes && data.heroes[hid]) || {
          wins: 0,
          bestDiff: null,
          bestWave: 0,
          pvpWins: 0,
          pvpLosses: 0
        };
        const diffMeta = hp.bestDiff ? PROGRESS_DIFF_META[hp.bestDiff] : null;
        const badgeHtml = diffMeta
          ? `<span class="hero-medal ${diffMeta.cls}">${diffMeta.icon} ${diffMeta.label}</span>`
          : `<span class="progress-hero-unbeaten">Не пройден</span>`;
        return `
          <div class="progress-hero-card ${hp.wins > 0 ? 'cleared' : ''}">
            <div class="progress-hero-top">
              <strong>${h.name}</strong>
              ${badgeHtml}
            </div>
            <div class="progress-hero-stats">
              PvE: <b>${hp.wins}</b> <span class="progress-dot">•</span> Зал <b>${hp.bestWave}/10</b> <span class="progress-dot">•</span> PvP <b>${hp.pvpWins}/${hp.pvpLosses}</b>
            </div>
          </div>
        `;
      })
      .join('');

    const subToggleHtml =
      jjkUnlocked || friendsUnlocked
        ? `
        <div class="progress-subtoggle" role="tablist" aria-label="Категория героев">
          <button type="button" class="progress-subtoggle-btn ${progressHeroesFilter === 'classic' ? 'active' : ''}" data-progress-hero-group="classic">Классические (${classicOrder.length})</button>
          ${jjkUnlocked ? `<button type="button" class="progress-subtoggle-btn ${progressHeroesFilter === 'jjk' ? 'active' : ''}" data-progress-hero-group="jjk">Магическая битва (${secretOrder.length})</button>` : ''}
          ${friendsUnlocked ? `<button type="button" class="progress-subtoggle-btn ${progressHeroesFilter === 'friends' ? 'active' : ''}" data-progress-hero-group="friends">Свои герои (${friendsOrder.length})</button>` : ''}
        </div>
      `
        : '';

    tabBodyHtml = `
      <div class="progress-tab-pane">
        ${subToggleHtml}
        <div class="progress-heroes-grid">${heroesHtml}</div>
      </div>
    `;
  } else {
    const achsHtml = achs
      .map(
        (a) => `
          <div class="progress-ach-card ${a.unlocked ? 'unlocked' : 'locked'}">
            <div class="progress-ach-head">
              <span class="progress-ach-icon">${a.unlocked ? '★' : '☆'}</span>
              <strong>${a.title}</strong>
              <span class="progress-ach-state">${a.unlocked ? 'Открыто' : a.progress}</span>
            </div>
            <p class="progress-ach-desc">${a.desc}</p>
          </div>
        `
      )
      .join('');

    tabBodyHtml = `
      <div class="progress-tab-pane">
        <div class="progress-ach-grid">${achsHtml}</div>
        <div class="progress-records-bar">
          <div class="progress-rec-item"><span>Рекорд (Лёгк.)</span><strong>${formatProgressDuration(t.bestTimeByDiff.easy)}</strong></div>
          <div class="progress-rec-item"><span>Рекорд (Обыч.)</span><strong>${formatProgressDuration(t.bestTimeByDiff.normal)}</strong></div>
          <div class="progress-rec-item"><span>Рекорд (Слож.)</span><strong>${formatProgressDuration(t.bestTimeByDiff.hard)}</strong></div>
          <div class="progress-rec-item"><span>Боссы (Н/П/К)</span><strong>${t.necroKills} / ${t.paladinKills} / ${t.colossusKills}</strong></div>
          <div class="progress-rec-item"><span>Забегов</span><strong>${t.runsStarted}</strong></div>
        </div>
      </div>
    `;
  }

  ui.progressContent.innerHTML = `
    <div class="progress-summary-row">
      <div class="progress-kpi">
        <span>Победы PvE</span>
        <strong>${t.runsWon}</strong>
      </div>
      <div class="progress-kpi">
        <span>Лучший зал</span>
        <strong>${t.bestWave} / 10</strong>
      </div>
      <div class="progress-kpi">
        <span>PvP</span>
        <strong>${t.pvpWins}/${t.pvpLosses} • ${pvpWinrate}</strong>
      </div>
      <div class="progress-kpi">
        <span>Убито врагов</span>
        <strong>${t.killsTotal}</strong>
      </div>
      <div class="progress-kpi gold">
        <span>Достижения</span>
        <strong>${unlockedCount} / ${achs.length}</strong>
      </div>
    </div>

    <div class="progress-tabs" role="tablist">
      <button type="button" class="progress-tab-btn ${progressActiveTab === 'achievements' ? 'active' : ''}" data-progress-tab="achievements">Достижения и рекорды</button>
      <button type="button" class="progress-tab-btn ${progressActiveTab === 'heroes' ? 'active' : ''}" data-progress-tab="heroes">Герои</button>
    </div>

    ${tabBodyHtml}
  `;
}

function openProgressModal(fromMenu = isMainMenuOpen()) {
  if (!ui.progressModal) return;
  progressOpenedFromMenu = !!fromMenu;
  disarmProgressReset();
  renderProgressModal();
  ui.progressModal.classList.remove('hidden');
}

function closeProgressModal(suppressMenuReturn = false) {
  if (!ui.progressModal) return;
  const wasOpen = isProgressModalOpen();
  const shouldReturnToMenu = wasOpen && !suppressMenuReturn && (progressOpenedFromMenu || !hasStartedGame);
  progressOpenedFromMenu = false;
  disarmProgressReset();
  ui.progressModal.classList.add('hidden');
  if (shouldReturnToMenu && !isMainMenuOpen()) {
    openMainMenu();
  }
}

function openNetModal(fromMenu = false) {
  netOpenedFromMenu = !!fromMenu;
  ui.netModal.classList.remove('hidden');
  syncLobbyUi();
}

function closeNetModal(suppressMenuReturn = false) {
  const wasOpen = isNetModalOpen();
  const shouldReturnToMenu = wasOpen && !suppressMenuReturn && (netOpenedFromMenu || !hasStartedGame);
  netOpenedFromMenu = false;
  closeLobbyHeroInfo();
  stopLobbyPodiumLoop();
  ui.netModal.classList.add('hidden');
  if (shouldReturnToMenu && !isMainMenuOpen()) {
    openMainMenu();
  }
}

function toggleNetModal(fromMenu = false) {
  if (isNetModalOpen()) closeNetModal();
  else openNetModal(fromMenu);
}

let listeningKeybindAction = null;

function renderKeybindsUi(st) {
  if (!ui.keybindsList) return;
  const kb = st.keybinds || window.GameSettings.DEFAULT_KEYBINDS;
  const jjkUnlocked = typeof isJjkUnlocked === 'function' && isJjkUnlocked();
  const friendsUnlocked = typeof isFriendsHeroesUnlocked === 'function' && isFriendsHeroesUnlocked();
  const anySecret = jjkUnlocked || friendsUnlocked;

  const visibleItems = window.GameSettings.KEYBIND_LABELS.filter((item) => {
    if (item.jjkOnly) return jjkUnlocked;
    if (item.secretAny) return anySecret;
    if (item.secretOnly) return jjkUnlocked;
    return true;
  });

  ui.keybindsList.innerHTML = visibleItems.map((item) => {
    const isListening = listeningKeybindAction === item.action;
    const labelText = isListening ? 'Нажмите...' : window.GameSettings.formatKeyCode(kb[item.action]);
    let itemLabel = item.label;
    if (item.action === 'superSkill') {
      itemLabel = jjkUnlocked ? 'Супер-приём (4-й слот)' : 'Супер-приём (R)';
    }
    return `
      <div class="keybind-row">
        <span>${itemLabel}</span>
        <button type="button" class="keybind-btn ${isListening ? 'listening' : ''}" data-action="${item.action}">${labelText}</button>
      </div>
    `;
  }).join('');

  if (ui.controlsHintNote) {
    if (jjkUnlocked) {
      ui.controlsHintNote.textContent = 'Мышь: ЛКМ — атака, ПКМ — блок / особый приём • E / Q / R — умения • 1–5 — слоты • Esc — меню.';
    } else if (friendsUnlocked) {
      ui.controlsHintNote.textContent = 'Мышь: ЛКМ — атака, ПКМ — блок / особый приём • E / R — умения • Esc — меню.';
    } else {
      ui.controlsHintNote.textContent = 'Мышь: ЛКМ — атака, ПКМ — блок / особый приём • E — умение • Esc — меню.';
    }
  }

  for (const btn of ui.keybindsList.querySelectorAll('.keybind-btn')) {
    btn.addEventListener('click', () => {
      const act = btn.dataset.action;
      listeningKeybindAction = listeningKeybindAction === act ? null : act;
      renderKeybindsUi(window.GameSettings.get());
    });
  }
}

function renderControlsHint(st) {
  if (!ui.controlsHint) return;
  const kb = st.keybinds || window.GameSettings.DEFAULT_KEYBINDS;
  const fmt = window.GameSettings.formatKeyCode;
  const jjkUnlocked = typeof isJjkUnlocked === 'function' && isJjkUnlocked();
  const friendsUnlocked = typeof isFriendsHeroesUnlocked === 'function' && isFriendsHeroesUnlocked();
  const skillHint = jjkUnlocked
    ? st.separateSuperBtn !== false
      ? `<kbd>${fmt(kb.skill || 'KeyE')}</kbd>/<kbd>${fmt(kb.extraSkill || 'KeyQ')}</kbd>/<kbd>${fmt(kb.superSkill || 'KeyR')}</kbd> умения`
      : `<kbd>${fmt(kb.skill || 'KeyE')}</kbd>/<kbd>${fmt(kb.extraSkill || 'KeyQ')}</kbd> умения`
    : friendsUnlocked && st.separateSuperBtn !== false
      ? `<kbd>${fmt(kb.skill || 'KeyE')}</kbd>/<kbd>${fmt(kb.superSkill || 'KeyR')}</kbd> умения`
      : `<kbd>${fmt(kb.skill || 'KeyE')}</kbd> умение`;
  ui.controlsHint.innerHTML = `
    <div><kbd>${fmt(kb.moveUp)}</kbd><kbd>${fmt(kb.moveLeft)}</kbd><kbd>${fmt(kb.moveDown)}</kbd><kbd>${fmt(kb.moveRight)}</kbd> шаг</div>
    <div><kbd>ЛКМ</kbd> атака</div>
    <div><kbd>ПКМ</kbd> блок / приём</div>
    <div><kbd>${fmt(kb.dodge)}</kbd> уворот</div>
    <div>${skillHint} • <kbd>${fmt(kb.potion || 'KeyF')}</kbd> зелье</div>
  `;
}

function applySettingsToUi(st) {
  sfx.applySettings(st);
  ui.controlsHint.classList.toggle('hidden', !st.showControlsHint);
  ui.combatLog.classList.toggle('hidden', !st.showCombatLog);
  renderControlsHint(st);
  renderKeybindsUi(st);

  const masterVal = typeof st.masterVol === 'number' ? st.masterVol : 1.0;
  const musicVal = typeof st.musicVol === 'number' ? st.musicVol : (typeof st.musicVolume === 'number' ? st.musicVolume : 0.45);
  const combatVal = typeof st.combatVol === 'number' ? st.combatVol : 1.0;
  const skillsVal = typeof st.skillsVol === 'number' ? st.skillsVol : 1.0;
  const envVal = typeof st.envVol === 'number' ? st.envVol : 1.0;

  if (ui.setMasterVol && ui.setMasterVolVal) {
    const pct = Math.round(masterVal * 100);
    ui.setMasterVol.value = String(pct);
    ui.setMasterVolVal.textContent = `${pct}%`;
  }
  if (ui.btnTestMasterVol) {
    ui.btnTestMasterVol.disabled = !st.sfxEnabled || masterVal <= 0.001;
  }

  ui.setMusicEnabled.checked = st.musicEnabled;
  const mPct = Math.round(musicVal * 100);
  ui.setMusicVol.value = String(mPct);
  ui.setMusicVolVal.textContent = `${mPct}%`;
  ui.setMusicVol.disabled = !st.musicEnabled;

  ui.setSfxEnabled.checked = st.sfxEnabled;
  if (ui.setCombatVol && ui.setCombatVolVal) {
    const pct = Math.round(combatVal * 100);
    ui.setCombatVol.value = String(pct);
    ui.setCombatVolVal.textContent = `${pct}%`;
    ui.setCombatVol.disabled = !st.sfxEnabled;
  }
  if (ui.btnTestCombatVol) {
    ui.btnTestCombatVol.disabled = !st.sfxEnabled || masterVal <= 0.001 || combatVal <= 0.001;
  }

  if (ui.setSkillsVol && ui.setSkillsVolVal) {
    const pct = Math.round(skillsVal * 100);
    ui.setSkillsVol.value = String(pct);
    ui.setSkillsVolVal.textContent = `${pct}%`;
    ui.setSkillsVol.disabled = !st.sfxEnabled;
  }
  if (ui.btnTestSkillsVol) {
    ui.btnTestSkillsVol.disabled = !st.sfxEnabled || masterVal <= 0.001 || skillsVal <= 0.001;
  }

  if (ui.setEnvVol && ui.setEnvVolVal) {
    const pct = Math.round(envVal * 100);
    ui.setEnvVol.value = String(pct);
    ui.setEnvVolVal.textContent = `${pct}%`;
    ui.setEnvVol.disabled = !st.sfxEnabled;
  }
  if (ui.btnTestEnvVol) {
    ui.btnTestEnvVol.disabled = !st.sfxEnabled || masterVal <= 0.001 || envVal <= 0.001;
  }

  ui.setControlsHint.checked = st.showControlsHint;
  ui.setCombatLog.checked = st.showCombatLog;
  ui.setTelegraphs.checked = st.showTelegraphs;
  ui.setAimTrajectory.checked = st.showAimTrajectory;
  ui.setHideOppTrajectory.checked = st.hideOpponentTrajectory;
  ui.setHideOppTrajectory.disabled = !st.showAimTrajectory;
  if (ui.setFlashIntensity && ui.setFlashIntensityVal) {
    const fPct = Math.round((st.flashIntensity !== undefined ? st.flashIntensity : 0.6) * 100);
    ui.setFlashIntensity.value = String(fPct);
    ui.setFlashIntensityVal.textContent = `${fPct}%`;
  }
  if (ui.setHitCinematics) {
    ui.setHitCinematics.checked = st.enableHitCinematics !== false;
  }

  const jjkUnlocked = typeof isJjkUnlocked === 'function' && isJjkUnlocked();
  const friendsUnlocked = typeof isFriendsHeroesUnlocked === 'function' && isFriendsHeroesUnlocked();
  const anySecretUnlocked = jjkUnlocked || friendsUnlocked;
  if (ui.rowSeparateSuperBtn) {
    ui.rowSeparateSuperBtn.classList.toggle('hidden', !anySecretUnlocked);
  }
  if (ui.labelSeparateSuperBtn) {
    ui.labelSeparateSuperBtn.textContent = jjkUnlocked
      ? 'Отдельная кнопка супер-приёмов (4-й слот HUD)'
      : 'Отдельная кнопка супер-приёма (R)';
  }
  if (ui.noteSeparateSuperBtn) {
    ui.noteSeparateSuperBtn.textContent = jjkUnlocked
      ? 'Вкл: запуск супер-приёмов по клавише (по умолч. R) и иконка в HUD. Выкл: у Годжо/Сукуны работает удержание E.'
      : 'Вкл: запуск супер-приёма по отдельной клавише (по умолч. R) и иконка в HUD.';
  }
  if (ui.setSeparateSuperBtn) {
    ui.setSeparateSuperBtn.checked = st.separateSuperBtn !== false;
  }
  if (ui.setSimpleDescriptions) {
    ui.setSimpleDescriptions.checked = !!st.simpleDescriptions;
  }
  if (isHeroSelectOpen()) {
    selectPreviewHero(previewHeroId);
  }
  if (isHeroDetailsOpen() && currentHeroDetailsId) {
    openHeroDetails(currentHeroDetailsId);
  }
  if (isLobbyHeroInfoOpen() && currentLobbyHeroInfoId) {
    openLobbyHeroInfo(currentLobbyHeroInfoId);
  }

  const anySfxChannelOn = combatVal > 0 || skillsVal > 0 || envVal > 0;
  const anyAudioOn =
    masterVal > 0 &&
    ((st.musicEnabled && musicVal > 0) || (st.sfxEnabled && anySfxChannelOn));
  ui.btnMuteAll.textContent = anyAudioOn ? 'Отключить всю музыку и звуки' : 'Включить музыку и звуки';
}


// ============================================================================
// ОБРАБОТЧИКИ ВВОДА И КНОПОК
// ============================================================================
function isTypingInField() {
  const el = document.activeElement;
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
}

function updateMouseCoords(e) {
  const rect = canvas.getBoundingClientRect();
  mouse.screenX = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
  mouse.screenY = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
  const wPos =
    typeof screenToWorld === 'function'
      ? screenToWorld(mouse.screenX, mouse.screenY)
      : { x: mouse.screenX + cam.x, y: mouse.screenY + cam.y };
  mouse.x = wPos.x;
  mouse.y = wPos.y;
}

canvas.addEventListener('mousemove', updateMouseCoords);

canvas.addEventListener('mousedown', (e) => {
  if (isAnyModalOpen()) return;
  updateMouseCoords(e);
  sfx.ensureContext();
  if (e.button === 0) {
    mouse.leftDown = true;
    localInput.atkSeq++;
    refreshLocalMovementInput();
    sendGuestInput(true);
  } else if (e.button === 2) {
    mouse.rightDown = true;
    const me = getMyPlayer();
    const offKind = me ? window.HeroCatalog.getHero(me.heroClass).offhandKind : '';
    const isBlockOffhand =
      offKind === 'shield' ||
      offKind === 'parry_blade' ||
      offKind === 'counter_block' ||
      offKind === 'guard_only';
    if (offKind && !isBlockOffhand) {
      localInput.altSeq++;
    }
    refreshLocalMovementInput();
    sendGuestInput(true);
  }
});

function getMouseBindCode(button) {
  // ЛКМ (0) и ПКМ (2) закреплены за атакой/блоком и кликами UI; разрешаем СКМ (1) и боковые (3, 4, 5...)
  if (button === 1 || button >= 3) return `Mouse${button}`;
  return null;
}

function triggerGameplayActionByCode(code) {
  if (!code || isAnyModalOpen()) return false;
  const kb = window.GameSettings.get().keybinds;
  if (code === kb.dodge) {
    localInput.dodgeSeq++;
    refreshLocalMovementInput();
    sendGuestInput(true);
    return true;
  }
  if (code === (kb.skill || 'KeyE')) {
    localInput.skillSeq++;
    refreshLocalMovementInput();
    sendGuestInput(true);
    return true;
  }
  if (code === (kb.extraSkill || 'KeyQ')) {
    localInput.extraSkillSeq++;
    refreshLocalMovementInput();
    sendGuestInput(true);
    return true;
  }
  if (code === (kb.superSkill || 'KeyR') && window.GameSettings.get().separateSuperBtn !== false) {
    localInput.superSeq++;
    refreshLocalMovementInput();
    sendGuestInput(true);
    return true;
  }
  if (code === (kb.jjkSlot1 || 'Digit1')) {
    selectJjkSlotFromUi(0);
    return true;
  }
  if (code === (kb.jjkSlot2 || 'Digit2')) {
    selectJjkSlotFromUi(1);
    return true;
  }
  if (code === (kb.jjkSlot3 || 'Digit3')) {
    selectJjkSlotFromUi(2);
    return true;
  }
  if (code === (kb.jjkSlot4 || 'Digit4')) {
    selectJjkSlotFromUi(3);
    return true;
  }
  if (code === (kb.jjkSlot5 || 'Digit5')) {
    selectJjkSlotFromUi(4);
    return true;
  }
  if (code === (kb.potion || 'KeyF')) {
    localInput.potSeq++;
    sendGuestInput(true);
    return true;
  }
  if (code === kb.restart) {
    resetGame();
    return true;
  }
  if (code === kb.mute) {
    toggleSound();
    return true;
  }
  return false;
}

window.addEventListener('mousedown', (e) => {
  const mCode = getMouseBindCode(e.button);
  if (!mCode) return;

  // Запись СКМ и боковых кнопок мыши (Мышь 4 / Мышь 5) в Настройках управления
  if (listeningKeybindAction && isSettingsOpen()) {
    e.preventDefault();
    e.stopPropagation();
    const act = listeningKeybindAction;
    listeningKeybindAction = null;
    window.GameSettings.setKeybind(act, mCode);
    return;
  }

  // В бою перехватываем СКМ/боковые кнопки мыши (чтобы браузер не делал «Назад/Вперёд»)
  if (!isAnyModalOpen()) {
    e.preventDefault();
    keys.add(mCode);
    sfx.ensureContext();
    triggerGameplayActionByCode(mCode);
  }
});

window.addEventListener('auxclick', (e) => {
  const mCode = getMouseBindCode(e.button);
  if (!mCode) return;
  if ((listeningKeybindAction && isSettingsOpen()) || !isAnyModalOpen()) {
    e.preventDefault();
  }
});

window.addEventListener('mouseup', (e) => {
  const mCode = getMouseBindCode(e.button);
  if (mCode) keys.delete(mCode);
  if (e.button === 0) {
    mouse.leftDown = false;
    refreshLocalMovementInput();
    sendGuestInput(true);
  }
  if (e.button === 2) {
    mouse.rightDown = false;
    refreshLocalMovementInput();
    sendGuestInput(true);
  }
});

// Блокируем контекстное меню браузера по всей игре (включая иконки HUD), но оставляем в полях ввода (коды/адреса)
document.addEventListener('contextmenu', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  e.preventDefault();
});

window.addEventListener('blur', () => {
  keys.clear();
  mouse.leftDown = false;
  mouse.rightDown = false;
});

window.addEventListener('keydown', (e) => {
  // Скрытая панель разработчика: Ctrl + Shift + D (работает на любой раскладке)
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyD') {
    e.preventDefault();
    if (isDevModalOpen()) closeDevModal();
    else openDevModal();
    return;
  }

  // Режим переназначения клавиши в настройках
  if (listeningKeybindAction && isSettingsOpen()) {
    e.preventDefault();
    if (e.code === 'Escape') {
      listeningKeybindAction = null;
      renderKeybindsUi(window.GameSettings.get());
    } else {
      const act = listeningKeybindAction;
      listeningKeybindAction = null;
      window.GameSettings.setKeybind(act, e.code);
    }
    return;
  }

  if (isTypingInField()) {
    if (e.code === 'Escape') {
      if (isDevModalOpen()) closeDevModal();
      else closeNetModal();
    }
    return;
  }

  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);
  sfx.ensureContext();

  if (e.repeat) return;

  const kb = window.GameSettings.get().keybinds;

  if (e.code === 'Escape') {
    e.preventDefault();
    if (isDevModalOpen()) {
      closeDevModal();
    } else if (isLobbyHeroInfoOpen()) {
      closeLobbyHeroInfo();
    } else if (isHeroDetailsOpen()) {
      closeHeroDetails();
    } else if (isMatchSetupOpen()) {
      closeMatchSetup();
      openHeroSelect();
    } else if (isSettingsOpen()) {
      closeSettingsModal();
    } else if (isProgressModalOpen()) {
      closeProgressModal();
    } else if (isHeroSelectOpen()) {
      handleHeroSelectBack();
    } else if (isNetModalOpen()) {
      closeNetModal();
    } else if (isMainMenuOpen()) {
      if (hasStartedGame) closeMainMenu();
    } else {
      openMainMenu();
    }
    return;
  }

  // Выбор благословения на Алтаре клавишами 1 / 2 / 3 (если не открыто меню/настройки/Dev)
  if (
    typeof isAltarModalOpen === 'function' &&
    isAltarModalOpen() &&
    !isMainMenuOpen() &&
    !isSettingsOpen() &&
    !isDevModalOpen() &&
    !isNetModalOpen()
  ) {
    if (e.code === 'Digit1' || e.code === 'Numpad1') {
      selectAltarCardByIndex(0);
      return;
    }
    if (e.code === 'Digit2' || e.code === 'Numpad2') {
      selectAltarCardByIndex(1);
      return;
    }
    if (e.code === 'Digit3' || e.code === 'Numpad3') {
      selectAltarCardByIndex(2);
      return;
    }
  }

  if (e.code === kb.network && !isSettingsOpen() && !isProgressModalOpen() && !isHeroSelectOpen() && !isMatchSetupOpen()) {
    const fromMenu = isMainMenuOpen();
    if (fromMenu) closeMainMenu();
    toggleNetModal(fromMenu);
    return;
  }

  if (isAnyModalOpen()) return;

  if (!triggerGameplayActionByCode(e.code) && e.code === 'KeyI') {
    toggleAiDebug();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  const kb = window.GameSettings.get().keybinds;
  if (
    e.code === (kb.skill || 'KeyE') ||
    e.code === (kb.extraSkill || 'KeyQ') ||
    e.code === (kb.superSkill || 'KeyR')
  ) {
    refreshLocalMovementInput();
    sendGuestInput(true);
  }
});

function toggleSound() {
  const st = window.GameSettings.get();
  const masterVal = typeof st.masterVol === 'number' ? st.masterVol : 1.0;
  const musicVal = typeof st.musicVol === 'number' ? st.musicVol : st.musicVolume;
  const anySfxOn =
    (typeof st.combatVol === 'number' ? st.combatVol : 1.0) > 0 ||
    (typeof st.skillsVol === 'number' ? st.skillsVol : 1.0) > 0 ||
    (typeof st.envVol === 'number' ? st.envVol : 1.0) > 0;
  const anyOn = masterVal > 0 && ((st.musicEnabled && musicVal > 0) || (st.sfxEnabled && anySfxOn));
  const patch = {
    musicEnabled: !anyOn,
    sfxEnabled: !anyOn
  };
  if (!anyOn && masterVal <= 0.001) {
    patch.masterVol = 1.0;
  }
  window.GameSettings.set(patch);
}

function toggleAiDebug() {
  showAiDebug = !showAiDebug;
}

// Выбор слота духа Гето (0..4) или скопированной техники Юты (0..3) клавишами 1–5 или кликом по HUD
function selectJjkSlotFromUi(index) {
  const idx = Math.floor(Number(index));
  if (!Number.isFinite(idx) || idx < 0 || idx > 4) return;
  if (isAnyModalOpen()) return;
  localInput.jjkSlotSelect = idx;
  localInput.jjkSlotSeq++;
  sendGuestInput(true);
}
window.selectJjkSlotFromUi = selectJjkSlotFromUi;

ui.btnMenu.addEventListener('click', openMainMenu);
ui.overlayBtn.addEventListener('click', () => {
  hasStartedGame = true;
  closeMainMenu();
  resetGame();
});
ui.overlayChangeHeroBtn.addEventListener('click', () => {
  ui.overlay.classList.add('hidden');
  if (isInOnlineRoom()) {
    returnOnlineMatchToLobby();
  } else {
    openHeroSelect(false);
  }
});
ui.overlayMenuBtn.addEventListener('click', () => {
  ui.overlay.classList.add('hidden');
  hasStartedGame = false;
  openMainMenu();
});
ui.btnNetClose.addEventListener('click', () => closeNetModal());

// Кнопки главного меню
ui.btnMenuPlay.addEventListener('click', () => {
  sfx.ensureContext();
  if (hasStartedGame && !gameOver) {
    closeMainMenu();
  } else {
    openHeroSelect();
  }
});

ui.btnMenuRestart.addEventListener('click', () => {
  sfx.ensureContext();
  if (isInOnlineRoom()) {
    closeMainMenu();
    if (isLobbyHost()) {
      returnOnlineMatchToLobby();
    } else {
      openNetModal(true);
    }
  } else {
    openHeroSelect(false);
  }
});

function handleHeroSelectBack() {
  if (heroSelectBrowseOnly) {
    closeHeroSelect();
    return;
  }
  const wasOnline = heroSelectOnlineMode;
  closeHeroSelect();
  heroSelectOnlineMode = false;
  if (wasOnline && isInOnlineRoom()) {
    if (isLobbyHost()) {
      handleLobbyPickCancelOnHost('p1');
    } else if (net.isGuest()) {
      const mySlot = onlineLobby.players[getMyPlayerId()];
      if (mySlot) mySlot.picking = false;
      net.send({ t: 'lobby_pick_cancel' });
    }
    openNetModal(false);
  } else {
    openMainMenu();
  }
}

// Плашка наблюдателя после смерти в онлайне: открыть справочник героев
if (ui.btnSpectatorHeroes) {
  ui.btnSpectatorHeroes.addEventListener('click', () => {
    const me = typeof getMyPlayer === 'function' ? getMyPlayer() : null;
    if (!me || me.state !== 'dead' || !hasStartedGame || gameOver || !(net.isHost() || net.isGuest())) return;
    openHeroSelect(false, true);
  });
}

// Плашка наблюдателя: инициировать голосование за досрочное завершение боя
if (ui.btnSpectatorEndVote) {
  ui.btnSpectatorEndVote.addEventListener('click', () => {
    const me = typeof getMyPlayer === 'function' ? getMyPlayer() : null;
    if (!me || me.state !== 'dead' || !hasStartedGame || gameOver || !(net.isHost() || net.isGuest())) return;
    if (typeof matchEndVote !== 'undefined' && (matchEndVote.active || (matchEndVote.cooldown || 0) > 0)) return;
    if (net.isHost()) {
      if (typeof startMatchEndVote === 'function') startMatchEndVote('p1');
    } else if (net.isGuest()) {
      net.send({ t: 'end_vote_start' });
    }
  });
}

// Плашка голосования: «Согласен» / «Против»
if (ui.btnEndVoteYes) {
  ui.btnEndVoteYes.addEventListener('click', () => {
    if (!hasStartedGame || gameOver || !(net.isHost() || net.isGuest())) return;
    if (typeof matchEndVote === 'undefined' || !matchEndVote.active) return;
    if (net.isHost()) {
      if (typeof castMatchEndVote === 'function') castMatchEndVote('p1', true);
    } else if (net.isGuest()) {
      net.send({ t: 'end_vote_cast', agree: true });
    }
  });
}

if (ui.btnEndVoteNo) {
  ui.btnEndVoteNo.addEventListener('click', () => {
    if (!hasStartedGame || gameOver || !(net.isHost() || net.isGuest())) return;
    if (typeof matchEndVote === 'undefined' || !matchEndVote.active) return;
    if (net.isHost()) {
      if (typeof castMatchEndVote === 'function') castMatchEndVote('p1', false);
    } else if (net.isGuest()) {
      net.send({ t: 'end_vote_cast', agree: false });
    }
  });
}

// Выбор героя и 360°-вращение превью
ui.btnHeroBackX.addEventListener('click', handleHeroSelectBack);

ui.btnHeroBack.addEventListener('click', handleHeroSelectBack);

ui.btnHeroConfirm.addEventListener('click', () => {
  if (heroSelectBrowseOnly) {
    closeHeroSelect();
    return;
  }
  if (heroSelectOnlineMode && isCoopNoDuplicatesActive()) {
    const takenMap = getTakenCoopHeroesMap(getMyPlayerId());
    if (takenMap[previewHeroId]) {
      syncHeroConfirmButton();
      return;
    }
  }
  sfx.ensureContext();
  savedLocalHero = previewHeroId;
  try {
    window.localStorage.setItem(HERO_STORAGE_KEY, previewHeroId);
  } catch (_err) {}
  if (window.ProgressStore) {
    window.ProgressStore.setLastChoice(previewHeroId, selectedDifficulty);
  }

  if (heroSelectOnlineMode && isInOnlineRoom()) {
    heroSelectOnlineMode = false;
    closeHeroSelect();
    if (isLobbyHost()) {
      handleLobbyHeroPickOnHost('p1', previewHeroId);
    } else if (net.isGuest()) {
      const myId = getMyPlayerId();
      playerHeroChoices[myId] = previewHeroId;
      if (!onlineLobby.players[myId]) {
        onlineLobby.players[myId] = { id: myId, heroId: previewHeroId, heroChosen: true, picking: false, ready: false };
      } else {
        onlineLobby.players[myId].heroId = previewHeroId;
        onlineLobby.players[myId].heroChosen = true;
        onlineLobby.players[myId].picking = false;
        onlineLobby.players[myId].ready = false;
      }
      net.send({ t: 'lobby_hero_pick', hid: previewHeroId });
    }
    openNetModal(false);
    syncLobbyUi();
    return;
  }

  playerHeroChoices.p1 = previewHeroId;
  openMatchSetup();
});

if (ui.btnSetupBack) {
  ui.btnSetupBack.addEventListener('click', () => {
    closeMatchSetup();
    openHeroSelect();
  });
}
if (ui.btnSetupX) {
  ui.btnSetupX.addEventListener('click', () => {
    closeMatchSetup();
    openHeroSelect();
  });
}
if (ui.btnSetupStart) {
  ui.btnSetupStart.addEventListener('click', () => {
    sfx.ensureContext();
    closeMatchSetup();
    hasStartedGame = true;
    resetGame('solo');
  });
}

if (ui.btnSettingsFullscreen) {
  ui.btnSettingsFullscreen.addEventListener('click', toggleFullscreen);
}
document.addEventListener('fullscreenchange', syncFullscreenButtons);
document.addEventListener('webkitfullscreenchange', syncFullscreenButtons);

if (ui.btnDevX) ui.btnDevX.addEventListener('click', closeDevModal);
if (ui.btnDevClose) ui.btnDevClose.addEventListener('click', closeDevModal);
if (ui.btnDevSecretClose) ui.btnDevSecretClose.addEventListener('click', closeDevModal);
if (ui.btnDevFriendsClose) ui.btnDevFriendsClose.addEventListener('click', closeDevModal);
if (ui.btnSecretUnlockJjk) ui.btnSecretUnlockJjk.addEventListener('click', handleUnlockJjkHeroes);
if (ui.btnDevUnlockJjk) ui.btnDevUnlockJjk.addEventListener('click', handleUnlockJjkHeroes);
if (ui.btnSecretUnlockFriends) ui.btnSecretUnlockFriends.addEventListener('click', handleUnlockFriendsHeroes);
if (ui.btnDevUnlockFriends) ui.btnDevUnlockFriends.addEventListener('click', handleUnlockFriendsHeroes);
if (ui.btnDevSecretRelogin) {
  ui.btnDevSecretRelogin.addEventListener('click', () => {
    devState.accessLevel = 'none';
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    if (ui.devFriendsView) ui.devFriendsView.classList.add('hidden');
    ui.devControlsView.classList.add('hidden');
    ui.devLockView.classList.remove('hidden');
    ui.devPassErr.classList.add('hidden');
    ui.devPassInput.value = '';
    setTimeout(() => ui.devPassInput && ui.devPassInput.focus(), 30);
  });
}
if (ui.btnDevFriendsRelogin) {
  ui.btnDevFriendsRelogin.addEventListener('click', () => {
    devState.accessLevel = 'none';
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    if (ui.devFriendsView) ui.devFriendsView.classList.add('hidden');
    ui.devControlsView.classList.add('hidden');
    ui.devLockView.classList.remove('hidden');
    ui.devPassErr.classList.add('hidden');
    ui.devPassInput.value = '';
    setTimeout(() => ui.devPassInput && ui.devPassInput.focus(), 30);
  });
}
if (ui.btnDevUnlock) ui.btnDevUnlock.addEventListener('click', tryUnlockDevPanel);
if (ui.btnDevSkipWave) ui.btnDevSkipWave.addEventListener('click', devSkipWave);
if (ui.btnDevBossP2) ui.btnDevBossP2.addEventListener('click', () => devSetBossPhase(2));
if (ui.btnDevBossP3) ui.btnDevBossP3.addEventListener('click', () => devSetBossPhase(3));
if (ui.devMinibossSelect) {
  ui.devMinibossSelect.addEventListener('change', () => {
    devState.miniBossPref = ui.devMinibossSelect.value || 'auto';
  });
}
if (ui.btnDevGotoMiniboss) ui.btnDevGotoMiniboss.addEventListener('click', devGotoMiniBoss);
if (ui.btnDevGotoRoom) ui.btnDevGotoRoom.addEventListener('click', devGotoRoom);
if (ui.btnDevSpawnBarrel) ui.btnDevSpawnBarrel.addEventListener('click', devSpawnBarrel);
if (ui.btnDevGotoJjkMap) ui.btnDevGotoJjkMap.addEventListener('click', devGotoJjkMap);
if (ui.btnDevGotoBoss) ui.btnDevGotoBoss.addEventListener('click', devGotoBoss);
if (ui.btnDevColossusS4) ui.btnDevColossusS4.addEventListener('click', () => devSetBossPhase(4));
if (ui.btnDevColossusS5) ui.btnDevColossusS5.addEventListener('click', () => devSetBossPhase(5));
if (ui.devPassInput) {
  ui.devPassInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') tryUnlockDevPanel();
  });
}
if (ui.devGodMode) {
  ui.devGodMode.addEventListener('change', () => {
    devState.godMode = ui.devGodMode.checked;
    if (devState.godMode) markRunDevTainted();
  });
}
if (ui.devInfStamina) {
  ui.devInfStamina.addEventListener('change', () => {
    devState.infStamina = ui.devInfStamina.checked;
    if (devState.infStamina) markRunDevTainted();
  });
}
if (ui.devNoDebuffs) {
  ui.devNoDebuffs.addEventListener('change', () => {
    devState.noDebuffs = ui.devNoDebuffs.checked;
    if (devState.noDebuffs) markRunDevTainted();
  });
}
if (ui.devInfSkills) {
  ui.devInfSkills.addEventListener('change', () => {
    devState.infSkills = ui.devInfSkills.checked;
    if (devState.infSkills) markRunDevTainted();
  });
}

if (ui.btnHeroDetails) {
  ui.btnHeroDetails.addEventListener('click', () => openHeroDetails(previewHeroId));
}
if (ui.btnHeroDetailsX) {
  ui.btnHeroDetailsX.addEventListener('click', closeHeroDetails);
}
if (ui.btnHeroDetailsClose) {
  ui.btnHeroDetailsClose.addEventListener('click', closeHeroDetails);
}
if (ui.heroDetailsModal) {
  ui.heroDetailsModal.addEventListener('click', (e) => {
    if (e.target === ui.heroDetailsModal) closeHeroDetails();
  });
}

ui.btnRotLeft.addEventListener('click', () => {
  previewAutoRotate = false;
  ui.btnRotAuto.textContent = 'Авто: ВЫКЛ';
  ui.btnRotAuto.classList.remove('active');
  previewYaw -= 0.65;
});

ui.btnRotRight.addEventListener('click', () => {
  previewAutoRotate = false;
  ui.btnRotAuto.textContent = 'Авто: ВЫКЛ';
  ui.btnRotAuto.classList.remove('active');
  previewYaw += 0.65;
});

ui.btnRotAuto.addEventListener('click', () => {
  previewAutoRotate = !previewAutoRotate;
  ui.btnRotAuto.textContent = previewAutoRotate ? 'Авто: ВКЛ' : 'Авто: ВЫКЛ';
  ui.btnRotAuto.classList.toggle('active', previewAutoRotate);
});

ui.heroPreviewCanvas.addEventListener('mousedown', (e) => {
  previewDragActive = true;
  previewDragLastX = e.clientX;
  previewAutoRotate = false;
  ui.btnRotAuto.textContent = 'Авто: ВЫКЛ';
  ui.btnRotAuto.classList.remove('active');
});

window.addEventListener('mousemove', (e) => {
  if (!previewDragActive) return;
  const dx = e.clientX - previewDragLastX;
  previewDragLastX = e.clientX;
  previewYaw += dx * 0.015;
});

window.addEventListener('mouseup', () => {
  previewDragActive = false;
});

ui.btnMenuCoop.addEventListener('click', () => {
  sfx.ensureContext();
  closeMainMenu();
  openNetModal(true);
});

ui.btnMenuSettings.addEventListener('click', () => {
  sfx.ensureContext();
  openSettingsModal(true);
});

if (ui.btnMenuProgress) {
  ui.btnMenuProgress.addEventListener('click', () => {
    sfx.ensureContext();
    openProgressModal(true);
  });
}
if (ui.btnProgressX) {
  ui.btnProgressX.addEventListener('click', () => closeProgressModal());
}
if (ui.btnProgressClose) {
  ui.btnProgressClose.addEventListener('click', () => closeProgressModal());
}
if (ui.progressModal) {
  ui.progressModal.addEventListener('click', (e) => {
    if (e.target === ui.progressModal) closeProgressModal();
  });
}
if (ui.btnProgressReset) {
  ui.btnProgressReset.addEventListener('click', () => {
    if (!window.ProgressStore) return;
    if (!progressResetArmed) {
      progressResetArmed = true;
      ui.btnProgressReset.textContent = 'Точно сбросить? Нажмите ещё раз';
      ui.btnProgressReset.classList.add('armed');
      if (progressResetTimer) clearTimeout(progressResetTimer);
      progressResetTimer = setTimeout(() => {
        disarmProgressReset();
      }, 4000);
      return;
    }
    window.ProgressStore.reset();
    disarmProgressReset();
    renderProgressModal();
    if (isHeroSelectOpen()) renderHeroListButtons();
  });
}

// Контролы окна настроек
ui.btnSettingsX.addEventListener('click', () => closeSettingsModal());
ui.btnSettingsClose.addEventListener('click', () => closeSettingsModal());
ui.btnSettingsReset.addEventListener('click', () => window.GameSettings.reset());
if (ui.btnKeybindsReset) {
  ui.btnKeybindsReset.addEventListener('click', () => {
    listeningKeybindAction = null;
    window.GameSettings.resetKeybinds();
  });
}
if (ui.settingsTabBtns) {
  for (const btn of ui.settingsTabBtns) {
    btn.addEventListener('click', () => {
      switchSettingsTab(btn.dataset.settingsTab);
    });
  }
}
ui.btnMuteAll.addEventListener('click', toggleSound);

if (ui.setMasterVol) {
  ui.setMasterVol.addEventListener('input', () => {
    window.GameSettings.set({ masterVol: Number(ui.setMasterVol.value) / 100 });
  });
  ui.setMasterVol.addEventListener('change', () => {
    sfx.playChannelTest('master');
  });
}
if (ui.btnTestMasterVol) {
  ui.btnTestMasterVol.addEventListener('click', () => sfx.playChannelTest('master'));
}

ui.setMusicEnabled.addEventListener('change', () => {
  window.GameSettings.set({ musicEnabled: ui.setMusicEnabled.checked });
  if (ui.setMusicEnabled.checked) sfx.ensureContext();
});

ui.setMusicVol.addEventListener('input', () => {
  window.GameSettings.set({ musicVol: Number(ui.setMusicVol.value) / 100 });
});

ui.setSfxEnabled.addEventListener('change', () => {
  window.GameSettings.set({ sfxEnabled: ui.setSfxEnabled.checked });
  if (ui.setSfxEnabled.checked) sfx.ensureContext();
});

if (ui.setCombatVol) {
  ui.setCombatVol.addEventListener('input', () => {
    window.GameSettings.set({ combatVol: Number(ui.setCombatVol.value) / 100 });
  });
  ui.setCombatVol.addEventListener('change', () => {
    sfx.playChannelTest('combat');
  });
}
if (ui.btnTestCombatVol) {
  ui.btnTestCombatVol.addEventListener('click', () => sfx.playChannelTest('combat'));
}

if (ui.setSkillsVol) {
  ui.setSkillsVol.addEventListener('input', () => {
    window.GameSettings.set({ skillsVol: Number(ui.setSkillsVol.value) / 100 });
  });
  ui.setSkillsVol.addEventListener('change', () => {
    sfx.playChannelTest('skills');
  });
}
if (ui.btnTestSkillsVol) {
  ui.btnTestSkillsVol.addEventListener('click', () => sfx.playChannelTest('skills'));
}

if (ui.setEnvVol) {
  ui.setEnvVol.addEventListener('input', () => {
    window.GameSettings.set({ envVol: Number(ui.setEnvVol.value) / 100 });
  });
  ui.setEnvVol.addEventListener('change', () => {
    sfx.playChannelTest('env');
  });
}
if (ui.btnTestEnvVol) {
  ui.btnTestEnvVol.addEventListener('click', () => sfx.playChannelTest('env'));
}
if (ui.setFlashIntensity) {
  ui.setFlashIntensity.addEventListener('input', () => {
    window.GameSettings.set({ flashIntensity: Number(ui.setFlashIntensity.value) / 100 });
  });
}
if (ui.setHitCinematics) {
  ui.setHitCinematics.addEventListener('change', () => {
    window.GameSettings.set({ enableHitCinematics: ui.setHitCinematics.checked });
  });
}
if (ui.setSeparateSuperBtn) {
  ui.setSeparateSuperBtn.addEventListener('change', () => {
    window.GameSettings.set({ separateSuperBtn: ui.setSeparateSuperBtn.checked });
  });
}
if (ui.setSimpleDescriptions) {
  ui.setSimpleDescriptions.addEventListener('change', () => {
    window.GameSettings.set({ simpleDescriptions: ui.setSimpleDescriptions.checked });
  });
}

ui.setControlsHint.addEventListener('change', () => {
  window.GameSettings.set({ showControlsHint: ui.setControlsHint.checked });
});

ui.setCombatLog.addEventListener('change', () => {
  window.GameSettings.set({ showCombatLog: ui.setCombatLog.checked });
});

ui.setTelegraphs.addEventListener('change', () => {
  window.GameSettings.set({ showTelegraphs: ui.setTelegraphs.checked });
});

ui.setAimTrajectory.addEventListener('change', () => {
  window.GameSettings.set({ showAimTrajectory: ui.setAimTrajectory.checked });
});

ui.setHideOppTrajectory.addEventListener('change', () => {
  window.GameSettings.set({ hideOpponentTrajectory: ui.setHideOppTrajectory.checked });
});

window.GameSettings.onChange(applySettingsToUi);

ui.slotWeapon.addEventListener('click', () => {
  addLogLocal('Полуторный меч: 28 урона, расход 24 вын. ЛКМ — удар.', 'steel');
});
ui.slotShield.addEventListener('click', () => {
  addLogLocal('Окованный щит: держите ПКМ для блока; блок в момент удара — парирование.', 'steel');
});
ui.slotPotion.addEventListener('click', () => {
  localInput.potSeq++;
  sendGuestInput(true);
});
if (ui.slotSuper) {
  ui.slotSuper.addEventListener('click', () => {
    if (window.GameSettings.get().separateSuperBtn !== false) {
      localInput.superSeq++;
      refreshLocalMovementInput();
      sendGuestInput(true);
    }
  });
}

// ============================================================================
// КНОПКИ СЕТЕВОГО ЛОББИ
// ============================================================================
if (ui.btnLobbyCopyCode) {
  ui.btnLobbyCopyCode.addEventListener('click', () => {
    const code = onlineLobby.roomCode || net.roomCode || '';
    copyText(code, ui.btnLobbyCopyCode);
  });
}

if (ui.btnLobbyModeCoop) {
  ui.btnLobbyModeCoop.addEventListener('click', () => {
    sfx.ensureContext();
    hostSelectLobbyMode('coop');
  });
}

if (ui.btnLobbyModePvp) {
  ui.btnLobbyModePvp.addEventListener('click', () => {
    sfx.ensureContext();
    hostSelectLobbyMode('pvp');
  });
}

if (ui.lobbyPveStageSelect) {
  ui.lobbyPveStageSelect.addEventListener('change', () => {
    hostSetLobbyPveStage(ui.lobbyPveStageSelect.value);
  });
}

if (ui.btnLobbyHeroInfoX) {
  ui.btnLobbyHeroInfoX.addEventListener('click', closeLobbyHeroInfo);
}
if (ui.btnLobbyHeroInfoClose) {
  ui.btnLobbyHeroInfoClose.addEventListener('click', closeLobbyHeroInfo);
}
if (ui.lobbyHeroInfoModal) {
  ui.lobbyHeroInfoModal.addEventListener('click', (e) => {
    if (e.target === ui.lobbyHeroInfoModal) closeLobbyHeroInfo();
  });
}

if (ui.btnLobbyReturnFromMatch) {
  ui.btnLobbyReturnFromMatch.addEventListener('click', () => {
    sfx.ensureContext();
    returnOnlineMatchToLobby();
  });
}

function switchTab(tab) {
  ui.tabQuick.classList.toggle('active', tab === 'quick');
  ui.tabManual.classList.toggle('active', tab === 'manual');
  ui.panelQuick.classList.toggle('hidden', tab !== 'quick');
  ui.panelManual.classList.toggle('hidden', tab !== 'manual');
}

ui.tabQuick.addEventListener('click', () => switchTab('quick'));
ui.tabManual.addEventListener('click', () => switchTab('manual'));

async function copyText(text, btn) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = 'Скопировано!';
    setTimeout(() => {
      btn.textContent = old;
    }, 1300);
  } catch (_err) {
    btn.textContent = 'Выделите и Ctrl+C';
  }
}

// Переключатель режима связи (Прямой P2P для Radmin / Через сервер Render)
(() => {
  const btnP2p = document.getElementById('btn-net-mode-p2p');
  const btnRelay = document.getElementById('btn-net-mode-relay');
  const relayRow = document.getElementById('net-relay-url-row');
  const relayInput = document.getElementById('input-net-relay-url');
  const relayReset = document.getElementById('btn-net-relay-reset');
  if (!btnP2p || !btnRelay || typeof net === 'undefined') return;
  if (relayInput && net.getRawRelayUrl) {
    relayInput.value = net.getRawRelayUrl();
    const saveUrl = () => {
      if (net.setRelayUrl) net.setRelayUrl(relayInput.value);
    };
    relayInput.addEventListener('input', saveUrl);
    relayInput.addEventListener('change', saveUrl);
  }
  if (relayReset && relayInput) {
    relayReset.addEventListener('click', () => {
      relayInput.value = '';
      if (net.setRelayUrl) net.setRelayUrl('');
      setNetStatus('Адрес сервера сброшен на стандартный Render.', 'info');
    });
  }
  const syncModeButtons = () => {
    const mode = net.getRoomMode ? net.getRoomMode() : 'p2p';
    const isP2p = mode === 'p2p';
    btnP2p.style.borderColor = isP2p ? '#e2984b' : '';
    btnP2p.style.color = isP2p ? '#ffd9a6' : '';
    btnP2p.style.background = isP2p ? 'rgba(226, 152, 75, 0.16)' : '';
    btnRelay.style.borderColor = !isP2p ? '#e2984b' : '';
    btnRelay.style.color = !isP2p ? '#ffd9a6' : '';
    btnRelay.style.background = !isP2p ? 'rgba(226, 152, 75, 0.16)' : '';
    if (relayRow) {
      relayRow.classList.toggle('hidden', isP2p);
      relayRow.style.display = isP2p ? 'none' : 'flex';
    }
  };
  btnP2p.addEventListener('click', () => {
    if (net.setRoomMode) net.setRoomMode('p2p');
    syncModeButtons();
    setNetStatus('Выбран режим: Прямой P2P (Radmin VPN / локалка, минимальный пинг). Все игроки должны выбрать этот же режим.', 'info');
  });
  btnRelay.addEventListener('click', () => {
    if (net.setRoomMode) net.setRoomMode('relay');
    syncModeButtons();
    setNetStatus('Выбран режим: Через сервер (без Radmin). Можно указать свой туннель (Cloudflare/Tuna/VPS) или оставить Render.', 'info');
  });
  syncModeButtons();
})();

ui.btnCreateRoom.addEventListener('click', async () => {
  ui.btnCreateRoom.disabled = true;
  try {
    const code = await net.createRoom();
    ui.roomCodeValue.textContent = code;
    ui.roomCodeBox.classList.remove('hidden');
    initHostLobbyOnRoomCreated(code);
  } catch (_err) {
  } finally {
    ui.btnCreateRoom.disabled = false;
  }
});

ui.btnCopyRoom.addEventListener('click', () => {
  copyText(ui.roomCodeValue.textContent, ui.btnCopyRoom);
});

ui.btnJoinRoom.addEventListener('click', async () => {
  ui.btnJoinRoom.disabled = true;
  try {
    await net.joinRoom(ui.inputRoomCode.value);
  } catch (_err) {
  } finally {
    ui.btnJoinRoom.disabled = false;
  }
});

ui.inputRoomCode.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') ui.btnJoinRoom.click();
});

ui.btnManualOffer.addEventListener('click', async () => {
  ui.btnManualOffer.disabled = true;
  try {
    if (selectedLobbyMode === 'solo') selectedLobbyMode = 'pvp';
    const offer = await net.createManualOffer();
    ui.manualOfferOut.value = offer;
    syncLobbyUi();
  } catch (err) {
    net.onStatus(err.message || 'Ошибка создания приглашения.', 'err');
  } finally {
    ui.btnManualOffer.disabled = false;
  }
});

ui.btnCopyOffer.addEventListener('click', () => {
  ui.manualOfferOut.select();
  copyText(ui.manualOfferOut.value, ui.btnCopyOffer);
});

ui.btnManualFinish.addEventListener('click', async () => {
  try {
    await net.completeManualAnswer(ui.manualAnswerIn.value);
  } catch (err) {
    net.onStatus(err.message || 'Неверный код ответа.', 'err');
  }
});

ui.btnManualAccept.addEventListener('click', async () => {
  ui.btnManualAccept.disabled = true;
  try {
    const answer = await net.acceptManualOffer(ui.manualOfferIn.value);
    ui.manualAnswerOut.value = answer;
  } catch (err) {
    net.onStatus(err.message || 'Неверный код приглашения.', 'err');
  } finally {
    ui.btnManualAccept.disabled = false;
  }
});

ui.btnCopyAnswer.addEventListener('click', () => {
  ui.manualAnswerOut.select();
  copyText(ui.manualAnswerOut.value, ui.btnCopyAnswer);
});

ui.btnDisconnect.addEventListener('click', () => {
  const wasInMatch = hasStartedGame && onlineLobby.phase === 'in_match';
  resetOnlineLobbyState();
  net.disconnect('Вы отключились от сетевой арены.');
  ui.roomCodeBox.classList.add('hidden');
  ui.manualOfferOut.value = '';
  ui.manualAnswerIn.value = '';
  ui.manualOfferIn.value = '';
  ui.manualAnswerOut.value = '';
  if (!wasInMatch) {
    ui.netStatusBar.textContent = 'Оффлайн. Создайте комнату (до 3 игроков) или подключитесь по коду друга.';
    ui.netStatusBar.className = 'net-status info';
  }
  syncLobbyUi();
});


