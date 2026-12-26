'use strict';
// БОЕВАЯ ЛОГИКА, ТЕРРИТОРИИ, СНАРЯДЫ И ПАССИВКИ СЕКРЕТНЫХ ГЕРОЕВ «МАГИЧЕСКОЙ БИТВЫ»
// (Сатору Годжо, Рёмен Сукуна, Махорага)

const JJK_RANDOM_SLASH_ANGLES = [0, PI * 0.5, PI * 0.25, -PI * 0.25];
const sukunaStorms = [];
let jjkBattleElapsed = 0;
let jjkHeatStep = 0;
let jjkPvpHeatStep = 0;

// Реестр 11 категорий урона для системы адаптации Махораги (8 шагов по -7%, пробивные — до 5 шагов)
const JJK_DMG_CATEGORIES = {
  fist: { id: 'fist', label: 'УДАРЫ', maxStacks: 8, piercing: false },
  black_flash: { id: 'black_flash', label: 'ЧЁРН. ВСП.', maxStacks: 8, piercing: false },
  blade: { id: 'blade', label: 'КЛИНКИ', maxStacks: 8, piercing: false },
  heaven_spear: { id: 'heaven_spear', label: 'КОПЬЁ НЕБ.', maxStacks: 5, piercing: true },
  mahito_soul: { id: 'mahito_soul', label: 'ДУША', maxStacks: 8, piercing: false },
  geto_spirits: { id: 'geto_spirits', label: 'ПРОКЛЯТИЯ', maxStacks: 8, piercing: false },
  kashimo_elec: { id: 'kashimo_elec', label: 'МОЛНИЯ', maxStacks: 8, piercing: false },
  hakari_pure: { id: 'hakari_pure', label: 'ЭНЕРГИЯ', maxStacks: 8, piercing: false },
  sukuna_slash: { id: 'sukuna_slash', label: 'РАЗРЕЗЫ', maxStacks: 8, piercing: false },
  gojo_blue_red: { id: 'gojo_blue_red', label: 'БЕЗГРАНИЧ.', maxStacks: 8, piercing: false },
  gojo_purple: { id: 'gojo_purple', label: 'ФИОЛЕТОВ.', maxStacks: 5, piercing: true }
};

function getJjkCategoryInfo(cat) {
  if (cat === 'kashimo_elec_ult') {
    return { id: 'kashimo_elec_ult', label: 'МОЛНИЯ УЛЬТ', maxStacks: 5, piercing: true };
  }
  return JJK_DMG_CATEGORIES[cat] || JJK_DMG_CATEGORIES.blade;
}

function clearJjkWorldState() {
  jjkDomains.length = 0;
  jjkSlashes.length = 0;
  sukunaStorms.length = 0;
  if (typeof jjkSuperEffects !== 'undefined' && Array.isArray(jjkSuperEffects)) jjkSuperEffects.length = 0;
  if (typeof jjkBolts !== 'undefined' && Array.isArray(jjkBolts)) jjkBolts.length = 0;
  if (typeof clearJjkClashState === 'function') clearJjkClashState();
  if (typeof clearWaxiddWorldState === 'function') clearWaxiddWorldState();
  if (typeof clearStylenismoWorldState === 'function') clearStylenismoWorldState();
  if (window.JjkRenderer && window.JjkRenderer.clearSukunaStormOverlay) {
    window.JjkRenderer.clearSukunaStormOverlay();
  }
  if (typeof resetLocalScreenCssFx === 'function') resetLocalScreenCssFx();
}

// Реестр супер-приёмов 4-го слота HUD (легко расширяется для Захода 2: Махорага, Хакари, Итадори)
const JJK_SUPER_SKILL_REGISTRY = {
  gojo: {
    id: 'gojo_purple200',
    name: 'Фиолет.',
    hint: 'Клик: Пустой Фиолетовый (КД 12с) • Удерж. 0.65с: 200% Фиолетовый (КД 60с)',
    cd: 60,
    icon: 'purple200',
    getCd: (p) => p.gojoPurple200Cd || 0,
    getActive: (p) =>
      p.state === 'gojo_r_hold' ||
      p.state === 'gojo_purple_charge' ||
      p.state === 'gojo_purple200_cast' ||
      (p.state === 'gojo_e_hold' && p.gojoChargeKind === 'purple200')
  },
  sukuna: {
    id: 'sukuna_storm',
    name: 'Шквал',
    hint: 'Шквал Мировых Разрезов',
    cd: 60,
    icon: 'storm',
    getCd: (p) => p.sukunaStormCd || 0,
    getActive: (p) => p.state === 'sukuna_storm_cast' || p.state === 'sukuna_e_hold'
  },
  kashimo: {
    id: 'kashimo_dragon',
    name: 'Дракон',
    hint: 'Громовой Дракон (Удар Небес)',
    cd: 60,
    icon: 'dragon',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) => p.state === 'kashimo_dragon_cast'
  },
  geto: {
    id: 'geto_uzumaki',
    name: 'Узумаки',
    hint: 'Максимум: Узумаки (поглощает духов)',
    cd: 60,
    icon: 'uzumaki',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) => p.state === 'geto_uzumaki_cast'
  },
  yuta: {
    id: 'yuta_love_beam',
    name: 'Луч Любви',
    hint: 'Луч Чистой Любви',
    cd: 60,
    icon: 'love_beam',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) => p.state === 'yuta_beam_cast'
  },
  toji: {
    id: 'toji_blitz',
    name: 'Блиц',
    hint: 'Блиц Небесного Ограничения',
    cd: 55,
    icon: 'blitz',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) => p.state === 'toji_blitz_cast' || p.state === 'toji_blitz' || (p.tojiBlitzTimer || 0) > 0
  },
  fallen_paladin: {
    id: 'fp_ascend',
    name: 'Вознесение',
    hint: 'Вознесение Падшего (нужно 6/6 Осколков Тьмы, без КД)',
    cd: 0,
    icon: 'fp_ascend',
    getCd: () => 0,
    getActive: (p) => (p.fpAscendTimer || 0) > 0
  },
  waxidd: {
    id: 'waxidd_barrage',
    name: 'Бомбёжка',
    hint: 'Кровавая Бомбардировка: 7 красных шипастых бомб с неба',
    cd: 52,
    icon: 'waxidd_barrage',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) => p.state === 'waxidd_ult_cast'
  },
  stylenismo: {
    id: 'stylenismo_blackhole',
    name: 'Чёрная Дыра',
    hint: 'Чёрная Дыра: воронка в любой точке карты (радиус 540 px), тянет врагов к эпицентру и взрывается',
    cd: 58,
    icon: 'stylenismo_blackhole',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) =>
      p.state === 'grav_ult_cast' ||
      (typeof stylenismoBlackHoles !== 'undefined' && stylenismoBlackHoles.some((bh) => bh && bh.ownerId === p.id))
  },
  mahito: {
    id: 'mahito_worm',
    name: 'Червь',
    hint: 'Монстр Трансфигурации (Душевный Червь)',
    cd: 60,
    icon: 'worm',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) => p.state === 'mahito_worm_cast' || p.state === 'mahito_worm' || (p.mahitoWormTimer || 0) > 0
  },
  mahoraga: {
    id: 'mahoraga_leap',
    name: 'Обвал',
    hint: 'Обвал Сибуи (Прыжок Титана)',
    cd: 60,
    icon: 'titan_leap',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) => p.state === 'mahoraga_leap_cast' || p.state === 'mahoraga_leap'
  },
  hakari: {
    id: 'hakari_gamble',
    name: 'Ва-Банк',
    hint: 'Стойка Ва-Банк → Тройной Кулак',
    cd: 55,
    icon: 'gamble',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) =>
      p.state === 'hakari_gamble_stance' || (p.hakariGambleStanceTimer || 0) > 0 || (p.hakariTripleTimer || 0) > 0
  },
  itadori: {
    id: 'itadori_divergent',
    name: 'Дивергент',
    hint: 'Дивергентный Кулак: Сверх-Детонация',
    cd: 55,
    icon: 'divergent',
    getCd: (p) => p.superSkillCd || 0,
    getActive: (p) => p.state === 'itadori_div_cast' || p.state === 'itadori_div_dash'
  }
};

function getJjkSuperSkillConfig(heroId) {
  return heroId && JJK_SUPER_SKILL_REGISTRY[heroId] ? JJK_SUPER_SKILL_REGISTRY[heroId] : null;
}

function tryJjkSuperSkill(p, inp) {
  if (!p || !p.isPlayer || p.state === 'dead') return false;
  const aim = inp && typeof inp.aim === 'number' ? inp.aim : p.angle;

  if (p.heroClass === 'gojo') {
    if ((p.gojoBrainOverheatTimer || 0) > 0) {
      emitText(p.x, p.y - 30, `ПЕРЕГРЕВ МОЗГА: ${p.gojoBrainOverheatTimer.toFixed(1)}с`, '#ff5e78', 0.88);
      return true;
    }
    if ((p.gojoOrbitLockTimer || 0) > 0) {
      emitText(p.x, p.y - 34, 'ОРБИТА СИНЕГО АКТИВНА!', '#5ce1ff', 0.9);
      return true;
    }
    if (p.state !== 'idle' && p.state !== 'recovery') return true;
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'gojo_r_hold';
    p.stateTimer = 0;
    p.gojoChargeKind = 'purple_r';
    p.gojoChargeTimer = 0;
    p.attackOriginAngle = aim;
    p.angle = aim;
    return true;
  }

  if (p.heroClass === 'sukuna') {
    if ((p.sukunaExhaustTimer || 0) > 0) {
      emitText(p.x, p.y - 30, `ИСТОЩЕНИЕ ХРАМА: ${p.sukunaExhaustTimer.toFixed(1)}с`, '#ff4d6a', 0.88);
      return true;
    }
    if ((p.sukunaStormCd || 0) > 0) {
      emitText(p.x, p.y - 34, `ШКВАЛ: ${p.sukunaStormCd.toFixed(1)}с`, '#ff425e', 0.9);
      return true;
    }
    if (p.state !== 'idle' && p.state !== 'recovery') return true;
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'sukuna_storm_cast';
    p.stateTimer = 0;
    p.sukunaStormCharge = 0;
    p.superCastTimer = 1.3;
    p.superCastMax = 1.3;
    p.superCastKind = 'sukuna_storm';
    p.attackOriginAngle = aim;
    p.angle = aim;
    return true;
  }

  if (p.heroClass === 'mahoraga') {
    return tryMahoragaTitanLeap(p, inp);
  }

  if (typeof tryJjkPack2SuperSkill === 'function' && tryJjkPack2SuperSkill(p, inp)) return true;
  if (typeof tryJjkPack3SuperSkill === 'function' && tryJjkPack3SuperSkill(p, inp)) return true;
  if (typeof tryJjkPack4SuperSkill === 'function' && tryJjkPack4SuperSkill(p, inp)) return true;
  return false;
}

function emitSukunaStormFx(phase, dur = 0.8, seed = 1) {
  if (window.JjkRenderer && window.JjkRenderer.triggerSukunaStormOverlay) {
    if (phase === 'clear') window.JjkRenderer.clearSukunaStormOverlay();
    else window.JjkRenderer.triggerSukunaStormOverlay(phase, dur, seed);
  }
  sendNetEvent({ k: 'sukunaStorm', phase, dur, seed });
}

function hasActiveGojoDomain(entity) {
  if (!entity || !entity.isPlayer || entity.heroClass !== 'gojo') return false;
  if (typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized()) return false;
  if (typeof jjkDomains === 'undefined' || !Array.isArray(jjkDomains)) return false;
  return jjkDomains.some(
    (d) =>
      d &&
      d.kind === 'void' &&
      d.ownerId === entity.id &&
      (d.timer || 0) > 0 &&
      (typeof isPointInDomainSector !== 'function' || isPointInDomainSector(d, entity.x, entity.y))
  );
}

// Структурированный список активных адаптаций Махораги для мини-HUD (и хост, и гость)
function getMahoragaAdaptHudList(p) {
  if (!p || !p.isPlayer || p.heroClass !== 'mahoraga' || !p.jjkAdaptMap) return [];
  const list = [];
  for (const cat of Object.keys(p.jjkAdaptMap)) {
    const entry = p.jjkAdaptMap[cat];
    const stacks = (entry && entry.stacks) || 0;
    if (stacks <= 0) continue;
    const info = getJjkCategoryInfo(cat);
    const lastTick = entry && typeof entry.lastTick === 'number' ? entry.lastTick : -99;
    list.push({
      id: info.id,
      label: info.label,
      stacks: clamp(stacks, 0, info.maxStacks),
      maxStacks: info.maxStacks,
      piercing: !!info.piercing,
      reductionPct: Math.round(clamp(stacks, 0, info.maxStacks) * 7),
      lastTick,
      recentlyTicked: gameTime - lastTick <= 0.9,
      isPrimary: p.jjkAdaptCat === info.id
    });
  }
  list.sort((a, b) => {
    if (b.stacks !== a.stacks) return b.stacks - a.stacks;
    return b.lastTick - a.lastTick;
  });
  return list;
}

function resetJjkBattleTimers() {
  jjkBattleElapsed = 0;
  jjkHeatStep = 0;
  jjkPvpHeatStep = 0;
  pvpElapsed = 0;
  for (const p of players) {
    if (p) p.jjkFlaskTimer = 0;
  }
}

// 3-фазный «Накал битвы» для JJK PvP (кривая 5–10 минутного боя)
function getJjkPvpHeatState(elapsedSec = pvpElapsed) {
  const t = Math.max(0, Number(elapsedSec) || 0);
  if (t < 300) {
    return { phase: 1, phaseName: 'Дуэль техник', dmgMult: 1.0, healMult: 1.0, step: 0 };
  }
  if (t < 450) {
    const step2 = 1 + Math.floor((t - 300) / 30); // 1..5 -> 1.10..1.50
    return {
      phase: 2,
      phaseName: 'Экватор — Накал',
      dmgMult: Math.round((1 + step2 * 0.1) * 100) / 100,
      healMult: 0.85,
      step: step2
    };
  }
  // Фаза III «Кульминация» (7:30+)
  const healMult = t >= 540 ? 0.35 : 0.6;
  if (t < 600) {
    const k = Math.floor((t - 450) / 30); // 0..4 -> 1.75..2.75
    return {
      phase: 3,
      phaseName: 'Кульминация',
      dmgMult: Math.round((1.75 + k * 0.25) * 100) / 100,
      healMult,
      step: 6 + k
    };
  }
  const extra = Math.floor((t - 600) / 30); // 0 -> 3.00, 1 -> 3.30 ...
  return {
    phase: 3,
    phaseName: 'Кульминация',
    dmgMult: Math.round((3.0 + extra * 0.3) * 100) / 100,
    healMult,
    step: 11 + extra
  };
}

function getJjkHealMult(entity) {
  if (gameMode === 'pvp' && isJjkHero(entity)) {
    return getJjkPvpHeatState(pvpElapsed).healMult;
  }
  return 1.0;
}

// Универсальный хелпер лечения для JJK-героев (учитывает срез хила в PvP)
function applyJjkHeal(entity, rawAmount) {
  if (!entity || entity.state === 'dead' || entity.hp <= 0) return 0;
  const mult = getJjkHealMult(entity);
  const scaled = Math.max(0, Math.round((rawAmount || 0) * mult));
  const healed = Math.min(entity.maxHp - entity.hp, scaled);
  if (healed > 0) {
    entity.hp += healed;
  }
  return healed;
}

function getJjkBattleHeatMult(attacker) {
  if (!isJjkHero(attacker)) return 1.0;
  if (gameMode === 'pvp') {
    return getJjkPvpHeatState(pvpElapsed).dmgMult;
  }
  if (jjkHeatStep <= 0) return 1.0;
  return 1 + Math.min(1.05, jjkHeatStep * 0.15);
}

function updateJjkBattleTimers(dt) {
  if (gameOver) return;
  if (gameMode === 'pvp') {
    pvpElapsed += dt;
  }
  const aliveJjk = players.filter((p) => p && p.state !== 'dead' && isJjkHero(p));
  if (aliveJjk.length === 0) return;

  if (gameMode === 'pvp') {
    // 3-фазный «Накал битвы» в JJK PvP
    const heat = getJjkPvpHeatState(pvpElapsed);
    if (heat.step > jjkPvpHeatStep) {
      jjkPvpHeatStep = heat.step;
      const dmgPct = Math.round((heat.dmgMult - 1) * 100);
      const healPct = Math.round(heat.healMult * 100);
      const col = heat.phase >= 3 ? '#ff4d6a' : '#ff9e42';
      emitSfx('parry');
      for (const p of aliveJjk) {
        emitText(p.x, p.y - 54, `${heat.phaseName.toUpperCase()}: УРОН +${dmgPct}%!`, col, 1.15);
        emitParticles(p.x, p.y, col, 14, 30, 140, 0.22, 0.48, 3.4);
      }
      emitLog(
        `Фаза ${heat.phase} «${heat.phaseName}»: урон JJK ×${heat.dmgMult.toFixed(2)}, лечение ${healPct}%!`,
        heat.phase >= 3 ? 'blood' : 'gold'
      );
    }

    // Авто-фляги в JJK PvP: каждые 40 с (Махораге каждые 65 с), лимит 3 штуки
    for (const p of aliveJjk) {
      const interval = p.heroClass === 'mahoraga' ? 65 : 40;
      p.jjkFlaskTimer = (p.jjkFlaskTimer || 0) + dt;
      if (p.jjkFlaskTimer >= interval) {
        p.jjkFlaskTimer -= interval;
        if ((p.potions || 0) < 3) {
          p.potions = (p.potions || 0) + 1;
          emitSfx('potion');
          emitText(p.x, p.y - 42, '+1 ФЛЯГА!', '#7fe0a0', 1.05);
          emitParticles(p.x, p.y, '#e84855', 10, 20, 90, 0.2, 0.45, 3.0);
        }
      }
    }
    return;
  }

  // В PvE таймер тикает только пока идёт бой в зале (дверь закрыта и есть враги)
  if ((gameMode === 'solo' || gameMode === 'coop') && (doorOpen || enemies.length === 0)) {
    return;
  }

  jjkBattleElapsed += dt;

  // «Накал битвы» (PvE): с 60-й секунды каждые 30 с +15% к урону (до 240 с = +105%)
  const newStep = jjkBattleElapsed >= 60 ? Math.min(7, 1 + Math.floor((jjkBattleElapsed - 60) / 30)) : 0;
  if (newStep > jjkHeatStep) {
    jjkHeatStep = newStep;
    const pct = jjkHeatStep * 15;
    emitSfx('parry');
    for (const p of aliveJjk) {
      emitText(p.x, p.y - 54, `НАКАЛ БИТВЫ: УРОН +${pct}%!`, '#ff9e42', 1.15);
      emitParticles(p.x, p.y, '#ff9e42', 14, 30, 140, 0.22, 0.48, 3.4);
    }
    emitLog(`Накал битвы! Урон героев «Магической битвы» вырос на +${pct}%!`, 'gold');
  }

  // Авто-фляги в PvE (Годжо/Сукуна — каждые 30 с, Махорага — каждые 60 с, кап 3 фляги)
  for (const p of aliveJjk) {
    const interval = p.heroClass === 'mahoraga' ? 60 : 30;
    p.jjkFlaskTimer = (p.jjkFlaskTimer || 0) + dt;
    if (p.jjkFlaskTimer >= interval) {
      p.jjkFlaskTimer -= interval;
      if ((p.potions || 0) < 3) {
        p.potions = (p.potions || 0) + 1;
        emitSfx('potion');
        emitText(p.x, p.y - 42, '+1 ФЛЯГА!', '#7fe0a0', 1.05);
        emitParticles(p.x, p.y, '#e84855', 10, 20, 90, 0.2, 0.45, 3.0);
      }
    }
  }
}

