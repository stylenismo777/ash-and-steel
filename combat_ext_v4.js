'use strict';
// ПАКЕТ 4 «МАГИЧЕСКОЙ БИТВЫ»: БОЕВАЯ ЛОГИКА, ТЕРРИТОРИИ, КОПИРОВАНИЕ ТЕХНИК И ПРИЗЫВ ДУХОВ
// (Юта Оккоцу + Сугуру Гето)

// ============================================================================
// КАТАЛОГИ ТЕХНИК ЮТЫ И ПРОКЛЯТЫХ ДУХОВ ГЕТО
// ============================================================================
const YUTA_COPIABLE_TECHS = {
  gojo_blue: { id: 'gojo_blue', name: 'Синий', shortName: 'СИНИЙ', color: '#4cc9ff', enhancedId: 'yuta_purple' },
  gojo_red: { id: 'gojo_red', name: 'Красный', shortName: 'КРАСНЫЙ', color: '#ff4d6a', enhancedId: 'yuta_purple' },
  sukuna_dismantle: {
    id: 'sukuna_dismantle',
    name: 'Расщепление',
    shortName: 'РАЗРЕЗ',
    color: '#ff2e4c',
    enhancedId: 'yuta_world_slash'
  },
  sukuna_fuga: {
    id: 'sukuna_fuga',
    name: 'Фуга',
    shortName: 'ФУГА',
    color: '#ff8438',
    enhancedId: 'yuta_world_slash'
  },
  mahoraga_pierce: { id: 'mahoraga_pierce', name: 'Рывок пробития', shortName: 'ПРОЛОМ', color: '#ffd86b' },
  itadori_blood: { id: 'itadori_blood', name: 'Кровавые копья', shortName: 'КОПЬЯ', color: '#ff3858' },
  toji_dash: { id: 'toji_dash', name: 'Небесный рывок', shortName: 'РЫВОК', color: '#78e8ff' },
  mahito_touch: { id: 'mahito_touch', name: 'Касание души', shortName: 'ДУША', color: '#c084fc' },
  kashimo_bolt: { id: 'kashimo_bolt', name: 'Разряд молнии', shortName: 'МОЛНИЯ', color: '#60efff' },
  hakari_pure_strike: { id: 'hakari_pure_strike', name: 'Чистый удар', shortName: 'ЧИСТЫЙ', color: '#4ade80' },
  geto_spirit: { id: 'geto_spirit', name: 'Призыв духа', shortName: 'ДУХ', color: '#a855f7' },
  rika_slash: { id: 'rika_slash', name: 'Взмах Рики', shortName: 'РИКА', color: '#f472b6' }
};

const YUTA_DEFAULT_TECH_BY_CLASS = {
  gojo: 'gojo_blue',
  sukuna: 'sukuna_dismantle',
  mahoraga: 'mahoraga_pierce',
  itadori: 'itadori_blood',
  toji: 'toji_dash',
  mahito: 'mahito_touch',
  kashimo: 'kashimo_bolt',
  hakari: 'hakari_pure_strike',
  geto: 'geto_spirit',
  yuta: 'rika_slash'
};

const GETO_SPIRIT_CATALOG = [
  {
    idx: 0,
    kind: 'samurai',
    name: 'Проклятый Самурай',
    shortName: 'САМУРАЙ',
    tier: 'normal',
    hp: 120,
    damage: 16,
    speed: 185,
    reach: 62,
    radius: 17,
    ranged: false,
    attackCd: 0.72,
    windup: 0.16,
    color: '#a855f7'
  },
  {
    idx: 1,
    kind: 'heads',
    name: 'Летучие Головы',
    shortName: 'ГОЛОВЫ',
    tier: 'normal',
    hp: 95,
    damage: 14,
    speed: 165,
    reach: 310,
    radius: 15,
    ranged: true,
    attackCd: 1.28,
    windup: 0.22,
    color: '#c084fc'
  },
  {
    idx: 2,
    kind: 'mire',
    name: 'Болотный Дух',
    shortName: 'БОЛОТНЫЙ',
    tier: 'normal',
    hp: 150,
    damage: 13,
    speed: 145,
    reach: 66,
    radius: 21,
    ranged: false,
    attackCd: 0.92,
    windup: 0.22,
    slowOnHit: true,
    color: '#34d399'
  },
  {
    idx: 3,
    kind: 'dragon',
    name: 'Радужный Дракон',
    shortName: 'ДРАКОН',
    tier: 'ult',
    hp: 260,
    damage: 28,
    speed: 195,
    reach: 82,
    radius: 25,
    ranged: false,
    attackCd: 0.95,
    windup: 0.22,
    chargeBonus: true,
    color: '#38bdf8'
  },
  {
    idx: 4,
    kind: 'kuchisake',
    name: 'Кутисакэ-онна',
    shortName: 'КУТИСАКЭ',
    tier: 'ult',
    hp: 220,
    damage: 24,
    speed: 175,
    reach: 74,
    radius: 18,
    ranged: false,
    attackCd: 0.82,
    windup: 0.18,
    bleedSlowOnHit: true,
    color: '#f472b6'
  }
];

let getoSpiritSeqId = 0;

// ============================================================================
// ХЕЛПЕРЫ СОСТОЯНИЯ И МОДИФИКАТОРОВ ПАКЕТА 4
// ============================================================================
function hasActiveYutaDomain(pOrId) {
  const isObj = typeof pOrId === 'object' && pOrId !== null;
  const id = isObj ? pOrId.id : pOrId;
  if (!id || !Array.isArray(jjkDomains)) return false;
  if (typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized()) return false;
  const posObj = isObj ? pOrId : players.find((pl) => pl && pl.id === id);
  return jjkDomains.some(
    (d) =>
      d &&
      d.kind === 'yuta_domain' &&
      d.ownerId === id &&
      (d.timer || 0) > 0 &&
      (!posObj || typeof isPointInDomainSector !== 'function' || isPointInDomainSector(d, posObj.x, posObj.y))
  );
}

function hasActiveGetoDomain(pOrId, entityPos = null) {
  const isObj = typeof pOrId === 'object' && pOrId !== null;
  const id = isObj ? pOrId.id : pOrId;
  if (!id || !Array.isArray(jjkDomains)) return false;
  if (typeof isJjkDomainClashNeutralized === 'function' && isJjkDomainClashNeutralized()) return false;
  const posObj = entityPos || (isObj ? pOrId : players.find((pl) => pl && pl.id === id));
  return jjkDomains.some(
    (d) =>
      d &&
      d.kind === 'geto_domain' &&
      d.ownerId === id &&
      (d.timer || 0) > 0 &&
      (!posObj || typeof isPointInDomainSector !== 'function' || isPointInDomainSector(d, posObj.x, posObj.y))
  );
}

function getYutaTechMeta(techId) {
  if (!techId) return null;
  return YUTA_COPIABLE_TECHS[techId] || null;
}

function getGetoSpiritCfg(idxOrKind) {
  if (typeof idxOrKind === 'number') {
    const i = ((idxOrKind % GETO_SPIRIT_CATALOG.length) + GETO_SPIRIT_CATALOG.length) % GETO_SPIRIT_CATALOG.length;
    return GETO_SPIRIT_CATALOG[i];
  }
  return GETO_SPIRIT_CATALOG.find((s) => s.kind === idxOrKind) || GETO_SPIRIT_CATALOG[0];
}

function getGetoAliveSpirits(ownerId) {
  if (!ownerId || !Array.isArray(enemies)) return [];
  return enemies.filter((e) => e && e.isGetoSpirit && e.ownerId === ownerId && e.state !== 'dead');
}

function getJjkPack4SpeedMult(e) {
  if (!e || e.state === 'dead') return 1.0;
  let mult = 1.0;
  if ((e.getoSlowTimer || 0) > 0) mult *= 0.7;
  if (e.isGetoSpirit && hasActiveGetoDomain(e.ownerId, e)) mult *= 1.25;
  return mult;
}

function getJjkPack4StaminaRegenMult(p) {
  if (!p || !p.isPlayer) return 1.0;
  if (p.heroClass === 'yuta' && hasActiveYutaDomain(p)) return 1.4;
  return 1.0;
}

function getJjkPack4AttackDmgMult(attacker) {
  if (!attacker || attacker.state === 'dead') return 1.0;
  if (attacker.isPlayer && attacker.heroClass === 'yuta' && hasActiveYutaDomain(attacker)) {
    return 1.12;
  }
  if (attacker.isGetoSpirit && hasActiveGetoDomain(attacker.ownerId, attacker)) {
    return 1.25;
  }
  return 1.0;
}

// ============================================================================
// 1. ЮТА ОККОЦУ: УДАР РИКИ + КОПИРОВАНИЕ (ПКМ), КАСТ КОПИИ (Q), ТЕРРИТОРИЯ (E)
// ============================================================================
function resolveCopiedTechFromTarget(target) {
  if (!target) return 'rika_slash';
  if (target.isPlayer || target.isHeroDummy) {
    if (target.jjkLastTech && YUTA_COPIABLE_TECHS[target.jjkLastTech]) {
      return target.jjkLastTech;
    }
    if (YUTA_DEFAULT_TECH_BY_CLASS[target.heroClass]) {
      return YUTA_DEFAULT_TECH_BY_CLASS[target.heroClass];
    }
  }
  return 'rika_slash';
}

function addYutaCopiedTech(p, techId) {
  const meta = YUTA_COPIABLE_TECHS[techId] || YUTA_COPIABLE_TECHS.rika_slash;
  p.yutaCopiedTech = meta.id;
  if (!Array.isArray(p.yutaTechPool)) p.yutaTechPool = [];
  if (!p.yutaTechPool.includes(meta.id)) {
    if (p.yutaTechPool.length >= 4) p.yutaTechPool.shift();
    p.yutaTechPool.push(meta.id);
  }
  emitText(p.x, p.y - 48, `СКОПИРОВАНО: ${meta.name.toUpperCase()}!`, meta.color || '#f472b6', 1.12);
  emitLog(`${p.name} копирует технику «${meta.name}» (${p.yutaTechPool.length}/4)!`, 'gold');
}

