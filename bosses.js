(() => {
  'use strict';

  // ============================================================================
  // МОДУЛЬ БОССА: ЖЕЛЕЗНЫЙ КОЛОСС (ФАЗА I И ФАЗА II)
  // ============================================================================
  const COLOSSUS = {
    phase2HpRatio: 0.3,
    phase2HealRatio: 0.6,

    // Переход во 2-ю фазу: меч в землю + круговая ударная волна
    phase2Windup: 1.25,
    phase2Radius: 215,
    phase2DmgMin: 24,
    phase2DmgMax: 66,
    phase2ChipRatio: 0.28, // часть урона проходит сквозь блок

    // Быстрая атака (парируется)
    quickWindup: 0.34,
    quickDamage: 34,
    quickReach: 108,
    quickArc: 1.65,
    quickStamina: 20,

    // Тяжёлая атака (парируется)
    heavyWindup: 0.76,
    heavyDamage: 66,
    heavyReach: 118,
    heavyArc: 2.05,
    heavyStamina: 38,

    // Раскрутка мечом 360° (НЕ парируется, блокируется с частичным уроном)
    spinWindup: 0.58,
    spinActive: 0.44,
    spinDamage: 44,
    spinReach: 122,
    spinStamina: 36,
    spinChipRatio: 0.24,

    // Фаза II — Арбалет (заранее заряжается, затем быстрый выстрел)
    crossbowLoadDuration: 0.85,
    crossbowFireWindup: 0.24,
    crossbowBoltSpeed: 920,
    crossbowBoltDamage: 34,
    crossbowBoltRadius: 6,
    crossbowCooldown: 4.5,

    // Фаза II — Удар мечом об землю + разлом земли (НЕ парируется, блокируется с частичным уроном, ломает преграды)
    slamWindup: 0.64,
    slamDamage: 44,
    slamRange: 360,
    slamWidth: 78,
    slamSpeed: 540,
    slamKnockback: 185,
    slamStamina: 30,
    slamCooldown: 4.0,
    slamChipRatio: 0.25,

    // Новая многофазная структура Железного Колосса → Демон Пепла → Красный Демон
    stage2HpRatio: 0.5, // 50% ХП: красная броня, жёлтый меч +20%, парализующий арбалет, огненное кольцо после раскрутки
    stage2TransDur: 2.4, // Короткий неуязвимый переход в бою (игрок может свободно двигаться!)
    spinFireRingDuration: 3.0,
    spinFireRingRadius: 118,

    // Фазы I–II: тактический фронтальный щит и боковое уклонение (против расстрела с дистанции)
    shieldCooldown: 9.5,
    shieldStartCooldown: 3.5,
    shieldDuration: 2.2,
    shieldArcHalf: 1.31, // ±75° от направления взгляда
    shieldDmgMult: 0.2, // -80% урона спереди
    shieldRangedWindow: 3.5,
    shieldRangedHitsTrigger: 2,
    shieldTriggerDist: 240,
    dodgeCooldown: 8.0,
    dodgeStartCooldown: 3.5,
    dodgeTelegraph: 0.18,
    dodgeDuration: 0.32,
    dodgeDistance: 125,
    dodgeTriggerDist: 190,
    defenseGlobalGap: 2.5,

    // Перерождение в Демона (после 0% ХП обычного Колосса)
    demonCutsceneDur: 13.0,
    demonBaseHpSolo: 480,
    totemThresholds: [0.75, 0.5], // 4 тотема на 75% и 50% ХП (+ 6 на 30% ХП, дальше больше не спавнятся!)
    totemHitsRequired: 3,
    totemBlastRadius: 88,
    totemBlastDelay: 0.62, // Читаемая вспышка — успеваешь уйти кувырком!
    totemBlastDamage: 34,
    blackFlashDuration: 2.2,

    // Этап 30% ХП в Демоне: 6 тотемов + 15 хаотичных чёрных шипов -> 2 Чёртика -> парные мечи
    stage4HpRatio: 0.3,
    spikeStormCount: 15,
    spikeRadius: 56,
    spikeDelay: 0.95,
    spikeDamage: 26,
    targetedSpikeCooldown: 3.2,
    dualComboGap: 0.38, // Читаемая пауза между 1-м и 2-м взмахом парных мечей

    // Этап 10% ХП: Большой Красный Демон + 20с Гастер-бластеров (1 → 6 черепов) -> Delay-удары руками
    stage5HpRatio: 0.1,
    redDemonCutsceneDur: 10.0,
    blasterPhaseDuration: 20.0,
    blasterDamage: 32,
    blasterBeamWidth: 46,
    redDemonRadius: 44,
    redDemonDelayWindup: 1.05, // Elden Ring / Dark Souls задержка замаха!
    redDemonSlamRadius: 145,
    redDemonSlamDamage: 48
  };

  /**
   * Выбирает следующую атаку Железного Колосса с учётом фазы, дистанции,
   * прямой видимости, выносливости и состояния арбалета.
   */
  function pickColossusAttack(e, target, d, los) {
    const phase2 = (e.bossPhase || 1) >= 2;
    const attackRange = e.attackReach + 14;

    // 1. В 2-й фазе: если между боссом и героем стоит преграда (!los) — целенаправленно ломаем её разломом земли!
    if (
      phase2 &&
      !los &&
      (e.slamCooldown || 0) <= 0 &&
      d <= COLOSSUS.slamRange + 50 &&
      e.stamina >= COLOSSUS.slamStamina
    ) {
      return 'boss_slam';
    }

    // 2. В 2-й фазе: если арбалет уже заряжен — мгновенный выстрел при разрыве дистанции или лечении игрока
    if (
      phase2 &&
      e.crossbowLoaded &&
      los &&
      d >= 125 &&
      d <= 480 &&
      (d > attackRange + 15 || target.state === 'drinking' || target.state === 'recovery' || Math.random() < 0.35)
    ) {
      return 'boss_crossbow_fire';
    }

    // 3. В 2-й фазе: удар мечом об землю (разлом) на средней/дальней дистанции
    if (
      phase2 &&
      los &&
      (e.slamCooldown || 0) <= 0 &&
      d >= 95 &&
      d <= COLOSSUS.slamRange + 15 &&
      e.stamina >= COLOSSUS.slamStamina &&
      Math.random() < (d > attackRange ? 0.68 : 0.34)
    ) {
      return 'boss_slam';
    }

    // 3. В 2-й фазе: заранее зарядить арбалет, пока игрок чуть дальше ближней зоны
    if (
      phase2 &&
      !e.crossbowLoaded &&
      (e.crossbowCooldown || 0) <= 0 &&
      d >= 145 &&
      e.stamina >= 18 &&
      Math.random() < 0.42
    ) {
      return 'boss_crossbow_load';
    }

    // 4. Ближний бой: раскрутка 360°, быстрый удар, тяжёлый удар
    if (los && d <= attackRange + 8) {
      const roll = Math.random();
      const canSpin = e.stamina >= COLOSSUS.spinStamina && (e.spinCooldown || 0) <= 0;
      const canHeavy = e.stamina >= COLOSSUS.heavyStamina;
      const canQuick = e.stamina >= COLOSSUS.quickStamina;

      // Если игрок жмёт блок или находится совсем рядом — выше шанс непарируемой раскрутки
      if (canSpin && roll < (target.blocking || d < 85 ? 0.38 : 0.28)) {
        return 'boss_spin';
      }
      if (canQuick && roll < 0.64) {
        return 'boss_quick';
      }
      if (canHeavy) {
        return 'heavy';
      }
      if (canQuick) {
        return 'boss_quick';
      }
    }

    return null;
  }

  // ============================================================================
  // МИНИ-БОСС: НЕКРОМАНТ ПЕПЛА (3 ФАЗЫ + СКЕЛЕТЫ + КОСТЯНОЙ ГОЛЕМ)
  // ============================================================================
  const NECROMANCER = {
    phase2HpRatio: 0.5,
    phase3HpRatio: 0.1,

    // Фаза I: пробиваемый фиолетовый щит (масштабируется от числа игроков: 1 / 2 / 3)
    shieldTriggerDamage: 70,
    shieldTriggerByPlayers: [70, 115, 155],
    shieldHp: 50,
    shieldHpByPlayers: [50, 80, 110],
    shieldDuration: 11.0,

    // Скелеты: 2 в соло (1+1), 4 вдвоём (2+2), 6 втроём (3+3); КД идёт строго после смерти пачки
    summonCooldownSolo: 10.0,
    summonCooldownCoop: 11.0,
    skeletonGuardCooldown: 4.6,

    // Самонаводящийся череп проклятия
    skullSpeed: 195,
    skullTurnRate: 1.15,
    skullLife: 5.8,
    skullDamage: 11,
    skullCooldownP1: 4.2,
    skullCooldownP2: 4.2,
    skullCooldownP3: 4.2,
    nauseaDuration: 3.0,
    invertDuration: 1.5,

    // Удар рукой вблизи (непарируемый, сильный отброс)
    palmRange: 86,
    palmDamage: 12,
    palmBlockChip: 3,
    palmKnockback: 365,
    palmStagger: 0.45,
    palmCooldown: 2.3,

    // Фаза II: быстрое перемещение + атака из-под земли (шипы)
    phase2Speed: 176,
    eruptRadius: 96,
    eruptDelay: 0.85,
    eruptDamage: 34,
    eruptBlockRatio: 0.3, // 30% урона проходит сквозь блок
    eruptCooldown: 3.4,

    // Фаза III: кат-сцена 15 скелетов + пентаграмма (~8с) -> Костяной Голем + 40с неуязвимого щита + 3 удара
    cutsceneDuration: 8.0,
    phase3ShieldDuration: 40.0,
    phase3HitsRequired: 3,
    golemHpSolo: 320,
    golemSlamRadius: 145,
    golemSlamDamage: 46,
    golemSlamStagger: 0.7,
    golemLeapAirTime: 1.4,
    golemLeapLockTime: 0.72,
    golemLeapRadius: 108,
    golemLeapDamage: 54,
    golemLeapCooldown: 6.5
  };

  // ============================================================================
  // МИНИ-БОСС: ПАЛАДИН СВЕТА (3 ФАЗЫ + СВЯЩЕННИКИ + КОПЬЯ НЕБЕС + 5 ЕПИСКОПОВ)
  // ============================================================================
  const PALADIN = {
    priestsHpRatio: 0.75,
    skySpear1HpRatio: 0.63,
    phase2HpRatio: 0.5,
    skySpear2HpRatio: 0.28,
    phase3ReviveHpRatio: 0.4, // Воскрешение 5 епископами с 40% ХП
    phase3GiantStrikeHpRatio: 0.1, // На ≤10% ХП копьё ×3 на 1 удар

    // Священники (75% ХП): 2 соло / 3 вдвоём / 4 втроём
    priestBeamRadius: 54,
    priestBeamDelay: 0.92,
    priestBeamDamage: 18,
    priestBeamCooldown: 3.1,

    // Щит при касте Копья Небес (80 / 130 / 175 ОЗ для 1 / 2 / 3 игроков — сбитие прерывает каст и оглушает Паладина!)
    castShieldHp: 80,
    castShieldHpByPlayers: [80, 130, 175],
    skySpearCastTime: 3.15,
    skySpearRadius: 118,
    skySpearOuterRadius: 178,
    skySpearDamage: 42,
    skySpearOuterDamage: 22,
    skySpearObstacleW: 54,
    skySpearObstacleH: 42,

    // Дэш (щитом в I фазе, плечом во II фазе, копьём в III фазе)
    dashDamageP1: 28,
    dashDamageP2: 32,
    dashDamageP3: 36,
    dashSpeed: 540,
    dashDuration: 0.34,
    dashCooldownP1: 5.8,
    dashCooldownP2: 4.3,
    dashCooldownP3: 4.5,
    disorientDuration: 1.7, // Запрет рывка + замедление 30%

    // Удар об землю с аурой (отброс + краткий стан)
    slamRadius: 112,
    slamDamage: 34,
    slamKnockback: 255,
    slamStagger: 0.42,
    slamCooldown: 5.4,

    // Фаза II (без щита: быстрее ход, быстрее атаки, быстрее стамина + до 6 рун-ловушек)
    phase2Speed: 158,
    phase2StaminaRegen: 29,
    maxRunes: 6,
    runeRadius: 40,
    runeDamage: 24,
    runeStagger: 0.55,
    runeFlashDuration: 2.2,
    runeCooldown: 3.6,

    // Фаза III (15с кат-сцена 5 епископов -> гигант с Копьём Света)
    cutsceneDuration: 15.0,
    phase3Speed: 146,
    phase3Radius: 34,
    spearThrowSpeed: 640,
    spearReturnSpeed: 760,
    spearStickTime: 0.65,
    spearThrowDamage: 30,
    spearReturnDamage: 34,
    spearThrowCooldown: 6.2,
    giantStrikeReach: 260,
    giantStrikeArc: 2.2,
    giantStrikeDamage: 62,
    giantStrikeBlockRatio: 0.5 // В блок/парирование проходит 50% урона!
  };

  window.BossCatalog = {
    COLOSSUS,
    NECROMANCER,
    PALADIN,
    pickColossusAttack
  };
})();