function resetMahoragaAdaptation(p) {
  if (!p) return;
  p.mahoAdaptStacks = { melee: 0, ranged: 0, dot: 0 };
  p.mahoTotalAdaptations = 0;
  p.jjkAdaptMap = {};
  p.jjkAdaptStacks = 0;
  p.jjkAdaptCat = '';
  p.jjkPierceReady = false;
  p.mahoAdaptCd = 0;
  p.mahoWheelFlash = 0;
  p.mahoAdaptBuffTimer = 0;
}

function syncMahoragaAdaptSummary(p) {
  if (!p) return;
  const map = p.jjkAdaptMap || {};
  let maxStacks = 0;
  let total = 0;
  let bestCat = '';
  for (const cat of Object.keys(map)) {
    const st = (map[cat] && map[cat].stacks) || 0;
    if (st > 0) {
      total += st;
      if (st > maxStacks) {
        maxStacks = st;
        bestCat = cat;
      }
    }
  }
  p.jjkAdaptStacks = maxStacks;
  p.mahoTotalAdaptations = total;
  if (!p.jjkAdaptCat || !(map[p.jjkAdaptCat] && map[p.jjkAdaptCat].stacks > 0)) {
    p.jjkAdaptCat = bestCat;
  }
  p.jjkPierceReady = maxStacks >= 4;
}

function getMahoragaAdaptStacks(entity, cat) {
  if (!entity || !entity.jjkAdaptMap || !entity.jjkAdaptMap[cat]) return 0;
  return entity.jjkAdaptMap[cat].stacks || 0;
}

// Проверка: накопил ли Махорага 4+ стаков адаптации против конкретной цели (для пробития барьера обычными атаками)
function isMahoragaAdaptedToTarget(attacker, defender) {
  if (!attacker || !attacker.isPlayer || attacker.heroClass !== 'mahoraga') return false;
  if (!defender) return (attacker.jjkAdaptStacks || 0) >= 4;
  if (defender.isPlayer) {
    if (defender.heroClass === 'gojo') {
      return (
        getMahoragaAdaptStacks(attacker, 'gojo_blue_red') >= 4 ||
        getMahoragaAdaptStacks(attacker, 'gojo_purple') >= 4
      );
    }
    if (defender.heroClass === 'sukuna') {
      return getMahoragaAdaptStacks(attacker, 'sukuna_slash') >= 4;
    }
    if (defender.heroClass === 'mahito') {
      return getMahoragaAdaptStacks(attacker, 'mahito_soul') >= 4;
    }
    if (defender.heroClass === 'geto') {
      return getMahoragaAdaptStacks(attacker, 'geto_spirits') >= 4;
    }
    if (defender.heroClass === 'kashimo') {
      return (
        getMahoragaAdaptStacks(attacker, 'kashimo_elec') >= 4 ||
        getMahoragaAdaptStacks(attacker, 'kashimo_elec_ult') >= 4
      );
    }
    if (defender.heroClass === 'hakari') {
      return getMahoragaAdaptStacks(attacker, 'hakari_pure') >= 4;
    }
  }
  return (attacker.jjkAdaptStacks || 0) >= 4;
}

function isMahoragaVoidImmune(cand) {
  if (!cand || !cand.isPlayer || cand.heroClass !== 'mahoraga') return false;
  return getMahoragaAdaptStacks(cand, 'gojo_blue_red') >= 8 || (cand.mahoAdaptBuffTimer || 0) > 0;
}

function resolveJjkDmgCategory(attacker, dmgType, explicitCategory) {
  if (explicitCategory) return explicitCategory;
  if (attacker) {
    if (attacker.isGetoSpirit) return 'geto_spirits';
    const hc = attacker.heroClass || '';
    if (hc === 'gojo') {
      return attacker.attackType === 'gojo_purple' ? 'gojo_purple' : 'gojo_blue_red';
    }
    if (hc === 'sukuna') return 'sukuna_slash';
    if (hc === 'mahoraga') return 'blade';
    if (hc === 'itadori') return 'fist';
    if (hc === 'toji') return (attacker.tojiWeapon || 'dagger') === 'spear' ? 'heaven_spear' : 'blade';
    if (hc === 'mahito') return 'mahito_soul';
    if (hc === 'yuta') return 'blade';
    if (hc === 'geto') return 'fist';
    if (hc === 'kashimo') return (attacker.kashimoAmberTimer || 0) > 0 ? 'kashimo_elec_ult' : 'kashimo_elec';
    if (hc === 'hakari') return (attacker.hakariLastHitMode || 'phys') === 'pure' ? 'hakari_pure' : 'fist';
    if (hc === 'mage') return 'hakari_pure';
    if (hc) return 'blade';
    const arch = attacker.archetype || '';
    if (arch === 'bone_golem') return 'fist';
    if (arch === 'mage' || arch === 'miniboss_necro' || arch === 'priest_light' || arch === 'imp_caster') {
      return 'hakari_pure';
    }
  }
  return dmgType === 'dot' ? 'hakari_pure' : 'blade';
}

function spawnJjkSlashVisual(x, y, angle, len, heavy = false, color = '#ff2e4c') {
  jjkSlSeqId++;
  const maxTimer = heavy ? 0.34 : 0.22;
  jjkSlashes.push({
    id: `jsl${jjkSlSeqId}`,
    x,
    y,
    angle,
    len,
    timer: maxTimer,
    maxTimer,
    heavy: !!heavy,
    color
  });
  if (jjkSlashes.length > 48) jjkSlashes.shift();
}

// ============================================================================
// ЕДИНЫЕ ХЕЛПЕРЫ МОДИФИКАЦИИ УРОНА (ПУСТОТА + БЕСКОНЕЧНОСТЬ + АДАПТАЦИЯ)
// ============================================================================
function applyJjkDamageModifiers(attacker, defender, rawDmg, dmgTypeOrOpts = 'melee') {
  let dmg = Math.max(0, Math.round(rawDmg || 0));
  if (dmg <= 0 || !defender) return dmg;

  const opts = typeof dmgTypeOrOpts === 'object' && dmgTypeOrOpts !== null ? dmgTypeOrOpts : { dmgType: dmgTypeOrOpts };
  const dmgType = opts.dmgType || 'melee';
  const dmgCategory = resolveJjkDmgCategory(attacker, dmgType, opts.dmgCategory);
  const pierceBarrier =
    !!opts.pierceBarrier ||
    (typeof doesJjkPack2PierceBarrier === 'function' && doesJjkPack2PierceBarrier(attacker));

  // 0. «Накал битвы» для JJK-героев (PvP: 3-фазная кривая 5–10 мин; PvE: с 60 с +15%/30 с)
  const heatMult = getJjkBattleHeatMult(attacker);
  if (heatMult > 1) {
    dmg = Math.max(1, Math.round(dmg * heatMult));
  }

  // 0.5. Пакет 2 JJK: баффы исходящего урона (Территория Итадори +18%, Пробуждение Тодзи +18%)
  if (typeof getJjkPack2AttackDmgMult === 'function') {
    const p2AttMult = getJjkPack2AttackDmgMult(attacker);
    if (p2AttMult !== 1.0) {
      dmg = Math.max(1, Math.round(dmg * p2AttMult));
    }
  }

  // 0.6. Пакет 3 JJK: баффы/дебаффы исходящего урона (Ист. форма Махито, Янтарь Касимо, Куш/Ослабление/Неудача/Домашнее поле Хакари)
  if (typeof getJjkPack3AttackDmgMult === 'function') {
    const p3AttMult = getJjkPack3AttackDmgMult(attacker, opts);
    if (p3AttMult !== 1.0) {
      dmg = Math.max(1, Math.round(dmg * p3AttMult));
    }
  }

  // 0.7. Пакет 4 JJK: Территория Юты (+12% урона) и Утроба проклятий Гето (+25% урона духам)
  if (typeof getJjkPack4AttackDmgMult === 'function') {
    const p4AttMult = getJjkPack4AttackDmgMult(attacker);
    if (p4AttMult !== 1.0) {
      dmg = Math.max(1, Math.round(dmg * p4AttMult));
    }
  }

  // 0.8. Активная «Безграничная Пустота» Годжо: +12% исходящего урона в своём секторе
  if (attacker && attacker.isPlayer && attacker.heroClass === 'gojo' && hasActiveGojoDomain(attacker)) {
    dmg = Math.max(1, Math.round(dmg * 1.12));
  }

  // 1. Бафф Махораги «Принудительная Адаптация»: +15% исходящего урона
  if (attacker && attacker.isPlayer && attacker.heroClass === 'mahoraga' && (attacker.mahoAdaptBuffTimer || 0) > 0) {
    dmg = Math.max(1, Math.round(dmg * 1.15));
  }

  // 2. Уязвимость внутри «Безграничной Пустоты» Годжо: +25% входящего урона
  if ((defender.voidSlowTimer || 0) > 0) {
    dmg = Math.max(1, Math.round(dmg * 1.25));
  }

  // 2.5. Пакет 2 JJK: защита в Территории Итадори (−20% / −60% от чужих Территорий) и Небесное ограничение Тодзи (−45% в чужих Территориях)
  if (typeof getJjkPack2IncomingDmgMult === 'function') {
    const p2DefMult = getJjkPack2IncomingDmgMult(defender, opts);
    if (p2DefMult !== 1.0) {
      dmg = Math.max(1, Math.round(dmg * p2DefMult));
    }
  }

  // 2.6. Пакет 3 JJK: защита Истинного обличья Махито (−20% входящего урона)
  if (typeof getJjkPack3IncomingDmgMult === 'function') {
    const p3DefMult = getJjkPack3IncomingDmgMult(defender);
    if (p3DefMult !== 1.0) {
      dmg = Math.max(1, Math.round(dmg * p3DefMult));
    }
  }

  // 2.7. Стойка Ва-Банк Хакари (R): впитывает сырой урон в Банк и режет входящий урон на 70%
  let hakariGambleRawHit = 0;
  if (
    defender.isPlayer &&
    defender.heroClass === 'hakari' &&
    defender.state !== 'dead' &&
    (defender.hakariGambleStanceTimer || 0) > 0
  ) {
    hakariGambleRawHit = dmg;
    dmg = Math.max(1, Math.round(dmg * 0.3));
  }

  // 3. Пассивка Годжо «Бесконечность»: при получении урона активируется (если не в КД) и режет урон на 75%
  // Пробитие барьера (pierceBarrier) игнорирует 75% снижение урона!
  if (defender.isPlayer && defender.heroClass === 'gojo' && defender.state !== 'dead') {
    const barrierReadyOrActive = (defender.gojoInfinityTimer || 0) > 0 || (defender.gojoInfinityCd || 0) <= 0;
    if (pierceBarrier && barrierReadyOrActive) {
      emitSfx('guardBreak');
      emitParticles(defender.x, defender.y, '#ffe07d', 16, 40, 180, 0.2, 0.45, 3.6);
      emitText(defender.x, defender.y - 52, 'ПРОБИТИЕ БАРЬЕРА!', '#ffe07d', 1.12);
    } else {
      if ((defender.gojoInfinityTimer || 0) <= 0 && (defender.gojoInfinityCd || 0) <= 0) {
        defender.gojoInfinityTimer = 2.5;
        emitSfx('parry');
        emitParticles(defender.x, defender.y, '#5ce1ff', 14, 25, 130, 0.2, 0.45, 3.2);
        emitText(defender.x, defender.y - 42, 'БЕСКОНЕЧНОСТЬ!', '#7ae6ff', 1.0);
      }
      if ((defender.gojoInfinityTimer || 0) > 0) {
        dmg = Math.max(1, Math.round(dmg * 0.25));
      }
    }
  }

  // 4. Пассивка Махораги «Адаптация (Колесо Дхармы)»: 11 категорий, 8 шагов по -7% (до -56%; пробивные до 5 шагов -35%), КД 4.0 с/категория
  // Удары по душе Итадори внутри его Территории полностью отключают адаптацию Махораги!
  const adaptDisabledBySoul =
    typeof doesAttackDisableMahoragaAdapt === 'function' && doesAttackDisableMahoragaAdapt(attacker);
  if (defender.isPlayer && defender.heroClass === 'mahoraga' && defender.state !== 'dead' && !adaptDisabledBySoul) {
    if (!defender.jjkAdaptMap) defender.jjkAdaptMap = {};
    const catInfo = getJjkCategoryInfo(dmgCategory);
    const catId = catInfo.id;
    const cap = catInfo.maxStacks;
    if (!defender.jjkAdaptMap[catId]) {
      defender.jjkAdaptMap[catId] = { stacks: 0, lastHit: gameTime, lastTick: -99, decayAccum: 0 };
    }
    const entry = defender.jjkAdaptMap[catId];
    entry.lastHit = gameTime;
    entry.decayAccum = 0;

    const stacks = clamp(entry.stacks || 0, 0, cap);
    if (stacks > 0) {
      dmg = Math.max(1, Math.round(dmg * (1 - stacks * 0.07)));
    }
    const cdReady = isDevInfSkillsFor(defender) || gameTime - (entry.lastTick || -99) >= 4.0;
    if (cdReady && stacks < cap) {
      entry.stacks = stacks + 1;
      entry.lastTick = gameTime;
      defender.jjkAdaptCat = catId;
      defender.mahoWheelRot = (defender.mahoWheelRot || 0) + PI * 0.25;
      defender.mahoWheelFlash = 0.6;
      syncMahoragaAdaptSummary(defender);
      const healAmt = applyJjkHeal(defender, 5);
      emitSfx('parry');
      emitParticles(defender.x, defender.y, '#ffd86b', 14, 30, 140, 0.22, 0.48, 3.4);
      emitText(
        defender.x,
        defender.y - 46,
        `АДАПТАЦИЯ (${catInfo.label} ${entry.stacks}/${cap})${healAmt > 0 ? ` +${healAmt}` : ''}`,
        '#ffe07d',
        0.95
      );
    }
  }

  // 5. Проклятый щит поглощения Хакари (1-1-1 Страховка / бонус от Тройного Кулака)
  if (typeof absorbHakariShield === 'function') {
    dmg = absorbHakariShield(defender, dmg);
  }
  // 5.1. Временный Тёмный Щит Падшего Паладина (от жертвоприношения скелетов в ульте)
  if (typeof absorbFallenPaladinShield === 'function') {
    dmg = absorbFallenPaladinShield(defender, dmg);
  }

  // 5.5. Начисление Банка Стойки Ва-Банк (после щита, чтобы свежеполученный щит не съедал триггерный удар)
  if (hakariGambleRawHit > 0 && typeof onHakariGambleStanceHit === 'function') {
    onHakariGambleStanceHit(defender, hakariGambleRawHit);
  }

  // 6. Пассивка Сугуру Гето «Подмена проклятым духом» (при смертельном ударе или >= 25% макс. ОЗ)
  if (dmg > 0 && typeof tryTriggerGetoSpiritSwap === 'function' && tryTriggerGetoSpiritSwap(defender, dmg)) {
    return 0;
  }

  return dmg;
}

// ============================================================================
// ХЕЛПЕР ПРЯМОГО УРОНА ДЛЯ JJK-МЕХАНИК (УЧИТЫВАЕТ БОССОВ, АЛТАРЬ И ЗАЩИТУ)
// ============================================================================
function applyJjkDirectDamage(attacker, target, rawDmg, opts = {}) {
  if (!target || target.state === 'dead' || target.invulnTimer > 0) return 0;
  if (isDevGodModeFor(target) || isBossTransitionInvuln(target)) {
    emitText(target.x, target.y - 32, isBossTransitionInvuln(target) ? 'НЕУЯЗВИМ!' : 'НЕУЯЗВИМОСТЬ', '#ffd06b', 0.85);
    return 0;
  }

  const dmgType = opts.dmgType || 'ranged';
  const pierceArmorRatio = opts.pierceArmorRatio !== undefined ? opts.pierceArmorRatio : 0; // 1.0 = полное пробитие
  let dmg = Math.max(1, Math.round(rawDmg));

  if (target.armor > 0 && target.state !== 'stagger' && pierceArmorRatio < 1) {
    const effArmor = target.armor * (1 - clamp(pierceArmorRatio, 0, 1));
    dmg = Math.max(1, Math.round(dmg * (1 - effArmor)));
  }

  if (attacker && attacker.isPlayer) {
    dmg = applyAltarAttackModifiers(attacker, target, dmg, {
      isHeavyOrSkill: !!opts.isHeavyOrSkill,
      consumePredator: opts.consumePredator !== false,
      isShieldHit:
        (target.necroShieldHp || 0) > 0 || (target.paladinShieldHp || 0) > 0 || !!target.blocking
    });
  }

  dmg = applyJjkDamageModifiers(attacker, target, dmg, {
    dmgType,
    dmgCategory: opts.dmgCategory,
    pierceBarrier: !!opts.pierceBarrier,
    fromDomain: !!opts.fromDomain,
    ignoreMahitoTrueForm: !!opts.ignoreMahitoTrueForm
  });
  if (dmg <= 0) return 0;

  // Боссы (Некромант / Паладин / Колосс)
  if (
    target.archetype === 'miniboss_necro' ||
    target.archetype === 'miniboss_paladin' ||
    target.archetype === 'boss_knight'
  ) {
    if (opts.bypassShields) {
      // Мировой Разрез Сукуны пробивает даже щиты мини-боссов напрямую в ХП (если босс не в неуязвимой фазе)
      if (!target.necroShieldInvuln && !target.colossusIntangible) {
        const prevHp = target.hp;
        target.hp = Math.max(0, target.hp - dmg);
        if (attacker && attacker.isPlayer) {
          recordPlayerDamage(attacker, target, prevHp - target.hp);
          onAltarSuccessfulHit(attacker, target);
        }
        target.hurtFlash = 0.24;
        if (target.hp <= 0) handleEntityDeath(target, attacker);
        return dmg;
      }
    }
    if (typeof tryApplyBossDamage === 'function') {
      tryApplyBossDamage(target, dmg, attacker);
    }
    if (attacker && attacker.isPlayer) onAltarSuccessfulHit(attacker, target);
    return dmg;
  }

  const prevHp = target.hp;
  const minHp = typeof isHakariJackpotImmortal === 'function' && isHakariJackpotImmortal(target) ? 1 : 0;
  target.hp = Math.max(minHp, target.hp - dmg);
  if (attacker && attacker.isPlayer) {
    recordPlayerDamage(attacker, target, prevHp - target.hp);
    onAltarSuccessfulHit(attacker, target);
  }
  if (target.isPlayer) stats.hitsTaken++;
  target.hurtFlash = Math.max(target.hurtFlash || 0, 0.22);
  if (typeof onJjkDomainClashDamage === 'function') {
    onJjkDomainClashDamage(attacker, target, dmg, { dmgType });
  }

  if (target.hp <= 0) {
    handleEntityDeath(target, attacker);
  }

  return dmg;
}

