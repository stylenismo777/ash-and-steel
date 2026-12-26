'use strict';
// АЛТАРЬ УСИЛЕНИЙ: КАТАЛОГ ИЗ 18 БЛАГОСЛОВЕНИЙ, РАСЧЁТ БОНУСОВ, СОЛО/КООП ЛОГИКА И UI

(function initAltarCatalog() {
  const CATEGORIES = {
    attack: { id: 'attack', label: 'АТАКА', color: '#e25b53' },
    defense: { id: 'defense', label: 'ЗАЩИТА', color: '#e6b85c' },
    tactics: { id: 'tactics', label: 'ТАКТИКА', color: '#4fd1c5' }
  };

  const BLESSINGS = {
    // ── АТАКА (4) ────────────────────────────────────────────────────────────
    titan_slayer: {
      id: 'titan_slayer',
      category: 'attack',
      icon: '⚔',
      name: 'Убийца титанов',
      desc: '+20% урона по мини-боссам, Костяному Голему и Железному Колоссу.',
      shortDesc: '+20% урона по мини-боссам, Голему и Колоссу'
    },
    executioner_mark: {
      id: 'executioner_mark',
      category: 'attack',
      icon: '☠',
      name: 'Клеймо палача',
      desc: '+25% урона по врагам, у которых осталось ниже 35% здоровья.',
      shortDesc: '+25% урона по врагам ниже 35% ОЗ'
    },
    ash_spark: {
      id: 'ash_spark',
      category: 'attack',
      icon: '🔥',
      name: 'Искра пепла',
      desc: 'Каждая 3-я успешная атака поджигает цель и наносит +6 огненного урона (+12 по уже горящей цели).',
      shortDesc: 'Каждая 3-я атака: поджог +6 огн. ур. (+12 по горящим)'
    },
    predator_step: {
      id: 'predator_step',
      category: 'attack',
      icon: '⚡',
      name: 'Шаг хищника',
      desc: 'В течение 2 сек после переката следующая успешная атака (или выпущенный снаряд) наносит +25% урона.',
      shortDesc: '+25% к урону следующей атаки в течение 2 с после переката'
    },
    bloodlust: {
      id: 'bloodlust',
      category: 'attack',
      icon: '🩸',
      name: 'Жажда крови',
      desc: '+18% урона по раненым врагам, у которых осталось ниже 50% здоровья.',
      shortDesc: '+18% урона по врагам ниже 50% ОЗ'
    },
    crushing_assault: {
      id: 'crushing_assault',
      category: 'attack',
      icon: '🔨',
      name: 'Сокрушительный натиск',
      desc: '+16% урона по щитам и пробитию блока, а также +12% урона от тяжёлых, заряженных и спецатак.',
      shortDesc: '+16% урона по щитам/блоку и +12% урона тяжёлых и спецатак'
    },

    // ── ЗАЩИТА (6) ───────────────────────────────────────────────────────────
    full_flask: {
      id: 'full_flask',
      category: 'defense',
      icon: '🧪',
      name: 'Полная фляга',
      desc: 'Мгновенно восстанавливает 50% от макс. ОЗ и даёт +1 заряд и +1 к максимуму фляг до конца забега.',
      shortDesc: '+50% ОЗ при получении, +1 заряд и +1 макс. фляг'
    },
    second_wind: {
      id: 'second_wind',
      category: 'defense',
      icon: '✦',
      name: 'Второе дыхание',
      desc: '1 раз за зал спасает от смертельного удара: оставляет 15% макс. ОЗ и даёт 1.0 сек неуязвимости.',
      shortDesc: '1 раз за зал спасает от смерти (15% ОЗ + 1.0 с неуязвимости)'
    },
    tempered_armor: {
      id: 'tempered_armor',
      category: 'defense',
      icon: '🛡',
      name: 'Закалённая броня',
      desc: '+15% к макс. ОЗ и −20% урона от огня, горения и опасных зон на полу.',
      shortDesc: '+15% макс. ОЗ, −20% урона от огня, горения и зон на полу'
    },
    duelist_blood: {
      id: 'duelist_blood',
      category: 'defense',
      icon: '✧',
      name: 'Кровь дуэлянта',
      desc: 'Идеальное парирование или идеальный блок восстанавливает 8% макс. ОЗ (КД 1.8 сек).',
      shortDesc: 'Парирование / идеальный блок лечит 8% макс. ОЗ (КД 1.8 с)'
    },
    ash_carapace: {
      id: 'ash_carapace',
      category: 'defense',
      icon: '⬡',
      name: 'Пепельный панцирь',
      desc: '+30 к макс. ОЗ и −18% входящего урона от стрел, огненных шаров и других дальних снарядов.',
      shortDesc: '+30 макс. ОЗ и −18% урона от дальних атак и снарядов'
    },
    citadel_fortitude: {
      id: 'citadel_fortitude',
      category: 'defense',
      icon: '♜',
      name: 'Стойкость цитадели',
      desc: '+18% к макс. ОЗ и −30% длительности оглушения и сбития блока (стаггера).',
      shortDesc: '+18% макс. ОЗ и −30% длительности оглушения/стаггера'
    },

    // ── ТАКТИКА / СТАМИНА (6) ────────────────────────────────────────────────
    wind_lightness: {
      id: 'wind_lightness',
      category: 'tactics',
      icon: '»',
      name: 'Лёгкость ветра',
      desc: 'Перекат тратит на 25% меньше выносливости, скорость восстановления выносливости +15%.',
      shortDesc: '−25% вын. на перекат, +15% реген выносливости'
    },
    master_focus: {
      id: 'master_focus',
      category: 'tactics',
      icon: '◈',
      name: 'Фокус мастера',
      desc: 'Перезарядка умений (E и спецатак класса) быстрее на 20%.',
      shortDesc: '−20% перезарядки умений'
    },
    tireless_steel: {
      id: 'tireless_steel',
      category: 'tactics',
      icon: '⛨',
      name: 'Неутомимая сталь',
      desc: '+20% к макс. выносливости и на 30% быстрее выход из истощения.',
      shortDesc: '+20% макс. выносливости, −30% длительности истощения'
    },
    oath_brotherhood: {
      id: 'oath_brotherhood',
      category: 'tactics',
      icon: '❖',
      name: 'Клятва братства',
      desc: 'Рядом с живым союзником (260 px) оба получают +10% урона и +15% регена вын. (если клятва у обоих — до +15% / +22%).',
      shortDesc: 'В радиусе 260 px от союзника: +10% ур. и +15% регена вын. (до +15%/+22% у двоих)'
    },
    swift_stride: {
      id: 'swift_stride',
      category: 'tactics',
      icon: '➤',
      name: 'Стремительный шаг',
      desc: '+12% к скорости передвижения и −15% затрат выносливости на перекат.',
      shortDesc: '+12% скорости бега и −15% стоимости переката'
    },
    forge_breath: {
      id: 'forge_breath',
      category: 'tactics',
      icon: '☼',
      name: 'Дыхание кузни',
      desc: '+20% к скорости восстановления выносливости и −12% перезарядки всех умений (E и ПКМ).',
      shortDesc: '+20% регена выносливости и −12% КД всех умений'
    }
  };

  const ORDER = Object.keys(BLESSINGS);

  window.AltarCatalog = {
    CATEGORIES,
    BLESSINGS,
    ORDER,
    getBlessing(id) {
      return BLESSINGS[id] || null;
    },
    getCategory(catId) {
      return CATEGORIES[catId] || CATEGORIES.attack;
    }
  };
})();

