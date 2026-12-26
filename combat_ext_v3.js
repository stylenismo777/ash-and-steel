'use strict';
// ПАКЕТ 3 «МАГИЧЕСКОЙ БИТВЫ»: БОЕВАЯ ЛОГИКА, ТЕРРИТОРИИ, МОЛНИИ И ПАССИВКИ
// (Махито + Хадзимэ Касимо + Киндзи Хакари)

// ============================================================================
// ВСПОМОГАТЕЛЬНЫЕ ХЕЛПЕРЫ СОСТОЯНИЯ И МОДИФИКАТОРОВ ПАКЕТА 3
// ============================================================================
function isEntitySlime(entity) {
  return !!(entity && (entity.slimeTimer || 0) > 0);
}

function hasActiveHakariDomain(entity) {
  if (!entity || !entity.isPlayer || entity.heroClass !== 'hakari') return false;
  if (typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized()) return false;
  if (typeof jjkDomains === 'undefined' || !Array.isArray(jjkDomains)) return false;
  return jjkDomains.some(
    (d) =>
      d &&
      d.kind === 'hakari_domain' &&
      d.ownerId === entity.id &&
      (d.timer || 0) > 0 &&
      (typeof isPointInDomainSector !== 'function' || isPointInDomainSector(d, entity.x, entity.y))
  );
}

function hasActiveMahitoDomain(entity) {
  if (!entity || !entity.isPlayer || entity.heroClass !== 'mahito') return false;
  if (typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized()) return false;
  if (typeof jjkDomains === 'undefined' || !Array.isArray(jjkDomains)) return false;
  return jjkDomains.some(
    (d) =>
      d &&
      d.kind === 'mahito_domain' &&
      d.ownerId === entity.id &&
      (d.timer || 0) > 0 &&
      (typeof isPointInDomainSector !== 'function' || isPointInDomainSector(d, entity.x, entity.y))
  );
}

function getJjkPack3ReachMult(p) {
  if (!p || !p.isPlayer || p.state === 'dead') return 1.0;
  if (p.heroClass === 'mahito' && hasActiveMahitoDomain(p)) return 1.25;
  return 1.0;
}

function getJjkPack3SpeedMult(e) {
  if (!e || e.state === 'dead') return 1.0;
  let mult = 1.0;

  // Слизень Махито: −65% скорости
  if ((e.slimeTimer || 0) > 0) mult *= 0.35;
  // Замедление от электрической ауры Касимо: −30%
  if ((e.kashimoAuraSlowTimer || 0) > 0) mult *= 0.7;
  // Замедление от Магии Хакари: −25%
  if ((e.hakariWeakenTimer || 0) > 0) mult *= 0.75;
  // Дебафф «Неудача» Казино Хакари: −20%
  if ((e.hakariUnluckyTimer || 0) > 0) mult *= 0.8;

  if (e.isPlayer) {
    // Махито: Истинное обличье (+15%) и своя активная Территория (+15%)
    if (e.heroClass === 'mahito') {
      if ((e.mahitoTrueFormTimer || 0) > 0) mult *= 1.15;
      if (hasActiveMahitoDomain(e)) mult *= 1.15;
    }
    // Касимо: Янтарь (+18%) / Истощение (−20%)
    if (e.heroClass === 'kashimo') {
      if ((e.kashimoAmberTimer || 0) > 0) mult *= 1.18;
      else if ((e.kashimoExhaustTimer || 0) > 0) mult *= 0.8;
    }
    // Хакари: Джекпот (+16%) / Куш силы (+14%) / Домашнее поле в Казино (+8%) и Тройной Кулак (+20%) — берём Math.max без перемножения
    if (e.heroClass === 'hakari') {
      let baseBonus = 1.0;
      if ((e.hakariJackpotTimer || 0) > 0) {
        baseBonus = 1.16;
      } else {
        if ((e.hakariBuffTimer || 0) > 0) baseBonus *= 1.14;
        if (hasActiveHakariDomain(e)) baseBonus *= 1.08;
      }
      const tripleBonus = (e.hakariTripleTimer || 0) > 0 ? 1.2 : 1.0;
      mult *= Math.max(baseBonus, tripleBonus);
    }
  }
  return mult;
}

function getJjkPack3StaminaRegenMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  if (p.heroClass === 'hakari' && (p.hakariBuffTimer || 0) > 0) return 1.5;
  return 1.0;
}

function getJjkPack3AttackDmgMult(attacker, opts = null) {
  if (!attacker || attacker.state === 'dead') return 1.0;
  let mult = 1.0;

  // Дебаффы снижения урона на атакующем
  if ((attacker.hakariWeakenTimer || 0) > 0) mult *= 0.85;
  if ((attacker.hakariUnluckyTimer || 0) > 0) mult *= 0.8;

  if (attacker.isPlayer) {
    // Махито: Истинное обличье (+28% урона; НЕ умножает урон самой Территории Махито!)
    if (
      attacker.heroClass === 'mahito' &&
      (attacker.mahitoTrueFormTimer || 0) > 0 &&
      !(opts && opts.ignoreMahitoTrueForm)
    ) {
      mult *= 1.28;
    }
    // Касимо: Янтарь (+30% урона)
    if (attacker.heroClass === 'kashimo' && (attacker.kashimoAmberTimer || 0) > 0) mult *= 1.3;
    // Хакари: Куш силы 3-3-3 (+25% урона) и домашнее поле Казино (+8% урона без Джекпота)
    if (attacker.heroClass === 'hakari') {
      if ((attacker.hakariBuffTimer || 0) > 0) mult *= 1.25;
      if ((attacker.hakariJackpotTimer || 0) <= 0 && hasActiveHakariDomain(attacker)) mult *= 1.08;
    }
  }
  return mult;
}

function getJjkPack3IncomingDmgMult(defender) {
  if (!defender || !defender.isPlayer || defender.state === 'dead') return 1.0;
  // Махито: форма Душевного Червя (−50% входящего урона)
  if (defender.heroClass === 'mahito' && (defender.mahitoWormTimer || 0) > 0) return 0.5;
  // Махито: Истинное обличье (−20% входящего урона)
  if (defender.heroClass === 'mahito' && (defender.mahitoTrueFormTimer || 0) > 0) return 0.8;
  // У Касимо в Истощении штрафа входящего урона НЕТ
  return 1.0;
}

// Проклятый щит поглощения Хакари (1-1-1 Страховка: 160 ОЗ на 8.0с)
function absorbHakariShield(defender, dmg) {
  if (!defender || !defender.isPlayer || defender.heroClass !== 'hakari') return dmg;
  if ((defender.hakariShieldTimer || 0) <= 0 || (defender.hakariShieldHp || 0) <= 0 || dmg <= 0) return dmg;
  const absorbed = Math.min(defender.hakariShieldHp, dmg);
  defender.hakariShieldHp = Math.max(0, defender.hakariShieldHp - absorbed);
  const rem = Math.max(0, dmg - absorbed);
  if (absorbed > 0) {
    emitParticles(defender.x, defender.y, '#4ade80', 6, 20, 90, 0.14, 0.3, 2.6);
  }
  if (defender.hakariShieldHp <= 0) {
    defender.hakariShieldTimer = 0;
    emitText(defender.x, defender.y - 42, 'ЩИТ КАЗИНО РАЗБИТ', '#86efac', 0.9);
  }
  return rem;
}

function isHakariJackpotImmortal(entity) {
  return !!(entity && entity.isPlayer && entity.heroClass === 'hakari' && (entity.hakariJackpotTimer || 0) > 0);
}

// ============================================================================
// ВИЗУАЛЬНЫЕ ВСПЫШКИ МОЛНИЙ КАСИМО (ХОСТ -> ГОСТИ)
// ============================================================================
function spawnKashimoBoltLocal(x1, y1, x2, y2, color = '#60efff', width = 4.2, life = 0.28) {
  if (typeof jjkBolts === 'undefined' || !Array.isArray(jjkBolts)) return;
  jjkBolts.push({
    x1,
    y1,
    x2,
    y2,
    color,
    width,
    life,
    maxLife: life,
    seed: Math.random() * 1000
  });
  if (jjkBolts.length > 32) jjkBolts.shift();
}

function emitKashimoBolt(x1, y1, x2, y2, color = '#60efff', width = 4.2, life = 0.28) {
  spawnKashimoBoltLocal(x1, y1, x2, y2, color, width, life);
  sendNetEvent({
    k: 'kashimoBolt',
    x1: Math.round(x1),
    y1: Math.round(y1),
    x2: Math.round(x2),
    y2: Math.round(y2),
    color,
    width,
    life
  });
}

// ============================================================================
// 1. МАХИТО: СТАКИ ДУШИ → СЛИЗЕНЬ, ПРОКЛЯТИЕ ДУШИ, ТЕРРИТОРИЯ И ИСТИННАЯ ФОРМА
// ============================================================================
function transformTargetToSlime(target, attacker) {
  if (!target || target.state === 'dead') return;
  if (isDevNoDebuffsFor(target)) return;

  // Базовая длительность 3.8с; у адаптированного Махораги (4+ стаков mahito_soul) — 1.9с; у Тодзи — 2.5с
  let dur = 3.8;
  if (target.isPlayer && target.heroClass === 'mahoraga' && typeof getMahoragaAdaptStacks === 'function' && getMahoragaAdaptStacks(target, 'mahito_soul') >= 4) {
    dur = 1.9;
  } else if (target.isPlayer && target.heroClass === 'toji') {
    dur = 2.5;
  } else if (target.isPlayer && typeof getJjkPack2DebuffDurationMult === 'function') {
    dur = Math.max(1.5, Math.round(dur * getJjkPack2DebuffDurationMult(target, false) * 10) / 10);
  }

  target.mahitoStacks = 0;
  target.mahitoStackTimer = 0;
  target.slimeTimer = dur;
  target.blocking = false;
  target.blockHoldDuration = 0;

  // Прерываем активные касты и замахи при превращении в Слизня
  if (
    target.state === 'windup' ||
    target.state === 'active' ||
    target.state === 'charging' ||
    target.state === 'sukuna_charging' ||
    target.state === 'gojo_purple_charge' ||
    target.state === 'sukuna_fuga_cast' ||
    target.state === 'gojo_blue_hold' ||
    target.state === 'gojo_red_hold' ||
    target.state === 'gojo_e_hold' ||
    target.state === 'sukuna_e_hold' ||
    target.state === 'kashimo_rmb_hold' ||
    target.state === 'drinking'
  ) {
    target.state = 'idle';
    target.stateTimer = 0;
    target.chargeTimer = 0;
    target.sukunaCharge = 0;
    target.sukunaStormCharge = 0;
    target.gojoChargeKind = '';
    target.gojoChargeTimer = 0;
    target.kashimoChargeTimer = 0;
  }

  emitSfx('guardBreak');
  emitShake(5.5, 0.18);
  emitParticles(target.x, target.y, '#8b5cf6', 22, 35, 165, 0.22, 0.5, 3.8);
  emitParticles(target.x, target.y, '#c4b5fd', 12, 20, 110, 0.18, 0.4, 3.0);
  emitText(target.x, target.y - 48, `СЛИЗЕНЬ! (${dur.toFixed(1)}с)`, '#c084fc', 1.2);
  emitLog(`${attacker ? attacker.name : 'Махито'} трансфигурирует ${target.name} в Слизня (${dur.toFixed(1)} с)!`, 'blood');
}

function addMahitoSoulStacks(target, attacker, count = 1) {
  if (!target || target.state === 'dead' || count <= 0) return;
  if (isDevNoDebuffsFor(target)) return;
  if ((target.slimeTimer || 0) > 0 || (target.mahitoSlimeImmunity || 0) > 0) return;

  target.mahitoStacks = Math.min(7, (target.mahitoStacks || 0) + count);
  target.mahitoStackTimer = 8.0;

  if (target.mahitoStacks >= 7) {
    transformTargetToSlime(target, attacker);
  } else {
    emitText(target.x, target.y - 42, `ДУША ${target.mahitoStacks}/7`, '#c084fc', 0.88);
  }
}