// Пассивка Сукуны: каждый 3-й попавший разрез вешает сильное кровотечение (5x3) и лечит +6 ОЗ (+5 в PvP)
function onSukunaSlashHit(owner, target) {
  if (!owner || !owner.isPlayer || owner.heroClass !== 'sukuna') return;
  owner.sukunaHitCount = (owner.sukunaHitCount || 0) + 1;
  if (owner.sukunaHitCount % 3 === 0) {
    if (target && target.state !== 'dead') {
      applyBleed(target, owner, 2.5, 5);
    }
    if (owner.state !== 'dead' && owner.hp > 0) {
      const baseHeal = gameMode === 'pvp' ? PVP_BALANCE.sukunaRegenHeal : 6;
      const healed = applyJjkHeal(owner, baseHeal);
      if (healed > 0) {
        emitParticles(owner.x, owner.y, '#ff3b5c', 10, 20, 100, 0.2, 0.42, 3.0);
        emitText(owner.x, owner.y - 36, `РЕГЕН +${healed}`, '#ff6b86', 0.98);
      }
    }
  }
}

// ============================================================================
// ГОДЖО: СИНИЙ, КРАСНЫЙ, ПУСТОТНЫЙ ФИОЛЕТОВЫЙ И БЕЗГРАНИЧНАЯ ПУСТОТА
// ============================================================================
function tryGojoBlue(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('gojo');
  const cost = hero.staminaCost || 20;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }
  const canCast = p.state === 'idle' || (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.78);
  if (!canCast) return true;

  p.blocking = false;
  p.state = 'windup';
  p.stateTimer = 0;
  p.stateDuration = hero.windup || 0.14;
  p.attackType = 'gojo_blue';
  p.jjkLastTech = 'gojo_blue';
  const baseDmg = gameMode === 'pvp' ? Math.round(20 * PVP_BALANCE.gojoBlueDamageMult) : 20;
  p.attackDamage = baseDmg;
  p.attackOriginAngle = aimAngle;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.staminaDelay = 0.72;
  emitSfx('swing');
  return true;
}

function tryGojoRed(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('gojo');
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КРАСНЫЙ: ${p.rmbCooldown.toFixed(1)}с`, '#ff7a7a', 0.82);
    return;
  }
  const cost = hero.rmbStamina || 22;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return;

  p.blocking = false;
  p.state = 'windup';
  p.stateTimer = 0;
  p.stateDuration = 0.16;
  p.attackType = 'gojo_red';
  p.jjkLastTech = 'gojo_red';
  const baseDmg = gameMode === 'pvp' ? Math.round(30 * PVP_BALANCE.gojoRedDamageMult) : 30;
  p.attackDamage = baseDmg;
  p.attackOriginAngle = aimAngle;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.rmbCooldown = (hero.rmbCooldown || 4.5) * getAltarCooldownMult(p);
  p.staminaDelay = 0.8;
  emitSfx('fireball');
}

function tryStartGojoPurple(p, aimAngle, opts = null) {
  const fromR = !!(opts && opts.fromR);
  const hero = window.HeroCatalog.getHero('gojo');
  if ((p.gojoPurpleCd || 0) > 0) {
    if (fromR) emitText(p.x, p.y - 34, `ФИОЛЕТОВЫЙ: ${p.gojoPurpleCd.toFixed(1)}с`, '#c87aff', 0.9);
    return false;
  }
  if (!fromR && (p.rmbCooldown || 0) > 0) return false;
  const cost = hero.purpleStamina || 35;
  if (p.exhaustedTimer > 0 || p.stamina < cost) {
    if (fromR) emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return false;
  }
  const canStart =
    p.state === 'idle' ||
    p.state === 'recovery' ||
    (p.state === 'windup' && p.stateTimer < 0.14 && (p.attackType === 'gojo_blue' || p.attackType === 'gojo_red'));
  if (!canStart) return false;

  p.blocking = false;
  p.state = 'gojo_purple_charge';
  p.stateTimer = 0;
  p.stateDuration = 0.45;
  p.attackType = 'gojo_purple';
  p.jjkLastTech = 'gojo_purple';
  p.attackOriginAngle = aimAngle;
  p.angle = aimAngle;
  p.gojoComboLock = true;
  spendStamina(p, cost);
  const cdMult = getAltarCooldownMult(p);
  p.gojoPurpleCd = (hero.purpleCooldown || 12.0) * cdMult;
  if (!fromR) {
    p.rmbCooldown = (hero.rmbCooldown || 4.5) * cdMult;
  }
  emitSfx('bossRoar');
  emitParticles(p.x, p.y, '#4cc9ff', 14, 30, 120, 0.25, 0.45, 3.4);
  emitParticles(p.x, p.y, '#ff3b5c', 14, 30, 120, 0.25, 0.45, 3.4);
  emitText(p.x, p.y - 44, 'ПУСТОТНЫЙ ФИОЛЕТОВЫЙ!', '#c87aff', 1.2);
  emitLog(`${p.name} совмещает Синий и Красный — Пустотный Фиолетовый!`, 'gold');
  return true;
}

function detonateGojoBlue(pr, directHitId = null) {
  const pullRadius = 115;
  const owner = players.find((pl) => pl.id === pr.ownerId) || {
    id: pr.ownerId,
    name: pr.ownerName,
    isPlayer: pr.ownerIsPlayer,
    team: pr.team,
    x: pr.x,
    y: pr.y
  };

  emitFireRing(pr.x, pr.y, pullRadius, 0.3, 'blue');
  emitSfx('dodge');
  emitShake(4.2, 0.14);
  emitParticles(pr.x, pr.y, '#4cc9ff', 22, 40, 200, 0.22, 0.48, 3.6);
  emitParticles(pr.x, pr.y, '#bfefff', 10, 20, 110, 0.16, 0.34, 2.6);

  if (typeof interactJjkTechWithBloodSpears === 'function') {
    interactJjkTechWithBloodSpears('jjk_blue', pr.x, pr.y, 170, { ownerId: pr.ownerId, dt: 0.08, burst: true });
  }

  for (const cand of [...players, ...enemies]) {
    if (cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(pr.x, pr.y, cand.x, cand.y);
    if (d <= pullRadius + cand.radius) {
      // Мягкое притяжение к центру взрыва с учётом коллизий арены
      if (d > 8) {
        const pullAng = Math.atan2(pr.y - cand.y, pr.x - cand.x);
        const pullFactor = cand.isBoss ? 0.32 : 0.62;
        const stepDist = Math.min(d - 6, pullRadius * 0.55) * pullFactor;
        cand.x += Math.cos(pullAng) * stepDist;
        cand.y += Math.sin(pullAng) * stepDist;
        cand.vx += Math.cos(pullAng) * (cand.isBoss ? 110 : 230);
        cand.vy += Math.sin(pullAng) * (cand.isBoss ? 110 : 230);
        resolveCircleRects(cand);
      }
      if (cand.id !== directHitId) {
        const dealt = applyJjkDirectDamage(owner, cand, pr.damage, {
          dmgType: 'ranged',
          dmgCategory: 'gojo_blue_red',
          isHeavyOrSkill: false,
          consumePredator: false
        });
        if (dealt > 0) {
          emitText(cand.x, cand.y - 26, `-${dealt} СИНИЙ`, '#5ce1ff', 0.95);
        }
      }
    }
  }
}

function detonateGojoRed(pr, directHitId = null) {
  const isCharged = !!pr.charged;
  const blastRadius = isCharged ? 132 : 95;
  const owner = players.find((pl) => pl.id === pr.ownerId) || {
    id: pr.ownerId,
    name: pr.ownerName,
    isPlayer: pr.ownerIsPlayer,
    team: pr.team,
    x: pr.x,
    y: pr.y
  };

  emitFireRing(pr.x, pr.y, blastRadius, isCharged ? 0.4 : 0.32, 'red');
  if (isCharged) emitFireRing(pr.x, pr.y, blastRadius * 0.58, 0.26, 'red');
  emitImpactCrater(pr.x, pr.y, isCharged ? 66 : 44, 'fire');
  emitSfx('fireHit');
  if (isCharged) emitSfx('guardBreak');
  emitShake(isCharged ? 11.0 : 7.5, isCharged ? 0.3 : 0.22);
  emitParticles(pr.x, pr.y, '#ff2e4c', isCharged ? 38 : 26, 65, isCharged ? 350 : 280, 0.22, 0.54, isCharged ? 4.4 : 4.0);
  emitParticles(pr.x, pr.y, '#ffd0d8', isCharged ? 18 : 12, 35, isCharged ? 230 : 180, 0.16, 0.38, 3.2);

  if (typeof interactJjkTechWithBloodSpears === 'function') {
    interactJjkTechWithBloodSpears('jjk_red', pr.x, pr.y, blastRadius + 30, { ownerId: pr.ownerId, burst: true });
  }

  for (const cand of [...players, ...enemies]) {
    if (cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(pr.x, pr.y, cand.x, cand.y);
    if (d <= blastRadius + cand.radius) {
      const pushAng = d > 1 ? Math.atan2(cand.y - pr.y, cand.x - pr.x) : pr.angle;
      const kbMult = cand.isBoss ? 0.42 : 1.0;
      if (isCharged) {
        cand.vx = Math.cos(pushAng) * 1180 * kbMult;
        cand.vy = Math.sin(pushAng) * 1180 * kbMult;
        if (
          !cand.isBoss &&
          !isDevNoDebuffsFor(cand) &&
          (cand.jjkDomCastTimer || 0) <= 0
        ) {
          cand.blocking = false;
          cand.state = 'stagger';
          cand.stateTimer = 0;
          cand.stateDuration = Math.max(cand.stateDuration || 0, cand.isPlayer ? 0.26 : 0.38);
        }
      } else {
        cand.vx += Math.cos(pushAng) * 460 * kbMult;
        cand.vy += Math.sin(pushAng) * 460 * kbMult;
      }
      if (cand.id !== directHitId) {
        const dealt = applyJjkDirectDamage(owner, cand, pr.damage, {
          dmgType: 'ranged',
          dmgCategory: 'gojo_blue_red',
          isHeavyOrSkill: true,
          consumePredator: false
        });
        if (dealt > 0) {
          emitText(cand.x, cand.y - 28, isCharged ? `-${dealt} ЗАР. КРАСНЫЙ!` : `-${dealt} КРАСНЫЙ!`, '#ff4d6a', isCharged ? 1.15 : 1.05);
        }
      }
    }
  }
}

// ============================================================================
// СУКУНА: РАСЩЕПЛЕНИЕ ПО КУРСОРУ, МИРОВОЙ РАЗРЕЗ И ЗЛОВЕЩАЯ СВЯТЫНЯ
// ============================================================================
function performSukunaCursorSlash(p, aimAngle, aimDist, isCounter = false) {
  const distClamped = clamp(Number(aimDist) || 140, 24, 290);
  let tx = clamp(p.x + Math.cos(aimAngle) * distClamped, TILE + 12, WORLD_W - TILE - 12);
  let ty = clamp(p.y + Math.sin(aimAngle) * distClamped, TILE + 12, WORLD_H - TILE - 12);

  // Мягкий авто-прилип к ближайшему врагу в радиусе 42 px от точки курсора
  let snapTarget = null;
  let bestSnapD = 42;
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead') continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(tx, ty, cand.x, cand.y);
    if (d <= bestSnapD + cand.radius * 0.5) {
      bestSnapD = d;
      snapTarget = cand;
    }
  }
  if (snapTarget) {
    tx = snapTarget.x;
    ty = snapTarget.y;
  }

  const slashAngle = JJK_RANDOM_SLASH_ANGLES[Math.floor(Math.random() * JJK_RANDOM_SLASH_ANGLES.length)];
  const slashLen = isCounter ? 92 : 78;
  spawnJjkSlashVisual(tx, ty, slashAngle, slashLen, isCounter, isCounter ? '#ff667d' : '#ff2e4c');

  emitSfx(isCounter ? 'swingHeavy' : 'swing');
  emitParticles(tx, ty, '#ff2e4c', 12, 35, 160, 0.16, 0.36, 3.0);

  let baseDmg = gameMode === 'pvp' ? Math.round(24 * PVP_BALANCE.sukunaSlashDamageMult) : 24;
  if (isCounter) {
    baseDmg = Math.round(baseDmg * 1.2);
    emitText(p.x, p.y - 36, 'КОНТР-РАЗРЕЗ!', '#ff6b86', 1.02);
  }

  p.jjkLastTech = 'sukuna_dismantle';
  const hitRadius = slashLen * 0.52;
  let anyHit = false;
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    if (dist(tx, ty, cand.x, cand.y) <= hitRadius + cand.radius) {
      const dealt = applyJjkDirectDamage(p, cand, baseDmg, {
        dmgType: 'ranged',
        dmgCategory: 'sukuna_slash',
        pierceArmorRatio: isCounter ? 1.0 : 0.25,
        isHeavyOrSkill: isCounter
      });
      if (dealt > 0) {
        anyHit = true;
        stats.hitsLanded++;
        emitSfx('hit');
        emitBlood(cand.x, cand.y, slashAngle, isCounter);
        emitText(cand.x, cand.y - 26, `-${dealt}`, '#ff425e', isCounter ? 1.12 : 1.0);
        onSukunaSlashHit(p, cand);
      }
    }
  }

  // Поражение тотемов Колосса разрезом по курсору
  for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
    const tot = colossusTotems[ti];
    if (dist(tx, ty, tot.x, tot.y) <= hitRadius + tot.radius) {
      hitColossusTotem(tot, p);
      anyHit = true;
    }
  }

  if (anyHit) {
    emitShake(isCounter ? 5.2 : 3.2, 0.12);
  }
}

function fireSukunaWorldSlash(p, aimAngle) {
  p.jjkLastTech = 'sukuna_dismantle';
  const baseDmg = gameMode === 'pvp' ? Math.round(44 * PVP_BALANCE.sukunaWorldSlashDamageMult) : 44;
  const speed = 680;
  const sx = p.x + Math.cos(aimAngle) * (p.radius + 18);
  const sy = p.y + Math.sin(aimAngle) * (p.radius + 18);
  spawnProjectile(p, 'jjk_dismantle', sx, sy, aimAngle, baseDmg, speed, 50, {
    life: 450 / speed,
    hitIds: new Set()
  });
  spawnJjkSlashVisual(sx, sy, aimAngle + PI * 0.5, 150, true, '#ff1e3c');
  emitSfx('swingHeavy');
  emitShake(7.5, 0.2);
  emitParticles(sx, sy, '#ff2442', 22, 55, 240, 0.2, 0.48, 3.8);
  emitText(p.x, p.y - 40, 'МИРОВОЙ РАЗРЕЗ!', '#ff425e', 1.2);
}

function launchSukunaWorldStorm(p) {
  const cdMult = getAltarCooldownMult(p);
  const sHero = window.HeroCatalog.getHero(p.heroClass);
  p.sukunaStormCd = 60.0 * cdMult;
  p.stamina = Math.min(p.maxStamina, Math.max(24, (sHero && sHero.dodgeCost) || p.dodgeCost || 24));
  p.staminaDelay = 0;
  p.exhaustedTimer = 0;
  p.sukunaExhaustTimer = 3.5;
  p.sukunaStormCharge = 0;
  p.jjkLastTech = 'sukuna_dismantle';

  const seed = Math.floor(Math.random() * 10000) + 1;
  sukunaStorms.push({
    ownerId: p.id,
    ownerName: p.name,
    ownerIsPlayer: !!p.isPlayer,
    team: p.team,
    phase: 'telegraph',
    timer: 0.8,
    ticksLeft: 5,
    tickAccum: 0,
    seed
  });

  emitSukunaStormFx('telegraph', 0.8, seed);
  emitSfx('bossRoar');
  emitShake(8.0, 0.26);
  emitParticles(p.x, p.y, '#ff1e3c', 30, 50, 260, 0.24, 0.56, 4.0);
  emitText(p.x, p.y - 54, 'ШКВАЛ МИРОВЫХ РАЗРЕЗОВ!', '#ff2442', 1.28);
  emitText(p.x, p.y - 30, 'ИСТОЩЕНИЕ ХРАМА!', '#ff8096', 1.02);
  emitLog(`${p.name} обрушивает «Шквал Мировых Разрезов» на всю арену (Истощение Храма 3.5 с)!`, 'blood');
}

function launchGojoPurple200(p) {
  const cdMult = getAltarCooldownMult(p);
  p.gojoPurple200Cd = 60.0 * cdMult;
  p.gojoChargeKind = '';
  p.gojoChargeTimer = 0;
  p.jjkLastTech = 'gojo_purple';

  const sx = p.x + Math.cos(p.angle) * (p.radius + 26);
  const sy = p.y + Math.sin(p.angle) * (p.radius + 26);
  const dmg200 = gameMode === 'pvp' ? 74 : 98;
  spawnProjectile(p, 'jjk_purple', sx, sy, p.angle, dmg200, 460, 98, {
    life: 1.9,
    hitIds: new Set(),
    charged: true
  });

  // Расплата «Перегрев мозга»: остаётся ровно на 1 перекат (сразу регенерирует), 2.5с реверс WASD, 3.5с блок техник
  const gHero = window.HeroCatalog.getHero(p.heroClass);
  p.stamina = Math.min(p.maxStamina, Math.max(24, (gHero && gHero.dodgeCost) || p.dodgeCost || 24));
  p.staminaDelay = 0;
  p.exhaustedTimer = 0;
  p.gojoReverseTimer = 2.5;
  p.gojoBrainOverheatTimer = 3.5;

  emitSfx('bossRoar');
  emitSfx('fireHit');
  emitShake(13.5, 0.42);
  emitHitCinematic(sx, sy, 0.48);
  emitImpactCrater(sx, sy, 86, 'fire');
  emitParticles(sx, sy, '#a855f7', 38, 70, 340, 0.26, 0.62, 4.8);
  emitParticles(p.x, p.y - 8, '#dc2626', 16, 25, 110, 0.25, 0.55, 3.2);
  emitText(p.x, p.y - 56, '200% ПУСТОЙ ФИОЛЕТОВЫЙ!', '#e879f9', 1.32);
  emitText(p.x, p.y - 32, 'ПЕРЕГРЕВ МОЗГА!', '#ff4d6a', 1.12);
  emitLog(`${p.name} выпускает 200% Пустой Фиолетовый и получает «Перегрев мозга» (3.5 с)!`, 'gold');
}

function launchGojoChargedRed(p) {
  const cdMult = getAltarCooldownMult(p);
  spendStamina(p, 30);
  p.gojoRedChargeCd = 8.0 * cdMult;
  p.rmbCooldown = Math.max(p.rmbCooldown || 0, 4.5 * cdMult);
  p.staminaDelay = 0.85;
  p.gojoChargeKind = '';
  p.gojoChargeTimer = 0;
  p.jjkLastTech = 'gojo_red';

  const baseRed = gameMode === 'pvp' ? Math.round(30 * PVP_BALANCE.gojoRedDamageMult) : 30;
  const dmg = Math.round(baseRed * 1.2);
  const sx = p.x + Math.cos(p.angle) * (p.radius + 16);
  const sy = p.y + Math.sin(p.angle) * (p.radius + 16);
  spawnProjectile(p, 'jjk_red', sx, sy, p.angle, dmg, 720, 18, {
    life: 0.95,
    charged: true
  });
  emitSfx('fireball');
  emitShake(6.5, 0.18);
  emitParticles(sx, sy, '#ff2e4c', 20, 45, 210, 0.18, 0.42, 3.6);
  emitText(p.x, p.y - 42, 'ЗАРЯЖЕННЫЙ КРАСНЫЙ!', '#ff4d6a', 1.16);
}

function launchGojoOrbitalBlue(p) {
  const cdMult = getAltarCooldownMult(p);
  spendStamina(p, 36);
  p.gojoOrbitCd = 12.0 * cdMult;
  p.gojoOrbitTimer = 1.5;
  p.gojoOrbitLockTimer = 1.85; // 1.5с кручения + 0.35с после окончания
  p.gojoOrbitAngle = p.angle;
  p.gojoOrbitRadius = 75;
  p.gojoOrbitTick = 0;
  p.staminaDelay = 0.85;
  p.gojoChargeKind = '';
  p.gojoChargeTimer = 0;
  p.jjkLastTech = 'gojo_blue';

  emitSfx('parry');
  emitShake(5.5, 0.18);
  emitParticles(p.x, p.y, '#4cc9ff', 22, 40, 200, 0.2, 0.48, 3.6);
  emitText(p.x, p.y - 44, 'ОРБИТАЛЬНЫЙ СИНИЙ!', '#5ce1ff', 1.18);
}

function trySukunaFuga(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('sukuna');
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `ФУГА: ${p.rmbCooldown.toFixed(1)}с`, '#ff8c38', 0.85);
    return;
  }
  const cost = hero.rmbStamina || 30;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'sukuna_fuga_cast';
  p.stateTimer = 0;
  p.stateDuration = 0.75;
  p.attackType = 'sukuna_fuga';
  p.jjkLastTech = 'sukuna_fuga';
  p.attackOriginAngle = aimAngle;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.rmbCooldown = (hero.rmbCooldown || 10.0) * getAltarCooldownMult(p);
  p.staminaDelay = 0.95;
  emitSfx('fireball');
  emitParticles(p.x, p.y, '#ff7a24', 16, 25, 120, 0.2, 0.45, 3.4);
  emitText(p.x, p.y - 44, 'ФУГА: ОТКРОЙСЯ!', '#ff9e42', 1.16);
}

function detonateSukunaFuga(pr) {
  const blastRadius = 145;
  const owner = players.find((pl) => pl.id === pr.ownerId) || {
    id: pr.ownerId,
    name: pr.ownerName,
    isPlayer: pr.ownerIsPlayer,
    heroClass: 'sukuna',
    team: pr.team,
    x: pr.x,
    y: pr.y
  };

  emitFireRing(pr.x, pr.y, blastRadius, 0.42);
  emitFireRing(pr.x, pr.y, blastRadius * 0.58, 0.3);
  emitImpactCrater(pr.x, pr.y, 72, 'fire');
  emitSfx('fireHit');
  emitSfx('guardBreak');
  emitShake(11.5, 0.34);
  emitParticles(pr.x, pr.y, '#ff5924', 36, 75, 340, 0.25, 0.62, 4.6);
  emitParticles(pr.x, pr.y, '#ffd86b', 22, 45, 240, 0.2, 0.48, 3.6);
  emitParticles(pr.x, pr.y, '#fff4cc', 12, 30, 160, 0.14, 0.32, 3.0);

  if (typeof interactJjkTechWithBloodSpears === 'function') {
    interactJjkTechWithBloodSpears('jjk_fuga', pr.x, pr.y, blastRadius, { ownerId: pr.ownerId, burst: true });
  }

  // Разрушаем все разрушаемые постройки (колонны) в радиусе взрыва
  const pillarsToBreak = OBSTACLES.filter((rect) => {
    if (rect.kind !== 'pillar') return false;
    const cx = clamp(pr.x, rect.x, rect.x + rect.w);
    const cy = clamp(pr.y, rect.y, rect.y + rect.h);
    return dist(pr.x, pr.y, cx, cy) <= blastRadius;
  });
  for (const rect of pillarsToBreak) {
    emitDestroyPillar(rect, 'Огненная Стрела «Фуга» испепелила каменную преграду!');
  }

  // Поражение тотемов Колосса в радиусе взрыва
  if (pr.ownerIsPlayer) {
    for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
      const tot = colossusTotems[ti];
      if (tot.hp > 0 && dist(pr.x, pr.y, tot.x, tot.y) <= blastRadius + tot.radius) {
        hitColossusTotem(tot, owner);
      }
    }
  }

  // Урон, сильный отброс и сильное горение всем врагам в радиусе 145 px
  for (const cand of [...players, ...enemies]) {
    if (cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(pr.x, pr.y, cand.x, cand.y);
    if (d <= blastRadius + cand.radius) {
      const pushAng = d > 1 ? Math.atan2(cand.y - pr.y, cand.x - pr.x) : pr.angle;
      const kbMult = cand.isBoss ? 0.38 : 1.0;
      cand.vx += Math.cos(pushAng) * 520 * kbMult;
      cand.vy += Math.sin(pushAng) * 520 * kbMult;
      const dealt = applyJjkDirectDamage(owner, cand, pr.damage, {
        dmgType: 'ranged',
        dmgCategory: 'sukuna_slash',
        pierceArmorRatio: 0.35,
        isHeavyOrSkill: true
      });
      if (cand.state !== 'dead') {
        applyBurn(cand, owner, 4.0);
      }
      if (dealt > 0) {
        stats.hitsLanded++;
        emitText(cand.x, cand.y - 34, `-${dealt} ФУГА!`, '#ff8c38', 1.18);
      }
    }
  }

  // Горящая зона огня на полу (3.0 с)
  fzSeqId++;
  fireZones.push({
    id: `fz${fzSeqId}`,
    x: clamp(pr.x, TILE + 24, WORLD_W - TILE - 24),
    y: clamp(pr.y, TILE + 24, WORLD_H - TILE - 24),
    radius: 95,
    life: 3.0,
    maxLife: 3.0,
    tickTimer: 0.45,
    ownerId: pr.ownerId,
    ownerName: pr.ownerName,
    ownerIsPlayer: pr.ownerIsPlayer,
    ownerHeroClass: 'sukuna',
    team: pr.team
  });
  if (fireZones.length > 8) fireZones.shift();
}

// ============================================================================
// МАХОРАГА: ПРОЛОМ ГЕНЕРАЛА (ПКМ) И ПРИНУДИТЕЛЬНАЯ АДАПТАЦИЯ (E)
// ============================================================================
function tryMahoragaDash(p, aimAngle) {
  if ((p.mahoragaExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА ТИТАНА: ${p.mahoragaExhaustTimer.toFixed(1)}с`, '#ff9248', 0.88);
    return;
  }
  const hero = window.HeroCatalog.getHero('mahoraga');
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `ПРОЛОМ: ${p.rmbCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return;
  }
  const cost = hero.rmbStamina || 22;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return;

  p.blocking = false;
  p.state = 'skill_dash';
  p.stateTimer = 0;
  p.stateDuration = 0.24;
  p.skillDashKind = 'maho_dash';
  p.skillDashAngle = aimAngle;
  p.skillDashSpeed = 710;
  p.skillDashHitIds.clear();
  p.angle = aimAngle;
  p.jjkLastTech = 'mahoraga_pierce';
  spendStamina(p, cost);
  p.rmbCooldown = (hero.rmbCooldown || 6.5) * getAltarCooldownMult(p);
  emitSfx('swingHeavy');
  emitText(p.x, p.y - 36, 'РЫВОК ГЕНЕРАЛА!', '#ffd86b', 1.05);
}

// Супер-приём Махораги (R, КД 60с): «Обвал Сибуи (Прыжок Титана)»
function tryMahoragaTitanLeap(p, inp) {
  if ((p.mahoragaExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА ТИТАНА: ${p.mahoragaExhaustTimer.toFixed(1)}с`, '#ff9248', 0.88);
    return true;
  }
  if ((p.superSkillCd || 0) > 0) {
    emitText(p.x, p.y - 30, `ОБВАЛ: ${p.superSkillCd.toFixed(1)}с`, '#ff9248', 0.88);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  const aim = inp && typeof inp.aim === 'number' ? inp.aim : p.angle;
  const maxSpan = Math.hypot(WORLD_W, WORLD_H);
  const aimD = clamp((inp && inp.aimDist) || 340, 75, maxSpan);
  const tx = clamp(p.x + Math.cos(aim) * aimD, TILE + p.radius + 10, WORLD_W - TILE - p.radius - 10);
  const ty = clamp(p.y + Math.sin(aim) * aimD, TILE + p.radius + 10, WORLD_H - TILE - p.radius - 10);

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'mahoraga_leap_cast';
  p.stateTimer = 0;
  p.stateDuration = 0.8;
  p.superCastTimer = 0.8;
  p.superCastMax = 0.8;
  p.superCastKind = 'mahoraga_leap';
  p.superCastX = tx;
  p.superCastY = ty;
  p.superCastAngle = aim;
  p.mahoLeapStartX = p.x;
  p.mahoLeapStartY = p.y;
  p.mahoLeapTargetX = tx;
  p.mahoLeapTargetY = ty;
  p.mahoragaLeapZ = 0;
  p.angle = aim;

  jjkSuperSeqId++;
  const fxId = `sfx${jjkSuperSeqId}`;
  p._mahoLeapFxId = fxId;
  jjkSuperEffects.push({
    id: fxId,
    kind: 'mahoraga_slam',
    phase: 'telegraph',
    ownerId: p.id,
    x: tx,
    y: ty,
    x2: p.x,
    y2: p.y,
    radius: 155,
    timer: 1.35,
    maxTimer: 1.35,
    color: '#ff6b1a'
  });

  emitSfx('bossRoar');
  emitShake(5.5, 0.22);
  emitImpactCrater(p.x, p.y, 44, 'stone');
  emitDebris(p.x, p.y, 12, '#8b7a68', 50, 180, 3.8);
  emitParticles(p.x, p.y, '#ff8a3d', 20, 35, 165, 0.24, 0.55, 3.6);
  emitText(p.x, p.y - 48, 'ОБВАЛ СИБУИ!', '#ff9248', 1.24);
  emitLog(`${p.name} готовит Прыжок Титана («Обвал Сибуи»)!`, 'gold');
  return true;
}

