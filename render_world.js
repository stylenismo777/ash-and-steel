'use strict';
// ОТРИСОВКА МИРА, ПОЛЯ БОЯ, СПЕЦЭФФЕКТОВ БОССОВ И КАТ-СЦЕН

// ============================================================================
// ОБНОВЛЕНИЕ ЭФФЕКТОВ И ЖАРОВЕН
// ============================================================================
function updateEffects(dt) {
  const th = currentMap.theme;
  for (const b of BRAZIERS) {
    if (Math.random() < 4.5 * dt) {
      particles.push({
        x: b.x + (Math.random() - 0.5) * 10,
        y: b.y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 22,
        vy: -18 - Math.random() * 28,
        life: 0.45 + Math.random() * 0.5,
        maxLife: 0.95,
        color: Math.random() < 0.5 ? th.sparkA : th.sparkB,
        size: 1.8 + Math.random() * 1.8
      });
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.isDebris) {
      p.vx *= Math.pow(0.28, dt);
      p.vy *= Math.pow(0.28, dt);
      p.vz = (p.vz || 0) - 520 * dt;
      p.z = (p.z || 0) + p.vz * dt;
      if (p.z < 0) {
        p.z = 0;
        if (Math.abs(p.vz) > 45) {
          p.vz = -p.vz * 0.42;
          p.vx *= 0.68;
          p.vy *= 0.68;
          p.vrot = (p.vrot || 0) * 0.6;
        } else {
          p.vz = 0;
          p.vx *= 0.5;
          p.vy *= 0.5;
          p.vrot = 0;
        }
      }
      p.rot = (p.rot || 0) + (p.vrot || 0) * dt;
    } else {
      p.vx *= Math.pow(0.18, dt);
      p.vy *= Math.pow(0.18, dt);
    }
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const f = floatingTexts[i];
    f.life -= dt;
    if (f.life <= 0) {
      floatingTexts.splice(i, 1);
      continue;
    }
    f.y += f.vy * dt;
    f.vy *= Math.pow(0.3, dt);
  }

  for (let i = ghosts.length - 1; i >= 0; i--) {
    ghosts[i].life -= dt;
    if (ghosts[i].life <= 0) ghosts.splice(i, 1);
  }

  for (let i = slashTrails.length - 1; i >= 0; i--) {
    slashTrails[i].life -= dt;
    if (slashTrails[i].life <= 0) slashTrails.splice(i, 1);
  }

  for (let i = fireRings.length - 1; i >= 0; i--) {
    fireRings[i].life -= dt;
    if (fireRings[i].life <= 0) fireRings.splice(i, 1);
  }

  if (typeof jjkBolts !== 'undefined' && Array.isArray(jjkBolts)) {
    for (let i = jjkBolts.length - 1; i >= 0; i--) {
      jjkBolts[i].life -= dt;
      if (jjkBolts[i].life <= 0) jjkBolts.splice(i, 1);
    }
  }

  if (typeof updateArenaFractures === 'function') {
    updateArenaFractures(dt);
  }
  if (typeof updateBarrelExplosions === 'function') {
    updateBarrelExplosions(dt);
  }
}

// ============================================================================
// ОТРИСОВКА
// ============================================================================
function drawBraziers() {
  window.VfxRenderer.drawBraziers(ctx, BRAZIERS, currentMap.theme, gameTime);
}

function getPlayerColors(pal) {
  if (pal === 'crimson') {
    return {
      dead: '#442624',
      cloak: '#4e2220',
      guard: '#8a6240',
      shieldFill: '#4d322c',
      shieldStroke: '#b08b68',
      armor: '#593e38',
      pauldron: '#8a6655',
      helm: '#8d7a70'
    };
  }
  if (pal === 'emerald') {
    return {
      dead: '#233b2e',
      cloak: '#1f422e',
      guard: '#5d8a68',
      shieldFill: '#284534',
      shieldStroke: '#7db58d',
      armor: '#324d3d',
      pauldron: '#4f7a60',
      helm: '#6b8a77'
    };
  }
  // steel (по умолчанию)
  return {
    dead: '#2d333b',
    cloak: '#232c38',
    guard: '#6c5a44',
    shieldFill: '#383e46',
    shieldStroke: '#8d8375',
    armor: '#4c545e',
    pauldron: '#68717d',
    helm: '#7b8490'
  };
}

function traceTrajectoryDist(x, y, angle, maxDist) {
  const step = 8;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  for (let d = 20; d <= maxDist; d += step) {
    const px = x + cosA * d;
    const py = y + sinA * d;
    for (const rect of OBSTACLES) {
      if (pointInRect(px, py, rect, 2)) return d;
    }
  }
  return maxDist;
}