function applyMahitoSoulCurse(target, attacker) {
  if (!target || target.state === 'dead' || isDevNoDebuffsFor(target)) return;
  const debuffMult =
    typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(target, false) : 1.0;
  const dur = Math.max(1.6, 4.0 * debuffMult);
  const wasCursed = (target.mahitoCurseTimer || 0) > 0;
  target.mahitoCurseTimer = Math.max(target.mahitoCurseTimer || 0, dur);
  if (!wasCursed) {
    target.mahitoCurseTick = 0.8;
    emitText(target.x, target.y - 46, 'ПРОКЛЯТИЕ ДУШИ!', '#a855f7', 0.96);
  }
  target.mahitoCurseOwner = {
    id: attacker.id,
    name: attacker.name,
    isPlayer: !!attacker.isPlayer,
    heroClass: 'mahito',
    team: attacker.team,
    x: attacker.x,
    y: attacker.y
  };
}

function applyMahitoDomainBurst(p, dom) {
  if (!p || !dom || dom.burstApplied) return;
  dom.burstApplied = true;
  const inTrueForm = (p.mahitoTrueFormTimer || 0) > 0;
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    if (typeof isPointInDomainSector === 'function' && !isPointInDomainSector(dom, cand.x, cand.y)) continue;
    if (dom.fullMap || dist(dom.x, dom.y, cand.x, cand.y) <= dom.radius + cand.radius) {
      const rawSoulDmg = clamp(Math.round(cand.hp * 0.06), 35, 55);
      const dealt = applyJjkDirectDamage(p, cand, rawSoulDmg, {
        dmgType: 'ranged',
        dmgCategory: 'mahito_soul',
        pierceArmorRatio: 1.0,
        pierceBarrier: true,
        isHeavyOrSkill: true,
        fromDomain: true,
        ignoreMahitoTrueForm: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        emitParticles(cand.x, cand.y, '#a855f7', 16, 35, 160, 0.2, 0.45, 3.4);
        emitText(cand.x, cand.y - 30, `-${dealt} ДУША!`, '#d8b4fe', 1.15);
      }
      if (cand.state !== 'dead') {
        if (inTrueForm) {
          applyMahitoSoulCurse(cand, p);
        } else {
          addMahitoSoulStacks(cand, p, 2);
        }
      }
    }
  }
}

function activateMahitoDomain(p, _aimAngle) {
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
    kind: 'mahito_domain',
    fullMap: true,
    x: p.x,
    y: p.y,
    radius: rad,
    timer: dur,
    maxDuration: dur,
    tickTimer: 2.2,
    burstApplied: false
  };
  jjkDomains.push(dom);

  emitSfx('bossRoar');
  emitShake(8.5, 0.28);
  emitHitCinematic(p.x, p.y, 0.4);
  emitFireRing(p.x, p.y, 260, 0.36, 'purple');
  emitParticles(p.x, p.y, '#9333ea', 30, 50, 250, 0.25, 0.62, 4.0);
  emitParticles(p.x, p.y, '#d8b4fe', 16, 35, 180, 0.2, 0.5, 3.2);
  emitText(p.x, p.y - 48, 'САМОВОПЛОЩЕНИЕ СОВЕРШЕНСТВА!', '#d8b4fe', 1.22);
  emitLog(`${p.name} раскрывает территорию «Самовоплощение совершенства» на всю арену (10 с)!`, 'blood');

  if (!(typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized())) {
    applyMahitoDomainBurst(p, dom);
  }
}

function tryMahitoDomain(p, aimAngle) {
  if ((p.jjkDomCastTimer || 0) > 0) return true;
  if ((p.mahitoExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 28, `ПЕРЕГРУЗКА: ${p.mahitoExhaustTimer.toFixed(1)}с`, '#c084fc', 0.85);
    return true;
  }
  const hero = window.HeroCatalog.getHero('mahito');
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `ТЕРРИТОРИЯ: ${p.rmbCooldown.toFixed(1)}с`, '#c084fc', 0.82);
    return true;
  }
  const cost = hero.rmbStamina || 45;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(20, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  p.jjkLastTech = 'mahito_touch';
  spendStamina(p, cost);
  p.rmbCooldown = (hero.rmbCooldown || 55.0) * getAltarCooldownMult(p);
  p.staminaDelay = 0.85;

  if (typeof startJjkDomainCast === 'function') {
    startJjkDomainCast(p, 'mahito_domain', aimAngle, 'Самовоплощение совершенства');
  } else {
    activateMahitoDomain(p, aimAngle);
  }
  return true;
}

function tryMahitoTrueForm(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('mahito');
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#c084fc', 0.82);
    return true;
  }
  const cost = hero.skillStamina || 40;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(20, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.skillCooldown = (hero.skillCooldown || 45.0) * getAltarCooldownMult(p);
  p.mahitoTrueFormTimer = 22.0;

  emitSfx('bossRoar');
  emitShake(7.0, 0.24);
  emitFireRing(p.x, p.y, 115, 0.3, 'purple');
  emitParticles(p.x, p.y, '#9333ea', 26, 45, 220, 0.24, 0.56, 3.8);
  emitParticles(p.x, p.y, '#f3e8ff', 14, 30, 160, 0.2, 0.46, 3.0);
  emitText(p.x, p.y - 48, 'ИСТИННОЕ ОБЛИЧЬЕ ДУШИ!', '#e9d5ff', 1.22);
  emitLog(`${p.name} принимает Истинное обличье мгновенного убийства души на 22 с (+15% скор., +28% урон, −20% вх. урон)!`, 'gold');
  return true;
}

// ============================================================================
// 2. ХАДЗИМЭ КАСИМО: ШОК-DoT, АУРА, РАЗРЯД МОЛНИИ (ПКМ) И ЯНТАРЬ (E)
// ============================================================================
function applyKashimoShock(target, attacker, isUlt = false) {
  if (!target || target.state === 'dead' || isDevNoDebuffsFor(target)) return;
  const debuffMult =
    typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(target, false) : 1.0;
  const dur = Math.max(1.0, 2.5 * debuffMult);
  const wasShocked = (target.kashimoShockTimer || 0) > 0;
  target.kashimoShockTimer = Math.max(target.kashimoShockTimer || 0, dur);
  target.kashimoShockIsUlt = !!isUlt;
  if (!wasShocked) {
    target.kashimoShockTick = 0.8;
  }
  target.kashimoShockOwner = {
    id: attacker.id,
    name: attacker.name,
    isPlayer: !!attacker.isPlayer,
    heroClass: 'kashimo',
    team: attacker.team,
    x: attacker.x,
    y: attacker.y
  };
}

function applyKashimoInvert(target, attacker, baseDur = 2.2) {
  if (!target || target.state === 'dead' || isDevNoDebuffsFor(target)) return;
  if (target.isPlayer) {
    const resist = typeof getJjkControlResistMult === 'function' ? getJjkControlResistMult(target, false) : 1.0;
    const dur = Math.max(0.6, Math.round(baseDur * resist * 10) / 10);
    target.invertControlTimer = Math.max(target.invertControlTimer || 0, dur);
    emitText(target.x, target.y - 46, `ИНВЕРСИЯ WASD (${dur.toFixed(1)}с)!`, '#60efff', 1.06);
  } else {
    // На мобах/боссах — микро-дезориентация и замедление
    target.kashimoAuraSlowTimer = Math.max(target.kashimoAuraSlowTimer || 0, 1.8);
    target.disorientTimer = Math.max(target.disorientTimer || 0, 1.5);
    emitText(target.x, target.y - 44, 'ШОК-ДЕЗОРИЕНТАЦИЯ!', '#60efff', 0.96);
  }
}

function triggerKashimoAuraRetaliation(kashimo, target, fromMeleeHit = false, pierceBarrier = false) {
  if (!kashimo || !kashimo.isPlayer || kashimo.heroClass !== 'kashimo') return;
  if (!kashimo.kashimoAuraActive) return;
  if (fromMeleeHit && pierceBarrier) return;
  if (!target || target.state === 'dead' || isDevNoDebuffsFor(target)) return;

  const isUlt = (kashimo.kashimoAmberTimer || 0) > 0;
  const debuffMult =
    typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(target, false) : 1.0;
  const slowDur = Math.max(0.6, 1.5 * debuffMult);
  const wasSlowed = (target.kashimoAuraSlowTimer || 0) > 0;
  target.kashimoAuraSlowTimer = Math.max(target.kashimoAuraSlowTimer || 0, slowDur);
  applyKashimoShock(target, kashimo, isUlt);

  if (!wasSlowed || fromMeleeHit) {
    emitKashimoBolt(kashimo.x, kashimo.y, target.x, target.y, isUlt ? '#ffd86b' : '#60efff', 2.4, 0.18);
    emitParticles(target.x, target.y, isUlt ? '#ffd86b' : '#60efff', 8, 25, 110, 0.14, 0.3, 2.6);
    emitText(target.x, target.y - 36, 'АУРА ШОКА −30%', isUlt ? '#ffd86b' : '#7aefff', 0.86);
  }
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + vx * t), py - (y1 + vy * t));
}

function tryKashimoBolt(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('kashimo');
  if ((p.kashimoExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 28, `ИСТОЩЕНИЕ: ${p.kashimoExhaustTimer.toFixed(1)}с`, '#fbbf24', 0.85);
    return true;
  }
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `МОЛНИЯ: ${p.rmbCooldown.toFixed(1)}с`, '#60efff', 0.82);
    return true;
  }
  const cost = hero.rmbStamina || 28;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  p.jjkLastTech = 'kashimo_bolt';
  spendStamina(p, cost);
  p.rmbCooldown = (hero.rmbCooldown || 9.0) * getAltarCooldownMult(p);
  p.staminaDelay = 0.72;

  const isUlt = (p.kashimoAmberTimer || 0) > 0;
  const maxRange = 420;
  const halfWidth = 21; // ширина 42px
  const hitLen = typeof traceTrajectoryDist === 'function' ? traceTrajectoryDist(p.x, p.y, aimAngle, maxRange) : maxRange;
  const x1 = p.x + Math.cos(aimAngle) * (p.radius + 6);
  const y1 = p.y + Math.sin(aimAngle) * (p.radius + 6);
  const x2 = p.x + Math.cos(aimAngle) * Math.max(p.radius + 12, hitLen);
  const y2 = p.y + Math.sin(aimAngle) * Math.max(p.radius + 12, hitLen);

  const boltColor = isUlt ? '#ffd86b' : '#60efff';
  emitKashimoBolt(x1, y1, x2, y2, boltColor, 5.2, 0.32);
  emitSfx('parry');
  emitShake(6.5, 0.18);
  emitParticles(x1, y1, boltColor, 14, 40, 180, 0.16, 0.36, 3.2);
  emitParticles(x2, y2, boltColor, 18, 45, 210, 0.18, 0.42, 3.4);
  emitText(p.x, p.y - 38, 'РАЗРЯД МОЛНИИ!', boltColor, 1.08);

  // Уничтожаем Кровавые копья Итадори на линии разряда молнии!
  if (typeof destroyBloodSpearsOnSegment === 'function') {
    destroyBloodSpearsOnSegment(x1, y1, x2, y2, halfWidth, boltColor, 'ИСПЕПЕЛЕНО!');
  }

  // Тотемы Колосса на линии молнии
  for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
    const tot = colossusTotems[ti];
    if (tot.hp > 0 && pointToSegmentDist(tot.x, tot.y, x1, y1, x2, y2) <= halfWidth + tot.radius) {
      hitColossusTotem(tot, p);
    }
  }

  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    if (pointToSegmentDist(cand.x, cand.y, x1, y1, x2, y2) <= halfWidth + cand.radius) {
      const dealt = applyJjkDirectDamage(p, cand, 42, {
        dmgType: 'ranged',
        dmgCategory: isUlt ? 'kashimo_elec_ult' : 'kashimo_elec',
        pierceArmorRatio: 0.35,
        isHeavyOrSkill: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        emitSfx('hitHeavy');
        emitParticles(cand.x, cand.y, boltColor, 16, 40, 190, 0.18, 0.4, 3.4);
        emitText(cand.x, cand.y - 28, `-${dealt} МОЛНИЯ!`, boltColor, 1.12);
        if (cand.state !== 'dead') {
          applyKashimoShock(cand, p, isUlt);
          applyKashimoInvert(cand, p, 2.2);
        }
      }
    }
  }
  return true;
}