// ============================================================================
// СОСТОЯНИЕ АЛТАРЯ (АВТОРИТЕТНЫЙ ХОСТ + СИНХРОНИЗАЦИЯ В СНАПШОТЕ)
// ============================================================================
const ALTAR_COOP_TIMEOUT = 30;
const ALTAR_BROTHERHOOD_RADIUS = 260;
const ALTAR_ASH_SPARK_HIT_CD = 0.18;
const ALTAR_DUELIST_BLOOD_CD = 1.8;

let altarState = {
  open: false,
  wave: 0,
  timeLeft: ALTAR_COOP_TIMEOUT,
  maxTime: ALTAR_COOP_TIMEOUT,
  offersByPlayer: {},
  chosenByPlayer: {}
};

// Локальный ключ последнего рендера модалки, чтобы не перерисовывать DOM 60 раз в секунду
let _lastAltarRenderKey = '';
let _lastAltarOffersKey = '';
let _lastHudBlessingsKey = '';
let _guestPendingPickId = null;

function resetAltarState() {
  altarState = {
    open: false,
    wave: 0,
    timeLeft: ALTAR_COOP_TIMEOUT,
    maxTime: ALTAR_COOP_TIMEOUT,
    offersByPlayer: {},
    chosenByPlayer: {}
  };
  _lastAltarRenderKey = '';
  _lastAltarOffersKey = '';
  _guestPendingPickId = null;
  closeAltarModalUi();
}

function isAltarModalOpen() {
  return !!(altarState && altarState.open);
}

// ============================================================================
// ХЕЛПЕРЫ ПРОВЕРКИ И РАСЧЁТА БОНУСОВ БЛАГОСЛОВЕНИЙ
// ============================================================================
function resolvePlayerEntity(actorOrProxy) {
  if (!actorOrProxy) return null;
  if (actorOrProxy.isPlayer && Array.isArray(actorOrProxy.blessings)) return actorOrProxy;
  if (actorOrProxy.isPlayer && actorOrProxy.id && Array.isArray(players)) {
    return players.find((pl) => pl.id === actorOrProxy.id) || null;
  }
  return null;
}

function hasAltarBlessing(playerOrProxy, blessingId) {
  const p = resolvePlayerEntity(playerOrProxy);
  if (!p || !Array.isArray(p.blessings)) return false;
  return p.blessings.includes(blessingId);
}