function executeMahoragaTitanLanding(p) {
  const tx = p.mahoLeapTargetX !== undefined ? p.mahoLeapTargetX : p.x;
  const ty = p.mahoLeapTargetY !== undefined ? p.mahoLeapTargetY : p.y;
  p.x = tx;
  p.y = ty;
  p.vx = 0;
  p.vy = 0;
  p.mahoragaLeapZ = 0;
  p.superCastTimer = 0;
  p.superCastKind = '';

  const blastR = 155;
  const isPvp = gameMode === 'pvp';
  const blastDmg = isPvp ? 30 : 38;

  // Ломаем разрушаемые колонны рядом с точкой приземления
  for (let i = OBSTACLES.length - 1; i >= 0; i--) {
    const rect = OBSTACLES[i];
    if (!rect || !rect.destructible) continue;
    const cx = clamp(tx, rect.x, rect.x + rect.w);
    const cy = clamp(ty, rect.y, rect.y + rect.h);
    if (dist(tx, ty, cx, cy) <= blastR + 18) {
      emitDestroyPillar(rect, 'Обвал Сибуи сокрушил каменную преграду!');
    }
  }
  resolveCircleRects(p);

  // Тотемы Колосса в радиусе взрывной волны
  for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
    const tot = colossusTotems[ti];
    if (tot.hp > 0 && dist(tx, ty, tot.x, tot.y) <= blastR + tot.radius) {
      hitColossusTotem(tot, p);
    }
  }

  // Переводим телеграф в ударную волну приземления
  const existing = jjkSuperEffects.find((fx) => fx && fx.id === p._mahoLeapFxId);
  if (existing) {
    existing.phase = 'impact';
    existing.x = tx;
    existing.y = ty;
    existing.timer = 0.65;
    existing.maxTimer = 0.65;
  } else {
    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `sfx${jjkSuperSeqId}`,
      kind: 'mahoraga_slam',
      phase: 'impact',
      ownerId: p.id,
      x: tx,
      y: ty,
      radius: blastR,
      timer: 0.65,
      maxTimer: 0.65,
      color: '#ff6b1a'
    });
  }

  // Создаём 6 огненно-оранжевых разломов-ломаных длиной 320–560 px на 10.0 с
  const baseRot = Math.random() * TAU;
  for (let k = 0; k < 6; k++) {
    const baseAng = baseRot + (k * TAU) / 6 + (Math.random() - 0.5) * 0.28;
    const totalLen = 320 + Math.random() * 240;
    const segs = 4;
    const pts = [{ x: Math.round(tx), y: Math.round(ty) }];
    let cx = tx;
    let cy = ty;
    let curAng = baseAng;
    for (let s = 1; s <= segs; s++) {
      curAng += (Math.random() - 0.5) * 0.42;
      const stepLen = totalLen / segs;
      cx = clamp(cx + Math.cos(curAng) * stepLen, TILE + 12, WORLD_W - TILE - 12);
      cy = clamp(cy + Math.sin(curAng) * stepLen, TILE + 12, WORLD_H - TILE - 12);
      pts.push({ x: Math.round(cx), y: Math.round(cy) });
    }
    const lastPt = pts[pts.length - 1];
    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `sfx${jjkSuperSeqId}`,
      kind: 'mahoraga_fire_crack',
      phase: 'active',
      ownerId: p.id,
      ownerTeam: p.team || 'players',
      x: Math.round(tx),
      y: Math.round(ty),
      x2: lastPt.x,
      y2: lastPt.y,
      angle: baseAng,
      halfWidth: 24,
      points: pts,
      timer: 10.0,
      maxTimer: 10.0,
      color: '#ff6b1a'
    });
  }

  emitSfx('guardBreak');
  emitSfx('fireHit');
  emitShake(13.5, 0.38);
  emitHitCinematic(tx, ty, 0.42);
  emitImpactCrater(tx, ty, 84, 'fire');
  emitFireRing(tx, ty, blastR, 0.42, 'fire');
  emitDebris(tx, ty, 20, '#8b7a68', 90, 320, 4.6);
  emitParticles(tx, ty, '#ff6b1a', 36, 70, 340, 0.25, 0.65, 4.4);
  emitParticles(tx, ty, '#ffd166', 20, 50, 250, 0.2, 0.5, 3.4);

  // Урон, отброс и стаггер 0.55 с в радиусе 155 px
  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === p.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(tx, ty, cand.x, cand.y);
    if (d <= blastR + cand.radius) {
      const pushAng = d > 1 ? Math.atan2(cand.y - ty, cand.x - tx) : p.angle;
      const kbMult = cand.isBoss ? 0.3 : 1.0;
      cand.vx += Math.cos(pushAng) * 240 * kbMult;
      cand.vy += Math.sin(pushAng) * 240 * kbMult;
      const dealt = applyJjkDirectDamage(p, cand, blastDmg, {
        dmgType: 'melee',
        dmgCategory: 'fist',
        pierceArmorRatio: 0.4,
        isHeavyOrSkill: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        emitSfx('hitHeavy');
        emitParticles(cand.x, cand.y, '#ff7b29', 14, 40, 180, 0.18, 0.4, 3.4);
        emitText(cand.x, cand.y - 30, `-${dealt} ОБВАЛ!`, '#ff9248', 1.14);
      }
      if (cand.state !== 'dead' && !cand.isBoss && !isDevNoDebuffsFor(cand)) {
        if (!(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand))) {
          cand.blocking = false;
          cand.state = 'stagger';
          cand.stateTimer = 0;
          cand.stateDuration = Math.max(cand.stateDuration || 0, 0.55);
        }
      }
    }
  }

  // Расплата: остаётся ровно на 1 перекат (сразу регенерирует), 3.5с без скиллов и -20% скорости
  const mHero = window.HeroCatalog.getHero(p.heroClass);
  p.superSkillCd = 60.0 * getAltarCooldownMult(p);
  p.stamina = Math.min(p.maxStamina, Math.max(24, (mHero && mHero.dodgeCost) || p.dodgeCost || 24));
  p.staminaDelay = 0;
  p.exhaustedTimer = 0;
  p.mahoragaExhaustTimer = 3.5;
  emitText(p.x, p.y - 52, 'ПЕРЕГРУЗКА ТИТАНА!', '#ff9248', 1.18);
}

function updateMahoragaFireCracks(dt) {
  if (typeof jjkSuperEffects === 'undefined' || !Array.isArray(jjkSuperEffects)) return;
  const cracks = jjkSuperEffects.filter((fx) => fx && fx.kind === 'mahoraga_fire_crack' && (fx.timer || 0) > 0);
  if (cracks.length === 0) return;

  const isPvp = gameMode === 'pvp';
  const tickDmg = isPvp ? 4 : 6;

  for (const fx of cracks) {
    const owner =
      [...players, ...enemies].find((pl) => pl && pl.id === fx.ownerId) || {
        id: fx.ownerId,
        name: 'Махорага',
        isPlayer: true,
        heroClass: 'mahoraga',
        team: fx.ownerTeam || 'players'
      };
    const pts = Array.isArray(fx.points) && fx.points.length >= 2 ? fx.points : [{ x: fx.x, y: fx.y }, { x: fx.x2, y: fx.y2 }];
    const hw = fx.halfWidth || 24;

    // Лёгкие угольки вдоль разлома
    if (Math.random() < 8 * dt && pts.length >= 2) {
      const si = Math.floor(Math.random() * (pts.length - 1));
      const t = Math.random();
      const px = lerp(pts[si].x, pts[si + 1].x, t) + (Math.random() - 0.5) * 18;
      const py = lerp(pts[si].y, pts[si + 1].y, t) + (Math.random() - 0.5) * 18;
      particles.push({
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 24,
        vy: -18 - Math.random() * 28,
        life: 0.34,
        maxLife: 0.34,
        color: Math.random() < 0.55 ? '#ff6b1a' : '#ffd166',
        size: 2.6
      });
    }

    for (const cand of [...players, ...enemies]) {
      if (!cand || cand.id === fx.ownerId || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
      if (isFriendly(owner, cand)) continue;
      if (cand.state === 'mahoraga_leap') continue;

      let touching = false;
      const hitRad = hw + (cand.radius || 18);
      for (let s = 0; s < pts.length - 1; s++) {
        if (pointToSegmentDist(cand.x, cand.y, pts[s].x, pts[s].y, pts[s + 1].x, pts[s + 1].y) <= hitRad) {
          touching = true;
          break;
        }
      }
      if (!touching) continue;

      // Накладываем/обновляем горение (поджог)
      if (!isDevNoDebuffsFor(cand)) {
        cand.burnTimer = Math.max(cand.burnTimer || 0, 2.5);
        cand.burnDps = Math.max(cand.burnDps || 0, 5);
        cand.burnOwner = owner;
      }

      // Прямой тик 6 PvE / 4 PvP раз в 0.75 с (через штамп на цели, без спама)
      if (gameTime - (cand._mahoCrackLastTick || -99) >= 0.75) {
        cand._mahoCrackLastTick = gameTime;
        const dealt = applyJjkDirectDamage(owner, cand, tickDmg, {
          dmgType: 'dot',
          dmgCategory: 'fist',
          pierceArmorRatio: 0.35
        });
        if (dealt > 0) {
          emitParticles(cand.x, cand.y, '#ff6b1a', 7, 25, 110, 0.16, 0.36, 2.8);
          emitText(cand.x, cand.y - 24, `-${dealt} РАЗЛОМ`, '#ff8a3d', 0.86);
        }
      }
    }
  }
}

function triggerMahoragaDashSlam(p) {
  const rad = 88;
  const baseDmg = gameMode === 'pvp' ? Math.round(26 * PVP_BALANCE.mahoragaDashDamageMult) : 26;
  emitFireRing(p.x, p.y, rad, 0.3, 'gold');
  emitImpactCrater(p.x, p.y, 48, 'stone');
  emitDebris(p.x, p.y, 10, '#786e62', 80, 230, 4.0);
  emitSfx('guardBreak');
  emitShake(8.0, 0.22);
  emitParticles(p.x, p.y, '#ffd86b', 22, 50, 240, 0.22, 0.5, 3.8);

  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(p.x, p.y, cand.x, cand.y);
    if (d <= rad + cand.radius) {
      const pushAng = d > 1 ? Math.atan2(cand.y - p.y, cand.x - p.x) : p.angle;
      const kbMult = cand.isBoss ? 0.35 : 1.0;
      cand.vx += Math.cos(pushAng) * 320 * kbMult;
      cand.vy += Math.sin(pushAng) * 320 * kbMult;
      // Гарантированное пробитие любого блока/щита!
      if ((cand.blocking || cand.state === 'guard') && !(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand))) {
        cand.blocking = false;
        cand.state = 'stagger';
        cand.stateTimer = 0;
        cand.stateDuration = 0.65;
        emitSfx('guardBreak');
        emitText(cand.x, cand.y - 46, 'ПРОБИТИЕ БЛОКА!', '#ffd86b', 1.08);
      }
      const dealt = applyJjkDirectDamage(p, cand, baseDmg, {
        dmgType: 'melee',
        dmgCategory: 'blade',
        pierceArmorRatio: 0.4,
        pierceBarrier: true,
        isHeavyOrSkill: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        emitText(cand.x, cand.y - 28, `-${dealt} ПРОЛОМ`, '#ffe07d', 1.05);
      }
    }
  }
}