function tryKashimoAmber(p, aimAngle) {
  const hero = window.HeroCatalog.getHero('kashimo');
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#ffd86b', 0.82);
    return true;
  }
  const cost = hero.skillStamina || 45;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(20, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.skillCooldown = (hero.skillCooldown || 50.0) * getAltarCooldownMult(p);
  p.kashimoAmberTimer = 13.0;
  p.kashimoExhaustTimer = 0;
  p.kashimoAuraActive = true;

  emitSfx('bossRoar');
  emitShake(8.0, 0.26);
  emitHitCinematic(p.x, p.y, 0.36);
  emitFireRing(p.x, p.y, 130, 0.32, 'gold');
  emitParticles(p.x, p.y, '#60efff', 22, 50, 240, 0.22, 0.52, 3.6);
  emitParticles(p.x, p.y, '#ffd86b', 20, 45, 220, 0.22, 0.5, 3.6);
  emitText(p.x, p.y - 48, 'МИФИЧЕСКИЙ ЗВЕРЬ: ЯНТАРЬ!', '#ffd86b', 1.24);
  emitLog(`${p.name} активирует «Мифический зверь: Янтарь» на 13 с (+18% скор., +30% урон, цепная молния)!`, 'gold');
  return true;
}

// ============================================================================
// 3. КИНДЗИ ХАКАРИ: СТОЙКИ (ПКМ), АЗАРТНЫЕ КУЛАКИ И КАЗИНО (E)
// ============================================================================
const HAKARI_STANCE_ORDER = ['phys', 'mag', 'pure'];
const HAKARI_STANCE_META = {
  phys: { label: 'ФИЗИКА', color: '#f97316' },
  mag: { label: 'МАГИЯ', color: '#a855f7' },
  pure: { label: 'ЧИСТЫЙ', color: '#4ade80' }
};

function rollHakariHitMode(p) {
  if (!p) return 'phys';
  if ((p.hakariStanceTimer || 0) > 0 && HAKARI_STANCE_META[p.hakariStance]) {
    p.hakariLastHitMode = p.hakariStance;
    return p.hakariStance;
  }
  const picked = HAKARI_STANCE_ORDER[Math.floor(Math.random() * HAKARI_STANCE_ORDER.length)];
  p.hakariLastHitMode = picked;
  return picked;
}

function tryHakariStanceSwap(p) {
  if ((p.hakariExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 28, `ПЕРЕГРУЗКА: ${p.hakariExhaustTimer.toFixed(1)}с`, '#f87171', 0.85);
    return true;
  }
  if ((p.rmbCooldown || 0) > 0) return true;
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  const idx = HAKARI_STANCE_ORDER.indexOf(p.hakariStance || 'phys');
  const next = HAKARI_STANCE_ORDER[(idx + 1) % HAKARI_STANCE_ORDER.length];
  p.hakariStance = next;
  p.hakariStanceTimer = 6.0;
  p.rmbCooldown = 1.5;
  p.jjkLastTech = 'hakari_pure_strike';

  const meta = HAKARI_STANCE_META[next];
  emitSfx('parry');
  emitParticles(p.x, p.y, meta.color, 12, 25, 120, 0.16, 0.34, 3.0);
  emitText(p.x, p.y - 38, `СТОЙКА: ${meta.label}`, meta.color, 1.04);
  return true;
}