function isHeroWithBlockOrParry(heroClass) {
  const hero = window.HeroCatalog.getHero(heroClass || 'knight');
  return (
    hero.id !== 'archer' &&
    hero.id !== 'mage' &&
    hero.offhandKind !== 'volley' &&
    hero.offhandKind !== 'magma_wall' &&
    hero.offhandKind !== 'gojo_red' &&
    hero.offhandKind !== 'maho_dash' &&
    hero.offhandKind !== 'sukuna_fuga' &&
    hero.offhandKind !== 'itadori_blood' &&
    hero.offhandKind !== 'toji_swap' &&
    hero.offhandKind !== 'mahito_domain' &&
    hero.offhandKind !== 'kashimo_bolt' &&
    hero.offhandKind !== 'hakari_stance' &&
    hero.offhandKind !== 'yuta_rika' &&
    hero.offhandKind !== 'geto_summon' &&
    hero.offhandKind !== 'waxidd_mines' &&
    hero.offhandKind !== 'grav_focus'
  );
}

function isBossOrMiniBossTarget(target) {
  if (!target || target.isPlayer) return false;
  return !!(
    target.isBoss ||
    target.archetype === 'miniboss_necro' ||
    target.archetype === 'miniboss_paladin' ||
    target.archetype === 'boss_knight' ||
    target.archetype === 'bone_golem'
  );
}

// Возвращает уровень ауры Клятвы братства: 0 (нет), 1 (1 носитель рядом), 2 (кап: клятва у обоих)
function getBrotherhoodAuraLevel(playerOrProxy) {
  if (gameMode !== 'coop') return 0;
  const p = resolvePlayerEntity(playerOrProxy);
  if (!p || p.state === 'dead') return 0;
  const selfHas = hasAltarBlessing(p, 'oath_brotherhood');
  let level = 0;
  for (const ally of players) {
    if (ally.id === p.id || ally.state === 'dead') continue;
    if (dist(p.x, p.y, ally.x, ally.y) <= ALTAR_BROTHERHOOD_RADIUS) {
      const allyHas = hasAltarBlessing(ally, 'oath_brotherhood');
      if (selfHas && allyHas) return 2;
      if (selfHas || allyHas) level = 1;
    }
  }
  return level;
}

function hasBrotherhoodAura(playerOrProxy) {
  return getBrotherhoodAuraLevel(playerOrProxy) > 0;
}

function applyAltarAttackModifiers(attackerOrProxy, defender, baseDmg, options = {}) {
  const base = Number(baseDmg);
  if (!Number.isFinite(base) || base <= 0) return 0;
  const p = resolvePlayerEntity(attackerOrProxy);
  if (!p) return base;

  let mult = 1.0;

  // 1. Убийца титанов: +20% урона по мини-боссам, Костяному Голему и Колоссу
  if (hasAltarBlessing(p, 'titan_slayer') && isBossOrMiniBossTarget(defender)) {
    mult *= 1.2;
  }

  // 2. Клеймо палача: +25% урона по врагам с HP ниже 35%
  if (
    hasAltarBlessing(p, 'executioner_mark') &&
    defender &&
    !defender.isPlayer &&
    defender.maxHp > 0 &&
    defender.hp / defender.maxHp < 0.35
  ) {
    mult *= 1.25;
  }

  // 2б. Жажда крови: +18% урона по раненым врагам с HP ниже 50%
  if (
    hasAltarBlessing(p, 'bloodlust') &&
    defender &&
    !defender.isPlayer &&
    defender.maxHp > 0 &&
    defender.hp / defender.maxHp < 0.5
  ) {
    mult *= 1.18;
  }

  // 2в. Сокрушительный натиск: +16% урона по щитам и +12% урона тяжёлых/заряженных/спецатак
  if (hasAltarBlessing(p, 'crushing_assault')) {
    if (options.isShieldHit) {
      mult *= 1.16;
    }
    if (options.isHeavyOrSkill) {
      mult *= 1.12;
    }
  }

  // 4. Шаг хищника: в течение 2 сек после переката следующая успешная атака (или выпущенный снаряд) +25% урона
  if (!options.skipPredator && hasAltarBlessing(p, 'predator_step')) {
    const rollSeq = p.predatorRollSeq || 0;
    const alreadyConsumed = rollSeq > 0 && p.predatorConsumedRollSeq === rollSeq;
    const armedByShot = !!(options.predatorRollSeq && options.predatorRollSeq === rollSeq && !alreadyConsumed);
    const armedByTimer = (p.predatorStepTimer || 0) > 0 && !alreadyConsumed;
    if (armedByShot || armedByTimer) {
      mult *= 1.25;
      if (options.consumePredator !== false) {
        p.predatorStepTimer = 0;
        if (rollSeq > 0) p.predatorConsumedRollSeq = rollSeq;
        if (defender) {
          emitParticles(defender.x, defender.y, '#ff7c52', 7, 50, 145, 0.16, 0.32, 2.5);
          emitText(defender.x, defender.y - 54, 'ШАГ ХИЩНИКА +25%!', '#ff9b6a', 0.9);
        }
      }
    }
  }

  // 12. Клятва братства: +10% урона (или кап +15%, если клятва у обоих) рядом с живым союзником (260 px)
  const broLevel = getBrotherhoodAuraLevel(p);
  if (broLevel >= 2) {
    mult *= 1.15;
  } else if (broLevel === 1) {
    mult *= 1.1;
  }

  // Мягкий кап суммарного множителя урона от Алтаря (чтобы 2 Алтаря не ломали боссов ваншотами)
  mult = Math.min(mult, 1.45);
  if (mult === 1.0) return base;
  return Math.max(1, Math.round(base * mult));
}

