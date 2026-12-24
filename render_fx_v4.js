// РЕНДЕР ПАКЕТА 4 «МАГИЧЕСКОЙ БИТВЫ» (JJK):
// Юта Оккоцу (yuta — модель с проклятой катаной, парящая Рика и её выпад в overlay,
//             полнокартовая Территория «Истинная и Взаимная Любовь» с полем воткнутых катан),
// Сугуру Гето (geto — модель в халате-кэса с Трёхсекционным облаком, сфера Подмены,
//              снаряд jjk_geto_mini, 5 уникальных проклятых духов: samurai/heads/mire/dragon/kuchisake,
//              полнокартовая Территория «Утроба проклятий»).
// Чистый Canvas (0 вызовов ctx.shadowBlur), dark-fantasy ink-стиль (#0d0a0c), вид сверху (+X — вперёд).
(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#0d0a0c';

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOut(t) {
    const u = 1 - t;
    return 1 - u * u;
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  // Мягкое радиальное свечение (замена ctx.shadowBlur)
  function drawSoftGlow(ctx, x, y, r, inner, mid, outer) {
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

  function handles(e) {
    if (!e) return false;
    return e.heroClass === 'yuta' || e.heroClass === 'geto' || !!e.isGetoSpirit;
  }

  function getAnim(e, opts) {
    const dur = Math.max(0.01, e.stateDuration || (opts && opts.dur) || 0.35);
    const t = clamp((e.stateTimer || 0) / dur, 0, 1);
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const moveAmp = clamp(speed / 160, 0, 1);
    const step = e.stepPhase || 0;
    const time = (opts && opts.gameTime) || 0;
    const breathe = Math.sin(time * 3.0 + (e.x || 0) * 0.03) * 0.65;
    const swingDir = e.swingDir === -1 ? -1 : 1;
    const hurt = (e.hurtFlash || 0) > 0;
    const isBlocking = !!(e.blocking || e.state === 'guard');
    return {
      dur,
      t,
      speed,
      moveAmp,
      step,
      time,
      breathe,
      swingDir,
      hurt,
      isBlocking,
      state: e.state || 'idle',
      attackType: e.attackType || 'light'
    };
  }

  // Фляга крови при лечении (0 shadowBlur)
  function drawBloodFlask(ctx, s) {
    ctx.save();
    const fx = 14 * s;
    const fy = 6.5 * s;
    drawSoftGlow(ctx, fx, fy, 10 * s, 'rgba(255, 58, 72, 0.58)', 'rgba(200, 24, 38, 0.24)', 'rgba(140, 12, 20, 0)');
    const g = ctx.createRadialGradient(fx - 1.5 * s, fy - 1.5 * s, 0.8 * s, fx, fy, 5.0 * s);
    g.addColorStop(0, '#ff9ea6');
    g.addColorStop(0.5, '#d92632');
    g.addColorStop(1, '#5e0a12');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#ffd2d6';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(fx, fy, 4.9 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Эффект замедления от «Безграничной Пустоты»
  function drawVoidSlowAura(ctx, e, s, time) {
    if (!((e.voidSlowTimer || 0) > 0.01)) return;
    const alpha = clamp((e.voidSlowTimer || 0) / 0.35, 0.25, 1);
    ctx.save();
    ctx.strokeStyle = `rgba(122, 230, 255, ${(0.55 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1.6 * s;
    ctx.setLineDash([5 * s, 4 * s]);
    ctx.rotate(time * 2.4);
    ctx.beginPath();
    ctx.arc(0, 0, 22 * s, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function isDomainActiveFor(ownerId, kind) {
    if (!ownerId || typeof jjkDomains === 'undefined' || !Array.isArray(jjkDomains)) return false;
    for (let i = 0; i < jjkDomains.length; i++) {
      const d = jjkDomains[i];
      if (d && d.kind === kind && d.ownerId === ownerId && (d.timer || 0) > 0) return true;
    }
    return false;
  }

  // =========================================================================
  // 1. TOP-DOWN МОДЕЛЬ ЮТЫ ОККОЦУ (yuta)
  // =========================================================================
  function drawYutaKatana(ctx, hx, hy, ang, s, time, isActive, inDomain) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang);

    const bladeLen = 33 * s;
    const pulse = 0.85 + 0.15 * Math.sin(time * 8.5);

    // Мягкое бело-голубое / розово-сиреневое свечение проклятой энергии на клинке
    drawSoftGlow(
      ctx,
      bladeLen * 0.56,
      0,
      (isActive ? 22 : inDomain ? 17 : 13) * s * pulse,
      'rgba(240, 249, 255, 0.58)',
      inDomain ? 'rgba(244, 114, 182, 0.36)' : 'rgba(192, 132, 252, 0.30)',
      'rgba(120, 40, 160, 0)'
    );

    // Рукоять (цука) с чёрно-белой оплёткой
    ctx.fillStyle = '#181520';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-11.5 * s, -2.0 * s, 11.5 * s, 4.0 * s, 1.0 * s);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.0 * s;
    for (let i = 0; i < 3; i++) {
      const kx = (-9.2 + i * 3.1) * s;
      ctx.beginPath();
      ctx.moveTo(kx, -1.6 * s);
      ctx.lineTo(kx + 1.5 * s, 1.6 * s);
      ctx.stroke();
    }

    // Гарда-цуба (тёмное серебро с золотистым ободком)
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0.6 * s, 0, 2.2 * s, 5.2 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Клинок проклятой катаны (слегка изогнутый, с тёмным лайнартом)
    const bladeG = ctx.createLinearGradient(1 * s, 0, bladeLen, 0);
    bladeG.addColorStop(0, '#94a3b8');
    bladeG.addColorStop(0.35, '#e0f2fe');
    bladeG.addColorStop(0.75, '#f8fafc');
    bladeG.addColorStop(1, '#fbcfe8');
    ctx.fillStyle = bladeG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(1.8 * s, -2.1 * s);
    ctx.quadraticCurveTo(bladeLen * 0.55, -2.7 * s, bladeLen - 4.0 * s, -1.8 * s);
    ctx.lineTo(bladeLen, -0.2 * s);
    ctx.lineTo(bladeLen - 3.5 * s, 1.7 * s);
    ctx.quadraticCurveTo(bladeLen * 0.55, 1.4 * s, 1.8 * s, 1.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Светящаяся бело-розовая режущая кромка
    ctx.strokeStyle = isActive ? '#f9a8d4' : '#bae6fd';
    ctx.lineWidth = (isActive ? 1.8 : 1.15) * s;
    ctx.beginPath();
    ctx.moveTo(3.5 * s, -1.5 * s);
    ctx.quadraticCurveTo(bladeLen * 0.56, -2.1 * s, bladeLen - 1.5 * s, -0.4 * s);
    ctx.stroke();

    // Тонкие искры проклятой энергии вдоль лезвия
    for (let i = 0; i < 2; i++) {
      const phase = ((time * 2.1 + i * 0.5) % 1);
      const sx = lerp(6 * s, bladeLen - 2 * s, phase);
      const sy = Math.sin(time * 9 + i * 3.1) * 3.2 * s;
      const sa = Math.sin(phase * PI) * 0.85;
      ctx.fillStyle = i === 0 ? `rgba(244, 114, 182, ${sa.toFixed(3)})` : `rgba(186, 230, 253, ${sa.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.4 * s, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawYuta(ctx, e, opts, anim) {
    const s = (opts && opts.bodyScale) || 1.0;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const inDomain = isDomainActiveFor(e.id, 'yuta_domain');
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const isDash = state === 'skill_dash';
    const sd = anim.swingDir;

    let bodyTwist = 0;
    let rHandX = 10.5 * s;
    let rHandY = 10.5 * s;
    let lHandX = 9.0 * s;
    let lHandY = -10.5 * s;
    let katanaAng = -0.32;

    if (isAttack) {
      let sw = 0;
      if (state === 'windup') {
        const w = easeOut(anim.t);
        sw = -w;
        bodyTwist = -sd * 0.32 * w;
      } else if (state === 'active') {
        const a = easeOut(anim.t);
        sw = lerp(-1.0, 1.25, a);
        bodyTwist = sd * 0.38 * a;
      } else {
        const r = easeInOut(anim.t);
        sw = lerp(1.25, 0, r);
        bodyTwist = sd * 0.38 * (1 - r);
      }
      katanaAng = -0.15 + sd * sw * 1.15;
      rHandX = (11.5 + Math.cos(katanaAng) * 4.5) * s;
      rHandY = (8.5 + sd * sw * 6.5) * s;
      lHandX = (7.5 - Math.max(0, sw) * 3.0) * s;
      lHandY = -10.5 * s;
    } else if (isDash) {
      bodyTwist = -0.22;
      rHandX = 14.5 * s;
      rHandY = 7.5 * s;
      katanaAng = -0.05;
      lHandX = 5.0 * s;
      lHandY = -12.0 * s;
    } else if (anim.isBlocking) {
      rHandX = 13.5 * s;
      rHandY = 5.0 * s;
      lHandX = 13.0 * s;
      lHandY = -5.5 * s;
      katanaAng = -1.32;
    } else {
      const walkSwing = Math.sin(anim.step) * 2.4 * anim.moveAmp * s;
      rHandX += walkSwing * 0.6;
      lHandX -= walkSwing;
      katanaAng = -0.34 + Math.sin(time * 2.5) * 0.04;
    }

    ctx.save();

    // 1. Мягкая бело-розовая проклятая аура Юты (усиливается в Территории)
    const auraPulse = 0.88 + 0.12 * Math.sin(time * 5.2);
    drawSoftGlow(
      ctx,
      0,
      0,
      (inDomain ? 32 : 23) * s * auraPulse,
      inDomain ? 'rgba(249, 168, 212, 0.42)' : 'rgba(224, 242, 254, 0.28)',
      inDomain ? 'rgba(192, 132, 252, 0.24)' : 'rgba(244, 114, 182, 0.14)',
      'rgba(40, 12, 56, 0)'
    );

    ctx.rotate(bodyTwist);

    // 2. Тёмные штаны/ноги при шаге
    const stride = Math.sin(anim.step) * 4.5 * anim.moveAmp * s;
    for (const side of [-1, 1]) {
      const fx = stride * side;
      const fy = side * 6.8 * s;
      ctx.fillStyle = '#15141c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4.4 * s, 3.2 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 3. Полы расстёгнутой белой куртки Магического техникума
    const coatSway = Math.sin(anim.step * 1.1) * (1.2 + anim.moveAmp * 1.8) * s;
    const coatG = ctx.createLinearGradient(-15 * s, 0, 10 * s, 0);
    if (hurt) {
      coatG.addColorStop(0, '#fbcfe8');
      coatG.addColorStop(1, '#ffffff');
    } else {
      coatG.addColorStop(0, '#cbd5e1');
      coatG.addColorStop(0.55, '#eef2f6');
      coatG.addColorStop(1, '#ffffff');
    }
    ctx.fillStyle = coatG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-4 * s, -12.5 * s);
    ctx.quadraticCurveTo(-13.5 * s, -11.0 * s + coatSway * 0.5, -14.8 * s, -4.5 * s + coatSway);
    ctx.lineTo(-12.5 * s, 0 + coatSway * 0.8);
    ctx.lineTo(-14.8 * s, 4.5 * s + coatSway);
    ctx.quadraticCurveTo(-13.5 * s, 11.0 * s + coatSway * 0.5, -4 * s, 12.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Руки в белых рукавах куртки
    const drawYutaArm = (hx, hy, side) => {
      const shX = 1.5 * s;
      const shY = side * 12.2 * s;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.0 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#fce7f3' : '#f1f5f9';
      ctx.lineWidth = 5.2 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Кисть
      ctx.fillStyle = hurt ? '#ffffff' : '#f5ddd0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.6 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Серебряное кольцо Рики на левой руке
      if (side < 0) {
        ctx.strokeStyle = '#f9a8d4';
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.arc(hx + 1.4 * s, hy - 0.8 * s, 2.0 * s, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawYutaArm(lHandX, lHandY, -1);
    drawYutaArm(rHandX, rHandY, 1);

    // Проклятая катана в правой руке
    drawYutaKatana(ctx, rHandX, rHandY, katanaAng, s, time, state === 'active' || isDash, inDomain);

    // 5. Торс: белая расстёгнутая куртка техникума с высоким воротником
    const torsoG = ctx.createRadialGradient(2.5 * s, -2 * s, 1, 0, 0, 15.5 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#ffffff');
      torsoG.addColorStop(1, '#f9a8d4');
    } else {
      torsoG.addColorStop(0, '#ffffff');
      torsoG.addColorStop(0.6, '#e2e8f0');
      torsoG.addColorStop(1, '#94a3b8');
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0, (10.6 + anim.breathe * 0.25) * s, (13.8 + anim.breathe * 0.2) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Тёмная нижняя рубашка в расстёгнутом вырезе куртки спереди
    ctx.fillStyle = '#181522';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(4.5 * s, -4.2 * s);
    ctx.lineTo(10.8 * s, -2.5 * s);
    ctx.lineTo(10.8 * s, 2.5 * s);
    ctx.lineTo(4.5 * s, 4.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Высокий белый воротник-стойка вокруг шеи
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(1.0 * s, 0, 8.8 * s, 9.6 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Золотая пуговица на воротнике
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(8.2 * s, 2.4 * s, 1.5 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // 6. Голова и растрёпанные чёрные волосы Юты
    const headX = 2.6 * s;
    const headR = 7.6 * s;
    const skinG = ctx.createRadialGradient(headX + 2.2 * s, -1.0 * s, 0.8 * s, headX, 0, headR);
    skinG.addColorStop(0, hurt ? '#ffffff' : '#f6e1d5');
    skinG.addColorStop(1, hurt ? '#e2c2d0' : '#cfaea0');
    ctx.fillStyle = skinG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Растрёпанная чёрная шевелюра с прядями на лоб и затылок
    const hairG = ctx.createRadialGradient(headX - 1.5 * s, -1.2 * s, 1, headX - 1.0 * s, 0, headR * 1.45);
    hairG.addColorStop(0, '#2a2736');
    hairG.addColorStop(0.6, '#15131c');
    hairG.addColorStop(1, '#09080c');
    ctx.fillStyle = hairG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(headX + 5.8 * s, -3.8 * s);
    ctx.lineTo(headX + 8.8 * s, -1.6 * s);
    ctx.lineTo(headX + 5.4 * s, 0.2 * s);
    ctx.lineTo(headX + 8.2 * s, 2.4 * s);
    ctx.lineTo(headX + 4.8 * s, 4.8 * s);
    ctx.lineTo(headX + 1.5 * s, 8.8 * s);
    ctx.lineTo(headX - 2.8 * s, 7.6 * s);
    ctx.lineTo(headX - 7.8 * s, 6.2 * s);
    ctx.lineTo(headX - 6.6 * s, 2.2 * s);
    ctx.lineTo(headX - 9.8 * s, 0.2 * s);
    ctx.lineTo(headX - 6.8 * s, -2.8 * s);
    ctx.lineTo(headX - 8.2 * s, -6.4 * s);
    ctx.lineTo(headX - 2.5 * s, -7.8 * s);
    ctx.lineTo(headX + 1.8 * s, -8.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Тонкий сиреневый блик на волосах
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.34)';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    ctx.arc(headX - 1.2 * s, -1.0 * s, 4.4 * s, -2.2, -0.5);
    ctx.stroke();

    if (state === 'heal') drawBloodFlask(ctx, s);
    drawVoidSlowAura(ctx, e, s, time);

    ctx.restore();
  }

  // =========================================================================
  // 2. ПАРЯЩАЯ РИКА (КОРОЛЕВА ПРОКЛЯТИЙ) В OVERLAY
  // =========================================================================
  function drawRikaEntity(ctx, x, y, ang, t, strikeTimer, strikeAngle, seed) {
    const striking = strikeTimer > 0.01;
    const strikeProg = striking ? clamp(strikeTimer / 0.52, 0, 1) : 0;
    const drawAng = striking ? strikeAngle : ang;
    const bob = striking ? 0 : Math.sin(t * 4.4 + seed * 1.7) * 3.4;
    const pulse = 0.88 + 0.12 * Math.sin(t * 7.2 + seed);
    const rScale = striking ? 1.16 : 0.96;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(drawAng);

    // 1. Внешний бело-лиловый / розовый призрачный ореол
    drawSoftGlow(
      ctx,
      0,
      0,
      (striking ? 44 : 30) * rScale * pulse,
      striking ? 'rgba(255, 240, 250, 0.72)' : 'rgba(245, 232, 255, 0.50)',
      striking ? 'rgba(244, 114, 182, 0.44)' : 'rgba(192, 132, 252, 0.28)',
      'rgba(60, 16, 92, 0)'
    );

    // 2. Развевающийся призрачный шлейф-тело и пряди позади (-X)
    const wave1 = Math.sin(t * 6.5 + seed) * 4.5;
    const wave2 = Math.cos(t * 5.2 + seed) * 3.8;
    const tailG = ctx.createLinearGradient(-34 * rScale, 0, 8 * rScale, 0);
    tailG.addColorStop(0, 'rgba(88, 28, 135, 0)');
    tailG.addColorStop(0.45, 'rgba(168, 85, 247, 0.34)');
    tailG.addColorStop(0.85, 'rgba(233, 213, 255, 0.62)');
    tailG.addColorStop(1, 'rgba(255, 248, 255, 0.78)');
    ctx.fillStyle = tailG;
    ctx.beginPath();
    ctx.moveTo(4 * rScale, -12 * rScale);
    ctx.quadraticCurveTo(-14 * rScale, -16 * rScale + wave1 * 0.5, -34 * rScale, -7 * rScale + wave1);
    ctx.lineTo(-24 * rScale, wave2 * 0.6);
    ctx.lineTo(-33 * rScale, 8 * rScale + wave2);
    ctx.quadraticCurveTo(-14 * rScale, 16 * rScale + wave1 * 0.4, 4 * rScale, 12 * rScale);
    ctx.closePath();
    ctx.fill();

    // 3. Когтистые руки Королевы проклятий
    const clawReach = striking ? (26 + strikeProg * 14) * rScale : 15 * rScale;
    const clawSpread = striking ? 11.5 * rScale : 13.5 * rScale;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Тёмно-лиловый призрачный рукав-рука
      ctx.strokeStyle = 'rgba(26, 12, 42, 0.78)';
      ctx.lineWidth = 6.2 * rScale;
      ctx.beginPath();
      ctx.moveTo(-2 * rScale, side * 10.5 * rScale);
      ctx.quadraticCurveTo(8 * rScale, side * (clawSpread + 4 * rScale), clawReach, side * clawSpread);
      ctx.stroke();

      ctx.strokeStyle = striking ? 'rgba(249, 168, 212, 0.82)' : 'rgba(216, 180, 254, 0.72)';
      ctx.lineWidth = 3.6 * rScale;
      ctx.beginPath();
      ctx.moveTo(-2 * rScale, side * 10.5 * rScale);
      ctx.quadraticCurveTo(8 * rScale, side * (clawSpread + 4 * rScale), clawReach, side * clawSpread);
      ctx.stroke();

      // 3 острых призрачных когтя на каждой ладони
      ctx.strokeStyle = striking ? '#ffffff' : '#f5d0fe';
      ctx.lineWidth = 1.6 * rScale;
      for (let c = -1; c <= 1; c++) {
        const ca = c * 0.24 - side * 0.12;
        const cLen = (striking ? 11.5 : 7.5) * rScale;
        ctx.beginPath();
        ctx.moveTo(clawReach, side * clawSpread);
        ctx.lineTo(clawReach + Math.cos(ca) * cLen, side * clawSpread + Math.sin(ca) * cLen);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Белая фарфоровая маска-голова Рики с тёмными прядями
    const maskG = ctx.createRadialGradient(4 * rScale, -2 * rScale, 1, 0, 0, 13.5 * rScale);
    maskG.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    maskG.addColorStop(0.65, 'rgba(236, 224, 248, 0.90)');
    maskG.addColorStop(1, 'rgba(154, 122, 186, 0.82)');
    ctx.fillStyle = maskG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(13.5 * rScale, 0);
    ctx.bezierCurveTo(13.0 * rScale, -8.5 * rScale, 3.0 * rScale, -12.5 * rScale, -6.5 * rScale, -10.0 * rScale);
    ctx.bezierCurveTo(-13.5 * rScale, -7.0 * rScale, -13.5 * rScale, 7.0 * rScale, -6.5 * rScale, 10.0 * rScale);
    ctx.bezierCurveTo(3.0 * rScale, 12.5 * rScale, 13.0 * rScale, 8.5 * rScale, 13.5 * rScale, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Тёмные рваные линии маски (щель челюсти и скулы)
    ctx.strokeStyle = 'rgba(24, 12, 34, 0.85)';
    ctx.lineWidth = 1.3 * rScale;
    ctx.beginPath();
    ctx.moveTo(8.5 * rScale, -5.8 * rScale);
    ctx.lineTo(11.0 * rScale, 0);
    ctx.lineTo(8.5 * rScale, 5.8 * rScale);
    ctx.stroke();

    // Один яркий светящийся глаз в центре фарфоровой маски!
    drawSoftGlow(
      ctx,
      4.2 * rScale,
      0,
      (striking ? 11.5 : 7.8) * rScale,
      'rgba(255, 255, 255, 0.95)',
      'rgba(244, 114, 182, 0.68)',
      'rgba(168, 85, 247, 0)'
    );
    ctx.fillStyle = '#1a0a24';
    ctx.beginPath();
    ctx.ellipse(4.4 * rScale, 0, 3.8 * rScale, 2.7 * rScale, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = striking ? '#ffffff' : '#fbcfe8';
    ctx.beginPath();
    ctx.arc(5.0 * rScale, 0, 1.9 * rScale, 0, TAU);
    ctx.fill();

    // 5. Агрессивный розово-белый росчерк когтей при выпаде Рики!
    if (striking) {
      const a = strikeProg;
      ctx.save();
      ctx.globalAlpha = clamp(a * 1.2, 0, 1);
      for (let i = -1; i <= 1; i++) {
        const rr = (38 + i * 7) * rScale;
        ctx.strokeStyle = i === 0 ? '#ffffff' : '#f472b6';
        ctx.lineWidth = (i === 0 ? 4.2 : 2.8) * a;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(8 * rScale, i * 3.5, rr, -0.92, 0.92);
        ctx.stroke();
      }
      drawSoftGlow(
        ctx,
        34 * rScale,
        0,
        36 * a,
        'rgba(255, 250, 255, 0.72)',
        'rgba(244, 114, 182, 0.36)',
        'rgba(168, 85, 247, 0)'
      );
      ctx.restore();
    }

    ctx.restore();
  }

  function drawYutaRikaOverlays(ctx, time) {
    if (typeof players === 'undefined' || !Array.isArray(players)) return;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p || p.heroClass !== 'yuta' || p.state === 'dead' || (p.yutaRikaCooldown || 0) > 0) continue;
      const restAng = (p.angle || 0) + 2.35;
      const rx = p.yutaRikaX !== undefined ? p.yutaRikaX : p.x + Math.cos(restAng) * 34;
      const ry = p.yutaRikaY !== undefined ? p.yutaRikaY : p.y + Math.sin(restAng) * 34;
      drawRikaEntity(
        ctx,
        rx,
        ry,
        p.angle || 0,
        time,
        p.yutaRikaStrikeTimer || 0,
        p.yutaRikaStrikeAngle !== undefined ? p.yutaRikaStrikeAngle : p.angle || 0,
        i + 1
      );
    }
  }

  // =========================================================================
  // 3. TOP-DOWN МОДЕЛЬ СУГУРУ ГЕТО (geto)
  // =========================================================================
  function drawPlayfulCloud(ctx, hx, hy, ang, s, time, isActive, swingProg) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang);

    const segLen = 14.0 * s;
    // Излом звеньев: в покое лёгкая зигзагообразная дуга, в ударе выпрямляется в хлёсткий размах
    const bend = isActive ? lerp(0.45, -0.35, swingProg) : 0.28 + Math.sin(time * 3.2) * 0.06;

    // Фиолетовая проклятая аура вдоль Трёхсекционного облака
    drawSoftGlow(
      ctx,
      10 * s,
      0,
      (isActive ? 24 : 16) * s,
      'rgba(216, 180, 254, 0.48)',
      'rgba(147, 51, 234, 0.24)',
      'rgba(40, 10, 72, 0)'
    );

    const drawWoodRod = (x0, y0, x1, y1) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.2 * s;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      const rg = ctx.createLinearGradient(x0, y0, x1, y1);
      rg.addColorStop(0, '#6e141c');
      rg.addColorStop(0.5, '#b82834');
      rg.addColorStop(1, '#5a0e16');
      ctx.strokeStyle = rg;
      ctx.lineWidth = 3.6 * s;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };

    const drawGoldRing = (rx, ry) => {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    };

    // Центральное звено (в руке)
    const c0x = -segLen * 0.5;
    const c1x = segLen * 0.5;
    drawWoodRod(c0x, 0, c1x, 0);

    // Переднее звено
    const f1x = c1x + Math.cos(bend) * segLen;
    const f1y = Math.sin(bend) * segLen;
    drawWoodRod(c1x + 1.5 * s, 0, f1x, f1y);

    // Заднее звено
    const b1x = c0x - Math.cos(bend) * segLen;
    const b1y = -Math.sin(bend) * segLen;
    drawWoodRod(c0x - 1.5 * s, 0, b1x, b1y);

    // Золотые соединительные кольца и торцы
    drawGoldRing(c0x, 0);
    drawGoldRing(c1x, 0);
    drawGoldRing(f1x, f1y);
    drawGoldRing(b1x, b1y);

    ctx.restore();
  }

  function drawGeto(ctx, e, opts, anim) {
    const s = (opts && opts.bodyScale) || 1.0;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const inDomain = isDomainActiveFor(e.id, 'geto_domain');
    const swapReady = (e.getoSwapCd || 0) <= 0.05;
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const sd = anim.swingDir;

    let bodyTwist = 0;
    let rHandX = 10.5 * s;
    let rHandY = 11.5 * s;
    let lHandX = 9.0 * s;
    let lHandY = -11.5 * s;
    let staffAng = 0.55;
    let swingProg = 0;

    if (isAttack) {
      let sw = 0;
      if (state === 'windup') {
        const w = easeOut(anim.t);
        sw = -w;
        bodyTwist = -sd * 0.3 * w;
      } else if (state === 'active') {
        const a = easeOut(anim.t);
        sw = lerp(-1.0, 1.3, a);
        swingProg = a;
        bodyTwist = sd * 0.36 * a;
      } else {
        const r = easeInOut(anim.t);
        sw = lerp(1.3, 0, r);
        swingProg = 1 - r;
        bodyTwist = sd * 0.36 * (1 - r);
      }
      staffAng = 0.25 + sd * sw * 1.25;
      rHandX = (11.5 + Math.cos(staffAng) * 4.0) * s;
      rHandY = (9.5 + sd * sw * 6.0) * s;
      lHandX = (8.0 - Math.max(0, sw) * 2.5) * s;
      lHandY = -11.5 * s;
    } else if (anim.isBlocking) {
      rHandX = 13.5 * s;
      rHandY = 5.5 * s;
      lHandX = 13.5 * s;
      lHandY = -5.5 * s;
      staffAng = PI * 0.5;
    } else {
      const walkSwing = Math.sin(anim.step) * 2.2 * anim.moveAmp * s;
      rHandX += walkSwing * 0.5;
      lHandX -= walkSwing;
      staffAng = 0.58 + Math.sin(time * 2.2) * 0.05;
    }

    ctx.save();

    // 1. Мрачная фиолетовая аура повелителя проклятий
    const pulse = 0.88 + 0.12 * Math.sin(time * 4.8);
    drawSoftGlow(
      ctx,
      0,
      0,
      (inDomain ? 34 : 24) * s * pulse,
      inDomain ? 'rgba(192, 132, 252, 0.42)' : 'rgba(147, 51, 234, 0.26)',
      'rgba(88, 28, 135, 0.18)',
      'rgba(18, 6, 32, 0)'
    );

    // 2. Еле заметная вращающаяся фиолетовая сфера-оберег «Подмены духом» при getoSwapCd <= 0
    if (swapReady) {
      const orbAng = time * 1.9;
      const ox = Math.cos(orbAng) * 20.5 * s;
      const oy = Math.sin(orbAng) * 20.5 * s;
      ctx.save();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.22)';
      ctx.lineWidth = 1.0 * s;
      ctx.setLineDash([4 * s, 5 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, 20.5 * s, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      drawSoftGlow(ctx, ox, oy, 7.5 * s, 'rgba(233, 213, 255, 0.55)', 'rgba(168, 85, 247, 0.26)', 'rgba(88, 28, 135, 0)');
      ctx.fillStyle = '#3b0764';
      ctx.strokeStyle = '#d8b4fe';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(ox, oy, 2.8 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(bodyTwist);

    // 3. Широкие полы буддийского одеяния позади
    const robeSway = Math.sin(anim.step * 1.05) * (1.2 + anim.moveAmp * 1.8) * s;
    const robeG = ctx.createLinearGradient(-16 * s, 0, 8 * s, 0);
    robeG.addColorStop(0, hurt ? '#c4b5fd' : '#13101b');
    robeG.addColorStop(0.6, hurt ? '#ddd6fe' : '#241e32');
    robeG.addColorStop(1, hurt ? '#f3e8ff' : '#322844');
    ctx.fillStyle = robeG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-3 * s, -14.0 * s);
    ctx.quadraticCurveTo(-15.0 * s, -12.0 * s + robeSway * 0.5, -16.0 * s, 0 + robeSway);
    ctx.quadraticCurveTo(-15.0 * s, 12.0 * s + robeSway * 0.5, -3 * s, 14.0 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Широкие рукава и кисти
    const drawGetoArm = (hx, hy, side) => {
      const shX = 1.0 * s;
      const shY = side * 13.0 * s;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10.0 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#d8b4fe' : '#1f1a2c';
      ctx.lineWidth = 7.2 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Золотая кайма на широком рукаве
      ctx.strokeStyle = '#d4a135';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.arc(hx - 1.2 * s, hy, 4.0 * s, -1.2, 1.2);
      ctx.stroke();

      // Кисть
      ctx.fillStyle = hurt ? '#ffffff' : '#f3dcd0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.6 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    drawGetoArm(lHandX, lHandY, -1);
    drawGetoArm(rHandX, rHandY, 1);

    // Трёхсекционное облако в правой руке
    drawPlayfulCloud(ctx, rHandX, rHandY, staffAng, s, time, state === 'active', swingProg);

    // 5. Торс: тёмная роба + диагональный тёмно-золотой буддийский халат-кэса
    const torsoG = ctx.createRadialGradient(2 * s, -2 * s, 1, 0, 0, 16 * s);
    torsoG.addColorStop(0, hurt ? '#e9d5ff' : '#2a2338');
    torsoG.addColorStop(1, hurt ? '#7e22ce' : '#120e1a');
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0, (11.2 + anim.breathe * 0.25) * s, (14.6 + anim.breathe * 0.2) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Тёмно-золотой буддийский халат-кэса (перекинут через левое плечо)
    const kesaG = ctx.createLinearGradient(-8 * s, -13 * s, 10 * s, 12 * s);
    if (hurt) {
      kesaG.addColorStop(0, '#fef08a');
      kesaG.addColorStop(1, '#d8b4fe');
    } else {
      kesaG.addColorStop(0, '#e0b34c');
      kesaG.addColorStop(0.5, '#b88424');
      kesaG.addColorStop(1, '#6b470c');
    }
    ctx.fillStyle = kesaG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-7.5 * s, -11.5 * s);
    ctx.quadraticCurveTo(4.5 * s, -13.5 * s, 10.5 * s, -4.0 * s);
    ctx.quadraticCurveTo(7.0 * s, 7.5 * s, -1.5 * s, 13.0 * s);
    ctx.quadraticCurveTo(-9.5 * s, 5.5 * s, -7.5 * s, -11.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотой узор-шнур кэсы
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.moveTo(-4.0 * s, -9.0 * s);
    ctx.quadraticCurveTo(3.5 * s, -2.0 * s, 1.5 * s, 9.0 * s);
    ctx.stroke();

    // 6. Голова Гето + чёрные волосы с длинным пучком на затылке
    const headX = 2.6 * s;
    const headR = 7.7 * s;
    const skinG = ctx.createRadialGradient(headX + 2.2 * s, -1.0 * s, 0.8 * s, headX, 0, headR);
    skinG.addColorStop(0, hurt ? '#ffffff' : '#f4ded2');
    skinG.addColorStop(1, hurt ? '#d8c2e0' : '#c9a896');
    ctx.fillStyle = skinG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Длинный чёрный пучок на затылке (-X)
    ctx.fillStyle = '#100e16';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.ellipse(headX - 9.2 * s, 0, 5.2 * s, 4.0 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Гладкие чёрные волосы на макушке
    const hairG = ctx.createRadialGradient(headX - 1.5 * s, -1.5 * s, 1, headX - 1 * s, 0, headR * 1.2);
    hairG.addColorStop(0, '#2c2838');
    hairG.addColorStop(0.65, '#13111a');
    hairG.addColorStop(1, '#08070c');
    ctx.fillStyle = hairG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(headX - 1.2 * s, 0, headR * 0.96, 0.72, TAU - 0.72);
    ctx.quadraticCurveTo(headX + 4.5 * s, 0, headX + 4.2 * s, 4.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Характерная тонкая прядь чёлки спереди
    ctx.strokeStyle = '#0d0b12';
    ctx.lineWidth = 2.0 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headX + 4.5 * s, -2.6 * s);
    ctx.quadraticCurveTo(headX + 8.8 * s, -0.4 * s, headX + 7.2 * s, 2.5 * s);
    ctx.stroke();

    if (state === 'heal') drawBloodFlask(ctx, s);
    drawVoidSlowAura(ctx, e, s, time);

    ctx.restore();
  }

  // =========================================================================
  // 4. 5 УНИКАЛЬНЫХ ПРОКЛЯТЫХ ДУХОВ ГЕТО (e.isGetoSpirit === true)
  // =========================================================================
  function drawGetoSpirit(ctx, e, opts, anim) {
    const kind = e.spiritKind || 'samurai';
    const baseR = e.radius || 17;
    const s = clamp(baseR / 17, 0.85, 1.55);
    const hurt = anim.hurt;
    const time = anim.time;
    const isWindup = anim.state === 'windup';
    const isRec = anim.state === 'recovery';
    const lunge = isWindup ? -3.0 * s * easeOut(anim.t) : isRec ? 5.0 * s * (1 - anim.t) : 0;

    ctx.save();

    if (kind === 'samurai') {
      // 1. ПРОКЛЯТЫЙ САМУРАЙ: тёмно-багровая броня, рогатый шлем, горящие глаза, проклятая катана
      drawSoftGlow(ctx, 0, 0, 26 * s, 'rgba(168, 85, 247, 0.34)', 'rgba(127, 29, 29, 0.22)', 'rgba(20, 6, 30, 0)');
      ctx.translate(lunge, 0);

      // Проклятая катана в правой руке
      const katAng = isWindup ? -0.95 : isRec ? 0.85 : -0.25 + Math.sin(time * 4) * 0.08;
      ctx.save();
      ctx.translate(8 * s, 11 * s);
      ctx.rotate(katAng);
      drawSoftGlow(ctx, 16 * s, 0, 14 * s, 'rgba(216, 180, 254, 0.45)', 'rgba(147, 51, 234, 0.22)', 'rgba(40, 8, 60, 0)');
      ctx.fillStyle = hurt ? '#ffffff' : '#c084fc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(0, -1.8 * s);
      ctx.lineTo(28 * s, -0.5 * s);
      ctx.lineTo(24 * s, 1.8 * s);
      ctx.lineTo(0, 1.6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Широкие наплечники содэ и тёмно-багровый доспех
      const armG = ctx.createRadialGradient(2 * s, -2 * s, 1, 0, 0, 16 * s);
      armG.addColorStop(0, hurt ? '#fca5a5' : '#881337');
      armG.addColorStop(0.6, hurt ? '#e11d48' : '#4c0519');
      armG.addColorStop(1, '#1c0510');
      ctx.fillStyle = armG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(-10 * s, -15 * s, 20 * s, 30 * s, 6 * s);
      ctx.fill();
      ctx.stroke();

      // Золотые пластины на плечах
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -13 * s);
      ctx.lineTo(4 * s, -13 * s);
      ctx.moveTo(-4 * s, 13 * s);
      ctx.lineTo(4 * s, 13 * s);
      ctx.stroke();

      // Рогатый шлем кабуто
      ctx.fillStyle = hurt ? '#fecdd3' : '#310a1a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(2 * s, 0, 9.0 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Золотые рога-кувагата
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6 * s, -4 * s);
      ctx.quadraticCurveTo(13 * s, -11 * s, 15 * s, -14 * s);
      ctx.moveTo(6 * s, 4 * s);
      ctx.quadraticCurveTo(13 * s, 11 * s, 15 * s, 14 * s);
      ctx.stroke();

      // Два горящих фиолетово-алых глаза
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(8.5 * s, -3.0 * s, 1.8 * s, 0, TAU);
      ctx.arc(8.5 * s, 3.0 * s, 1.8 * s, 0, TAU);
      ctx.fill();
    } else if (kind === 'heads') {
      // 2. ЛЕТУЧИЕ ГОЛОВЫ: жуткий рой из 3 парящих призрачных голов с пустыми светящимися глазами
      drawSoftGlow(ctx, 0, 0, 27 * s, 'rgba(192, 132, 252, 0.36)', 'rgba(88, 28, 135, 0.24)', 'rgba(18, 6, 32, 0)');

      // Лиловый дымный вихрь под роем
      for (let i = 0; i < 4; i++) {
        const a = time * 2.8 + (TAU / 4) * i;
        ctx.fillStyle = 'rgba(126, 34, 206, 0.28)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 9 * s, Math.sin(a) * 9 * s, 6.5 * s, 0, TAU);
        ctx.fill();
      }

      // 3 парящие головы
      for (let i = 0; i < 3; i++) {
        const orbitA = time * 2.4 + (TAU / 3) * i;
        const hx = Math.cos(orbitA) * 9.5 * s + (i === 0 ? 3 * s : 0);
        const hy = Math.sin(orbitA) * 9.5 * s;
        const hr = (i === 0 ? 7.4 : 6.2) * s;

        ctx.save();
        ctx.translate(hx, hy);

        // Развевающийся шлейф чёрных волос позади головы
        ctx.fillStyle = 'rgba(20, 10, 32, 0.82)';
        ctx.beginPath();
        ctx.moveTo(-hr * 0.3, -hr * 0.8);
        ctx.lineTo(-hr * 1.9, Math.sin(time * 7 + i) * 3 * s);
        ctx.lineTo(-hr * 0.3, hr * 0.8);
        ctx.closePath();
        ctx.fill();

        // Бледно-лиловый череп/голова
        const hg = ctx.createRadialGradient(2 * s, -1 * s, 1, 0, 0, hr);
        hg.addColorStop(0, hurt ? '#ffffff' : '#ede9fe');
        hg.addColorStop(0.65, hurt ? '#d8b4fe' : '#a78bfa');
        hg.addColorStop(1, '#4c1d95');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, hr, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Пустые светящиеся глаза
        ctx.fillStyle = '#0d0618';
        ctx.beginPath();
        ctx.arc(hr * 0.38, -hr * 0.32, hr * 0.26, 0, TAU);
        ctx.arc(hr * 0.38, hr * 0.32, hr * 0.26, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#f0abfc';
        ctx.beginPath();
        ctx.arc(hr * 0.44, -hr * 0.32, hr * 0.13, 0, TAU);
        ctx.arc(hr * 0.44, hr * 0.32, hr * 0.13, 0, TAU);
        ctx.fill();

        ctx.restore();
      }
    } else if (kind === 'mire') {
      // 3. БОЛОТНЫЙ ДУХ: массивный тёмно-зелёный/фиолетовый слизисто-корневой дух с пузырями и аурой замедления
      const wob = Math.sin(time * 4.5 + (e.x || 0) * 0.03);
      // Аура замедления вокруг
      drawSoftGlow(ctx, 0, 0, 32 * s, 'rgba(52, 211, 153, 0.30)', 'rgba(88, 28, 135, 0.22)', 'rgba(10, 32, 24, 0)');
      ctx.save();
      ctx.rotate(-time * 1.1);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.42)';
      ctx.lineWidth = 1.6 * s;
      ctx.setLineDash([6 * s, 5 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, 22 * s, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.translate(lunge, 0);

      // Извивающиеся корни-щупальца по периметру
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.2 * s;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (TAU / 6) * i + wob * 0.14;
        const rOut = (18.5 + Math.sin(time * 5 + i * 2) * 2.5) * s;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10 * s, Math.sin(a) * 10 * s);
        ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        ctx.stroke();
      }

      // Массивное слизисто-болотное тело
      const mg = ctx.createRadialGradient(3 * s, -3 * s, 2, 0, 0, 17 * s);
      mg.addColorStop(0, hurt ? '#d1fae5' : '#34d399');
      mg.addColorStop(0.5, hurt ? '#a78bfa' : '#14532d');
      mg.addColorStop(1, '#2e1065');
      ctx.fillStyle = mg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, (15.5 + wob * 1.1) * s, (14.5 - wob * 1.0) * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Пузыри на спине
      const bubs = [
        { x: -5, y: -6, r: 3.4 },
        { x: -7, y: 5, r: 2.8 },
        { x: 2, y: 7, r: 2.5 }
      ];
      for (let i = 0; i < bubs.length; i++) {
        const b = bubs[i];
        const br = b.r * s * (0.85 + 0.25 * Math.sin(time * 6 + i * 2.2));
        ctx.fillStyle = 'rgba(110, 231, 183, 0.65)';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(b.x * s, b.y * s, br, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }

      // Мутные светящиеся жёлто-зелёные глаза
      ctx.fillStyle = '#bef264';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(8.5 * s, -4.5 * s, 2.7 * s, 0, TAU);
      ctx.arc(8.5 * s, 4.5 * s, 2.7 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'dragon') {
      // 4. РАДУЖНЫЙ ДРАКОН (ультимативный): извилистый восточный дракон с радужной чешуёй (бирюза/золото/пурпур), рогами и усами
      drawSoftGlow(ctx, 2 * s, 0, 34 * s, 'rgba(56, 189, 248, 0.34)', 'rgba(192, 132, 252, 0.24)', 'rgba(20, 10, 40, 0)');
      ctx.translate(lunge, 0);

      // Извилистый хвост-тело из 7 сегментов позади (-X) с радужной чешуёй
      const palette = ['#38bdf8', '#a855f7', '#facc15', '#2dd4bf', '#c084fc', '#fbbf24', '#38bdf8'];
      for (let i = 6; i >= 1; i--) {
        const segX = -i * 6.8 * s;
        const segY = Math.sin(time * 6.5 - i * 0.85) * (3.2 + i * 1.1) * s;
        const segR = (10.5 - i * 1.05) * s;
        ctx.fillStyle = hurt ? '#ffffff' : palette[i % palette.length];
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(segX, segY, segR, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Золотой спинной гребень на каждом сегменте
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(segX, segY, segR * 0.34, 0, TAU);
        ctx.fill();
      }

      // Мощная голова восточного дракона
      const headG = ctx.createLinearGradient(-8 * s, 0, 18 * s, 0);
      headG.addColorStop(0, hurt ? '#e0f2fe' : '#9333ea');
      headG.addColorStop(0.5, hurt ? '#ffffff' : '#38bdf8');
      headG.addColorStop(1, hurt ? '#fef08a' : '#facc15');
      ctx.fillStyle = headG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(19 * s, 0);
      ctx.lineTo(10 * s, -9.5 * s);
      ctx.lineTo(-4 * s, -11.5 * s);
      ctx.lineTo(-10 * s, 0);
      ctx.lineTo(-4 * s, 11.5 * s);
      ctx.lineTo(10 * s, 9.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ветвистые золотые рога назад
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5 * s;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, side * 7 * s);
        ctx.quadraticCurveTo(-8 * s, side * 14 * s, -15 * s, side * 15 * s);
        ctx.moveTo(-7 * s, side * 12 * s);
        ctx.lineTo(-10 * s, side * 18 * s);
        ctx.stroke();
      }

      // Длинные развевающиеся усы дракона
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.6 * s;
      for (const side of [-1, 1]) {
        const wv = Math.sin(time * 8 + side) * 3.5 * s;
        ctx.beginPath();
        ctx.moveTo(14 * s, side * 4.5 * s);
        ctx.quadraticCurveTo(18 * s, side * 13 * s + wv, 8 * s, side * 20 * s - wv);
        ctx.stroke();
      }

      // Горящие золотые глаза
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(9.5 * s, -4.5 * s, 2.3 * s, 0, TAU);
      ctx.arc(9.5 * s, 4.5 * s, 2.3 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else {
      // 5. КУТИСАКЭ-ОННА (ультимативная): длинный тёмный плащ, чёрные волосы, зловещая маска и гигантские проклятые ножницы
      drawSoftGlow(ctx, 0, 0, 28 * s, 'rgba(244, 114, 182, 0.36)', 'rgba(131, 24, 67, 0.24)', 'rgba(20, 6, 28, 0)');
      ctx.translate(lunge, 0);

      // Гигантские проклятые ножницы впереди! (раскрываются на windup, смыкаются при ударе)
      const scissorOpen = isWindup ? 0.48 : isRec ? 0.06 : 0.24 + Math.sin(time * 4.2) * 0.06;
      ctx.save();
      ctx.translate(10 * s, 0);
      drawSoftGlow(ctx, 14 * s, 0, 16 * s, 'rgba(244, 114, 182, 0.42)', 'rgba(190, 24, 93, 0.18)', 'rgba(40, 8, 24, 0)');
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * scissorOpen);
        // Лезвие ножниц
        ctx.fillStyle = hurt ? '#ffffff' : '#e2e8f0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-4 * s, 0);
        ctx.lineTo(27 * s, side * 1.4 * s);
        ctx.lineTo(22 * s, side * 4.2 * s);
        ctx.lineTo(-4 * s, side * 2.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Алая проклятая кромка
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.1 * s;
        ctx.beginPath();
        ctx.moveTo(0, side * 0.8 * s);
        ctx.lineTo(25 * s, side * 1.6 * s);
        ctx.stroke();
        // Кольцо-ручка ножниц
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.arc(-7 * s, side * 3.5 * s, 3.0 * s, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      // Ось ножниц
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, 2.0 * s, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Длинный тёмный плащ-пальто с развевающимся шлейфом
      const cloakWave = Math.sin(time * 5.2) * 3.0 * s;
      const cg = ctx.createLinearGradient(-20 * s, 0, 10 * s, 0);
      cg.addColorStop(0, '#0a0710');
      cg.addColorStop(0.6, hurt ? '#f472b6' : '#26182c');
      cg.addColorStop(1, hurt ? '#fbcfe8' : '#3b2442');
      ctx.fillStyle = cg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(8 * s, -12 * s);
      ctx.quadraticCurveTo(-8 * s, -15 * s, -22 * s, -7 * s + cloakWave);
      ctx.lineTo(-17 * s, cloakWave * 0.5);
      ctx.lineTo(-22 * s, 7 * s + cloakWave);
      ctx.quadraticCurveTo(-8 * s, 15 * s, 8 * s, 12 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Длинные чёрные волосы и бледная зловещая маска
      ctx.fillStyle = '#09070c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-3 * s, 0, 11.5 * s, 9.5 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hurt ? '#ffffff' : '#f8fafc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(4.0 * s, 0, 7.2 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Зловещие глаза и прорезанная багровая улыбка на маске
      ctx.fillStyle = '#0d0a0c';
      ctx.beginPath();
      ctx.arc(6.8 * s, -2.8 * s, 1.4 * s, 0, TAU);
      ctx.arc(6.8 * s, 2.8 * s, 1.4 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(8.2 * s, -4.2 * s);
      ctx.quadraticCurveTo(10.6 * s, 0, 8.2 * s, 4.2 * s);
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // 5. ПОЛНОКАРТОВАЯ ТЕРРИТОРИЯ ЮТЫ: «ИСТИННАЯ И ВЗАИМНАЯ ЛЮБОВЬ» (yuta_domain)
  // =========================================================================
  function drawPlantedKatana(ctx, x, y, tilt, len, time, idx) {
    ctx.save();
    ctx.translate(x, y);

    // Мягкая тень у основания клинка на земле
    ctx.fillStyle = 'rgba(20, 10, 28, 0.42)';
    ctx.beginPath();
    ctx.ellipse(3, 2, 10, 4.2, 0.15, 0, TAU);
    ctx.fill();

    ctx.rotate(tilt);

    // Мягкое сияние проклятой энергии на клинке (0 shadowBlur)
    const shimmer = 0.72 + 0.28 * Math.sin(time * 3.4 + idx * 1.9);
    drawSoftGlow(
      ctx,
      0,
      -len * 0.45,
      16 * shimmer,
      idx % 2 === 0 ? 'rgba(249, 168, 212, 0.32)' : 'rgba(186, 230, 253, 0.30)',
      'rgba(192, 132, 252, 0.12)',
      'rgba(60, 20, 80, 0)'
    );

    // Клинок катаны, уходящий в землю (y = 0 — земля, вверх -len — рукоять)
    const bg = ctx.createLinearGradient(0, 0, 0, -len);
    bg.addColorStop(0, '#94a3b8');
    bg.addColorStop(0.55, '#e2e8f0');
    bg.addColorStop(1, '#ffffff');
    ctx.fillStyle = bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-2.1, 0);
    ctx.quadraticCurveTo(-3.2, -len * 0.5, -1.9, -len);
    ctx.lineTo(1.9, -len);
    ctx.quadraticCurveTo(0.8, -len * 0.5, 2.0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Гарда-цуба
    ctx.fillStyle = idx % 3 === 0 ? '#facc15' : '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -len - 1, 6.2, 2.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Рукоять-цука с обмоткой
    const hiltH = 13.5;
    ctx.fillStyle = idx % 2 === 0 ? '#1e1628' : '#311226';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-2.3, -len - hiltH - 1, 4.6, hiltH, 1.2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = idx % 2 === 0 ? '#f9a8d4' : '#e0f2fe';
    ctx.lineWidth = 0.9;
    for (let k = 0; k < 3; k++) {
      const hy = -len - 4 - k * 3.4;
      ctx.beginPath();
      ctx.moveTo(-2.0, hy);
      ctx.lineTo(2.0, hy - 1.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawYutaDomain(ctx, dom, t) {
    const maxDur = Math.max(0.5, dom.maxDuration || 12.0);
    const elapsed = maxDur - dom.timer;
    const enter = clamp(elapsed / 0.45, 0, 1);
    const exit = clamp(dom.timer / 0.55, 0, 1);
    const alpha = Math.min(enter, exit);
    if (alpha <= 0.01) return;

    const bounds = typeof getArenaBounds === 'function'
      ? getArenaBounds()
      : { w: typeof WORLD_W !== 'undefined' ? WORLD_W : 1152, h: typeof WORLD_H !== 'undefined' ? WORLD_H : 720 };
    const W = bounds.w;
    const H = bounds.h;
    const tile = typeof TILE !== 'undefined' ? TILE : 48;
    const cx = W * 0.5;
    const cy = H * 0.5;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Светло-сумеречная бело-розово-лиловая дымка по всей карте (100% читаемость бойцов!)
    const bgG = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.08, cx, cy, Math.max(W, H) * 0.65);
    bgG.addColorStop(0, 'rgba(248, 226, 244, 0.20)');
    bgG.addColorStop(0.48, 'rgba(138, 72, 146, 0.24)');
    bgG.addColorStop(0.85, 'rgba(48, 20, 62, 0.42)');
    bgG.addColorStop(1, 'rgba(22, 10, 32, 0.56)');
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, W, H);

    // Мягкий центральный круг света на земле
    ctx.strokeStyle = 'rgba(249, 168, 212, 0.34)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(W, H) * 0.29, 0, TAU);
    ctx.stroke();

    // 2. Переплетённые проклятые узлы (жгуты любви) по краям и углам арены
    ctx.strokeStyle = 'rgba(249, 168, 212, 0.44)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    for (let x = tile; x <= W - tile; x += 24) {
      const wy = Math.sin(x * 0.035 + t * 1.4) * 7;
      if (x === tile) ctx.moveTo(x, tile * 0.85 + wy);
      else ctx.lineTo(x, tile * 0.85 + wy);
    }
    for (let x = tile; x <= W - tile; x += 24) {
      const wy = Math.cos(x * 0.035 - t * 1.4) * 7;
      if (x === tile) ctx.moveTo(x, H - tile * 0.85 + wy);
      else ctx.lineTo(x, H - tile * 0.85 + wy);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.32)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = tile; x <= W - tile; x += 24) {
      const wy = -Math.sin(x * 0.035 + t * 1.4) * 6;
      if (x === tile) ctx.moveTo(x, tile * 0.85 + wy);
      else ctx.lineTo(x, tile * 0.85 + wy);
    }
    for (let x = tile; x <= W - tile; x += 24) {
      const wy = -Math.cos(x * 0.035 - t * 1.4) * 6;
      if (x === tile) ctx.moveTo(x, H - tile * 0.85 + wy);
      else ctx.lineTo(x, H - tile * 0.85 + wy);
    }
    ctx.stroke();

    // Декоративные проклятые узлы-петли в 4 углах
    const corners = [
      { x: tile * 1.6, y: tile * 1.6 },
      { x: W - tile * 1.6, y: tile * 1.6 },
      { x: tile * 1.6, y: H - tile * 1.6 },
      { x: W - tile * 1.6, y: H - tile * 1.6 }
    ];
    for (let c = 0; c < corners.length; c++) {
      const cn = corners[c];
      ctx.save();
      ctx.translate(cn.x, cn.y);
      ctx.rotate(t * 0.25 * (c % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.42)';
      ctx.lineWidth = 2.4;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 12, (PI / 3) * k, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. ПОЛЕ ВОТКНУТЫХ В ЗЕМЛЮ КАТАН (статично привязанные к W, H)
    // 3a. Кольцо из 12 катан вокруг центра арены
    const ringR = Math.min(W, H) * 0.29;
    for (let i = 0; i < 12; i++) {
      const a = (TAU / 12) * i + 0.14;
      const kx = cx + Math.cos(a) * ringR;
      const ky = cy + Math.sin(a) * ringR;
      const tilt = Math.sin(i * 2.7 + 0.5) * 0.34;
      const kLen = 28 + (i % 3) * 4.5;
      drawPlantedKatana(ctx, kx, ky, tilt, kLen, t, i);
    }

    // 3b. Россыпь из 20 катан по полю арены (детерминированные доли от W и H)
    const scatter = [
      [0.12, 0.20, -0.28, 30], [0.22, 0.14, 0.22, 26], [0.36, 0.16, -0.18, 32],
      [0.64, 0.15, 0.25, 29],  [0.78, 0.17, -0.30, 27], [0.88, 0.22, 0.19, 31],
      [0.10, 0.44, 0.32, 28],  [0.17, 0.62, -0.24, 33], [0.12, 0.80, 0.26, 29],
      [0.26, 0.85, -0.20, 27], [0.40, 0.84, 0.28, 31],  [0.60, 0.86, -0.26, 30],
      [0.75, 0.84, 0.21, 28],  [0.88, 0.78, -0.32, 32], [0.90, 0.54, 0.24, 27],
      [0.84, 0.38, -0.22, 30], [0.25, 0.36, 0.30, 26],  [0.74, 0.64, -0.25, 29],
      [0.24, 0.68, 0.18, 28],  [0.76, 0.34, -0.16, 26]
    ];
    for (let i = 0; i < scatter.length; i++) {
      const sc = scatter[i];
      drawPlantedKatana(ctx, W * sc[0], H * sc[1], sc[2], sc[3], t, i + 12);
    }

    // 4. Мерцающие розово-золотые искры в воздухе
    const sparkN = 28;
    for (let i = 0; i < sparkN; i++) {
      const px = ((i * 137.5 + Math.sin(t * 0.9 + i) * 26) % (W - tile * 2) + (W - tile * 2)) % (W - tile * 2) + tile;
      const py = (((i * 89.3 - t * (16 + (i % 4) * 6)) % (H - tile * 2)) + (H - tile * 2)) % (H - tile * 2) + tile;
      const tw = 0.35 + 0.65 * Math.sin(t * 4.5 + i * 2.1);
      ctx.fillStyle = i % 2 === 0
        ? `rgba(249, 168, 212, ${(0.72 * tw).toFixed(3)})`
        : `rgba(254, 240, 138, ${(0.68 * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.5 + (i % 3) * 0.6, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // 6. ПОЛНОКАРТОВАЯ ТЕРРИТОРИЯ ГЕТО: «УТРОБА ПРОКЛЯТИЙ» (geto_domain)
  // =========================================================================
  function drawGetoDomain(ctx, dom, t) {
    const maxDur = Math.max(0.5, dom.maxDuration || 14.0);
    const elapsed = maxDur - dom.timer;
    const enter = clamp(elapsed / 0.45, 0, 1);
    const exit = clamp(dom.timer / 0.55, 0, 1);
    const alpha = Math.min(enter, exit);
    if (alpha <= 0.01) return;

    const bounds = typeof getArenaBounds === 'function'
      ? getArenaBounds()
      : { w: typeof WORLD_W !== 'undefined' ? WORLD_W : 1152, h: typeof WORLD_H !== 'undefined' ? WORLD_H : 720 };
    const W = bounds.w;
    const H = bounds.h;
    const tile = typeof TILE !== 'undefined' ? TILE : 48;
    const cx = W * 0.5;
    const cy = H * 0.5;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Мрачная фиолетово-чёрная бездна (100% читаемость бойцов!)
    const bgG = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(W, H) * 0.65);
    bgG.addColorStop(0, 'rgba(32, 10, 56, 0.24)');
    bgG.addColorStop(0.55, 'rgba(22, 8, 42, 0.38)');
    bgG.addColorStop(1, 'rgba(8, 3, 18, 0.62)');
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, W, H);

    // 2. Тёмный вихрь Утробы в центре арены
    ctx.save();
    ctx.translate(cx, cy);
    drawSoftGlow(ctx, 0, 0, 115, 'rgba(147, 51, 234, 0.26)', 'rgba(59, 7, 100, 0.18)', 'rgba(10, 4, 22, 0)');
    for (let ring = 0; ring < 3; ring++) {
      ctx.save();
      ctx.rotate(t * (0.45 + ring * 0.22) * (ring % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = ring === 0 ? 'rgba(192, 132, 252, 0.36)' : 'rgba(126, 34, 206, 0.28)';
      ctx.lineWidth = 3.2 - ring * 0.6;
      ctx.setLineDash([34 - ring * 6, 22]);
      ctx.beginPath();
      ctx.arc(0, 0, 56 + ring * 38, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.restore();

    // 3. Закручивающиеся потоки проклятых душ по периметру
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.40)';
    ctx.lineWidth = 3.2;
    ctx.strokeRect(tile * 0.8, tile * 0.8, W - tile * 1.6, H - tile * 1.6);

    for (let i = 0; i < 14; i++) {
      const perimT = ((t * 0.08 + i / 14) % 1);
      const pLen = 2 * (W + H - tile * 4);
      let d = perimT * pLen;
      let sx = tile;
      let sy = tile;
      const bw = W - tile * 2;
      const bh = H - tile * 2;
      if (d < bw) {
        sx = tile + d;
        sy = tile * 0.9 + Math.sin(t * 4 + i) * 6;
      } else if (d < bw + bh) {
        sx = W - tile * 0.9 + Math.sin(t * 4 + i) * 6;
        sy = tile + (d - bw);
      } else if (d < 2 * bw + bh) {
        sx = W - tile - (d - bw - bh);
        sy = H - tile * 0.9 + Math.sin(t * 4 + i) * 6;
      } else {
        sx = tile * 0.9 + Math.sin(t * 4 + i) * 6;
        sy = H - tile - (d - 2 * bw - bh);
      }
      drawSoftGlow(ctx, sx, sy, 16, 'rgba(216, 180, 254, 0.42)', 'rgba(126, 34, 206, 0.20)', 'rgba(30, 8, 52, 0)');
    }

    // 4. Мерцающие призрачные глаза в тени по периметру
    const eyeSpots = [
      [0.09, 0.16], [0.24, 0.10], [0.50, 0.09], [0.76, 0.10], [0.91, 0.17],
      [0.08, 0.50], [0.92, 0.50],
      [0.10, 0.84], [0.28, 0.90], [0.52, 0.91], [0.74, 0.90], [0.90, 0.83]
    ];
    for (let i = 0; i < eyeSpots.length; i++) {
      const blink = Math.sin(t * 2.1 + i * 1.85);
      if (blink < -0.15) continue;
      const open = clamp((blink + 0.15) / 1.15, 0, 1);
      const ex = W * eyeSpots[i][0];
      const ey = H * eyeSpots[i][1];
      ctx.save();
      ctx.translate(ex, ey);
      ctx.fillStyle = `rgba(192, 132, 252, ${(0.55 * open).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5, 4.2 * open, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.78 * open).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 2.2 * open, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // 7. СНАРЯД jjk_geto_mini (ЛЕТЯЩИЙ ПРОКЛЯТЫЙ ДУХ-СГУСТОК ТЬМЫ)
  // =========================================================================
  function drawProjectile(ctx, pr, gameTime) {
    if (!pr || pr.kind !== 'jjk_geto_mini') return false;
    const t = gameTime || 0;
    const r = pr.radius || 10;
    const tailLen = r * 3.1;

    ctx.save();

    // Дымный фиолетово-чёрный шлейф позади
    const tailG = ctx.createLinearGradient(-tailLen, 0, r * 0.6, 0);
    tailG.addColorStop(0, 'rgba(30, 8, 52, 0)');
    tailG.addColorStop(0.5, 'rgba(126, 34, 206, 0.48)');
    tailG.addColorStop(1, 'rgba(30, 10, 48, 0.92)');
    ctx.fillStyle = tailG;
    ctx.beginPath();
    ctx.moveTo(r * 0.4, -r * 0.85);
    ctx.quadraticCurveTo(-tailLen * 0.5, -r * 0.65, -tailLen, Math.sin(t * 22) * 3.5);
    ctx.quadraticCurveTo(-tailLen * 0.5, r * 0.65, r * 0.4, r * 0.85);
    ctx.closePath();
    ctx.fill();

    // Мягкое фиолетовое свечение
    drawSoftGlow(ctx, 0, 0, r * 2.0, 'rgba(216, 180, 254, 0.65)', 'rgba(147, 51, 234, 0.36)', 'rgba(40, 10, 72, 0)');

    // Тёмная призрачная головка сгустка
    const coreG = ctx.createRadialGradient(2, -1, 1, 0, 0, r * 1.05);
    coreG.addColorStop(0, '#581c87');
    coreG.addColorStop(0.65, '#1e0a36');
    coreG.addColorStop(1, '#090312');
    ctx.fillStyle = coreG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Яркий фиолетово-белый глаз духа спереди
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.ellipse(r * 0.28, 0, r * 0.36, r * 0.26, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.36, 0, r * 0.16, 0, TAU);
    ctx.fill();

    ctx.restore();
    return true;
  }

  // =========================================================================
  // 8. ПОВЕРЖЕННОЕ ТЕЛО (drawDead)
  // =========================================================================
  function drawDead(ctx, e, opts) {
    if (!e || !handles(e)) return;
    const s = (opts && opts.bodyScale) || 1.0;

    ctx.save();
    if (e.isGetoSpirit) {
      drawSoftGlow(ctx, 0, 0, 18 * s, 'rgba(168, 85, 247, 0.42)', 'rgba(88, 28, 135, 0.18)', 'rgba(20, 6, 36, 0)');
    } else {
      ctx.rotate((e.angle || 0) + 0.5);
      drawSoftGlow(ctx, 0, 2, 24 * s, 'rgba(54, 12, 34, 0.50)', 'rgba(24, 6, 18, 0.24)', 'rgba(0, 0, 0, 0)');

      if (e.heroClass === 'yuta') {
        // Белая куртка Юты и лежащая катана
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 17 * s, 10 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#15131c';
        ctx.beginPath();
        ctx.arc(13 * s, 0, 6.5 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.moveTo(-6 * s, 11 * s);
        ctx.lineTo(18 * s, 14 * s);
        ctx.stroke();
      } else if (e.heroClass === 'geto') {
        // Тёмно-золотой халат-кэса Гето
        ctx.fillStyle = '#1f1a2c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18 * s, 11 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#b88424';
        ctx.beginPath();
        ctx.ellipse(-1 * s, -1 * s, 13 * s, 7.5 * s, 0.2, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#100e16';
        ctx.beginPath();
        ctx.arc(13 * s, 0, 6.5 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // ГЛАВНЫЕ ТОЧКИ ВХОДА МОДУЛЯ
  // =========================================================================
  function drawModel(ctx, e, opts) {
    if (!e || !handles(e)) return;
    const anim = getAnim(e, opts);
    if (e.isGetoSpirit) {
      drawGetoSpirit(ctx, e, opts, anim);
    } else if (e.heroClass === 'yuta') {
      drawYuta(ctx, e, opts, anim);
    } else if (e.heroClass === 'geto') {
      drawGeto(ctx, e, opts, anim);
    }
  }

  function drawDomain(ctx, dom, gameTime) {
    if (!dom || (dom.timer || 0) <= 0) return;
    const t = gameTime || 0;
    if (dom.kind === 'yuta_domain') drawYutaDomain(ctx, dom, t);
    else if (dom.kind === 'geto_domain') drawGetoDomain(ctx, dom, t);
  }

  // Хелпер: многослойная спираль проклятий Узумаки (0 shadowBlur)
  function drawUzumakiSpiral(ctx, maxR, arms, spin, tier, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const steps = 16;
    const turns = 1.45 + tier * 0.16;

    for (let arm = 0; arm < arms; arm++) {
      const baseA = spin + (TAU / arms) * arm;
      const isCrimson = tier >= 3 && arm % 2 === 1;

      // Слой 1: густая чёрно-фиолетовая тень рукава
      ctx.strokeStyle = 'rgba(14, 4, 26, 0.88)';
      ctx.lineWidth = (5.4 + tier * 1.2) * (maxR / 44);
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const rr = maxR * Math.pow(f, 0.92);
        const aa = baseA + f * TAU * turns;
        const px = Math.cos(aa) * rr;
        const py = Math.sin(aa) * rr;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Слой 2: яркий фиолетовый / алый поток проклятой энергии
      ctx.strokeStyle = isCrimson ? 'rgba(225, 29, 72, 0.82)' : 'rgba(168, 85, 247, 0.86)';
      ctx.lineWidth = (2.8 + tier * 0.55) * (maxR / 44);
      ctx.beginPath();
      for (let s = 1; s <= steps; s++) {
        const f = s / steps;
        const rr = maxR * Math.pow(f, 0.92);
        const aa = baseA + f * TAU * turns;
        const px = Math.cos(aa) * rr;
        const py = Math.sin(aa) * rr;
        if (s === 1) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Слой 3: тонкий сиренево-белый блик
      ctx.strokeStyle = isCrimson ? 'rgba(254, 205, 211, 0.72)' : 'rgba(240, 171, 252, 0.78)';
      ctx.lineWidth = Math.max(1.0, (1.1 + tier * 0.18) * (maxR / 44));
      ctx.beginPath();
      for (let s = 3; s <= steps; s++) {
        const f = s / steps;
        const rr = maxR * Math.pow(f, 0.92);
        const aa = baseA + f * TAU * turns;
        const px = Math.cos(aa) * rr;
        const py = Math.sin(aa) * rr;
        if (s === 3) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Чёрное коллапсирующее ядро в центре спирали
    const coreR = maxR * 0.28;
    const coreG = ctx.createRadialGradient(0, 0, coreR * 0.15, 0, 0, coreR * 1.4);
    coreG.addColorStop(0, '#05010a');
    coreG.addColorStop(0.65, '#1e0638');
    coreG.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 1.4, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = tier >= 4 ? '#f5d0fe' : '#c084fc';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.95, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Искажённая маска/глаз проклятия внутри Узумаки на тирах 3-4
  function drawCurseFaceSilhouette(ctx, x, y, scale, rot, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(12, 4, 22, 0.90)';
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.78)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 12.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Два светящихся перекошенных глаза
    ctx.fillStyle = '#f5d0fe';
    ctx.beginPath();
    ctx.ellipse(-3.2, -2.5, 2.3, 1.3, -0.25, 0, TAU);
    ctx.ellipse(3.2, -2.0, 2.0, 1.4, 0.28, 0, TAU);
    ctx.fill();
    // Кричащий рот
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(0, 4.5, 3.6, 4.8, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPack4SuperEffects(ctx, t) {
    if (typeof jjkSuperEffects === 'undefined' || !Array.isArray(jjkSuperEffects)) return;
    for (let i = 0; i < jjkSuperEffects.length; i++) {
      const fx = jjkSuperEffects[i];
      if (!fx || (fx.timer || 0) <= 0) continue;

      if (fx.kind === 'geto_uzumaki') {
        const tier = clamp(fx.tier || 1, 1, 4);
        const arms = 3 + tier; // от 4 до 7 рукавов спирали
        ctx.save();

        if (fx.phase === 'charge') {
          const prog = 1 - clamp(fx.timer / Math.max(0.01, fx.maxTimer || 0.95), 0, 1);
          const r = (20 + tier * 9) * (0.52 + easeOut(prog) * 0.68);
          const spin = t * (4.5 + prog * 9.5 + tier * 1.4);

          // Мрачный фиолетово-алый гравитационный ореол
          drawSoftGlow(
            ctx,
            fx.x,
            fx.y,
            r * 1.95,
            'rgba(168, 85, 247, 0.45)',
            tier >= 3 ? 'rgba(190, 24, 93, 0.28)' : 'rgba(88, 28, 135, 0.28)',
            'rgba(10, 2, 20, 0)'
          );

          // Втягивающиеся сгустки-души по спирали снаружи к центру
          const soulCount = 7 + tier * 3;
          for (let s = 0; s < soulCount; s++) {
            const sp = (t * (1.6 + tier * 0.25) + s / soulCount) % 1;
            const distR = lerp(r * 2.5, r * 0.2, sp);
            const sa = s * (TAU / soulCount) + sp * 4.2 + t * 2.2;
            const sx = fx.x + Math.cos(sa) * distR;
            const sy = fx.y + Math.sin(sa) * distR;
            const sr = (2.6 + (s % 3) * 1.1) * (1 - sp * 0.55);
            ctx.fillStyle = s % 3 === 0 ? 'rgba(225, 29, 72, 0.82)' : 'rgba(22, 6, 40, 0.92)';
            ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, TAU);
            ctx.fill();
            ctx.stroke();
          }

          // Главная чёрно-фиолетовая спираль проклятий
          ctx.save();
          ctx.translate(fx.x, fx.y);
          drawUzumakiSpiral(ctx, r, arms, spin, tier, 0.95);

          // Багрово-фиолетовые всполохи по краю вихря
          for (let fl = 0; fl < 3 + tier; fl++) {
            const fa = -spin * 0.7 + fl * (TAU / (3 + tier));
            ctx.strokeStyle = fl % 2 === 0 ? 'rgba(244, 63, 94, 0.75)' : 'rgba(232, 121, 249, 0.80)';
            ctx.lineWidth = 2.0 + prog * 1.4;
            ctx.beginPath();
            ctx.arc(0, 0, r * (1.06 + (fl % 2) * 0.14), fa, fa + 0.62);
            ctx.stroke();
          }
          ctx.restore();
        } else if (fx.phase === 'fire') {
          const maxT = Math.max(0.01, fx.maxTimer || 0.28);
          const r = 26 + tier * 8.5;
          const spin = t * (14 + tier * 2.2);
          const sx = fx.sx !== undefined ? fx.sx : fx.x;
          const sy = fx.sy !== undefined ? fx.sy : fx.y;

          // Спирально-дымный шлейф за летящим Узумаки
          const trG = ctx.createLinearGradient(sx, sy, fx.x, fx.y);
          trG.addColorStop(0, 'rgba(30, 8, 52, 0)');
          trG.addColorStop(0.55, 'rgba(147, 51, 234, 0.45)');
          trG.addColorStop(1, 'rgba(225, 29, 72, 0.72)');
          ctx.strokeStyle = trG;
          ctx.lineWidth = r * 1.15;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(fx.x, fx.y);
          ctx.stroke();

          drawSoftGlow(
            ctx,
            fx.x,
            fx.y,
            r * 2.1,
            'rgba(240, 171, 252, 0.65)',
            'rgba(147, 51, 234, 0.42)',
            'rgba(16, 4, 30, 0)'
          );

          ctx.save();
          ctx.translate(fx.x, fx.y);
          drawUzumakiSpiral(ctx, r, arms, spin, tier, 1.0);
          if (tier >= 3) {
            for (let m = 0; m < tier - 1; m++) {
              const ma = spin * 0.45 + m * (TAU / (tier - 1));
              drawCurseFaceSilhouette(ctx, Math.cos(ma) * r * 0.55, Math.sin(ma) * r * 0.55, 0.68, ma, 0.88);
            }
          }
          ctx.restore();
        } else if (fx.phase === 'explode') {
          const a = clamp(fx.timer / Math.max(0.01, fx.maxTimer || 0.65), 0, 1);
          const p = 1 - a;
          const rad = (fx.radius || 110) * (0.58 + easeOut(p) * 0.52);
          const spin = t * (8.5 + tier * 1.8);

          ctx.globalAlpha = clamp(a * 1.15, 0, 1);

          // Внешний тёмно-фиолетовый купол взрыва
          const exG = ctx.createRadialGradient(fx.x, fx.y, rad * 0.08, fx.x, fx.y, rad * 1.15);
          exG.addColorStop(0, 'rgba(8, 2, 18, 0.90)');
          exG.addColorStop(0.38, 'rgba(88, 28, 135, 0.62)');
          exG.addColorStop(0.72, tier >= 3 ? 'rgba(190, 24, 93, 0.42)' : 'rgba(147, 51, 234, 0.36)');
          exG.addColorStop(1, 'rgba(20, 4, 36, 0)');
          ctx.fillStyle = exG;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, rad * 1.15, 0, TAU);
          ctx.fill();

          // Гигантская спираль Узумаки внутри зоны взрыва
          ctx.save();
          ctx.translate(fx.x, fx.y);
          drawUzumakiSpiral(ctx, rad * 0.92, arms + 1, spin, tier, clamp(a * 1.1, 0, 1));

          // На тирах 3-4: искажённые силуэты-маски проклятий внутри вихря
          if (tier >= 3) {
            const faceN = tier >= 4 ? 6 : 4;
            for (let m = 0; m < faceN; m++) {
              const ma = -spin * 0.35 + m * (TAU / faceN);
              const md = rad * (0.38 + (m % 2) * 0.24);
              drawCurseFaceSilhouette(ctx, Math.cos(ma) * md, Math.sin(ma) * md, 0.85 + tier * 0.08, ma + PI * 0.5, a * 0.92);
            }
          }

          // 3 мощных расходящихся ударных кольца и гравитационные дуги схлопывания
          ctx.strokeStyle = '#f0abfc';
          ctx.lineWidth = 6.5 * a + 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, TAU);
          ctx.stroke();

          ctx.strokeStyle = tier >= 3 ? '#fb7185' : '#a855f7';
          ctx.lineWidth = 3.8 * a + 0.8;
          ctx.beginPath();
          ctx.arc(0, 0, rad * (0.72 + p * 0.2), 0, TAU);
          ctx.stroke();

          // Гравитационные дуги по краям
          for (let g = 0; g < 6; g++) {
            const ga = spin * 0.5 + g * (TAU / 6);
            ctx.strokeStyle = g % 2 === 0 ? 'rgba(240, 171, 252, 0.78)' : 'rgba(225, 29, 72, 0.72)';
            ctx.lineWidth = 2.6 * a;
            ctx.beginPath();
            ctx.arc(0, 0, rad * (1.08 + p * 0.16), ga, ga + 0.55);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      } else if (fx.kind === 'yuta_love_beam') {
        const dx = (fx.x2 !== undefined ? fx.x2 : fx.x + 1100) - fx.x;
        const dy = (fx.y2 !== undefined ? fx.y2 : fx.y) - fx.y;
        const ang = Math.atan2(dy, dx);
        const len = Math.hypot(dx, dy) || fx.length || 1100;

        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.rotate(ang);

        if (fx.phase === 'charge') {
          const prog = 1 - clamp(fx.timer / Math.max(0.01, fx.maxTimer || 1.05), 0, 1);
          const pulse = 0.88 + 0.12 * Math.sin(t * 28);
          const corrHalfW = lerp(42, 10, prog);

          // 1. Полупрозрачный сужающийся коридор-предупреждение + лазерный луч-прицел на всю длину
          const warnG = ctx.createLinearGradient(0, -corrHalfW, 0, corrHalfW);
          warnG.addColorStop(0, 'rgba(244, 114, 182, 0)');
          warnG.addColorStop(0.5, `rgba(244, 114, 182, ${(0.12 + prog * 0.20).toFixed(3)})`);
          warnG.addColorStop(1, 'rgba(244, 114, 182, 0)');
          ctx.fillStyle = warnG;
          ctx.fillRect(0, -corrHalfW, len, corrHalfW * 2);

          // Внешние тонкие границы-прицелы
          ctx.strokeStyle = `rgba(249, 168, 212, ${(0.35 + prog * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([14, 10]);
          ctx.beginPath();
          ctx.moveTo(0, -corrHalfW);
          ctx.lineTo(len, -corrHalfW);
          ctx.moveTo(0, corrHalfW);
          ctx.lineTo(len, corrHalfW);
          ctx.stroke();
          ctx.setLineDash([]);

          // Центральный острый лазерный прицел
          ctx.strokeStyle = `rgba(255, 92, 184, ${(0.55 + prog * 0.42).toFixed(3)})`;
          ctx.lineWidth = 3.2 + prog * 3.0;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(len, 0);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2 + prog * 1.4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(len, 0);
          ctx.stroke();

          // 2. Нарастающий ослепительный бело-розовый/сиреневый сгусток между Ютой и Рикой
          const orbR = (14 + prog * 28) * pulse;
          drawSoftGlow(
            ctx,
            0,
            0,
            orbR * 2.4,
            'rgba(255, 255, 255, 0.92)',
            'rgba(255, 92, 184, 0.52)',
            'rgba(201, 107, 255, 0)'
          );

          // Вращающиеся кольца фокусировки (круговое + 2 перспективных эллипса)
          ctx.save();
          ctx.rotate(t * (3.5 + prog * 5.0));
          ctx.strokeStyle = '#f9a8d4';
          ctx.lineWidth = 2.4;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, lerp(52, 22, prog), 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          for (let ring = 0; ring < 2; ring++) {
            const rxOff = 14 + ring * 20;
            const ringRy = lerp(44, 18, prog) * (1 - ring * 0.22);
            ctx.strokeStyle = ring === 0 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(201, 107, 255, 0.78)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(rxOff, 0, 7 + ring * 2, ringRy, 0, 0, TAU);
            ctx.stroke();
          }

          // Стягивающиеся лучики энергии к ядру
          for (let ray = 0; ray < 8; ray++) {
            const ra = t * 2.2 + ray * (TAU / 8);
            const r0 = lerp(64, 24, (t * 2.4 + ray * 0.125) % 1);
            const r1 = Math.max(6, r0 - 18);
            ctx.strokeStyle = ray % 2 === 0 ? '#ffffff' : '#f472b6';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ra) * r0, Math.sin(ra) * r0);
            ctx.lineTo(Math.cos(ra) * r1, Math.sin(ra) * r1);
            ctx.stroke();
          }

          // Ослепительное белое ядро
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, orbR * 0.62, 0, TAU);
          ctx.fill();
        } else if (fx.phase === 'fire') {
          const a = clamp(fx.timer / Math.max(0.01, fx.maxTimer || 0.65), 0, 1);
          const p = 1 - a;
          const pulse = 0.92 + 0.08 * Math.sin(t * 44);
          const hw = (fx.halfWidth || 56) * (0.52 + a * 0.58) * pulse;

          ctx.globalAlpha = clamp(a * 1.18, 0, 1);

          // 1. Широкий внешний ореол (#ff5cb8 / #c96bff) без shadowBlur
          const outerHalf = hw * 1.72;
          const outerG = ctx.createLinearGradient(0, -outerHalf, 0, outerHalf);
          outerG.addColorStop(0, 'rgba(201, 107, 255, 0)');
          outerG.addColorStop(0.22, 'rgba(201, 107, 255, 0.34)');
          outerG.addColorStop(0.5, 'rgba(255, 92, 184, 0.56)');
          outerG.addColorStop(0.78, 'rgba(201, 107, 255, 0.34)');
          outerG.addColorStop(1, 'rgba(201, 107, 255, 0)');
          ctx.fillStyle = outerG;
          ctx.fillRect(0, -outerHalf, len, outerHalf * 2);

          // 2. Насыщенное пульсирующее тело луча
          const midG = ctx.createLinearGradient(0, -hw, 0, hw);
          midG.addColorStop(0, 'rgba(201, 107, 255, 0.25)');
          midG.addColorStop(0.22, 'rgba(255, 92, 184, 0.88)');
          midG.addColorStop(0.5, 'rgba(255, 224, 242, 0.96)');
          midG.addColorStop(0.78, 'rgba(255, 92, 184, 0.88)');
          midG.addColorStop(1, 'rgba(201, 107, 255, 0.25)');
          ctx.fillStyle = midG;
          ctx.fillRect(0, -hw, len, hw * 2);

          // 3. Ослепительное белое ядро луча
          const coreHalf = hw * 0.44;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, -coreHalf, len, coreHalf * 2);

          // 4. Спиральные энергетические обмотки, бегущие вдоль всей длины луча!
          const segStep = 28;
          ctx.lineCap = 'round';
          for (let strand = 0; strand < 2; strand++) {
            const phaseOff = strand * PI;
            ctx.strokeStyle = strand === 0 ? 'rgba(255, 92, 184, 0.90)' : 'rgba(232, 121, 249, 0.88)';
            ctx.lineWidth = (strand === 0 ? 5.2 : 3.8) * a + 1.2;
            ctx.beginPath();
            for (let x = 0; x <= len; x += segStep) {
              const wy = Math.sin(x * 0.024 - t * 32 + phaseOff) * (hw * 0.92);
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.stroke();

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 1.6 * a + 0.4;
            ctx.beginPath();
            for (let x = 0; x <= len; x += segStep) {
              const wy = Math.sin(x * 0.024 - t * 32 + phaseOff) * (hw * 0.92);
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.stroke();
          }

          // 5. Кольца отдачи у точки старта + бегущие вперёд ударные эллипсы
          for (let rIdx = 0; rIdx < 4; rIdx++) {
            const rx = 18 + rIdx * 36 + ((t * 420 + rIdx * 90) % 240);
            const ry = hw * (1.28 - rIdx * 0.1);
            ctx.strokeStyle = rIdx % 2 === 0 ? 'rgba(255, 255, 255, 0.88)' : 'rgba(255, 92, 184, 0.85)';
            ctx.lineWidth = (3.4 - rIdx * 0.5) * a + 0.8;
            ctx.beginPath();
            ctx.ellipse(rx, 0, 10 + rIdx * 2, ry, 0, 0, TAU);
            ctx.stroke();
          }

          // Мощная сферическая вспышка-взрыв в точке выстрела (0, 0)
          drawSoftGlow(
            ctx,
            6,
            0,
            hw * 2.1,
            'rgba(255, 255, 255, 0.98)',
            'rgba(255, 92, 184, 0.65)',
            'rgba(201, 107, 255, 0)'
          );
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(8, 0, hw * 0.72, hw * 1.05, 0, 0, TAU);
          ctx.fill();

          // 6. Поток искр и энергетических полосок по обоим краям луча
          for (let sp = 0; sp < 18; sp++) {
            const sx = ((t * (720 + (sp % 4) * 180) + sp * 73) % len);
            const side = sp % 2 === 0 ? 1 : -1;
            const sy = side * (hw * (0.78 + (sp % 3) * 0.26));
            const sl = 18 + (sp % 4) * 12;
            ctx.strokeStyle = sp % 3 === 0 ? '#ffffff' : sp % 2 === 0 ? '#ff5cb8' : '#e879f9';
            ctx.lineWidth = (sp % 3 === 0 ? 2.4 : 1.6) * a + 0.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + sl, sy + side * 2.5);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
  }

  function drawOverlayEffects(ctx, _jjkDomains, _jjkSlashes, gameTime) {
    const t = gameTime || 0;
    drawYutaRikaOverlays(ctx, t);
    drawPack4SuperEffects(ctx, t);
  }

  window.JjkPack4Renderer = {
    handles,
    drawModel,
    drawDead,
    drawDomain,
    drawOverlayEffects,
    drawProjectile
  };
})();