function tryYutaRikaStrike(p, aimAngle) {
  if ((p.yutaRikaCooldown || 0) > 0) {
    emitText(p.x, p.y - 30, `РИКА ВОССТАНАВЛИВАЕТСЯ (${p.yutaRikaCooldown.toFixed(1)}с)!`, '#f472b6', 0.88);
    return true;
  }
  const hero = window.HeroCatalog.getHero('yuta');
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `РИКА: ${p.rmbCooldown.toFixed(1)}с`, '#f472b6', 0.82);
    return true;
  }
  const cost = hero.rmbStamina || 26;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  spendStamina(p, cost);
  p.rmbCooldown = (hero.rmbCooldown || 7.5) * getAltarCooldownMult(p);
  p.staminaDelay = 0.72;

  // Вычисляем точку рывка-выпада Рики (~240px по курсору; останавливается на первом враге на пути)
  const maxDist = 240;
  const wallDist = typeof traceTrajectoryDist === 'function' ? traceTrajectoryDist(p.x, p.y, aimAngle, maxDist) : maxDist;
  let strikeDist = Math.max(46, Math.min(maxDist, wallDist));

  // Если враг стоит прямо на линии рывка Рики — Рика влетает прямо в него
  let bestEnemyAlong = strikeDist;
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    const dx = cand.x - p.x;
    const dy = cand.y - p.y;
    const proj = dx * Math.cos(aimAngle) + dy * Math.sin(aimAngle);
    if (proj > 20 && proj < bestEnemyAlong) {
      const perp = Math.abs(-dx * Math.sin(aimAngle) + dy * Math.cos(aimAngle));
      if (perp <= 44 + cand.radius) {
        bestEnemyAlong = proj;
      }
    }
  }
  strikeDist = bestEnemyAlong;

  const sx = clamp(p.x + Math.cos(aimAngle) * strikeDist, TILE + 24, WORLD_W - TILE - 24);
  const sy = clamp(p.y + Math.sin(aimAngle) * strikeDist, TILE + 24, WORLD_H - TILE - 24);

  p.yutaRikaX = sx;
  p.yutaRikaY = sy;
  p.yutaRikaStrikeX = sx;
  p.yutaRikaStrikeY = sy;
  p.yutaRikaStrikeAngle = aimAngle;
  p.yutaRikaStrikeTimer = 0.52;

  emitSfx('swingHeavy');
  emitShake(6.0, 0.18);
  emitFireRing(sx, sy, 62, 0.26, 'purple');
  emitParticles(sx, sy, '#e879f9', 20, 45, 210, 0.2, 0.48, 3.6);
  emitParticles(sx, sy, '#f8fafc', 10, 25, 130, 0.16, 0.36, 2.8);
  emitText(p.x, p.y - 36, 'УДАР РИКИ!', '#f472b6', 1.04);

  // Тотемы Колосса
  for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
    const tot = colossusTotems[ti];
    if (tot.hp > 0 && dist(sx, sy, tot.x, tot.y) <= 54 + tot.radius) {
      hitColossusTotem(tot, p);
    }
  }

  let copiedFrom = null;
  for (const cand of [...players, ...enemies]) {
    if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(p, cand)) continue;
    if (dist(sx, sy, cand.x, cand.y) <= 54 + cand.radius) {
      const dealt = applyJjkDirectDamage(p, cand, 36, {
        dmgType: 'melee',
        dmgCategory: 'fist',
        pierceArmorRatio: 0.25,
        isHeavyOrSkill: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        const pushA = Math.atan2(cand.y - p.y, cand.x - p.x);
        const kbMult = cand.isBoss ? 0.35 : 1.0;
        cand.vx += Math.cos(pushA) * 230 * kbMult;
        cand.vy += Math.sin(pushA) * 230 * kbMult;
        emitSfx('hitHeavy');
        emitText(cand.x, cand.y - 28, `-${dealt} РИКА!`, '#f472b6', 1.1);
      }
      if (!copiedFrom || (cand.isPlayer && !copiedFrom.isPlayer)) {
        copiedFrom = cand;
      }
    }
  }

  if (copiedFrom) {
    const techId = resolveCopiedTechFromTarget(copiedFrom);
    addYutaCopiedTech(p, techId);
  }
  return true;
}

function getYutaActiveEnhancedTech(p, baseTechId) {
  if (!hasActiveYutaDomain(p)) return null;
  if (baseTechId === 'gojo_blue' || baseTechId === 'gojo_red') return 'yuta_purple';
  if (baseTechId === 'sukuna_dismantle' || baseTechId === 'sukuna_fuga') return 'yuta_world_slash';
  return null;
}

function executeYutaCopiedTech(p, techId, aimAngle, aimDist, enhancedId) {
  const spawnDist = p.radius + 16;
  const sx = p.x + Math.cos(aimAngle) * spawnDist;
  const sy = p.y + Math.sin(aimAngle) * spawnDist;

  // Усиленные копии внутри Территории Юты (-20% урона, +25% стоимости уже списаны)
  if (enhancedId === 'yuta_purple') {
    const basePurple = gameMode === 'pvp' ? Math.round(56 * PVP_BALANCE.gojoPurpleDamageMult) : 56;
    const copyDmg = Math.max(1, Math.round(basePurple * 0.8));
    spawnProjectile(p, 'jjk_purple', sx, sy, aimAngle, copyDmg, 560, 32, { life: 1.35, hitIds: new Set() });
    emitSfx('fireHit');
    emitShake(8.5, 0.24);
    emitParticles(sx, sy, '#c084fc', 22, 50, 240, 0.22, 0.5, 4.0);
    emitText(p.x, p.y - 44, 'ФИОЛЕТОВЫЙ (КОПИЯ)!', '#d49eff', 1.18);
    return;
  }

  if (enhancedId === 'yuta_world_slash') {
    const baseWs = gameMode === 'pvp' ? Math.round(44 * PVP_BALANCE.sukunaWorldSlashDamageMult) : 44;
    const copyDmg = Math.max(1, Math.round(baseWs * 0.8));
    spawnProjectile(p, 'jjk_dismantle', sx, sy, aimAngle, copyDmg, 680, 28, { life: 380 / 680, hitIds: new Set() });
    emitSfx('swingHeavy');
    emitShake(7.0, 0.2);
    emitParticles(sx, sy, '#ff2e4c', 18, 45, 220, 0.2, 0.44, 3.6);
    emitText(p.x, p.y - 44, 'МИРОВОЙ РАЗРЕЗ (КОПИЯ)!', '#ff4d6a', 1.16);
    return;
  }

  switch (techId) {
    case 'gojo_blue': {
      const dmg = gameMode === 'pvp' ? Math.round(20 * PVP_BALANCE.gojoBlueDamageMult) : 20;
      spawnProjectile(p, 'jjk_blue', sx, sy, aimAngle, dmg, 520, 11, { life: 0.85 });
      emitText(p.x, p.y - 38, 'КОПИЯ: СИНИЙ!', '#5ce1ff', 1.02);
      break;
    }
    case 'gojo_red': {
      const dmg = gameMode === 'pvp' ? Math.round(30 * PVP_BALANCE.gojoRedDamageMult) : 30;
      spawnProjectile(p, 'jjk_red', sx, sy, aimAngle, dmg, 660, 12, { life: 0.9 });
      emitText(p.x, p.y - 38, 'КОПИЯ: КРАСНЫЙ!', '#ff5e78', 1.04);
      break;
    }
    case 'sukuna_dismantle': {
      const targetDist = clamp(aimDist || 170, 36, 290);
      const tx = clamp(p.x + Math.cos(aimAngle) * targetDist, TILE + 18, WORLD_W - TILE - 18);
      const ty = clamp(p.y + Math.sin(aimAngle) * targetDist, TILE + 18, WORLD_H - TILE - 18);
      const slAng = JJK_RANDOM_SLASH_ANGLES[Math.floor(Math.random() * JJK_RANDOM_SLASH_ANGLES.length)];
      spawnJjkSlashVisual(tx, ty, slAng, 86, false, '#ff2e4c');
      emitSfx('swing');
      emitParticles(tx, ty, '#ff2e4c', 12, 30, 140, 0.16, 0.34, 3.0);
      const dmg = gameMode === 'pvp' ? Math.round(24 * PVP_BALANCE.sukunaSlashDamageMult) : 24;
      for (const cand of [...players, ...enemies]) {
        if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0 || isFriendly(p, cand)) continue;
        if (dist(tx, ty, cand.x, cand.y) <= 52 + cand.radius) {
          const dealt = applyJjkDirectDamage(p, cand, dmg, {
            dmgType: 'ranged',
            dmgCategory: 'sukuna_slash',
            pierceArmorRatio: 0.3,
            isHeavyOrSkill: true
          });
          if (dealt > 0) {
            stats.hitsLanded++;
            emitText(cand.x, cand.y - 26, `-${dealt} РАЗРЕЗ`, '#ff425e', 1.02);
          }
        }
      }
      emitText(p.x, p.y - 38, 'КОПИЯ: РАСЩЕПЛЕНИЕ!', '#ff425e', 1.02);
      break;
    }
    case 'sukuna_fuga': {
      const dmg = gameMode === 'pvp' ? 34 : 44;
      spawnProjectile(p, 'jjk_fuga', sx, sy, aimAngle, dmg, 560, 15, { life: 440 / 560 });
      emitSfx('fireball');
      emitShake(5.0, 0.16);
      emitText(p.x, p.y - 38, 'КОПИЯ: ФУГА!', '#ff8438', 1.06);
      break;
    }
    case 'mahoraga_pierce': {
      p.state = 'skill_dash';
      p.stateTimer = 0;
      p.stateDuration = 0.22;
      p.skillDashKind = 'maho_dash';
      p.skillDashAngle = aimAngle;
      p.skillDashSpeed = 710;
      p.skillDashHitIds.clear();
      emitSfx('swingHeavy');
      emitText(p.x, p.y - 38, 'КОПИЯ: ПРОЛОМ!', '#ffd86b', 1.06);
      break;
    }
    case 'itadori_blood': {
      const speed = 340;
      const life = 2.4;
      let nearestId = '';
      let bestD = 680;
      for (const cand of [...players, ...enemies]) {
        if (cand.id === p.id || cand.state === 'dead' || isFriendly(p, cand)) continue;
        const dd = dist(p.x, p.y, cand.x, cand.y);
        if (dd < bestD) {
          bestD = dd;
          nearestId = cand.id;
        }
      }
      for (const [lat, angOff] of [
        [-9, -0.18],
        [9, 0.18]
      ]) {
        const shotA = normalizeAngle(aimAngle + angOff);
        const px = -Math.sin(shotA) * lat;
        const py = Math.cos(shotA) * lat;
        spawnProjectile(p, 'jjk_blood_spear', sx + px, sy + py, shotA, 30, speed, 9, {
          life,
          homingTargetId: nearestId
        });
      }
      emitSfx('swingHeavy');
      emitParticles(p.x, p.y, '#c9142c', 12, 30, 140, 0.16, 0.36, 3.0);
      emitText(p.x, p.y - 38, 'КОПИЯ: КРОВАВЫЕ КОПЬЯ!', '#ff4d6a', 1.02);
      break;
    }
    case 'toji_dash': {
      p.state = 'skill_dash';
      p.stateTimer = 0;
      p.stateDuration = 0.20;
      p.skillDashKind = 'yuta_toji_dash';
      p.skillDashAngle = aimAngle;
      p.skillDashSpeed = 1150;
      p.skillDashHitIds.clear();
      p.invulnTimer = Math.max(p.invulnTimer || 0, 0.16);
      emitSfx('dodge');
      emitSlash(p.x, p.y, aimAngle, 1.15, p.swingDir || 1, 90, 'rgba(120, 232, 255, 0.9)', 0.22);
      emitText(p.x, p.y - 38, 'КОПИЯ: НЕБЕСНЫЙ РЫВОК!', '#78e8ff', 1.06);
      break;
    }
    case 'mahito_touch': {
      const tx = p.x + Math.cos(aimAngle) * 52;
      const ty = p.y + Math.sin(aimAngle) * 52;
      emitFireRing(tx, ty, 78, 0.24, 'purple');
      emitSfx('hitHeavy');
      emitParticles(tx, ty, '#a855f7', 18, 35, 175, 0.18, 0.42, 3.4);
      emitText(p.x, p.y - 38, 'КОПИЯ: КАСАНИЕ ДУШИ!', '#c084fc', 1.06);
      for (const cand of [...players, ...enemies]) {
        if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0 || isFriendly(p, cand)) continue;
        if (dist(tx, ty, cand.x, cand.y) <= 84 + cand.radius) {
          const dealt = applyJjkDirectDamage(p, cand, 28, {
            dmgType: 'melee',
            dmgCategory: 'mahito_soul',
            pierceArmorRatio: 0.45,
            isHeavyOrSkill: true
          });
          if (dealt > 0) {
            stats.hitsLanded++;
            emitText(cand.x, cand.y - 28, `-${dealt} ДУША`, '#c084fc', 1.02);
          }
          if (cand.state !== 'dead') {
            if (typeof addMahitoSoulStacks === 'function') addMahitoSoulStacks(cand, p, 2);
            if (typeof applyMahitoSoulCurse === 'function') applyMahitoSoulCurse(cand, p);
          }
        }
      }
      break;
    }
    case 'kashimo_bolt': {
      const maxRange = 390;
      const halfWidth = 19;
      const hitLen = typeof traceTrajectoryDist === 'function' ? traceTrajectoryDist(p.x, p.y, aimAngle, maxRange) : maxRange;
      const x1 = p.x + Math.cos(aimAngle) * (p.radius + 6);
      const y1 = p.y + Math.sin(aimAngle) * (p.radius + 6);
      const x2 = p.x + Math.cos(aimAngle) * Math.max(p.radius + 12, hitLen);
      const y2 = p.y + Math.sin(aimAngle) * Math.max(p.radius + 12, hitLen);
      if (typeof emitKashimoBolt === 'function') emitKashimoBolt(x1, y1, x2, y2, '#60efff', 4.6, 0.3);
      if (typeof destroyBloodSpearsOnSegment === 'function') {
        destroyBloodSpearsOnSegment(x1, y1, x2, y2, halfWidth, '#60efff', 'ИСПЕПЕЛЕНО!');
      }
      emitSfx('parry');
      emitShake(5.5, 0.16);
      emitText(p.x, p.y - 38, 'КОПИЯ: РАЗРЯД МОЛНИИ!', '#60efff', 1.06);
      for (const cand of [...players, ...enemies]) {
        if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0 || isFriendly(p, cand)) continue;
        if (typeof pointToSegmentDist === 'function' && pointToSegmentDist(cand.x, cand.y, x1, y1, x2, y2) <= halfWidth + cand.radius) {
          const dealt = applyJjkDirectDamage(p, cand, 36, {
            dmgType: 'ranged',
            dmgCategory: 'kashimo_elec',
            pierceArmorRatio: 0.3,
            isHeavyOrSkill: true
          });
          if (dealt > 0) {
            stats.hitsLanded++;
            emitText(cand.x, cand.y - 28, `-${dealt} МОЛНИЯ`, '#60efff', 1.06);
            if (cand.state !== 'dead' && typeof applyKashimoInvert === 'function') {
              applyKashimoInvert(cand, p, 1.5);
            }
          }
        }
      }
      break;
    }
    case 'hakari_pure_strike': {
      const reach = 94;
      const arc = 1.95;
      emitSlash(p.x, p.y, aimAngle, arc, p.swingDir || 1, reach, 'rgba(74, 222, 128, 0.92)', 0.24);
      emitSfx('hitHeavy');
      emitParticles(sx, sy, '#4ade80', 16, 40, 180, 0.18, 0.4, 3.4);
      emitText(p.x, p.y - 38, 'КОПИЯ: ЧИСТЫЙ УДАР!', '#4ade80', 1.08);
      for (const cand of [...players, ...enemies]) {
        if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0 || isFriendly(p, cand)) continue;
        const d = dist(p.x, p.y, cand.x, cand.y);
        const ang = Math.atan2(cand.y - p.y, cand.x - p.x);
        if (d <= reach + cand.radius && Math.abs(angleDiff(aimAngle, ang)) <= arc * 0.56) {
          const dealt = applyJjkDirectDamage(p, cand, 36, {
            dmgType: 'melee',
            dmgCategory: 'hakari_pure',
            pierceArmorRatio: 1.0,
            pierceBarrier: true,
            isHeavyOrSkill: true
          });
          if (dealt > 0) {
            stats.hitsLanded++;
            emitText(cand.x, cand.y - 28, `-${dealt} ЧИСТЫЙ!`, '#4ade80', 1.08);
          }
        }
      }
      break;
    }
    case 'geto_spirit': {
      // Юта призывает 1 малого проклятого духа (лимит 1 для копии)
      const mine = getGetoAliveSpirits(p.id);
      if (mine.length >= 1) {
        dissolveGetoSpirit(mine[0]);
      }
      spawnGetoSpirit(p, 0, aimAngle);
      emitText(p.x, p.y - 38, 'КОПИЯ: ПРИЗЫВ ДУХА!', '#c084fc', 1.06);
      break;
    }
    case 'rika_slash':
    default: {
      const reach = 115;
      const arc = 2.25;
      const rx = clamp(p.x + Math.cos(aimAngle) * 62, TILE + 20, WORLD_W - TILE - 20);
      const ry = clamp(p.y + Math.sin(aimAngle) * 62, TILE + 20, WORLD_H - TILE - 20);
      p.yutaRikaX = rx;
      p.yutaRikaY = ry;
      p.yutaRikaStrikeX = rx;
      p.yutaRikaStrikeY = ry;
      p.yutaRikaStrikeAngle = aimAngle;
      p.yutaRikaStrikeTimer = 0.42;
      emitSlash(p.x, p.y, aimAngle, arc, p.swingDir || 1, reach, 'rgba(244, 114, 182, 0.94)', 0.28);
      emitFireRing(rx, ry, 76, 0.24, 'purple');
      emitSfx('swingHeavy');
      emitShake(6.5, 0.18);
      emitParticles(rx, ry, '#f472b6', 18, 45, 200, 0.18, 0.42, 3.6);
      emitText(p.x, p.y - 40, 'ВЗМАХ РИКИ!', '#f472b6', 1.1);
      for (const cand of [...players, ...enemies]) {
        if (cand.id === p.id || cand.state === 'dead' || cand.invulnTimer > 0 || isFriendly(p, cand)) continue;
        const d = dist(p.x, p.y, cand.x, cand.y);
        const ang = Math.atan2(cand.y - p.y, cand.x - p.x);
        if (d <= reach + cand.radius && Math.abs(angleDiff(aimAngle, ang)) <= arc * 0.56) {
          const dealt = applyJjkDirectDamage(p, cand, 42, {
            dmgType: 'melee',
            dmgCategory: 'hakari_pure',
            pierceArmorRatio: 0.3,
            isHeavyOrSkill: true
          });
          if (dealt > 0) {
            stats.hitsLanded++;
            const kbMult = cand.isBoss ? 0.35 : 1.0;
            cand.vx += Math.cos(ang) * 210 * kbMult;
            cand.vy += Math.sin(ang) * 210 * kbMult;
            emitText(cand.x, cand.y - 28, `-${dealt} РИКА!`, '#f472b6', 1.1);
          }
        }
      }
      break;
    }
  }
}