function onAltarSuccessfulHit(attackerOrProxy, defender) {
  const p = resolvePlayerEntity(attackerOrProxy);
  if (!p || !defender || defender.state === 'dead') return;
  if (isBossTransitionInvuln(defender) || defender.necroShieldInvuln || defender.colossusIntangible) return;

  // 3. Искра пепла: каждая 3-я успешная атака поджигает цель и наносит +6 огн. урона (+12 по горящей цели)
  if (hasAltarBlessing(p, 'ash_spark')) {
    // Микро-КД 0.18 с не даёт залпу из 3 стрел или одному взмаху накрутить счётчик трижды за раз
    if (gameTime - (p.altarSparkLastHitTime || -99) < ALTAR_ASH_SPARK_HIT_CD) return;
    p.altarSparkLastHitTime = gameTime;

    p.altarHitCount = (p.altarHitCount || 0) + 1;
    if (p.altarHitCount >= 3) {
      p.altarHitCount = 0;
      const alreadyBurning = (defender.burnTimer || 0) > 0;
      const sparkDmg = alreadyBurning ? 12 : 6;
      applyBurn(defender, p, 2.7);
      if (alreadyBurning) {
        emitFireRing(defender.x, defender.y, 44, 0.22);
        emitParticles(defender.x, defender.y, '#ff6a24', 11, 35, 140, 0.18, 0.38, 3.0);
        emitParticles(defender.x, defender.y, '#ffd27d', 4, 25, 100, 0.14, 0.28, 2.1);
      } else {
        emitParticles(defender.x, defender.y, '#ff8533', 8, 30, 125, 0.16, 0.34, 2.6);
      }
      if (!isDevGodModeFor(defender)) {
        if (typeof tryApplyBossDamage === 'function' && tryApplyBossDamage(defender, sparkDmg, p)) {
          // Урон по боссу обработан единым роутером
        } else {
          const prevHp = defender.hp;
          defender.hp = Math.max(0, defender.hp - sparkDmg);
          recordPlayerDamage(p, defender, prevHp - defender.hp);
          defender.hurtFlash = Math.max(defender.hurtFlash || 0, 0.16);
          if (defender.hp <= 0) handleEntityDeath(defender, p);
        }
        emitText(
          defender.x,
          defender.y - 52,
          alreadyBurning ? `-${sparkDmg} ВСПЫШКА ПЕПЛА!` : `-${sparkDmg} ИСКРА`,
          alreadyBurning ? '#ffaa52' : '#ff9442',
          alreadyBurning ? 0.94 : 0.84
        );
      }
    }
  }
}

function mitigateAltarHazardDamage(target, dmg) {
  const base = Number(dmg);
  if (!Number.isFinite(base) || base <= 0) return 0;
  if (!target || !target.isPlayer) return base;
  if (!hasAltarBlessing(target, 'tempered_armor')) return base;
  // Деликатный визуальный отклик брони (не чаще раза в 1.1 с, чтобы не засорять экран при тиках горения)
  if (gameTime - (target._temperedVfxTime || -99) >= 1.1) {
    target._temperedVfxTime = gameTime;
    emitParticles(target.x, target.y, '#e6bf6e', 4, 20, 75, 0.14, 0.28, 2.2);
    emitText(target.x, target.y - 44, 'БРОНЯ −20%', '#e6c782', 0.76);
  }
  // −20% урона от огня, горения и опасных зон на полу (для тика 2 снижаем до 1)
  if (base <= 2) return 1;
  return Math.max(1, Math.round(base * 0.8));
}

function triggerDuelistBloodHeal(player) {
  if (!player || !player.isPlayer || player.state === 'dead') return;
  if (!hasAltarBlessing(player, 'duelist_blood')) return;
  if (player.hp <= 0 || player.hp >= player.maxHp) return;
  // Внутренний КД 1.8 с защищает от спам-отхила серией быстрых ударов в блок
  if (gameTime - (player.duelistBloodLastTime || -99) < ALTAR_DUELIST_BLOOD_CD) return;
  const heal = Math.min(player.maxHp - player.hp, Math.max(1, Math.round(player.maxHp * 0.08)));
  if (heal <= 0) return;
  player.duelistBloodLastTime = gameTime;
  player.hp += heal;
  emitText(player.x, player.y - 48, `+${heal} ОЗ • ДУЭЛЯНТ`, '#7ee2a4', 0.88);
  emitParticles(player.x, player.y, '#6fd997', 7, 20, 88, 0.18, 0.38, 2.6);
  emitParticles(player.x, player.y, '#f2d07e', 3, 18, 72, 0.16, 0.32, 2.1);
}