// ============================================================================
// ХУКИ ДЛЯ PLAYER.JS: ЛКМ, ПКМ, E И ОБНОВЛЕНИЕ СОСТОЯНИЙ JJK-ГЕРОЕВ
// ============================================================================
function tryJjkPlayerAttack(p, inp, isVolley) {
  if (isVolley) return false;
  if (p.heroClass === 'gojo') {
    if ((p.gojoBrainOverheatTimer || 0) > 0) {
      emitText(p.x, p.y - 30, `ПЕРЕГРЕВ МОЗГА: ${p.gojoBrainOverheatTimer.toFixed(1)}с`, '#ff5e78', 0.88);
      return true;
    }
    const sepSuper = !inp || inp.separateSuper !== false;
    if (!sepSuper && inp.atkHold && inp.block && (p.gojoOrbitLockTimer || 0) <= 0 && tryStartGojoPurple(p, inp.aim)) {
      return true;
    }
    if ((p.gojoOrbitLockTimer || 0) > 0) {
      return tryGojoBlue(p, inp.aim);
    }
    const canCast = p.state === 'idle' || (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.72);
    if (!canCast) return true;
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'gojo_blue_hold';
    p.stateTimer = 0;
    p.gojoChargeKind = 'blue';
    p.gojoChargeTimer = 0;
    p.attackOriginAngle = inp.aim;
    p.angle = inp.aim;
    return true;
  }
  if (p.heroClass === 'sukuna') {
    if ((p.sukunaExhaustTimer || 0) > 0) {
      emitText(p.x, p.y - 30, `ИСТОЩЕНИЕ ХРАМА: ${p.sukunaExhaustTimer.toFixed(1)}с`, '#ff4d6a', 0.88);
      return true;
    }
    const hero = window.HeroCatalog.getHero('sukuna');
    const isBlockCounter = (p.counterReadyTimer || 0) > 0;
    const cost = isBlockCounter ? 14 : hero.staminaCost || 18;
    if (p.exhaustedTimer > 0 || p.stamina < Math.min(14, cost)) {
      emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
      return true;
    }
    if (isBlockCounter) {
      p.counterReadyTimer = 0;
      p.blocking = false;
      p.angle = inp.aim;
      spendStamina(p, 14);
      performSukunaCursorSlash(p, inp.aim, inp.aimDist, true);
      p.sukunaLmbCd = 0.25;
      return true;
    }
    if ((p.sukunaLmbCd || 0) > 0) return true;
    const canCast = p.state === 'idle' || (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.72);
    if (!canCast) return true;

    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'sukuna_charging';
    p.stateTimer = 0;
    p.sukunaCharge = 0;
    p.attackOriginAngle = inp.aim;
    p.angle = inp.aim;
    return true;
  }
  if (typeof tryJjkPack2PlayerAttack === 'function' && tryJjkPack2PlayerAttack(p, inp)) {
    return true;
  }
  if (typeof tryJjkPack3PlayerAttack === 'function' && tryJjkPack3PlayerAttack(p, inp)) {
    return true;
  }
  return false;
}

function tryJjkPlayerAlt(p, inp) {
  if (p.heroClass === 'gojo') {
    if ((p.gojoBrainOverheatTimer || 0) > 0) {
      emitText(p.x, p.y - 30, `ПЕРЕГРЕВ МОЗГА: ${p.gojoBrainOverheatTimer.toFixed(1)}с`, '#ff5e78', 0.88);
      return true;
    }
    const sepSuper = !inp || inp.separateSuper !== false;
    if (!sepSuper && inp.atkHold && inp.block && (p.gojoOrbitLockTimer || 0) <= 0 && tryStartGojoPurple(p, inp.aim)) {
      return true;
    }
    // Во время кручения Орбитального Синего (+0.35с) разрешён только обычный быстрый Красный
    if ((p.gojoOrbitLockTimer || 0) > 0) {
      tryGojoRed(p, inp.aim);
      return true;
    }
    if (p.state !== 'idle' && p.state !== 'recovery') return true;
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'gojo_red_hold';
    p.stateTimer = 0;
    p.gojoChargeKind = 'red';
    p.gojoChargeTimer = 0;
    p.attackOriginAngle = inp.aim;
    p.angle = inp.aim;
    return true;
  }
  if (p.heroClass === 'sukuna') {
    if ((p.sukunaExhaustTimer || 0) > 0) {
      emitText(p.x, p.y - 30, `ИСТОЩЕНИЕ ХРАМА: ${p.sukunaExhaustTimer.toFixed(1)}с`, '#ff4d6a', 0.88);
      return true;
    }
    trySukunaFuga(p, inp.aim);
    return true;
  }
  if (p.heroClass === 'mahoraga') {
    tryMahoragaDash(p, inp.aim);
    return true;
  }
  if (typeof tryJjkPack2PlayerAlt === 'function' && tryJjkPack2PlayerAlt(p, inp)) {
    return true;
  }
  if (typeof tryJjkPack3PlayerAlt === 'function' && tryJjkPack3PlayerAlt(p, inp)) {
    return true;
  }
  if (typeof tryJjkPack4PlayerAlt === 'function' && tryJjkPack4PlayerAlt(p, inp)) {
    return true;
  }
  return false;
}

function activateGojoVoid(p, _aimAngle) {
  if (!p || p.state === 'dead') return;
  jjkDomSeqId++;
  const bounds = typeof getArenaBounds === 'function' ? getArenaBounds() : { w: WORLD_W, h: WORLD_H };
  const rad = Math.ceil(Math.hypot(bounds.w, bounds.h));
  const dur = 10.0;
  const dom = {
    id: `dom${jjkDomSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    ownerIsPlayer: !!p.isPlayer,
    team: p.team,
    kind: 'void',
    fullMap: true,
    x: p.x,
    y: p.y,
    radius: rad,
    timer: dur,
    maxDuration: dur,
    tickTimer: 0,
    immuneShownIds: new Set(),
    tojiSlowedIds: new Set()
  };
  jjkDomains.push(dom);
  emitSfx('bossRoar');
  emitShake(9, 0.3);
  emitHitCinematic(p.x, p.y, 0.42);
  emitParticles(p.x, p.y, '#7ae6ff', 28, 50, 260, 0.3, 0.65, 3.8);
  emitText(p.x, p.y - 48, 'БЕЗГРАНИЧНАЯ ПУСТОТА!', '#7ae6ff', 1.25);
  emitLog(`${p.name} раскрывает территорию на всю арену: Безграничная Пустота (10 с)!`, 'gold');

  // Если раскрытие сразу вызвало Битву Территорий — авто-стан Пустоты нейтрализован до победы в клинче
  if (typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized()) return;

  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    if (typeof isPointInDomainSector === 'function' && !isPointInDomainSector(dom, cand.x, cand.y)) continue;
    if (dom.fullMap || dist(p.x, p.y, cand.x, cand.y) <= rad + cand.radius) {
      if (isMahoragaVoidImmune(cand)) {
        dom.immuneShownIds.add(cand.id);
        emitText(cand.x, cand.y - 46, 'АДАПТАЦИЯ: ПУСТОТА!', '#ffe07d', 1.1);
        continue;
      }
      // Небесное ограничение Тодзи: вместо 1.5с стана — только лёгкое замедление 0.6с, продолжает двигаться и бить!
      if (cand.isPlayer && cand.heroClass === 'toji') {
        dom.tojiSlowedIds.add(cand.id);
        cand.voidSlowTimer = Math.max(cand.voidSlowTimer || 0, 0.6);
        emitText(cand.x, cand.y - 46, 'НЕБЕСНОЕ ОГРАНИЧЕНИЕ!', '#8de8ff', 1.08);
        continue;
      }
      if (!isDevGodModeFor(cand) && !isBossTransitionInvuln(cand)) {
        const domResist =
          typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(cand, true) : 1.0;
        if (!(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand))) {
          cand.blocking = false;
          cand.state = 'stagger';
          cand.stateTimer = 0;
          cand.stateDuration = Math.max(0.2, 1.5 * domResist);
          cand.vx = 0;
          cand.vy = 0;
        }
        cand.voidSlowTimer = Math.max(cand.voidSlowTimer || 0, 0.4 * domResist);
        emitText(cand.x, cand.y - 42, domResist < 1 ? 'ПОДАВЛЕНИЕ!' : 'ПЕРЕГРУЗКА!', '#9ee8ff', 1.05);
      }
    }
  }
}

function activateSukunaShrine(p, _aimAngle) {
  if (!p || p.state === 'dead') return;
  jjkDomSeqId++;
  const rad = Math.round(Math.max(WORLD_W, WORLD_H) * 0.42);
  const dur = 10.0;
  jjkDomains.push({
    id: `dom${jjkDomSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    ownerIsPlayer: !!p.isPlayer,
    team: p.team,
    kind: 'shrine',
    fullMap: false,
    wonClash: false,
    targetTickTimers: {},
    x: p.x,
    y: p.y,
    radius: rad,
    timer: dur,
    maxDuration: dur,
    tickTimer: 0.25
  });
  emitSfx('bossRoar');
  emitShake(9.5, 0.32);
  emitHitCinematic(p.x, p.y, 0.42);
  emitParticles(p.x, p.y, '#ff2442', 30, 55, 270, 0.28, 0.62, 4.0);
  emitText(p.x, p.y - 48, 'ЗЛОВЕЩЕЕ СВЯТИЛИЩЕ!', '#ff425e', 1.25);
  emitLog(`${p.name} раскрывает территорию: Зловещее Святилище (10 с, радиус ${rad} px)!`, 'blood');
}

function launchGojoVoidSkill(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('gojo');
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return;
  }
  const cost = hero.skillStamina || 34;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return;
  }
  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.skillCooldown = (hero.skillCooldown || 50.0) * getAltarCooldownMult(p);
  if (typeof startJjkDomainCast === 'function') {
    startJjkDomainCast(p, 'void', aimAngle, 'Безграничная Пустота');
  } else {
    activateGojoVoid(p, aimAngle);
  }
}

function launchSukunaShrineSkill(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('sukuna');
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return;
  }
  const cost = hero.skillStamina || 36;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return;
  }
  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.skillCooldown = (hero.skillCooldown || 48.0) * getAltarCooldownMult(p);
  if (typeof startJjkDomainCast === 'function') {
    startJjkDomainCast(p, 'shrine', aimAngle, 'Зловещее Святилище');
  } else {
    activateSukunaShrine(p, aimAngle);
  }
}