function handleYutaTojiDashHit(p, cand, pushA, kbMult) {
  const dealt = applyJjkDirectDamage(p, cand, 28, {
    dmgType: 'melee',
    dmgCategory: 'blade',
    pierceArmorRatio: 0.45,
    pierceBarrier: true,
    isHeavyOrSkill: true
  });
  if (dealt > 0) {
    stats.hitsLanded++;
    cand.vx += Math.cos(pushA) * 210 * kbMult;
    cand.vy += Math.sin(pushA) * 210 * kbMult;
    emitSfx('hitHeavy');
    emitBlood(cand.x, cand.y, p.skillDashAngle, true);
    emitText(cand.x, cand.y - 30, `-${dealt} РЫВОК`, '#78e8ff', 1.04);
  }
}

function tryYutaCastCopied(p, inp) {
  if ((p.yutaRikaCooldown || 0) > 0) {
    emitText(p.x, p.y - 30, `РИКА ВОССТАНАВЛИВАЕТСЯ (${p.yutaRikaCooldown.toFixed(1)}с)!`, '#f472b6', 0.88);
    return true;
  }
  const techId = p.yutaCopiedTech || (Array.isArray(p.yutaTechPool) && p.yutaTechPool[0]) || '';
  if (!techId) {
    emitText(p.x, p.y - 30, 'СКОПИРУЙ ТЕХНИКУ (ПКМ)!', '#f472b6', 0.9);
    return true;
  }
  if ((p.yutaCopyCd || 0) > 0) {
    emitText(p.x, p.y - 28, `ТЕХНИКА: ${p.yutaCopyCd.toFixed(1)}с`, '#f472b6', 0.82);
    return true;
  }
  const inDomain = hasActiveYutaDomain(p);
  const enhancedId = getYutaActiveEnhancedTech(p, techId);
  const cost = enhancedId ? Math.round(25 * 1.25) : 25;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = inp.aim;
  spendStamina(p, cost);
  p.yutaCopyCd = (inDomain ? 3.0 : 5.0) * getAltarCooldownMult(p);
  p.staminaDelay = 0.65;

  executeYutaCopiedTech(p, techId, inp.aim, inp.aimDist || 170, enhancedId);

  // Внутри Территории Юты техника циклится по накопленному пулу yutaTechPool
  if (inDomain && Array.isArray(p.yutaTechPool) && p.yutaTechPool.length > 1) {
    const idx = p.yutaTechPool.indexOf(techId);
    const nextIdx = (idx + 1) % p.yutaTechPool.length;
    p.yutaCopiedTech = p.yutaTechPool[nextIdx];
  }
  return true;
}