function activateHakariDomain(p, _aimAngle) {
  if (!p || p.state === 'dead') return;
  jjkDomSeqId++;
  const bounds = typeof getArenaBounds === 'function' ? getArenaBounds() : { w: WORLD_W, h: WORLD_H };
  const rad = Math.ceil(Math.hypot(bounds.w, bounds.h));
  const dur = 11.5; // 2.5с крутятся барабаны + 9.0с зал Казино остаётся на арене
  jjkDomains.push({
    id: `dom${jjkDomSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    ownerIsPlayer: !!p.isPlayer,
    team: p.team,
    kind: 'hakari_domain',
    fullMap: true,
    x: p.x,
    y: p.y,
    radius: rad,
    timer: dur,
    maxDuration: dur,
    tickTimer: 0,
    casinoSpinTimer: 2.5,
    casinoResult: '',
    casinoResolved: false
  });

  emitSfx('bossRoar');
  emitShake(7.5, 0.24);
  emitHitCinematic(p.x, p.y, 0.36);
  emitParticles(p.x, p.y, '#4ade80', 26, 45, 220, 0.24, 0.56, 3.8);
  emitParticles(p.x, p.y, '#facc15', 18, 35, 180, 0.2, 0.48, 3.2);
  emitText(p.x, p.y - 48, 'ПРАЗДНАЯ СМЕРТЕЛЬНАЯ АВАНТЮРА!', '#4ade80', 1.2);
  emitLog(`${p.name} раскрывает территорию Казино! Барабаны вращаются...`, 'gold');
}

function tryHakariDomain(p, aimAngle) {
  if ((p.hakariExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 28, `ПЕРЕГРУЗКА: ${p.hakariExhaustTimer.toFixed(1)}с`, '#f87171', 0.85);
    return true;
  }
  if ((p.jjkDomCastTimer || 0) > 0) return true;
  const hero = window.HeroCatalog.getHero('hakari');
  if ((p.hakariJackpotTimer || 0) > 0) {
    emitText(p.x, p.y - 28, `ДЖЕКПОТ: ${p.hakariJackpotTimer.toFixed(1)}с`, '#4ade80', 0.85);
    return true;
  }
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#d48b63', 0.82);
    return true;
  }
  const cost = hero.skillStamina || 45;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(20, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  // Базовый КД 55с (при Джекпоте замораживается до конца 12с Джекпота, при Ре-спине режется вдвое)
  p.skillCooldown = (hero.skillCooldown || 55.0) * getAltarCooldownMult(p);

  if (typeof startJjkDomainCast === 'function') {
    startJjkDomainCast(p, 'hakari_domain', aimAngle, 'Праздная смертельная авантюра');
  } else {
    activateHakariDomain(p, aimAngle);
  }
  return true;
}

function resolveHakariCasino(dom) {
  const owner = [...players, ...enemies].find((pl) => pl && pl.id === dom.ownerId);
  if (!owner || owner.state === 'dead') {
    dom.casinoResult = 'miss';
    return;
  }

  const jackpotChance = clamp(0.22 + (owner.hakariPity || 0), 0.22, 0.85);
  const r = Math.random();
  let outcome = 'miss';
  if (r < jackpotChance) {
    outcome = 'jackpot';
  } else {
    const others = ['triple3', 'triple1', 'respin', 'miss'];
    const subIdx = Math.min(3, Math.floor(((r - jackpotChance) / Math.max(0.001, 1 - jackpotChance)) * 4));
    outcome = others[subIdx];
  }
  dom.casinoResult = outcome;

  const cdMult = getAltarCooldownMult(owner);
  if (outcome === 'jackpot') {
    owner.hakariJackpotTimer = 12.0;
    owner.hakariPity = 0;
    owner.hakariRegenAccum = 0;
    owner.stamina = owner.maxStamina;
    owner.exhaustedTimer = 0;
    // КД 55с начнёт тикать ПОСЛЕ окончания 12с Джекпота!
    owner.skillCooldown = 55.0 * cdMult;
    emitSfx('victory');
    emitShake(9.5, 0.3);
    emitFireRing(owner.x, owner.y, 160, 0.38, 'gold');
    emitParticles(owner.x, owner.y, '#4ade80', 34, 60, 280, 0.26, 0.64, 4.2);
    emitParticles(owner.x, owner.y, '#facc15', 26, 50, 240, 0.24, 0.56, 3.8);
    emitText(owner.x, owner.y - 54, '7-7-7 ДЖЕКПОТ! БЕССМЕРТИЕ (12с)!', '#4ade80', 1.32);
    emitLog(`★ 7-7-7 ДЖЕКПОТ! ${owner.name} бессмертен на 12 с (+85 ОЗ/с, беск. энергия, КД атак 0.25 с)!`, 'gold');
  } else if (outcome === 'triple3') {
    owner.hakariBuffTimer = 10.0;
    emitSfx('parry');
    emitShake(6.0, 0.2);
    emitParticles(owner.x, owner.y, '#facc15', 24, 45, 210, 0.22, 0.5, 3.6);
    emitText(owner.x, owner.y - 50, '3-3-3 КУШ СИЛЫ (10с)!', '#facc15', 1.2);
    emitLog(`3-3-3 КУШ СИЛЫ! ${owner.name} получает +25% урона, +14% скорости и +50% регена на 10 с!`, 'gold');
  } else if (outcome === 'triple1') {
    const rawHeal = Math.round(owner.maxHp * 0.18);
    const healed = typeof applyJjkHeal === 'function' ? applyJjkHeal(owner, rawHeal) : 0;
    owner.hakariShieldHp = 160;
    owner.hakariShieldTimer = 8.0;
    emitSfx('potion');
    emitParticles(owner.x, owner.y, '#86efac', 22, 35, 175, 0.22, 0.48, 3.4);
    emitText(owner.x, owner.y - 50, `1-1-1 СТРАХОВКА! +${healed} ОЗ • ЩИТ 160`, '#86efac', 1.15);
    emitLog(`1-1-1 СТРАХОВКА! ${owner.name} восстанавливает +${healed} ОЗ и получает проклятый щит 160 ОЗ на 8 с!`, 'gold');
  } else if (outcome === 'respin') {
    owner.skillCooldown = 27.5 * cdMult;
    owner.hakariPity = Math.min(0.6, (owner.hakariPity || 0) + 0.15);
    const nextPct = Math.round((0.22 + owner.hakariPity) * 100);
    emitSfx('parry');
    emitParticles(owner.x, owner.y, '#38bdf8', 20, 35, 170, 0.2, 0.46, 3.4);
    emitText(owner.x, owner.y - 50, `РЕ-СПИН! КД −50% • ШАНС ${nextPct}%`, '#38bdf8', 1.14);
    emitLog(`РЕ-СПИН! КД Казино ${owner.name} сокращён вдвое (27.5 с), шанс следующего Джекпота — ${nextPct}%!`, 'steel');
  } else {
    emitSfx('guardBreak');
    emitParticles(owner.x, owner.y, '#f87171', 18, 35, 160, 0.2, 0.45, 3.2);
    emitText(owner.x, owner.y - 50, 'ПРОМАХ! ВРАГИ В НЕУДАЧЕ (6с)', '#f87171', 1.12);
    emitLog(`ПРОМАХ! Все враги ${owner.name} получают «Неудачу» (−20% урона и скорости на 6 с)!`, 'blood');
    for (const cand of [...players, ...enemies]) {
      if (cand.id === owner.id || cand.state === 'dead') continue;
      if (isFriendly(owner, cand)) continue;
      if (isDevNoDebuffsFor(cand)) continue;
      if (typeof isPointInDomainSector === 'function' && !isPointInDomainSector(dom, cand.x, cand.y)) continue;
      const debuffMult =
        typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(cand, true) : 1.0;
      cand.hakariUnluckyTimer = Math.max(cand.hakariUnluckyTimer || 0, Math.max(2.0, 6.0 * debuffMult));
      emitText(cand.x, cand.y - 36, 'НЕУДАЧА −20%!', '#f87171', 0.94);
    }
  }
}

// ============================================================================
// ХУКИ ИНТЕГРАЦИИ: ЛКМ / ПКМ / E / ПОПАДАНИЯ / СТАТУСЫ / МИР
// ============================================================================
function tryJjkPack3PlayerAttack(p, inp) {
  if (p.heroClass === 'hakari') {
    const hero = window.HeroCatalog.getHero('hakari');
    const inJackpot = (p.hakariJackpotTimer || 0) > 0;
    const cost = inJackpot ? 0 : hero.staminaCost || 16;
    if (!inJackpot && (p.exhaustedTimer > 0 || p.stamina < Math.min(12, cost))) {
      emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
      return true;
    }
    const canCancel = p.state === 'idle' || (p.state === 'recovery' && p.stateTimer > p.stateDuration * 0.72);
    if (!canCancel) return true;

    const hitMode = rollHakariHitMode(p);
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'windup';
    p.stateTimer = 0;
    let windupDur = inJackpot ? 0.07 : hero.windup || 0.1;
    if ((p.hakariTripleTimer || 0) > 0) {
      windupDur = Math.max(0.04, windupDur / 1.25);
    }
    p.stateDuration = windupDur;
    p.attackType = `hakari_${hitMode}`;
    p.attackDamage = hero.attackDamage || 27;
    p.attackReach = hero.attackReach || 64;
    p.attackArc = hero.attackArc || 1.7;
    p.hitConnected = false;
    p.whiffed = false;
    p.hitTargets.clear();
    p.swingDir *= -1;
    p.attackOriginAngle = inp.aim;
    p.angle = inp.aim;
    attackSeqId++;
    p.currentAttackId = attackSeqId;
    if (cost > 0) spendStamina(p, cost);
    emitSfx('swing');
    return true;
  }
  return false;
}

function tryJjkPack3PlayerAlt(p, inp) {
  if (p.heroClass === 'mahito') {
    return tryMahitoDomain(p, inp.aim);
  }
  if (p.heroClass === 'kashimo') {
    if ((p.kashimoExhaustTimer || 0) > 0) {
      emitText(p.x, p.y - 28, `ПЕРЕГРУЗКА: ${p.kashimoExhaustTimer.toFixed(1)}с`, '#fbbf24', 0.85);
      return true;
    }
    if (p.state !== 'idle' && p.state !== 'recovery') return true;
    p.blocking = false;
    p.blockHoldDuration = 0;
    p.state = 'kashimo_rmb_hold';
    p.stateTimer = 0;
    p.kashimoChargeTimer = 0;
    p.attackOriginAngle = inp.aim;
    p.angle = inp.aim;
    return true;
  }
  if (p.heroClass === 'hakari') {
    return tryHakariStanceSwap(p);
  }
  return false;
}

function fireKashimoChargedBolt(p, aimAngle) {
  const cdMult = getAltarCooldownMult(p);
  // Сжигает всю текущую проклятую энергию до 0 (сразу начинает нормально копиться обратно)
  p.stamina = 0;
  p.staminaDelay = 0;
  p.exhaustedTimer = 0;
  p.kashimoChargedBoltCd = 12.0 * cdMult;
  p.kashimoChargeTimer = 0;
  p.angle = aimAngle;
  p.jjkLastTech = 'kashimo_bolt';

  const isUlt = (p.kashimoAmberTimer || 0) > 0;
  // Радиус и ширину НЕ увеличиваем (как у обычной молнии: 420 px, полуширина 21 px), но цвет ярко-фиолетовый!
  const maxRange = 420;
  const halfWidth = 21;
  const hitLen = typeof traceTrajectoryDist === 'function' ? traceTrajectoryDist(p.x, p.y, aimAngle, maxRange) : maxRange;
  const x1 = p.x + Math.cos(aimAngle) * (p.radius + 6);
  const y1 = p.y + Math.sin(aimAngle) * (p.radius + 6);
  const x2 = p.x + Math.cos(aimAngle) * Math.max(p.radius + 14, hitLen);
  const y2 = p.y + Math.sin(aimAngle) * Math.max(p.radius + 14, hitLen);

  const boltColor = '#b84dff';
  const coreColor = '#f0c4ff';
  emitKashimoBolt(x1, y1, x2, y2, boltColor, 6.2, 0.38);
  emitKashimoBolt(x1, y1, x2, y2, coreColor, 2.8, 0.30);
  emitSfx('bossRoar');
  emitSfx('parry');
  emitShake(8.5, 0.24);
  emitParticles(x1, y1, boltColor, 18, 45, 210, 0.18, 0.4, 3.5);
  emitParticles(x2, y2, coreColor, 22, 50, 240, 0.2, 0.44, 3.6);
  emitText(p.x, p.y - 46, 'ЗАРЯЖЕННАЯ МОЛНИЯ!', '#d896ff', 1.2);

  if (typeof destroyBloodSpearsOnSegment === 'function') {
    destroyBloodSpearsOnSegment(x1, y1, x2, y2, halfWidth, boltColor, 'ИСПЕПЕЛЕНО!');
  }

  for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
    const tot = colossusTotems[ti];
    if (tot.hp > 0 && pointToSegmentDist(tot.x, tot.y, x1, y1, x2, y2) <= halfWidth + tot.radius) {
      hitColossusTotem(tot, p);
    }
  }

  const chargedDmg = Math.round(42 * 1.05); // +5% к обычному (44)
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    if (pointToSegmentDist(cand.x, cand.y, x1, y1, x2, y2) <= halfWidth + cand.radius) {
      const dealt = applyJjkDirectDamage(p, cand, chargedDmg, {
        dmgType: 'ranged',
        dmgCategory: isUlt ? 'kashimo_elec_ult' : 'kashimo_elec',
        pierceArmorRatio: 0.45,
        isHeavyOrSkill: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        emitSfx('hitHeavy');
        emitParticles(cand.x, cand.y, boltColor, 20, 45, 210, 0.2, 0.45, 3.6);
        emitText(cand.x, cand.y - 30, `-${dealt} ПЕРЕГРУЗКА!`, '#d896ff', 1.18);
        if (cand.state !== 'dead' && !isDevNoDebuffsFor(cand)) {
          applyKashimoShock(cand, p, isUlt);
          if (cand.isPlayer) {
            // В PvP: переворот экрана строго вверх ногами (180°) на 1.5с!
            cand.kashimoInvertTimer = Math.max(cand.kashimoInvertTimer || 0, 1.5);
            emitText(cand.x, cand.y - 52, 'ПЕРЕВОРОТ 180° (1.5с)!', '#e4b3ff', 1.14);
          } else if (cand.isBoss) {
            cand.kashimoAuraSlowTimer = Math.max(cand.kashimoAuraSlowTimer || 0, 1.2);
            cand.disorientTimer = Math.max(cand.disorientTimer || 0, 1.2);
            emitText(cand.x, cand.y - 48, 'ЭЛЕКТРО-СБОЙ (1.2с)!', '#e4b3ff', 1.04);
          } else {
            cand.blocking = false;
            cand.state = 'stagger';
            cand.stateTimer = 0;
            cand.stateDuration = Math.max(cand.stateDuration || 0, 1.2);
            cand.kashimoAuraSlowTimer = Math.max(cand.kashimoAuraSlowTimer || 0, 1.2);
            emitText(cand.x, cand.y - 48, 'ЭЛЕКТРО-ШОК (1.2с)!', '#e4b3ff', 1.06);
          }
        }
      }
    }
  }
}

// Супер-приём Касимо (R, КД 60с): «Громовой Дракон (Удар Небес)»
function tryKashimoThunderDragon(p, inp) {
  if ((p.kashimoExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.kashimoExhaustTimer.toFixed(1)}с`, '#fbbf24', 0.88);
    return true;
  }
  if ((p.superSkillCd || 0) > 0) {
    emitText(p.x, p.y - 30, `ДРАКОН: ${p.superSkillCd.toFixed(1)}с`, '#c084fc', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  const aim = inp && typeof inp.aim === 'number' ? inp.aim : p.angle;
  const aimD = clamp((inp && inp.aimDist) || 210, 40, 320);
  const tx = clamp(p.x + Math.cos(aim) * aimD, TILE + 36, WORLD_W - TILE - 36);
  const ty = clamp(p.y + Math.sin(aim) * aimD, TILE + 36, WORLD_H - TILE - 36);

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'kashimo_dragon_cast';
  p.stateTimer = 0;
  p.stateDuration = 0.9;
  p.superCastTimer = 0.9;
  p.superCastMax = 0.9;
  p.superCastKind = 'kashimo_dragon';
  p.superCastX = tx;
  p.superCastY = ty;
  p.superCastAngle = aim;
  p.angle = aim;

  jjkSuperSeqId++;
  const fxId = `sfx${jjkSuperSeqId}`;
  p._kashimoDragonFxId = fxId;
  jjkSuperEffects.push({
    id: fxId,
    kind: 'kashimo_dragon',
    phase: 'telegraph',
    ownerId: p.id,
    x: tx,
    y: ty,
    x2: tx,
    y2: ty - 420,
    angle: aim,
    r1: 115,
    r2: 240,
    radius: 240,
    timer: 0.9,
    maxTimer: 0.9,
    color: '#b84dff'
  });

  emitSfx('parry');
  emitParticles(tx, ty, '#b84dff', 18, 30, 150, 0.25, 0.65, 3.4);
  emitText(p.x, p.y - 48, 'ГРОМОВОЙ ДРАКОН!', '#d896ff', 1.24);
  emitLog(`${p.name} призывает с небес Громового Дракона!`, 'gold');
  return true;
}

function executeKashimoThunderDragonStrike(p) {
  const tx = p.superCastX || p.x;
  const ty = p.superCastY || p.y;
  const isPvp = gameMode === 'pvp';
  const r1 = 115;
  const r2 = 240;

  p.superSkillCd = 60.0 * getAltarCooldownMult(p);
  // Расплата: остаётся ровно на 1 перекат (сразу копится), staminaDelay = 0, 3.0с без скиллов
  const kHero = window.HeroCatalog.getHero(p.heroClass);
  p.stamina = Math.min(p.maxStamina, Math.max(24, (kHero && kHero.dodgeCost) || p.dodgeCost || 24));
  p.staminaDelay = 0;
  p.exhaustedTimer = 0;
  p.kashimoExhaustTimer = 3.0;
  p.superCastTimer = 0;
  p.superCastKind = '';

  const existing = jjkSuperEffects.find((fx) => fx.id === p._kashimoDragonFxId);
  if (existing) {
    existing.phase = 'strike';
    existing.timer = 0.95;
    existing.maxTimer = 0.95;
  } else {
    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `sfx${jjkSuperSeqId}`,
      kind: 'kashimo_dragon',
      phase: 'strike',
      ownerId: p.id,
      x: tx,
      y: ty,
      x2: tx,
      y2: ty - 420,
      angle: p.angle,
      r1,
      r2,
      radius: r2,
      timer: 0.95,
      maxTimer: 0.95,
      color: '#b84dff'
    });
  }

  emitSfx('bossRoar');
  emitSfx('fireHit');
  emitShake(13.0, 0.38);
  emitHitCinematic(tx, ty, 0.45);
  emitImpactCrater(tx, ty, 82, 'fire');
  emitFireRing(tx, ty, r1, 0.34, 'purple');
  emitFireRing(tx, ty, r2, 0.42, 'purple');
  emitKashimoBolt(tx, Math.max(0, ty - 420), tx, ty, '#b84dff', 12.0, 0.48);
  emitKashimoBolt(tx - 16, Math.max(0, ty - 400), tx, ty, '#f0c4ff', 5.2, 0.42);
  emitKashimoBolt(tx + 16, Math.max(0, ty - 400), tx, ty, '#60efff', 4.6, 0.38);
  emitParticles(tx, ty, '#b84dff', 38, 80, 360, 0.25, 0.65, 4.5);
  emitParticles(tx, ty, '#f0c4ff', 22, 60, 280, 0.2, 0.5, 3.6);
  emitText(p.x, p.y - 44, 'ПЕРЕГРУЗКА! (3.0с)', '#fbbf24', 1.08);

  // Тотемы Колосса в эпицентре / средней зоне
  for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
    const tot = colossusTotems[ti];
    if (tot.hp > 0 && dist(tx, ty, tot.x, tot.y) <= r2 + tot.radius) {
      hitColossusTotem(tot, p);
    }
  }

  // 3 зоны урона по всей арене (перекат с invulnTimer > 0 доджит, блок режет 40%)
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(tx, ty, cand.x, cand.y);
    const kbMult = cand.isBoss ? 0.3 : 1.0;
    const pushAng = d > 1 ? Math.atan2(cand.y - ty, cand.x - tx) : p.angle;
    const blockMult = cand.blocking || cand.state === 'guard' ? 0.6 : 1.0;

    let rawDmg = 0;
    let zoneTag = '';
    if (d <= r1 + cand.radius) {
      rawDmg = Math.round((isPvp ? 46 : 58) * blockMult);
      zoneTag = 'ЭПИЦЕНТР!';
    } else if (d <= r2 + cand.radius) {
      rawDmg = Math.round((isPvp ? 27 : 34) * blockMult);
      zoneTag = 'УДАР НЕБЕС!';
    } else {
      rawDmg = Math.round((isPvp ? 12 : 16) * blockMult);
      zoneTag = 'РАЗРЯД';
    }

    const dealt = applyJjkDirectDamage(p, cand, rawDmg, {
      dmgType: 'ranged',
      dmgCategory: 'kashimo_elec_ult',
      pierceArmorRatio: 0.4,
      isHeavyOrSkill: true
    });
    if (dealt > 0) {
      stats.hitsLanded++;
      emitText(cand.x, cand.y - 30, `-${dealt} ${zoneTag}`, '#d896ff', d <= r1 + cand.radius ? 1.2 : 1.02);
      if (cand.state !== 'dead' && !isDevNoDebuffsFor(cand)) {
        if (d <= r1 + cand.radius) {
          applyKashimoShock(cand, p, true);
          if (!(typeof isCastingJjkDomain === 'function' && isCastingJjkDomain(cand))) {
            cand.blocking = false;
            cand.state = 'stagger';
            cand.stateTimer = 0;
            const resist = typeof getJjkControlResistMult === 'function' ? getJjkControlResistMult(cand, false) : 1.0;
            cand.stateDuration = Math.max(cand.stateDuration || 0, (cand.isBoss ? 0.45 : 1.0) * resist);
          }
          cand.vx += Math.cos(pushAng) * 280 * kbMult;
          cand.vy += Math.sin(pushAng) * 280 * kbMult;
        } else if (d <= r2 + cand.radius) {
          applyKashimoShock(cand, p, true);
          cand.vx += Math.cos(pushAng) * 420 * kbMult;
          cand.vy += Math.sin(pushAng) * 420 * kbMult;
        } else {
          cand.vx += Math.cos(pushAng) * 160 * kbMult;
          cand.vy += Math.sin(pushAng) * 160 * kbMult;
          emitParticles(cand.x, cand.y, '#d896ff', 8, 25, 110, 0.14, 0.3, 2.8);
        }
      }
    }
  }
}

