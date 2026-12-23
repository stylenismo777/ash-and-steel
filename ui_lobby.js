'use strict';
// МЕНЮ, ЭКРАНЫ ВЫБОРА, НАСТРОЙКИ, DEV-ПАНЕЛЬ, ЛОББИ И ОБРАБОТЧИКИ ВВОДА


function syncLobbyUi() {
  const online = net.isOnline();
  const isGuest = net.isGuest();
  const isWaitingHost = !online && net.role === 'host' && (net.peer || net.rtc);
  const totalPlayers = net.isHost() ? 1 + net.getGuestIds().length : players.length || 1;

  ui.netDot.className = `status-dot ${online ? 'online' : isWaitingHost ? 'waiting' : 'offline'}`;
  ui.netDot.classList.toggle('hidden', !online && !isWaitingHost);

  const activeMode = isGuest ? gameMode : selectedLobbyMode;
  for (const btn of [ui.modePvp, ui.modeCoop, ui.modeSolo]) {
    const m = btn.dataset.mode;
    btn.classList.toggle('active', m === activeMode);
    btn.disabled = isGuest || (online && m === 'solo');
  }
  if (ui.pvpMapBar) {
    ui.pvpMapBar.classList.toggle('hidden', activeMode !== 'pvp');
    if (activeMode === 'pvp') renderMapSelectButtons();
  }
  ui.modeLockHint.textContent = isGuest ? '(выбирает хост)' : online ? '(можно сменить и нажать «Начать бой»)' : '';

  ui.netConnectedBox.classList.toggle('hidden', !online);
  ui.netConnectPanels.classList.toggle('hidden', online);
  if (online) {
    const roleStr = net.isHost() ? 'Вы ХОСТ (P1)' : `Вы ГОСТЬ (${getMyPlayerId().toUpperCase()})`;
    const roomStr = net.roomCode ? ` • Код: ${net.roomCode}` : ' • Ручной P2P';
    ui.connectedSummary.textContent = `${roleStr}${roomStr} • Игроков: ${totalPlayers}/3`;
    ui.btnStartMatch.textContent = net.isHost() ? 'НАЧАТЬ / ПЕРЕЗАПУСТИТЬ БОЙ' : 'ЗАПРОСИТЬ РЕСТАРТ У ХОСТА';

    // Список игроков в лобби
    const pings = net.getGuestPings();
    const pills = [`<span class="lobby-player-pill">P1 • ${PLAYER_PRESETS.p1.name} (Хост)</span>`];
    const guestList = net.isHost() ? net.getGuestIds() : players.filter((p) => p.id !== 'p1').map((p) => p.id);
    for (const gid of guestList) {
      const preset = PLAYER_PRESETS[gid] || { name: gid.toUpperCase() };
      const pVal = pings[gid] != null ? ` • ${pings[gid]} мс` : '';
      pills.push(`<span class="lobby-player-pill">${gid.toUpperCase()} • ${preset.name}${pVal}</span>`);
    }
    ui.lobbyPlayersList.innerHTML = pills.join('');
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

function renderHeroListButtons() {
  const progData = window.ProgressStore ? window.ProgressStore.getData() : null;
  const secretUnlocked = isJjkUnlocked();
  const baseHeroes = window.HeroCatalog.HERO_ORDER || [];
  const secretHeroes = window.HeroCatalog.SECRET_HERO_ORDER || [];
  if (!secretUnlocked) {
    heroSelectPage = 0;
  }
  const pageHeroes = secretUnlocked && heroSelectPage === 1 ? secretHeroes : baseHeroes;

  const itemsHtml = pageHeroes.map((hid) => {
    const h = window.HeroCatalog.getHero(hid);
    const active = hid === previewHeroId ? 'active' : '';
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
      <button class="hero-item ${active}" data-hero="${hid}">
        <div class="hero-item-head">
          <strong>${h.name}</strong>
          ${winsBadge}
        </div>
        <span>${h.shortRole}</span>
        ${medalHtml}
      </button>
    `;
  }).join('');

  const pagerHtml = secretUnlocked
    ? `
      <div class="hero-page-bar">
        <button type="button" class="hero-page-btn" data-dir="-1" title="Предыдущая страница">◀</button>
        <span class="hero-page-num">${heroSelectPage + 1}</span>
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
      heroSelectPage = (heroSelectPage + dir + 2) % 2;
      renderHeroListButtons();
    });
  }
}

function selectPreviewHero(hid) {
  previewHeroId = window.HeroCatalog.getHero(hid).id;
  if (isJjkUnlocked() && Array.isArray(window.HeroCatalog.SECRET_HERO_ORDER)) {
    heroSelectPage = window.HeroCatalog.SECRET_HERO_ORDER.includes(previewHeroId) ? 1 : 0;
  } else {
    heroSelectPage = 0;
  }
  const h = window.HeroCatalog.getHero(previewHeroId);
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
  if (ui.heroSkillDesc) ui.heroSkillDesc.textContent = h.skillDesc || '—';
  if (ui.heroPassiveDesc) ui.heroPassiveDesc.textContent = h.passiveDesc || '—';
}

function renderMapSelectButtons() {
  if (!ui.mapSelectList) return;
  const jjkUnlocked = isJjkUnlocked();
  const visibleMapIds = window.MapCatalog.MAP_ORDER.filter((id) => {
    const m = window.MapCatalog.getMap(id);
    return jjkUnlocked || !m.isLargeJjkArena;
  });
  if (selectedMapPref !== 'auto' && !visibleMapIds.includes(selectedMapPref)) {
    selectedMapPref = 'auto';
    try {
      window.localStorage.setItem(MAP_STORAGE_KEY, selectedMapPref);
    } catch (_err) {}
  }
  const options = [
    { id: 'auto', name: 'Авто (случайная)', desc: 'Новая карта каждый забег', isJjk: false },
    ...visibleMapIds.map((id) => {
      const m = window.MapCatalog.getMap(id);
      return { id: m.id, name: m.name, desc: m.shortDesc, isJjk: !!m.isLargeJjkArena };
    })
  ];
  ui.mapSelectList.innerHTML = options
    .map(
      (opt) => `
        <button class="map-btn ${opt.isJjk ? 'map-btn-jjk' : ''} ${selectedMapPref === opt.id ? 'active' : ''}" data-map="${opt.id}">
          <strong>${opt.name}</strong>
          <span>${opt.desc}</span>
        </button>
      `
    )
    .join('');

  for (const btn of ui.mapSelectList.querySelectorAll('.map-btn')) {
    btn.addEventListener('click', () => {
      selectedMapPref = btn.dataset.map;
      try {
        window.localStorage.setItem(MAP_STORAGE_KEY, selectedMapPref);
      } catch (_err) {}
      renderMapSelectButtons();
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

function openHeroSelect() {
  previewHeroId = playerHeroChoices.p1 || 'knight';
  previewYaw = 0.25;
  selectPreviewHero(previewHeroId);
  closeMainMenu();
  closeMatchSetup();
  if (typeof syncTrainingEntryButtons === 'function') syncTrainingEntryButtons();
  ui.heroSelectModal.classList.remove('hidden');
}

function openMatchSetup() {
  const h = window.HeroCatalog.getHero(previewHeroId);
  if (ui.setupHeroBadge) ui.setupHeroBadge.textContent = h.name;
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
  if (!roomId || !window.MapCatalog.ROOMS[roomId]) return;
  markRunDevTainted();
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
    const st = window.GameSettings.get();
    renderKeybindsUi(st);
    renderControlsHint(st);
  }
  if (isHeroSelectOpen()) renderHeroListButtons();
  if (isProgressModalOpen()) renderProgressModal();
  if (typeof renderTrainingHeroSwitcher === 'function') renderTrainingHeroSwitcher();
}

function openDevModal() {
  if (!ui.devModal) return;
  syncSecretJjkUi();
  if (devState.accessLevel === 'full' || devState.unlocked) {
    ui.devLockView.classList.add('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    ui.devControlsView.classList.remove('hidden');
    ui.devGodMode.checked = devState.godMode;
    ui.devInfStamina.checked = devState.infStamina;
    if (ui.devNoDebuffs) ui.devNoDebuffs.checked = devState.noDebuffs;
    if (ui.devInfSkills) ui.devInfSkills.checked = devState.infSkills;
    syncDevWaveBtn();
  } else if (devState.accessLevel === 'secret' && ui.devSecretView) {
    ui.devLockView.classList.add('hidden');
    ui.devControlsView.classList.add('hidden');
    ui.devSecretView.classList.remove('hidden');
  } else {
    ui.devLockView.classList.remove('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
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
    if (ui.devSecretView) ui.devSecretView.classList.remove('hidden');
    syncSecretJjkUi();
  } else if (code === '223') {
    devState.accessLevel = 'full';
    devState.unlocked = true;
    ui.devPassErr.classList.add('hidden');
    ui.devLockView.classList.add('hidden');
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
    ui.devControlsView.classList.remove('hidden');
    ui.devGodMode.checked = devState.godMode;
    ui.devInfStamina.checked = devState.infStamina;
    if (ui.devNoDebuffs) ui.devNoDebuffs.checked = devState.noDebuffs;
    if (ui.devInfSkills) ui.devInfSkills.checked = devState.infSkills;
    syncSecretJjkUi();
    syncDevWaveBtn();
  } else {
    ui.devPassErr.classList.remove('hidden');
    ui.devPassInput.select();
  }
}

function syncFullscreenButtons() {
  const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (ui.btnSettingsFullscreen) {
    ui.btnSettingsFullscreen.textContent = isFs ? 'Выйти из полного экрана' : 'Включить полный экран';
  }
}

function toggleFullscreen() {
  const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (isFs) {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } else {
    const targetEl = document.documentElement;
    if (targetEl.requestFullscreen) targetEl.requestFullscreen().catch(() => {});
    else if (targetEl.webkitRequestFullscreen) targetEl.webkitRequestFullscreen();
  }
}

function isHeroDetailsOpen() {
  return ui.heroDetailsModal && !ui.heroDetailsModal.classList.contains('hidden');
}

function openHeroDetails(heroId) {
  if (!ui.heroDetailsModal) return;
  const h = window.HeroCatalog.getHero(heroId);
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
    { key: 'E', cls: '', data: det.skill || { title: h.skillName || 'Особое умение', tag: '', bullets: [h.skillDesc || '—'] } },
    { key: 'ПАССИВКА', cls: 'hd-passive', data: det.passive || { title: 'Пассивное умение', tag: '', bullets: [h.passiveDesc] } }
  ];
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

function closeHeroSelect() {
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

function openSettingsModal(fromMenu = isMainMenuOpen()) {
  settingsOpenedFromMenu = !!fromMenu;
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
      if (nextGroup === 'classic' || nextGroup === 'jjk') {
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
  if (!jjkUnlocked) progressHeroesFilter = 'classic';

  const classicOrder = window.HeroCatalog.HERO_ORDER || [];
  const secretOrder = window.HeroCatalog.SECRET_HERO_ORDER || [];
  const activeHeroesOrder = jjkUnlocked && progressHeroesFilter === 'jjk' ? secretOrder : classicOrder;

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

    const subToggleHtml = jjkUnlocked
      ? `
        <div class="progress-subtoggle" role="tablist" aria-label="Категория героев">
          <button type="button" class="progress-subtoggle-btn ${progressHeroesFilter === 'classic' ? 'active' : ''}" data-progress-hero-group="classic">Классические (${classicOrder.length})</button>
          <button type="button" class="progress-subtoggle-btn ${progressHeroesFilter === 'jjk' ? 'active' : ''}" data-progress-hero-group="jjk">Магическая битва (${secretOrder.length})</button>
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
  const secretVisible = isJjkUnlocked();
  const visibleItems = window.GameSettings.KEYBIND_LABELS.filter((item) => secretVisible || !item.secretOnly);
  ui.keybindsList.innerHTML = visibleItems.map((item) => {
    const isListening = listeningKeybindAction === item.action;
    const labelText = isListening ? 'Нажмите...' : window.GameSettings.formatKeyCode(kb[item.action]);
    return `
      <div class="keybind-row">
        <span>${item.label}</span>
        <button class="keybind-btn ${isListening ? 'listening' : ''}" data-action="${item.action}">${labelText}</button>
      </div>
    `;
  }).join('');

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
  const skillHint = isJjkUnlocked()
    ? `<kbd>${fmt(kb.skill || 'KeyE')}</kbd>/<kbd>${fmt(kb.extraSkill || 'KeyQ')}</kbd> умения`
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

  ui.setMusicEnabled.checked = st.musicEnabled;
  const mPct = Math.round(st.musicVolume * 100);
  ui.setMusicVol.value = String(mPct);
  ui.setMusicVolVal.textContent = `${mPct}%`;
  ui.setMusicVol.disabled = !st.musicEnabled;

  ui.setSfxEnabled.checked = st.sfxEnabled;
  const sPct = Math.round(st.sfxVolume * 100);
  ui.setSfxVol.value = String(sPct);
  ui.setSfxVolVal.textContent = `${sPct}%`;
  ui.setSfxVol.disabled = !st.sfxEnabled;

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

  const anyAudioOn = (st.musicEnabled && st.musicVolume > 0) || (st.sfxEnabled && st.sfxVolume > 0);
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
  mouse.x = mouse.screenX + cam.x;
  mouse.y = mouse.screenY + cam.y;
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

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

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
    if (isDevModalOpen()) {
      closeDevModal();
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
      closeHeroSelect();
      openMainMenu();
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
});

function toggleSound() {
  const st = window.GameSettings.get();
  const anyOn = (st.musicEnabled && st.musicVolume > 0) || (st.sfxEnabled && st.sfxVolume > 0);
  window.GameSettings.set({
    musicEnabled: !anyOn,
    sfxEnabled: !anyOn
  });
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
  openHeroSelect();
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
  openHeroSelect();
});

// Выбор героя и 360°-вращение превью
ui.btnHeroBackX.addEventListener('click', () => {
  closeHeroSelect();
  openMainMenu();
});

ui.btnHeroBack.addEventListener('click', () => {
  closeHeroSelect();
  openMainMenu();
});

ui.btnHeroConfirm.addEventListener('click', () => {
  sfx.ensureContext();
  playerHeroChoices.p1 = previewHeroId;
  try {
    window.localStorage.setItem(HERO_STORAGE_KEY, previewHeroId);
  } catch (_err) {}
  if (window.ProgressStore) {
    window.ProgressStore.setLastChoice(previewHeroId, selectedDifficulty);
  }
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
if (ui.btnSecretUnlockJjk) ui.btnSecretUnlockJjk.addEventListener('click', handleUnlockJjkHeroes);
if (ui.btnDevUnlockJjk) ui.btnDevUnlockJjk.addEventListener('click', handleUnlockJjkHeroes);
if (ui.btnDevSecretRelogin) {
  ui.btnDevSecretRelogin.addEventListener('click', () => {
    devState.accessLevel = 'none';
    if (ui.devSecretView) ui.devSecretView.classList.add('hidden');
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
  selectedLobbyMode = 'coop';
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
ui.btnMuteAll.addEventListener('click', toggleSound);

ui.setMusicEnabled.addEventListener('change', () => {
  window.GameSettings.set({ musicEnabled: ui.setMusicEnabled.checked });
  if (ui.setMusicEnabled.checked) sfx.ensureContext();
});

ui.setMusicVol.addEventListener('input', () => {
  window.GameSettings.set({ musicVolume: Number(ui.setMusicVol.value) / 100 });
});

ui.setSfxEnabled.addEventListener('change', () => {
  window.GameSettings.set({ sfxEnabled: ui.setSfxEnabled.checked });
  if (ui.setSfxEnabled.checked) sfx.ensureContext();
});

ui.setSfxVol.addEventListener('input', () => {
  window.GameSettings.set({ sfxVolume: Number(ui.setSfxVol.value) / 100 });
});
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

// ============================================================================
// КНОПКИ СЕТЕВОГО ЛОББИ
// ============================================================================
for (const btn of [ui.modePvp, ui.modeCoop, ui.modeSolo]) {
  btn.addEventListener('click', () => {
    const m = btn.dataset.mode;
    if (net.isGuest()) return;
    if (m === 'solo') {
      if (net.isOnline()) net.disconnect('Переход в одиночный режим.');
      selectedLobbyMode = 'solo';
      hasStartedGame = true;
      closeNetModal(true);
      resetGame('solo');
      syncLobbyUi();
      return;
    }
    selectedLobbyMode = m;
    syncLobbyUi();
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

ui.btnCreateRoom.addEventListener('click', async () => {
  ui.btnCreateRoom.disabled = true;
  try {
    if (selectedLobbyMode === 'solo') selectedLobbyMode = 'pvp';
    const code = await net.createRoom();
    ui.roomCodeValue.textContent = code;
    ui.roomCodeBox.classList.remove('hidden');
    syncLobbyUi();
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

ui.btnStartMatch.addEventListener('click', () => {
  hasStartedGame = true;
  closeNetModal(true);
  if (net.isHost()) {
    const nextMode = selectedLobbyMode === 'solo' ? 'pvp' : selectedLobbyMode;
    if (nextMode !== gameMode) {
      pvpScore = { p1: 0, p2: 0, p3: 0 };
    }
    resetGame(nextMode);
  } else {
    resetGame();
  }
});

ui.btnDisconnect.addEventListener('click', () => {
  net.disconnect('Вы отключились от сетевой арены.');
  ui.roomCodeBox.classList.add('hidden');
  ui.manualOfferOut.value = '';
  ui.manualAnswerIn.value = '';
  ui.manualOfferIn.value = '';
  ui.manualAnswerOut.value = '';
});