function activateYutaDomain(p, _aimAngle) {
  if (!p || p.state === 'dead') return;
  p.yutaCopyCd = Math.min(p.yutaCopyCd || 0, 1.0);

  // Если у Юты ещё пуст пул (например, нажал E до ПКМ), добавим базовый Взмах Рики
  if (!p.yutaCopiedTech) {
    p.yutaCopiedTech = 'rika_slash';
    if (!Array.isArray(p.yutaTechPool)) p.yutaTechPool = [];
    if (!p.yutaTechPool.includes('rika_slash')) p.yutaTechPool.push('rika_slash');
  }

  jjkDomSeqId++;
  const bounds = typeof getArenaBounds === 'function' ? getArenaBounds() : { w: WORLD_W, h: WORLD_H };
  const rad = Math.ceil(Math.hypot(bounds.w, bounds.h));
  const dur = 11.5;
  jjkDomains.push({
    id: `dom${jjkDomSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    ownerIsPlayer: !!p.isPlayer,
    team: p.team,
    kind: 'yuta_domain',
    fullMap: true,
    x: p.x,
    y: p.y,
    radius: rad,
    timer: dur,
    maxDuration: dur,
    tickTimer: 0
  });

  emitSfx('bossRoar');
  emitShake(8.0, 0.26);
  emitHitCinematic(p.x, p.y, 0.38);
  emitParticles(p.x, p.y, '#f472b6', 28, 50, 240, 0.25, 0.6, 3.8);
  emitParticles(p.x, p.y, '#e0f2fe', 18, 35, 190, 0.22, 0.52, 3.2);
  emitText(p.x, p.y - 48, 'ИСТИННАЯ И ВЗАИМНАЯ ЛЮБОВЬ!', '#f9a8d4', 1.22);
  emitLog(`${p.name} раскрывает территорию «Истинная и Взаимная Любовь» на всю арену (11.5 с)!`, 'gold');
}

function tryYutaDomain(p, aimAngle) {
  if ((p.jjkDomCastTimer || 0) > 0) return true;
  const hero = window.HeroCatalog.getHero('yuta');
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#f472b6', 0.82);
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
  p.skillCooldown = (hero.skillCooldown || 55.0) * getAltarCooldownMult(p);

  if (typeof startJjkDomainCast === 'function') {
    startJjkDomainCast(p, 'yuta_domain', aimAngle, 'Истинная и Взаимная Любовь');
  } else {
    activateYutaDomain(p, aimAngle);
  }
  return true;
}

// ============================================================================
// 2. СУГУРУ ГЕТО: 3-Й УДАР МИНИ-ДУХ, ВЫБОР ДУХА (Q), ПРИЗЫВ (ПКМ), УТРОБА (E), ПОДМЕНА
// ============================================================================
function fireGetoThirdHitMiniSpirit(p) {
  if (!p || !p.isPlayer || p.heroClass !== 'geto') return;
  p.getoHitCount = (p.getoHitCount || 0) + 1;
  if (p.getoHitCount % 3 !== 0) return;

  const ang = p.attackOriginAngle !== undefined ? p.attackOriginAngle : p.angle;
  const sx = p.x + Math.cos(ang) * (p.radius + 16);
  const sy = p.y + Math.sin(ang) * (p.radius + 16);
  spawnProjectile(p, 'jjk_geto_mini', sx, sy, ang, 18, 540, 10, { life: 0.95 });
  emitParticles(sx, sy, '#a855f7', 8, 25, 110, 0.14, 0.3, 2.8);
}

function tryGetoCycleSpirit(p) {
  if ((p.getoSwitchCd || 0) > 0) return true;
  p.getoSelectedSpirit = ((p.getoSelectedSpirit || 0) + 1) % GETO_SPIRIT_CATALOG.length;
  p.getoSwitchCd = 0.15;
  const cfg = getGetoSpiritCfg(p.getoSelectedSpirit);
  const tierTag = cfg.tier === 'ult' ? 'УЛЬТ' : 'ОБЫЧН.';
  emitSfx('parry');
  emitParticles(p.x, p.y, cfg.color, 8, 20, 90, 0.12, 0.26, 2.6);
  emitText(p.x, p.y - 38, `ДУХ: ${cfg.shortName} (${tierTag})`, cfg.color, 0.96);
  return true;
}

function setGetoSpiritCooldown(owner, kind, tier, isVoluntary = false) {
  if (!owner || !owner.isPlayer || owner.heroClass !== 'geto' || !kind) return;
  if (isDevInfSkillsFor(owner)) return;
  if (!owner.getoSpiritCds || typeof owner.getoSpiritCds !== 'object') {
    owner.getoSpiritCds = {};
  }
  const cd = isVoluntary ? (tier === 'ult' ? 10.0 : 5.0) : tier === 'ult' ? 20.0 : 10.0;
  owner.getoSpiritCds[kind] = Math.max(owner.getoSpiritCds[kind] || 0, cd);
}

function dissolveGetoSpirit(sp, isVoluntary = false) {
  if (!sp || sp.state === 'dead') return;
  sp._dissolvedVoluntary = !!isVoluntary;
  sp.state = 'dead';
  sp.hp = 0;
  emitParticles(sp.x, sp.y, '#9333ea', 14, 25, 130, 0.18, 0.42, 3.2);
}

function spawnGetoSpirit(owner, spiritIdx, aimAngle) {
  const cfg = getGetoSpiritCfg(spiritIdx);
  getoSpiritSeqId++;
  const spawnDist = owner.radius + cfg.radius + 16;
  const sx = clamp(owner.x + Math.cos(aimAngle) * spawnDist, TILE + cfg.radius + 8, WORLD_W - TILE - cfg.radius - 8);
  const sy = clamp(owner.y + Math.sin(aimAngle) * spawnDist, TILE + cfg.radius + 8, WORLD_H - TILE - cfg.radius - 8);

  const spirit = createEnemy(`gsp_${getoSpiritSeqId}`, sx, sy, 'guard', 1.0);
  spirit.isGetoSpirit = true;
  spirit.spiritKind = cfg.kind;
  spirit.spiritTier = cfg.tier;
  spirit.ownerId = owner.id;
  spirit.ownerName = owner.name;
  spirit.team = owner.team;
  spirit.dmgCategory = 'geto_spirits';
  spirit.spiritSpawnTime = gameTime;
  spirit.spiritAttackCd = 0.35;
  spirit.name = cfg.name;
  spirit.archetype = `geto_${cfg.kind}`;
  spirit.role = cfg.ranged ? 'ranged' : 'melee';
  spirit.weaponKind = `geto_${cfg.kind}`;
  spirit.isBoss = false;
  spirit.radius = cfg.radius;
  spirit.hp = cfg.hp;
  spirit.maxHp = cfg.hp;
  spirit.armor = cfg.tier === 'ult' ? 0.08 : 0.02;
  spirit.moveSpeed = cfg.speed;
  spirit.attackDamage = cfg.damage;
  spirit.attackReach = cfg.reach;
  spirit.attackArc = 1.65;
  spirit.angle = aimAngle;
  spirit.targetAngle = aimAngle;
  spirit.potions = 0;
  spirit.canGuard = false;
  spirit.canBackstep = false;
  spirit.aiLabel = cfg.shortName;
  spirit.aiLabelTone = '';
  resolveCircleRects(spirit);
  enemies.push(spirit);

  emitParticles(sx, sy, cfg.color, 18, 35, 165, 0.2, 0.46, 3.4);
  emitFireRing(sx, sy, 48, 0.22, 'purple');
  return spirit;
}

function tryGetoSummonSpirit(p, aimAngle) {
  if ((p.getoSuperExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.getoSuperExhaustTimer.toFixed(1)}с`, '#a855f7', 0.88);
    return true;
  }
  const cfg = getGetoSpiritCfg(p.getoSelectedSpirit || 0);
  const isUlt = cfg.tier === 'ult';
  if (getGetoAliveSpirits(p.id).some((s) => s.spiritKind === cfg.kind)) {
    emitText(p.x, p.y - 30, 'ДУХ УЖЕ НА ПОЛЕ!', cfg.color, 0.88);
    return true;
  }
  const spCd = (p.getoSpiritCds && p.getoSpiritCds[cfg.kind]) || 0;
  if (spCd > 0) {
    emitText(p.x, p.y - 30, `${cfg.shortName}: ${spCd.toFixed(1)}с`, '#c084fc', 0.86);
    return true;
  }
  if ((p.rmbCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `ПРИЗЫВ: ${p.rmbCooldown.toFixed(1)}с`, '#c084fc', 0.82);
    return true;
  }
  const cost = isUlt ? 45 : 25;
  if (p.exhaustedTimer > 0 || p.stamina < Math.min(18, cost)) {
    emitText(p.x, p.y - 28, 'НЕТ ПРОКЛ. ЭНЕРГИИ', '#d48b63', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.angle = aimAngle;
  p.jjkLastTech = 'geto_spirit';
  spendStamina(p, cost);

  const inDomain = hasActiveGetoDomain(p);
  const baseCd = isUlt ? 14.0 : 3.5;
  p.rmbCooldown = baseCd * (inDomain ? 0.6 : 1.0) * getAltarCooldownMult(p);
  p.staminaDelay = 0.65;

  // Контроль лимитов живых духов Гето:
  // Вне Территории: макс. 2 обычных ИЛИ 1 ульт.
  // Внутри Утробы проклятий: до 2 ульт ИЛИ 1 ульт + 2 обычных.
  const alive = getGetoAliveSpirits(p.id).sort((a, b) => (a.spiritSpawnTime || 0) - (b.spiritSpawnTime || 0));
  const normals = alive.filter((s) => s.spiritTier !== 'ult');
  const ults = alive.filter((s) => s.spiritTier === 'ult');

  if (!inDomain) {
    if (isUlt) {
      while (ults.length >= 1) dissolveGetoSpirit(ults.shift(), true);
      while (normals.length > 0) dissolveGetoSpirit(normals.shift(), true);
    } else {
      while (ults.length > 0) dissolveGetoSpirit(ults.shift(), true);
      while (normals.length >= 2) dissolveGetoSpirit(normals.shift(), true);
    }
  } else {
    if (isUlt) {
      while (ults.length >= 2) dissolveGetoSpirit(ults.shift(), true);
      if (ults.length >= 1) {
        // Будет 2 ульта -> убираем обычных, чтобы соблюдать схему «до 2 ульт ИЛИ 1 ульт + 2 обычных»
        while (normals.length > 0) dissolveGetoSpirit(normals.shift(), true);
      }
    } else {
      while (ults.length >= 2) dissolveGetoSpirit(ults.shift(), true);
      while (normals.length >= 2) dissolveGetoSpirit(normals.shift(), true);
    }
  }

  spawnGetoSpirit(p, cfg.idx, aimAngle);
  emitSfx(isUlt ? 'bossRoar' : 'dodge');
  emitText(p.x, p.y - 42, `ПРИЗЫВ: ${cfg.name.toUpperCase()}!`, cfg.color, isUlt ? 1.12 : 0.98);
  emitLog(`${p.name} призывает проклятого духа: ${cfg.name}!`, 'gold');
  return true;
}

function activateGetoDomain(p, _aimAngle) {
  if (!p || p.state === 'dead') return;
  jjkDomSeqId++;
  const bounds = typeof getArenaBounds === 'function' ? getArenaBounds() : { w: WORLD_W, h: WORLD_H };
  const rad = Math.ceil(Math.hypot(bounds.w, bounds.h));
  const dur = 12.0;
  jjkDomains.push({
    id: `dom${jjkDomSeqId}`,
    ownerId: p.id,
    ownerName: p.name,
    ownerIsPlayer: !!p.isPlayer,
    team: p.team,
    kind: 'geto_domain',
    fullMap: true,
    x: p.x,
    y: p.y,
    radius: rad,
    timer: dur,
    maxDuration: dur,
    tickTimer: 0
  });

  emitSfx('bossRoar');
  emitShake(8.5, 0.28);
  emitHitCinematic(p.x, p.y, 0.38);
  emitParticles(p.x, p.y, '#9333ea', 30, 50, 250, 0.25, 0.62, 4.0);
  emitParticles(p.x, p.y, '#38bdf8', 16, 35, 190, 0.22, 0.52, 3.2);
  emitText(p.x, p.y - 48, 'ТЕРРИТОРИЯ: УТРОБА ПРОКЛЯТИЙ!', '#c084fc', 1.24);
  emitLog(`${p.name} раскрывает территорию «Утроба проклятий» на 12 с (+25% статов духов, КД призыва −40%)!`, 'gold');
}

function tryGetoDomain(p, aimAngle) {
  if ((p.jjkDomCastTimer || 0) > 0) return true;
  const hero = window.HeroCatalog.getHero('geto');
  if ((p.skillCooldown || 0) > 0) {
    emitText(p.x, p.y - 28, `КД: ${p.skillCooldown.toFixed(1)}с`, '#c084fc', 0.82);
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

  if (typeof startJjkDomainCast === 'function') {
    startJjkDomainCast(p, 'geto_domain', aimAngle, 'Утроба проклятий');
  } else {
    activateGetoDomain(p, aimAngle);
  }
  return true;
}

// Пассивка Сугуру Гето: Подмена проклятым духом (КД 25с) при смертельном ударе или >= 25% макс. ОЗ
function tryTriggerGetoSpiritSwap(defender, incomingDmg) {
  if (!defender || !defender.isPlayer || defender.heroClass !== 'geto' || defender.state === 'dead') return false;
  if ((defender.getoSwapCd || 0) > 0) return false;
  if (incomingDmg <= 0) return false;

  const isLethal = incomingDmg >= defender.hp;
  const isHeavyThreshold = incomingDmg >= defender.maxHp * 0.25;
  if (!isLethal && !isHeavyThreshold) return false;

  const aliveSpirits = getGetoAliveSpirits(defender.id);
  if (aliveSpirits.length === 0) return false;

  // Ищем ближайшего живого духа Гето
  let nearest = aliveSpirits[0];
  let bestD = dist(defender.x, defender.y, nearest.x, nearest.y);
  for (let i = 1; i < aliveSpirits.length; i++) {
    const d = dist(defender.x, defender.y, aliveSpirits[i].x, aliveSpirits[i].y);
    if (d < bestD) {
      bestD = d;
      nearest = aliveSpirits[i];
    }
  }

  const oldX = defender.x;
  const oldY = defender.y;
  const newX = nearest.x;
  const newY = nearest.y;

  defender.x = newX;
  defender.y = newY;
  defender.targetX = newX;
  defender.targetY = newY;
  defender.vx = 0;
  defender.vy = 0;
  defender.invulnTimer = Math.max(defender.invulnTimer || 0, 0.35);
  defender.getoSwapCd = 25.0;
  resolveCircleRects(defender);

  nearest.x = oldX;
  nearest.y = oldY;
  nearest.hp = 0;
  nearest.state = 'dead';
  setGetoSpiritCooldown(defender, nearest.spiritKind, nearest.spiritTier, false);
  nearest._getoCdApplied = true;

  emitSfx('dodge');
  emitSfx('parry');
  emitShake(5.5, 0.18);
  emitParticles(oldX, oldY, '#a855f7', 24, 40, 210, 0.2, 0.5, 3.8);
  emitParticles(newX, newY, '#c084fc', 20, 35, 180, 0.18, 0.45, 3.4);
  emitFireRing(oldX, oldY, 64, 0.26, 'purple');
  emitText(newX, newY - 46, 'ПОДМЕНА ДУХОМ!', '#d8b4fe', 1.2);
  emitLog(`${defender.name} избегает удара Подменой проклятым духом (${nearest.name} принесён в жертву)!`, 'gold');
  return true;
}

// ИИ проклятых духов Гето (атакуют PvE-мобов/боссов и вражеских игроков в PvP)
function updateGetoSpiritAi(e, dt) {
  const cfg = getGetoSpiritCfg(e.spiritKind || 'samurai');
  e.spiritAttackCd = Math.max(0, (e.spiritAttackCd || 0) - dt);
  const spdMult = getJjkPack4SpeedMult(e);
  const moveSpd = (e.moveSpeed || cfg.speed) * spdMult;

  // Выбор ближайшей враждебной цели
  let target = null;
  let bestD = Infinity;
  for (const cand of [...players, ...enemies]) {
    if (!cand || cand.id === e.id || cand.state === 'dead') continue;
    if (isFriendly(e, cand)) continue;
    const d = dist(e.x, e.y, cand.x, cand.y);
    if (d < bestD) {
      bestD = d;
      target = cand;
    }
  }

  // Если врагов нет — следуем рядом с владельцем
  if (!target) {
    const owner = players.find((pl) => pl.id === e.ownerId && pl.state !== 'dead');
    if (owner) {
      const dOwn = dist(e.x, e.y, owner.x, owner.y);
      if (dOwn > 92) {
        const ang = Math.atan2(owner.y - e.y, owner.x - e.x);
        const st = computeSteeredVelocity(e.x, e.y, Math.cos(ang), Math.sin(ang), moveSpd * 0.88, e.id, e.strafeDir || 1, e.radius);
        e.vx = lerp(e.vx, st.vx, 9 * dt);
        e.vy = lerp(e.vy, st.vy, 9 * dt);
        e.angle = rotateToward(e.angle, ang, 10 * dt);
      } else {
        e.vx *= Math.pow(0.06, dt);
        e.vy *= Math.pow(0.06, dt);
      }
    } else {
      e.vx *= Math.pow(0.06, dt);
      e.vy *= Math.pow(0.06, dt);
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    resolveCircleRects(e);
    return;
  }

  const angTo = Math.atan2(target.y - e.y, target.x - e.x);
  e.stateTimer = (e.stateTimer || 0) + dt;

  if (e.state === 'stagger') {
    e.vx *= Math.pow(0.04, dt);
    e.vy *= Math.pow(0.04, dt);
    if (e.stateTimer >= (e.stateDuration || 0.5)) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
  } else if (e.state === 'windup') {
    e.angle = rotateToward(e.angle, angTo, 10 * dt);
    e.attackOriginAngle = e.angle;
    e.vx *= Math.pow(0.1, dt);
    e.vy *= Math.pow(0.1, dt);
    if (e.stateTimer >= (e.stateDuration || cfg.windup)) {
      if (cfg.ranged) {
        // Летучие головы стреляют сгустком jjk_geto_mini
        const sx = e.x + Math.cos(e.angle) * (e.radius + 12);
        const sy = e.y + Math.sin(e.angle) * (e.radius + 12);
        const dmg = Math.max(1, Math.round((e.attackDamage || cfg.damage) * getJjkPack4AttackDmgMult(e)));
        spawnProjectile(e, 'jjk_geto_mini', sx, sy, e.angle, dmg, 520, 9, { life: 0.9 });
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.26;
        e.spiritAttackCd = cfg.attackCd;
      } else {
        // Ближний выпад духа
        const lunge = cfg.chargeBonus ? 290 : 190;
        e.vx = Math.cos(e.attackOriginAngle) * lunge;
        e.vy = Math.sin(e.attackOriginAngle) * lunge;
        emitSlash(e.x, e.y, e.attackOriginAngle, 1.55, e.swingDir || 1, e.attackReach || cfg.reach, cfg.color, 0.18);
        emitSfx(cfg.tier === 'ult' ? 'swingHeavy' : 'swing');

        for (const cand of [...players, ...enemies]) {
          if (!cand || cand.id === e.id || cand.state === 'dead' || cand.invulnTimer > 0) continue;
          if (isFriendly(e, cand)) continue;
          const cd = dist(e.x, e.y, cand.x, cand.y);
          const ca = Math.atan2(cand.y - e.y, cand.x - e.x);
          if (cd <= (e.attackReach || cfg.reach) + cand.radius && Math.abs(angleDiff(e.attackOriginAngle, ca)) <= 1.05) {
            const dealt = applyJjkDirectDamage(e, cand, e.attackDamage || cfg.damage, {
              dmgType: 'melee',
              dmgCategory: 'geto_spirits',
              pierceArmorRatio: cfg.tier === 'ult' ? 0.25 : 0.0,
              isHeavyOrSkill: cfg.tier === 'ult'
            });
            if (dealt > 0) {
              const kbMult = cand.isBoss ? 0.25 : 1.0;
              const kb = cfg.chargeBonus ? 310 : 155;
              cand.vx += Math.cos(ca) * kb * kbMult;
              cand.vy += Math.sin(ca) * kb * kbMult;
              emitSfx('hit');
              emitText(cand.x, cand.y - 26, `-${dealt}`, cfg.color, 0.94);
              if (cand.state !== 'dead' && !isDevNoDebuffsFor(cand)) {
                if (cfg.slowOnHit) {
                  cand.getoSlowTimer = Math.max(cand.getoSlowTimer || 0, 2.0);
                  emitText(cand.x, cand.y - 42, 'БОЛОТО −30%', '#34d399', 0.86);
                } else if (cfg.bleedSlowOnHit) {
                  applyBleed(cand, e, 2.8, 4);
                  cand.getoSlowTimer = Math.max(cand.getoSlowTimer || 0, 1.2);
                }
              }
            }
          }
        }
        e.state = 'recovery';
        e.stateTimer = 0;
        e.stateDuration = 0.24;
        e.spiritAttackCd = cfg.attackCd;
      }
    }
  } else if (e.state === 'recovery') {
    e.vx *= Math.pow(0.08, dt);
    e.vy *= Math.pow(0.08, dt);
    if (e.stateTimer >= (e.stateDuration || 0.24)) {
      e.state = 'idle';
      e.stateTimer = 0;
    }
  } else {
    // Преследование / позиционирование и старт атаки
    e.angle = rotateToward(e.angle, angTo, 11 * dt);
    const los = hasLineOfSight(e.x, e.y, target.x, target.y);
    if (cfg.ranged) {
      const radial = bestD < 170 ? -0.8 : bestD > 270 ? 0.85 : 0.0;
      const px = -Math.sin(angTo) * (e.strafeDir || 1) * 0.65;
      const py = Math.cos(angTo) * (e.strafeDir || 1) * 0.65;
      const st = computeSteeredVelocity(
        e.x,
        e.y,
        Math.cos(angTo) * radial + px,
        Math.sin(angTo) * radial + py,
        moveSpd,
        e.id,
        e.strafeDir || 1,
        e.radius
      );
      e.vx = lerp(e.vx, st.vx, 9 * dt);
      e.vy = lerp(e.vy, st.vy, 9 * dt);
      if (e.spiritAttackCd <= 0 && bestD <= cfg.reach && los) {
        e.state = 'windup';
        e.stateTimer = 0;
        e.stateDuration = cfg.windup;
        e.attackOriginAngle = angTo;
      }
    } else {
      const desired = (e.attackReach || cfg.reach) * 0.78 + target.radius;
      if (bestD > desired) {
        const st = computeSteeredVelocity(e.x, e.y, Math.cos(angTo), Math.sin(angTo), moveSpd, e.id, e.strafeDir || 1, e.radius);
        e.vx = lerp(e.vx, st.vx, 10 * dt);
        e.vy = lerp(e.vy, st.vy, 10 * dt);
      } else {
        e.vx *= Math.pow(0.1, dt);
        e.vy *= Math.pow(0.1, dt);
      }
      if (e.spiritAttackCd <= 0 && bestD <= (e.attackReach || cfg.reach) + target.radius + 6 && los) {
        e.state = 'windup';
        e.stateTimer = 0;
        e.stateDuration = cfg.windup;
        e.attackOriginAngle = angTo;
        e.swingDir = -(e.swingDir || 1);
      }
    }
  }

  e.stepPhase = (e.stepPhase || 0) + dt * (Math.hypot(e.vx, e.vy) > 20 ? 9 : 2);
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  resolveCircleRects(e);
}

// ============================================================================
// ХУКИ ИНТЕГРАЦИИ: Q (handleJjkExtraSkill), ПКМ, E, ТАЙМЕРЫ, СНАРЯДЫ, МИР
// ============================================================================
function handleJjkExtraSkill(p, inp) {
  if (!p || !p.isPlayer || p.state === 'dead') return false;
  if (p.heroClass === 'yuta') {
    return tryYutaCastCopied(p, inp || { aim: p.angle, aimDist: 170 });
  }
  if (p.heroClass === 'geto') {
    return tryGetoCycleSpirit(p);
  }
  return false;
}

// Прямой выбор слота духа (Гето 0..4) или скопированной техники (Юта 0..3) клавишами 1–5 или кликом по HUD
function handleJjkSlotSelect(p, slotIdx) {
  if (!p || !p.isPlayer || p.state === 'dead') return false;
  const idx = Math.floor(Number(slotIdx));
  if (!Number.isFinite(idx) || idx < 0 || idx > 4) return false;

  if (p.heroClass === 'geto') {
    if (idx >= GETO_SPIRIT_CATALOG.length) return false;
    p.getoSelectedSpirit = idx;
    p.getoSwitchCd = 0.08;
    const cfg = getGetoSpiritCfg(idx);
    const tierTag = cfg.tier === 'ult' ? 'УЛЬТ' : 'ОБЫЧН.';
    emitSfx('parry');
    emitParticles(p.x, p.y, cfg.color, 8, 20, 90, 0.12, 0.26, 2.6);
    emitText(p.x, p.y - 38, `ДУХ [${idx + 1}]: ${cfg.shortName} (${tierTag})`, cfg.color, 0.96);
    return true;
  }

  if (p.heroClass === 'yuta') {
    const pool = Array.isArray(p.yutaTechPool) ? p.yutaTechPool : [];
    if (idx >= pool.length || !pool[idx]) return false;
    const techId = pool[idx];
    const meta = getYutaTechMeta(techId);
    if (!meta) return false;
    p.yutaCopiedTech = techId;
    emitSfx('parry');
    emitParticles(p.x, p.y, meta.color || '#f472b6', 8, 20, 90, 0.12, 0.26, 2.6);
    emitText(p.x, p.y - 38, `ТЕХНИКА [${idx + 1}]: ${meta.shortName}`, meta.color || '#f472b6', 0.96);
    return true;
  }

  return false;
}

// Данные слотов Гето для компактной панели в HUD (для Визуалиста)
function getGetoSlotHudList(p) {
  if (!p || !p.isPlayer || p.heroClass !== 'geto') return [];
  const kb = window.GameSettings ? window.GameSettings.get().keybinds : {};
  const fmt = window.GameSettings ? window.GameSettings.formatKeyCode : (c) => c;
  const sel = p.getoSelectedSpirit || 0;
  const aliveKinds = new Set(getGetoAliveSpirits(p.id).map((s) => s.spiritKind));
  const cds = p.getoSpiritCds && typeof p.getoSpiritCds === 'object' ? p.getoSpiritCds : {};
  return GETO_SPIRIT_CATALOG.map((cfg, idx) => ({
    idx,
    kind: cfg.kind,
    name: cfg.name,
    shortName: cfg.shortName,
    tier: cfg.tier,
    color: cfg.color,
    selected: idx === sel,
    alive: aliveKinds.has(cfg.kind),
    cd: cds[cfg.kind] || 0,
    maxCd: cfg.tier === 'ult' ? 20 : 10,
    keyLabel: fmt(kb[`jjkSlot${idx + 1}`] || `Digit${idx + 1}`)
  }));
}

// Данные слотов Юты для компактной панели в HUD (для Визуалиста)
function getYutaSlotHudList(p) {
  if (!p || !p.isPlayer || p.heroClass !== 'yuta') return [];
  const kb = window.GameSettings ? window.GameSettings.get().keybinds : {};
  const fmt = window.GameSettings ? window.GameSettings.formatKeyCode : (c) => c;
  const pool = Array.isArray(p.yutaTechPool) ? p.yutaTechPool : [];
  const activeId = p.yutaCopiedTech || '';
  const inDom = hasActiveYutaDomain(p);
  const out = [];
  for (let idx = 0; idx < 4; idx++) {
    const techId = pool[idx] || '';
    const meta = techId ? getYutaTechMeta(techId) : null;
    const enhancedId = meta && inDom ? getYutaActiveEnhancedTech(p, techId) : null;
    out.push({
      idx,
      techId,
      name: meta ? meta.name : 'Пусто',
      shortName: meta ? meta.shortName : '—',
      color: meta ? meta.color : '#64748b',
      filled: !!meta,
      selected: !!meta && techId === activeId,
      enhanced: !!enhancedId,
      keyLabel: fmt(kb[`jjkSlot${idx + 1}`] || `Digit${idx + 1}`)
    });
  }
  return out;
}

// ============================================================================
// СУПЕР-ПРИЁМЫ 4-ГО СЛОТА: УЗУМАКИ ГЕТО (R) И ЛУЧ ЧИСТОЙ ЛЮБВИ ЮТЫ (R)
// ============================================================================
function tryGetoUzumaki(p, inp) {
  if ((p.getoSuperExhaustTimer || 0) > 0) {
    emitText(p.x, p.y - 30, `ПЕРЕГРУЗКА: ${p.getoSuperExhaustTimer.toFixed(1)}с`, '#a855f7', 0.88);
    return true;
  }
  if ((p.superSkillCd || 0) > 0) {
    emitText(p.x, p.y - 30, `УЗУМАКИ: ${p.superSkillCd.toFixed(1)}с`, '#c084fc', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  const alive = getGetoAliveSpirits(p.id);
  if (alive.length === 0) {
    emitText(p.x, p.y - 38, 'НУЖЕН ХОТЯ БЫ 1 ДУХ!', '#f472b6', 1.02);
    return true;
  }

  const ultCount = alive.filter((s) => s.spiritTier === 'ult').length;
  const normCount = alive.length - ultCount;
  const isPvp = gameMode === 'pvp';

  let tier = 1;
  let dmg = isPvp ? 40 : 50;
  let radius = 115;
  if (ultCount >= 2 || (ultCount >= 1 && normCount >= 3)) {
    tier = 4;
    dmg = isPvp ? 86 : 110;
    radius = 215;
  } else if (ultCount === 1 && normCount >= 1) {
    tier = 4;
    dmg = isPvp ? 76 : 98;
    radius = 195;
  } else if (ultCount === 1) {
    tier = 3;
    dmg = isPvp ? 68 : 86;
    radius = 170;
  } else if (normCount >= 2) {
    tier = 2;
    dmg = isPvp ? 58 : 74;
    radius = 150;
  }

  const aim = inp && typeof inp.aim === 'number' ? inp.aim : p.angle;
  const aimD = clamp((inp && inp.aimDist) || 260, 80, 360);
  const tx = clamp(p.x + Math.cos(aim) * aimD, TILE + 36, WORLD_W - TILE - 36);
  const ty = clamp(p.y + Math.sin(aim) * aimD, TILE + 36, WORLD_H - TILE - 36);

  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'geto_uzumaki_cast';
  p.stateTimer = 0;
  p.stateDuration = 0.95;
  p.superCastTimer = 0.95;
  p.superCastMax = 0.95;
  p.superCastKind = 'geto_uzumaki';
  p.superCastX = tx;
  p.superCastY = ty;
  p.superCastAngle = aim;
  p.angle = aim;
  p.getoUzumakiTier = tier;
  p.getoUzumakiDmg = dmg;
  p.getoUzumakiRadius = radius;
  p.getoUzumakiSpiritIds = alive.map((s) => s.id);

  jjkSuperSeqId++;
  const fxId = `sfx${jjkSuperSeqId}`;
  p._getoUzumakiFxId = fxId;
  jjkSuperEffects.push({
    id: fxId,
    kind: 'geto_uzumaki',
    phase: 'charge',
    ownerId: p.id,
    x: p.x + Math.cos(aim) * 52,
    y: p.y + Math.sin(aim) * 52,
    x2: tx,
    y2: ty,
    angle: aim,
    radius,
    tier,
    dmg,
    timer: 0.95,
    maxTimer: 0.95,
    color: tier >= 4 ? '#e879f9' : '#a855f7'
  });

  emitSfx('bossRoar');
  emitParticles(p.x, p.y, '#a855f7', 22, 40, 180, 0.22, 0.5, 3.6);
  emitText(p.x, p.y - 48, tier >= 4 ? 'ПИКОВЫЙ УЗУМАКИ!' : `МАКСИМУМ: УЗУМАКИ (T${tier})!`, '#e879f9', 1.22);
  emitLog(`${p.name} сжимает проклятых духов в «Максимум: Узумаки» (тир ${tier})!`, 'blood');
  return true;
}

function launchGetoUzumakiShot(p) {
  const aim = p.superCastAngle !== undefined ? p.superCastAngle : p.angle;
  const sx = p.x + Math.cos(aim) * 52;
  const sy = p.y + Math.sin(aim) * 52;
  const tx = p.superCastX || clamp(p.x + Math.cos(aim) * 260, TILE + 36, WORLD_W - TILE - 36);
  const ty = p.superCastY || clamp(p.y + Math.sin(aim) * 260, TILE + 36, WORLD_H - TILE - 36);

  // Пересчитываем фактический состав живых духов в момент завершения каста!
  const alive = getGetoAliveSpirits(p.id);
  const existing = jjkSuperEffects.find((fx) => fx.id === p._getoUzumakiFxId);
  if (alive.length === 0) {
    if (existing) existing.timer = 0;
    p.superSkillCd = 30.0 * getAltarCooldownMult(p);
    p.superCastTimer = 0;
    p.superCastKind = '';
    emitSfx('guardBreak');
    emitText(p.x, p.y - 46, 'ДУХИ УНИЧТОЖЕНЫ!', '#f87171', 1.12);
    emitLog(`${p.name}: все духи уничтожены во время каста «Узумаки» (возврат 50% КД, без перегрузки).`, 'steel');
    return;
  }

  let ultCount = 0;
  let normCount = 0;
  for (const sp of alive) {
    if (sp.spiritTier === 'ult') ultCount++;
    else normCount++;
  }
  const isPvp = gameMode === 'pvp';
  let tier = 1;
  let dmg = isPvp ? 40 : 50;
  let radius = 115;
  if (ultCount >= 2 || (ultCount >= 1 && normCount >= 3)) {
    tier = 4;
    dmg = isPvp ? 86 : 110;
    radius = 215;
  } else if (ultCount === 1 && normCount >= 1) {
    tier = 4;
    dmg = isPvp ? 76 : 98;
    radius = 195;
  } else if (ultCount === 1) {
    tier = 3;
    dmg = isPvp ? 68 : 86;
    radius = 170;
  } else if (normCount >= 2) {
    tier = 2;
    dmg = isPvp ? 58 : 74;
    radius = 150;
  }
  p.getoUzumakiTier = tier;
  p.getoUzumakiDmg = dmg;
  p.getoUzumakiRadius = radius;

  // Поглощаем всех живых духов Гето и вешаем половинный КД (5с / 10с, как при добровольной замене)
  for (const sp of alive) {
    sp._dissolvedVoluntary = true;
    sp._getoCdApplied = true;
    setGetoSpiritCooldown(p, sp.spiritKind, sp.spiritTier, true);
    sp.state = 'dead';
    sp.hp = 0;
    emitParticles(sp.x, sp.y, '#a855f7', 12, 30, 140, 0.16, 0.36, 3.0);
  }

  // Расплата: КД 60с, остаётся ровно на 1 перекат (сразу регенерирует), 3.0с без призывов/техник
  const gHero = window.HeroCatalog.getHero(p.heroClass);
  p.superSkillCd = 60.0 * getAltarCooldownMult(p);
  p.stamina = Math.min(p.maxStamina, Math.max(24, (gHero && gHero.dodgeCost) || p.dodgeCost || 24));
  p.staminaDelay = 0;
  p.exhaustedTimer = 0;
  p.getoSuperExhaustTimer = 3.0;
  p.superCastTimer = 0;
  p.superCastKind = '';

  if (existing) {
    existing.phase = 'fire';
    existing.x = sx;
    existing.y = sy;
    existing.sx = sx;
    existing.sy = sy;
    existing.x2 = tx;
    existing.y2 = ty;
    existing.angle = Math.atan2(ty - sy, tx - sx);
    existing.timer = 0.28;
    existing.maxTimer = 0.28;
    existing.dmg = dmg;
    existing.radius = radius;
    existing.tier = tier;
    existing.color = tier >= 4 ? '#e879f9' : '#a855f7';
  } else {
    jjkSuperSeqId++;
    jjkSuperEffects.push({
      id: `sfx${jjkSuperSeqId}`,
      kind: 'geto_uzumaki',
      phase: 'fire',
      ownerId: p.id,
      x: sx,
      y: sy,
      sx,
      sy,
      x2: tx,
      y2: ty,
      angle: Math.atan2(ty - sy, tx - sx),
      radius,
      tier,
      dmg,
      timer: 0.28,
      maxTimer: 0.28,
      color: tier >= 4 ? '#e879f9' : '#a855f7'
    });
  }

  emitSfx('fireball');
  emitShake(8.0, 0.22);
  emitText(p.x, p.y - 44, 'ПЕРЕГРУЗКА! (3.0с)', '#c084fc', 1.02);
}

function detonateGetoUzumaki(fx) {
  const owner = players.find((pl) => pl && pl.id === fx.ownerId) || {
    id: fx.ownerId,
    name: 'Сугуру Гето',
    isPlayer: true,
    heroClass: 'geto',
    team: fx.ownerId,
    x: fx.x2,
    y: fx.y2
  };
  const cx = fx.x2;
  const cy = fx.y2;
  const rad = fx.radius || 110;
  const dmg = fx.dmg || 42;
  const tier = fx.tier || 1;

  fx.phase = 'explode';
  fx.x = cx;
  fx.y = cy;
  fx.timer = 0.65;
  fx.maxTimer = 0.65;

  emitSfx('fireHit');
  emitSfx('bossRoar');
  emitShake(tier >= 4 ? 14.0 : 9.5, tier >= 4 ? 0.42 : 0.28);
  emitHitCinematic(cx, cy, tier >= 4 ? 0.48 : 0.34);
  emitImpactCrater(cx, cy, Math.min(96, Math.round(rad * 0.48)), 'fire');
  emitFireRing(cx, cy, rad, 0.4, 'purple');
  emitParticles(cx, cy, '#a855f7', 34, 65, 310, 0.24, 0.62, 4.4);
  emitParticles(cx, cy, '#f5d0fe', 20, 45, 220, 0.18, 0.48, 3.6);

  // Тотемы Колосса
  for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
    const tot = colossusTotems[ti];
    if (tot.hp > 0 && dist(cx, cy, tot.x, tot.y) <= rad + tot.radius) {
      hitColossusTotem(tot, owner);
    }
  }

  for (const cand of [...players, ...enemies]) {
    if (cand.id === owner.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
    if (isFriendly(owner, cand)) continue;
    const d = dist(cx, cy, cand.x, cand.y);
    if (d <= rad + cand.radius) {
      // Гравитационное схлопывание к центру воронки (особенно сильное на Пиковом Узумаки)
      if (d > 10) {
        const pullAng = Math.atan2(cy - cand.y, cx - cand.x);
        const pullF = cand.isBoss ? 0.3 : tier >= 4 ? 0.85 : 0.55;
        const step = Math.min(d - 8, rad * 0.45) * pullF;
        cand.x += Math.cos(pullAng) * step;
        cand.y += Math.sin(pullAng) * step;
        cand.vx += Math.cos(pullAng) * (tier >= 4 ? 260 : 160) * (cand.isBoss ? 0.35 : 1.0);
        cand.vy += Math.sin(pullAng) * (tier >= 4 ? 260 : 160) * (cand.isBoss ? 0.35 : 1.0);
        resolveCircleRects(cand);
      }
      const dealt = applyJjkDirectDamage(owner, cand, dmg, {
        dmgType: 'ranged',
        dmgCategory: 'geto_spirits',
        pierceArmorRatio: tier >= 4 ? 0.6 : 0.35,
        pierceBarrier: tier >= 3,
        isHeavyOrSkill: true
      });
      if (dealt > 0) {
        stats.hitsLanded++;
        emitText(cand.x, cand.y - 32, `-${dealt} УЗУМАКИ!`, '#e879f9', tier >= 4 ? 1.24 : 1.1);
      }
    }
  }
}

function tryYutaLoveBeam(p, inp) {
  if ((p.yutaRikaCooldown || 0) > 0) {
    emitText(p.x, p.y - 32, `РИКА ВОССТАНАВЛИВАЕТСЯ (${p.yutaRikaCooldown.toFixed(1)}с)!`, '#f472b6', 0.9);
    return true;
  }
  if ((p.superSkillCd || 0) > 0) {
    emitText(p.x, p.y - 30, `ЛУЧ ЛЮБВИ: ${p.superSkillCd.toFixed(1)}с`, '#f472b6', 0.85);
    return true;
  }
  if (p.state !== 'idle' && p.state !== 'recovery') return true;

  const aim = inp && typeof inp.aim === 'number' ? inp.aim : p.angle;
  p.blocking = false;
  p.blockHoldDuration = 0;
  p.state = 'yuta_beam_cast';
  p.stateTimer = 0;
  p.stateDuration = 1.05;
  p.superCastTimer = 1.05;
  p.superCastMax = 1.05;
  p.superCastKind = 'yuta_love_beam';
  p.superCastAngle = aim;
  p.angle = aim;

  // Рика выдвигается вперёд рядом с Ютой
  p.yutaRikaX = p.x + Math.cos(aim) * 34 - Math.sin(aim) * 18;
  p.yutaRikaY = p.y + Math.sin(aim) * 34 + Math.cos(aim) * 18;

  jjkSuperSeqId++;
  const fxId = `sfx${jjkSuperSeqId}`;
  p._yutaBeamFxId = fxId;
  jjkSuperEffects.push({
    id: fxId,
    kind: 'yuta_love_beam',
    phase: 'charge',
    ownerId: p.id,
    x: p.x + Math.cos(aim) * 38,
    y: p.y + Math.sin(aim) * 38,
    x2: p.x + Math.cos(aim) * 1100,
    y2: p.y + Math.sin(aim) * 1100,
    angle: aim,
    length: 1100,
    halfWidth: 56,
    timer: 1.05,
    maxTimer: 1.05,
    color: '#f472b6'
  });

  emitSfx('bossRoar');
  emitParticles(p.x, p.y, '#f472b6', 20, 35, 165, 0.22, 0.5, 3.4);
  emitText(p.x, p.y - 48, 'ЛУЧ ЧИСТОЙ ЛЮБВИ!', '#fbcfe8', 1.24);
  emitLog(`${p.name} и Рика концентрируют «Луч Чистой Любви»!`, 'gold');
  return true;
}

function fireYutaLoveBeam(p) {
  const aim = p.superCastAngle !== undefined ? p.superCastAngle : p.angle;
  const sx = p.x + Math.cos(aim) * 34;
  const sy = p.y + Math.sin(aim) * 34;
  const len = 1100;
  const ex = sx + Math.cos(aim) * len;
  const ey = sy + Math.sin(aim) * len;

  // Расплата: КД 60с, остаётся ровно на 1 перекат (сразу регенерирует), Рика уходит на восстановление на 5.0с!
  const yHero = window.HeroCatalog.getHero(p.heroClass);
  p.superSkillCd = 60.0 * getAltarCooldownMult(p);
  p.stamina = Math.min(p.maxStamina, Math.max(24, (yHero && yHero.dodgeCost) || p.dodgeCost || 24));
  p.staminaDelay = 0;
  p.exhaustedTimer = 0;
  p.yutaRikaCooldown = 5.0;
  p.superCastTimer = 0;
  p.superCastKind = '';

  const existing = jjkSuperEffects.find((fx) => fx.id === p._yutaBeamFxId);
  const fxObj = existing || {
    id: `sfx${++jjkSuperSeqId}`,
    kind: 'yuta_love_beam',
    ownerId: p.id,
    color: '#f472b6'
  };
  fxObj.phase = 'fire';
  fxObj.x = sx;
  fxObj.y = sy;
  fxObj.x2 = ex;
  fxObj.y2 = ey;
  fxObj.angle = aim;
  fxObj.length = len;
  fxObj.halfWidth = 56;
  fxObj.timer = 0.65;
  fxObj.maxTimer = 0.65;
  fxObj.tickTimer = 0;
  fxObj.ticksLeft = 4;
  if (!existing) jjkSuperEffects.push(fxObj);

  emitSfx('fireHit');
  emitSfx('bossRoar');
  emitShake(12.0, 0.42);
  emitHitCinematic(sx + Math.cos(aim) * 140, sy + Math.sin(aim) * 140, 0.42);
  emitParticles(sx, sy, '#fbcfe8', 28, 60, 280, 0.22, 0.52, 4.2);
  emitText(p.x, p.y - 46, 'РИКА ВОССТАНАВЛИВАЕТСЯ! (5.0с)', '#f472b6', 1.06);
}

function tryJjkPack4SuperSkill(p, inp) {
  if (p.heroClass === 'geto') {
    return tryGetoUzumaki(p, inp);
  }
  if (p.heroClass === 'yuta') {
    return tryYutaLoveBeam(p, inp);
  }
  return false;
}

function updateJjkPack4PlayerCustomState(p, inp, ix, iy, dt) {
  if (p.state === 'geto_uzumaki_cast') {
    p.superCastTimer = Math.max(0, (p.superCastTimer || 0) - dt);
    p.angle = rotateToward(p.angle, inp.aim, 8 * dt);
    p.superCastAngle = p.angle;
    const aimD = clamp((inp && inp.aimDist) || 260, 80, 360);
    p.superCastX = clamp(p.x + Math.cos(p.angle) * aimD, TILE + 36, WORLD_W - TILE - 36);
    p.superCastY = clamp(p.y + Math.sin(p.angle) * aimD, TILE + 36, WORLD_H - TILE - 36);
    const slowSpd = (p.moveSpeed || 200) * 0.25;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);

    const vortexX = p.x + Math.cos(p.angle) * 52;
    const vortexY = p.y + Math.sin(p.angle) * 52;
    const fx = jjkSuperEffects.find((f) => f.id === p._getoUzumakiFxId);
    if (fx && fx.phase === 'charge') {
      fx.x = vortexX;
      fx.y = vortexY;
      fx.x2 = p.superCastX;
      fx.y2 = p.superCastY;
      fx.angle = p.angle;
      fx.timer = p.superCastTimer;
    }

    // Притягиваем живых духов Гето в спиральную воронку
    const alive = getGetoAliveSpirits(p.id);
    for (const sp of alive) {
      const a = Math.atan2(vortexY - sp.y, vortexX - sp.x);
      sp.x = lerp(sp.x, vortexX, clamp(dt * 4.5, 0, 1));
      sp.y = lerp(sp.y, vortexY, clamp(dt * 4.5, 0, 1));
      sp.vx = Math.cos(a) * 180;
      sp.vy = Math.sin(a) * 180;
    }

    if (Math.random() < 26 * dt) {
      emitParticles(vortexX, vortexY, '#c084fc', 1, 20, 120, 0.14, 0.34, 3.2);
    }
    if (p.superCastTimer <= 0) {
      launchGetoUzumakiShot(p);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.28;
    }
    return true;
  }

  if (p.state === 'yuta_beam_cast') {
    p.superCastTimer = Math.max(0, (p.superCastTimer || 0) - dt);
    p.angle = rotateToward(p.angle, inp.aim, 5.5 * dt);
    p.superCastAngle = p.angle;
    const slowSpd = (p.moveSpeed || 206) * 0.2;
    p.vx = lerp(p.vx, ix * slowSpd, 10 * dt);
    p.vy = lerp(p.vy, iy * slowSpd, 10 * dt);

    p.yutaRikaX = p.x + Math.cos(p.angle) * 34 - Math.sin(p.angle) * 18;
    p.yutaRikaY = p.y + Math.sin(p.angle) * 34 + Math.cos(p.angle) * 18;
    const sx = p.x + Math.cos(p.angle) * 38;
    const sy = p.y + Math.sin(p.angle) * 38;
    const fx = jjkSuperEffects.find((f) => f.id === p._yutaBeamFxId);
    if (fx && fx.phase === 'charge') {
      fx.x = sx;
      fx.y = sy;
      fx.x2 = sx + Math.cos(p.angle) * 1100;
      fx.y2 = sy + Math.sin(p.angle) * 1100;
      fx.angle = p.angle;
      fx.timer = p.superCastTimer;
    }
    if (Math.random() < 30 * dt) {
      emitParticles(sx, sy, Math.random() < 0.5 ? '#fbcfe8' : '#f472b6', 1, 20, 110, 0.14, 0.3, 3.2);
    }
    if (p.superCastTimer <= 0) {
      fireYutaLoveBeam(p);
      p.state = 'recovery';
      p.stateTimer = 0;
      p.stateDuration = 0.35;
    }
    return true;
  }

  return false;
}

function tryJjkPack4PlayerAlt(p, inp) {
  if (p.heroClass === 'yuta') {
    return tryYutaRikaStrike(p, inp.aim);
  }
  if (p.heroClass === 'geto') {
    return tryGetoSummonSpirit(p, inp.aim);
  }
  return false;
}

function tryJjkPack4PlayerSkill(p, aimAngle) {
  if (p.heroClass === 'yuta') {
    return tryYutaDomain(p, aimAngle);
  }
  if (p.heroClass === 'geto') {
    return tryGetoDomain(p, aimAngle);
  }
  return false;
}

function updateJjkPack4PlayerPreState(p, _inp, dt) {
  if (!p) return;
  p.yutaCopyCd = Math.max(0, (p.yutaCopyCd || 0) - dt);
  p.yutaRikaCooldown = Math.max(0, (p.yutaRikaCooldown || 0) - dt);
  p.getoSwapCd = Math.max(0, (p.getoSwapCd || 0) - dt);
  p.getoSwitchCd = Math.max(0, (p.getoSwitchCd || 0) - dt);
  p.getoSuperExhaustTimer = Math.max(0, (p.getoSuperExhaustTimer || 0) - dt);
  if (isDevInfSkillsFor(p)) {
    p.yutaCopyCd = 0;
    p.yutaRikaCooldown = 0;
    p.getoSwapCd = 0;
    p.getoSuperExhaustTimer = 0;
    p.getoSpiritCds = {};
  } else if (p.getoSpiritCds && typeof p.getoSpiritCds === 'object') {
    for (const k of Object.keys(p.getoSpiritCds)) {
      const rem = (p.getoSpiritCds[k] || 0) - dt;
      if (rem <= 0) delete p.getoSpiritCds[k];
      else p.getoSpiritCds[k] = rem;
    }
  }

  // Плавное следование визуальной позиции Рики за Ютой (когда нет активного удара)
  if (p.heroClass === 'yuta') {
    if ((p.yutaRikaStrikeTimer || 0) > 0) {
      p.yutaRikaStrikeTimer = Math.max(0, p.yutaRikaStrikeTimer - dt);
    } else {
      const restAng = normalizeAngle((p.angle || 0) + 2.35);
      const tx = p.x + Math.cos(restAng) * 34;
      const ty = p.y + Math.sin(restAng) * 34;
      p.yutaRikaX = lerp(p.yutaRikaX !== undefined ? p.yutaRikaX : tx, tx, clamp(dt * 9, 0, 1));
      p.yutaRikaY = lerp(p.yutaRikaY !== undefined ? p.yutaRikaY : ty, ty, clamp(dt * 9, 0, 1));
    }
  }
}

function updateJjkPack4StatusEffects(e, dt) {
  if (!e || e.state === 'dead') return;
  if ((e.getoSlowTimer || 0) > 0) {
    e.getoSlowTimer = Math.max(0, e.getoSlowTimer - dt);
  }
}

function updateJjkPack4WorldEffects(dt) {
  // Обновление мировых супер-эффектов Пакета 4 (Узумаки Гето и Луч Чистой Любви Юты)
  if (typeof jjkSuperEffects !== 'undefined' && Array.isArray(jjkSuperEffects)) {
    for (let i = jjkSuperEffects.length - 1; i >= 0; i--) {
      const fx = jjkSuperEffects[i];
      if (!fx) continue;
      if (fx.kind === 'geto_uzumaki' && fx.phase === 'fire') {
        fx.timer -= dt;
        const prog = 1 - clamp(fx.timer / Math.max(0.01, fx.maxTimer || 0.28), 0, 1);
        fx.x = lerp(fx.sx !== undefined ? fx.sx : fx.x, fx.x2, prog);
        fx.y = lerp(fx.sy !== undefined ? fx.sy : fx.y, fx.y2, prog);
        if (Math.random() < 35 * dt) {
          emitParticles(fx.x, fx.y, '#c084fc', 1, 20, 110, 0.14, 0.3, 3.2);
        }
        if (fx.timer <= 0) {
          detonateGetoUzumaki(fx);
        }
      } else if (fx.kind === 'yuta_love_beam' && fx.phase === 'fire') {
        fx.timer -= dt;
        fx.tickTimer = (fx.tickTimer || 0) - dt;
        if (fx.tickTimer <= 0 && (fx.ticksLeft || 0) > 0) {
          fx.tickTimer = 0.16;
          fx.ticksLeft--;
          const owner = players.find((pl) => pl && pl.id === fx.ownerId) || {
            id: fx.ownerId,
            name: 'Юта Оккоцу',
            isPlayer: true,
            heroClass: 'yuta',
            team: fx.ownerId,
            x: fx.x,
            y: fx.y
          };
          const tickBase = gameMode === 'pvp' ? 14 : 18; // 4 тика = 56 PvP / 72 PvE
          const hw = fx.halfWidth || 56;
          // Луч Чистой Любви прожигает и разрушает каменные колонны на своём пути
          if (typeof pointToSegmentDist === 'function') {
            for (let oi = OBSTACLES.length - 1; oi >= 0; oi--) {
              const rect = OBSTACLES[oi];
              if (!rect || rect.kind !== 'pillar') continue;
              const cx = rect.x + rect.w * 0.5;
              const cy = rect.y + rect.h * 0.5;
              if (pointToSegmentDist(cx, cy, fx.x, fx.y, fx.x2, fx.y2) <= hw + Math.max(rect.w, rect.h) * 0.45) {
                emitDestroyPillar(rect, `${owner.name} и Рика испепелили каменную преграду Лучом Чистой Любви!`);
              }
            }
          }
          // Тотемы Колосса на линии луча
          for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
            const tot = colossusTotems[ti];
            if (
              tot.hp > 0 &&
              typeof pointToSegmentDist === 'function' &&
              pointToSegmentDist(tot.x, tot.y, fx.x, fx.y, fx.x2, fx.y2) <= hw + tot.radius
            ) {
              hitColossusTotem(tot, owner);
            }
          }
          for (const cand of [...players, ...enemies]) {
            if (cand.id === owner.id || cand.state === 'dead' || (cand.invulnTimer || 0) > 0) continue;
            if (isFriendly(owner, cand)) continue;
            if (
              typeof pointToSegmentDist === 'function' &&
              pointToSegmentDist(cand.x, cand.y, fx.x, fx.y, fx.x2, fx.y2) <= hw + cand.radius
            ) {
              // Частично пробивает блок: блок режет лишь 35% (остаётся 65%)
              const blockMult = cand.blocking || cand.state === 'guard' ? 0.65 : 1.0;
              const rawDmg = Math.max(1, Math.round(tickBase * blockMult));
              const dealt = applyJjkDirectDamage(owner, cand, rawDmg, {
                dmgType: 'ranged',
                dmgCategory: 'hakari_pure',
                pierceArmorRatio: 0.45,
                isHeavyOrSkill: true
              });
              if (dealt > 0) {
                stats.hitsLanded++;
                const kbMult = cand.isBoss ? 0.3 : 1.0;
                cand.vx += Math.cos(fx.angle) * 170 * kbMult;
                cand.vy += Math.sin(fx.angle) * 170 * kbMult;
                emitParticles(cand.x, cand.y, '#fbcfe8', 10, 35, 160, 0.14, 0.32, 3.0);
                emitText(cand.x, cand.y - 28, `-${dealt} ЛЮБОВЬ!`, '#f9a8d4', 1.05);
              }
            }
          }
        }
      }
    }
  }

  // Возврат лишних духов Гето без КД после окончания «Утробы проклятий»
  for (const p of players) {
    if (!p || p.state === 'dead' || p.heroClass !== 'geto') continue;
    const hasDomain = jjkDomains.some(
      (d) => d && d.kind === 'geto_domain' && d.ownerId === p.id && (d.timer || 0) > 0
    );
    if (hasDomain) continue;

    const alive = getGetoAliveSpirits(p.id).sort((a, b) => (a.spiritSpawnTime || 0) - (b.spiritSpawnTime || 0));
    if (alive.length <= 1) continue;

    const ults = alive.filter((s) => s.spiritTier === 'ult');
    const normals = alive.filter((s) => s.spiritTier !== 'ult');
    if ((ults.length > 0 && normals.length > 0) || ults.length > 1 || normals.length > 2) {
      const toReturn = [];
      if (ults.length > 0) {
        for (let k = 0; k < ults.length - 1; k++) toReturn.push(ults[k]);
        for (let k = 0; k < normals.length; k++) toReturn.push(normals[k]);
      } else {
        for (let k = 0; k < normals.length - 2; k++) toReturn.push(normals[k]);
      }
      for (const sp of toReturn) {
        sp._getoCdApplied = true;
        if (p.getoSpiritCds && sp.spiritKind) delete p.getoSpiritCds[sp.spiritKind];
        dissolveGetoSpirit(sp, false);
        emitText(sp.x, sp.y - 26, 'ВОЗВРАТ ДУХА', '#d8b4fe', 0.86);
      }
      if (toReturn.length > 0) {
        emitLog(`${p.name}: «Утроба проклятий» рассеялась — лишние духи возвращены без КД.`, 'gold');
      }
    }
  }

  // Удаляем погибших духов Гето из массива enemies, вешая персональный КД на вид духа
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e && e.isGetoSpirit && e.state === 'dead') {
      if (!e._getoCdApplied) {
        const owner = players.find((pl) => pl && pl.id === e.ownerId);
        if (owner) {
          setGetoSpiritCooldown(owner, e.spiritKind, e.spiritTier, !!e._dissolvedVoluntary);
        }
        e._getoCdApplied = true;
      }
      enemies.splice(i, 1);
    }
  }
}

function isJjkPack4Projectile(pr) {
  return !!(pr && pr.kind === 'jjk_geto_mini');
}

function updateJjkPack4ProjectileStep(pr, idx, dt) {
  pr.life -= dt;
  pr.x += pr.vx * dt;
  pr.y += pr.vy * dt;

  if (Math.random() < 0.7) {
    particles.push({
      x: pr.x + (Math.random() - 0.5) * 10,
      y: pr.y + (Math.random() - 0.5) * 10,
      vx: -pr.vx * 0.12 + (Math.random() - 0.5) * 30,
      vy: -pr.vy * 0.12 + (Math.random() - 0.5) * 30,
      life: 0.18,
      maxLife: 0.18,
      color: Math.random() < 0.5 ? '#a855f7' : '#d8b4fe',
      size: 2.6
    });
  }

  if (pr.life <= 0) {
    projectiles.splice(idx, 1);
    return;
  }

  // Коллизия со стенами/преградами
  let hitWall = false;
  for (const rect of OBSTACLES) {
    if (pointInRect(pr.x, pr.y, rect, pr.radius * 0.5)) {
      hitWall = true;
      break;
    }
  }
  if (hitWall) {
    emitParticles(pr.x, pr.y, '#a855f7', 8, 25, 110, 0.14, 0.3, 2.8);
    projectiles.splice(idx, 1);
    return;
  }

  // Восстанавливаем владельца (игрок Гето или его дух)
  const owner =
    players.find((pl) => pl.id === pr.ownerId) ||
    enemies.find((en) => en.id === pr.ownerId) || {
      id: pr.ownerId,
      name: pr.ownerName,
      isPlayer: pr.ownerIsPlayer,
      isGetoSpirit: !pr.ownerIsPlayer,
      ownerId: pr.team,
      heroClass: pr.ownerHeroClass || 'geto',
      team: pr.team,
      x: pr.x,
      y: pr.y
    };

  // Тотемы Колосса
  for (let ti = colossusTotems.length - 1; ti >= 0; ti--) {
    const tot = colossusTotems[ti];
    if (tot.hp > 0 && dist(pr.x, pr.y, tot.x, tot.y) <= pr.radius + tot.radius + 4) {
      hitColossusTotem(tot, owner);
      projectiles.splice(idx, 1);
      return;
    }
  }

  // Попадание по враждебным целям
  for (const cand of [...players, ...enemies]) {
    if (cand.id === pr.ownerId || cand.state === 'dead' || cand.invulnTimer > 0) continue;
    if (isFriendly(owner, cand)) continue;
    if (dist(pr.x, pr.y, cand.x, cand.y) <= pr.radius + cand.radius) {
      const dealt = applyJjkDirectDamage(owner, cand, pr.damage, {
        dmgType: 'ranged',
        dmgCategory: 'geto_spirits',
        isHeavyOrSkill: false
      });
      if (dealt > 0) {
        if (owner.isPlayer) stats.hitsLanded++;
        emitSfx('hit');
        emitParticles(cand.x, cand.y, '#a855f7', 12, 30, 140, 0.16, 0.34, 3.0);
        emitText(cand.x, cand.y - 26, `-${dealt}`, '#c084fc', 0.96);
      }
      projectiles.splice(idx, 1);
      return;
    }
  }
}

// ============================================================================
// БЕЗОПАСНЫЕ ФОЛЛБЭК-РЕНДЕРЫ ДО ПРИХОДА ВИЗУАЛИСТА (СПЕЦИАЛИСТ 2/2)
// ============================================================================
function drawJjkPack4DomainFallback(ctx, dom, time) {
  if (!dom || (dom.timer || 0) <= 0) return false;
  const fade = clamp(dom.timer / 0.5, 0, 1);
  const pulse = 0.5 + 0.5 * Math.sin((time || 0) * 8);

  if (dom.kind === 'yuta_domain') {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(46, 18, 42, 0.24)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.strokeStyle = `rgba(244, 114, 182, ${0.52 + pulse * 0.34})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
    ctx.restore();
    return true;
  }

  if (dom.kind === 'geto_domain') {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(28, 12, 48, 0.28)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.strokeStyle = `rgba(168, 85, 247, ${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
    ctx.restore();
    return true;
  }

  return false;
}

function drawJjkPack4OverlayFallback(ctx, time) {
  // Фоллбэк-силуэт Рики возле Юты (до подключения JjkPack4Renderer)
  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    if (!p || p.heroClass !== 'yuta' || p.state === 'dead' || (p.yutaRikaCooldown || 0) > 0) continue;
    const rx = p.yutaRikaX !== undefined ? p.yutaRikaX : p.x - 28;
    const ry = p.yutaRikaY !== undefined ? p.yutaRikaY : p.y - 24;
    const striking = (p.yutaRikaStrikeTimer || 0) > 0;
    const bob = Math.sin((time || 0) * 5 + i) * 3;
    ctx.save();
    ctx.translate(rx, ry + bob);
    ctx.fillStyle = striking ? 'rgba(244, 114, 182, 0.55)' : 'rgba(216, 180, 254, 0.42)';
    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, striking ? 20 : 14, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(4, -3, 2.4, 0, TAU);
    ctx.arc(4, 3, 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawJjkPack4ProjectileFallback(ctx, pr) {
  if (!pr || pr.kind !== 'jjk_geto_mini') return false;
  const r = pr.radius || 9;
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.8);
  g.addColorStop(0, '#f3e8ff');
  g.addColorStop(0.5, '#a855f7');
  g.addColorStop(1, 'rgba(88, 28, 135, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.8, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1e0a33';
  ctx.beginPath();
  ctx.arc(2.5, -2.5, 1.8, 0, TAU);
  ctx.arc(2.5, 2.5, 1.8, 0, TAU);
  ctx.fill();
  return true;
}