function tryTriggerSecondWind(victim) {
  if (!victim || !victim.isPlayer) return false;
  if (!hasAltarBlessing(victim, 'second_wind')) return false;
  if (victim.secondWindUsedThisRoom) return false;

  victim.secondWindUsedThisRoom = true;
  victim.hp = Math.max(1, Math.round(victim.maxHp * 0.15));
  victim.invulnTimer = Math.max(victim.invulnTimer || 0, 1.0);
  victim.hurtFlash = 0.35;
  victim.blocking = false;
  if (victim.state === 'stagger' || victim.state === 'drinking') {
    victim.state = 'idle';
    victim.stateTimer = 0;
  }

  emitSfx('parry');
  emitSfx('potion');
  emitShake(5.5, 0.22);
  emitFireRing(victim.x, victim.y, 76, 0.32);
  emitParticles(victim.x, victim.y, '#ffd86b', 16, 40, 175, 0.24, 0.56, 3.4);
  emitParticles(victim.x, victim.y, '#fff3cc', 6, 30, 130, 0.18, 0.4, 2.2);
  emitText(victim.x, victim.y - 46, 'ВТОРОЕ ДЫХАНИЕ!', '#ffe07a', 1.18);
  emitLog(`${victim.name} спасается от гибели благодаря «Второму дыханию»!`, 'gold');
  return true;
}

function getAltarDodgeCost(p, baseCost) {
  const base = Number(baseCost);
  if (!Number.isFinite(base) || base <= 0) return 0;
  if (!p || !p.isPlayer) return base;
  let mult = 1.0;
  if (hasAltarBlessing(p, 'wind_lightness')) mult *= 0.75;
  if (hasAltarBlessing(p, 'swift_stride')) mult *= 0.85;
  if (mult === 1.0) return base;
  return Math.max(1, Math.round(base * mult));
}

function getAltarStaminaRegenMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  let mult = 1.0;
  if (hasAltarBlessing(p, 'wind_lightness')) mult *= 1.15;
  if (hasAltarBlessing(p, 'forge_breath')) mult *= 1.2;
  const broLevel = getBrotherhoodAuraLevel(p);
  if (broLevel >= 2) mult *= 1.22;
  else if (broLevel === 1) mult *= 1.15;
  return mult;
}

function getAltarCooldownMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  let mult = 1.0;
  if (hasAltarBlessing(p, 'master_focus')) mult *= 0.8;
  if (hasAltarBlessing(p, 'forge_breath')) mult *= 0.88;
  return mult;
}

function getAltarMaxStaminaMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  return hasAltarBlessing(p, 'tireless_steel') ? 1.2 : 1.0;
}

function getAltarExhaustDecayRate(p) {
  if (!p || !p.isPlayer) return 1.0;
  // На 30% быстрее выход из истощения (длительность ×0.7)
  return hasAltarBlessing(p, 'tireless_steel') ? 1 / 0.7 : 1.0;
}

function getAltarMoveSpeedMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  return hasAltarBlessing(p, 'swift_stride') ? 1.12 : 1.0;
}

function getAltarStaggerDecayRate(p) {
  if (!p || !p.isPlayer) return 1.0;
  // −30% длительности оглушения/стаггера (таймер идёт ×1.43 быстрее)
  return hasAltarBlessing(p, 'citadel_fortitude') ? 1 / 0.7 : 1.0;
}

function getAltarShieldDamageMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  return hasAltarBlessing(p, 'crushing_assault') ? 1.16 : 1.0;
}

function mitigateAltarRangedDamage(target, dmg) {
  const base = Number(dmg);
  if (!Number.isFinite(base) || base <= 0) return 0;
  if (!target || !target.isPlayer) return base;
  if (!hasAltarBlessing(target, 'ash_carapace')) return base;
  return Math.max(1, Math.round(base * 0.82));
}

// ============================================================================
// ГЕНЕРАЦИЯ КАРТОЧЕК И ПРИМЕНЕНИЕ БЛАГОСЛОВЕНИЙ НА ХОСТЕ
// ============================================================================
function isBlessingEligibleForPlayer(p, blessing) {
  if (!p || !blessing) return false;
  if (Array.isArray(p.blessings) && p.blessings.includes(blessing.id)) return false;
  if (blessing.id === 'duelist_blood' && !isHeroWithBlockOrParry(p.heroClass)) return false;
  if (blessing.id === 'oath_brotherhood' && !(gameMode === 'coop' && players.length >= 2)) return false;
  return true;
}

function generateAltarOffersForPlayer(p) {
  const catOrder = ['attack', 'defense', 'tactics'];
  const picked = [];

  for (const catId of catOrder) {
    const pool = window.AltarCatalog.ORDER
      .map((id) => window.AltarCatalog.getBlessing(id))
      .filter((b) => b && b.category === catId && isBlessingEligibleForPlayer(p, b));

    if (pool.length > 0) {
      const choice = pool[Math.floor(Math.random() * pool.length)];
      picked.push(choice.id);
    }
  }

  // Резерв для очень долгих забегов (если в одной из категорий всё уже взято — добираем из оставшихся)
  if (picked.length < 3) {
    const fallbackPool = window.AltarCatalog.ORDER
      .map((id) => window.AltarCatalog.getBlessing(id))
      .filter((b) => b && !picked.includes(b.id) && isBlessingEligibleForPlayer(p, b));
    while (picked.length < 3 && fallbackPool.length > 0) {
      const idx = Math.floor(Math.random() * fallbackPool.length);
      picked.push(fallbackPool.splice(idx, 1)[0].id);
    }
  }

  return picked;
}