// Супер-приём Махито (R, КД 60с): «Монстр Трансфигурации (Душевный Червь)»
function tryMahitoSoulWorm(p, inp) {
  if ((p.mahitoExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.mahitoExhaustTimer.toFixed(1)}с`, '#c084fc', 0.88);
    return true;
  }
  if ((p.superSkillCd || 0) > 0) {
    emitText(p.x, p.y - 30, `ЧЕРВЬ: ${p.superSkillCd.toFixed(1)}с`, '#c084fc', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'mahito_worm_cast';
  p.stateTimer = 0;
  p.stateDuration = 0.85;
  p.superCastTimer = 0.85;
  p.superCastMax = 0.85;
  p.superCastKind = 'mahito_worm';
  if (inp && typeof inp.aim === 'number') p.angle = inp.aim;

  emitSfx('parry');
  emitParticles(p.x, p.y, '#a855f7', 16, 25, 130, 0.18, 0.42, 3.2);
  emitParticles(p.x, p.y, '#5eead4', 10, 20, 100, 0.16, 0.36, 2.6);
  emitText(p.x, p.y - 46, 'ТРАНСФИГУРАЦИЯ...', '#d8b4fe', 1.12);
  emitLog(`${p.name} начинает трансфигурацию в Душевного Червя!`, 'blood');
  return true;
}

function finishMahitoSoulWorm(p) {
  p.mahitoWormTimer = 0;
  p.mahitoWormHitMap = null;
  p.mahitoWormSoulStacksMap = null;
  p.mahitoWormBiteCd = 0;
  p.state = 'idle';
  p.stateTimer = 0;
  // Сохраняем накопленную в форме Червя выносливость (минимум на 1 перекат) + 3.0с без скиллов
  const mHero = window.HeroCatalog.getHero(p.heroClass);
  const minDodgeStam = (mHero && mHero.dodgeCost) || p.dodgeCost || 24;
  p.stamina = Math.min(p.maxStamina, Math.max(p.stamina || 0, minDodgeStam));
  p.staminaDelay = 0;
  p.exhaustedTimer = 0;
  p.mahitoExhaustTimer = 3.0;

  const isPvp = gameMode === 'pvp';
  const blastR = 140;
  const blastDmg = isPvp ? 28 : 36;

  emitSfx('fireHit');
  emitShake(9.5, 0.28);
  emitFireRing(p.x, p.y, blastR, 0.36, 'purple');
  emitImpactCrater(p.x, p.y, 60, 'stone');
  emitParticles(p.x, p.y, '#a855f7', 30, 60, 260, 0.22, 0.55, 4.0);
  emitParticles(p.x, p.y, '#f3e8ff', 16, 40, 190, 0.18, 0.42, 3.2);
  emitText(p.x, p.y - 46, 'ВЗРЫВ ДУШ! ПЕРЕГРУЗКА (3.0с)', '#d8b4fe', 1.12);

  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
    if (isFriendly(p, cand)) continue;
    const d = dist(p.x, p.y, cand.x, cand.y);
    if (d <= blastR + cand.radius) {
      const dealt = applyJjkDirectDamage(p, cand, blastDmg, {
        dmgType: 'melee',
        dmgCategory: 'mahito_soul',
        pierceArmorRatio: 0.5,
        isHeavyOrSkill: true,
        ignoreMahitoTrueForm: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        const pushA = d > 1 ? Math.atan2(cand.y - p.y, cand.x - p.x) : p.angle;
        const kbMult = cand.isBoss ? 0.35 : 1.0;
        cand.vx += Math.cos(pushA) * 320 * kbMult;
        cand.vy += Math.sin(pushA) * 320 * kbMult;
        emitText(cand.x, cand.y - 28, `-${dealt} ДУША!`, '#e9d5ff', 1.12);
      }
    }
  }
}

// Супер-приём Хакари (R, КД 55с): «Стойка Ва-Банк -> Тройной Кулак»
function tryHakariGambleStance(p, inp) {
  if ((p.hakariExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.hakariExhaustTimer.toFixed(1)}с`, '#f87171', 0.88);
    return true;
  }
  if ((p.superSkillCd || 0) > 0) {
    emitText(p.x, p.y - 30, `ВА-БАНК: ${p.superSkillCd.toFixed(1)}с`, '#4ade80', 0.88);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'hakari_gamble_stance';
  p.stateTimer = 0;
  p.stateDuration = 1.6;
  p.hakariGambleStanceTimer = 1.6;
  p.hakariGambleBank = 0;
  p.superSkillCd = 55.0 * getAltarCooldownMult(p);
  if (inp && typeof inp.aim === 'number') p.angle = inp.aim;

  emitSfx('parry');
  emitParticles(p.x, p.y, '#4ade80', 10, 25, 130, 0.16, 0.36, 3.2);
  emitParticles(p.x, p.y, '#ef4444', 8, 25, 120, 0.16, 0.36, 3.0);
  emitParticles(p.x, p.y, '#a855f7', 8, 25, 120, 0.16, 0.36, 3.0);
  emitText(p.x, p.y - 46, 'СТОЙКА ВА-БАНК!', '#4ade80', 1.18);
  emitLog(`${p.name} встаёт в Стойку Ва-Банк (1.6 с)!`, 'gold');
  return true;
}

function completeHakariGambleSuccess(p) {
  if (!p || p.state === 'dead') return;
  const bank = p.hakariGambleBank || 0;
  p.hakariGambleStanceTimer = 0;
  p.hakariGambleBank = 0;
  if (p.state === 'hakari_gamble_stance') {
    p.state = 'idle';
    p.stateTimer = 0;
  }
  p.hakariTripleTimer = 5.5;
  const shieldBonus = Math.min(65, Math.round(bank * 0.85));
  if (shieldBonus > 0) {
    p.hakariShieldHp = (p.hakariShieldHp || 0) + shieldBonus;
    p.hakariShieldTimer = Math.max(p.hakariShieldTimer || 0, 5.5);
  }

  jjkSuperSeqId++;
  jjkSuperEffects.push({
    id: `sfx${jjkSuperSeqId}`,
    kind: 'hakari_jackpot_burst',
    phase: 'impact',
    ownerId: p.id,
    x: p.x,
    y: p.y,
    radius: 130,
    timer: 0.75,
    maxTimer: 0.75,
    color: '#4ade80'
  });

  emitSfx('bossRoar');
  emitShake(8.0, 0.25);
  emitFireRing(p.x, p.y, 130, 0.36, 'green');
  emitParticles(p.x, p.y, '#4ade80', 22, 45, 220, 0.2, 0.5, 3.6);
  emitParticles(p.x, p.y, '#ef4444', 12, 40, 190, 0.2, 0.45, 3.2);
  emitParticles(p.x, p.y, '#a855f7', 12, 40, 190, 0.2, 0.45, 3.2);
  emitText(p.x, p.y - 52, 'КУШ СОРВАН!', '#4ade80', 1.3);
  emitLog(`${p.name} сорвал куш! «Тройной Кулак (Лихорадка)» на 5.5 с (+${shieldBonus} щита)!`, 'gold');
}

function onHakariGambleStanceHit(p, rawDmg) {
  if (!p || p.state === 'dead' || (p.hakariGambleStanceTimer || 0) <= 0) return;
  p.hakariGambleBank = (p.hakariGambleBank || 0) + Math.max(0, rawDmg || 0);
  emitSfx('block');
  emitParticles(p.x, p.y, '#facc15', 10, 30, 130, 0.14, 0.3, 3.0);
  if (p.hakariGambleBank >= 22) {
    completeHakariGambleSuccess(p);
  }
}