function drawFireZones() {
  for (const fz of fireZones) {
    const ratio = clamp(fz.life / Math.max(0.01, fz.maxLife), 0, 1);
    const pulse = 0.85 + 0.15 * Math.sin(gameTime * 14 + fz.x);
    ctx.save();
    const g = ctx.createRadialGradient(fz.x, fz.y, 4, fz.x, fz.y, fz.radius);
    g.addColorStop(0, `rgba(255, 138, 42, ${0.38 * ratio * pulse})`);
    g.addColorStop(0.55, `rgba(214, 54, 24, ${0.26 * ratio * pulse})`);
    g.addColorStop(1, 'rgba(120, 18, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fz.x, fz.y, fz.radius, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 114, 42, ${0.42 * ratio})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(fz.x, fz.y, fz.radius * 0.92, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFireRings() {
  for (const r of fireRings) {
    const prog = 1 - clamp(r.life / Math.max(0.01, r.maxLife), 0, 1);
    const alpha = clamp(r.life / Math.max(0.01, r.maxLife), 0, 1);
    const ease = 1 - Math.pow(1 - prog, 2.2);
    const curRad = lerp(12, r.maxRadius, ease);
    const isDemon = r.theme === 'demon';
    const isRedDemon = r.theme === 'red_demon';
    const seed = Math.abs(Math.round((r.x || 0) * 19.3 + (r.y || 0) * 31.7 + (r.maxRadius || 80) * 7.1));
    const hash = (n) => {
      const s = Math.sin((seed + n) * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };

    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const outerRgb = isDemon ? '217, 30, 72' : isRedDemon ? '232, 88, 50' : '255, 74, 28';
    const midRgb = isDemon ? '255, 110, 43' : '255, 174, 48';
    const coreRgb = isDemon ? '255, 240, 168' : isRedDemon ? '255, 249, 204' : '255, 247, 189';
    const smokeRgb = isDemon ? '34, 14, 26' : isRedDemon ? '36, 16, 16' : '32, 26, 24';

    // 1. Горячее бело-жёлтое ядро в начале взрыва (prog < 0.25)
    if (prog < 0.25) {
      const fp = prog / 0.25;
      const coreAlpha = Math.pow(1 - fp, 1.35);
      const coreR = Math.max(10, r.maxRadius * (0.16 + 0.34 * (1 - Math.pow(1 - fp, 2))));
      const cg = ctx.createRadialGradient(0, 0, coreR * 0.06, 0, 0, coreR);
      cg.addColorStop(0, `rgba(255, 255, 246, ${(0.96 * coreAlpha).toFixed(3)})`);
      cg.addColorStop(0.35, `rgba(${coreRgb}, ${(0.82 * coreAlpha).toFixed(3)})`);
      cg.addColorStop(0.7, `rgba(${midRgb}, ${(0.45 * coreAlpha).toFixed(3)})`);
      cg.addColorStop(1, `rgba(${outerRgb}, 0)`);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, coreR, 0, TAU);
      ctx.fill();
    }

    // 2. Клубы тёмного дыма и пепла позади ударной волны
    const smokeCount = clamp(Math.round(r.maxRadius / 13), 8, 14);
    for (let i = 0; i < smokeCount; i++) {
      const h1 = hash(i * 5.7 + 1.3);
      const h2 = hash(i * 9.1 + 3.7);
      const sa = (i / smokeCount) * TAU + (h1 - 0.5) * 0.32;
      const sr = curRad * (0.64 + h2 * 0.24);
      const sx = Math.cos(sa) * sr;
      const sy = Math.sin(sa) * sr;
      const puffR = (9 + h1 * 13) * (0.55 + prog * 0.85);
      const pa = Math.pow(alpha, 1.1) * (0.34 + h2 * 0.16);
      const pg = ctx.createRadialGradient(sx, sy, puffR * 0.1, sx, sy, puffR);
      pg.addColorStop(0, `rgba(${smokeRgb}, ${(pa * 0.92).toFixed(3)})`);
      pg.addColorStop(0.6, `rgba(18, 14, 16, ${(pa * 0.48).toFixed(3)})`);
      pg.addColorStop(1, 'rgba(12, 10, 12, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(sx, sy, puffR, 0, TAU);
      ctx.fill();
    }

    // 3. Мягкое внутреннее тепловое свечение ударной волны
    const innerG = ctx.createRadialGradient(0, 0, Math.max(1, curRad * 0.42), 0, 0, Math.max(2, curRad * 1.04));
    innerG.addColorStop(0, 'rgba(0, 0, 0, 0)');
    innerG.addColorStop(0.72, `rgba(${outerRgb}, ${(alpha * 0.16).toFixed(3)})`);
    innerG.addColorStop(0.95, `rgba(${midRgb}, ${(alpha * 0.32).toFixed(3)})`);
    innerG.addColorStop(1, `rgba(${outerRgb}, 0)`);
    ctx.fillStyle = innerG;
    ctx.beginPath();
    ctx.arc(0, 0, curRad * 1.04, 0, TAU);
    ctx.fill();

    // 4. Рваный многоугольный огненный фронт с языками пламени
    const verts = 26;
    const polyPts = [];
    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * TAU;
      const h1 = hash(40 + i * 3.9);
      const h2 = hash(90 + i * 7.3);
      const flutter = Math.sin(prog * 14 + i * 1.7) * 0.035;
      const spike = i % 3 === 0 ? 0.08 * h2 : 0;
      const rr = curRad * (0.9 + h1 * 0.16 + spike + flutter);
      polyPts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, a, rr, h1, h2 });
    }

    const traceFront = () => {
      ctx.beginPath();
      for (let i = 0; i < polyPts.length; i++) {
        if (i === 0) ctx.moveTo(polyPts[i].x, polyPts[i].y);
        else ctx.lineTo(polyPts[i].x, polyPts[i].y);
      }
      ctx.closePath();
    };

    // Тёмная угольная подложка ударной кромки
    traceFront();
    ctx.strokeStyle = `rgba(18, 12, 14, ${(alpha * 0.62).toFixed(3)})`;
    ctx.lineWidth = 10.5 * alpha + 3.2;
    ctx.stroke();

    // Внешний алый/оранжевый огненный фронт
    traceFront();
    ctx.strokeStyle = `rgba(${outerRgb}, ${(alpha * 0.84).toFixed(3)})`;
    ctx.lineWidth = 7.4 * alpha + 2.2;
    ctx.stroke();

    // Средний жаркий огненный слой
    traceFront();
    ctx.strokeStyle = `rgba(${midRgb}, ${(alpha * 0.92).toFixed(3)})`;
    ctx.lineWidth = 4.4 * alpha + 1.3;
    ctx.stroke();

    // Тонкая раскалённая бело-жёлтая кромка
    traceFront();
    ctx.strokeStyle = `rgba(${coreRgb}, ${(alpha * 0.96).toFixed(3)})`;
    ctx.lineWidth = 2.0 * alpha + 0.65;
    ctx.stroke();

    // Вырывающиеся наружу острые языки пламени
    const tongueStep = 3;
    for (let i = 0; i < polyPts.length; i += tongueStep) {
      const pt = polyPts[i];
      const flameLen = (8 + pt.h2 * 14) * (0.45 + alpha * 0.55);
      const halfW = (3.4 + pt.h1 * 2.8) * (0.4 + alpha * 0.6);
      const ca = Math.cos(pt.a);
      const sa = Math.sin(pt.a);
      const px = -sa;
      const py = ca;
      const tipX = pt.x + ca * flameLen;
      const tipY = pt.y + sa * flameLen;

      ctx.fillStyle = `rgba(${outerRgb}, ${(alpha * 0.78).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(pt.x + px * halfW, pt.y + py * halfW);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(pt.x - px * halfW, pt.y - py * halfW);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = `rgba(${coreRgb}, ${(alpha * 0.82).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(pt.x + px * halfW * 0.45, pt.y + py * halfW * 0.45);
      ctx.lineTo(pt.x + ca * flameLen * 0.58, pt.y + sa * flameLen * 0.58);
      ctx.lineTo(pt.x - px * halfW * 0.45, pt.y - py * halfW * 0.45);
      ctx.closePath();
      ctx.fill();
    }

    // 5. Искры, летящие по касательной от ударного фронта
    const sparkCount = clamp(Math.round(r.maxRadius / 10), 10, 16);
    for (let i = 0; i < sparkCount; i++) {
      const h1 = hash(160 + i * 4.7);
      const h2 = hash(210 + i * 8.3);
      const spinSign = i % 2 === 0 ? 1 : -1;
      const baseA = (i / sparkCount) * TAU + h1 * 0.5;
      const tangShift = spinSign * (0.28 + h2 * 0.35) * prog;
      const sa = baseA + tangShift;
      const sr = curRad * (0.86 + h2 * 0.24) + prog * (10 + h1 * 18);
      const sx = Math.cos(sa) * sr;
      const sy = Math.sin(sa) * sr;
      const moveA = sa + spinSign * 0.62;
      const tailL = (5.5 + h1 * 7.5) * (0.35 + alpha * 0.65);

      ctx.strokeStyle = i % 3 === 0
        ? `rgba(${coreRgb}, ${(alpha * 0.95).toFixed(3)})`
        : `rgba(${midRgb}, ${(alpha * 0.88).toFixed(3)})`;
      ctx.lineWidth = 1.1 + h2 * 1.1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - Math.cos(moveA) * tailL, sy - Math.sin(moveA) * tailL);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawMagmaWalls() {
  for (const mw of magmaWalls) {
    const fade = clamp(mw.life / 0.5, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 10);
    const a0 = mw.angle - mw.halfArc;
    const a1 = mw.angle + mw.halfArc;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.lineCap = 'round';

    ctx.strokeStyle = `rgba(255, 88, 28, ${0.28 + pulse * 0.16})`;
    ctx.lineWidth = mw.thickness + 14;
    ctx.beginPath();
    ctx.arc(mw.x, mw.y, mw.radius, a0, a1);
    ctx.stroke();

    ctx.strokeStyle = '#361914';
    ctx.lineWidth = mw.thickness;
    ctx.beginPath();
    ctx.arc(mw.x, mw.y, mw.radius, a0, a1);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, ${138 + Math.round(pulse * 65)}, 42, 0.94)`;
    ctx.lineWidth = mw.thickness * 0.44;
    ctx.beginPath();
    ctx.arc(mw.x, mw.y, mw.radius, a0, a1);
    ctx.stroke();
    ctx.restore();
  }
}

function drawArcherClones() {
  for (const cl of archerClones) {
    const fade = clamp(cl.life / 0.5, 0, 1);
    const lifeRatio = clamp(cl.life / Math.max(0.1, cl.maxLife), 0, 1);
    ctx.save();
    ctx.translate(cl.x, cl.y);
    ctx.globalAlpha = 0.72 * fade;

    ctx.strokeStyle = 'rgba(130, 224, 148, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, cl.radius + 7, -PI * 0.5, -PI * 0.5 + TAU * lifeRatio);
    ctx.stroke();

    ctx.rotate(cl.angle);
    ctx.fillStyle = '#243d2a';
    ctx.strokeStyle = '#8fe09c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 14, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#9ae092';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(10, 0, 14, -1.0, 1.0);
    ctx.stroke();

    ctx.fillStyle = '#33523a';
    ctx.beginPath();
    ctx.arc(2, 0, 7.5, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (cl.ownerId === getMyPlayerId()) {
      const skBind =
        window.GameSettings && typeof window.GameSettings.getBind === 'function'
          ? window.GameSettings.getBind('skill')
          : window.GameSettings && window.GameSettings.get && window.GameSettings.get().keybinds
            ? window.GameSettings.get().keybinds.skill
            : 'KeyE';
      const skKey =
        window.GameSettings && typeof window.GameSettings.formatKeyCode === 'function'
          ? window.GameSettings.formatKeyCode(skBind || 'KeyE')
          : 'E';
      ctx.save();
      ctx.font = 'bold 10px Consolas, "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#aef2b8';
      ctx.fillText(`КЛОН [${skKey} — ОБМЕН]`, cl.x, cl.y - cl.radius - 13);
      ctx.restore();
    }
  }
}

function drawGroundWaves() {
  for (const gw of groundWaves) {
    ctx.save();
    const cosA = Math.cos(gw.angle);
    const sinA = Math.sin(gw.angle);
    const perpX = -sinA;
    const perpY = cosA;
    const len = Math.max(14, dist(gw.startX, gw.startY, gw.x, gw.y));
    const isDemon = gw.theme === 'demon';
    const isRedDemon = gw.theme === 'red_demon';

    // Цветовая палитра для всех 3 тем разлома ('flame', 'demon', 'red_demon')
    const pal = isDemon
      ? {
          chasm: 'rgba(22, 5, 16, 0.86)',
          edge: 'rgba(64, 14, 42, 0.65)',
          glow: 'rgba(225, 42, 114, ',
          core: 'rgba(255, 198, 224, ',
          shardA: '#42182c',
          shardB: '#280f1b',
          shardRim: '#ff4d8c'
        }
      : isRedDemon
        ? {
            chasm: 'rgba(26, 5, 7, 0.88)',
            edge: 'rgba(78, 12, 18, 0.68)',
            glow: 'rgba(255, 36, 64, ',
            core: 'rgba(255, 220, 226, ',
            shardA: '#4a1418',
            shardB: '#2c0b0f',
            shardRim: '#ff3858'
          }
        : {
            chasm: 'rgba(16, 10, 8, 0.84)',
            edge: 'rgba(56, 36, 24, 0.62)',
            glow: 'rgba(255, 96, 32, ',
            core: 'rgba(255, 226, 142, ',
            shardA: '#5c524a',
            shardB: '#3f3833',
            shardRim: '#ff9842'
          };

    // Детерминированный PRNG от gw.seed — геометрия разлома уникальна и не «плывёт» при движении фронта
    let s = (gw.seed ? Math.abs(Math.floor(gw.seed)) : Math.abs(Math.round(gw.startX * 31 + gw.startY * 17))) >>> 0;
    if (s === 0) s = 424242;
    const rnd = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const pulse = 0.88 + 0.12 * Math.sin(gameTime * 11 + (s % 97));

    // 1. Генерируем ломаную ось трещины с неравномерными сегментами, боковыми ветками и каменными плитами
    const nodes = [{ x: gw.startX, y: gw.startY, d: 0, wScale: 1.05 }];
    const branches = [];
    const slabs = [];
    let d = 0;
    let lat = 0;

    while (d < len) {
      const segLen = 17 + rnd() * 25;
      const nextD = d + segLen;
      const nextLat = clamp(lat * 0.5 + (rnd() - 0.5) * gw.width * 0.44, -gw.width * 0.27, gw.width * 0.27);
      const wScale = 0.72 + rnd() * 0.56;

      // Потребляем случайные числа для веток и осколков узла заранее, чтобы индекс PRNG не сбивался
      const hasBranch = rnd() < 0.76;
      const branchCount = hasBranch ? (rnd() < 0.38 ? 2 : 1) : 0;
      const bSpecs = [];
      for (let b = 0; b < branchCount; b++) {
        bSpecs.push({
          side: b === 0 ? (rnd() < 0.5 ? 1 : -1) : -1,
          angOff: 0.45 + rnd() * 0.72,
          len1: gw.width * (0.16 + rnd() * 0.22),
          len2: gw.width * (0.14 + rnd() * 0.2),
          bend: (rnd() - 0.5) * 0.75,
          w: 0.32 + rnd() * 0.24
        });
      }
      if (bSpecs.length === 2) bSpecs[1].side = -bSpecs[0].side;

      const hasSlab = rnd() < 0.7;
      const slabSpec = hasSlab
        ? {
            side: rnd() < 0.5 ? 1 : -1,
            distOff: gw.width * (0.16 + rnd() * 0.22),
            size: 5.5 + rnd() * 5.8,
            rot: rnd() * TAU,
            dark: rnd() < 0.45,
            verts: [0, 1, 2, 3, 4].map(() => ({ aOff: (rnd() - 0.5) * 0.42, rMul: 0.62 + rnd() * 0.52 }))
          }
        : null;

      if (nextD >= len) {
        const frac = (len - d) / Math.max(1, segLen);
        const endLat = lerp(lat, nextLat, frac) * 0.65;
        nodes.push({
          x: gw.startX + cosA * len + perpX * endLat,
          y: gw.startY + sinA * len + perpY * endLat,
          d: len,
          wScale: 0.35
        });
        break;
      }

      d = nextD;
      lat = nextLat;
      const nx = gw.startX + cosA * d + perpX * lat;
      const ny = gw.startY + sinA * d + perpY * lat;
      nodes.push({ x: nx, y: ny, d, wScale });

      const tipFade = clamp((len - d) / 48, 0.22, 1);
      for (const bs of bSpecs) {
        const a1 = gw.angle + bs.side * bs.angOff;
        const mx = nx + Math.cos(a1) * bs.len1 * tipFade;
        const my = ny + Math.sin(a1) * bs.len1 * tipFade;
        const a2 = a1 + bs.bend;
        const ex = mx + Math.cos(a2) * bs.len2 * tipFade;
        const ey = my + Math.sin(a2) * bs.len2 * tipFade;
        branches.push({ x0: nx, y0: ny, xm: mx, ym: my, x1: ex, y1: ey, w: bs.w * tipFade });
      }

      if (slabSpec) {
        slabs.push({
          x: nx + perpX * slabSpec.side * slabSpec.distOff,
          y: ny + perpY * slabSpec.side * slabSpec.distOff,
          size: slabSpec.size * (0.75 + 0.25 * tipFade),
          rot: slabSpec.rot,
          dark: slabSpec.dark,
          verts: slabSpec.verts
        });
      }
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Вспомогательная функция профиля ширины (толще в теле, сужается к фронту разлома)
    const segWidthProfile = (nodeDist, wScale) => {
      const t = clamp(nodeDist / Math.max(1, len), 0, 1);
      const startBulge = 0.86 + 0.24 * Math.sin(clamp(t * 1.35, 0, 1) * PI);
      const tipTaper = t > 0.72 ? lerp(1, 0.28, (t - 0.72) / 0.28) : 1;
      return startBulge * tipTaper * wScale;
    };

    // 2. Тёмная глубина рваной расщелины + выжженные края
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const prof = segWidthProfile((a.d + b.d) * 0.5, a.wScale);

      ctx.strokeStyle = pal.edge;
      ctx.lineWidth = gw.width * 0.48 * prof;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = pal.chasm;
      ctx.lineWidth = gw.width * 0.3 * prof;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // 3. Ветвящиеся боковые трещины (тёмная расщелина + тлеющая жила внутри)
    for (const br of branches) {
      ctx.strokeStyle = pal.chasm;
      ctx.lineWidth = Math.max(2.6, gw.width * 0.13 * br.w);
      ctx.beginPath();
      ctx.moveTo(br.x0, br.y0);
      ctx.lineTo(br.xm, br.ym);
      ctx.lineTo(br.x1, br.y1);
      ctx.stroke();

      ctx.strokeStyle = `${pal.glow}${(0.72 * pulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.4, gw.width * 0.065 * br.w);
      ctx.beginPath();
      ctx.moveTo(br.x0, br.y0);
      ctx.lineTo(br.xm, br.ym);
      ctx.lineTo(br.x1, br.y1);
      ctx.stroke();

      ctx.strokeStyle = `${pal.core}${(0.68 * pulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(0.8, 1.5 * br.w);
      ctx.beginPath();
      ctx.moveTo(br.x0, br.y0);
      ctx.lineTo(br.xm, br.ym);
      ctx.stroke();
    }

    // 4. Раскалённая / неоновая жила внутри главного разлома (переменная толщина)
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const prof = segWidthProfile((a.d + b.d) * 0.5, a.wScale);

      ctx.strokeStyle = `${pal.glow}${(0.86 * pulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(2.2, gw.width * 0.16 * prof);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = `${pal.core}${(0.92 * pulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.2, 3.6 * prof);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // 5. Вывернутые каменные плиты и осколки вдоль краёв разлома
    for (const sl of slabs) {
      ctx.fillStyle = sl.dark ? pal.shardB : pal.shardA;
      ctx.strokeStyle = pal.shardRim;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let v = 0; v < sl.verts.length; v++) {
        const va = sl.rot + (TAU * v) / sl.verts.length + sl.verts[v].aOff;
        const vr = sl.size * sl.verts[v].rMul;
        const vx = sl.x + Math.cos(va) * vr;
        const vy = sl.y + Math.sin(va) * vr;
        if (v === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 6. Вздымающиеся неровные каменные глыбы на фронте разлома
    const tipNode = nodes[nodes.length - 1];
    const frontCount = 4;
    for (let k = 0; k < frontCount; k++) {
      const frac = (k / (frontCount - 1) - 0.5) * 2; // -1..1
      const jitterOff = (rnd() - 0.5) * gw.width * 0.12;
      const off = frac * gw.width * 0.34 + jitterOff;
      const fwd = (rnd() - 0.35) * 12;
      const rx = tipNode.x + perpX * off + cosA * fwd;
      const ry = tipNode.y + perpY * off + sinA * fwd;
      const sz = (1 - Math.abs(frac) * 0.38) * (7.5 + rnd() * 4.5);
      const rot = gw.angle + frac * 0.55 + (rnd() - 0.5) * 0.6;
      const vCount = 4 + (k % 2);

      ctx.fillStyle = k === 1 || k === 2 ? pal.shardA : pal.shardB;
      ctx.strokeStyle = pal.shardRim;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      for (let v = 0; v < vCount; v++) {
        const va = rot + (TAU * v) / vCount + (rnd() - 0.5) * 0.45;
        const vr = sz * (v === 0 ? 1.25 : 0.65 + rnd() * 0.45);
        const vx = rx + Math.cos(va) * vr;
        const vy = ry + Math.sin(va) * vr;
        if (v === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ============================================================================
// ВИЗУАЛЬНЫЕ ЭФФЕКТЫ, АРСЕНАЛ И КАТ-СЦЕНЫ КОЛОССА / ДЕМОНА ПЕПЛА (ЕДИНЫЙ СТИЛЬ С render_colossus.js)
// ============================================================================
const COL_VFX_INK = '#120e10';
const COL_VFX_OBS = {
  hi: '#636873',
  mid: '#3a3d46',
  low: '#23252c',
  deep: '#131419'
};
const COL_VFX_LAVA = {
  core: '#fff7bd',
  mid: '#ffae30',
  hot: '#ff4a1c',
  deep: '#8c160c'
};
const COL_VFX_DEMON = {
  skin: '#5c1a26',
  shadow: '#380e17',
  core: '#fff0a8',
  mid: '#ff6e2b',
  edge: '#d91e48'
};
const COL_VFX_RED = {
  hi: '#e85832',
  mid: '#b5291d',
  deep: '#781614',
  boneHi: '#6b6362',
  boneMid: '#4a3532',
  boneDeep: '#170d0e',
  beamCore: '#fff9cc'
};

// Мягкое радиальное свечение без ctx.shadowBlur
function colDrawSoftGlow(x, y, r, inner, mid, outer) {
  if (r <= 0.5) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(0.52, mid);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// Демонические угловатые рунические глифы по окружности радиуса r
function colDrawRuneGlyphs(r, count, glyphSize, strokeColor, lineWidth) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth || 1.45;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < count; i++) {
    const a = (TAU / count) * i;
    ctx.save();
    ctx.translate(Math.cos(a) * r, Math.sin(a) * r);
    ctx.rotate(a + PI * 0.5);
    const sz = glyphSize;
    ctx.beginPath();
    if (i % 3 === 0) {
      // Острая руна-трезубец
      ctx.moveTo(0, -sz);
      ctx.lineTo(0, sz);
      ctx.moveTo(-sz * 0.65, -sz * 0.35);
      ctx.lineTo(0, sz * 0.25);
      ctx.lineTo(sz * 0.65, -sz * 0.35);
    } else if (i % 3 === 1) {
      // Демонический ромб с осью
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.58, 0);
      ctx.lineTo(0, sz);
      ctx.lineTo(-sz * 0.58, 0);
      ctx.closePath();
      ctx.moveTo(-sz * 0.35, 0);
      ctx.lineTo(sz * 0.35, 0);
    } else {
      // Угловатый зигзаг-клык
      ctx.moveTo(-sz * 0.6, -sz * 0.75);
      ctx.lineTo(sz * 0.45, -sz * 0.1);
      ctx.lineTo(-sz * 0.45, sz * 0.35);
      ctx.lineTo(sz * 0.55, sz * 0.85);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// 1. Кольца пламени на полу после раскрутки Колосса / Демона (3с, зона поражения: radius-34 .. radius)
function drawColossusFireRings() {
  for (const fr of colossusFireRings) {
    const a = clamp(fr.life / Math.max(0.01, fr.maxLife), 0, 1);
    const fade = clamp(a / 0.25, 0, 1);
    const pulse = 0.82 + 0.18 * Math.sin(gameTime * 13 + fr.x * 0.1);
    const isDemon = fr.theme === 'demon';
    const isRedDemon = fr.theme === 'red_demon';
    const outerR = fr.radius;
    const innerR = Math.max(12, fr.radius - 34);
    const midR = (outerR + innerR) * 0.5;
    const bandW = outerR - innerR;

    const cDeep = isDemon ? COL_VFX_DEMON.shadow : isRedDemon ? COL_VFX_RED.deep : COL_VFX_LAVA.deep;
    const cHot = isDemon ? COL_VFX_DEMON.edge : isRedDemon ? COL_VFX_RED.hi : COL_VFX_LAVA.hot;
    const cMid = isDemon ? COL_VFX_DEMON.mid : isRedDemon ? COL_VFX_LAVA.mid : COL_VFX_LAVA.mid;
    const cCore = isDemon ? COL_VFX_DEMON.core : isRedDemon ? COL_VFX_RED.beamCore : COL_VFX_LAVA.core;

    ctx.save();
    ctx.translate(fr.x, fr.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Обугленный обсидиановый след кольца
    ctx.strokeStyle = `rgba(18, 14, 16, ${(0.72 * fade).toFixed(3)})`;
    ctx.lineWidth = bandW + 4;
    ctx.beginPath();
    ctx.arc(0, 0, midR, 0, TAU);
    ctx.stroke();

    // Тлеющий угольный слой
    ctx.globalAlpha = 0.72 * fade;
    ctx.strokeStyle = cDeep;
    ctx.lineWidth = bandW - 2;
    ctx.beginPath();
    ctx.arc(0, 0, midR, 0, TAU);
    ctx.stroke();

    // Горячий слой лавы/пламени
    ctx.globalAlpha = 0.76 * fade * pulse;
    ctx.strokeStyle = cHot;
    ctx.lineWidth = bandW * 0.62;
    ctx.beginPath();
    ctx.arc(0, 0, midR, 0, TAU);
    ctx.stroke();

    // Бегущие языки пламени и раскалённые дуги по окружности
    const tongueCount = 18;
    for (let i = 0; i < tongueCount; i++) {
      const ang = (TAU / tongueCount) * i + gameTime * (i % 2 === 0 ? 0.65 : -0.45);
      const wave = Math.sin(gameTime * 11 + i * 1.9);
      const rPos = midR + wave * (bandW * 0.22);
      const tx = Math.cos(ang) * rPos;
      const ty = Math.sin(ang) * rPos;
      const flameR = (6.5 + (wave * 0.5 + 0.5) * 5.5) * fade;
      colDrawSoftGlow(
        tx,
        ty,
        flameR * 1.65,
        isDemon ? `rgba(255, 240, 168, ${(0.55 * fade).toFixed(3)})` : `rgba(255, 247, 189, ${(0.55 * fade).toFixed(3)})`,
        isDemon ? `rgba(255, 110, 43, ${(0.45 * fade).toFixed(3)})` : `rgba(255, 74, 28, ${(0.45 * fade).toFixed(3)})`,
        'rgba(140, 22, 12, 0)'
      );
      ctx.globalAlpha = 0.85 * fade;
      ctx.fillStyle = i % 2 === 0 ? cMid : cCore;
      ctx.beginPath();
      ctx.arc(tx, ty, 2.4 + (wave * 0.5 + 0.5) * 2.2, 0, TAU);
      ctx.fill();
    }

    // Раскалённая центральная жила
    ctx.globalAlpha = 0.88 * fade * pulse;
    ctx.strokeStyle = cCore;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([16, 10]);
    ctx.lineDashOffset = -gameTime * 38;
    ctx.beginPath();
    ctx.arc(0, 0, midR, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // Предельно чёткие границы поражения (внешняя и внутренняя кромки)
    ctx.globalAlpha = 0.92 * fade;
    ctx.strokeStyle = cMid;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, TAU);
    ctx.stroke();

    ctx.globalAlpha = 0.72 * fade;
    ctx.strokeStyle = cHot;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, TAU);
    ctx.stroke();

    ctx.restore();
  }
}

// 2. Обсидиановые тотемы барьера Колосса (сбиваются за 3 удара, чёткая индикация 3→2→1)
function drawColossusTotems() {
  if (colossusTotems.length === 0) return;
  const boss = enemies.find((en) => en.archetype === 'boss_knight' && en.state !== 'dead');

  // Связующие демонические потоки от каждого тотема к боссу + рунический щит неуязвимости на боссе
  if (boss) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 9.5);

    for (let ti = 0; ti < colossusTotems.length; ti++) {
      const tot = colossusTotems[ti];
      const dx = boss.x - tot.x;
      const dy = boss.y - tot.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / d;
      const ny = dx / d;
      const segs = 10;

      // Тёмно-багровая подложка луча связи
      ctx.strokeStyle = 'rgba(56, 14, 23, 0.55)';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const env = Math.sin(f * PI);
        const w = Math.sin(f * 12 - gameTime * 11 + ti * 1.7) * 7 * env;
        const px = tot.x + dx * f + nx * w;
        const py = tot.y + dy * f + ny * w;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Багрово-огненная нить
      ctx.strokeStyle = `rgba(217, 30, 72, ${(0.62 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Раскалённая сердцевина
      ctx.strokeStyle = `rgba(255, 240, 168, ${(0.55 + pulse * 0.28).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Бегущие сгустки энергии от тотема к боссу
      for (let k = 0; k < 2; k++) {
        const f = (gameTime * 0.85 + ti * 0.23 + k * 0.5) % 1;
        const env = Math.sin(f * PI);
        const w = Math.sin(f * 12 - gameTime * 11 + ti * 1.7) * 7 * env;
        const px = tot.x + dx * f + nx * w;
        const py = tot.y + dy * f + ny * w;
        colDrawSoftGlow(px, py, 7, 'rgba(255, 240, 168, 0.85)', 'rgba(255, 110, 43, 0.45)', 'rgba(180, 18, 62, 0)');
      }
    }

    // Многослойный рунический барьер неуязвимости вокруг босса
    const shieldR = boss.radius + 16;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    colDrawSoftGlow(
      0,
      0,
      shieldR + 18,
      'rgba(217, 30, 72, 0.14)',
      `rgba(255, 110, 43, ${(0.18 + pulse * 0.12).toFixed(3)})`,
      'rgba(180, 18, 62, 0)'
    );

    // Внешнее тёмное ink-кольцо барьера
    ctx.strokeStyle = 'rgba(18, 14, 16, 0.72)';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.arc(0, 0, shieldR, 0, TAU);
    ctx.stroke();

    // Багрово-огненная дуга щита
    ctx.strokeStyle = `rgba(217, 30, 72, ${(0.72 + pulse * 0.24).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, shieldR, 0, TAU);
    ctx.stroke();

    // Вращающийся шестиугольник-печать
    ctx.save();
    ctx.rotate(gameTime * 0.9);
    ctx.strokeStyle = `rgba(255, 110, 43, ${(0.65 + pulse * 0.25).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (TAU / 6) * i;
      const hx = Math.cos(a) * (shieldR - 2);
      const hy = Math.sin(a) * (shieldR - 2);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
    colDrawRuneGlyphs(shieldR + 7, 6, 4.2, `rgba(255, 240, 168, ${(0.55 + pulse * 0.35).toFixed(3)})`, 1.3);
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  // Сами обсидиановые шипастые тотемы (чёткий визуал 3 → 2 → 1 удара)
  for (let idx = 0; idx < colossusTotems.length; idx++) {
    const tot = colossusTotems[idx];
    const maxHp = Math.max(1, tot.maxHp || 3);
    const hp = clamp(tot.hp || 0, 0, maxHp);
    const dmgStage = maxHp - hp; // 0 = целый (3), 1 = треснутый (2), 2+ = критический (1)
    const hurt = (tot.hurtFlash || 0) > 0;
    const r = tot.radius || 19;
    const freq = dmgStage >= 2 ? 17 : dmgStage === 1 ? 11 : 7;
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * freq + idx * 1.9);
    const jitterX = dmgStage >= 2 ? Math.sin(gameTime * 42 + idx) * 1.1 : 0;
    const jitterY = dmgStage >= 2 ? Math.cos(gameTime * 37 + idx) * 0.9 : 0;

    ctx.save();
    ctx.translate(tot.x + jitterX, tot.y + jitterY);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Пульсирующая демоническая аура у основания + контактная тень
    colDrawSoftGlow(
      0,
      2,
      r + 17 + pulse * 5,
      `rgba(255, 110, 43, ${(0.32 + pulse * 0.16).toFixed(3)})`,
      `rgba(217, 30, 72, ${(0.22 + pulse * 0.1).toFixed(3)})`,
      'rgba(180, 18, 62, 0)'
    );

    ctx.fillStyle = 'rgba(10, 6, 8, 0.62)';
    ctx.beginPath();
    ctx.ellipse(0, 7, r + 5, r * 0.72, 0, 0, TAU);
    ctx.fill();

    // Тонкое руническое кольцо у подножия (чёткий габарит хитбокса тотема)
    ctx.strokeStyle = dmgStage >= 2
      ? `rgba(255, 240, 168, ${(0.65 + pulse * 0.32).toFixed(3)})`
      : `rgba(217, 30, 72, ${(0.55 + pulse * 0.3).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r + 3.5, 0, TAU);
    ctx.stroke();

    // 2. Четыре обсидиановых шипа-опоры по углам основания
    for (let s = 0; s < 4; s++) {
      const a = PI * 0.25 + (TAU / 4) * s;
      // При критическом уроне (1 удар остался) один из шипов уже отколот и сдвинут наружу
      const brokenShift = dmgStage >= 2 && s === 1 ? 4.5 : dmgStage >= 1 && s === 3 ? 2.2 : 0;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(brokenShift, 0);
      ctx.fillStyle = hurt ? '#ffffff' : COL_VFX_OBS.low;
      ctx.strokeStyle = COL_VFX_INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, -5.2);
      ctx.lineTo(r + 5.5, 0);
      ctx.lineTo(r * 0.55, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Светлая грань шипа
      if (!hurt) {
        ctx.fillStyle = COL_VFX_OBS.hi;
        ctx.beginPath();
        ctx.moveTo(r * 0.65, -3.4);
        ctx.lineTo(r + 3.2, 0);
        ctx.lineTo(r * 0.65, -0.4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Тело обсидианового гранёного обелиска (восьмиугольный кристалл-колонна, вид сверху)
    const bodyG = ctx.createRadialGradient(-4, -5, 2, 0, 0, r + 2);
    if (hurt) {
      bodyG.addColorStop(0, '#ffffff');
      bodyG.addColorStop(1, '#ffb0b8');
    } else {
      bodyG.addColorStop(0, COL_VFX_OBS.hi);
      bodyG.addColorStop(0.45, COL_VFX_OBS.mid);
      bodyG.addColorStop(0.82, COL_VFX_OBS.low);
      bodyG.addColorStop(1, COL_VFX_OBS.deep);
    }
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = COL_VFX_INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a = (TAU / sides) * i + PI / 8;
      const rad = i % 2 === 0 ? r * 0.94 : r * 0.82;
      const vx = Math.cos(a) * rad;
      const vy = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Внутренняя скошенная грань вершины обелиска
    ctx.fillStyle = hurt ? '#ffffff' : COL_VFX_OBS.deep;
    ctx.strokeStyle = COL_VFX_OBS.hi;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0, -12.5);
    ctx.lineTo(10.5, 0);
    ctx.lineTo(0, 12.5);
    ctx.lineTo(-10.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Светящиеся трещины по обсидиану в зависимости от полученных ударов (2 и 1 HP)
    if (dmgStage >= 1) {
      ctx.strokeStyle = COL_VFX_DEMON.mid;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-2, -4);
      ctx.lineTo(-9, -11);
      ctx.lineTo(-14, -8);
      ctx.moveTo(3, 5);
      ctx.lineTo(11, 11);
      ctx.stroke();
      ctx.strokeStyle = COL_VFX_DEMON.core;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    if (dmgStage >= 2) {
      ctx.strokeStyle = COL_VFX_DEMON.edge;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(4, -3);
      ctx.lineTo(13, -9);
      ctx.moveTo(-4, 4);
      ctx.lineTo(-12, 11);
      ctx.lineTo(-15, 7);
      ctx.stroke();
      ctx.strokeStyle = COL_VFX_DEMON.core;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // 5. Пылающее багрово-лавовое ядро-руна в центре вершины
    colDrawSoftGlow(
      0,
      0,
      11 + pulse * 3,
      `rgba(255, 240, 168, ${(0.82 + pulse * 0.16).toFixed(3)})`,
      `rgba(255, 110, 43, ${(0.55 + pulse * 0.25).toFixed(3)})`,
      'rgba(180, 18, 62, 0)'
    );
    ctx.fillStyle = hurt ? '#ffffff' : COL_VFX_DEMON.edge;
    ctx.strokeStyle = COL_VFX_INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(6.5, 0);
    ctx.lineTo(0, 8.5);
    ctx.lineTo(-6.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COL_VFX_DEMON.core;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(3.2, 0);
    ctx.lineTo(0, 4.5);
    ctx.lineTo(-3.2, 0);
    ctx.closePath();
    ctx.fill();

    // 6. Чёткий 3-сегментный индикатор оставшихся ударов (3 → 2 → 1) над тотемом
    const pipY = -r - 12;
    const pipStep = 10.5;
    const startX = -((maxHp - 1) * pipStep) * 0.5;
    // Тёмная плашка-подложка под кристаллы
    ctx.fillStyle = 'rgba(18, 14, 16, 0.82)';
    ctx.strokeStyle = 'rgba(99, 104, 115, 0.65)';
    ctx.lineWidth = 1.2;
    const barW = maxHp * pipStep + 8;
    ctx.beginPath();
    ctx.rect(-barW * 0.5, pipY - 6.5, barW, 13);
    ctx.fill();
    ctx.stroke();

    for (let k = 0; k < maxHp; k++) {
      const px = startX + k * pipStep;
      const alivePip = k < hp;
      ctx.fillStyle = alivePip ? (dmgStage >= 2 ? COL_VFX_DEMON.core : COL_VFX_DEMON.mid) : COL_VFX_OBS.low;
      ctx.strokeStyle = alivePip ? COL_VFX_INK : '#3a3d46';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(px, pipY - 4.4);
      ctx.lineTo(px + 3.8, pipY);
      ctx.lineTo(px, pipY + 4.4);
      ctx.lineTo(px - 3.8, pipY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (alivePip) {
        ctx.fillStyle = COL_VFX_DEMON.core;
        ctx.beginPath();
        ctx.arc(px, pipY, 1.3, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

// 3. Взрыв под героем после разрушения тотема (уворот кувырком!) — максимально контрастный телеграф
function drawColossusTotemBlasts() {
  for (const tb of colossusTotemBlasts) {
    const prog = clamp((tb.timer || 0) / Math.max(0.01, tb.delay || 0.38), 0, 1);
    const r = tb.radius;
    const dangerFlash = prog > 0.75 ? 0.5 + 0.5 * Math.sin(gameTime * 42) : 0;

    ctx.save();
    ctx.translate(tb.x, tb.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Внутренняя заливка зоны поражения (растёт к моменту взрыва)
    const bg = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
    bg.addColorStop(0, `rgba(255, 240, 168, ${(0.18 + prog * 0.42).toFixed(3)})`);
    bg.addColorStop(0.55, `rgba(255, 110, 43, ${(0.18 + prog * 0.34).toFixed(3)})`);
    bg.addColorStop(0.88, `rgba(217, 30, 72, ${(0.28 + prog * 0.36).toFixed(3)})`);
    bg.addColorStop(1, `rgba(56, 14, 23, ${(0.42 + prog * 0.35).toFixed(3)})`);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();

    // 2. Радиальные лавовые трещины от центра
    ctx.strokeStyle = `rgba(255, 110, 43, ${(0.45 + prog * 0.45).toFixed(3)})`;
    ctx.lineWidth = 1.6 + prog * 1.4;
    for (let i = 0; i < 6; i++) {
      const a = (TAU / 6) * i + 0.25;
      const len = r * (0.35 + prog * 0.58);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a + 0.08) * len * 0.55, Math.sin(a + 0.08) * len * 0.55);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }

    // 3. Чёткая контрастная внешняя граница взрыва (тёмный ink-обод + багрово-огненный контур)
    ctx.strokeStyle = COL_VFX_INK;
    ctx.lineWidth = 6.0;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = dangerFlash > 0.4 ? COL_VFX_DEMON.core : COL_VFX_DEMON.edge;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    // Засечки-шипы по границе для мгновенной читаемости
    ctx.strokeStyle = COL_VFX_DEMON.mid;
    ctx.lineWidth = 2.0;
    for (let i = 0; i < 8; i++) {
      const a = (TAU / 8) * i;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 7), Math.sin(a) * (r - 7));
      ctx.lineTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3));
      ctx.stroke();
    }

    // 4. Нарастающее кольцо тайминга взрыва (доходит до границы = ДЕТОНАЦИЯ)
    const curR = Math.max(4, r * prog);
    ctx.strokeStyle = COL_VFX_DEMON.mid;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, curR, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = COL_VFX_DEMON.core;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, curR, 0, TAU);
    ctx.stroke();

    ctx.restore();
  }
}

// 4. Подземные обсидианово-лавовые шипы Колосса (15 хаотичных или точечных)
function drawColossusSpikes() {
  for (const sp of colossusSpikes) {
    const prog = clamp((sp.timer || 0) / Math.max(0.01, sp.delay || 0.95), 0, 1);
    const r = sp.radius;
    // Детерминированный угол от координат шипа, чтобы пики не прыгали между кадрами
    const seedAng = ((Math.round(sp.x) * 19 + Math.round(sp.y) * 37) % 360) * (PI / 180);

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Тёмная обсидиановая воронка-разлом на полу
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    g.addColorStop(0, `rgba(19, 20, 25, ${(0.55 + prog * 0.35).toFixed(3)})`);
    g.addColorStop(0.65, `rgba(56, 14, 23, ${(0.34 + prog * 0.35).toFixed(3)})`);
    g.addColorStop(1, 'rgba(18, 14, 16, 0.12)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();

    // 2. Предельно чёткая граница поражения шипа
    ctx.strokeStyle = 'rgba(18, 14, 16, 0.85)';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = prog > 0.78 ? COL_VFX_DEMON.core : `rgba(217, 30, 72, ${(0.55 + prog * 0.45).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    // Кольцо тайминга до прорыва
    ctx.strokeStyle = `rgba(255, 110, 43, ${(0.5 + prog * 0.48).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(3, r * prog), 0, TAU);
    ctx.stroke();

    // 3. Радиальные трещины с лавовым свечением на полу
    ctx.strokeStyle = `rgba(255, 74, 28, ${(0.38 + prog * 0.55).toFixed(3)})`;
    ctx.lineWidth = 1.4 + prog * 1.2;
    for (let i = 0; i < 5; i++) {
      const a = seedAng + (TAU / 5) * i;
      const len = r * (0.45 + prog * 0.46);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }

    // 4. Пробивающиеся из-под земли обсидиановые пики (нарастают с prog > 0.32, резко вырываются при > 0.78)
    if (prog > 0.32) {
      const emerge = clamp((prog - 0.32) / 0.68, 0, 1);
      const burst = prog > 0.78 ? 1 + ((prog - 0.78) / 0.22) * 0.75 : 0.4 + emerge * 0.6;
      const spikeCount = 5;

      // Боковые обсидиановые осколки-шипы
      for (let i = 0; i < spikeCount; i++) {
        const a = seedAng + (TAU / spikeCount) * i;
        const baseD = r * 0.24;
        const tipD = r * (0.34 + 0.42 * emerge) * Math.min(1.15, burst);
        const bx = Math.cos(a) * baseD;
        const by = Math.sin(a) * baseD;
        const tx = Math.cos(a) * tipD;
        const ty = Math.sin(a) * tipD;
        const px = -Math.sin(a) * (4.2 * emerge);
        const py = Math.cos(a) * (4.2 * emerge);

        ctx.fillStyle = i % 2 === 0 ? COL_VFX_OBS.mid : COL_VFX_OBS.low;
        ctx.strokeStyle = COL_VFX_INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx + px, by + py);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx - px, by - py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светлая грань
        ctx.fillStyle = COL_VFX_OBS.hi;
        ctx.beginPath();
        ctx.moveTo(bx + px * 0.65, by + py * 0.65);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx, by);
        ctx.closePath();
        ctx.fill();
      }

      // Центральный главный обсидиановый шпиль (вид слегка в перспективе вверх)
      const h = (10 + 26 * emerge) * (prog > 0.78 ? 1.25 : 1.0);
      const w = 6 + 4.5 * emerge;
      ctx.fillStyle = COL_VFX_OBS.deep;
      ctx.strokeStyle = COL_VFX_INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-w, 4);
      ctx.lineTo(0, -h);
      ctx.lineTo(w, 4);
      ctx.lineTo(0, 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Светлая грань центрального шипа
      ctx.fillStyle = COL_VFX_OBS.hi;
      ctx.beginPath();
      ctx.moveTo(-w * 0.8, 3);
      ctx.lineTo(0, -h + 2);
      ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fill();

      // Раскалённая багрово-огненная трещина у основания
      ctx.strokeStyle = prog > 0.78 ? COL_VFX_DEMON.core : COL_VFX_DEMON.mid;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(0, -h * 0.55);
      ctx.stroke();
    }

    ctx.restore();
  }
}

// 5. Тёмные багрово-огненные лучи сверху от Чёрта-чернокнижника (imp_caster)
function drawColossusDarkBeams() {
  for (const db of colossusDarkBeams) {
    const prog = clamp((db.timer || 0) / Math.max(0.01, db.delay || 0.88), 0, 1);
    const r = db.radius;
    const impact = prog > 0.8 ? clamp((prog - 0.8) / 0.2, 0, 1) : 0;

    ctx.save();
    ctx.translate(db.x, db.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Багрово-огненная руническая печать на полу (чёткая граница поражения)
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, r);
    g.addColorStop(0, `rgba(255, 240, 168, ${(0.12 + prog * 0.45).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(217, 30, 72, ${(0.22 + prog * 0.34).toFixed(3)})`);
    g.addColorStop(1, `rgba(56, 14, 23, ${(0.35 + prog * 0.28).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();

    // Внешний тёмный контур + контрастный багрово-огненный обод
    ctx.strokeStyle = 'rgba(18, 14, 16, 0.85)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = impact > 0.3 ? COL_VFX_DEMON.core : `rgba(255, 110, 43, ${(0.55 + prog * 0.45).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    // Вращающиеся демонические руны внутри круга
    ctx.save();
    ctx.rotate(-gameTime * 1.8);
    colDrawRuneGlyphs(r * 0.72, 6, 4.5, `rgba(255, 240, 168, ${(0.35 + prog * 0.5).toFixed(3)})`, 1.3);
    ctx.restore();

    // Сходящееся к центру кольцо тайминга
    ctx.strokeStyle = `rgba(255, 240, 168, ${(0.45 + prog * 0.52).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, r * (1 - prog * 0.82)), 0, TAU);
    ctx.stroke();

    // 2. Нисходящий сверху многослойный багрово-огненный столб
    const bw = r * (0.28 + prog * 1.15 + impact * 0.45);
    const colH = 640;
    const bg = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
    bg.addColorStop(0, 'rgba(180, 18, 62, 0)');
    bg.addColorStop(0.22, `rgba(217, 30, 72, ${(0.22 + prog * 0.45).toFixed(3)})`);
    bg.addColorStop(0.42, `rgba(255, 110, 43, ${(0.3 + prog * 0.52).toFixed(3)})`);
    bg.addColorStop(0.5, `rgba(255, 240, 168, ${(0.36 + prog * 0.58).toFixed(3)})`);
    bg.addColorStop(0.58, `rgba(255, 110, 43, ${(0.3 + prog * 0.52).toFixed(3)})`);
    bg.addColorStop(0.78, `rgba(217, 30, 72, ${(0.22 + prog * 0.45).toFixed(3)})`);
    bg.addColorStop(1, 'rgba(180, 18, 62, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(-bw * 0.5, -colH, bw, colH);

    // Спиральные огненные ленты, спускающиеся по столбу
    ctx.strokeStyle = `rgba(255, 240, 168, ${(0.35 + prog * 0.55).toFixed(3)})`;
    ctx.lineWidth = 1.5 + impact * 1.4;
    for (let s = 0; s < 2; s++) {
      ctx.beginPath();
      for (let y = 0; y >= -360; y -= 24) {
        const sx = Math.sin(y * 0.032 + gameTime * 14 + s * PI) * (bw * 0.28);
        if (y === 0) ctx.moveTo(sx, y);
        else ctx.lineTo(sx, y);
      }
      ctx.stroke();
    }

    // Вспышка в точке контакта с полом
    colDrawSoftGlow(
      0,
      0,
      r * (0.45 + prog * 0.5),
      `rgba(255, 240, 168, ${(0.45 + prog * 0.5).toFixed(3)})`,
      `rgba(255, 110, 43, ${(0.28 + prog * 0.35).toFixed(3)})`,
      'rgba(180, 18, 62, 0)'
    );

    ctx.restore();
  }
}

// 6. Гастер-бластеры (демонические костяно-обсидиановые черепа-пушки Формы V)
function drawColossusBlasters() {
  for (const bl of colossusBlasters) {
    const ct = Math.max(0.01, bl.chargeTime || 0.9);
    const ft = Math.max(0.01, bl.fireTime || 0.46);
    const t = bl.timer || 0;
    const firing = t >= ct;
    const chargeProg = clamp(t / ct, 0, 1);
    const fireAlpha = firing ? clamp(1 - (t - ct) / ft, 0, 1) : 0;
    const beamWidth = bl.width || 46;
    const beamLen = 1720;
    const recoil = firing ? Math.sin(fireAlpha * PI) * 10 : 0;

    ctx.save();
    ctx.translate(bl.x, bl.y);
    ctx.rotate(bl.angle);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // --- А. Телеграф линии выстрела (зарядка) ИЛИ многослойный лавово-огненный луч (выстрел) ---
    if (!firing) {
      const halfW = beamWidth * 0.5;
      // Полупрозрачная полоса зоны поражения (предельно чёткие границы ширины луча!)
      ctx.fillStyle = `rgba(232, 88, 50, ${(0.06 + chargeProg * 0.14).toFixed(3)})`;
      ctx.fillRect(20, -halfW, beamLen, beamWidth);

      // Чёткие верхняя и нижняя границы луча
      ctx.strokeStyle = `rgba(255, 74, 28, ${(0.28 + chargeProg * 0.62).toFixed(3)})`;
      ctx.lineWidth = 1.6 + chargeProg * 1.2;
      ctx.setLineDash([16, 10]);
      ctx.lineDashOffset = -gameTime * 60;
      ctx.beginPath();
      ctx.moveTo(22, -halfW);
      ctx.lineTo(beamLen, -halfW);
      ctx.moveTo(22, halfW);
      ctx.lineTo(beamLen, halfW);
      ctx.stroke();

      // Центральная прицельная ось (сжимается и раскаляется перед выстрелом)
      ctx.setLineDash([22, 8]);
      ctx.lineDashOffset = -gameTime * 110;
      ctx.strokeStyle = chargeProg > 0.78
        ? `rgba(255, 249, 204, ${(0.75 + chargeProg * 0.25).toFixed(3)})`
        : `rgba(255, 174, 48, ${(0.4 + chargeProg * 0.55).toFixed(3)})`;
      ctx.lineWidth = 2.2 + chargeProg * 3.8;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(beamLen, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const w = beamWidth * (0.68 + fireAlpha * 0.52);
      const halfW = w * 0.5;

      // 1. Внешнее горячее свечение луча (градиент поперёк луча, без shadowBlur)
      const outerH = w * 1.55;
      const bg = ctx.createLinearGradient(0, -outerH * 0.5, 0, outerH * 0.5);
      bg.addColorStop(0, 'rgba(181, 41, 29, 0)');
      bg.addColorStop(0.18, `rgba(255, 74, 28, ${(0.62 * fireAlpha).toFixed(3)})`);
      bg.addColorStop(0.36, `rgba(255, 174, 48, ${(0.88 * fireAlpha).toFixed(3)})`);
      bg.addColorStop(0.5, `rgba(255, 249, 204, ${(0.98 * fireAlpha).toFixed(3)})`);
      bg.addColorStop(0.64, `rgba(255, 174, 48, ${(0.88 * fireAlpha).toFixed(3)})`);
      bg.addColorStop(0.82, `rgba(255, 74, 28, ${(0.62 * fireAlpha).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(181, 41, 29, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(14 - recoil, -outerH * 0.5, beamLen, outerH);

      // 2. Чёткие контрастные кромки основного потока
      ctx.strokeStyle = `rgba(120, 22, 20, ${(0.7 * fireAlpha).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(16 - recoil, -halfW);
      ctx.lineTo(beamLen, -halfW);
      ctx.moveTo(16 - recoil, halfW);
      ctx.lineTo(beamLen, halfW);
      ctx.stroke();

      // 3. Слепящее центральное ядро #fff9cc
      ctx.fillStyle = `rgba(255, 249, 204, ${(0.95 * fireAlpha).toFixed(3)})`;
      ctx.fillRect(14 - recoil, -w * 0.22, beamLen, w * 0.44);

      // 4. Ударные кольца у выхода из пасти
      for (let k = 0; k < 3; k++) {
        const ringX = 24 - recoil + k * 24 + ((gameTime * 260) % 24);
        ctx.strokeStyle = `rgba(255, 249, 204, ${(0.72 * fireAlpha * (1 - k * 0.25)).toFixed(3)})`;
        ctx.lineWidth = 2.4 - k * 0.5;
        ctx.beginPath();
        ctx.ellipse(ringX, 0, 5, halfW * (0.95 - k * 0.1), 0, 0, TAU);
        ctx.stroke();
      }
    }

    // --- Б. Костяно-обсидиановый демонический череп-пушка ---
    ctx.translate(-recoil, 0);
    const jaw = firing ? 10.5 * (0.65 + fireAlpha * 0.35) : 1.5 + chargeProg * 5.8;

    // Контактная тень под парящим черепом
    ctx.fillStyle = 'rgba(10, 6, 8, 0.46)';
    ctx.beginPath();
    ctx.ellipse(-2, 7, 24, 18, 0, 0, TAU);
    ctx.fill();

    // 1. Загнутые назад костяно-обсидиановые рога с насечками
    for (const side of [-1, 1]) {
      const hornG = ctx.createLinearGradient(0, side * 12, -26, side * 30);
      hornG.addColorStop(0, COL_VFX_RED.boneHi);
      hornG.addColorStop(0.55, COL_VFX_RED.boneMid);
      hornG.addColorStop(1, COL_VFX_RED.boneDeep);
      ctx.fillStyle = hornG;
      ctx.strokeStyle = COL_VFX_INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-2, side * 12.5);
      ctx.quadraticCurveTo(-14, side * 26, -28, side * 28.5);
      ctx.quadraticCurveTo(-17, side * 20, -10, side * 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Костяные рёбра на роге
      ctx.strokeStyle = COL_VFX_INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-8, side * 15.5);
      ctx.lineTo(-11.5, side * 19.5);
      ctx.moveTo(-14, side * 19.5);
      ctx.lineTo(-18, side * 23.5);
      ctx.stroke();
    }

    // 2. Раздвигающиеся клыкастые челюсти-стволы
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(6, side * (7.5 + jaw * 0.55));
      ctx.rotate(side * (firing ? 0.24 : 0.08 + chargeProg * 0.12));

      const jG = ctx.createLinearGradient(-4, 0, 20, 0);
      jG.addColorStop(0, COL_VFX_OBS.mid);
      jG.addColorStop(0.6, COL_VFX_RED.boneHi);
      jG.addColorStop(1, COL_VFX_RED.boneMid);
      ctx.fillStyle = jG;
      ctx.strokeStyle = COL_VFX_INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-4, -side * 4.2);
      ctx.lineTo(18, -side * 3.0);
      ctx.lineTo(22, side * 1.4);
      ctx.lineTo(13, side * 4.5);
      ctx.lineTo(-4, side * 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Острые клыки внутрь пасти
      ctx.fillStyle = '#d8cec6';
      ctx.strokeStyle = COL_VFX_INK;
      ctx.lineWidth = 1.1;
      for (let f = 0; f < 3; f++) {
        const fx = 2 + f * 5.2;
        ctx.beginPath();
        ctx.moveTo(fx - 1.8, -side * 3.2);
        ctx.lineTo(fx + 0.6, -side * 7.2);
        ctx.lineTo(fx + 2.4, -side * 3.0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Нарастающий лавовый сгусток в пасти черепа
    const orbR = firing ? 17 * (0.7 + fireAlpha * 0.45) : 5 + chargeProg * 12;
    colDrawSoftGlow(
      14,
      0,
      orbR * 1.65,
      'rgba(255, 249, 204, 0.96)',
      'rgba(255, 174, 48, 0.72)',
      'rgba(255, 74, 28, 0)'
    );
    ctx.fillStyle = COL_VFX_RED.beamCore;
    ctx.beginPath();
    ctx.arc(14, 0, Math.max(2.5, orbR * 0.48), 0, TAU);
    ctx.fill();

    // 4. Массивная черепная коробка (обсидиан + выветренная кость)
    const skullG = ctx.createRadialGradient(-2, -4, 2, 0, 0, 22);
    skullG.addColorStop(0, COL_VFX_RED.boneHi);
    skullG.addColorStop(0.55, COL_VFX_OBS.mid);
    skullG.addColorStop(0.88, COL_VFX_OBS.low);
    skullG.addColorStop(1, COL_VFX_RED.boneDeep);
    ctx.fillStyle = skullG;
    ctx.strokeStyle = COL_VFX_INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(15, -10.5);
    ctx.quadraticCurveTo(6, -18.5, -10, -16);
    ctx.quadraticCurveTo(-22, -10, -21, 0);
    ctx.quadraticCurveTo(-22, 10, -10, 16);
    ctx.quadraticCurveTo(6, 18.5, 15, 10.5);
    ctx.lineTo(10, 4.5);
    ctx.lineTo(10, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Центральный обсидиановый гребень и лавовые трещины на лбу черепа
    ctx.strokeStyle = COL_VFX_LAVA.hot;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(4, 0);
    ctx.moveTo(-6, -10);
    ctx.lineTo(-2, -3.5);
    ctx.moveTo(-6, 10);
    ctx.lineTo(-2, 3.5);
    ctx.stroke();
    ctx.strokeStyle = firing || chargeProg > 0.7 ? COL_VFX_RED.beamCore : COL_VFX_LAVA.mid;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // 5. Глубокие глазницы с пылающими ало-золотыми зрачками
    for (const side of [-1, 1]) {
      ctx.fillStyle = COL_VFX_INK;
      ctx.beginPath();
      ctx.ellipse(5, side * 7.2, 4.8, 3.2, side * -0.35, 0, TAU);
      ctx.fill();

      colDrawSoftGlow(
        5.8,
        side * 7.0,
        firing ? 7.5 : 4.5 + chargeProg * 2.5,
        'rgba(255, 249, 204, 0.95)',
        'rgba(255, 74, 28, 0.62)',
        'rgba(181, 41, 29, 0)'
      );
      ctx.fillStyle = COL_VFX_RED.beamCore;
      ctx.beginPath();
      ctx.arc(6.0, side * 7.0, 1.8 + (firing ? 0.8 : chargeProg * 0.5), 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }
}

// 7. Эпичные кат-сцены переходов Колосса (stage2 / demon / red_demon)
function drawColossusCutscene() {
  if (!colossusCutscene) return;
  const cs = colossusCutscene;
  const t = cs.timer || 0;
  const dur = Math.max(0.1, cs.duration || 10);
  const prog = clamp(t / dur, 0, 1);
  const R = 142;
  const pulse = 0.78 + 0.22 * Math.sin(gameTime * 9.5);

  const isStage2 = cs.kind === 'stage2';
  const isDemon = cs.kind === 'demon';

  const colCore = isStage2 ? COL_VFX_LAVA.core : isDemon ? COL_VFX_DEMON.core : COL_VFX_RED.beamCore;
  const colMid = isStage2 ? COL_VFX_LAVA.mid : isDemon ? COL_VFX_DEMON.mid : COL_VFX_RED.hi;
  const colEdge = isStage2 ? COL_VFX_LAVA.hot : isDemon ? COL_VFX_DEMON.edge : COL_VFX_RED.mid;
  const colRgb = isStage2 ? '255, 174, 48' : isDemon ? '217, 30, 72' : '232, 88, 50';
  const colDeepRgb = isStage2 ? '140, 22, 12' : isDemon ? '56, 14, 23' : '120, 22, 20';

  ctx.save();
  ctx.translate(cs.x, cs.y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Внешнее лавово-руническое сияние на полу (без shadowBlur)
  colDrawSoftGlow(
    0,
    0,
    R + 48,
    `rgba(${colRgb}, ${(0.28 + prog * 0.16) * pulse})`,
    `rgba(${colDeepRgb}, ${(0.24 + prog * 0.12) * pulse})`,
    'rgba(18, 14, 16, 0)'
  );

  // 2. Радиальные раскалённые трещины в полу от центра ритуала
  const crackCount = 8;
  for (let i = 0; i < crackCount; i++) {
    const a = (TAU / crackCount) * i + 0.2;
    const len = R * (0.48 + 0.48 * clamp(prog * 1.4, 0, 1));
    const mx = Math.cos(a + 0.08) * len * 0.55;
    const my = Math.sin(a + 0.08) * len * 0.55;
    const ex = Math.cos(a) * len;
    const ey = Math.sin(a) * len;

    ctx.strokeStyle = COL_VFX_INK;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = colEdge;
    ctx.lineWidth = 3.0;
    ctx.stroke();

    ctx.strokeStyle = colCore;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // 3. Двойной вращающийся рунический круг (внешний и внутренний в разные стороны)
  ctx.strokeStyle = 'rgba(18, 14, 16, 0.8)';
  ctx.lineWidth = 7.0;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = colEdge;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = colMid;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, R - 16, 0, TAU);
  ctx.stroke();

  ctx.save();
  ctx.rotate(gameTime * 0.55);
  colDrawRuneGlyphs(R - 8, 12, 5.2, colCore, 1.5);
  ctx.restore();

  ctx.save();
  ctx.rotate(-gameTime * 0.85);
  ctx.strokeStyle = `rgba(${colRgb}, ${(0.55 + pulse * 0.3).toFixed(3)})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (TAU / 6) * i;
    const x0 = Math.cos(a) * (R * 0.62);
    const y0 = Math.sin(a) * (R * 0.62);
    if (i === 0) ctx.moveTo(x0, y0);
    else ctx.lineTo(x0, y0);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // 4. Периодические расходящиеся ударные кольца энергии
  for (let w = 0; w < 2; w++) {
    const wp = (gameTime * 0.72 + w * 0.5) % 1;
    const wr = lerp(22, R + 28, wp);
    const wa = (1 - wp) * 0.65;
    ctx.strokeStyle = `rgba(${colRgb}, ${wa.toFixed(3)})`;
    ctx.lineWidth = 3.5 * (1 - wp) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, wr, 0, TAU);
    ctx.stroke();
  }

  // 5. Восходящий столб пламени и пепла в пиковые фазы трансформации
  const pillarIntensity = isDemon
    ? clamp((t - 5.0) / 3.8, 0, 1) * (t < 9.5 ? 1 : clamp(1 - (t - 9.5) / 2.2, 0, 1))
    : isStage2
      ? clamp((t - 2.2) / 3.2, 0, 1)
      : clamp((t - 1.8) / 3.4, 0, 1) * (t < 6.2 ? 1 : clamp(1 - (t - 6.2) / 2.5, 0, 1));
  if (pillarIntensity > 0.03) {
    const pw = (44 + pillarIntensity * 62) * (0.9 + 0.1 * pulse);
    const pg = ctx.createLinearGradient(-pw * 0.5, 0, pw * 0.5, 0);
    pg.addColorStop(0, `rgba(${colRgb}, 0)`);
    pg.addColorStop(0.25, `rgba(${colRgb}, ${(0.28 * pillarIntensity).toFixed(3)})`);
    pg.addColorStop(0.5, `rgba(255, 247, 189, ${(0.45 * pillarIntensity).toFixed(3)})`);
    pg.addColorStop(0.75, `rgba(${colRgb}, ${(0.28 * pillarIntensity).toFixed(3)})`);
    pg.addColorStop(1, `rgba(${colRgb}, 0)`);
    ctx.fillStyle = pg;
    ctx.fillRect(-pw * 0.5, -520, pw, 520);
  }

  ctx.restore();

  // 6. Кат-сцена перерождения в Демона Пепла: детализированный Чертёнок и ритуальный поток
  if (isDemon && cs.impVisible) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const impAngle = Math.atan2(cs.y - cs.impY, cs.x - cs.impX);
    const casting = t >= 5.0;

    if (casting) {
      const castProg = clamp((t - 5.0) / 4.0, 0, 1);
      const dx = cs.x - cs.impX;
      const dy = cs.y - cs.impY;
      const d = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / d;
      const ny = dx / d;

      // Многослойный ритуальный канал перекачки демонической энергии от беса к телу Колосса
      ctx.strokeStyle = COL_VFX_INK;
      ctx.lineWidth = 10 + castProg * 6;
      ctx.beginPath();
      ctx.moveTo(cs.impX, cs.impY);
      ctx.lineTo(cs.x, cs.y);
      ctx.stroke();

      ctx.strokeStyle = COL_VFX_DEMON.edge;
      ctx.lineWidth = 6.5 + castProg * 4.5;
      ctx.stroke();

      ctx.strokeStyle = COL_VFX_DEMON.mid;
      ctx.lineWidth = 3.5 + castProg * 2.5;
      ctx.stroke();

      ctx.strokeStyle = COL_VFX_DEMON.core;
      ctx.lineWidth = 1.6 + castProg * 1.2;
      ctx.stroke();

      // Две вьющиеся багрово-огненные дуги вокруг канала
      for (const s of [-1, 1]) {
        ctx.strokeStyle = s === 1 ? COL_VFX_DEMON.core : COL_VFX_DEMON.mid;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) {
          const f = k / 12;
          const amp = Math.sin(f * PI) * (8 + castProg * 8) * s;
          const w = Math.sin(f * 14 - gameTime * 16) * amp;
          const px = cs.impX + dx * f + nx * w;
          const py = cs.impY + dy * f + ny * w;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    // Рисуем настоящего рогатого крылатого Чёртика через ColossusRenderer
    if (window.ColossusRenderer && window.ColossusRenderer.drawCutsceneImp) {
      window.ColossusRenderer.drawCutsceneImp(ctx, cs.impX, cs.impY, impAngle, gameTime, casting);
    } else {
      ctx.translate(cs.impX, cs.impY);
      ctx.fillStyle = COL_VFX_DEMON.skin;
      ctx.strokeStyle = COL_VFX_INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ============================================================================
// ВИЗУАЛЬНЫЕ ЭФФЕКТЫ И КАТ-СЦЕНА ПАЛАДИНА СВЕТА (ЕДИНЫЙ СТИЛЬ С render_paladin.js)
// ============================================================================
const PAL_VFX_INK = '#1a1410';
const PAL_VFX_GOLD = {
  bright: '#fff7d4',
  hi: '#f7de88',
  mid: '#d8ab4c',
  low: '#9c6e22',
  deep: '#5c3d0e'
};
const PAL_VFX_CLOTH = {
  hi: '#faf6ec',
  mid: '#e8e0cc',
  low: '#c4b89c',
  deep: '#877a62'
};

// Мягкое радиальное свечение без ctx.shadowBlur
function palDrawSoftGlow(x, y, r, inner, mid, outer) {
  if (r <= 0.5) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// Фирменный крест Паладина с расширяющимися концами (как на концепте и в render_paladin.js)
function palDrawCross(x, y, lenX, lenY, thickness, color, strokeColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color || PAL_VFX_GOLD.hi;
  const w = thickness * 0.5;
  const tipW = thickness * 0.82;
  ctx.beginPath();
  ctx.moveTo(-lenX, -tipW);
  ctx.lineTo(-w, -w);
  ctx.lineTo(-tipW, -lenY);
  ctx.lineTo(tipW, -lenY);
  ctx.lineTo(w, -w);
  ctx.lineTo(lenX, -tipW);
  ctx.lineTo(lenX, tipW);
  ctx.lineTo(w, w);
  ctx.lineTo(tipW, lenY);
  ctx.lineTo(-tipW, lenY);
  ctx.lineTo(-w, w);
  ctx.lineTo(-lenX, tipW);
  ctx.closePath();
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.95;
    ctx.stroke();
  }
  ctx.restore();
}

// Золотые рунические глифы (крест / ромб / шеврон) по окружности радиуса r
function palDrawRuneRingGlyphs(r, count, glyphSize, strokeColor, lineWidth) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth || 1.45;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < count; i++) {
    const a = (TAU / count) * i;
    const rx = Math.cos(a) * r;
    const ry = Math.sin(a) * r;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a + PI * 0.5);
    const sz = glyphSize;
    ctx.beginPath();
    if (i % 3 === 0) {
      // Крестовая руна
      ctx.moveTo(0, -sz);
      ctx.lineTo(0, sz);
      ctx.moveTo(-sz * 0.72, -sz * 0.22);
      ctx.lineTo(sz * 0.72, -sz * 0.22);
    } else if (i % 3 === 1) {
      // Ромб-искра
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.65, 0);
      ctx.lineTo(0, sz);
      ctx.lineTo(-sz * 0.65, 0);
      ctx.closePath();
    } else {
      // Шеврон / угловой глиф
      ctx.moveTo(-sz * 0.62, sz * 0.8);
      ctx.lineTo(0, -sz * 0.9);
      ctx.lineTo(sz * 0.62, sz * 0.8);
      ctx.moveTo(-sz * 0.44, sz * 0.16);
      ctx.lineTo(sz * 0.44, sz * 0.16);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// Детализированное Золотое Копьё Света (+X — остриё, 100% единый дизайн с render_paladin.js)
function palDrawDetailedSpear(sc, glowPower, pulse, clipBladeTip) {
  ctx.save();
  const shaftStart = -44 * sc;
  const shaftLen = 64 * sc;
  const tipStart = shaftStart + shaftLen; // +20 * sc
  const bladeLen = 34 * sc;
  const shaftH = 4.2 * sc;

  // 1. Ореол Света вокруг гарды и наконечника (без shadowBlur)
  if (glowPower > 0.05) {
    palDrawSoftGlow(
      tipStart + (clipBladeTip ? 2 * sc : bladeLen * 0.42),
      0,
      bladeLen * (0.78 + glowPower * 0.28),
      `rgba(255, 253, 224, ${(0.44 * glowPower * pulse).toFixed(3)})`,
      `rgba(255, 214, 92, ${(0.24 * glowPower * pulse).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );
  }

  // 2. Резное золотое древко с градиентом и ink-контуром
  const shG = ctx.createLinearGradient(0, -shaftH, 0, shaftH);
  shG.addColorStop(0, PAL_VFX_GOLD.bright);
  shG.addColorStop(0.45, PAL_VFX_GOLD.mid);
  shG.addColorStop(1, PAL_VFX_GOLD.deep);
  ctx.fillStyle = shG;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = Math.max(1.3, 1.5 * sc);
  ctx.beginPath();
  ctx.rect(shaftStart, -shaftH * 0.5, shaftLen, shaftH);
  ctx.fill();
  ctx.stroke();

  // Заострённый золотой тыльник
  ctx.fillStyle = PAL_VFX_GOLD.hi;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(shaftStart - 9.5 * sc, 0);
  ctx.lineTo(shaftStart + 1.2 * sc, -shaftH * 0.92);
  ctx.lineTo(shaftStart + 4.8 * sc, 0);
  ctx.lineTo(shaftStart + 1.2 * sc, shaftH * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Декоративные золотые кольца-муфты вдоль древка
  ctx.fillStyle = PAL_VFX_GOLD.bright;
  for (const k of [0.22, 0.54, 0.84]) {
    const rx = shaftStart + shaftLen * k;
    ctx.fillRect(rx - 1.8 * sc, -shaftH * 0.82, 3.6 * sc, shaftH * 1.64);
    ctx.strokeRect(rx - 1.8 * sc, -shaftH * 0.82, 3.6 * sc, shaftH * 1.64);
  }

  // 3. Резная крылатая гарда (как на концепте и в Фазе III)
  const guardW = 12.2 * sc;
  const gGrad = ctx.createLinearGradient(tipStart - 8 * sc, -guardW, tipStart + 6 * sc, guardW);
  gGrad.addColorStop(0, PAL_VFX_GOLD.bright);
  gGrad.addColorStop(0.5, PAL_VFX_GOLD.hi);
  gGrad.addColorStop(1, PAL_VFX_GOLD.low);
  ctx.fillStyle = gGrad;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = Math.max(1.4, 1.6 * sc);
  ctx.beginPath();
  ctx.moveTo(tipStart - 7.5 * sc, 0);
  ctx.lineTo(tipStart - 2.6 * sc, -guardW * 0.45);
  ctx.lineTo(tipStart - 6.8 * sc, -guardW);
  ctx.lineTo(tipStart + 2.8 * sc, -guardW * 0.34);
  ctx.lineTo(tipStart + 6.6 * sc, 0);
  ctx.lineTo(tipStart + 2.8 * sc, guardW * 0.34);
  ctx.lineTo(tipStart - 6.8 * sc, guardW);
  ctx.lineTo(tipStart - 2.6 * sc, guardW * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Внутренний золотой самоцвет на перекрестии гарды
  ctx.fillStyle = '#fffef4';
  ctx.strokeStyle = PAL_VFX_GOLD.deep;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(tipStart - 0.5 * sc, 0, 2.2 * sc, 0, TAU);
  ctx.fill();
  ctx.stroke();

  // 4. Длинный сияющий наконечник Копья Света
  const effBladeLen = clipBladeTip ? bladeLen * 0.62 : bladeLen;
  const bw = 7.2 * sc;
  const blG = ctx.createLinearGradient(tipStart, 0, tipStart + bladeLen, 0);
  blG.addColorStop(0, PAL_VFX_GOLD.hi);
  blG.addColorStop(0.32, PAL_VFX_GOLD.bright);
  blG.addColorStop(0.74, '#fffef2');
  blG.addColorStop(1, '#ffffff');
  ctx.fillStyle = blG;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = Math.max(1.3, 1.55 * sc);
  ctx.beginPath();
  ctx.moveTo(tipStart - 1 * sc, 0);
  ctx.lineTo(tipStart + bladeLen * 0.24, -bw);
  ctx.lineTo(tipStart + effBladeLen, clipBladeTip ? -bw * 0.42 : 0);
  if (clipBladeTip) {
    ctx.lineTo(tipStart + effBladeLen, bw * 0.42);
  }
  ctx.lineTo(tipStart + bladeLen * 0.24, bw);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Яркая световая жила по центру клинка
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.3, 1.7 * sc);
  ctx.beginPath();
  ctx.moveTo(tipStart + 2.5 * sc, 0);
  ctx.lineTo(tipStart + effBladeLen * 0.92, 0);
  ctx.stroke();

  ctx.restore();
}

function drawPaladinDroppedShield() {
  if (!paladinDroppedShield) return;
  const ds = paladinDroppedShield;
  ctx.save();
  ctx.translate(ds.x, ds.y);
  ctx.rotate(ds.angle);

  // Мягкая тень на плитах
  ctx.fillStyle = 'rgba(14, 10, 8, 0.5)';
  ctx.beginPath();
  ctx.ellipse(2.5, 4.5, 19, 25, 0, 0, TAU);
  ctx.fill();

  // Бело-эмалевое тело ростового щита (в стиле drawPaladinShield из render_paladin.js)
  const shG = ctx.createLinearGradient(-14, -22, 14, 22);
  shG.addColorStop(0, PAL_VFX_CLOTH.hi);
  shG.addColorStop(0.42, '#ffffff');
  shG.addColorStop(0.75, PAL_VFX_CLOTH.mid);
  shG.addColorStop(1, PAL_VFX_CLOTH.deep);
  ctx.fillStyle = shG;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-13, -18);
  ctx.quadraticCurveTo(0, -24, 13, -18);
  ctx.lineTo(14, 6);
  ctx.quadraticCurveTo(10, 19, 0, 24);
  ctx.quadraticCurveTo(-10, 19, -14, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Внутренняя золотая окантовка
  ctx.strokeStyle = PAL_VFX_GOLD.mid;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-10.2, -15.4);
  ctx.quadraticCurveTo(0, -20.6, 10.2, -15.4);
  ctx.lineTo(11.0, 5.0);
  ctx.quadraticCurveTo(7.8, 15.6, 0, 19.8);
  ctx.quadraticCurveTo(-7.8, 15.6, -11.0, 5.0);
  ctx.closePath();
  ctx.stroke();

  // Фирменный золотой крест Паладина в центре щита
  palDrawCross(0, -1, 7.6, 12.2, 3.0, PAL_VFX_GOLD.hi, PAL_VFX_GOLD.deep);

  // Центральный золотой умбон и заклёпки по углам
  ctx.fillStyle = PAL_VFX_GOLD.bright;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(0, -1, 2.2, 0, TAU);
  ctx.fill();
  ctx.stroke();
  for (const [rx, ry] of [
    [-8.5, -13],
    [8.5, -13],
    [-9.2, 4],
    [9.2, 4]
  ]) {
    ctx.fillStyle = PAL_VFX_GOLD.hi;
    ctx.beginPath();
    ctx.arc(rx, ry, 1.4, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawPaladinRunes() {
  for (const rn of paladinRunes) {
    const armLeft = Math.max(0, rn.armTimer || 0);
    const armed = armLeft <= 0;
    const armProg = armed ? 1 : clamp(1 - armLeft / 0.65, 0, 1);
    const pulse = 0.76 + 0.24 * Math.sin(gameTime * (armed ? 5.8 : 16) + rn.x * 0.13);
    const R = rn.radius;
    const alphaScale = armed ? 1.0 : 0.45 + 0.55 * armProg;

    ctx.save();
    ctx.translate(rn.x, rn.y);

    // 1. Тёмная подложка для максимального контраста границы руны на любых плитах
    ctx.fillStyle = `rgba(20, 14, 8, ${(0.24 * alphaScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();

    // 2. Многослойное золотое свечение внутри (без shadowBlur)
    palDrawSoftGlow(
      0,
      0,
      R * 1.12,
      `rgba(255, 253, 224, ${((armed ? 0.34 : 0.16) * pulse * alphaScale).toFixed(3)})`,
      `rgba(255, 214, 92, ${((armed ? 0.22 : 0.1) * pulse * alphaScale).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );

    // 3. Чёткий внешний контур радиуса поражения (ink + двойное золотое кольцо)
    ctx.strokeStyle = `rgba(26, 20, 16, ${(0.72 * alphaScale).toFixed(3)})`;
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 224, 118, ${((armed ? 0.94 : 0.62) * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    // Внутренний светлый пунктирный обод
    ctx.save();
    ctx.rotate(gameTime * (armed ? 0.42 : 1.4));
    ctx.strokeStyle = `rgba(255, 246, 196, ${((armed ? 0.8 : 0.5) * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([6, 4.5]);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.82, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // 8 мелких золотых глифов (крест / ромб / шеврон) между кольцами
    palDrawRuneRingGlyphs(
      R * 0.91,
      8,
      Math.max(2.6, R * 0.085),
      `rgba(255, 246, 196, ${((armed ? 0.88 : 0.5) * pulse).toFixed(3)})`,
      1.3
    );
    ctx.restore();

    // Если руна ещё заряжается — сжимающееся кольцо активации
    if (!armed) {
      ctx.strokeStyle = `rgba(255, 253, 224, ${(0.55 + armProg * 0.45).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, R * (1 - armProg * 0.82), 0, TAU);
      ctx.stroke();
    }

    // 4. 6 уникальных центральных печатей Света (сохраняем все варианты rn.variant)
    ctx.save();
    ctx.rotate(armed ? Math.sin(gameTime * 1.4 + rn.y * 0.05) * 0.08 : armProg * 0.6);
    const v = (rn.variant || 0) % 6;
    const gr = R * 0.54;
    ctx.strokeStyle = `rgba(255, 247, 212, ${((armed ? 0.95 : 0.58) * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (v === 0) {
      // Солнечный крест с ореолом
      ctx.arc(0, 0, gr * 0.48, 0, TAU);
      ctx.stroke();
      palDrawCross(0, 0, gr * 0.92, gr * 0.92, gr * 0.24, `rgba(255, 246, 196, ${(0.88 * pulse * alphaScale).toFixed(3)})`, PAL_VFX_GOLD.low);
    } else if (v === 1) {
      // Треугольник Света с внутренним ромбом
      for (let k = 0; k <= 3; k++) {
        const a = -PI * 0.5 + (k * TAU) / 3;
        if (k === 0) ctx.moveTo(Math.cos(a) * gr, Math.sin(a) * gr);
        else ctx.lineTo(Math.cos(a) * gr, Math.sin(a) * gr);
      }
      ctx.moveTo(0, -gr * 0.45);
      ctx.lineTo(gr * 0.32, 0);
      ctx.lineTo(0, gr * 0.45);
      ctx.lineTo(-gr * 0.32, 0);
      ctx.closePath();
      ctx.stroke();
    } else if (v === 2) {
      // Ромб с оком Света
      ctx.moveTo(0, -gr);
      ctx.lineTo(gr * 0.76, 0);
      ctx.lineTo(0, gr);
      ctx.lineTo(-gr * 0.76, 0);
      ctx.closePath();
      ctx.moveTo(gr * 0.32, 0);
      ctx.arc(0, 0, gr * 0.32, 0, TAU);
      ctx.stroke();
    } else if (v === 3) {
      // Шестиконечная печать часовни
      for (let tri = 0; tri < 2; tri++) {
        for (let k = 0; k <= 3; k++) {
          const a = (tri === 0 ? -PI * 0.5 : PI * 0.5) + (k * TAU) / 3;
          if (k === 0) ctx.moveTo(Math.cos(a) * gr, Math.sin(a) * gr);
          else ctx.lineTo(Math.cos(a) * gr, Math.sin(a) * gr);
        }
      }
      ctx.stroke();
    } else if (v === 4) {
      // Сдвоенные серпы затмения и искра
      ctx.arc(-gr * 0.24, 0, gr * 0.58, -1.25, 1.25);
      ctx.moveTo(gr * 0.24 + Math.cos(PI - 1.25) * gr * 0.58, Math.sin(PI - 1.25) * gr * 0.58);
      ctx.arc(gr * 0.24, 0, gr * 0.58, PI - 1.25, PI + 1.25);
      ctx.stroke();
    } else {
      // Руна копья и крыльев
      ctx.moveTo(0, -gr);
      ctx.lineTo(0, gr);
      ctx.moveTo(-gr * 0.62, -gr * 0.18);
      ctx.lineTo(0, -gr);
      ctx.lineTo(gr * 0.62, -gr * 0.18);
      ctx.moveTo(-gr * 0.52, gr * 0.36);
      ctx.lineTo(gr * 0.52, gr * 0.36);
      ctx.stroke();
    }
    ctx.restore();

    // Центральная сияющая точка-ядро
    if (armed) {
      ctx.fillStyle = `rgba(255, 254, 232, ${(0.85 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawPaladinSpearObstacles() {
  // Детализированное Копьё Небес, воткнутое ПОЛУБОКОМ в каменные плиты (физическая преграда-колонна)
  for (const sp of paladinSpearObstacles) {
    const dir = sp.tiltDir || 1;
    const pulse = 0.74 + 0.26 * Math.sin(gameTime * 4.4 + sp.x);
    ctx.save();
    ctx.translate(sp.x, sp.y);

    // 1. Тёмная расщелина удара и сияющие золотые трещины в плитах
    ctx.fillStyle = 'rgba(18, 13, 9, 0.78)';
    ctx.strokeStyle = PAL_VFX_INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 6, 30, 17, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Мягкий золотой ореол из-под разлома
    palDrawSoftGlow(
      0,
      5,
      36,
      `rgba(255, 253, 224, ${(0.28 * pulse).toFixed(3)})`,
      `rgba(255, 214, 92, ${(0.16 * pulse).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );

    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const a = (TAU / 6) * k + 0.28;
      const x1 = Math.cos(a) * 10;
      const y1 = 5 + Math.sin(a) * 6;
      const x2 = Math.cos(a) * 32;
      const y2 = 5 + Math.sin(a) * 19;
      ctx.strokeStyle = 'rgba(26, 20, 16, 0.85)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 224, 118, ${(0.58 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // 2. Длинная тень наклонённого копья на полу
    ctx.fillStyle = 'rgba(10, 8, 6, 0.44)';
    ctx.beginPath();
    ctx.moveTo(-10, 7);
    ctx.lineTo(dir * 84, -24);
    ctx.lineTo(dir * 92, -10);
    ctx.lineTo(10, 14);
    ctx.closePath();
    ctx.fill();

    // 3. Гигантское Золотое Копьё Света, воткнутое ПОЛУБОКОМ (угол ~32° от горизонтали)
    ctx.save();
    ctx.rotate(dir > 0 ? PI - 0.56 : 0.56);
    ctx.translate(-34, 0);
    palDrawDetailedSpear(1.34, 0.9, pulse, true);
    ctx.restore();

    // 4. Выбитые каменные осколки у основания (перекрывают место входа лезвия в пол)
    ctx.fillStyle = '#5a534a';
    ctx.strokeStyle = PAL_VFX_INK;
    ctx.lineWidth = 1.4;
    for (const [ox, oy, rx, ry, rot] of [
      [-12, 8, 6.5, 4.2, -0.3],
      [11, 9, 7.2, 4.4, 0.35],
      [0, 12, 5.8, 3.6, 0.1]
    ]) {
      ctx.beginPath();
      ctx.ellipse(ox, oy, rx, ry, rot, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawPaladinBeams() {
  for (const bm of paladinBeams) {
    const dur = Math.max(0.01, bm.delay || 0.92);
    const prog = clamp((bm.timer || 0) / dur, 0, 1);
    const R = bm.radius;
    const pulse = 0.8 + 0.2 * Math.sin(gameTime * 16 + bm.x);
    ctx.save();
    ctx.translate(bm.x, bm.y);

    // 1. Тёмная подложка + мягкое радиальное свечение на полу
    palDrawSoftGlow(
      0,
      0,
      R * 1.18,
      `rgba(255, 253, 224, ${(0.22 + prog * 0.42).toFixed(3)})`,
      `rgba(255, 214, 92, ${(0.14 + prog * 0.24).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );

    // 2. Контрастная граница радиуса поражения (ink + двойное золотое кольцо)
    ctx.strokeStyle = 'rgba(26, 20, 16, 0.72)';
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 224, 118, ${(0.62 + prog * 0.38).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    // Вращающийся внутренний пунктирный рунный обод
    ctx.save();
    ctx.rotate(gameTime * (1.2 + prog * 1.8));
    ctx.strokeStyle = `rgba(255, 246, 196, ${(0.5 + prog * 0.45).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.82, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Сжимающееся кольцо-таймер до удара луча
    ctx.strokeStyle = `rgba(255, 253, 224, ${(0.55 + prog * 0.45).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, R * (1 - prog * 0.88)), 0, TAU);
    ctx.stroke();

    // Фирменный крест Света в центре метки
    const crossSz = R * (0.34 + prog * 0.14);
    palDrawCross(0, 0, crossSz, crossSz, Math.max(2.4, R * 0.09), `rgba(255, 247, 212, ${(0.45 + prog * 0.48).toFixed(3)})`, null);

    // 3. Многослойный нисходящий столб Света сверху экрана (без shadowBlur)
    const outerW = R * (0.52 + prog * 1.35);
    const bgOuter = ctx.createLinearGradient(-outerW * 0.5, 0, outerW * 0.5, 0);
    bgOuter.addColorStop(0, 'rgba(255, 198, 60, 0)');
    bgOuter.addColorStop(0.5, `rgba(255, 214, 92, ${((0.18 + prog * 0.36) * pulse).toFixed(3)})`);
    bgOuter.addColorStop(1, 'rgba(255, 198, 60, 0)');
    ctx.fillStyle = bgOuter;
    ctx.fillRect(-outerW * 0.5, -660, outerW, 660);

    const coreW = R * (0.16 + prog * 0.62);
    const bgCore = ctx.createLinearGradient(-coreW * 0.5, 0, coreW * 0.5, 0);
    bgCore.addColorStop(0, 'rgba(255, 253, 224, 0)');
    bgCore.addColorStop(0.5, `rgba(255, 253, 224, ${(0.28 + prog * 0.64).toFixed(3)})`);
    bgCore.addColorStop(1, 'rgba(255, 253, 224, 0)');
    ctx.fillStyle = bgCore;
    ctx.fillRect(-coreW * 0.5, -660, coreW, 660);

    // Яркая предвспышка в самом конце таймера (prog > 0.82)
    if (prog > 0.82) {
      const fk = (prog - 0.82) / 0.18;
      palDrawSoftGlow(
        0,
        0,
        R * (0.7 + fk * 0.55),
        `rgba(255, 255, 244, ${(0.65 * fk).toFixed(3)})`,
        `rgba(255, 234, 142, ${(0.35 * fk).toFixed(3)})`,
        'rgba(255, 198, 60, 0)'
      );
    }

    ctx.restore();
  }
}

function drawPaladinSkySpears() {
  for (const sp of paladinSkySpears) {
    const dur = Math.max(0.01, sp.delay || 3.15);
    const prog = clamp((sp.timer || 0) / dur, 0, 1);
    const R = sp.radius;
    const outerR = sp.outerRadius || R * 1.5;
    const pulse = 0.8 + 0.2 * Math.sin(gameTime * (7 + prog * 9));

    ctx.save();
    ctx.translate(sp.x, sp.y);

    // 1. Внешний подрадиус ударной волны (сниженный урон — чёткая пунктирная граница)
    const og = ctx.createRadialGradient(0, 0, R * 0.88, 0, 0, outerR);
    og.addColorStop(0, `rgba(255, 214, 92, ${(0.08 + prog * 0.14).toFixed(3)})`);
    og.addColorStop(1, `rgba(216, 171, 76, ${(0.02 + prog * 0.06).toFixed(3)})`);
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = `rgba(26, 20, 16, ${(0.38 + prog * 0.24).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = `rgba(247, 222, 136, ${(0.34 + prog * 0.34).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // 2. Основной радиус падения Копья Небес (полный урон — максимальный контраст!)
    palDrawSoftGlow(
      0,
      0,
      R * 1.08,
      `rgba(255, 253, 224, ${((0.2 + prog * 0.42) * pulse).toFixed(3)})`,
      `rgba(255, 214, 92, ${((0.14 + prog * 0.26) * pulse).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );

    // Контрастный ink-контур + основное золотое кольцо поражения
    ctx.strokeStyle = 'rgba(26, 20, 16, 0.8)';
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 224, 118, ${(0.68 + prog * 0.32).toFixed(3)})`;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    // Вращающееся внутреннее рунное кольцо с глифами (крест / ромб / шеврон)
    ctx.save();
    ctx.rotate(gameTime * (0.55 + prog * 1.35));
    ctx.strokeStyle = `rgba(255, 246, 196, ${(0.52 + prog * 0.42).toFixed(3)})`;
    ctx.lineWidth = 1.45;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.84, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    palDrawRuneRingGlyphs(R * 0.92, 12, Math.max(3.6, R * 0.055), `rgba(255, 246, 196, ${(0.6 + prog * 0.38).toFixed(3)})`, 1.45);
    ctx.restore();

    // Фирменный золотой крест наведения в центре точки падения
    const crossR = R * (0.34 + prog * 0.14);
    palDrawCross(0, 0, crossR, crossR, Math.max(3.6, R * 0.06), `rgba(255, 247, 212, ${(0.42 + prog * 0.5).toFixed(3)})`, `rgba(156, 110, 34, ${(0.5 + prog * 0.4).toFixed(3)})`);

    // Сжимающееся яркое кольцо-таймер
    ctx.strokeStyle = `rgba(255, 253, 224, ${(0.55 + prog * 0.45).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, R * (1 - prog * 0.88)), 0, TAU);
    ctx.stroke();

    // Вертикальный небесный луч-прицел сверху (разгорается перед падением)
    const beamW = R * (0.14 + prog * 0.55);
    const beamG = ctx.createLinearGradient(-beamW * 0.5, 0, beamW * 0.5, 0);
    beamG.addColorStop(0, 'rgba(255, 214, 92, 0)');
    beamG.addColorStop(0.5, `rgba(255, 253, 224, ${(0.1 + prog * 0.34).toFixed(3)})`);
    beamG.addColorStop(1, 'rgba(255, 214, 92, 0)');
    ctx.fillStyle = beamG;
    ctx.fillRect(-beamW * 0.5, -680, beamW, 680);

    // 3. Падающее с неба гигантское Золотое Копьё Света на финальных 48% таймера
    if (prog > 0.52) {
      const fallK = clamp((prog - 0.52) / 0.48, 0, 1);
      const easeFall = fallK * fallK;
      const dropY = lerp(-560, 0, easeFall);
      const dropX = lerp(220, 0, easeFall);

      ctx.save();
      ctx.translate(dropX, dropY);
      ctx.rotate(PI - 0.56);

      // Многослойный световой шлейф позади падающего копья (в сторону -X)
      const trailLen = 170 + fallK * 150;
      const tGrad = ctx.createLinearGradient(10, 0, -trailLen, 0);
      tGrad.addColorStop(0, `rgba(255, 253, 224, ${(0.72 * fallK).toFixed(3)})`);
      tGrad.addColorStop(0.35, `rgba(255, 214, 92, ${(0.42 * fallK).toFixed(3)})`);
      tGrad.addColorStop(1, 'rgba(255, 198, 60, 0)');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.moveTo(22, -16);
      ctx.lineTo(-trailLen, -4);
      ctx.lineTo(-trailLen, 4);
      ctx.lineTo(22, 16);
      ctx.closePath();
      ctx.fill();

      // Детализированное Золотое Копьё Света в едином дизайне с Фазой III
      ctx.translate(-34, 0);
      palDrawDetailedSpear(1.38, 1.15, pulse, false);
      ctx.restore();

      // Ослепительная вспышка в точке касания на самом подлёте (fallK > 0.8)
      if (fallK > 0.8) {
        const hitK = (fallK - 0.8) / 0.2;
        palDrawSoftGlow(
          0,
          0,
          R * (0.45 + hitK * 0.85),
          `rgba(255, 255, 245, ${(0.85 * hitK).toFixed(3)})`,
          `rgba(255, 226, 118, ${(0.48 * hitK).toFixed(3)})`,
          'rgba(255, 198, 60, 0)'
        );
      }
    }

    ctx.restore();
  }
}

function drawPaladinThrownSpear() {
  if (!paladinThrownSpear) return;
  const ts = paladinThrownSpear;
  const pal = enemies.find((en) => en.id === ts.ownerId && en.state !== 'dead');
  const pulse = 0.8 + 0.2 * Math.sin(gameTime * 14);

  // 1. Многослойная золотая линия притяжения к руке Паладина («Молот Тора»!)
  if (pal && (ts.phase === 'stuck' || ts.phase === 'return')) {
    const isRet = ts.phase === 'return';
    ctx.save();
    ctx.lineCap = 'round';
    // Широкий мягкий золотой ореол
    ctx.strokeStyle = isRet ? 'rgba(255, 214, 92, 0.34)' : 'rgba(255, 214, 92, 0.2)';
    ctx.lineWidth = isRet ? 11 : 6.5;
    ctx.beginPath();
    ctx.moveTo(ts.x, ts.y);
    ctx.lineTo(pal.x, pal.y);
    ctx.stroke();

    // Основная золотая нить
    ctx.strokeStyle = isRet ? 'rgba(255, 236, 138, 0.92)' : 'rgba(247, 222, 136, 0.62)';
    ctx.lineWidth = isRet ? 3.4 : 2.0;
    ctx.setLineDash([14, 7]);
    ctx.lineDashOffset = (isRet ? 1 : -1) * gameTime * 120;
    ctx.beginPath();
    ctx.moveTo(ts.x, ts.y);
    ctx.lineTo(pal.x, pal.y);
    ctx.stroke();

    // Яркая бело-золотая жила при возврате
    if (isRet) {
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255, 254, 232, 0.86)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ts.x, ts.y);
      ctx.lineTo(pal.x, pal.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Само брошенное Золотое Копьё Света в 100% едином стиле с render_paladin.js
  ctx.save();
  ctx.translate(ts.x, ts.y);

  // Если воткнулось — золотой рунный ореол вибрации вокруг точки удара
  if (ts.phase === 'stuck') {
    palDrawSoftGlow(
      0,
      0,
      26,
      `rgba(255, 253, 224, ${(0.38 * pulse).toFixed(3)})`,
      `rgba(255, 214, 92, ${(0.2 * pulse).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );
    ctx.strokeStyle = `rgba(255, 246, 196, ${(0.55 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + Math.sin(gameTime * 18) * 2.5, 0, TAU);
    ctx.stroke();
  }

  ctx.rotate(ts.angle);

  // Световой шлейф позади при полёте ('out' или 'return')
  if (ts.phase === 'out' || ts.phase === 'return') {
    const tLen = ts.phase === 'return' ? 92 : 76;
    const trG = ctx.createLinearGradient(12, 0, -tLen, 0);
    trG.addColorStop(0, 'rgba(255, 253, 224, 0.65)');
    trG.addColorStop(0.45, 'rgba(255, 214, 92, 0.34)');
    trG.addColorStop(1, 'rgba(255, 198, 60, 0)');
    ctx.fillStyle = trG;
    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.lineTo(-tLen, -2);
    ctx.lineTo(-tLen, 2);
    ctx.lineTo(22, 10);
    ctx.closePath();
    ctx.fill();
  }

  palDrawDetailedSpear(0.96, ts.phase === 'return' ? 1.15 : 0.92, pulse, false);
  ctx.restore();
}

// Посох Епископа Света (старшая, богато украшенная версия drawPriestStaff из render_paladin.js)
function palDrawBishopStaff(s, chantPower, t) {
  ctx.save();
  const len = 32 * s;
  const headX = len;
  const pulse = 0.78 + 0.22 * Math.sin(t * 7.5);

  // Резное золотое древко посоха
  const sg = ctx.createLinearGradient(0, -2.4 * s, 0, 2.4 * s);
  sg.addColorStop(0, PAL_VFX_GOLD.bright);
  sg.addColorStop(0.5, PAL_VFX_GOLD.mid);
  sg.addColorStop(1, PAL_VFX_GOLD.deep);
  ctx.fillStyle = sg;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.rect(-9 * s, -2.0 * s, len + 7 * s, 4.0 * s);
  ctx.fill();
  ctx.stroke();

  // Декоративные золотые кольца-муфты
  ctx.fillStyle = PAL_VFX_GOLD.bright;
  for (const rx of [-6 * s, 10 * s, headX - 6 * s]) {
    ctx.fillRect(rx, -2.7 * s, 2.8 * s, 5.4 * s);
    ctx.strokeRect(rx, -2.7 * s, 2.8 * s, 5.4 * s);
  }

  // Сияние навершия (резко усиливается при чтении заклинания воскрешения!)
  const glowR = (11 + chantPower * 14) * s;
  palDrawSoftGlow(
    headX + 3.5 * s,
    0,
    glowR,
    `rgba(255, 253, 224, ${((0.48 + chantPower * 0.48) * pulse).toFixed(3)})`,
    `rgba(255, 214, 92, ${((0.26 + chantPower * 0.34) * pulse).toFixed(3)})`,
    'rgba(255, 198, 60, 0)'
  );

  // Солнечный золотой обод навершия с ink-контуром
  ctx.strokeStyle = PAL_VFX_GOLD.hi;
  ctx.lineWidth = 2.3 * s;
  ctx.beginPath();
  ctx.arc(headX + 3.5 * s, 0, 6.6 * s, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(headX + 3.5 * s, 0, 7.7 * s, 0, TAU);
  ctx.stroke();

  // Внутренний золотой крест Паладина в навершии
  palDrawCross(headX + 3.5 * s, 0, 5.4 * s, 5.4 * s, 1.85 * s, PAL_VFX_GOLD.bright, PAL_VFX_GOLD.deep);

  // Вращающиеся лучи света на навершии при пении ритуала
  if (chantPower > 0.08) {
    ctx.strokeStyle = `rgba(255, 253, 224, ${(0.88 * chantPower).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = t * 2.8 + PI * 0.5 * i;
      const r1 = 4.2 * s;
      const r2 = (10.5 + chantPower * 7.5) * s;
      ctx.moveTo(headX + 3.5 * s + Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(headX + 3.5 * s + Math.cos(a) * r2, Math.sin(a) * r2);
    }
    ctx.stroke();
  }

  // Яркое ядро света
  ctx.fillStyle = '#fffef4';
  ctx.beginPath();
  ctx.arc(headX + 3.5 * s, 0, (2.3 + chantPower * 1.5) * s, 0, TAU);
  ctx.fill();

  ctx.restore();
}

// Высокодетализированная top-down модель Епископа (старшая версия Священника Света)
function palDrawBishopModel(b, idx, chantPower, t) {
  const s = 1.06;
  const sway = Math.sin(t * (b.chanting ? 3.2 : 7.5) + idx * 1.4) * (b.chanting ? 1.4 : 2.2) * s;
  const breath = Math.sin(t * 3.0 + idx);

  ctx.save();
  ctx.translate(b.x, b.y);

  // 1. Малый рунный круг света под ногами Епископа во время чтения заклинания
  if (chantPower > 0.05) {
    const rr = (19 + chantPower * 5) * s;
    palDrawSoftGlow(
      0,
      0,
      rr * 1.25,
      `rgba(255, 253, 224, ${(0.22 * chantPower).toFixed(3)})`,
      `rgba(255, 214, 92, ${(0.12 * chantPower).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );
    ctx.save();
    ctx.rotate(t * (idx % 2 === 0 ? 1.0 : -1.0));
    ctx.strokeStyle = `rgba(255, 224, 118, ${(0.78 * chantPower).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 246, 196, ${(0.62 * chantPower).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 3.5]);
    ctx.beginPath();
    ctx.arc(0, 0, rr * 0.78, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.rotate(b.angle || 0);

  // 2. Тень под Епископом
  ctx.fillStyle = 'rgba(14, 10, 8, 0.46)';
  ctx.beginPath();
  ctx.ellipse(-1 * s, 3.5 * s, 16 * s, 13 * s, 0, 0, TAU);
  ctx.fill();

  // 3. Развевающаяся бело-золотая мантия Епископа с богатой двойной каймой и крестом
  ctx.save();
  const cloakLen = 18.5 * s;
  const cloakW = 15.6 * s;
  const cg = ctx.createLinearGradient(-cloakLen - 4 * s, 0, 4 * s, 0);
  cg.addColorStop(0, PAL_VFX_CLOTH.deep);
  cg.addColorStop(0.32, PAL_VFX_CLOTH.low);
  cg.addColorStop(0.72, PAL_VFX_CLOTH.mid);
  cg.addColorStop(1, PAL_VFX_CLOTH.hi);
  ctx.fillStyle = cg;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 1.85;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-2 * s, -cloakW * 0.8);
  ctx.quadraticCurveTo(-cloakLen * 0.86, -cloakW * 1.06, -cloakLen, -cloakW * 0.46 + sway * 0.6);
  ctx.quadraticCurveTo(-cloakLen - 4.5 * s, sway * 0.85, -cloakLen, cloakW * 0.46 + sway * 0.6);
  ctx.quadraticCurveTo(-cloakLen * 0.86, cloakW * 1.06, -2 * s, cloakW * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Богатая золотая кайма подола
  ctx.strokeStyle = PAL_VFX_GOLD.hi;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-cloakLen * 0.7, -cloakW * 0.74 + sway * 0.35);
  ctx.quadraticCurveTo(-cloakLen - 0.8 * s, sway * 0.75, -cloakLen * 0.7, cloakW * 0.74 + sway * 0.35);
  ctx.stroke();

  // Вышитый золотой крест на спине мантии
  palDrawCross(-cloakLen * 0.54, sway * 0.3, 3.2 * s, 2.3 * s, 1.25 * s, PAL_VFX_GOLD.mid, PAL_VFX_GOLD.deep);
  ctx.restore();

  // 4. Посох Епископа в правой руке (выдвигается вперёд при чтении заклинания)
  ctx.save();
  ctx.translate((5 + chantPower * 4.5) * s, (10.5 - chantPower * 1.5) * s);
  ctx.rotate(0.24 - chantPower * 0.18 + breath * 0.025);
  palDrawBishopStaff(s, chantPower, t);
  // Правая рука в белом рукаве с золотым манжетом
  ctx.fillStyle = PAL_VFX_CLOTH.hi;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.arc(3.5 * s, 0, 3.3 * s, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 5. Левая молитвенная рука (вытягивается вперёд с искрой света при заклинании)
  ctx.save();
  const lx = (7.2 + chantPower * 6.5) * s;
  const ly = (-10.8 + chantPower * 2.2) * s;
  ctx.fillStyle = PAL_VFX_CLOTH.hi;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 4.5 * s, 3.1 * s, 0.35, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PAL_VFX_GOLD.hi;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(lx - 1.2 * s, ly, 2.6 * s, -1.2, 1.2);
  ctx.stroke();
  if (chantPower > 0.1) {
    palDrawSoftGlow(
      lx + 2.8 * s,
      ly,
      8.5 * s * chantPower,
      'rgba(255, 253, 224, 0.78)',
      'rgba(255, 214, 92, 0.32)',
      'rgba(255, 198, 60, 0)'
    );
  }
  ctx.restore();

  // 6. Торс в белой ризе и богатой золотой епископской пелерине-оплечье
  const torsoRX = (10.8 + breath * 0.2) * s;
  const torsoRY = (14.8 + breath * 0.18) * s;
  const rg = ctx.createRadialGradient(-2 * s, -2 * s, 1.5, 0, 0, torsoRY);
  rg.addColorStop(0, '#ffffff');
  rg.addColorStop(0.5, PAL_VFX_CLOTH.mid);
  rg.addColorStop(1, PAL_VFX_CLOTH.deep);
  ctx.fillStyle = rg;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(0, 0, torsoRX, torsoRY, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  // Богатая золотая епископская пелерина (оплечье)
  const pelG = ctx.createRadialGradient(0, 0, 2, 0, 0, torsoRY * 0.82);
  pelG.addColorStop(0, PAL_VFX_GOLD.bright);
  pelG.addColorStop(0.55, PAL_VFX_GOLD.mid);
  pelG.addColorStop(1, PAL_VFX_GOLD.low);
  ctx.fillStyle = pelG;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0.4 * s, 0, torsoRX * 0.74, torsoRY * 0.78, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  // Золотые наплечные медальоны
  for (const side of [-1, 1]) {
    ctx.fillStyle = PAL_VFX_GOLD.hi;
    ctx.strokeStyle = PAL_VFX_INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0.6 * s, side * 11.4 * s, 5.0 * s, 3.8 * s, side * 0.25, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  // 7. Высокая золотая митра Епископа (старшая форма поверх капюшона)
  const hr = 8.8 * s;
  const mg = ctx.createRadialGradient(2 * s, -1.8 * s, 1, -1 * s, 0, hr * 1.4);
  mg.addColorStop(0, PAL_VFX_GOLD.bright);
  mg.addColorStop(0.45, PAL_VFX_GOLD.hi);
  mg.addColorStop(0.8, PAL_VFX_GOLD.mid);
  mg.addColorStop(1, PAL_VFX_GOLD.low);
  ctx.fillStyle = mg;
  ctx.strokeStyle = PAL_VFX_INK;
  ctx.lineWidth = 1.85;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-hr * 1.32, 0);
  ctx.quadraticCurveTo(-hr * 0.2, -hr * 1.08, hr * 0.96, -hr * 0.72);
  ctx.quadraticCurveTo(hr * 1.28, 0, hr * 0.96, hr * 0.72);
  ctx.quadraticCurveTo(-hr * 0.2, hr * 1.08, -hr * 1.32, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Белые вышитые вставки и золотой крест на гребне митры
  ctx.strokeStyle = PAL_VFX_CLOTH.hi;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(1.8 * s, 0, hr * 0.74, -0.98, 0.98);
  ctx.stroke();
  palDrawCross(-1.6 * s, 0, 3.6 * s, 2.5 * s, 1.25 * s, PAL_VFX_GOLD.bright, PAL_VFX_GOLD.deep);

  // Тень под ободом митры + сияющие золотые глаза
  ctx.fillStyle = '#241c18';
  ctx.beginPath();
  ctx.ellipse(hr * 0.64, 0, hr * 0.32, hr * 0.44, 0, 0, TAU);
  ctx.fill();

  const eyeGlow = Math.min(1, 0.8 + 0.2 * Math.sin(t * 7 + idx) + chantPower * 0.22);
  ctx.fillStyle = `rgba(255, 246, 186, ${eyeGlow.toFixed(3)})`;
  for (const sy of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(hr * 0.7, sy * hr * 0.19, 1.35 * s, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

function drawPaladinCutscene() {
  if (!paladinCutscene) return;
  const cs = paladinCutscene;
  const t = cs.timer || 0;
  const pulse = 0.8 + 0.2 * Math.sin(gameTime * 8.5);
  const ritualBuild = t >= 5.5 ? clamp((t - 5.5) / 3.7, 0, 1) : 0; // 0..1 к моменту воскрешения (9.2с)

  // 1. Соборный рунный круг воскрешения вокруг поверженного Паладина (5.2с → 12.2с)
  if (t >= 5.2 && t <= 12.2) {
    const alpha = t < 9.2 ? clamp((t - 5.2) / 1.8, 0, 1) : clamp(1 - (t - 9.2) / 3.0, 0, 1);
    const R = 115;
    ctx.save();
    ctx.translate(cs.x, cs.y);

    // Мягкий соборный ореол на каменных плитах (без shadowBlur)
    palDrawSoftGlow(
      0,
      0,
      R + 34,
      `rgba(255, 253, 224, ${((0.36 + ritualBuild * 0.22) * alpha * pulse).toFixed(3)})`,
      `rgba(255, 214, 92, ${((0.2 + ritualBuild * 0.14) * alpha * pulse).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );

    // Внешнее вращающееся рунное кольцо с 12 глифами
    ctx.save();
    ctx.rotate(gameTime * (0.35 + ritualBuild * 0.65));
    ctx.strokeStyle = `rgba(26, 20, 16, ${(0.55 * alpha).toFixed(3)})`;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 224, 118, ${(0.92 * alpha).toFixed(3)})`;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 246, 196, ${(0.82 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.84, 0, TAU);
    ctx.stroke();

    palDrawRuneRingGlyphs(R * 0.92, 12, 5.2, `rgba(255, 246, 196, ${(0.92 * alpha * pulse).toFixed(3)})`, 1.65);

    // Внутренний соборный 8-лучевой орнамент
    ctx.strokeStyle = `rgba(255, 232, 146, ${(0.42 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (TAU / 8) * k;
      ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
      ctx.lineTo(Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.82);
    }
    ctx.stroke();
    ctx.restore();

    // Встречно вращающийся внутренний пунктирный круг + крест под Паладином
    ctx.save();
    ctx.rotate(-gameTime * (0.5 + ritualBuild * 0.8));
    ctx.strokeStyle = `rgba(255, 253, 224, ${(0.68 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.56, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    palDrawCross(0, 0, 42, 42, 6.5, `rgba(255, 247, 212, ${(0.28 * alpha * pulse).toFixed(3)})`, null);
    ctx.restore();
  }

  // 2. Золотой небесный столб света на теле Паладина (нарастает 5.8с → 9.2с, вспышка в 9.2с, гаснет до 11.6с)
  if (t >= 5.8 && t <= 11.6) {
    const pAlpha = t < 9.2 ? clamp((t - 5.8) / 3.4, 0, 1) : clamp(1 - (t - 9.2) / 2.4, 0, 1);
    const surge = t >= 9.0 && t <= 9.8 ? Math.sin(clamp((t - 9.0) / 0.8, 0, 1) * PI) : 0;
    const outerW = 44 + pAlpha * 68 + surge * 58;
    const coreW = 14 + pAlpha * 28 + surge * 34;

    ctx.save();
    ctx.translate(cs.x, cs.y);

    const gOut = ctx.createLinearGradient(-outerW * 0.5, 0, outerW * 0.5, 0);
    gOut.addColorStop(0, 'rgba(255, 198, 60, 0)');
    gOut.addColorStop(0.5, `rgba(255, 214, 92, ${((0.18 + pAlpha * 0.34 + surge * 0.28) * pulse).toFixed(3)})`);
    gOut.addColorStop(1, 'rgba(255, 198, 60, 0)');
    ctx.fillStyle = gOut;
    ctx.fillRect(-outerW * 0.5, -700, outerW, 700);

    const gCore = ctx.createLinearGradient(-coreW * 0.5, 0, coreW * 0.5, 0);
    gCore.addColorStop(0, 'rgba(255, 253, 224, 0)');
    gCore.addColorStop(0.5, `rgba(255, 254, 236, ${Math.min(0.95, 0.24 + pAlpha * 0.52 + surge * 0.42).toFixed(3)})`);
    gCore.addColorStop(1, 'rgba(255, 253, 224, 0)');
    ctx.fillStyle = gCore;
    ctx.fillRect(-coreW * 0.5, -700, coreW, 700);

    // Мощный ореол в центре воскрешения
    palDrawSoftGlow(
      0,
      0,
      46 + pAlpha * 34 + surge * 52,
      `rgba(255, 255, 240, ${Math.min(0.92, (0.3 + pAlpha * 0.4 + surge * 0.45) * pulse).toFixed(3)})`,
      `rgba(255, 218, 98, ${Math.min(0.65, (0.16 + pAlpha * 0.24 + surge * 0.28) * pulse).toFixed(3)})`,
      'rgba(255, 198, 60, 0)'
    );
    ctx.restore();
  }

  // 3. Расходящаяся двойная золотая волна воскрешения (сразу после t = 9.2с)
  if (t >= 9.2 && t <= 10.6) {
    const wk = clamp((t - 9.2) / 1.4, 0, 1);
    const waveAlpha = 1 - wk;
    const waveR = lerp(24, 245, 1 - (1 - wk) * (1 - wk));
    ctx.save();
    ctx.translate(cs.x, cs.y);

    ctx.strokeStyle = `rgba(255, 214, 92, ${(0.55 * waveAlpha).toFixed(3)})`;
    ctx.lineWidth = 10 * waveAlpha + 2;
    ctx.beginPath();
    ctx.arc(0, 0, waveR, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 253, 224, ${(0.92 * waveAlpha).toFixed(3)})`;
    ctx.lineWidth = 3.2 * waveAlpha + 1;
    ctx.beginPath();
    ctx.arc(0, 0, waveR, 0, TAU);
    ctx.stroke();

    // Вторая догоняющая руническая волна
    const waveR2 = waveR * 0.72;
    ctx.strokeStyle = `rgba(255, 246, 196, ${(0.62 * waveAlpha).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, waveR2, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 4. Многослойные лучи воскрешения от посохов 5 Епископов, сходящиеся строго в (cs.x, cs.y)
  const bishops = cs.bishops || [];
  const chantFade = t >= 9.2 ? clamp(1 - (t - 9.2) / 1.35, 0, 1) : clamp((t - 5.5) / 0.55, 0, 1);
  for (let i = 0; i < bishops.length; i++) {
    const b = bishops[i];
    if (!b.visible || !b.chanting || chantFade <= 0.02) continue;
    const ang = b.angle || 0;
    const s = 1.06;
    // Координаты навершия посоха в мировом пространстве
    const lx = (5 + 4.5 * chantFade + Math.cos(0.06) * 35.5) * s;
    const ly = (10.5 - 1.5 * chantFade + Math.sin(0.06) * 35.5) * s;
    const tipX = b.x + Math.cos(ang) * lx - Math.sin(ang) * ly;
    const tipY = b.y + Math.sin(ang) * lx + Math.cos(ang) * ly;

    ctx.save();
    ctx.lineCap = 'round';
    // Широкий золотой ореол луча
    ctx.strokeStyle = `rgba(255, 214, 92, ${(0.28 * chantFade * pulse).toFixed(3)})`;
    ctx.lineWidth = 12 + ritualBuild * 5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(cs.x, cs.y);
    ctx.stroke();

    // Средний плотный золотой луч
    ctx.strokeStyle = `rgba(255, 232, 134, ${(0.72 * chantFade * pulse).toFixed(3)})`;
    ctx.lineWidth = 4.6 + ritualBuild * 2.2;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(cs.x, cs.y);
    ctx.stroke();

    // Яркое бело-золотое ядро
    ctx.strokeStyle = `rgba(255, 254, 236, ${(0.92 * chantFade).toFixed(3)})`;
    ctx.lineWidth = 1.8 + ritualBuild * 0.9;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(cs.x, cs.y);
    ctx.stroke();

    // Бегущие вдоль луча к Паладину световые сгустки
    for (let k = 0; k < 2; k++) {
      const f = (gameTime * 1.45 + i * 0.21 + k * 0.5) % 1;
      const px = lerp(tipX, cs.x, f);
      const py = lerp(tipY, cs.y, f);
      palDrawSoftGlow(
        px,
        py,
        7.5,
        `rgba(255, 254, 236, ${(0.85 * chantFade).toFixed(3)})`,
        `rgba(255, 214, 92, ${(0.35 * chantFade).toFixed(3)})`,
        'rgba(255, 198, 60, 0)'
      );
    }
    ctx.restore();
  }

  // 5. Сами 5 Епископов (высокодетализированные модели top-down в едином стиле с render_paladin.js)
  for (let i = 0; i < bishops.length; i++) {
    const b = bishops[i];
    if (!b.visible) continue;
    const bChant = b.chanting ? chantFade : 0;
    palDrawBishopModel(b, i, bChant, gameTime);
  }
}

function drawNecroEruptions() {
  for (const er of necroEruptions) {
    const dur = Math.max(0.01, er.delay || er.duration || 0.85);
    const prog = clamp((er.timer || 0) / dur, 0, 1);
    ctx.save();
    ctx.translate(er.x, er.y);
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, er.radius);
    g.addColorStop(0, `rgba(176, 62, 255, ${0.18 + prog * 0.34})`);
    g.addColorStop(0.75, `rgba(116, 26, 194, ${0.12 + prog * 0.22})`);
    g.addColorStop(1, 'rgba(64, 12, 110, 0.04)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, er.radius, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = `rgba(218, 124, 255, ${0.5 + prog * 0.5})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, er.radius, 0, TAU);
    ctx.stroke();

    // Растущий внутренний круг-таймер до шипов
    ctx.strokeStyle = `rgba(255, 194, 255, ${0.45 + prog * 0.55})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, er.radius * prog, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

function drawGolemDrops() {
  for (const gd of golemDrops) {
    const dur = Math.max(0.01, gd.airTime || gd.duration || 1.4);
    const prog = clamp((gd.timer || 0) / dur, 0, 1);
    ctx.save();
    ctx.translate(gd.x, gd.y);
    // Тень падающего голема растёт по мере приближения к земле
    ctx.fillStyle = `rgba(12, 6, 16, ${0.22 + prog * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, gd.radius * (0.35 + prog * 0.55), gd.radius * (0.25 + prog * 0.45), 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 76, 86, ${0.55 + prog * 0.45})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, gd.radius, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = `rgba(255, 206, 134, ${0.45 + prog * 0.55})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, gd.radius * (1 - prog * 0.72), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

function drawNecroCutscene() {
  if (!necroCutscene) return;
  const cs = necroCutscene;
  const t = cs.timer || 0;
  const dur = Math.max(0.01, cs.duration || 8.0);
  const R = 132;
  ctx.save();
  ctx.translate(cs.x, cs.y);

  // Фиолетовая пентаграмма ритуала жертвоприношения (разгорается с 1.0с до 4.85с, затем плавно гаснет)
  const glowAlpha =
    t < 4.85
      ? clamp((t - 0.8) / 2.2, 0, 1)
      : clamp(1 - (t - 4.85) / 2.8, 0, 1);
  if (glowAlpha > 0.02) {
    const pulse = 0.82 + 0.18 * Math.sin(gameTime * 8);
    ctx.save();
    ctx.rotate(gameTime * (t >= 2.4 && t < 4.85 ? 0.9 : 0.42));
    const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, R + 28);
    grad.addColorStop(0, `rgba(202, 92, 255, ${0.38 * glowAlpha * pulse})`);
    grad.addColorStop(0.65, `rgba(122, 28, 206, ${0.24 * glowAlpha * pulse})`);
    grad.addColorStop(1, 'rgba(54, 10, 102, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, R + 28, 0, TAU);
    ctx.fill();

    // Внешний и внутренний рунические круги
    ctx.strokeStyle = `rgba(226, 146, 255, ${0.9 * glowAlpha})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.88, 0, TAU);
    ctx.stroke();

    // Ритуальные рунические штрихи по ободу
    ctx.strokeStyle = `rgba(244, 198, 255, ${0.75 * glowAlpha})`;
    ctx.lineWidth = 1.6;
    for (let rIdx = 0; rIdx < 15; rIdx++) {
      const ra = (TAU / 15) * rIdx;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ra) * R * 0.89, Math.sin(ra) * R * 0.89);
      ctx.lineTo(Math.cos(ra) * R * 0.99, Math.sin(ra) * R * 0.99);
      ctx.stroke();
    }

    // Пятиконечная звезда
    ctx.strokeStyle = `rgba(232, 154, 255, ${0.95 * glowAlpha})`;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const idx = (i * 2) % 5;
      const a = -PI * 0.5 + (idx / 5) * TAU;
      const px = Math.cos(a) * R * 0.88;
      const py = Math.sin(a) * R * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Нити душ от каждого живого скелета к центру пентаграммы (2.2с → 4.85с)
  if (t >= 2.2 && t < 4.85) {
    const beamAlpha = clamp((t - 2.2) / 1.0, 0, 1);
    ctx.save();
    ctx.strokeStyle = `rgba(216, 134, 255, ${0.52 * beamAlpha})`;
    ctx.lineWidth = 2.0;
    for (const sk of cs.sacSkeletons || []) {
      if (!sk.alive || !sk.appeared) continue;
      ctx.beginPath();
      ctx.moveTo(sk.x, sk.y);
      ctx.lineTo(cs.x, cs.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 15 проработанных скелетов-воинов (вид сверху: плащ, костяные плечи, щит, ржавый меч, череп с глазницами)
  for (const sk of cs.sacSkeletons || []) {
    if (!sk.alive || !sk.appeared) continue;
    ctx.save();
    ctx.translate(sk.x, sk.y);
    ctx.rotate(sk.angle || 0);

    // Тень
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(-1, 3, 13, 10, 0, 0, TAU);
    ctx.fill();

    // Потрёпанный тёмно-фиолетовый плащ
    ctx.fillStyle = '#2d1c3d';
    ctx.beginPath();
    ctx.ellipse(-6, 0, 10, 12, 0, 0, TAU);
    ctx.fill();

    // Ржавый меч в правой руке
    ctx.save();
    ctx.rotate(0.5);
    ctx.fillStyle = '#9aa1a8';
    ctx.beginPath();
    ctx.moveTo(7, 4);
    ctx.lineTo(27, 5.5);
    ctx.lineTo(31, 6.5);
    ctx.lineTo(27, 7.5);
    ctx.lineTo(7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4e3f34';
    ctx.fillRect(6, 2, 3, 9);
    ctx.restore();

    // Потрескавшийся круглый щит в левой руке
    ctx.fillStyle = '#4b4642';
    ctx.strokeStyle = '#8b8278';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(7, -10, 4, 8.5, -0.35, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Костяная грудная клетка и плечи
    ctx.fillStyle = '#cfc8ba';
    ctx.strokeStyle = '#291f30';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 12.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e5dfd2';
    ctx.beginPath();
    ctx.arc(1, -10, 4.2, 0, TAU);
    ctx.arc(1, 10, 4.2, 0, TAU);
    ctx.fill();

    // Череп с челюстью и горящими фиолетовыми глазницами
    ctx.fillStyle = '#efeae0';
    ctx.strokeStyle = '#2c2233';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(2.5, 0, 7.2, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Тёмные глазницы + фиолетовый огонёк
    ctx.fillStyle = '#1b0d26';
    ctx.fillRect(5.2, -3.5, 2.8, 2.4);
    ctx.fillRect(5.2, 1.1, 2.8, 2.4);
    ctx.fillStyle = '#d88aff';
    ctx.fillRect(6.1, -3.0, 1.5, 1.4);
    ctx.fillRect(6.1, 1.6, 1.5, 1.4);

    ctx.restore();
  }
}

function drawProjectiles() {
  window.VfxRenderer.drawProjectiles(ctx, projectiles, gameTime);
}

function drawSlashTrails() {
  window.VfxRenderer.drawSlashTrails(ctx, slashTrails);
}


function drawAtmosphereVignette() {
  window.VfxRenderer.drawAtmosphereVignette(ctx, CANVAS_W, CANVAS_H, getMyPlayer(), gameTime, currentMap);
}

function drawTopDoorway() {
  if (gameMode === 'pvp') return;
  const door = window.MapCatalog.getDoorwayInfo(currentMap);
  ctx.save();
  if (!doorOpen) {
    ctx.fillStyle = '#121114';
    ctx.fillRect(door.x + 6, 4, door.w - 12, TILE - 6);
    ctx.strokeStyle = '#4e4742';
    ctx.lineWidth = 3;
    for (let x = door.x + 16; x <= door.x + door.w - 16; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x, TILE - 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#685b4e';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(door.x + 6, 4, door.w - 12, TILE - 6);
  } else {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 6);
    const glow = ctx.createRadialGradient(door.cx, TILE, 10, door.cx, TILE + 26, 95);
    glow.addColorStop(0, `rgba(255, 206, 106, ${0.42 + pulse * 0.22})`);
    glow.addColorStop(0.6, `rgba(225, 138, 52, ${0.18 + pulse * 0.1})`);
    glow.addColorStop(1, 'rgba(225, 138, 52, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(door.cx - 100, 0, 200, TILE + 115);

    ctx.fillStyle = '#09080a';
    ctx.fillRect(door.x + 6, 2, door.w - 12, TILE - 2);
    ctx.strokeStyle = `rgba(245, 198, 104, ${0.7 + pulse * 0.3})`;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(door.x + 6, 2, door.w - 12, TILE - 2);

    const ay = TILE + 28 - pulse * 7;
    ctx.fillStyle = `rgba(248, 214, 126, ${0.72 + pulse * 0.28})`;
    ctx.beginPath();
    ctx.moveTo(door.cx, ay - 11);
    ctx.lineTo(door.cx + 12, ay + 4);
    ctx.lineTo(door.cx - 12, ay + 4);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 11px Consolas, "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe29c';
    const nextPos = (waveNumber % 10) + 1;
    const doorLabel = nextPos === 10 ? 'В ЗАЛ БОССА ▲' : nextPos === 5 ? 'К МИНИ-БОССУ ▲' : 'ДАЛЕЕ ▲';
    ctx.fillText(doorLabel, door.cx, ay + 20);
  }
  ctx.restore();
}

let lastCanvasCssTransform = '';
let lastRenderPerfMs = performance.now();

function resetLocalScreenCssFx() {
  if (lastCanvasCssTransform !== '') {
    lastCanvasCssTransform = '';
    if (typeof canvas !== 'undefined' && canvas && canvas.style) {
      canvas.style.transform = '';
    }
  }
}

function syncLocalScreenCssFx(meForFx) {
  if (typeof canvas === 'undefined' || !canvas || !canvas.style) return;
  if (!meForFx || meForFx.state === 'dead' || gameOver) {
    resetLocalScreenCssFx();
    return;
  }
  const inv180 = (meForFx.kashimoInvertTimer || 0) > 0.01;
  const overheatT = meForFx.gojoBrainOverheatTimer || 0;
  let nextTransform = '';
  if (inv180 || overheatT > 0.01) {
    const fade = clamp(overheatT / 0.5, 0, 1);
    const tiltDeg = overheatT > 0.01 ? Math.sin(gameTime * 3.6) * 4.5 * fade : 0;
    const deg = (inv180 ? 180 : 0) + tiltDeg;
    nextTransform = overheatT > 0.01 ? `rotate(${deg.toFixed(2)}deg) scale(1.035)` : 'rotate(180deg)';
  }
  if (nextTransform !== lastCanvasCssTransform) {
    lastCanvasCssTransform = nextTransform;
    canvas.style.transform = nextTransform;
  }
}

function render() {
  // Железный сброс матрицы и альфы перед кадром (защита от «лесенки» при любом сбое)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;

  try {
  const nowMs = performance.now();
  const renderDt = Math.min(0.05, Math.max(0.001, (nowMs - lastRenderPerfMs) / 1000));
  lastRenderPerfMs = nowMs;
  if (window.JjkRenderer && window.JjkRenderer.updateSukunaStormOverlay) {
    window.JjkRenderer.updateSukunaStormOverlay(renderDt, gameTime);
  }

  ctx.save();

  const meForFx = getMyPlayer();
  syncLocalScreenCssFx(meForFx);
  const nauseaT = meForFx && meForFx.state !== 'dead' ? meForFx.nauseaTimer || 0 : 0;
  const nauseaAmp = clamp(nauseaT / 0.6, 0, 1);

  if (nauseaAmp > 0.01) {
    // Эффект «Тошноты» (без ctx.filter blur — матричные трансформации бесплатны для FPS)
    const swayX = Math.sin(gameTime * 4.2) * 14 * nauseaAmp;
    const swayY = Math.cos(gameTime * 3.5) * 10 * nauseaAmp;
    const tilt = Math.sin(gameTime * 3.1) * 0.042 * nauseaAmp;
    const zoom = 1 + (0.045 + 0.025 * Math.sin(gameTime * 5.2)) * nauseaAmp;
    ctx.translate(CANVAS_W * 0.5 + swayX, CANVAS_H * 0.5 + swayY);
    ctx.rotate(tilt);
    ctx.scale(zoom, zoom);
    ctx.translate(-CANVAS_W * 0.5, -CANVAS_H * 0.5);
  }

  if (shakeTime > 0) {
    const mag = shakeIntensity * (shakeTime / 0.25);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }

  // Кинематографичное приближение камеры при особых ударах (E Самурая; отключается в Настройках!)
  if (hitCinematicTimer > 0 && window.GameSettings.get().enableHitCinematics !== false) {
    const prog = clamp(hitCinematicTimer / Math.max(0.01, hitCinematicMax), 0, 1);
    const ease = Math.sin(prog * PI);
    const z = 1 + 0.17 * ease;
    const fx = clamp(hitCinematicFocus.x - cam.x, CANVAS_W * 0.25, CANVAS_W * 0.75);
    const fy = clamp(hitCinematicFocus.y - cam.y, CANVAS_H * 0.25, CANVAS_H * 0.75);
    ctx.translate(fx, fy);
    ctx.scale(z, z);
    ctx.translate(-fx, -fy);
  }

  // Заливаем фон канваса, чтобы на компактных картах (< 1152×720) не было артефактов по краям
  ctx.fillStyle = currentMap && currentMap.chapterId === 'ch2_forest' ? '#070a08' : '#09080a';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

  if (arenaBuffer && arenaBuffer.width > 0 && arenaBuffer.height > 0) {
    const sx = Math.max(0, Math.floor(cam.x - 32));
    const sy = Math.max(0, Math.floor(cam.y - 32));
    const sw = Math.min(arenaBuffer.width - sx, Math.ceil(CANVAS_W + 64));
    const sh = Math.min(arenaBuffer.height - sy, Math.ceil(CANVAS_H + 64));
    if (sw > 0 && sh > 0) {
      ctx.drawImage(arenaBuffer, sx, sy, sw, sh, sx, sy, sw, sh);
    }
  }
  if (typeof drawArenaFractures === 'function') {
    drawArenaFractures(ctx);
  }
  if (typeof drawArenaHazards === 'function') {
    drawArenaHazards(ctx, gameTime);
  }
  drawTopDoorway();
  drawBraziers();
  drawFireZones();
  drawMagmaWalls();
  if (window.JjkRenderer && window.JjkRenderer.drawWorldEffects) {
    window.JjkRenderer.drawWorldEffects(ctx, jjkDomains, jjkSlashes, gameTime);
  } else if (typeof drawJjkWorldFallback === 'function') {
    drawJjkWorldFallback(ctx);
  }
  if (window.FallenPaladinRenderer && window.FallenPaladinRenderer.drawWorldEffects) {
    window.FallenPaladinRenderer.drawWorldEffects(ctx, gameTime);
  }
  if (window.WaxiddRenderer && window.WaxiddRenderer.drawWorldEffects) {
    window.WaxiddRenderer.drawWorldEffects(ctx, gameTime);
  }
  if (window.StylenismoRenderer && window.StylenismoRenderer.drawWorldEffects) {
    window.StylenismoRenderer.drawWorldEffects(ctx, gameTime);
  }
  drawGroundWaves();
  drawNecroCutscene();
  drawNecroEruptions();
  drawGolemDrops();
  drawPaladinDroppedShield();
  drawPaladinRunes();
  drawPaladinSpearObstacles();
  drawPaladinBeams();
  drawPaladinSkySpears();
  drawPaladinThrownSpear();
  drawPaladinCutscene();
  drawColossusFireRings();
  drawColossusSpikes();
  drawColossusDarkBeams();
  drawColossusTotems();
  drawColossusTotemBlasts();
  drawColossusBlasters();
  drawColossusCutscene();
  drawArcherClones();

  for (const g of ghosts) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);
    ctx.globalAlpha = g.life / g.maxLife;
    ctx.fillStyle = g.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 16, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawSlashTrails();

  const all = [...players, ...enemies];
  for (const e of all) {
    if (e.state === 'dead') drawFighter(e);
  }
  for (const e of all) {
    if (e.state !== 'dead') drawFighter(e);
  }
  if (window.UndeadRenderer && window.UndeadRenderer.drawGolemLeap && golemDrops.length > 0) {
    for (const gd of golemDrops) {
      const dur = Math.max(0.01, gd.airTime || gd.duration || 1.4);
      const prog = clamp((gd.timer || 0) / dur, 0, 1);
      window.UndeadRenderer.drawGolemLeap(ctx, gd, prog, gameTime);
    }
  }

  drawProjectiles();
  if (window.JjkRenderer && window.JjkRenderer.drawOverlayEffects) {
    window.JjkRenderer.drawOverlayEffects(ctx, jjkDomains, jjkSlashes, gameTime);
  } else if (typeof drawJjkOverlayFallback === 'function') {
    drawJjkOverlayFallback(ctx);
  }
  if (window.FallenPaladinRenderer && window.FallenPaladinRenderer.drawOverlayEffects) {
    window.FallenPaladinRenderer.drawOverlayEffects(ctx, gameTime);
  }
  if (window.WaxiddRenderer && window.WaxiddRenderer.drawOverlayEffects) {
    window.WaxiddRenderer.drawOverlayEffects(ctx, gameTime);
  }
  if (window.StylenismoRenderer && window.StylenismoRenderer.drawOverlayEffects) {
    window.StylenismoRenderer.drawOverlayEffects(ctx, gameTime);
  }
  drawFireRings();
  if (typeof drawBarrelExplosions === 'function') {
    drawBarrelExplosions(ctx, gameTime);
  }

  window.VfxRenderer.drawParticles(ctx, particles);
  window.VfxRenderer.drawAmbientEmbers(ctx, cam, CANVAS_W, CANVAS_H, currentMap, gameTime);
  if (typeof drawCh2MapAmbient === 'function') {
    drawCh2MapAmbient(ctx, gameTime);
  }

  drawAiDebugOverlay();

  ctx.textAlign = 'center';
  for (const f of floatingTexts) {
    const alpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(13 * f.scale)}px Consolas, monospace`;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore(); // выход из координат мира/камеры
  drawAtmosphereVignette();

  // Верхняя HUD-шкала Битвы 2 Территорий (в экранных координатах канваса)
  if (window.JjkRenderer && window.JjkRenderer.drawScreenHud) {
    window.JjkRenderer.drawScreenHud(ctx, CANVAS_W, CANVAS_H, gameTime);
  }

  if (nauseaAmp > 0.01) {
    const nPulse = 0.5 + 0.5 * Math.sin(gameTime * 6.4);
    const ng = ctx.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.5,
      CANVAS_H * 0.2,
      CANVAS_W * 0.5,
      CANVAS_H * 0.5,
      CANVAS_W * 0.62
    );
    ng.addColorStop(0, 'rgba(0,0,0,0)');
    ng.addColorStop(0.62, `rgba(116, 44, 178, ${(0.18 + nPulse * 0.09) * nauseaAmp})`);
    ng.addColorStop(1, `rgba(54, 146, 78, ${(0.34 + nPulse * 0.12) * nauseaAmp})`);
    ctx.fillStyle = ng;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Визуал «Перегрева мозга» Годжо на экране владельца: красная пульсирующая виньетка + рябь старого ТВ пятнами (0 blur, 0 getImageData!)
  const overheatT = meForFx && meForFx.state !== 'dead' ? meForFx.gojoBrainOverheatTimer || 0 : 0;
  if (overheatT > 0.01) {
    const ovAmp = clamp(overheatT / 0.5, 0, 1);
    const ovPulse = 0.5 + 0.5 * Math.sin(gameTime * 8.2);
    const og = ctx.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.5,
      CANVAS_H * 0.24,
      CANVAS_W * 0.5,
      CANVAS_H * 0.5,
      CANVAS_W * 0.64
    );
    og.addColorStop(0, 'rgba(0,0,0,0)');
    og.addColorStop(0.65, `rgba(185, 28, 28, ${((0.14 + ovPulse * 0.1) * ovAmp).toFixed(3)})`);
    og.addColorStop(1, `rgba(127, 16, 24, ${((0.36 + ovPulse * 0.14) * ovAmp).toFixed(3)})`);
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 14 лёгких полупрозрачных прямоугольных глитч-пятен/полосок старого ТВ
    const tvFrame = Math.floor(gameTime * 22);
    for (let i = 0; i < 14; i++) {
      const h1 = Math.abs(Math.sin(tvFrame * 13.7 + i * 9.13));
      const h2 = Math.abs(Math.cos(tvFrame * 7.3 + i * 17.41));
      const h3 = Math.abs(Math.sin(tvFrame * 3.9 + i * 5.77));
      const gx = Math.floor(h1 * (CANVAS_W - 80));
      const gy = Math.floor(h2 * (CANVAS_H - 18));
      const gw = Math.floor(38 + h3 * 135);
      const gh = Math.floor(4 + (i % 3) * 5);
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(255, 245, 248, ${(0.14 * ovAmp).toFixed(3)})`
          : i % 3 === 1
            ? `rgba(235, 64, 96, ${(0.16 * ovAmp).toFixed(3)})`
            : `rgba(16, 12, 22, ${(0.22 * ovAmp).toFixed(3)})`;
      ctx.fillRect(gx, gy, gw, gh);
    }
  }

  // Жёлтая ослепляющая вспышка (флешка от руны Паладина, регулируется в настройках!)
  const flashT = meForFx && meForFx.state !== 'dead' ? meForFx.flashBlindTimer || 0 : 0;
  if (flashT > 0.01) {
    const fSet = window.GameSettings.get().flashIntensity;
    const fMult = fSet !== undefined ? clamp(fSet, 0, 1) : 0.6;
    if (fMult > 0.01) {
      const fAlpha = clamp(flashT / 2.2, 0, 1) * 0.86 * fMult;
      ctx.fillStyle = `rgba(255, 240, 148, ${fAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  // Чёрная ослепляющая вспышка (от двойных арбалетов Демона, регулируется тем же ползунком яркости!)
  const bFlashT = meForFx && meForFx.state !== 'dead' ? meForFx.blackFlashTimer || 0 : 0;
  if (bFlashT > 0.01) {
    const fSet = window.GameSettings.get().flashIntensity;
    const fMult = fSet !== undefined ? clamp(fSet, 0, 1) : 0.6;
    if (fMult > 0.01) {
      const bfAlpha = clamp(bFlashT / 2.2, 0, 1) * 0.92 * fMult;
      ctx.fillStyle = `rgba(8, 4, 12, ${bfAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  if (roomTransitionAlpha > 0.01) {
    ctx.fillStyle = `rgba(6, 5, 7, ${clamp(roomTransitionAlpha, 0, 1)})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  ctx.restore();
  } finally {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  }
}