function applyBlessingToPlayer(p, blessingId) {
  const b = window.AltarCatalog.getBlessing(blessingId);
  if (!p || !b) return;
  if (!Array.isArray(p.blessings)) p.blessings = [];
  if (p.blessings.includes(blessingId)) return;
  p.blessings.push(blessingId);

  // Мгновенные эффекты при получении
  if (blessingId === 'full_flask') {
    p.maxPotions = (p.maxPotions || 5) + 1;
    p.potions = Math.min(p.maxPotions, (p.potions || 0) + 1);
    emitSfx('potion');
    emitParticles(p.x, p.y, '#f5c96e', 6, 20, 95, 0.2, 0.45, 2.6);
    if (p.state !== 'dead') {
      const healAmt = Math.max(1, Math.round(p.maxHp * 0.5));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      emitText(p.x, p.y - 54, `+${healAmt} ОЗ • +1 ФЛЯГА`, '#f5d47a', 1.1);
    }
  } else if (blessingId === 'tempered_armor') {
    const hpGain = Math.max(1, Math.round(p.maxHp * 0.15));
    p.maxHp += hpGain;
    if (p.state !== 'dead') {
      p.hp = Math.min(p.maxHp, p.hp + hpGain);
    }
    emitFireRing(p.x, p.y, 52, 0.26);
    emitParticles(p.x, p.y, '#d8c28c', 6, 25, 110, 0.18, 0.4, 2.5);
    emitText(p.x, p.y - 54, `+${hpGain} МАКС. ОЗ`, '#f5d47a', 1.08);
  } else if (blessingId === 'ash_carapace') {
    const hpGain = 30;
    p.maxHp += hpGain;
    if (p.state !== 'dead') {
      p.hp = Math.min(p.maxHp, p.hp + hpGain);
    }
    emitParticles(p.x, p.y, '#c8b89a', 8, 22, 100, 0.18, 0.38, 2.5);
    emitText(p.x, p.y - 54, `+${hpGain} МАКС. ОЗ • ПАНЦИРЬ`, '#f5d47a', 1.08);
  } else if (blessingId === 'citadel_fortitude') {
    const hpGain = Math.max(1, Math.round(p.maxHp * 0.18));
    p.maxHp += hpGain;
    if (p.state !== 'dead') {
      p.hp = Math.min(p.maxHp, p.hp + hpGain);
    }
    emitFireRing(p.x, p.y, 52, 0.26);
    emitParticles(p.x, p.y, '#e6c478', 8, 24, 110, 0.18, 0.4, 2.6);
    emitText(p.x, p.y - 54, `+${hpGain} МАКС. ОЗ • СТОЙКОСТЬ`, '#f5d47a', 1.08);
  } else if (blessingId === 'tireless_steel') {
    const stamGain = Math.max(1, Math.round(p.maxStamina * 0.2));
    p.maxStamina += stamGain;
    p.stamina = Math.min(p.maxStamina, p.stamina + stamGain);
    emitText(p.x, p.y - 54, `+${stamGain} МАКС. ВЫН.`, '#6de5d8', 1.08);
  } else if (blessingId === 'second_wind') {
    p.secondWindUsedThisRoom = false;
  }

  const cat = window.AltarCatalog.getCategory(b.category);
  emitSfx('parry');
  emitParticles(p.x, p.y, cat.color, 14, 30, 145, 0.22, 0.5, 3.2);
  emitText(p.x, p.y - 34, `АЛТАРЬ: ${b.name.toUpperCase()}`, cat.color, 1.05);
  emitLog(`${p.name} принимает благословение Алтаря: «${b.name}».`, 'gold');
}

function openAltarForCycle() {
  if (net.isGuest()) return false;
  if (gameMode !== 'solo' && gameMode !== 'coop') return false;

  const offersByPlayer = {};
  let anyOffers = false;
  for (const p of players) {
    const offers = generateAltarOffersForPlayer(p);
    offersByPlayer[p.id] = offers;
    if (offers.length > 0) anyOffers = true;
  }

  // Если все игроки уже собрали абсолютно все доступные благословения — сразу переходим дальше
  if (!anyOffers) {
    return false;
  }

  altarState = {
    open: true,
    wave: waveNumber,
    timeLeft: ALTAR_COOP_TIMEOUT,
    maxTime: ALTAR_COOP_TIMEOUT,
    offersByPlayer,
    chosenByPlayer: {}
  };
  _lastAltarRenderKey = '';
  _lastAltarOffersKey = '';
  _guestPendingPickId = null;

  // Если у кого-то из игроков не осталось доступных карточек — сразу помечаем как готового
  for (const p of players) {
    if (!offersByPlayer[p.id] || offersByPlayer[p.id].length === 0) {
      altarState.chosenByPlayer[p.id] = '__none__';
    }
  }

  emitSfx('victory');
  emitLog(`Алтарь усилений пробудился! Выберите одно из 3 благословений перед ${waveNumber + 1}-м залом.`, 'gold');
  syncAltarModalUi();
  if (net.isHost()) sendSnapshot();
  return true;
}