function tryJjkPlayerSkill(p, aimAngle, inp = null) {
  if (typeof tryJjkPack2PlayerSkill === 'function' && tryJjkPack2PlayerSkill(p, aimAngle)) {
    return true;
  }
  if (typeof tryJjkPack3PlayerSkill === 'function' && tryJjkPack3PlayerSkill(p, aimAngle)) {
    return true;
  }
  if (typeof tryJjkPack4PlayerSkill === 'function' && tryJjkPack4PlayerSkill(p, aimAngle)) {
    return true;
  }
  if (p.heroClass !== 'gojo' && p.heroClass !== 'sukuna' && p.heroClass !== 'mahoraga') return false;
  if ((p.jjkDomCastTimer || 0) > 0) return true;

  const sepSuper = !inp || inp.separateSuper !== false;

  // Годжо и Сукуна: при separateSuper === true клик E сразу запускает Территорию (супер-приём на 4-й кнопке R);
  // при separateSuper === false сохраняется старое удержание E (1.3с) -> 200% Фиолетовый / Шквал
  if (p.heroClass === 'gojo') {
    if ((p.gojoBrainOverheatTimer || 0) > 0) {
      emitText(p.x, p.y - 30, `ПЕРЕГРЕВ МОЗГА: ${p.gojoBrainOverheatTimer.toFixed(1)}с`, '#ff5e78', 0.88);
      return true;
    }
    if (p.state !== 'idle' && p.state !== 'recovery') return true;
    if (sepSuper) {
      launchGojoVoidSkill(p, aimAngle);
      return true;
    }
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'gojo_e_hold';
    p.stateTimer = 0;
    p.gojoChargeKind = 'purple200';
    p.gojoChargeTimer = 0;
    p.attackOriginAngle = aimAngle;
    p.angle = aimAngle;
    return true;
  }

  if (p.heroClass === 'sukuna') {
    if ((p.sukunaExhaustTimer || 0) > 0) {
      emitText(p.x, p.y - 30, `ИСТОЩЕНИЕ ХРАМА: ${p.sukunaExhaustTimer.toFixed(1)}с`, '#ff4d6a', 0.88);
      return true;
    }
    if (p.state !== 'idle' && p.state !== 'recovery') return true;
    if (sepSuper) {
      launchSukunaShrineSkill(p, aimAngle);
      return true;
    }
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'sukuna_e_hold';
    p.stateTimer = 0;
    p.sukunaStormCharge = 0;
    p.attackOriginAngle = aimAngle;
    p.angle = aimAngle;
    return true;
  }

  if (p.heroClass === 'mahoraga' && (p.mahoragaExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА ТИТАНА: ${p.mahoragaExhaustTimer.toFixed(1)}с`, '#ff9248', 0.88);
    return true;
  }

  const hero = window.HeroCatalog.getHero(p.heroClass);

  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return true;
  }
  const cost = hero.skillStamina || 30;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ВЫНОСЛИВОСТИ', '#d48b63', 0.85);
    return true;
  }

  // Махорага может прожать Рёв Колеса даже из оглушения (stagger)!
  const canUse =
    p.heroClass === 'mahoraga'
      ? p.state === 'idle' || p.state === 'recovery' || p.state === 'stagger'
      : p.state === 'idle' || p.state === 'recovery';
  if (!canUse) return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.skillCooldown = (hero.skillCooldown || 28.0) * getAltarCooldownMult(p);

  if (p.heroClass === 'mahoraga') {
    // «Рёв и Поворот Колеса»: снимаем станы и все дебаффы (вырывается даже из Безграничной Пустоты!)
    if (p.state === 'stagger') {
      p.state = 'idle';
      p.stateTimer = 0;
    }
    p.slowTimer = 0;
    p.woundSlowTimer = 0;
    p.voidSlowTimer = 0;
    p.bleedTimer = 0;
    p.burnTimer = 0;
    p.nauseaTimer = 0;
    p.invertTimer = 0;
    p.invertControlTimer = 0;
    p.disorientTimer = 0;
    p.flashBlindTimer = 0;
    p.blackFlashTimer = 0;
    p.mahitoCurseTimer = 0;
    p.kashimoShockTimer = 0;
    p.kashimoAuraSlowTimer = 0;
    p.hakariWeakenTimer = 0;
    p.hakariUnluckyTimer = 0;
    p.getoSlowTimer = 0;
    if ((p.slimeTimer || 0) > 0) {
      p.slimeTimer = 0;
      p.mahitoSlimeImmunity = 10.0;
    }

    p.mahoWheelRot = (p.mahoWheelRot || 0) + PI * 0.25;
    p.mahoWheelFlash = 1.0;
    p.mahoRoarSpeedTimer = 3.5;

    const healed = applyJjkHeal(p, Math.round(p.maxHp * 0.06));
    if (healed > 0) {
      emitText(p.x, p.y - 30, `+${healed} ОЗ`, '#7fe0a0', 1.02);
    }

    const rad = 220;
    emitSfx('bossRoar');
    emitShake(7.5, 0.24);
    emitFireRing(p.x, p.y, rad, 0.34, 'gold');
    emitParticles(p.x, p.y, '#ffd86b', 30, 65, 290, 0.25, 0.56, 4.2);
    emitText(p.x, p.y - 48, 'РЁВ ГЕНЕРАЛА!', '#ffe07d', 1.2);
    emitLog(`${p.name} издаёт Рёв Колеса: сброс контроля, волна 220 px (34 ур.), +${healed} ОЗ и +22% скорости (3.5 с)!`, 'gold');

    for (const cand of [...players, ...enemies]) {
      if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
      if (isFriendly(p, cand)) continue;
      const d = dist(p.x, p.y, cand.x, cand.y);
      if (d <= rad + cand.radius) {
        const pushAng = d > 1 ? Math.atan2(cand.y - p.y, cand.x - p.x) : aimAngle;
        const kbMult = cand.isBoss ? 0.35 : 1.0;
        cand.vx += Math.cos(pushAng) * 360 * kbMult;
        cand.vy += Math.sin(pushAng) * 360 * kbMult;
        const dealt = applyJjkDirectDamage(p, cand, 34, {
          dmgType: 'melee',
          dmgCategory: 'fist',
          pierceArmorRatio: 0.35,
          isHeavyOrSkill: true
        });
        if (dealt > 0) {
          stats.hitsLanded++;
          emitText(cand.x, cand.y - 28, `-${dealt}`, '#ffe07d', 1.04);
        }
      }
    }
    return true;
  }

  return false;
}

function updateJjkPlayerPreState(p, inp, dt) {
  // Таймеры JJK-героев (тикают у всех игроков, чтобы не залипали)
  p.voidSlowTimer = Math.max(0, (p.voidSlowTimer || 0) - dt);
  p.superSkillCd = Math.max(0, (p.superSkillCd || 0) - dt);
  p.gojoPurpleCd = Math.max(0, (p.gojoPurpleCd || 0) - dt);
  p.gojoOrbitCd = Math.max(0, (p.gojoOrbitCd || 0) - dt);
  p.gojoRedChargeCd = Math.max(0, (p.gojoRedChargeCd || 0) - dt);
  p.gojoPurple200Cd = Math.max(0, (p.gojoPurple200Cd || 0) - dt);
  p.gojoOrbitLockTimer = Math.max(0, (p.gojoOrbitLockTimer || 0) - dt);
  p.gojoBrainOverheatTimer = Math.max(0, (p.gojoBrainOverheatTimer || 0) - dt);
  p.gojoReverseTimer = Math.max(0, (p.gojoReverseTimer || 0) - dt);
  p.sukunaLmbCd = Math.max(0, (p.sukunaLmbCd || 0) - dt);
  p.sukunaStormCd = Math.max(0, (p.sukunaStormCd || 0) - dt);
  p.sukunaExhaustTimer = Math.max(0, (p.sukunaExhaustTimer || 0) - dt);
  p.kashimoChargedBoltCd = Math.max(0, (p.kashimoChargedBoltCd || 0) - dt);
  p.kashimoInvertTimer = Math.max(0, (p.kashimoInvertTimer || 0) - dt);
  p.mahoAdaptCd = Math.max(0, (p.mahoAdaptCd || 0) - dt);
  p.mahoWheelFlash = Math.max(0, (p.mahoWheelFlash || 0) - dt);
  p.mahoAdaptBuffTimer = Math.max(0, (p.mahoAdaptBuffTimer || 0) - dt);
  p.mahoRoarSpeedTimer = Math.max(0, (p.mahoRoarSpeedTimer || 0) - dt);
  p.mahoragaExhaustTimer = Math.max(0, (p.mahoragaExhaustTimer || 0) - dt);
  if (p.state !== 'mahoraga_leap' && (p.mahoragaLeapZ || 0) !== 0) {
    p.mahoragaLeapZ = 0;
  }
  if (typeof updateJjkDomainCast === 'function') {
    updateJjkDomainCast(p, dt);
  }

  if (isDevInfSkillsFor(p)) {
    p.superSkillCd = 0;
    p.gojoPurpleCd = 0;
    p.gojoOrbitCd = 0;
    p.gojoRedChargeCd = 0;
    p.gojoPurple200Cd = 0;
    p.gojoInfinityCd = 0;
    p.sukunaStormCd = 0;
    p.kashimoChargedBoltCd = 0;
    p.mahoAdaptCd = 0;
  }

  if (p.heroClass === 'gojo') {
    if ((p.gojoBrainOverheatTimer || 0) > 0 && Math.random() < 10 * dt) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * 14,
        y: p.y - 6 + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 28,
        vy: -14 - Math.random() * 24,
        life: 0.34,
        maxLife: 0.34,
        color: '#dc2626',
        size: 2.8
      });
    }

    // Активный Орбитальный Синий: 1 полный оборот (360°) за 1.5с, радиус 75 -> 165 px
    if ((p.gojoOrbitTimer || 0) > 0) {
      p.gojoOrbitTimer = Math.max(0, p.gojoOrbitTimer - dt);
      const prog = 1 - clamp(p.gojoOrbitTimer / 1.5, 0, 1);
      p.gojoOrbitAngle = normalizeAngle((p.gojoOrbitAngle || 0) + (TAU / 1.5) * dt);
      p.gojoOrbitRadius = lerp(75, 165, prog);
      const ox = p.x + Math.cos(p.gojoOrbitAngle) * p.gojoOrbitRadius;
      const oy = p.y + Math.sin(p.gojoOrbitAngle) * p.gojoOrbitRadius;

      if (Math.random() < 26 * dt) {
        particles.push({
          x: ox + (Math.random() - 0.5) * 26,
          y: oy + (Math.random() - 0.5) * 26,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          life: 0.22,
          maxLife: 0.22,
          color: Math.random() < 0.5 ? '#5ce1ff' : '#e0f7ff',
          size: 3.4
        });
      }

      if (typeof interactJjkTechWithBloodSpears === 'function') {
        interactJjkTechWithBloodSpears('jjk_blue', ox, oy, 150, { ownerId: p.id, dt });
      }

      p.gojoOrbitTick = (p.gojoOrbitTick || 0) - dt;
      const doDmgTick = p.gojoOrbitTick <= 0;
      if (doDmgTick) p.gojoOrbitTick = 0.25;
      const tickDmg = gameMode === 'pvp' ? 7 : 8;

      for (const cand of [...players, ...enemies]) {
        if (cand.id === p.id || cand.state === 'dead') continue;
        if (isFriendly(p, cand)) continue;
        const d = dist(ox, oy, cand.x, cand.y);
        // Притягивание и кручение врагов (перекат / дэш / i-frames позволяют вырваться!)
        const dodgingOut = cand.state === 'dodge' || cand.state === 'skill_dash' || (cand.invulnTimer || 0) > 0;
        if (!dodgingOut && d <= 130 + cand.radius) {
          if (d > 10) {
            const pullAng = Math.atan2(oy - cand.y, ox - cand.x);
            const pullFactor = cand.isBoss ? 0.32 : 1.0;
            const moveStep = Math.min(d - 8, 360 * dt) * pullFactor;
            cand.x += Math.cos(pullAng) * moveStep;
            cand.y += Math.sin(pullAng) * moveStep;
            cand.vx = lerp(cand.vx, Math.cos(pullAng) * 320 * pullFactor, 10 * dt);
            cand.vy = lerp(cand.vy, Math.sin(pullAng) * 320 * pullFactor, 10 * dt);
            resolveCircleRects(cand);
          }
        }
        if (doDmgTick && (cand.invulnTimer || 0) <= 0 && d <= 72 + cand.radius) {
          const dealt = applyJjkDirectDamage(p, cand, tickDmg, {
            dmgType: 'ranged',
            dmgCategory: 'gojo_blue_red',
            isHeavyOrSkill: false,
            consumePredator: false
          });
          if (dealt > 0) {
            emitText(cand.x, cand.y - 24, `-${dealt}`, '#5ce1ff', 0.88);
          }
        }
      }
    }

    if ((p.gojoInfinityTimer || 0) > 0) {
      p.gojoInfinityTimer = Math.max(0, p.gojoInfinityTimer - dt);
      if (p.gojoInfinityTimer <= 0) {
        p.gojoInfinityCd = 8.5;
      }
    } else if ((p.gojoInfinityCd || 0) > 0) {
      p.gojoInfinityCd = Math.max(0, p.gojoInfinityCd - dt);
    } else {
      // Авто-активация Бесконечности при приближении врага ближе 110 px
      for (const cand of [...players, ...enemies]) {
        if (cand.id === p.id || cand.state === 'dead') continue;
        if (isFriendly(p, cand)) continue;
        if (dist(p.x, p.y, cand.x, cand.y) <= 110) {
          p.gojoInfinityTimer = 2.5;
          emitSfx('parry');
          emitParticles(p.x, p.y, '#5ce1ff', 14, 25, 130, 0.2, 0.45, 3.2);
          emitText(p.x, p.y - 42, 'БЕСКОНЕЧНОСТЬ!', '#7ae6ff', 1.0);
          break;
        }
      }
    }

    // Проверка комбо ЛКМ + ПКМ -> Пустотный Фиолетовый (только если отдельная кнопка R отключена)
    const sepSuper = !inp || inp.separateSuper !== false;
    if (sepSuper || !inp.atkHold || !inp.block) {
      p.gojoComboLock = false;
    } else if (!p.gojoComboLock && (p.gojoBrainOverheatTimer || 0) <= 0 && (p.gojoOrbitLockTimer || 0) <= 0) {
      tryStartGojoPurple(p, inp.aim);
    }
  }

  // Угасание адаптации Махораги: если 30 с не было урона по категории -> -1 стак каждые 10 с
  if (p.heroClass === 'mahoraga' && p.jjkAdaptMap) {
    let changed = false;
    for (const cat of Object.keys(p.jjkAdaptMap)) {
      const entry = p.jjkAdaptMap[cat];
      if (!entry || (entry.stacks || 0) <= 0) {
        delete p.jjkAdaptMap[cat];
        changed = true;
        continue;
      }
      if (gameTime - (entry.lastHit || 0) >= 30.0) {
        entry.decayAccum = (entry.decayAccum || 0) + dt;
        if (entry.decayAccum >= 10.0) {
          entry.decayAccum -= 10.0;
          entry.stacks = Math.max(0, entry.stacks - 1);
          changed = true;
          if (entry.stacks <= 0) {
            delete p.jjkAdaptMap[cat];
          }
        }
      } else {
        entry.decayAccum = 0;
      }
    }
    if (changed) {
      syncMahoragaAdaptSummary(p);
    }
  }

  if (typeof updateJjkPack2PlayerPreState === 'function') {
    updateJjkPack2PlayerPreState(p, inp, dt);
  }
  if (typeof updateJjkPack3PlayerPreState === 'function') {
    updateJjkPack3PlayerPreState(p, inp, dt);
  }
  if (typeof updateJjkPack4PlayerPreState === 'function') {
    updateJjkPack4PlayerPreState(p, inp, dt);
  }
}

function updateJjkPlayerCustomState(p, inp, ix, iy, dt) {
  const hero = window.HeroCatalog.getHero(p.heroClass);
  const moveSpeedMult = typeof getAltarMoveSpeedMult === 'function' ? getAltarMoveSpeedMult(p) : 1.0;

  if (p.state === 'gojo_purple_charge') {
    p.angle = rotateToward(p.angle, inp.aim, 10 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 196) * 0.35 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);
    if (Math.random() < 26 * dt) {
      const col = Math.random() < 0.5 ? '#4cc9ff' : '#ff3b5c';
      emitParticles(
        p.x + Math.cos(p.angle) * 26,
        p.y + Math.sin(p.angle) * 26,
        col,
        1,
        15,
        85,
        0.14,
        0.3,
        3.2
      );
    }
    if (p.stateTimer >= p.stateDuration) {
      const sx = p.x + Math.cos(p.angle) * (p.radius + 20);
      const sy = p.y + Math.sin(p.angle) * (p.radius + 20);
      const purpleDmg = gameMode === 'pvp' ? Math.round(56 * PVP_BALANCE.gojoPurpleDamageMult) : 56;
      spawnProjectile(p, 'jjk_purple', sx, sy, p.angle, purpleDmg, 560, 34, {
        life: 1.45,
        hitIds: new Set()
      });
      emitSfx('fireHit');
      emitShake(10.5, 0.3);
      emitHitCinematic(sx, sy, 0.38);
      emitImpactCrater(sx, sy, 52, 'fire');
      emitParticles(sx, sy, '#a855f7', 26, 60, 280, 0.24, 0.55, 4.4);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.36;
    }
    return true;
  }

  if (p.state === 'sukuna_charging') {
    p.sukunaCharge = (p.sukunaCharge || 0) + dt;
    p.angle = rotateToward(p.angle, inp.aim, 14 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 194) * 0.42 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);
    if (p.sukunaCharge >= 0.22 && Math.random() < 20 * dt) {
      emitParticles(p.x, p.y, p.sukunaCharge >= 0.45 ? '#ff1e3c' : '#ff7a8a', 1, 20, 90, 0.14, 0.3, 3.0);
    }

    const released = !inp.atkHold;
    if (released || p.sukunaCharge >= 0.55) {
      const isWorldSlash = p.sukunaCharge >= 0.45;
      p.sukunaCharge = 0;
      if (isWorldSlash && p.stamina >= 28) {
        spendStamina(p, 28);
        fireSukunaWorldSlash(p, p.angle);
        p.state = 'recovery';
        p.stateTimer = 0;
        p.stateDuration = 0.36;
      } else {
        spendStamina(p, hero.staminaCost || 18);
        performSukunaCursorSlash(p, p.angle, inp.aimDist, false);
        p.sukunaLmbCd = 0.42;
        p.state = 'recovery';
        p.stateTimer = 0;
        p.stateDuration = 0.14;
      }
    }
    return true;
  }

  if (p.state === 'sukuna_fuga_cast') {
    p.angle = rotateToward(p.angle, inp.aim, 8 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 194) * 0.3 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);
    if (Math.random() < 28 * dt) {
      const col = Math.random() < 0.45 ? '#fff2b2' : '#ff6b24';
      emitParticles(
        p.x + Math.cos(p.angle) * 24,
        p.y + Math.sin(p.angle) * 24,
        col,
        1,
        20,
        95,
        0.14,
        0.32,
        3.2
      );
    }
    if (p.stateTimer >= p.stateDuration) {
      const sx = p.x + Math.cos(p.angle) * (p.radius + 18);
      const sy = p.y + Math.sin(p.angle) * (p.radius + 18);
      const speed = 560;
      const fugaDmg = gameMode === 'pvp' ? 36 : 46;
      spawnProjectile(p, 'jjk_fuga', sx, sy, p.angle, fugaDmg, speed, 16, {
        life: 460 / speed
      });
      emitSfx('fireball');
      emitShake(5.5, 0.16);
      emitParticles(sx, sy, '#ff7a24', 18, 45, 220, 0.2, 0.44, 3.8);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.28;
    }
    return true;
  }

  // Годжо: удержание ЛКМ (0.9с -> Орбитальный Синий, короткий клик -> обычный Синий)
  if (p.state === 'gojo_blue_hold') {
    p.gojoChargeKind = 'blue';
    p.gojoChargeTimer = (p.gojoChargeTimer || 0) + dt;
    p.angle = rotateToward(p.angle, inp.aim, 14 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 196) * 0.58 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);

    const sepSuperBlue = !inp || inp.separateSuper !== false;
    if (!sepSuperBlue && inp.block && p.gojoChargeTimer < 0.24 && (p.gojoOrbitLockTimer || 0) <= 0 && tryStartGojoPurple(p, inp.aim)) {
      p.gojoChargeKind = '';
      p.gojoChargeTimer = 0;
      return true;
    }

    const canOrbit = (p.gojoOrbitCd || 0) <= 0 && (p.gojoOrbitLockTimer || 0) <= 0 && p.exhaustedTimer <= 0 && p.stamina >= 36;
    if (!inp.atkHold || (!canOrbit && p.gojoChargeTimer >= 0.18)) {
      p.gojoChargeKind = '';
      p.gojoChargeTimer = 0;
      p.state = 'idle';
      tryGojoBlue(p, p.angle);
      return true;
    }
    if (p.gojoChargeTimer >= 0.2 && Math.random() < 22 * dt) {
      emitParticles(p.x + Math.cos(p.angle) * 20, p.y + Math.sin(p.angle) * 20, '#5ce1ff', 1, 15, 85, 0.14, 0.3, 3.0);
    }
    if (p.gojoChargeTimer >= 0.9) {
      launchGojoOrbitalBlue(p);
      p.state = 'idle';
      p.stateTimer = 0;
    }
    return true;
  }

  // Годжо: удержание ПКМ (0.8с -> Заряженный Красный, короткий клик -> обычный Красный)
  if (p.state === 'gojo_red_hold') {
    p.gojoChargeKind = 'red';
    p.gojoChargeTimer = (p.gojoChargeTimer || 0) + dt;
    p.angle = rotateToward(p.angle, inp.aim, 14 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 196) * 0.52 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);

    const sepSuperRed = !inp || inp.separateSuper !== false;
    if (!sepSuperRed && inp.atkHold && p.gojoChargeTimer < 0.24 && (p.gojoOrbitLockTimer || 0) <= 0 && tryStartGojoPurple(p, inp.aim)) {
      p.gojoChargeKind = '';
      p.gojoChargeTimer = 0;
      return true;
    }

    const canChargedRed = (p.gojoRedChargeCd || 0) <= 0 && (p.gojoOrbitLockTimer || 0) <= 0 && p.exhaustedTimer <= 0 && p.stamina >= 30;
    if (!inp.block || (!canChargedRed && p.gojoChargeTimer >= 0.18)) {
      p.gojoChargeKind = '';
      p.gojoChargeTimer = 0;
      p.state = 'idle';
      tryGojoRed(p, p.angle);
      return true;
    }
    if (p.gojoChargeTimer >= 0.2 && Math.random() < 24 * dt) {
      emitParticles(p.x + Math.cos(p.angle) * 22, p.y + Math.sin(p.angle) * 22, '#ff2e4c', 1, 20, 95, 0.14, 0.3, 3.2);
    }
    if (p.gojoChargeTimer >= 0.8) {
      launchGojoChargedRed(p);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.24;
    }
    return true;
  }

  // Годжо: удержание E (1.3с -> 200% Пустой Фиолетовый, короткий клик -> Безграничная Пустота)
  if (p.state === 'gojo_e_hold') {
    p.gojoChargeKind = 'purple200';
    p.gojoChargeTimer = (p.gojoChargeTimer || 0) + dt;
    p.angle = rotateToward(p.angle, inp.aim, 8 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 196) * 0.22 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);

    if (!inp.skillHold) {
      const held = p.gojoChargeTimer;
      p.gojoChargeKind = '';
      p.gojoChargeTimer = 0;
      p.state = 'idle';
      if (held < 0.38) {
        launchGojoVoidSkill(p, p.angle);
      }
      return true;
    }
    if (p.gojoChargeTimer >= 0.26) {
      if ((p.gojoOrbitLockTimer || 0) > 0) {
        emitText(p.x, p.y - 34, 'ОРБИТА СИНЕГО АКТИВНА!', '#5ce1ff', 0.9);
        p.gojoChargeKind = '';
        p.gojoChargeTimer = 0;
        p.state = 'idle';
        return true;
      }
      if ((p.gojoPurple200Cd || 0) > 0) {
        emitText(p.x, p.y - 34, `200% ФИОЛЕТОВЫЙ: ${p.gojoPurple200Cd.toFixed(1)}с`, '#c87aff', 0.9);
        p.gojoChargeKind = '';
        p.gojoChargeTimer = 0;
        p.state = 'idle';
        return true;
      }
      if (Math.random() < 32 * dt) {
        const col = Math.random() < 0.34 ? '#4cc9ff' : Math.random() < 0.67 ? '#ff2e4c' : '#c084fc';
        emitParticles(p.x + Math.cos(p.angle) * 28, p.y + Math.sin(p.angle) * 28, col, 1, 20, 120, 0.16, 0.34, 3.6);
      }
    }
    if (p.gojoChargeTimer >= 1.3) {
      launchGojoPurple200(p);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.32;
    }
    return true;
  }

  // Сукуна: удержание E (1.3с -> Шквал Мировых Разрезов, короткий клик -> Зловещее Святилище)
  if (p.state === 'sukuna_e_hold') {
    p.sukunaStormCharge = (p.sukunaStormCharge || 0) + dt;
    p.angle = rotateToward(p.angle, inp.aim, 8 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 194) * 0.14 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);

    if (!inp.skillHold) {
      const held = p.sukunaStormCharge;
      p.sukunaStormCharge = 0;
      p.state = 'idle';
      if (held < 0.38) {
        launchSukunaShrineSkill(p, p.angle);
      }
      return true;
    }
    if (p.sukunaStormCharge >= 0.26) {
      if ((p.sukunaStormCd || 0) > 0) {
        emitText(p.x, p.y - 34, `ШКВАЛ: ${p.sukunaStormCd.toFixed(1)}с`, '#ff425e', 0.9);
        p.sukunaStormCharge = 0;
        p.state = 'idle';
        return true;
      }
      if (Math.random() < 30 * dt) {
        const col = Math.random() < 0.6 ? '#ff1e3c' : '#18060c';
        emitParticles(p.x + (Math.random() - 0.5) * 32, p.y + (Math.random() - 0.5) * 32, col, 1, 25, 115, 0.15, 0.32, 3.4);
      }
    }
    if (p.sukunaStormCharge >= 1.3) {
      launchSukunaWorldStorm(p);
      p.state = 'idle';
      p.stateTimer = 0;
    }
    return true;
  }

  // Годжо: кнопка R — короткое нажатие (< 0.65с) запускает обычный Пустой Фиолетовый, удержание (>= 0.65с) — 200% Пустой Фиолетовый
  if (p.heroClass === 'gojo') {
    if (!inp.superHold) p._gojoRConsumed = false;
    // Если каст 200% Фиолетового был прерван оглушением/смертью — сбрасываем зависший индикатор
    if (p.state !== 'gojo_r_hold' && p.state !== 'gojo_purple200_cast' && p.superCastKind === 'gojo_purple200') {
      p.superCastTimer = 0;
      p.superCastKind = '';
      p.gojoChargeKind = '';
      p.gojoChargeTimer = 0;
    }
    // Буфер удержания R: если игрок зажал R во время переката/атаки и продолжает держать — начинаем заряд сразу в idle
    if (
      p.state === 'idle' &&
      inp.superHold &&
      !p._gojoRConsumed &&
      (p.gojoBrainOverheatTimer || 0) <= 0 &&
      (p.gojoOrbitLockTimer || 0) <= 0 &&
      (p.gojoPurple200Cd || 0) <= 0
    ) {
      p.blocking = false;
      p.blockHoldDuration = 0;
      p.state = 'gojo_r_hold';
      p.stateTimer = 0;
      p.gojoChargeKind = 'purple_r';
      p.gojoChargeTimer = 0;
      p.attackOriginAngle = inp.aim;
      p.angle = inp.aim;
    }
  }

  if (p.state === 'gojo_r_hold') {
    p.gojoChargeKind = 'purple_r';
    p.gojoChargeTimer = (p.gojoChargeTimer || 0) + dt;
    p.angle = rotateToward(p.angle, inp.aim, 10 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 196) * 0.36 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);

    // Небольшой 90мс грейс на случай рассинхрона сетевого флага superHold в 1-м кадре у гостя
    if (!inp.superHold && p.gojoChargeTimer >= 0.09) {
      p.gojoChargeKind = '';
      p.gojoChargeTimer = 0;
      p.state = 'idle';
      p._gojoRConsumed = true;
      tryStartGojoPurple(p, p.angle, { fromR: true });
      return true;
    }
    if (p.gojoChargeTimer >= 0.18) {
      if ((p.gojoOrbitLockTimer || 0) > 0) {
        emitText(p.x, p.y - 34, 'ОРБИТА СИНЕГО АКТИВНА!', '#5ce1ff', 0.9);
        p.gojoChargeKind = '';
        p.gojoChargeTimer = 0;
        p.state = 'idle';
        p._gojoRConsumed = true;
        return true;
      }
      if ((p.gojoPurple200Cd || 0) > 0) {
        emitText(p.x, p.y - 34, `200% ФИОЛЕТОВЫЙ: ${p.gojoPurple200Cd.toFixed(1)}с`, '#c87aff', 0.9);
        p.gojoChargeKind = '';
        p.gojoChargeTimer = 0;
        p.state = 'idle';
        p._gojoRConsumed = true;
        return true;
      }
      if (Math.random() < 32 * dt) {
        const col = Math.random() < 0.34 ? '#4cc9ff' : Math.random() < 0.67 ? '#ff2e4c' : '#c084fc';
        emitParticles(p.x + Math.cos(p.angle) * 28, p.y + Math.sin(p.angle) * 28, col, 1, 20, 120, 0.16, 0.34, 3.6);
      }
    }
    if (p.gojoChargeTimer >= 0.65) {
      p.state = 'gojo_purple200_cast';
      p.stateTimer = 0;
      p.gojoChargeKind = 'purple200';
      p.gojoChargeTimer = 0.65;
      p.superCastTimer = 0.65;
      p.superCastMax = 1.3;
      p.superCastKind = 'gojo_purple200';
      p._gojoRConsumed = true;
      return true;
    }
    return true;
  }

  // Годжо: финальная фаза каста 200% Пустого Фиолетового (дотягивает заряд до 1.3с и выпускает сферу)
  if (p.state === 'gojo_purple200_cast') {
    p.gojoChargeKind = 'purple200';
    p.gojoChargeTimer = (p.gojoChargeTimer || 0) + dt;
    p.superCastTimer = Math.max(0, 1.3 - p.gojoChargeTimer);
    p.angle = rotateToward(p.angle, inp.aim, 8 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 196) * 0.22 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);
    if (Math.random() < 32 * dt) {
      const col = Math.random() < 0.34 ? '#4cc9ff' : Math.random() < 0.67 ? '#ff2e4c' : '#c084fc';
      emitParticles(p.x + Math.cos(p.angle) * 28, p.y + Math.sin(p.angle) * 28, col, 1, 20, 120, 0.16, 0.34, 3.6);
    }
    if (p.gojoChargeTimer >= 1.3) {
      p.superCastTimer = 0;
      p.superCastKind = '';
      launchGojoPurple200(p);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.32;
    }
    return true;
  }

  // Сукуна: запуск Шквала Мировых Разрезов по 4-й кнопке R (авто-каст 1.3с без удержания)
  if (p.state === 'sukuna_storm_cast') {
    p.sukunaStormCharge = (p.sukunaStormCharge || 0) + dt;
    p.superCastTimer = Math.max(0, 1.3 - p.sukunaStormCharge);
    p.angle = rotateToward(p.angle, inp.aim, 8 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 194) * 0.14 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);
    if (Math.random() < 30 * dt) {
      const col = Math.random() < 0.6 ? '#ff1e3c' : '#18060c';
      emitParticles(p.x + (Math.random() - 0.5) * 32, p.y + (Math.random() - 0.5) * 32, col, 1, 25, 115, 0.15, 0.32, 3.4);
    }
    if (p.sukunaStormCharge >= 1.3) {
      p.superCastTimer = 0;
      p.superCastKind = '';
      launchSukunaWorldStorm(p);
      p.state = 'idle';
      p.stateTimer = 0;
    }
    return true;
  }

  // Махорага: зарядка Прыжка Титана (0.8 с) -> полёт по параболе (0.55 с)
  if (p.state === 'mahoraga_leap_cast') {
    p.superCastTimer = Math.max(0, (p.superCastTimer || 0) - dt);
    p.vx *= Math.pow(0.01, dt);
    p.vy *= Math.pow(0.01, dt);
    if (Math.random() < 26 * dt) {
      emitParticles(p.x + (Math.random() - 0.5) * 28, p.y + (Math.random() - 0.5) * 28, '#ff7b29', 1, 20, 110, 0.16, 0.34, 3.2);
    }
    if (p.superCastTimer <= 0) {
      p.state = 'mahoraga_leap';
      p.stateTimer = 0;
      p.stateDuration = 0.55;
      p.mahoLeapStartX = p.x;
      p.mahoLeapStartY = p.y;
      p.mahoragaLeapZ = 0;
      p.invulnTimer = Math.max(p.invulnTimer || 0, 0.65);
      p.angle = Math.atan2((p.mahoLeapTargetY || p.y) - p.y, (p.mahoLeapTargetX || p.x) - p.x);
      emitSfx('dodge');
      emitShake(6.5, 0.2);
      emitImpactCrater(p.x, p.y, 58, 'stone');
      emitDebris(p.x, p.y, 16, '#8b7a68', 80, 260, 4.2);
      emitParticles(p.x, p.y, '#ff8a3d', 24, 50, 240, 0.2, 0.48, 3.8);
    }
    return true;
  }

  if (p.state === 'mahoraga_leap') {
    const dur = p.stateDuration || 0.55;
    const t = clamp(p.stateTimer / dur, 0, 1);
    p.x = lerp(p.mahoLeapStartX || p.x, p.mahoLeapTargetX || p.x, t);
    p.y = lerp(p.mahoLeapStartY || p.y, p.mahoLeapTargetY || p.y, t);
    p.vx = 0;
    p.vy = 0;
    p.mahoragaLeapZ = Math.sin(t * PI) * 190;
    p.invulnTimer = Math.max(p.invulnTimer || 0, 0.12);
    if (t >= 1) {
      executeMahoragaTitanLanding(p);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.28;
    }
    return true;
  }

  if (typeof updateJjkPack2PlayerCustomState === 'function' && updateJjkPack2PlayerCustomState(p, inp, ix, iy, dt)) {
    return true;
  }
  if (typeof updateJjkPack3PlayerCustomState === 'function' && updateJjkPack3PlayerCustomState(p, inp, ix, iy, dt)) {
    return true;
  }
  if (typeof updateJjkPack4PlayerCustomState === 'function' && updateJjkPack4PlayerCustomState(p, inp, ix, iy, dt)) {
    return true;
  }

  return false;
}

// Выпуск снарядов Годжо в конце windup (вызывается из player.js)
function fireGojoWindupProjectile(p, armedPredatorSeq) {
  const spawnDist = p.radius + 14;
  const sx = p.x + Math.cos(p.attackOriginAngle) * spawnDist;
  const sy = p.y + Math.sin(p.attackOriginAngle) * spawnDist;
  if (p.attackType === 'gojo_blue') {
    spawnProjectile(p, 'jjk_blue', sx, sy, p.attackOriginAngle, p.attackDamage, 520, 11, {
      life: 0.85,
      predatorRollSeq: armedPredatorSeq || 0
    });
    return true;
  }
  if (p.attackType === 'gojo_red') {
    spawnProjectile(p, 'jjk_red', sx, sy, p.attackOriginAngle, p.attackDamage, 660, 12, {
      life: 0.9,
      predatorRollSeq: armedPredatorSeq || 0
    });
    return true;
  }
  return false;
}

// ============================================================================
// ОБНОВЛЕНИЕ СНАРЯДОВ JJK (ВЫЗЫВАЕТСЯ ИЗ projectiles.js)
// ============================================================================
function isJjkProjectile(pr) {
  if (typeof isJjkPack2Projectile === 'function' && isJjkPack2Projectile(pr)) return true;
  if (typeof isJjkPack4Projectile === 'function' && isJjkPack4Projectile(pr)) return true;
  return (
    pr &&
    (pr.kind === 'jjk_blue' ||
      pr.kind === 'jjk_red' ||
      pr.kind === 'jjk_purple' ||
      pr.kind === 'jjk_dismantle' ||
      pr.kind === 'jjk_fuga')
  );
}

function updateJjkProjectileStep(pr, idx, dt) {
  if (typeof isJjkPack2Projectile === 'function' && isJjkPack2Projectile(pr)) {
    updateJjkPack2ProjectileStep(pr, idx, dt);
    return;
  }
  if (typeof isJjkPack4Projectile === 'function' && isJjkPack4Projectile(pr)) {
    updateJjkPack4ProjectileStep(pr, idx, dt);
    return;
  }
  pr.life -= dt;
  pr.x += pr.vx * dt;
  pr.y += pr.vy * dt;

  // Интерактивная физика сильных техник с Кровавыми копьями Итадори
  if (typeof interactJjkTechWithBloodSpears === 'function') {
    if (pr.kind === 'jjk_purple') {
      interactJjkTechWithBloodSpears('jjk_purple', pr.x, pr.y, pr.radius + 14, { ownerId: pr.ownerId });
    } else if (pr.kind === 'jjk_blue') {
      interactJjkTechWithBloodSpears('jjk_blue', pr.x, pr.y, 170, { ownerId: pr.ownerId, dt });
    } else if (pr.kind === 'jjk_red') {
      interactJjkTechWithBloodSpears('jjk_red', pr.x, pr.y, pr.radius + 54, { ownerId: pr.ownerId });
    } else if (pr.kind === 'jjk_dismantle') {
      interactJjkTechWithBloodSpears('jjk_dismantle', pr.x, pr.y, pr.radius + 12, { ownerId: pr.ownerId, angle: pr.angle });
    } else if (pr.kind === 'jjk_fuga') {
      interactJjkTechWithBloodSpears('jjk_fuga', pr.x, pr.y, pr.radius + 16, { ownerId: pr.ownerId });
    }
  }

  // Хвост частиц
  if (pr.kind === 'jjk_purple' && Math.random() < 0.85) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 28,
      y: pr.y + (Math.random() - 0.5) * 28,
      vx: -pr.vx * 0.1 + (Math.random() - 0.5) * 55,
      vy: -pr.vy * 0.1 + (Math.random() - 0.5) * 55,
      life: 0.24,
      maxLife: 0.24,
      color: Math.random() < 0.5 ? '#a855f7' : '#e0aaff',
      size: 4.2
    });
  } else if (pr.kind === 'jjk_blue' && Math.random() < 0.65) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 10,
      y: pr.y + (Math.random() - 0.5) * 10,
      vx: -pr.vx * 0.12,
      vy: -pr.vy * 0.12,
      life: 0.2,
      maxLife: 0.2,
      color: '#4cc9ff',
      size: 3.0
    });
  } else if (pr.kind === 'jjk_red' && Math.random() < 0.7) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 10,
      y: pr.y + (Math.random() - 0.5) * 10,
      vx: -pr.vx * 0.12,
      vy: -pr.vy * 0.12,
      life: 0.2,
      maxLife: 0.2,
      color: '#ff2e4c',
      size: 3.2
    });
  } else if (pr.kind === 'jjk_dismantle' && Math.random() < 0.75) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 24,
      y: pr.y + (Math.random() - 0.5) * 24,
      vx: (Math.random() - 0.5) * 40,
      vy: (Math.random() - 0.5) * 40,
      life: 0.18,
      maxLife: 0.18,
      color: '#ff2442',
      size: 3.0
    });
  } else if (pr.kind === 'jjk_fuga' && Math.random() < 0.9) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 16,
      y: pr.y + (Math.random() - 0.5) * 16,
      vx: -pr.vx * 0.14 + (Math.random() - 0.5) * 55,
      vy: -pr.vy * 0.14 + (Math.random() - 0.5) * 55,
      life: 0.24,
      maxLife: 0.24,
      color: Math.random() < 0.45 ? '#ffd86b' : '#ff5924',
      size: 3.8
    });
  }

  const owner = players.find((pl) => pl.id === pr.ownerId) || {
    id: pr.ownerId,
    name: pr.ownerName,
    isPlayer: pr.ownerIsPlayer,
    heroClass: pr.ownerHeroClass || '',
    team: pr.team,
    x: pr.x,
    y: pr.y
  };

  // Завершение времени жизни
  if (pr.life <= 0) {
    if (pr.kind === 'jjk_blue') detonateGojoBlue(pr, null);
    else if (pr.kind === 'jjk_red') detonateGojoRed(pr, null);
    else if (pr.kind === 'jjk_fuga') detonateSukunaFuga(pr);
    projectiles.splice(idx, 1);
    return;
  }

  // Коллизия со стенами и разрушение построек:
  // - Пустотный Фиолетовый мгновенно разрушает все колонны на пути (не останавливаясь), бьётся только о внешние стены
  // - Мировой Разрез разрубает колонны на пути (не останавливаясь), бьётся только о внешние стены
  // - Фуга детонирует при столкновении с любым препятствием и сносит колонны взрывом
  let hitWall = false;
  if (pr.kind === 'jjk_purple') {
    for (let oi = OBSTACLES.length - 1; oi >= 0; oi--) {
      const rect = OBSTACLES[oi];
      if (rect.kind !== 'pillar') continue;
      if (pointInRect(pr.x, pr.y, rect, pr.radius + 4)) {
        const cx = rect.x + rect.w * 0.5;
        const cy = rect.y + rect.h * 0.5;
        emitDestroyPillar(rect, 'Пустотный Фиолетовый стёр каменную преграду!');
        emitImpactCrater(cx, cy, 48, 'fire');
      }
    }
    if (pr.x < TILE || pr.x > WORLD_W - TILE || pr.y < TILE || pr.y > WORLD_H - TILE) {
      hitWall = true;
    }
  } else if (pr.kind === 'jjk_dismantle') {
    for (let oi = OBSTACLES.length - 1; oi >= 0; oi--) {
      const rect = OBSTACLES[oi];
      if (!pointInRect(pr.x, pr.y, rect, pr.radius * 0.55)) continue;
      if (rect.kind === 'pillar') {
        const cx = rect.x + rect.w * 0.5;
        const cy = rect.y + rect.h * 0.5;
        emitDestroyPillar(rect, 'Мировой Разрез рассёк каменную преграду!');
        spawnJjkSlashVisual(cx, cy, pr.angle + PI * 0.5, 96, true, '#ff1e3c');
      } else {
        hitWall = true;
        break;
      }
    }
  } else {
    for (const rect of OBSTACLES) {
      if (pointInRect(pr.x, pr.y, rect, pr.radius * 0.5)) {
        hitWall = true;
        break;
      }
    }
  }
  if (hitWall) {
    if (pr.kind === 'jjk_blue') detonateGojoBlue(pr, null);
    else if (pr.kind === 'jjk_red') detonateGojoRed(pr, null);
    else if (pr.kind === 'jjk_fuga') detonateSukunaFuga(pr);
    else if (pr.kind === 'jjk_purple') {
      emitImpactCrater(pr.x, pr.y, 64, 'fire');
      emitShake(8, 0.22);
      emitParticles(pr.x, pr.y, '#a855f7', 24, 50, 260, 0.24, 0.52, 4.2);
    } else {
      emitSparks(pr.x, pr.y, normalizeAngle(pr.angle + PI), '#ff425e', 10, 220);
    }
    projectiles.splice(idx, 1);
    return;
  }

  // Тотемы Демонического Колосса
  if (pr.ownerIsPlayer) {
    for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
      const tot = colossusTotems[ti];
      if (tot.hp > 0 && dist(pr.x, pr.y, tot.x, tot.y) <= pr.radius + tot.radius + 4) {
        if (pr.hitIds) {
          if (pr.hitIds.has(tot.id)) continue;
          pr.hitIds.add(tot.id);
          hitColossusTotem(tot, owner);
        } else {
          if (pr.kind === 'jjk_fuga') {
            detonateSukunaFuga(pr);
          } else {
            hitColossusTotem(tot, owner);
            if (pr.kind === 'jjk_blue') detonateGojoBlue(pr, tot.id);
            else if (pr.kind === 'jjk_red') detonateGojoRed(pr, tot.id);
          }
          projectiles.splice(idx, 1);
          return;
        }
      }
    }
  }

  // Пробивающие снаряды (jjk_purple, jjk_dismantle)
  if (pr.kind === 'jjk_purple' || pr.kind === 'jjk_dismantle') {
    if (!pr.hitIds) pr.hitIds = new Set();
    const isPurple = pr.kind === 'jjk_purple';
    for (const cand of [...players, ...enemies]) {
      if (cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
      if (isFriendly(owner, cand) || pr.hitIds.has(cand.id)) continue;
      if (dist(pr.x, pr.y, cand.x, cand.y) <= pr.radius + cand.radius) {
        pr.hitIds.add(cand.id);
        const dealt = applyJjkDirectDamage(owner, cand, pr.damage, {
          dmgType: 'ranged',
          dmgCategory: isPurple ? 'gojo_purple' : 'sukuna_slash',
          pierceArmorRatio: isPurple ? (pr.charged ? 0.85 : 0.65) : 1.0,
          pierceBarrier: isPurple && !!pr.charged,
          bypassShields: !isPurple,
          isHeavyOrSkill: true
        });
        if (dealt > 0) {
          stats.hitsLanded++;
          const kbMult = cand.isBoss ? 0.35 : 1.0;
          const kbForce = isPurple ? 420 : 210;
          cand.vx += Math.cos(pr.angle) * kbForce * kbMult;
          cand.vy += Math.sin(pr.angle) * kbForce * kbMult;
          emitSfx(isPurple ? 'fireHit' : 'hitHeavy');
          emitShake(isPurple ? 9 : 6, 0.2);
          emitParticles(cand.x, cand.y, isPurple ? '#c87aff' : '#ff2442', 18, 45, 220, 0.22, 0.48, 3.8);
          if (isPurple) {
            emitImpactCrater(cand.x, cand.y, 46, 'fire');
            emitText(cand.x, cand.y - 34, `-${dealt} ФИОЛЕТОВЫЙ!`, '#d49eff', 1.2);
          } else {
            spawnJjkSlashVisual(cand.x, cand.y, pr.angle + PI * 0.5, 140, true, '#ff1e3c');
            emitBlood(cand.x, cand.y, pr.angle, true);
            emitText(cand.x, cand.y - 32, `-${dealt} МИРОВОЙ РАЗРЕЗ!`, '#ff425e', 1.15);
            onSukunaSlashHit(owner, cand);
          }
        }
      }
    }
    return;
  }

  // Одиночные взрывные снаряды (jjk_blue, jjk_red, jjk_fuga)
  for (const cand of [...players, ...enemies]) {
    if (cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(owner, cand)) continue;
    if (dist(pr.x, pr.y, cand.x, cand.y) <= pr.radius + cand.radius) {
      if (pr.kind === 'jjk_fuga') {
        detonateSukunaFuga(pr);
        projectiles.splice(idx, 1);
        return;
      }
      const dealt = applyJjkDirectDamage(owner, cand, pr.damage, {
        dmgType: 'ranged',
        dmgCategory: 'gojo_blue_red',
        isHeavyOrSkill: pr.kind === 'jjk_red'
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        emitText(
          cand.x,
          cand.y - 28,
          pr.kind === 'jjk_red' ? `-${dealt} КРАСНЫЙ!` : `-${dealt} СИНИЙ`,
          pr.kind === 'jjk_red' ? '#ff4d6a' : '#5ce1ff',
          pr.kind === 'jjk_red' ? 1.1 : 1.0
        );
      }
      if (pr.kind === 'jjk_blue') detonateGojoBlue(pr, cand.id);
      else detonateGojoRed(pr, cand.id);
      projectiles.splice(idx, 1);
      return;
    }
  }
}

// ============================================================================
// ОБНОВЛЕНИЕ ТЕРРИТОРИЙ И ВИЗУАЛЬНЫХ РАЗРЕЗОВ (ХОСТ + КЛИЕНТ)
// ============================================================================
function updateJjkWorldEffects(dt) {
  // 1. Сначала уменьшаем таймеры и удаляем истёкшие Территории (в Битве 2–3 Территорий таймеры заморожены!)
  const clashBefore = typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized();
  if (!clashBefore) {
    for (let i = jjkDomains.length - 1; i >= 0; i--) {
      const dom = jjkDomains[i];
      dom.timer -= dt;
      if (dom.timer <= 0) {
        jjkDomains.splice(i, 1);
      }
    }
  }

  // 1.5. Проверка столкновения 2–3 Территорий (2-клинч перетягивания границы / 3-клинч 2.5 с)
  if (typeof updateJjkDomainClash === 'function') {
    updateJjkDomainClash(dt);
  }

  // 1.8. Активные эффекты оставшихся Территорий (нейтрализованы во время клинча 2+ Территорий)
  const clashNeutralized = typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized();
  if (!clashNeutralized) {
    for (let i = jjkDomains.length - 1; i >= 0; i--) {
      const dom = jjkDomains[i];
      const owner = [...players, ...enemies].find((pl) => pl && pl.id === dom.ownerId) || {
        id: dom.ownerId,
        name: dom.ownerName,
        isPlayer: dom.ownerIsPlayer,
        heroClass: dom.kind === 'void' ? 'gojo' : 'sukuna',
        team: dom.team,
        x: dom.x,
        y: dom.y
      };

      if (dom.kind === 'void') {
        // Безграничная Пустота (10.0 с / 8.0 с после клинча): 0–1.5 с полный стан, 1.5–3.5 с замедление и +25% урона
        const elapsed = Math.max(0, (dom.maxDuration || 10.0) - dom.timer);
        if (!dom.immuneShownIds) dom.immuneShownIds = new Set();
        if (!dom.tojiSlowedIds) dom.tojiSlowedIds = new Set();
        for (const cand of [...players, ...enemies]) {
          if (cand.id === dom.ownerId || cand.state === 'dead') continue;
          if (isFriendly(owner, cand)) continue;
          if (typeof isPointInDomainSector === 'function' && !isPointInDomainSector(dom, cand.x, cand.y)) continue;
          if (dom.fullMap || dist(dom.x, dom.y, cand.x, cand.y) <= dom.radius + cand.radius * 0.5) {
            if (isMahoragaVoidImmune(cand)) {
              if (!dom.immuneShownIds.has(cand.id)) {
                dom.immuneShownIds.add(cand.id);
                emitText(cand.x, cand.y - 46, 'АДАПТАЦИЯ: ПУСТОТА!', '#ffe07d', 1.1);
              }
              continue;
            }
            // Небесное ограничение Тодзи: без стана, только одноразовое лёгкое замедление 0.6с
            if (cand.isPlayer && cand.heroClass === 'toji') {
              if (!dom.tojiSlowedIds.has(cand.id)) {
                dom.tojiSlowedIds.add(cand.id);
                cand.voidSlowTimer = Math.max(cand.voidSlowTimer || 0, 0.6);
                emitText(cand.x, cand.y - 46, 'НЕБЕСНОЕ ОГРАНИЧЕНИЕ!', '#8de8ff', 1.08);
              }
              continue;
            }
            const domResist =
              typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(cand, true) : 1.0;
            const maxStunWindow = 1.5 * domResist;
            const maxSlowWindow = 3.5 * domResist;
            if (elapsed <= maxSlowWindow) {
              cand.voidSlowTimer = Math.max(cand.voidSlowTimer || 0, 0.25 * domResist);
            }
            if (
              elapsed <= maxStunWindow &&
              !isDevGodModeFor(cand) &&
              !isBossTransitionInvuln(cand) &&
              !(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand))
            ) {
              cand.blocking = false;
              cand.state = 'stagger';
              cand.stateTimer = 0;
              cand.stateDuration = Math.max(0.12, maxStunWindow - elapsed);
              cand.vx *= Math.pow(0.01, dt);
              cand.vy *= Math.pow(0.01, dt);
            }
          }
        }
      } else if (dom.kind === 'shrine') {
        const tickDmg = gameMode === 'pvp' ? PVP_BALANCE.sukunaShrineTickDmg : 9;
        if (dom.wonClash) {
          // Победа в Битве Территорий: вся арена, частота разрезов зависит от дистанции до центра Святыни!
          if (!dom.targetTickTimers) dom.targetTickTimers = {};
          const refDist = Math.hypot(WORLD_W, WORLD_H) * 0.52;
          let hitAny = false;
          let firstHitTarget = null;
          for (const cand of [...players, ...enemies]) {
            if (cand.id === dom.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
            if (isFriendly(owner, cand)) continue;
            const d = dist(dom.x, dom.y, cand.x, cand.y);
            const interval = d <= refDist * 0.32 ? 0.48 : d <= refDist * 0.68 ? 0.75 : 1.15;
            const prevT = dom.targetTickTimers[cand.id] !== undefined ? dom.targetTickTimers[cand.id] : 0.25;
            const nextT = prevT - dt;
            if (nextT <= 0) {
              dom.targetTickTimers[cand.id] = interval;
              const slAng = JJK_RANDOM_SLASH_ANGLES[Math.floor(Math.random() * JJK_RANDOM_SLASH_ANGLES.length)];
              spawnJjkSlashVisual(
                cand.x + (Math.random() - 0.5) * 16,
                cand.y + (Math.random() - 0.5) * 16,
                slAng,
                64,
                false,
                '#ff2442'
              );
              const dealt = applyJjkDirectDamage(owner, cand, tickDmg, {
                dmgType: 'dot',
                dmgCategory: 'sukuna_slash',
                pierceArmorRatio: 0.5,
                consumePredator: false,
                fromDomain: true
              });
              if (dealt > 0) {
                hitAny = true;
                if (!firstHitTarget) firstHitTarget = cand;
                emitText(cand.x, cand.y - 24, `-${dealt}`, '#ff425e', 0.88);
              }
            } else {
              dom.targetTickTimers[cand.id] = nextT;
            }
          }
          if (hitAny) {
            emitSfx('swing');
            onSukunaSlashHit(owner, firstHitTarget);
          }
        } else {
          // Обычный соло-каст (полкарты): каждые 0.75 с случайные разрезы по всем врагам в радиусе
          dom.tickTimer -= dt;
          if (dom.tickTimer <= 0) {
            dom.tickTimer = 0.75;
            let hitAny = false;
            let firstHitTarget = null;
            for (const cand of [...players, ...enemies]) {
              if (cand.id === dom.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
              if (isFriendly(owner, cand)) continue;
              if (typeof isPointInDomainSector === 'function' && !isPointInDomainSector(dom, cand.x, cand.y)) continue;
              if (dom.fullMap || dist(dom.x, dom.y, cand.x, cand.y) <= dom.radius + cand.radius * 0.5) {
                const slAng = JJK_RANDOM_SLASH_ANGLES[Math.floor(Math.random() * JJK_RANDOM_SLASH_ANGLES.length)];
                spawnJjkSlashVisual(
                  cand.x + (Math.random() - 0.5) * 16,
                  cand.y + (Math.random() - 0.5) * 16,
                  slAng,
                  64,
                  false,
                  '#ff2442'
                );
                const dealt = applyJjkDirectDamage(owner, cand, tickDmg, {
                  dmgType: 'dot',
                  dmgCategory: 'sukuna_slash',
                  pierceArmorRatio: 0.5,
                  consumePredator: false,
                  fromDomain: true
                });
                if (dealt > 0) {
                  hitAny = true;
                  if (!firstHitTarget) firstHitTarget = cand;
                  emitText(cand.x, cand.y - 24, `-${dealt}`, '#ff425e', 0.88);
                }
              }
            }
            if (hitAny) {
              emitSfx('swing');
              onSukunaSlashHit(owner, firstHitTarget);
            }
          }
        }
      }
    }
  }

  // 2. Таймеры визуальных разрезов, Шквал Мировых Разрезов Сукуны и эффекты Пакетов 3 и 4
  for (let si = sukunaStorms.length - 1; si >= 0; si--) {
    const st = sukunaStorms[si];
    st.timer -= dt;
    if (st.phase === 'telegraph') {
      if (st.timer <= 0) {
        st.phase = 'barrage';
        st.timer = 0.7;
        st.ticksLeft = 5;
        st.tickAccum = 0;
        emitSukunaStormFx('barrage', 0.7, st.seed);
        emitSfx('swingHeavy');
        emitShake(11.0, 0.35);
      }
    } else if (st.phase === 'barrage') {
      st.tickAccum -= dt;
      if (st.tickAccum <= 0 && st.ticksLeft > 0) {
        st.ticksLeft--;
        st.tickAccum = 0.14;
        const owner = players.find((pl) => pl.id === st.ownerId) || {
          id: st.ownerId,
          name: st.ownerName,
          isPlayer: st.ownerIsPlayer,
          heroClass: 'sukuna',
          team: st.team,
          x: WORLD_W * 0.5,
          y: WORLD_H * 0.5
        };
        const baseTickDmg = gameMode === 'pvp' ? 13 : 16;
        let hitAny = false;
        let firstHit = null;
        for (const cand of [...players, ...enemies]) {
          if (cand.id === st.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
          if (isFriendly(owner, cand)) continue;
          const blocked = !!(cand.blocking || cand.state === 'guard');
          const tickDmg = blocked ? Math.max(1, Math.round(baseTickDmg * 0.55)) : baseTickDmg;
          const slAng = JJK_RANDOM_SLASH_ANGLES[Math.floor(Math.random() * JJK_RANDOM_SLASH_ANGLES.length)];
          spawnJjkSlashVisual(
            cand.x + (Math.random() - 0.5) * 24,
            cand.y + (Math.random() - 0.5) * 24,
            slAng,
            96,
            true,
            '#ff1e3c'
          );
          const dealt = applyJjkDirectDamage(owner, cand, tickDmg, {
            dmgType: 'ranged',
            dmgCategory: 'sukuna_slash',
            pierceArmorRatio: 0.5,
            isHeavyOrSkill: true,
            consumePredator: false
          });
          if (dealt > 0) {
            hitAny = true;
            if (!firstHit) firstHit = cand;
            emitBlood(cand.x, cand.y, slAng, false);
            emitText(cand.x, cand.y - 26, blocked ? `-${dealt} БЛОК` : `-${dealt}`, blocked ? '#d6c8b4' : '#ff2e4c', 0.94);
          }
        }
        if (hitAny) {
          emitSfx('hit');
          onSukunaSlashHit(owner, firstHit);
        } else {
          emitSfx('swing');
        }
      }
      if (st.timer <= 0 && st.ticksLeft <= 0) {
        sukunaStorms.splice(si, 1);
      }
    }
  }
  if (typeof updateJjkPack2WorldEffects === 'function') {
    updateJjkPack2WorldEffects(dt);
  }
  if (typeof updateJjkPack3WorldEffects === 'function') {
    updateJjkPack3WorldEffects(dt);
  }
  if (typeof updateJjkPack4WorldEffects === 'function') {
    updateJjkPack4WorldEffects(dt);
  }
  updateMahoragaFireCracks(dt);
  for (let i = jjkSlashes.length - 1; i >= 0; i--) {
    jjkSlashes[i].timer -= dt;
    if (jjkSlashes[i].timer <= 0) jjkSlashes.splice(i, 1);
  }
  if (typeof jjkSuperEffects !== 'undefined' && Array.isArray(jjkSuperEffects)) {
    for (let i = jjkSuperEffects.length - 1; i >= 0; i--) {
      const fx = jjkSuperEffects[i];
      if (!fx) {
        jjkSuperEffects.splice(i, 1);
        continue;
      }
      if (fx.phase === 'telegraph' || fx.phase === 'charge') {
        const owner = [...players, ...enemies].find((pl) => pl && pl.id === fx.ownerId);
        const stillCasting =
          owner &&
          owner.state !== 'dead' &&
          (owner.state === 'kashimo_dragon_cast' ||
            owner.state === 'geto_uzumaki_cast' ||
            owner.state === 'yuta_beam_cast' ||
            owner.state === 'mahoraga_leap_cast' ||
            owner.state === 'mahoraga_leap');
        if (!stillCasting) {
          jjkSuperEffects.splice(i, 1);
        } else if (fx.kind === 'mahoraga_slam') {
          fx.timer = Math.max(0.05, (fx.timer || 0) - dt);
        }
        continue;
      }
      // Для geto_uzumaki (fire) и yuta_love_beam (fire) таймер уже тикнул в updateJjkPack4WorldEffects
      if (
        !(fx.kind === 'geto_uzumaki' && fx.phase === 'fire') &&
        !(fx.kind === 'yuta_love_beam' && fx.phase === 'fire')
      ) {
        fx.timer -= dt;
      }
      if (fx.timer <= 0) {
        jjkSuperEffects.splice(i, 1);
      }
    }
  }
}

// ============================================================================
// БЕЗОПАСНЫЕ ФОЛЛБЭКИ ОТРИСОВКИ (ДО ПОДКЛЮЧЕНИЯ render_jjk.js ВИЗУАЛИСТОМ 2/2)
// ============================================================================
function drawJjkWorldFallback(ctx) {
  for (const dom of jjkDomains) {
    const fade = clamp(dom.timer / 0.5, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 8);
    ctx.save();
    ctx.globalAlpha = fade;
    const g = ctx.createRadialGradient(dom.x, dom.y, 12, dom.x, dom.y, dom.radius);
    if (dom.kind === 'void') {
      if (dom.fullMap) {
        ctx.fillStyle = 'rgba(14, 22, 56, 0.34)';
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        ctx.strokeStyle = `rgba(122, 230, 255, ${0.55 + pulse * 0.35})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
      } else {
        g.addColorStop(0, 'rgba(18, 32, 72, 0.42)');
        g.addColorStop(0.72, 'rgba(14, 18, 46, 0.34)');
        g.addColorStop(1, 'rgba(76, 201, 255, 0.08)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(dom.x, dom.y, dom.radius, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = `rgba(122, 230, 255, ${0.55 + pulse * 0.35})`;
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
    } else if (dom.kind === 'itadori_domain') {
      ctx.fillStyle = 'rgba(42, 24, 30, 0.22)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.strokeStyle = `rgba(255, 136, 114, ${0.48 + pulse * 0.3})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
    } else if ((dom.kind === 'mahito_domain' || dom.kind === 'hakari_domain') && typeof drawJjkPack3DomainFallback === 'function') {
      ctx.restore();
      drawJjkPack3DomainFallback(ctx, dom, gameTime);
      continue;
    } else if ((dom.kind === 'yuta_domain' || dom.kind === 'geto_domain') && typeof drawJjkPack4DomainFallback === 'function') {
      ctx.restore();
      drawJjkPack4DomainFallback(ctx, dom, gameTime);
      continue;
    } else {
      if (dom.fullMap) {
        const refDist = Math.hypot(WORLD_W, WORLD_H) * 0.52;
        ctx.fillStyle = 'rgba(58, 6, 16, 0.34)';
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        ctx.strokeStyle = `rgba(255, 58, 86, ${0.55 + pulse * 0.35})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
        ctx.strokeStyle = `rgba(255, 46, 76, ${0.42 + pulse * 0.2})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dom.x, dom.y, refDist * 0.32, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 118, 138, ${0.28 + pulse * 0.14})`;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(dom.x, dom.y, refDist * 0.68, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        g.addColorStop(0, 'rgba(72, 8, 18, 0.42)');
        g.addColorStop(0.72, 'rgba(42, 6, 12, 0.34)');
        g.addColorStop(1, 'rgba(255, 36, 66, 0.08)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(dom.x, dom.y, dom.radius, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 58, 86, ${0.55 + pulse * 0.35})`;
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawJjkOverlayFallback(ctx) {
  for (const sl of jjkSlashes) {
    const a = clamp(sl.timer / Math.max(0.01, sl.maxTimer), 0, 1);
    const half = (sl.len || 78) * 0.5;
    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.rotate(sl.angle);
    ctx.globalAlpha = a;
    ctx.lineCap = 'round';
    ctx.strokeStyle = sl.color || '#ff2e4c';
    ctx.lineWidth = sl.heavy ? 6.5 * a + 2 : 3.8 * a + 1.2;
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    ctx.lineTo(half, 0);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = sl.heavy ? 2.4 * a : 1.3 * a;
    ctx.beginPath();
    ctx.moveTo(-half * 0.78, 0);
    ctx.lineTo(half * 0.78, 0);
    ctx.stroke();
    ctx.restore();
  }
  if (typeof drawJjkPack3BoltsFallback === 'function') {
    drawJjkPack3BoltsFallback(ctx);
  }
  if (typeof drawJjkPack4OverlayFallback === 'function') {
    drawJjkPack4OverlayFallback(ctx, gameTime);
  }
}