function updateJjkPack3PlayerCustomState(p, inp, ix, iy, dt) {
  // Касимо: удержание ПКМ (0.85с -> Заряженная фиолетовая молния 180°, короткий клик -> обычная молния)
  if (p.state === 'kashimo_rmb_hold') {
    const moveSpeedMult = typeof getAltarMoveSpeedMult === 'function' ? getAltarMoveSpeedMult(p) : 1.0;
    p.kashimoChargeTimer = (p.kashimoChargeTimer || 0) + dt;
    p.angle = rotateToward(p.angle, inp.aim, 12 * dt);
    p.attackOriginAngle = p.angle;
    const slowSpd = (p.moveSpeed || 210) * 0.45 * moveSpeedMult;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);

    if (!inp.block) {
      const held = p.kashimoChargeTimer;
      p.kashimoChargeTimer = 0;
      p.state = 'idle';
      if (held < 0.36) {
        tryKashimoBolt(p, p.angle);
      }
      return true;
    }
    if (p.kashimoChargeTimer >= 0.22) {
      if ((p.kashimoExhaustTimer || 0) > 0) {
        emitText(p.x, p.y - 34, `ПЕРЕГРУЗКА: ${p.kashimoExhaustTimer.toFixed(1)}с`, '#fbbf24', 0.88);
        p.kashimoChargeTimer = 0;
        p.state = 'idle';
        return true;
      }
      if ((p.kashimoChargedBoltCd || 0) > 0) {
        emitText(p.x, p.y - 34, `ЗАР. МОЛНИЯ: ${p.kashimoChargedBoltCd.toFixed(1)}с`, '#d896ff', 0.88);
        p.kashimoChargeTimer = 0;
        p.state = 'idle';
        return true;
      }
      if (p.stamina < p.maxStamina * 0.7 && !isDevInfStaminaFor(p)) {
        emitText(p.x, p.y - 34, 'НУЖНО ≥70% ЭНЕРГИИ!', '#fbbf24', 0.9);
        p.kashimoChargeTimer = 0;
        p.state = 'idle';
        return true;
      }
      if (Math.random() < 28 * dt) {
        const col = Math.random() < 0.5 ? '#b84dff' : '#f0c4ff';
        emitParticles(p.x + (Math.random() - 0.5) * 30, p.y + (Math.random() - 0.5) * 30, col, 1, 25, 130, 0.14, 0.3, 3.2);
      }
    }
    if (p.kashimoChargeTimer >= 0.85) {
      fireKashimoChargedBolt(p, p.angle);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.2;
    }
    return true;
  }

  // Касимо: каст Громового Дракона (0.9с телеграфия)
  if (p.state === 'kashimo_dragon_cast') {
    p.superCastTimer = Math.max(0, (p.superCastTimer || 0) - dt);
    p.angle = rotateToward(p.angle, inp.aim, 8 * dt);
    const slowSpd = (p.moveSpeed || 210) * 0.25;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);
    if (Math.random() < 26 * dt) {
      emitParticles(p.superCastX || p.x, p.superCastY || p.y, '#b84dff', 1, 20, 110, 0.15, 0.35, 3.2);
    }
    if (p.superCastTimer <= 0) {
      executeKashimoThunderDragonStrike(p);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.28;
    }
    return true;
  }

  // Махито: каст трансфигурации в Душевного Червя (0.85с телеграфия)
  if (p.state === 'mahito_worm_cast') {
    p.superCastTimer = Math.max(0, (p.superCastTimer || 0) - dt);
    p.vx *= Math.pow(0.03, dt);
    p.vy *= Math.pow(0.03, dt);
    if (inp && typeof inp.aim === 'number') {
      p.angle = rotateToward(p.angle, inp.aim, 10 * dt);
    }
    if (Math.random() < 26 * dt) {
      const a = Math.random() * TAU;
      emitParticles(
        p.x + Math.cos(a) * 26,
        p.y + Math.sin(a) * 26,
        Math.random() < 0.65 ? '#a855f7' : '#5eead4',
        1,
        15,
        85,
        0.16,
        0.34,
        3.2
      );
    }
    if (p.superCastTimer <= 0) {
      p.superCastKind = '';
      p.state = 'mahito_worm';
      p.stateTimer = 0;
      p.stateDuration = 4.0;
      p.mahitoWormTimer = 4.0;
      p.mahitoWormBiteCd = 0;
      p.mahitoWormHitMap = new Map();
      p.mahitoWormSoulStacksMap = new Map();
      p.superSkillCd = 60.0 * getAltarCooldownMult(p);
      const mHero = window.HeroCatalog.getHero(p.heroClass);
      const minDodgeStam = (mHero && mHero.dodgeCost) || p.dodgeCost || 24;
      p.stamina = Math.min(p.maxStamina, Math.max(p.stamina || 0, minDodgeStam));
      p.staminaDelay = 0;
      p.exhaustedTimer = 0;

      emitSfx('bossRoar');
      emitShake(8.0, 0.25);
      emitFireRing(p.x, p.y, 110, 0.3, 'purple');
      emitParticles(p.x, p.y, '#9333ea', 28, 50, 230, 0.24, 0.56, 4.0);
      emitText(p.x, p.y - 48, 'ДУШЕВНЫЙ ЧЕРВЬ!', '#e9d5ff', 1.24);
      emitLog(`${p.name} превращается в гигантского Душевного Червя на 4.0 с!`, 'blood');
    }
    return true;
  }

  // Махито: форма Душевного Червя (4.0с управляемого тарана + атаки пастью на ЛКМ + быстрый реген выносливости + -50% урона)
  if (p.state === 'mahito_worm') {
    p.mahitoWormTimer = Math.max(0, (p.mahitoWormTimer || 0) - dt);
    p.mahitoWormBiteCd = Math.max(0, (p.mahitoWormBiteCd || 0) - dt);
    // Ускоренное восстановление выносливости в форме Червя
    p.stamina = Math.min(p.maxStamina, (p.stamina || 0) + 48 * dt);
    p.staminaDelay = 0;
    p.exhaustedTimer = 0;

    const moveSpeedMult = typeof getAltarMoveSpeedMult === 'function' ? getAltarMoveSpeedMult(p) : 1.0;
    const wormSpd = (p.moveSpeed || 206) * 1.35 * moveSpeedMult;
    let dirX = ix;
    let dirY = iy;
    if (Math.hypot(dirX, dirY) < 0.05) {
      dirX = Math.cos(inp.aim);
      dirY = Math.sin(inp.aim);
    } else {
      const len = Math.hypot(dirX, dirY) || 1;
      dirX /= len;
      dirY /= len;
    }
    const moveAng = Math.atan2(dirY, dirX);
    p.angle = rotateToward(p.angle, moveAng, 14 * dt);
    p.vx = lerp(p.vx, dirX * wormSpd, 12 * dt);
    p.vy = lerp(p.vy, dirY * wormSpd, 12 * dt);
    p.stepPhase += dt * 16;

    if (Math.random() < 22 * dt) {
      emitParticles(p.x + (Math.random() - 0.5) * 26, p.y + (Math.random() - 0.5) * 26, '#a855f7', 1, 20, 95, 0.18, 0.4, 3.4);
    }

    const inTrueForm = (p.mahitoTrueFormTimer || 0) > 0;

    // Возможность атаковать на ЛКМ прямо в форме Червя (хлёсткий укус пастью!)
    if ((inp.attack || inp.lmbHold) && p.mahitoWormBiteCd <= 0 && (p.stamina >= 12 || isDevInfStaminaFor(p))) {
      p.mahitoWormBiteCd = 0.42;
      if (!isDevInfStaminaFor(p)) {
        p.stamina = Math.max(0, p.stamina - 12);
      }
      const biteAng = inp.aim;
      p.angle = biteAng;
      p.swingDir = -(p.swingDir || 1);
      p.vx += Math.cos(biteAng) * 150;
      p.vy += Math.sin(biteAng) * 150;
      emitSlash(p.x, p.y, biteAng, 1.9, p.swingDir, 94, 'rgba(192, 132, 252, 0.92)', 0.22);
      emitSfx('swingHeavy');

      const biteDmg = gameMode === 'pvp' ? 24 : 32;
      for (const cand of [...players, ...enemies]) {
        if (!cand || cand.id === p.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
        if (isFriendly(p, cand)) continue;
        const dB = dist(p.x, p.y, cand.x, cand.y);
        if (dB > 94 + cand.radius) continue;
        const angTo = Math.atan2(cand.y - p.y, cand.x - p.x);
        if (Math.abs(angleDiff(biteAng, angTo)) > 1.05) continue;
        if (!hasLineOfSight(p.x, p.y, cand.x, cand.y)) continue;

        const dealtBite = applyJjkDirectDamage(p, cand, biteDmg, {
          dmgType: 'melee',
          dmgCategory: 'mahito_soul',
          pierceArmorRatio: 0.4,
          isHeavyOrSkill: true,
          ignoreMahitoTrueForm: true
        });
        if (dealtBite > 0) {
          stats.hitsLanded++;
          const kbMult = cand.isBoss ? 0.3 : 0.9;
          cand.vx += Math.cos(angTo) * 240 * kbMult;
          cand.vy += Math.sin(angTo) * 240 * kbMult;
          emitSfx('hitHeavy');
          emitShake(4.5, 0.12);
          emitParticles(cand.x, cand.y, '#d8b4fe', 14, 40, 180, 0.16, 0.36, 3.4);
          emitText(cand.x, cand.y - 32, `-${dealtBite} УКУС!`, '#e9d5ff', 1.12);
          if (cand.state !== 'dead') {
            if (inTrueForm) {
              applyMahitoSoulCurse(cand, p);
            } else {
              addMahitoSoulStacks(cand, p, 1);
            }
          }
        }
      }
    }

    // Ломаем разрушаемые колонны (преграды) на пути Червя!
    for (let oi = OBSTACLES.length - 1; oi >= 0; oi--) {
      const rect = OBSTACLES[oi];
      if (!rect || rect.kind !== 'pillar') continue;
      if (pointInRect(p.x, p.y, rect, p.radius + 18)) {
        emitDestroyPillar(rect, `${p.name} в форме Душевного Червя сокрушил каменную преграду!`);
      }
    }

    // Обновляем КД тарана по целям (раз в 0.48с)
    if (!p.mahitoWormHitMap) p.mahitoWormHitMap = new Map();
    for (const [cid, tRem] of p.mahitoWormHitMap.entries()) {
      if (tRem - dt <= 0) p.mahitoWormHitMap.delete(cid);
      else p.mahitoWormHitMap.set(cid, tRem - dt);
    }

    const ramDmg = gameMode === 'pvp' ? 18 : 24;
    for (const cand of [...players, ...enemies]) {
      if (cand.id === p.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
      if (isFriendly(p, cand)) continue;
      if (p.mahitoWormHitMap.has(cand.id)) continue;
      const d = dist(p.x, p.y, cand.x, cand.y);
      if (d <= p.radius + cand.radius + 18) {
        p.mahitoWormHitMap.set(cand.id, 0.48);
        const dealt = applyJjkDirectDamage(p, cand, ramDmg, {
          dmgType: 'melee',
          dmgCategory: 'mahito_soul',
          pierceArmorRatio: 0.4,
          isHeavyOrSkill: true,
          ignoreMahitoTrueForm: true
        });
        if (dealt > 0) {
          stats.hitsLanded++;
          const pushA = d > 1 ? Math.atan2(cand.y - p.y, cand.x - p.x) : p.angle;
          const kbMult = cand.isBoss ? 0.35 : 1.0;
          cand.vx += Math.cos(pushA) * 340 * kbMult;
          cand.vy += Math.sin(pushA) * 340 * kbMult;
          emitSfx('hitHeavy');
          emitShake(5.5, 0.14);
          emitParticles(cand.x, cand.y, '#c084fc', 12, 35, 160, 0.16, 0.36, 3.2);
          emitText(cand.x, cand.y - 28, `-${dealt} ТАРАН!`, '#d8b4fe', 1.05);
          if (cand.state !== 'dead') {
            if (inTrueForm) {
              applyMahitoSoulCurse(cand, p);
            } else {
              if (!p.mahitoWormSoulStacksMap) p.mahitoWormSoulStacksMap = new Map();
              const prevStacks = p.mahitoWormSoulStacksMap.get(cand.id) || 0;
              if (prevStacks < 2) {
                p.mahitoWormSoulStacksMap.set(cand.id, prevStacks + 1);
                addMahitoSoulStacks(cand, p, 1);
              }
            }
          }
        }
      }
    }

    if (p.mahitoWormTimer <= 0) {
      finishMahitoSoulWorm(p);
    }
    return true;
  }

  // Хакари: реактивная Стойка Ва-Банк (1.6с, движение 55% скорости)
  if (p.state === 'hakari_gamble_stance') {
    p.hakariGambleStanceTimer = Math.max(0, (p.hakariGambleStanceTimer || 0) - dt);
    const moveSpeedMult = typeof getAltarMoveSpeedMult === 'function' ? getAltarMoveSpeedMult(p) : 1.0;
    const stanceSpd = (p.moveSpeed || 214) * 0.55 * moveSpeedMult;
    p.angle = rotateToward(p.angle, inp.aim, 10 * dt);
    p.vx = lerp(p.vx, ix * stanceSpd, 12 * dt);
    p.vy = lerp(p.vy, iy * stanceSpd, 12 * dt);
    if (Math.hypot(ix, iy) > 0.05) p.stepPhase += dt * 7;

    if (Math.random() < 24 * dt) {
      const r = Math.random();
      const col = r < 0.34 ? '#4ade80' : r < 0.67 ? '#ef4444' : '#a855f7';
      emitParticles(p.x + (Math.random() - 0.5) * 26, p.y + (Math.random() - 0.5) * 26, col, 1, 18, 90, 0.14, 0.3, 3.0);
    }

    if (p.hakariGambleStanceTimer <= 0) {
      if ((p.hakariGambleBank || 0) >= 22) {
        completeHakariGambleSuccess(p);
      } else {
        p.state = 'idle';
        p.stateTimer = 0;
        p.hakariGambleStanceTimer = 0;
        p.hakariGambleBank = 0;
        const hHero = window.HeroCatalog.getHero(p.heroClass);
        p.stamina = Math.min(p.maxStamina, Math.max(24, (hHero && hHero.dodgeCost) || p.dodgeCost || 24));
        p.staminaDelay = 0;
        p.exhaustedTimer = 0;
        p.hakariExhaustTimer = 3.0;
        emitSfx('guardBreak');
        emitParticles(p.x, p.y, '#f87171', 14, 30, 140, 0.18, 0.4, 3.0);
        emitText(p.x, p.y - 46, 'НЕУДАЧА!', '#f87171', 1.24);
        emitLog(`${p.name} не успел собрать Куш в Стойке Ва-Банк (3.0 с без скиллов)!`, 'blood');
      }
    }
    return true;
  }

  return false;
}

function tryJjkPack3PlayerSkill(p, aimAngle) {
  if (p.heroClass === 'mahito') {
    return tryMahitoTrueForm(p, aimAngle);
  }
  if (p.heroClass === 'kashimo') {
    return tryKashimoAmber(p, aimAngle);
  }
  if (p.heroClass === 'hakari') {
    return tryHakariDomain(p, aimAngle);
  }
  return false;
}

function tryJjkPack3SuperSkill(p, inp) {
  if (p.heroClass === 'kashimo') {
    return tryKashimoThunderDragon(p, inp);
  }
  if (p.heroClass === 'mahito') {
    return tryMahitoSoulWorm(p, inp);
  }
  if (p.heroClass === 'hakari') {
    return tryHakariGambleStance(p, inp);
  }
  return false;
}

function updateJjkPack3PlayerPreState(p, _inp, dt) {
  // Таймеры Махито (если форму Червя прервали оглушением/смертью — сразу сбрасываем, чтобы не зависал вечным червём!)
  if (p.state !== 'mahito_worm' && (p.mahitoWormTimer || 0) > 0) {
    p.mahitoWormTimer = 0;
    p.mahitoWormHitMap = null;
    p.mahitoWormSoulStacksMap = null;
  }
  if (p.state !== 'hakari_gamble_stance' && (p.hakariGambleStanceTimer || 0) > 0) {
    p.hakariGambleStanceTimer = 0;
  }
  p.mahitoExhaustTimer = Math.max(0, (p.mahitoExhaustTimer || 0) - dt);
  if ((p.mahitoTrueFormTimer || 0) > 0) {
    p.mahitoTrueFormTimer = Math.max(0, p.mahitoTrueFormTimer - dt);
    if (Math.random() < 8 * dt) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * 26,
        y: p.y + (Math.random() - 0.5) * 26,
        vx: (Math.random() - 0.5) * 24,
        vy: -18 - Math.random() * 20,
        life: 0.28,
        maxLife: 0.28,
        color: '#a855f7',
        size: 2.6
      });
    }
  }

  // Таймеры и пассивка Касимо
  if (p.heroClass === 'kashimo') {
    p.kashimoInvertIcd = Math.max(0, (p.kashimoInvertIcd || 0) - dt);
    if (isDevInfSkillsFor(p)) p.kashimoInvertIcd = 0;

    if ((p.kashimoExhaustTimer || 0) > 0) {
      p.kashimoExhaustTimer = Math.max(0, p.kashimoExhaustTimer - dt);
    }

    if ((p.kashimoAmberTimer || 0) > 0) {
      p.kashimoAmberTimer = Math.max(0, p.kashimoAmberTimer - dt);
      p.kashimoAuraActive = true;
      if (Math.random() < 12 * dt) {
        particles.push({
          x: p.x + (Math.random() - 0.5) * 28,
          y: p.y + (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 36,
          vy: -20 - Math.random() * 24,
          life: 0.22,
          maxLife: 0.22,
          color: Math.random() < 0.55 ? '#ffd86b' : '#60efff',
          size: 2.6
        });
      }
      if (p.kashimoAmberTimer <= 0) {
        // По окончании 13с Янтаря наступает Истощение (2.5с в PvP / 3.5с в PvE)
        const exhaustDur = gameMode === 'pvp' ? 2.5 : 3.5;
        p.kashimoExhaustTimer = exhaustDur;
        emitText(p.x, p.y - 42, `ИСТОЩЕНИЕ (${exhaustDur.toFixed(1)}с)`, '#fbbf24', 1.05);
        emitLog(`${p.name} выходит из «Янтаря» — Истощение на ${exhaustDur.toFixed(1)} с (−20% скорости, ПКМ недоступен).`, 'steel');
      }
    } else {
      // Цикл 12с: 3.0с аура активна -> 9.0с выключена
      p.kashimoAuraCycle = ((p.kashimoAuraCycle || 0) + dt) % 12.0;
      p.kashimoAuraActive = p.kashimoAuraCycle < 3.0;
    }

    // Проверка врагов в радиусе 75px при активной ауре Касимо
    if (p.kashimoAuraActive) {
      p.kashimoAuraPulseTick = (p.kashimoAuraPulseTick || 0) - dt;
      if (p.kashimoAuraPulseTick <= 0) {
        p.kashimoAuraPulseTick = 0.45;
        for (const cand of [...players, ...enemies]) {
          if (cand.id === p.id || cand.state === 'dead') continue;
          if (isFriendly(p, cand)) continue;
          if (dist(p.x, p.y, cand.x, cand.y) <= 75 + cand.radius) {
            triggerKashimoAuraRetaliation(p, cand, false, false);
          }
        }
      }
    }
  }

  // Таймеры и эффекты Хакари
  if (p.heroClass === 'hakari') {
    p.hakariStanceTimer = Math.max(0, (p.hakariStanceTimer || 0) - dt);
    p.hakariBuffTimer = Math.max(0, (p.hakariBuffTimer || 0) - dt);
    p.hakariTripleTimer = Math.max(0, (p.hakariTripleTimer || 0) - dt);
    p.hakariExhaustTimer = Math.max(0, (p.hakariExhaustTimer || 0) - dt);
    if (p.state !== 'hakari_gamble_stance' && (p.hakariGambleStanceTimer || 0) > 0) {
      p.hakariGambleStanceTimer = Math.max(0, p.hakariGambleStanceTimer - dt);
    }
    if ((p.hakariTripleTimer || 0) > 0 && Math.random() < 16 * dt) {
      const r = Math.random();
      const col = r < 0.34 ? '#4ade80' : r < 0.67 ? '#ef4444' : '#a855f7';
      particles.push({
        x: p.x + (Math.random() - 0.5) * 26,
        y: p.y + (Math.random() - 0.5) * 26,
        vx: (Math.random() - 0.5) * 34,
        vy: -20 - Math.random() * 24,
        life: 0.24,
        maxLife: 0.24,
        color: col,
        size: 2.8
      });
    }
    if ((p.hakariShieldTimer || 0) > 0) {
      p.hakariShieldTimer = Math.max(0, p.hakariShieldTimer - dt);
      if (p.hakariShieldTimer <= 0) p.hakariShieldHp = 0;
    }

    if ((p.hakariJackpotTimer || 0) > 0) {
      p.hakariJackpotTimer = Math.max(0, p.hakariJackpotTimer - dt);
      // Бесконечная проклятая энергия
      p.stamina = p.maxStamina;
      p.exhaustedTimer = 0;
      p.staminaDelay = 0;
      // Мощный реген ~85 ОЗ/с через applyJjkHeal (уважает срез хила с 7:30!)
      p.hakariRegenAccum = (p.hakariRegenAccum || 0) + 85 * dt;
      if (p.hakariRegenAccum >= 17) {
        const chunk = Math.floor(p.hakariRegenAccum);
        p.hakariRegenAccum -= chunk;
        if (p.hp < p.maxHp) {
          const healed = typeof applyJjkHeal === 'function' ? applyJjkHeal(p, chunk) : 0;
          if (healed > 0 && Math.random() < 0.45) {
            emitText(p.x, p.y - 36, `+${healed}`, '#4ade80', 0.9);
          }
        }
      }
      if (Math.random() < 14 * dt) {
        particles.push({
          x: p.x + (Math.random() - 0.5) * 28,
          y: p.y + (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 32,
          vy: -24 - Math.random() * 26,
          life: 0.26,
          maxLife: 0.26,
          color: Math.random() < 0.65 ? '#4ade80' : '#facc15',
          size: 2.8
        });
      }
      if (p.hakariJackpotTimer <= 0) {
        emitText(p.x, p.y - 44, 'ДЖЕКПОТ ОКОНЧЕН', '#86efac', 1.0);
      }
    }
  }
}

function updateJjkPack3StatusEffects(e, dt) {
  if (!e || e.state === 'dead') return;

  // Спад стаков души Махито через 8с без обновления
  if ((e.mahitoStacks || 0) > 0) {
    e.mahitoStackTimer = Math.max(0, (e.mahitoStackTimer || 0) - dt);
    if (e.mahitoStackTimer <= 0) {
      e.mahitoStacks = 0;
    }
  }

  // Таймер иммунитета к Слизню (10.0с)
  if ((e.mahitoSlimeImmunity || 0) > 0) {
    e.mahitoSlimeImmunity = Math.max(0, e.mahitoSlimeImmunity - dt);
  }

  // Таймер Слизня -> по окончании выдаём 10.0с иммунитет
  if ((e.slimeTimer || 0) > 0) {
    e.slimeTimer = Math.max(0, e.slimeTimer - dt);
    if (e.slimeTimer <= 0) {
      e.mahitoSlimeImmunity = 10.0;
      emitText(e.x, e.y - 36, 'ИММУНИТЕТ К СЛИЗНЮ (10с)', '#c4b5fd', 0.88);
    }
  }

  // Инверсия WASD и прочие дебаффы Пакета 3
  if ((e.invertControlTimer || 0) > 0) e.invertControlTimer = Math.max(0, e.invertControlTimer - dt);
  if ((e.kashimoAuraSlowTimer || 0) > 0) e.kashimoAuraSlowTimer = Math.max(0, e.kashimoAuraSlowTimer - dt);
  if ((e.hakariWeakenTimer || 0) > 0) e.hakariWeakenTimer = Math.max(0, e.hakariWeakenTimer - dt);
  if ((e.hakariUnluckyTimer || 0) > 0) e.hakariUnluckyTimer = Math.max(0, e.hakariUnluckyTimer - dt);

  // Периодический урон «Проклятие души» Махито (в Истинной форме)
  if ((e.mahitoCurseTimer || 0) > 0) {
    e.mahitoCurseTimer = Math.max(0, e.mahitoCurseTimer - dt);
    e.mahitoCurseTick = (e.mahitoCurseTick || 0.8) - dt;
    if (Math.random() < 6 * dt) {
      particles.push({
        x: e.x + (Math.random() - 0.5) * e.radius * 1.3,
        y: e.y + (Math.random() - 0.5) * e.radius,
        vx: (Math.random() - 0.5) * 18,
        vy: -16 - Math.random() * 18,
        life: 0.28,
        maxLife: 0.28,
        color: '#a855f7',
        size: 2.5
      });
    }
    if (e.mahitoCurseTick <= 0 && e.mahitoCurseTimer > 0) {
      e.mahitoCurseTick = 0.8;
      if (!isBossTransitionInvuln(e) && !isDevGodModeFor(e)) {
        const owner = e.mahitoCurseOwner || { x: e.x, y: e.y, isPlayer: false, name: 'Проклятие души' };
        let tickDmg = 7;
        if (typeof applyJjkDamageModifiers === 'function') {
          tickDmg = applyJjkDamageModifiers(owner, e, tickDmg, { dmgType: 'dot', dmgCategory: 'mahito_soul' });
        }
        if (typeof tryApplyBossDamage === 'function' && tryApplyBossDamage(e, tickDmg, owner)) {
          // Урон по боссу обработан единым роутером
        } else {
          const prevHp = e.hp;
          e.hp = Math.max(isHakariJackpotImmortal(e) ? 1 : 0, e.hp - tickDmg);
          if (owner.isPlayer) recordPlayerDamage(owner, e, prevHp - e.hp);
          e.hurtFlash = Math.max(e.hurtFlash, 0.1);
          emitText(e.x, e.y - 24, `-${tickDmg}`, '#c084fc', 0.86);
          if (e.hp <= 0) {
            handleEntityDeath(e, owner);
            return;
          }
        }
      }
    }
  }

  // Лёгкий Шок-DoT Касимо (2.5с, без замедления)
  if ((e.kashimoShockTimer || 0) > 0) {
    e.kashimoShockTimer = Math.max(0, e.kashimoShockTimer - dt);
    e.kashimoShockTick = (e.kashimoShockTick || 0.8) - dt;
    if (Math.random() < 6 * dt) {
      particles.push({
        x: e.x + (Math.random() - 0.5) * e.radius * 1.4,
        y: e.y + (Math.random() - 0.5) * e.radius,
        vx: (Math.random() - 0.5) * 30,
        vy: (Math.random() - 0.5) * 30,
        life: 0.2,
        maxLife: 0.2,
        color: e.kashimoShockIsUlt ? '#ffd86b' : '#60efff',
        size: 2.3
      });
    }
    if (e.kashimoShockTick <= 0 && e.kashimoShockTimer > 0) {
      e.kashimoShockTick = 0.8;
      if (!isBossTransitionInvuln(e) && !isDevGodModeFor(e)) {
        const owner = e.kashimoShockOwner || { x: e.x, y: e.y, isPlayer: false, name: 'Шок' };
        let tickDmg = 4;
        if (typeof applyJjkDamageModifiers === 'function') {
          tickDmg = applyJjkDamageModifiers(owner, e, tickDmg, {
            dmgType: 'dot',
            dmgCategory: e.kashimoShockIsUlt ? 'kashimo_elec_ult' : 'kashimo_elec'
          });
        }
        if (typeof tryApplyBossDamage === 'function' && tryApplyBossDamage(e, tickDmg, owner)) {
          // Урон по боссу обработан единым роутером
        } else {
          const prevHp = e.hp;
          e.hp = Math.max(isHakariJackpotImmortal(e) ? 1 : 0, e.hp - tickDmg);
          if (owner.isPlayer) recordPlayerDamage(owner, e, prevHp - e.hp);
          e.hurtFlash = Math.max(e.hurtFlash, 0.08);
          emitText(e.x, e.y - 24, `-${tickDmg}`, e.kashimoShockIsUlt ? '#ffd86b' : '#60efff', 0.82);
          if (e.hp <= 0) {
            handleEntityDeath(e, owner);
            return;
          }
        }
      }
    }
  }
}

// Пост-эффекты попадания в ближнем бою для героев Пакета 3 (вызывается из combat.js)
function onJjkPack3MeleeHit(attacker, defender) {
  if (!attacker || !attacker.isPlayer || !defender || defender.state === 'dead') return;

  if (attacker.heroClass === 'mahito') {
    if ((attacker.mahitoTrueFormTimer || 0) > 0) {
      applyMahitoSoulCurse(defender, attacker);
    } else {
      addMahitoSoulStacks(defender, attacker, 1);
    }
    return;
  }

  if (attacker.heroClass === 'kashimo') {
    const isUlt = (attacker.kashimoAmberTimer || 0) > 0;
    applyKashimoShock(defender, attacker, isUlt);

    if (isUlt) {
      // В Янтаре: инверсия WASD (1.5с) с внутренним КД 3.5с
      if ((attacker.kashimoInvertIcd || 0) <= 0) {
        attacker.kashimoInvertIcd = 3.5;
        applyKashimoInvert(defender, attacker, 1.5);
      }

      // Цепная молния по ближайшему второму врагу (радиус 220px)
      let chainTarget = null;
      let bestD = 220;
      for (const cand of [...players, ...enemies]) {
        if (cand.id === attacker.id || cand.id === defender.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
        if (isFriendly(attacker, cand)) continue;
        const dd = dist(defender.x, defender.y, cand.x, cand.y);
        if (dd <= bestD) {
          bestD = dd;
          chainTarget = cand;
        }
      }
      if (chainTarget) {
        emitKashimoBolt(defender.x, defender.y, chainTarget.x, chainTarget.y, '#ffd86b', 3.4, 0.24);
        const chainDmg = applyJjkDirectDamage(attacker, chainTarget, 18, {
          dmgType: 'ranged',
          dmgCategory: 'kashimo_elec_ult',
          pierceArmorRatio: 0.25,
          isHeavyOrSkill: false,
          consumePredator: false
        });
        if (chainDmg > 0) {
          stats.hitsLanded++;
          emitParticles(chainTarget.x, chainTarget.y, '#ffd86b', 10, 30, 140, 0.16, 0.34, 3.0);
          emitText(chainTarget.x, chainTarget.y - 26, `-${chainDmg} ЦЕПЬ`, '#ffd86b', 0.94);
          if (chainTarget.state !== 'dead') {
            applyKashimoShock(chainTarget, attacker, true);
          }
        }
      }
    }
    return;
  }

  if (attacker.heroClass === 'hakari') {
    const isTriple = (attacker.hakariTripleTimer || 0) > 0;
    const hitMode = attacker.hakariLastHitMode || 'phys';
    if ((isTriple || hitMode === 'mag') && !isDevNoDebuffsFor(defender)) {
      const debuffMult =
        typeof getJjkPack2DebuffDurationMult === 'function' ? getJjkPack2DebuffDurationMult(defender, false) : 1.0;
      defender.hakariWeakenTimer = Math.max(defender.hakariWeakenTimer || 0, Math.max(0.8, 2.0 * debuffMult));
      emitParticles(defender.x, defender.y, '#a855f7', 10, 25, 115, 0.16, 0.34, 2.8);
      if (!isTriple) emitText(defender.x, defender.y - 42, 'ОСЛАБЛЕНИЕ', '#c084fc', 0.9);
    }
    if (isTriple || hitMode === 'pure') {
      emitParticles(defender.x, defender.y, '#4ade80', 10, 30, 130, 0.16, 0.34, 2.8);
    }
    if (isTriple) {
      emitParticles(defender.x, defender.y, '#ef4444', 8, 30, 130, 0.16, 0.32, 2.8);
    }
  }
}

// Обновление доменов Пакета 3 и вспышек молний (вызывается из updateJjkWorldEffects)
function updateJjkPack3WorldEffects(dt) {
  const clashNeutralized = typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized();
  if (!clashNeutralized) {
    for (let i = 0; i < jjkDomains.length; i++) {
      const dom = jjkDomains[i];
      if (!dom) continue;

      if (dom.kind === 'hakari_domain') {
        if (!dom.casinoResolved) {
          dom.casinoSpinTimer = Math.max(0, (dom.casinoSpinTimer || 0) - dt);
          if (dom.casinoSpinTimer <= 0) {
            dom.casinoResolved = true;
            resolveHakariCasino(dom);
          }
        }
      } else if (dom.kind === 'mahito_domain') {
        // «Хватка Души» каждые 2.2 с: 12 чистого урона по душе + 1 стак души (или Проклятие + замедление 1.0 с в Ист. форме)
        dom.tickTimer = (dom.tickTimer !== undefined ? dom.tickTimer : 2.2) - dt;
        if (dom.tickTimer <= 0) {
          dom.tickTimer = 2.2;
          const owner = [...players, ...enemies].find((pl) => pl && pl.id === dom.ownerId) || {
            id: dom.ownerId,
            name: dom.ownerName || 'Махито',
            isPlayer: dom.ownerIsPlayer,
            heroClass: 'mahito',
            team: dom.team,
            x: dom.x,
            y: dom.y,
            mahitoTrueFormTimer: 0
          };
          const inTrueForm = (owner.mahitoTrueFormTimer || 0) > 0;
          for (const cand of [...players, ...enemies]) {
            if (cand.id === dom.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
            if (isFriendly(owner, cand)) continue;
            if (typeof isPointInDomainSector === 'function' && !isPointInDomainSector(dom, cand.x, cand.y)) continue;
            if (dom.fullMap || dist(dom.x, dom.y, cand.x, cand.y) <= dom.radius + cand.radius * 0.5) {
              const dealt = applyJjkDirectDamage(owner, cand, 12, {
                dmgType: 'ranged',
                dmgCategory: 'mahito_soul',
                pierceArmorRatio: 1.0,
                pierceBarrier: true,
                fromDomain: true,
                ignoreMahitoTrueForm: true
              });
              if (dealt > 0) {
                emitParticles(cand.x, cand.y, '#c084fc', 10, 25, 125, 0.16, 0.36, 3.0);
                emitText(cand.x, cand.y - 26, `-${dealt} ХВАТКА`, '#d8b4fe', 0.92);
              }
              if (cand.state !== 'dead') {
                if (inTrueForm) {
                  applyMahitoSoulCurse(cand, owner);
                  if (!isDevNoDebuffsFor(cand)) {
                    cand.slowTimer = Math.max(cand.slowTimer || 0, 1.0);
                  }
                } else {
                  addMahitoSoulStacks(cand, owner, 1);
                }
              }
            }
          }
        }
      }
    }
  }
}

// ============================================================================
// БЕЗОПАСНЫЕ ФОЛЛБЭК-РЕНДЕРЫ ДО ПРИХОДА ВИЗУАЛИСТА (СПЕЦИАЛИСТ 2/2)
// ============================================================================
function drawJjkPack3DomainFallback(ctx, dom, time) {
  if (!dom || (dom.timer || 0) <= 0) return false;
  const fade = clamp(dom.timer / 0.45, 0, 1);
  const pulse = 0.5 + 0.5 * Math.sin((time || 0) * 10);

  if (dom.kind === 'mahito_domain') {
    ctx.save();
    ctx.globalAlpha = fade;
    if (dom.fullMap) {
      ctx.fillStyle = 'rgba(42, 12, 62, 0.28)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.58 + pulse * 0.34})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
    } else {
      const g = ctx.createRadialGradient(dom.x, dom.y, 16, dom.x, dom.y, dom.radius);
      g.addColorStop(0, 'rgba(58, 16, 84, 0.42)');
      g.addColorStop(0.72, 'rgba(30, 10, 46, 0.34)');
      g.addColorStop(1, 'rgba(168, 85, 247, 0.08)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dom.x, dom.y, dom.radius, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.58 + pulse * 0.34})`;
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  if (dom.kind === 'hakari_domain') {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(14, 38, 28, 0.24)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.strokeStyle = `rgba(74, 222, 128, ${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);

    // Компактный слот-баннер в центре камеры (фоллбэк до Визуалиста)
    const cx = clamp(dom.x, TILE + 120, WORLD_W - TILE - 120);
    const cy = clamp(dom.y - 68, TILE + 50, WORLD_H - TILE - 50);
    const spinning = (dom.casinoSpinTimer || 0) > 0;
    const reels = spinning
      ? [
          Math.floor((time * 18) % 9) + 1,
          Math.floor((time * 22 + 3) % 9) + 1,
          Math.floor((time * 26 + 6) % 9) + 1
        ].join(' - ')
      : dom.casinoResult === 'jackpot'
        ? '7 - 7 - 7'
        : dom.casinoResult === 'triple3'
          ? '3 - 3 - 3'
          : dom.casinoResult === 'triple1'
            ? '1 - 1 - 1'
            : dom.casinoResult === 'respin'
              ? 'РЕ-СПИН'
              : 'ПРОМАХ';
    ctx.fillStyle = 'rgba(10, 16, 14, 0.86)';
    ctx.fillRect(cx - 72, cy - 22, 144, 38);
    ctx.strokeStyle = dom.casinoResult === 'jackpot' ? '#facc15' : '#4ade80';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(cx - 72, cy - 22, 144, 38);
    ctx.font = '700 18px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = dom.casinoResult === 'jackpot' ? '#fde047' : '#86efac';
    ctx.fillText(reels, cx, cy + 4);
    ctx.restore();
    return true;
  }

  return false;
}

function drawJjkPack3BoltsFallback(ctx) {
  if (typeof jjkBolts === 'undefined' || !Array.isArray(jjkBolts) || jjkBolts.length === 0) return;
  for (let i = 0; i < jjkBolts.length; i++) {
    const b = jjkBolts[i];
    if (!b || b.life <= 0) continue;
    const a = clamp(b.life / Math.max(0.01, b.maxLife || 0.28), 0, 1);
    const segs = 9;
    const dx = b.x2 - b.x1;
    const dy = b.y2 - b.y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    ctx.save();
    ctx.globalAlpha = a;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Внешнее свечение молнии
    ctx.strokeStyle = b.color || '#60efff';
    ctx.lineWidth = (b.width || 4.2) * (1.2 + a * 0.8);
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    for (let s = 1; s < segs; s++) {
      const f = s / segs;
      const jag = Math.sin((b.seed || 1) + s * 11.7) * 14 * Math.sin(f * PI);
      ctx.lineTo(b.x1 + dx * f + nx * jag, b.y1 + dy * f + ny * jag);
    }
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    // Белое ядро разряда
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, (b.width || 4.2) * 0.42 * a);
    ctx.stroke();
    ctx.restore();
  }
}