function checkAltarCompletionOnHost() {
  if (net.isGuest() || !altarState.open) return;
  const allChosen = players.every((p) => !!altarState.chosenByPlayer[p.id]);
  if (allChosen) {
    resetAltarState();
    advanceToNextRoom();
  } else {
    syncAltarModalUi();
    if (net.isHost()) sendSnapshot();
  }
}

function handleAltarPickOnHost(playerId, blessingId) {
  if (net.isGuest() || !altarState.open) return;
  const p = players.find((pl) => pl.id === playerId);
  if (!p) return;
  if (altarState.chosenByPlayer[playerId]) return;

  const offers = altarState.offersByPlayer[playerId] || [];
  if (!offers.includes(blessingId)) return;

  altarState.chosenByPlayer[playerId] = blessingId;
  applyBlessingToPlayer(p, blessingId);
  checkAltarCompletionOnHost();
}

function updateAltarTimer(dt) {
  if (net.isGuest() || !altarState.open) return;
  // В соло-режиме таймера нет — игра на паузе до выбора игрока
  if (gameMode !== 'coop') return;

  altarState.timeLeft = Math.max(0, altarState.timeLeft - dt);
  syncAltarModalUi();

  if (altarState.timeLeft <= 0) {
    for (const p of players) {
      if (altarState.chosenByPlayer[p.id]) continue;
      const offers = altarState.offersByPlayer[p.id] || [];
      if (offers.length > 0) {
        const randomId = offers[Math.floor(Math.random() * offers.length)];
        altarState.chosenByPlayer[p.id] = randomId;
        applyBlessingToPlayer(p, randomId);
        emitLog(`Время вышло: ${p.name} автоматически получает случайное благословение.`, 'steel');
      } else {
        altarState.chosenByPlayer[p.id] = '__none__';
      }
    }
    checkAltarCompletionOnHost();
  }
}

function submitLocalAltarPick(blessingId) {
  if (!altarState.open) return;
  const myId = getMyPlayerId();
  if (altarState.chosenByPlayer[myId]) return;
  const offers = altarState.offersByPlayer[myId] || [];
  if (!offers.includes(blessingId)) return;

  if (net.isGuest()) {
    if (_guestPendingPickId) return;
    _guestPendingPickId = blessingId;
    net.send({ t: 'altar_pick', bid: blessingId });
    syncAltarModalUi();
  } else {
    handleAltarPickOnHost(myId, blessingId);
  }
}

function selectAltarCardByIndex(idx) {
  if (!altarState.open) return;
  const myId = getMyPlayerId();
  if (altarState.chosenByPlayer[myId]) return;
  const offers = altarState.offersByPlayer[myId] || [];
  if (idx >= 0 && idx < offers.length) {
    submitLocalAltarPick(offers[idx]);
  }
}

// ============================================================================
// UI МОДАЛКИ АЛТАРЯ И БЕЙДЖИ БЛАГОСЛОВЕНИЙ В HUD
// ============================================================================
function closeAltarModalUi() {
  if (ui.altarModal) {
    ui.altarModal.classList.add('hidden');
  }
  _lastAltarRenderKey = '';
  _lastAltarOffersKey = '';
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function syncAltarModalUi() {
  if (!ui.altarModal || !ui.altarCardsGrid) return;
  if (!altarState.open) {
    closeAltarModalUi();
    return;
  }

  ui.altarModal.classList.remove('hidden');

  const myId = getMyPlayerId();
  const offers = altarState.offersByPlayer[myId] || [];
  const chosenId = altarState.chosenByPlayer[myId] || _guestPendingPickId || '';
  const totalCount = Math.max(1, players.length);
  const chosenCount = players.filter((p) => !!altarState.chosenByPlayer[p.id]).length;
  const timeSec = Math.max(0, Math.ceil(altarState.timeLeft || 0));

  if (ui.altarTimer) {
    if (gameMode === 'coop') {
      ui.altarTimer.classList.remove('hidden');
      ui.altarTimer.textContent = `Осталось: ${timeSec} с`;
      ui.altarTimer.classList.toggle('urgent', timeSec <= 8);
    } else {
      ui.altarTimer.classList.add('hidden');
    }
  }

  if (ui.altarStatus) {
    if (chosenId) {
      ui.altarStatus.classList.remove('hidden');
      ui.altarStatus.textContent =
        gameMode === 'coop'
          ? `Ожидание союзников... (${chosenCount}/${totalCount})`
          : 'Благословение принято...';
    } else if (gameMode === 'coop') {
      ui.altarStatus.classList.remove('hidden');
      ui.altarStatus.textContent = `Выберите благословение • Готово игроков: ${chosenCount}/${totalCount}`;
    } else {
      ui.altarStatus.classList.add('hidden');
    }
  }

  const offersKey = `${altarState.wave}|${myId}|${offers.join(',')}`;
  const renderKey = `${offersKey}|${chosenId}`;
  if (renderKey === _lastAltarRenderKey) return;
  _lastAltarRenderKey = renderKey;

  // Если набор карточек тот же (поменялся только выбранный дар) — обновляем классы без пересборки DOM,
  // чтобы каскадная анимация появления не перезапускалась и переход в selected/dimmed был плавным.
  if (offersKey === _lastAltarOffersKey && ui.altarCardsGrid.children.length === offers.length) {
    for (const btn of ui.altarCardsGrid.querySelectorAll('.altar-choice-card')) {
      const bid = btn.dataset.blessing;
      const isSelected = chosenId === bid;
      const isDimmed = !!chosenId && !isSelected;
      btn.classList.toggle('selected', isSelected);
      btn.classList.toggle('dimmed', isDimmed);
      btn.disabled = !!chosenId;
      const cta = btn.querySelector('.altar-card-cta');
      if (cta) {
        cta.textContent = isSelected ? '✓ ВЫБРАНО' : 'ПРИНЯТЬ ДАР';
      }
    }
    return;
  }

  _lastAltarOffersKey = offersKey;

  ui.altarCardsGrid.innerHTML = offers
    .map((bid, idx) => {
      const b = window.AltarCatalog.getBlessing(bid);
      if (!b) return '';
      const cat = window.AltarCatalog.getCategory(b.category);
      const isSelected = chosenId === b.id;
      const isDimmed = !!chosenId && !isSelected;
      return `
        <button
          type="button"
          class="altar-choice-card cat-${b.category} ${isSelected ? 'selected' : ''} ${isDimmed ? 'dimmed' : ''}"
          data-blessing="${b.id}"
          ${chosenId ? 'disabled' : ''}
        >
          <div class="altar-card-top">
            <span class="altar-cat-pill">${cat.label}</span>
            <span class="altar-key-hint" aria-label="Клавиша ${idx + 1}">[${idx + 1}]</span>
          </div>
          <div class="altar-card-icon" aria-hidden="true">${b.icon}</div>
          <h3 class="altar-card-name">${b.name}</h3>
          <p class="altar-card-desc">${b.desc}</p>
          <div class="altar-card-cta">${isSelected ? '✓ ВЫБРАНО' : 'ПРИНЯТЬ ДАР'}</div>
        </button>
      `;
    })
    .join('');

  for (const btn of ui.altarCardsGrid.querySelectorAll('.altar-choice-card')) {
    btn.addEventListener('click', () => {
      submitLocalAltarPick(btn.dataset.blessing);
    });
  }
}

function renderHudBlessings(me) {
  if (!ui.blessingsBar) return;
  const list = me && Array.isArray(me.blessings) ? me.blessings : [];
  if (list.length === 0) {
    if (_lastHudBlessingsKey !== '') {
      _lastHudBlessingsKey = '';
      ui.blessingsBar.innerHTML = '';
      ui.blessingsBar.classList.add('hidden');
    }
    return;
  }

  const swUsed = me.secondWindUsedThisRoom ? '1' : '0';
  const predActive = (me.predatorStepTimer || 0) > 0 ? '1' : '0';
  const broLvl = getBrotherhoodAuraLevel(me);
  const nextKey = `${list.join(',')}|${swUsed}|${predActive}|${broLvl}`;
  if (nextKey === _lastHudBlessingsKey) return;
  _lastHudBlessingsKey = nextKey;

  ui.blessingsBar.classList.remove('hidden');
  ui.blessingsBar.innerHTML = list
    .map((bid) => {
      const b = window.AltarCatalog.getBlessing(bid);
      if (!b) return '';
      let extraClass = '';
      let statusNote = '';
      let stateTag = '';
      if (bid === 'second_wind') {
        extraClass = me.secondWindUsedThisRoom ? 'spent' : 'ready';
        statusNote = me.secondWindUsedThisRoom ? ' — израсходовано в этом зале' : ' — готово к срабатыванию';
        if (me.secondWindUsedThisRoom) {
          stateTag = '<span class="blessing-badge-tag spent-tag">ИСЧ.</span>';
        }
      } else if (bid === 'predator_step' && (me.predatorStepTimer || 0) > 0) {
        extraClass = 'active-proc';
        statusNote = ' — АКТИВНО: +25% к следующей атаке';
        stateTag = '<span class="blessing-badge-dot" aria-hidden="true"></span>';
      } else if (bid === 'oath_brotherhood' && broLvl > 0) {
        extraClass = 'active-proc';
        statusNote = broLvl >= 2 ? ' — АКТИВНО ×2: +15% ур., +22% реген вын.' : ' — АКТИВНО: +10% ур., +15% реген вын.';
        stateTag =
          broLvl >= 2
            ? '<span class="blessing-badge-tag aura-tag">×2</span>'
            : '<span class="blessing-badge-dot" aria-hidden="true"></span>';
      }
      const tooltip = escapeHtmlAttr(`${b.name}: ${b.desc}${statusNote}`);
      return `
        <span class="blessing-badge cat-${b.category} ${extraClass}" data-tooltip="${tooltip}" aria-label="${tooltip}" tabindex="0">
          <span class="blessing-badge-icon" aria-hidden="true">${b.icon}</span>
          <span class="blessing-badge-name">${b.name}</span>
          ${stateTag}
        </span>
      `;
    })
    .join('');
}
