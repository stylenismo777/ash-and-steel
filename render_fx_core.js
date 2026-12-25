// РЕНДЕР 3 СЕКРЕТНЫХ ГЕРОЕВ «МАГИЧЕСКОЙ БИТВЫ» (JJK):
// Сатору Годжо (gojo), Рёмен Сукуна (sukuna), Махорага (mahoraga),
// а также их Территории (Безграничная Пустота / Зловещая Святыня), разрезы и снаряды.
// Чистый Canvas (0 вызовов ctx.shadowBlur), dark-fantasy ink-стиль, вид сверху (+X — вперёд).
(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#0d0b10';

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
    if (e.heroClass === 'gojo' || e.heroClass === 'sukuna' || e.heroClass === 'mahoraga') return true;
    if (window.JjkPack2Renderer && window.JjkPack2Renderer.handles(e)) return true;
    if (window.JjkPack3Renderer && window.JjkPack3Renderer.handles(e)) return true;
    return !!(window.JjkPack4Renderer && window.JjkPack4Renderer.handles(e));
  }

  function getAnim(e, opts) {
    const dur = Math.max(0.01, e.stateDuration || (opts && opts.dur) || 0.35);
    const t = clamp((e.stateTimer || 0) / dur, 0, 1);
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const moveAmp = clamp(speed / 160, 0, 1);
    const step = e.stepPhase || 0;
    const time = (opts && opts.gameTime) || 0;
    const breathe = Math.sin(time * 3.0 + (e.x || 0) * 0.03) * 0.7;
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

  // Фляга крови при лечении (без shadowBlur)
  function drawBloodFlask(ctx, s) {
    ctx.save();
    const fx = 14 * s;
    const fy = 6.5 * s;
    drawSoftGlow(ctx, fx, fy, 10 * s, 'rgba(255, 58, 72, 0.58)', 'rgba(200, 24, 38, 0.24)', 'rgba(140, 12, 20, 0)');
    const g = ctx.createRadialGradient(fx - 1.5 * s, fy - 1.5 * s, 0.8 * s, fx, fy, 5.2 * s);
    g.addColorStop(0, '#ff9ea6');
    g.addColorStop(0.5, '#d92632');
    g.addColorStop(1, '#5e0a12');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#ffd2d6';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(fx, fy, 5.0 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Эффект замедления от «Безграничной Пустоты» на самом бойце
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

  // Маленькая ветвящаяся молния между (x0,y0) и (x1,y1)
  function drawLightningArc(ctx, x0, y0, x1, y1, seed, amp, color, width) {
    const segs = 5;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const jag = Math.sin(seed * 17.3 + i * 9.1) * amp * Math.sin(f * PI);
      ctx.lineTo(x0 + dx * f + nx * jag, y0 + dy * f + ny * jag);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 1. САТОРУ ГОДЖО (gojo)
  // =========================================================================
  function drawGojo(ctx, e, opts, anim) {
    const s = (opts && opts.bodyScale) || 1.0;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const isPurpleCharge = state === 'gojo_purple_charge';
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const isRedCast = isAttack && (anim.attackType === 'heavy' || anim.attackType === 'red');
    const infTimer = e.gojoInfinityTimer || 0;
    const hasInfinity = infTimer > 0.01;
    const sway = Math.sin(anim.step * 1.2) * (1.8 + anim.moveAmp * 2.4) * s;

    ctx.save();

    // Нижняя фалда тёмной куртки мага (колышется при движении)
    const coatG = ctx.createLinearGradient(-15 * s, 0, 6 * s, 0);
    coatG.addColorStop(0, hurt ? '#8aa4c4' : '#0b0e18');
    coatG.addColorStop(0.55, hurt ? '#a9c6e8' : '#151c2e');
    coatG.addColorStop(1, hurt ? '#cfe2fa' : '#1f2942');
    ctx.fillStyle = coatG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(2 * s, -12.5 * s);
    ctx.quadraticCurveTo(-8 * s, -14 * s + sway * 0.4, -15.5 * s, -9.5 * s + sway);
    ctx.quadraticCurveTo(-18 * s, sway * 0.9, -15.5 * s, 9.5 * s + sway);
    ctx.quadraticCurveTo(-8 * s, 14 * s + sway * 0.4, 2 * s, 12.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Координаты рук с учётом фазы боя
    let lHandX = 8.5 * s;
    let lHandY = -12.8 * s;
    let rHandX = 9.5 * s;
    let rHandY = 12.8 * s;
    let purpleProg = 0;

    if (isPurpleCharge) {
      purpleProg = clamp((e.stateTimer || 0) / Math.max(0.01, e.stateDuration || 0.45), 0, 1);
      const converge = easeInOut(purpleProg);
      lHandX = lerp(13 * s, 18 * s, converge);
      lHandY = lerp(-15 * s, -5.5 * s, converge);
      rHandX = lerp(13 * s, 18 * s, converge);
      rHandY = lerp(15 * s, 5.5 * s, converge);
    } else if (isAttack) {
      const k = state === 'windup' ? -0.35 * anim.t : state === 'active' ? 1.0 : 1.0 - anim.t;
      if (isRedCast) {
        rHandX = (10 + 10.5 * k) * s;
        rHandY = (11 - 5.5 * k) * s;
        lHandX = (6 - 2 * k) * s;
        lHandY = -13 * s;
      } else {
        lHandX = (10 + 9.5 * k) * s;
        lHandY = (-11 + 5.0 * k) * s;
        rHandX = (8 + 2.5 * k) * s;
        rHandY = 13 * s;
      }
    } else if (anim.isBlocking) {
      lHandX = 13.5 * s;
      lHandY = -6.5 * s;
      rHandX = 13.5 * s;
      rHandY = 6.5 * s;
    } else {
      const walkSwing = Math.sin(anim.step) * 2.4 * anim.moveAmp * s;
      lHandX += walkSwing;
      rHandX -= walkSwing;
    }

    // Рукава и кисти
    const drawSleeveAndHand = (hx, hy, side) => {
      const shX = 1.5 * s;
      const shY = side * 12.2 * s;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.4 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx - 1.2 * s, hy);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#b8d4f4' : '#182035';
      ctx.lineWidth = 4.8 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx - 1.2 * s, hy);
      ctx.stroke();

      // Светлая ладонь
      ctx.fillStyle = hurt ? '#ffe8e8' : '#f0dcd2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.1 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawSleeveAndHand(lHandX, lHandY, -1);
    drawSleeveAndHand(rHandX, rHandY, 1);

    // Торс: строгий тёмно-синий китель мага с высоким воротником
    const torsoG = ctx.createRadialGradient(2 * s, -2 * s, 1, 0, 0, 15.5 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#d8ecff');
      torsoG.addColorStop(0.6, '#7ba4cf');
      torsoG.addColorStop(1, '#31496b');
    } else {
      torsoG.addColorStop(0, '#273452');
      torsoG.addColorStop(0.55, '#161d30');
      torsoG.addColorStop(1, '#0b0e18');
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0, (11.5 + anim.breathe * 0.35) * s, (14.8 + anim.breathe * 0.25) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Строчка и золотая пуговица воротника
    ctx.strokeStyle = hurt ? '#ffffff' : 'rgba(120, 156, 210, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2 * s, -10.5 * s);
    ctx.quadraticCurveTo(4 * s, 0, -2 * s, 10.5 * s);
    ctx.stroke();

    ctx.fillStyle = '#d8b76a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(7.5 * s, 2.5 * s, 1.55 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Высокий воротник-стойка
    ctx.fillStyle = hurt ? '#9ec0e6' : '#101524';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(1.5 * s, 0, 9.6 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Голова + чёрная повязка на глазах
    const headX = 2.6 * s;
    const headR = 8.4 * s;
    const skinG = ctx.createRadialGradient(headX + 2.5 * s, -1.5 * s, 1, headX, 0, headR);
    skinG.addColorStop(0, hurt ? '#ffffff' : '#f7e6dc');
    skinG.addColorStop(1, hurt ? '#d4c2c2' : '#d2b6a8');
    ctx.fillStyle = skinG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Чёрная повязка на глазах спереди (тонкая контрастная полоса по переднему краю лица)
    ctx.fillStyle = '#090b10';
    ctx.strokeStyle = '#252c3e';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(headX, 0, headR + 0.45 * s, -1.16, 1.16);
    ctx.quadraticCurveTo(
      headX + 4.4 * s,
      0,
      headX + Math.cos(-1.16) * (headR + 0.45 * s),
      Math.sin(-1.16) * (headR + 0.45 * s)
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Густая, цельная, пышная белая шевелюра Годжо (полностью закрывает макушку и затылок)
    const hairG = ctx.createRadialGradient(headX - 1.2 * s, -1.8 * s, 1.2 * s, headX - 0.8 * s, 0, headR * 1.55);
    hairG.addColorStop(0, '#ffffff');
    hairG.addColorStop(0.55, '#eef6ff');
    hairG.addColorStop(0.85, '#c6ddf2');
    hairG.addColorStop(1, '#92b2d4');
    ctx.fillStyle = hairG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.lineJoin = 'round';
    ctx.beginPath();

    // Монотонная последовательность углов от правого виска (+0.92) через затылок (PI) до левого виска (TAU - 0.92)
    // без перехода через ±PI — гарантирует сплошной цельный силуэт без разрывов на макушке
    const hairSpikes = [
      { a: 0.92, r: 1.16 },
      { a: 1.28, r: 1.34 },
      { a: 1.66, r: 1.44 },
      { a: 2.04, r: 1.48 },
      { a: 2.44, r: 1.54 },
      { a: 2.82, r: 1.46 },
      { a: 3.16, r: 1.56 },
      { a: 3.50, r: 1.46 },
      { a: 3.88, r: 1.54 },
      { a: 4.26, r: 1.46 },
      { a: 4.64, r: 1.42 },
      { a: 5.02, r: 1.32 },
      { a: 5.36, r: 1.16 }
    ];
    for (let i = 0; i < hairSpikes.length; i++) {
      const sp = hairSpikes[i];
      const tipX = headX + Math.cos(sp.a) * headR * sp.r;
      const tipY = Math.sin(sp.a) * headR * sp.r;
      if (i === 0) ctx.moveTo(tipX, tipY);
      else ctx.lineTo(tipX, tipY);

      if (i < hairSpikes.length - 1) {
        const nx = hairSpikes[i + 1];
        const midA = (sp.a + nx.a) * 0.5;
        const valR = headR * 1.02;
        ctx.lineTo(headX + Math.cos(midA) * valR, Math.sin(midA) * valR);
      }
    }
    // Передняя линия чёлки поверх верхнего края повязки (оставляет спереди тонкую чёрную полосу на глазах)
    ctx.lineTo(headX + 5.8 * s, -4.4 * s);
    ctx.lineTo(headX + 6.9 * s, -2.5 * s);
    ctx.lineTo(headX + 5.6 * s, -1.1 * s);
    ctx.lineTo(headX + 7.1 * s, 0.3 * s);
    ctx.lineTo(headX + 5.6 * s, 1.8 * s);
    ctx.lineTo(headX + 6.7 * s, 3.1 * s);
    ctx.lineTo(headX + 5.5 * s, 4.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Верхний слой объёмных светлых прядей и мягких ледяных штрихов на макушке
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(headX - 3.8 * s, -1.2 * s);
    ctx.quadraticCurveTo(headX + 0.5 * s, -4.2 * s, headX + 4.4 * s, -3.2 * s);
    ctx.quadraticCurveTo(headX + 0.4 * s, -1.4 * s, headX - 3.8 * s, -1.2 * s);
    ctx.moveTo(headX - 3.2 * s, 1.4 * s);
    ctx.quadraticCurveTo(headX + 0.8 * s, 4.0 * s, headX + 4.5 * s, 2.8 * s);
    ctx.quadraticCurveTo(headX + 0.6 * s, 1.2 * s, headX - 3.2 * s, 1.4 * s);
    ctx.fill();

    ctx.strokeStyle = 'rgba(130, 175, 220, 0.58)';
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headX - 6.2 * s, -2.6 * s);
    ctx.quadraticCurveTo(headX - 1.2 * s, -3.4 * s, headX + 4.0 * s, -4.4 * s);
    ctx.moveTo(headX - 6.8 * s, 0.2 * s);
    ctx.quadraticCurveTo(headX - 1.6 * s, -0.4 * s, headX + 4.6 * s, 0.2 * s);
    ctx.moveTo(headX - 6.0 * s, 2.8 * s);
    ctx.quadraticCurveTo(headX - 1.0 * s, 3.4 * s, headX + 4.0 * s, 4.4 * s);
    ctx.stroke();

    // Проглядывающее сияние Шести Глаз поверх повязки при Фиолетовом, Бесконечности или атаке
    const sixEyesActive = isPurpleCharge || hasInfinity || state === 'active';
    if (sixEyesActive) {
      const eyeGlow = isPurpleCharge ? 1.0 : 0.72 + 0.25 * Math.sin(time * 9);
      for (const side of [-1, 1]) {
        const ex = headX + 7.1 * s;
        const ey = side * 2.7 * s;
        drawSoftGlow(
          ctx,
          ex,
          ey,
          5.6 * s * eyeGlow,
          'rgba(180, 245, 255, 0.85)',
          'rgba(76, 201, 255, 0.36)',
          'rgba(76, 201, 255, 0)'
        );
        ctx.fillStyle = '#e0fbff';
        ctx.beginPath();
        ctx.ellipse(ex, ey, 1.3 * s, 1.0 * s, 0, 0, TAU);
        ctx.fill();
      }
    }

    // Магические сгустки в руках: Синий, Красный или схождение Пустотного Фиолетового!
    if (isPurpleCharge) {
      const c = easeInOut(purpleProg);
      const orbDist = lerp(15 * s, 2.5 * s, c);
      const bx = 21 * s;
      const by = -orbDist;
      const rx = 21 * s;
      const ry = orbDist;

      // Сфера Синего (слева)
      drawSoftGlow(ctx, bx, by, 14 * s, 'rgba(215, 250, 255, 0.95)', 'rgba(76, 201, 255, 0.65)', 'rgba(30, 120, 255, 0)');
      ctx.fillStyle = '#e6fbff';
      ctx.beginPath();
      ctx.arc(bx, by, 4.2 * s, 0, TAU);
      ctx.fill();

      // Сфера Красного (справа)
      drawSoftGlow(ctx, rx, ry, 14 * s, 'rgba(255, 220, 228, 0.95)', 'rgba(255, 46, 76, 0.65)', 'rgba(190, 18, 46, 0)');
      ctx.fillStyle = '#ffe6ec';
      ctx.beginPath();
      ctx.arc(rx, ry, 4.2 * s, 0, TAU);
      ctx.fill();

      // Фиолетовая вспышка схождения и молнии
      const mx = 21 * s;
      const my = 0;
      const violetR = (10 + c * 18) * s;
      drawSoftGlow(
        ctx,
        mx,
        my,
        violetR,
        `rgba(248, 224, 255, ${(0.35 + c * 0.6).toFixed(3)})`,
        `rgba(168, 85, 247, ${(0.25 + c * 0.55).toFixed(3)})`,
        'rgba(100, 30, 200, 0)'
      );
      drawLightningArc(ctx, bx, by, rx, ry, time * 14, 5 * s, '#e879f9', 1.8 * s);
      drawLightningArc(ctx, bx, by, rx, ry, time * 19 + 2, 3.5 * s, '#ffffff', 1.0 * s);
    } else if (isAttack) {
      const gx = isRedCast ? rHandX + 4 * s : lHandX + 4 * s;
      const gy = isRedCast ? rHandY : lHandY;
      if (isRedCast) {
        drawSoftGlow(ctx, gx, gy, 12 * s, 'rgba(255, 225, 232, 0.95)', 'rgba(255, 46, 76, 0.65)', 'rgba(200, 18, 48, 0)');
        ctx.fillStyle = '#fff0f3';
        ctx.beginPath();
        ctx.arc(gx, gy, 3.5 * s, 0, TAU);
        ctx.fill();
      } else {
        drawSoftGlow(ctx, gx, gy, 12 * s, 'rgba(220, 250, 255, 0.95)', 'rgba(76, 201, 255, 0.65)', 'rgba(28, 120, 255, 0)');
        ctx.fillStyle = '#ebfcff';
        ctx.beginPath();
        ctx.arc(gx, gy, 3.5 * s, 0, TAU);
        ctx.fill();
      }
    }

    // ТЕЛЕГРАФИЯ НОВЫХ ЗАРЯЖЕННЫХ ТЕХНИК ГОДЖО (Орбитальный Синий / Заряженный Красный / 200% Пустой Фиолетовый)
    const gChK = e.gojoChargeKind || '';
    const gChT = e.gojoChargeTimer || 0;
    if (gChK === 'blue' && gChT >= 0.16) {
      const p0 = clamp((gChT - 0.16) / 0.74, 0, 1);
      const orbR = (6 + p0 * 14) * s;
      const gx = 20 * s;
      drawSoftGlow(ctx, gx, 0, orbR * 2.2, 'rgba(225, 252, 255, 0.95)', 'rgba(76, 201, 255, 0.72)', 'rgba(24, 96, 220, 0)');
      ctx.save();
      ctx.translate(gx, 0);
      ctx.rotate(time * 8.5);
      ctx.strokeStyle = 'rgba(180, 245, 255, 0.85)';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.arc(0, 0, orbR * 1.15, 0, PI * 1.3);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#e8fcff';
      ctx.beginPath();
      ctx.arc(gx, 0, orbR * 0.55, 0, TAU);
      ctx.fill();
    } else if (gChK === 'red' && gChT >= 0.16) {
      const p0 = clamp((gChT - 0.16) / 0.64, 0, 1);
      const orbR = (6 + p0 * 15) * s;
      const gx = 20 * s;
      drawSoftGlow(ctx, gx, 0, orbR * 2.3, 'rgba(255, 232, 238, 0.96)', 'rgba(255, 36, 68, 0.78)', 'rgba(160, 10, 32, 0)');
      ctx.strokeStyle = 'rgba(255, 160, 180, 0.88)';
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.arc(gx, 0, orbR * (1.05 + 0.12 * Math.sin(time * 20)), 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#fff0f4';
      ctx.beginPath();
      ctx.arc(gx, 0, orbR * 0.55, 0, TAU);
      ctx.fill();
    } else if (
      (gChK === 'purple200' && gChT >= 0.22) ||
      (gChK === 'purple_r' && gChT >= 0.14) ||
      (state === 'gojo_purple200_cast' && (e.superCastTimer || 0) > 0)
    ) {
      const p0 =
        state === 'gojo_purple200_cast' && (e.superCastTimer || 0) > 0
          ? clamp(1 - (e.superCastTimer || 0) / Math.max(0.01, e.superCastMax || 1.3), 0, 1)
          : gChK === 'purple_r'
            ? clamp((gChT - 0.14) / 1.16, 0, 1)
            : clamp((gChT - 0.22) / 1.08, 0, 1);
      const conv = easeInOut(p0);
      const sep = lerp(30 * s, 2.0 * s, conv);
      const gx = 24 * s;
      drawSoftGlow(ctx, gx, -sep, (14 + p0 * 10) * s, 'rgba(220, 252, 255, 0.96)', 'rgba(76, 201, 255, 0.72)', 'rgba(20, 90, 220, 0)');
      drawSoftGlow(ctx, gx, sep, (14 + p0 * 10) * s, 'rgba(255, 224, 234, 0.96)', 'rgba(255, 38, 70, 0.72)', 'rgba(170, 12, 36, 0)');
      const vR = (12 + conv * 32) * s;
      drawSoftGlow(ctx, gx, 0, vR * 1.45, 'rgba(252, 232, 255, 0.92)', 'rgba(168, 85, 247, 0.72)', 'rgba(76, 16, 160, 0)');
      drawLightningArc(ctx, gx, -sep, gx, sep, time * 16, 7 * s, '#e879f9', 2.2 * s);
      drawLightningArc(ctx, gx, -sep, gx, sep, time * 21 + 4, 4.5 * s, '#ffffff', 1.2 * s);
      ctx.strokeStyle = 'rgba(232, 160, 255, 0.8)';
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * s, -PI * 0.5, -PI * 0.5 + TAU * p0);
      ctx.stroke();
    }

    // Кровавые капли/пульсация при Перегреве мозга
    if ((e.gojoBrainOverheatTimer || 0) > 0.01) {
      const bp = 0.5 + 0.5 * Math.sin(time * 14);
      drawSoftGlow(ctx, headX, 0, 15 * s, `rgba(220, 38, 38, ${(0.35 + bp * 0.25).toFixed(3)})`, 'rgba(153, 27, 27, 0.16)', 'rgba(80, 0, 0, 0)');
    }

    // БАРЬЕР БЕСКОНЕЧНОСТИ (gojoInfinityTimer > 0) — чётко виден всем игрокам!
    if (hasInfinity) {
      const fade = clamp(infTimer / 0.45, 0, 1);
      const pulse = 0.88 + 0.12 * Math.sin(time * 9.5);
      const bR = 25.5 * s * (0.98 + 0.03 * Math.sin(time * 7));

      ctx.save();
      ctx.globalAlpha = fade;

      // Многослойная голубая сфера искажения пространства
      const domeG = ctx.createRadialGradient(0, 0, bR * 0.42, 0, 0, bR);
      domeG.addColorStop(0, 'rgba(90, 200, 255, 0.02)');
      domeG.addColorStop(0.68, `rgba(90, 200, 255, ${(0.16 * pulse).toFixed(3)})`);
      domeG.addColorStop(0.92, `rgba(145, 232, 255, ${(0.42 * pulse).toFixed(3)})`);
      domeG.addColorStop(1, 'rgba(210, 250, 255, 0)');
      ctx.fillStyle = domeG;
      ctx.beginPath();
      ctx.arc(0, 0, bR, 0, TAU);
      ctx.fill();

      // Внешнее тонкое силовое кольцо
      ctx.strokeStyle = `rgba(120, 224, 255, ${(0.72 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.arc(0, 0, bR * 0.94, 0, TAU);
      ctx.stroke();

      // Вращающиеся сегментированные дуги Бесконечности
      ctx.save();
      ctx.rotate(time * 2.1);
      ctx.strokeStyle = 'rgba(220, 250, 255, 0.78)';
      ctx.lineWidth = 1.5 * s;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a0 = (TAU / 3) * i;
        ctx.beginPath();
        ctx.arc(0, 0, bR * 0.86, a0, a0 + 0.85);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.rotate(-time * 3.0);
      ctx.strokeStyle = 'rgba(96, 188, 255, 0.55)';
      ctx.lineWidth = 1.15 * s;
      ctx.setLineDash([4 * s, 5 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, bR * 1.02, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Искры пространственного искажения по периметру
      for (let i = 0; i < 5; i++) {
        const ang = time * (1.8 + i * 0.25) + i * 1.256;
        const rr = bR * (0.86 + 0.14 * Math.sin(time * 6 + i * 2));
        const sx = Math.cos(ang) * rr;
        const sy = Math.sin(ang) * rr;
        ctx.fillStyle = i % 2 === 0 ? '#e0fbff' : '#7ae6ff';
        ctx.beginPath();
        ctx.arc(sx, sy, (1.4 + (i % 2) * 0.6) * s, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    drawVoidSlowAura(ctx, e, s, time);
    if (state === 'drinking') drawBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // 2. РЁМЕН СУКУНА (sukuna)
  // =========================================================================
  function drawSukuna(ctx, e, opts, anim) {
    const s = (opts && opts.bodyScale) || 1.0;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const charge = e.sukunaCharge || 0;
    const isFugaCast = state === 'sukuna_fuga_cast';
    const fugaProg = isFugaCast ? clamp((e.stateTimer || 0) / Math.max(0.01, e.stateDuration || 0.75), 0, 1) : 0;
    const isCharging = !isFugaCast && (state === 'sukuna_charging' || charge > 0.02);
    const chargeRatio = clamp(charge / 0.45, 0, 1);
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const sway = Math.sin(anim.step * 1.15) * (2.0 + anim.moveAmp * 2.5) * s;

    ctx.save();

    // Подол кремово-белого кимоно с багровой подкладкой
    const hemG = ctx.createLinearGradient(-16 * s, 0, 5 * s, 0);
    hemG.addColorStop(0, hurt ? '#ffd0d8' : '#7a1222');
    hemG.addColorStop(0.28, hurt ? '#ffe6ea' : '#c8beac');
    hemG.addColorStop(1, hurt ? '#ffffff' : '#f2ece0');
    ctx.fillStyle = hemG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(2 * s, -13.5 * s);
    ctx.quadraticCurveTo(-8 * s, -15.5 * s + sway * 0.4, -16.5 * s, -10.5 * s + sway);
    ctx.quadraticCurveTo(-19 * s, sway * 0.9, -16.5 * s, 10.5 * s + sway);
    ctx.quadraticCurveTo(-8 * s, 15.5 * s + sway * 0.4, 2 * s, 13.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Багровая кайма подкладки по заднему краю
    ctx.strokeStyle = hurt ? '#ff98a8' : '#9e182e';
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.moveTo(-15.2 * s, -9.2 * s + sway);
    ctx.quadraticCurveTo(-17.6 * s, sway * 0.9, -15.2 * s, 9.2 * s + sway);
    ctx.stroke();

    // Положение рук
    let lHandX = 9.5 * s;
    let lHandY = -13.2 * s;
    let rHandX = 10.5 * s;
    let rHandY = 13.2 * s;

    if (isFugaCast) {
      // Натягивает пылающую огненную стрелу «Фуга» двумя руками перед собой
      const drawK = easeOut(fugaProg);
      lHandX = lerp(13 * s, 21.5 * s, drawK);
      lHandY = lerp(-8 * s, -4.5 * s, drawK);
      rHandX = lerp(12 * s, 7.5 * s, drawK);
      rHandY = lerp(8 * s, 4.0 * s, drawK);
    } else if (isCharging) {
      const pull = easeOut(chargeRatio);
      lHandX = lerp(11 * s, 17.5 * s, pull);
      lHandY = lerp(-13 * s, -7.5 * s, pull);
      rHandX = lerp(11 * s, 17.5 * s, pull);
      rHandY = lerp(13 * s, 7.5 * s, pull);
    } else if (anim.isBlocking) {
      lHandX = 14.5 * s;
      lHandY = -4.5 * s;
      rHandX = 14.5 * s;
      rHandY = 4.5 * s;
    } else if (isAttack) {
      const k = state === 'windup' ? -0.35 * anim.t : state === 'active' ? 1.0 : 1.0 - anim.t;
      const dir = anim.swingDir;
      if (dir > 0) {
        rHandX = (11 + 10.5 * k) * s;
        rHandY = (11 - 7.5 * k) * s;
        lHandX = (8 - 1.5 * k) * s;
      } else {
        lHandX = (11 + 10.5 * k) * s;
        lHandY = (-11 + 7.5 * k) * s;
        rHandX = (8 - 1.5 * k) * s;
      }
    } else {
      const walkSwing = Math.sin(anim.step) * 2.3 * anim.moveAmp * s;
      lHandX += walkSwing;
      rHandX -= walkSwing;
    }

    // Широкие белые рукава кимоно + обнажённые предплечья с чёрными проклятыми тату-полосами
    const drawSukunaArm = (hx, hy, side) => {
      const shX = 1.0 * s;
      const shY = side * 12.6 * s;
      const midX = lerp(shX, hx, 0.56);
      const midY = lerp(shY, hy, 0.56);

      ctx.save();
      ctx.lineCap = 'round';
      // Широкий белый рукав от плеча до локтя
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.4 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(midX, midY);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#ffffff' : '#ede6d8';
      ctx.lineWidth = 5.6 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(midX, midY);
      ctx.stroke();

      // Предплечье (кожа)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.8 * s;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#ffe6e6' : '#ebd0c2';
      ctx.lineWidth = 3.6 * s;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Чёрные проклятые тату-полосы (двойные кольца на предплечье и запястье)
      const ang = Math.atan2(hy - midY, hx - midX);
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      ctx.strokeStyle = '#110d12';
      ctx.lineWidth = 1.5 * s;
      for (const f of [0.35, 0.72]) {
        const tx = lerp(midX, hx, f);
        const ty = lerp(midY, hy, f);
        ctx.beginPath();
        ctx.moveTo(tx - nx * 2.1 * s, ty - ny * 2.1 * s);
        ctx.lineTo(tx + nx * 2.1 * s, ty + ny * 2.1 * s);
        ctx.stroke();
      }

      // Когтистая кисть
      ctx.fillStyle = hurt ? '#fff0f0' : '#ebd0c2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(hx, hy, 2.9 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawSukunaArm(lHandX, lHandY, -1);
    drawSukunaArm(rHandX, rHandY, 1);

    // Торс: светлое кремовое кимоно с чёрным поясом-оби и багровой подкладкой
    const bodyG = ctx.createRadialGradient(2 * s, -2 * s, 1, 0, 0, 16 * s);
    if (hurt) {
      bodyG.addColorStop(0, '#ffffff');
      bodyG.addColorStop(0.6, '#ffccd4');
      bodyG.addColorStop(1, '#c97c88');
    } else {
      bodyG.addColorStop(0, '#faf5ea');
      bodyG.addColorStop(0.6, '#e2d8c5');
      bodyG.addColorStop(1, '#afa28c');
    }
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0, (11.8 + anim.breathe * 0.35) * s, (15.4 + anim.breathe * 0.25) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Чёрный пояс-оби и багровый воротник-запах кимоно
    ctx.strokeStyle = '#141016';
    ctx.lineWidth = 4.2 * s;
    ctx.beginPath();
    ctx.moveTo(-4.5 * s, -13.5 * s);
    ctx.quadraticCurveTo(-7.5 * s, 0, -4.5 * s, 13.5 * s);
    ctx.stroke();

    // Багровая V-образная горловина
    ctx.strokeStyle = '#9e162a';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(4 * s, -8.5 * s);
    ctx.lineTo(9.5 * s, 0);
    ctx.lineTo(4 * s, 8.5 * s);
    ctx.stroke();

    // Чёрные тату-полосы на плечах
    ctx.strokeStyle = '#140f16';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(-1 * s, -12 * s);
    ctx.lineTo(3.5 * s, -10.5 * s);
    ctx.moveTo(-1 * s, 12 * s);
    ctx.lineTo(3.5 * s, 10.5 * s);
    ctx.stroke();

    // Голова Сукуны
    const headX = 2.8 * s;
    const headR = 8.4 * s;
    const faceG = ctx.createRadialGradient(headX + 2.5 * s, -1.5 * s, 1, headX, 0, headR);
    faceG.addColorStop(0, hurt ? '#ffffff' : '#f4dfd3');
    faceG.addColorStop(1, hurt ? '#e0b8be' : '#caa898');
    ctx.fillStyle = faceG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Чёрные проклятые татуировки на лбу и переносице
    ctx.strokeStyle = '#120d14';
    ctx.lineWidth = 1.25 * s;
    ctx.beginPath();
    ctx.moveTo(headX + 2.5 * s, -4.8 * s);
    ctx.lineTo(headX + 4.8 * s, -3.5 * s);
    ctx.moveTo(headX + 2.5 * s, 4.8 * s);
    ctx.lineTo(headX + 4.8 * s, 3.5 * s);
    ctx.moveTo(headX + 4.6 * s, -1.8 * s);
    ctx.lineTo(headX + 4.6 * s, 1.8 * s);
    ctx.stroke();

    // 4 ГОРЯЩИХ АЛЫХ ГЛАЗА СУКУНЫ!
    const eyePulse = 0.8 + 0.2 * Math.sin(time * 8.5);
    for (const side of [-1, 1]) {
      // Основные верхние глаза
      const ex1 = headX + 6.4 * s;
      const ey1 = side * 2.5 * s;
      drawSoftGlow(ctx, ex1, ey1, 4.5 * s * eyePulse, 'rgba(255, 66, 94, 0.72)', 'rgba(220, 18, 48, 0.25)', 'rgba(180, 10, 30, 0)');
      ctx.fillStyle = '#ff2442';
      ctx.beginPath();
      ctx.ellipse(ex1, ey1, 1.45 * s, 0.95 * s, side * -0.18, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffd6de';
      ctx.beginPath();
      ctx.arc(ex1 + 0.35 * s, ey1, 0.52 * s, 0, TAU);
      ctx.fill();

      // Дополнительные нижние/внешние глаза Сукуны
      const ex2 = headX + 5.2 * s;
      const ey2 = side * 4.5 * s;
      ctx.fillStyle = '#ff2e4c';
      ctx.beginPath();
      ctx.ellipse(ex2, ey2, 1.1 * s, 0.72 * s, side * -0.3, 0, TAU);
      ctx.fill();
    }

    // Растрёпанные розово-малиновые волосы (зачёсаны назад шипами)
    const hairG = ctx.createRadialGradient(headX - 2 * s, -1 * s, 1, headX - 2 * s, 0, headR * 1.4);
    hairG.addColorStop(0, '#f499aa');
    hairG.addColorStop(0.55, '#e87d92');
    hairG.addColorStop(1, '#983148');
    ctx.fillStyle = hairG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const sSpikes = [
      { a: -2.95, r: 1.52 },
      { a: -2.50, r: 1.58 },
      { a: -2.02, r: 1.42 },
      { a: -1.52, r: 1.24 },
      { a: -1.05, r: 1.02 },
      { a: 1.05, r: 1.02 },
      { a: 1.52, r: 1.24 },
      { a: 2.02, r: 1.44 },
      { a: 2.50, r: 1.56 }
    ];
    for (let i = 0; i < sSpikes.length; i++) {
      const sp = sSpikes[i];
      const nx = sSpikes[(i + 1) % sSpikes.length];
      const tipX = headX + Math.cos(sp.a) * headR * sp.r;
      const tipY = Math.sin(sp.a) * headR * sp.r;
      if (i === 0) ctx.moveTo(tipX, tipY);
      else ctx.lineTo(tipX, tipY);
      if (i === 4) {
        ctx.quadraticCurveTo(headX + 1.8 * s, 0, headX + Math.cos(nx.a) * headR * nx.r, Math.sin(nx.a) * headR * nx.r);
      } else {
        const midA = (sp.a + nx.a) * 0.5;
        ctx.lineTo(headX + Math.cos(midA) * headR * 0.84, Math.sin(midA) * headR * 0.84);
      }
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // КОНТРБЛОК: перекрёстный багровый щит-разрез перед Сукуной
    if (anim.isBlocking) {
      ctx.save();
      const bx = 18 * s;
      drawSoftGlow(ctx, bx, 0, 17 * s, 'rgba(255, 58, 86, 0.42)', 'rgba(180, 14, 42, 0.18)', 'rgba(90, 6, 18, 0)');
      ctx.lineCap = 'round';
      // Багровая защитная дуга
      ctx.strokeStyle = 'rgba(20, 6, 12, 0.85)';
      ctx.lineWidth = 6.2 * s;
      ctx.beginPath();
      ctx.arc(6 * s, 0, 17 * s, -0.92, 0.92);
      ctx.stroke();

      ctx.strokeStyle = '#ff2442';
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.arc(6 * s, 0, 17 * s, -0.88, 0.88);
      ctx.stroke();

      // Перекрёстные X-разрезы щита
      for (const sgn of [-1, 1]) {
        ctx.strokeStyle = '#ff425e';
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.moveTo(bx - 5 * s, -10 * s * sgn);
        ctx.lineTo(bx + 5 * s, 10 * s * sgn);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1 * s;
        ctx.beginPath();
        ctx.moveTo(bx - 3.6 * s, -7.2 * s * sgn);
        ctx.lineTo(bx + 3.6 * s, 7.2 * s * sgn);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ЗАРЯДКА «ШКВАЛА МИРОВЫХ РАЗРЕЗОВ» СУКУНЫ (кнопка R или удержание E, 1.3с)
    const isSukunaStormCast = state === 'sukuna_storm_cast' && (e.superCastTimer || 0) > 0;
    const isSukunaEHold = state === 'sukuna_e_hold' && (e.sukunaStormCharge || 0) >= 0.22;
    if (isSukunaStormCast || isSukunaEHold) {
      const stProg = isSukunaStormCast
        ? clamp(1 - (e.superCastTimer || 0) / Math.max(0.01, e.superCastMax || 1.3), 0, 1)
        : clamp((e.sukunaStormCharge - 0.22) / 1.08, 0, 1);
      const pulse = 0.85 + 0.15 * Math.sin(time * 22);
      ctx.save();
      drawSoftGlow(
        ctx,
        0,
        0,
        (24 + stProg * 20) * s * pulse,
        'rgba(255, 42, 74, 0.52)',
        'rgba(24, 6, 12, 0.45)',
        'rgba(10, 2, 6, 0)'
      );
      // Красно-чёрное кольцо шкалы заряда вокруг Сукуны
      ctx.strokeStyle = 'rgba(18, 6, 10, 0.85)';
      ctx.lineWidth = 4.6 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 27 * s, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = '#ff1e3c';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 27 * s, -PI * 0.5, -PI * 0.5 + TAU * stProg);
      ctx.stroke();

      // Сходящиеся тонкие линии разрезов
      for (let i = 0; i < 6; i++) {
        const a = time * 2.8 + (TAU / 6) * i;
        const rIn = (14 + (1 - stProg) * 14) * s;
        const rOut = (30 + stProg * 14) * s;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 66, 94, 0.85)' : 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
        ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Аура «Истощения Храма»
    if ((e.sukunaExhaustTimer || 0) > 0.01) {
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 28, 48, 0.45)';
      ctx.lineWidth = 1.6 * s;
      ctx.setLineDash([4 * s, 5 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, 22 * s, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // КАСТ ОГНЕННОЙ СТРЕЛЫ «ФУГА» (sukuna_fuga_cast) — огненный лук и раскалённая стрела в ладонях!
    if (isFugaCast) {
      ctx.save();
      const k = easeOut(fugaProg);
      const pulse = 0.86 + 0.14 * Math.sin(time * 24);
      const bowX = 21 * s;
      const pullX = lerp(15 * s, 6.5 * s, k);
      const bowSpan = (12 + k * 9.5) * s;

      // Мощный огненный ореол перед Сукуной
      drawSoftGlow(
        ctx,
        19 * s,
        0,
        (16 + k * 18) * s * pulse,
        'rgba(255, 250, 215, 0.85)',
        'rgba(255, 118, 28, 0.56)',
        'rgba(200, 24, 12, 0)'
      );

      // Пылающая дуга огненного лука
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(180, 24, 10, 0.82)';
      ctx.lineWidth = (4.8 + k * 2.2) * s;
      ctx.beginPath();
      ctx.moveTo(bowX - 5 * s, -bowSpan);
      ctx.quadraticCurveTo(bowX + 9 * s, 0, bowX - 5 * s, bowSpan);
      ctx.stroke();

      ctx.strokeStyle = '#ff7b24';
      ctx.lineWidth = (2.8 + k * 1.4) * s;
      ctx.beginPath();
      ctx.moveTo(bowX - 5 * s, -bowSpan);
      ctx.quadraticCurveTo(bowX + 9 * s, 0, bowX - 5 * s, bowSpan);
      ctx.stroke();

      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(bowX - 4.2 * s, -bowSpan * 0.85);
      ctx.quadraticCurveTo(bowX + 8.2 * s, 0, bowX - 4.2 * s, bowSpan * 0.85);
      ctx.stroke();

      // Раскалённая огненная тетива
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(bowX - 5 * s, -bowSpan);
      ctx.lineTo(pullX, 0);
      ctx.lineTo(bowX - 5 * s, bowSpan);
      ctx.stroke();

      // Массивная пылающая огненная стрела
      const tipX = (24 + k * 16) * s;
      const shaftG = ctx.createLinearGradient(pullX, 0, tipX, 0);
      shaftG.addColorStop(0, '#ff4518');
      shaftG.addColorStop(0.55, '#ff9824');
      shaftG.addColorStop(1, '#fff9d6');
      ctx.strokeStyle = shaftG;
      ctx.lineWidth = (3.6 + k * 2.6) * s;
      ctx.beginPath();
      ctx.moveTo(pullX, 0);
      ctx.lineTo(tipX, 0);
      ctx.stroke();

      // Бело-жёлтое ядро древка
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (1.3 + k * 1.0) * s;
      ctx.beginPath();
      ctx.moveTo(pullX + 3 * s, 0);
      ctx.lineTo(tipX - 2 * s, 0);
      ctx.stroke();

      // Огненный наконечник
      ctx.fillStyle = '#fff4c2';
      ctx.beginPath();
      ctx.moveTo(tipX + 6.5 * s, 0);
      ctx.lineTo(tipX - 4.5 * s, -(3.8 + k * 2.4) * s);
      ctx.lineTo(tipX - 1.5 * s, 0);
      ctx.lineTo(tipX - 4.5 * s, (3.8 + k * 2.4) * s);
      ctx.closePath();
      ctx.fill();

      // Огненные искры вокруг натянутой стрелы
      for (let i = 0; i < 6; i++) {
        const a = time * 8 + i * 1.05;
        const rr = (7 + k * 11 + Math.sin(time * 14 + i * 2) * 3) * s;
        const sx = 20 * s + Math.cos(a) * rr * 0.75;
        const sy = Math.sin(a) * rr;
        ctx.fillStyle = i % 2 === 0 ? '#fff2b2' : '#ff5924';
        ctx.beginPath();
        ctx.arc(sx, sy, (1.3 + k * 1.1) * s, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // ЗАРЯД МИРОВОГО РАЗРЕЗА (sukuna_charging / sukunaCharge > 0)
    if (isCharging) {
      ctx.save();
      const ready = chargeRatio >= 0.95;
      const pulse = 0.82 + 0.18 * Math.sin(time * (ready ? 22 : 13));
      const arcR = (16 + chargeRatio * 10) * s;
      const halfA = 0.55 + chargeRatio * 0.55;

      drawSoftGlow(
        ctx,
        16 * s,
        0,
        (16 + chargeRatio * 14) * s,
        ready ? 'rgba(255, 220, 228, 0.65)' : 'rgba(255, 46, 76, 0.45)',
        'rgba(180, 14, 38, 0.25)',
        'rgba(40, 4, 12, 0)'
      );

      // Чёрно-багровая нарастающая режущая дуга
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#0e060a';
      ctx.lineWidth = (5.0 + chargeRatio * 4.5) * s;
      ctx.beginPath();
      ctx.arc(4 * s, 0, arcR, -halfA, halfA);
      ctx.stroke();

      ctx.strokeStyle = ready ? '#ff1e3c' : '#d91c38';
      ctx.lineWidth = (2.6 + chargeRatio * 2.6) * s * pulse;
      ctx.beginPath();
      ctx.arc(4 * s, 0, arcR, -halfA * 0.95, halfA * 0.95);
      ctx.stroke();

      ctx.strokeStyle = ready ? '#ffffff' : '#ffb8c4';
      ctx.lineWidth = (1.0 + chargeRatio * 1.2) * s;
      ctx.beginPath();
      ctx.arc(4 * s, 0, arcR, -halfA * 0.78, halfA * 0.78);
      ctx.stroke();

      // Проклятые чёрно-алые искры вокруг рук
      for (let i = 0; i < 4; i++) {
        const ang = (i - 1.5) * 0.55 + Math.sin(time * 12 + i * 2) * 0.2;
        const rr = arcR + (3 + Math.sin(time * 16 + i) * 3) * s;
        ctx.fillStyle = i % 2 === 0 ? '#ff2442' : '#12080d';
        ctx.beginPath();
        ctx.arc(4 * s + Math.cos(ang) * rr, Math.sin(ang) * rr, (1.6 + chargeRatio * 1.1) * s, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    drawVoidSlowAura(ctx, e, s, time);
    if (state === 'drinking') drawBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // 3. МАХОРАГА (mahoraga) — Божественный Генерал
  // =========================================================================
  function drawDharmaWheel(ctx, cx, cy, r, rot, s, flash, adaptActive, adaptStacks = 0, time = 0) {
    const stacks = clamp(Math.floor(adaptStacks || 0), 0, 8);
    const fullAdapt = stacks >= 8;
    const pulse = 0.86 + 0.14 * Math.sin(time * 7.5);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Вспышка адаптации при mahoWheelFlash > 0
    if (flash > 0.01) {
      const f = clamp(flash / 0.85, 0, 1);
      drawSoftGlow(
        ctx,
        0,
        0,
        r * (1.85 + (1 - f) * 1.15),
        `rgba(255, 252, 220, ${(0.88 * f).toFixed(3)})`,
        `rgba(245, 198, 68, ${(0.55 * f).toFixed(3)})`,
        'rgba(212, 155, 32, 0)'
      );
      ctx.strokeStyle = `rgba(255, 240, 150, ${(0.92 * f).toFixed(3)})`;
      ctx.lineWidth = (2.8 * f + 0.8) * s;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.15 + (1 - f) * 1.3), 0, TAU);
      ctx.stroke();
    } else if (fullAdapt) {
      // Сияющая аура полной адаптации (8/8)
      drawSoftGlow(
        ctx,
        0,
        0,
        r * 2.15 * pulse,
        'rgba(255, 252, 220, 0.72)',
        'rgba(255, 212, 82, 0.36)',
        'rgba(212, 152, 28, 0)'
      );
    } else if (adaptActive || stacks > 0) {
      const glowA = adaptActive ? 0.45 : 0.16 + (stacks / 8) * 0.24;
      drawSoftGlow(
        ctx,
        0,
        0,
        r * (1.35 + (stacks / 8) * 0.35),
        `rgba(255, 236, 142, ${glowA.toFixed(3)})`,
        `rgba(220, 170, 42, ${(glowA * 0.42).toFixed(3)})`,
        'rgba(180, 120, 20, 0)'
      );
    }

    // Сияющая корона полной адаптации (на 8/8 стаках)
    if (fullAdapt) {
      ctx.save();
      ctx.rotate(-rot * 0.5 + time * 1.4);
      ctx.strokeStyle = `rgba(255, 245, 186, ${(0.86 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.56, 0, TAU);
      ctx.stroke();

      // 8 лучей золотой короны по внешнему контуру
      for (let i = 0; i < 8; i++) {
        const a = (TAU / 8) * i;
        const aL = a - 0.14;
        const aR = a + 0.14;
        ctx.fillStyle = i % 2 === 0 ? '#fff7cc' : '#ffd85e';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(Math.cos(aL) * r * 1.48, Math.sin(aL) * r * 1.48);
        ctx.lineTo(Math.cos(a) * r * (1.88 + 0.08 * pulse), Math.sin(a) * r * (1.88 + 0.08 * pulse));
        ctx.lineTo(Math.cos(aR) * r * 1.48, Math.sin(aR) * r * 1.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8 спиц с золотыми шарами на концах (каноничное 8-шаговое Колесо Дхармы)
    for (let i = 0; i < 8; i++) {
      const lit = i < stacks;
      const a = (TAU / 8) * i;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);

      // Тёмный ink-контур спицы
      ctx.strokeStyle = INK;
      ctx.lineWidth = (lit ? 4.2 : 3.6) * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cosA * r * 0.25, sinA * r * 0.25);
      ctx.lineTo(cosA * r * 1.24, sinA * r * 1.24);
      ctx.stroke();

      // Заполненная спица ярко сияет золотом, незаполненная — приглушённая бронза
      ctx.strokeStyle = flash > 0.1 || fullAdapt ? '#fff6c2' : lit ? '#ffdf66' : '#7a602a';
      ctx.lineWidth = (lit ? 2.3 : 1.7) * s;
      ctx.beginPath();
      ctx.moveTo(cosA * r * 0.25, sinA * r * 0.25);
      ctx.lineTo(cosA * r * 1.22, sinA * r * 1.22);
      ctx.stroke();

      // Шар-рукоять на конце каждой спицы
      const ox = cosA * r * 1.28;
      const oy = sinA * r * 1.28;
      if (lit) {
        drawSoftGlow(
          ctx,
          ox,
          oy,
          5.2 * s * (fullAdapt ? pulse : 1),
          'rgba(255, 250, 205, 0.85)',
          'rgba(255, 208, 64, 0.36)',
          'rgba(212, 150, 24, 0)'
        );
      }
      const orbG = ctx.createRadialGradient(ox - 0.8 * s, oy - 0.8 * s, 0.3 * s, ox, oy, 2.8 * s);
      if (lit || flash > 0.1) {
        orbG.addColorStop(0, '#ffffff');
        orbG.addColorStop(0.48, '#ffe26a');
        orbG.addColorStop(1, '#b88218');
      } else {
        orbG.addColorStop(0, '#b8964e');
        orbG.addColorStop(0.55, '#7c612a');
        orbG.addColorStop(1, '#3d2d10');
      }
      ctx.fillStyle = orbG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(ox, oy, (lit ? 2.7 : 2.25) * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Внешний обод колеса (тёмная основа + 8 раздельных сегментов прогресса)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.0 * s;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    const segStep = TAU / 8;
    for (let i = 0; i < 8; i++) {
      const lit = i < stacks;
      const a0 = segStep * i + 0.06;
      const a1 = segStep * (i + 1) - 0.06;
      ctx.strokeStyle = flash > 0.1 || fullAdapt ? '#fff4b8' : lit ? '#ffd954' : '#735a26';
      ctx.lineWidth = (lit ? 3.0 : 2.3) * s;
      ctx.beginPath();
      ctx.arc(0, 0, r, a0, a1);
      ctx.stroke();

      if (lit) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.9 * s;
        ctx.beginPath();
        ctx.arc(0, 0, r - 0.4 * s, a0 + 0.05, a1 - 0.05);
        ctx.stroke();
      }
    }

    // Центральная ступица колеса
    const hubG = ctx.createRadialGradient(-1 * s, -1 * s, 0.5 * s, 0, 0, r * 0.34);
    hubG.addColorStop(0, fullAdapt ? '#ffffff' : '#fff7cc');
    hubG.addColorStop(0.55, stacks > 0 ? '#f0c446' : '#a88430');
    hubG.addColorStop(1, '#5c3f0e');
    ctx.fillStyle = hubG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawSwordOfExtermination(ctx, s, hurt, time, adaptActive, pierceActive = false) {
    ctx.save();
    const len = 36 * s;
    const pulse = 0.82 + 0.18 * Math.sin(time * 16);

    // Ореол вдоль клинка (при пробитии барьеров — выразительное бело-золотое сияние!)
    if (pierceActive) {
      drawSoftGlow(
        ctx,
        len * 0.56,
        0,
        24 * s * pulse,
        'rgba(255, 255, 235, 0.78)',
        'rgba(255, 222, 102, 0.42)',
        'rgba(255, 190, 48, 0)'
      );
      drawSoftGlow(
        ctx,
        len * 0.92,
        0,
        15 * s * pulse,
        'rgba(255, 255, 255, 0.85)',
        'rgba(255, 232, 130, 0.44)',
        'rgba(255, 200, 60, 0)'
      );
    } else {
      drawSoftGlow(
        ctx,
        len * 0.52,
        0,
        15 * s,
        adaptActive ? 'rgba(255, 240, 148, 0.42)' : 'rgba(134, 239, 172, 0.26)',
        'rgba(218, 174, 58, 0.14)',
        'rgba(180, 130, 30, 0)'
      );
    }

    // Тёмно-золотой наруч, сросшийся с предплечьем
    ctx.fillStyle = '#1a171d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-8 * s, -4.6 * s, 11 * s, 9.2 * s, 2.5 * s);
    ctx.fill();
    ctx.stroke();

    // Золотой декоративный обод наруча
    ctx.fillStyle = pierceActive ? '#ffe885' : '#d9ae3c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-2 * s, -5.6 * s, 4.4 * s, 11.2 * s, 1.4 * s);
    ctx.fill();
    ctx.stroke();

    // Внешний светящийся ореол-контур клинка при активном пробое барьеров
    if (pierceActive) {
      ctx.strokeStyle = `rgba(255, 248, 196, ${(0.82 * pulse).toFixed(3)})`;
      ctx.lineWidth = 4.2 * s;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(2 * s, -4.6 * s);
      ctx.lineTo(10 * s, -6.2 * s);
      ctx.lineTo(len * 0.78, -4.4 * s);
      ctx.lineTo(len + 1.5 * s, 0);
      ctx.lineTo(len * 0.78, 4.4 * s);
      ctx.lineTo(10 * s, 6.2 * s);
      ctx.lineTo(2 * s, 4.6 * s);
      ctx.closePath();
      ctx.stroke();
    }

    // Массивный золотой клинок Меча Истребления
    const bladeG = ctx.createLinearGradient(0, -5.5 * s, len, 5.5 * s);
    if (hurt) {
      bladeG.addColorStop(0, '#fff8d6');
      bladeG.addColorStop(1, '#f0d484');
    } else if (pierceActive) {
      bladeG.addColorStop(0, '#d6a428');
      bladeG.addColorStop(0.35, '#ffe882');
      bladeG.addColorStop(0.75, '#fffce0');
      bladeG.addColorStop(1, '#ffffff');
    } else {
      bladeG.addColorStop(0, '#a67b1c');
      bladeG.addColorStop(0.35, '#f2cc59');
      bladeG.addColorStop(0.7, '#fff2b2');
      bladeG.addColorStop(1, '#c9982a');
    }
    ctx.fillStyle = bladeG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(2 * s, -4.6 * s);
    ctx.lineTo(10 * s, -6.2 * s);
    ctx.lineTo(len * 0.78, -4.4 * s);
    ctx.lineTo(len, 0);
    ctx.lineTo(len * 0.78, 4.4 * s);
    ctx.lineTo(10 * s, 6.2 * s);
    ctx.lineTo(2 * s, 4.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Рунный дол по центру клинка (бело-золотой пробой барьеров или изумрудная положительная энергия)
    const runePulse = 0.72 + 0.28 * Math.sin(time * (pierceActive ? 14 : 7.5));
    ctx.strokeStyle = pierceActive
      ? `rgba(255, 240, 140, ${(0.95 * runePulse).toFixed(3)})`
      : `rgba(110, 240, 170, ${(0.78 * runePulse).toFixed(3)})`;
    ctx.lineWidth = (pierceActive ? 2.8 : 2.1) * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5.5 * s, 0);
    ctx.lineTo(len * 0.88, 0);
    ctx.stroke();

    ctx.strokeStyle = pierceActive ? '#ffffff' : '#f0fdf4';
    ctx.lineWidth = (pierceActive ? 1.35 : 0.9) * s;
    ctx.beginPath();
    ctx.moveTo(6.5 * s, 0);
    ctx.lineTo(len * 0.82, 0);
    ctx.stroke();

    // Бело-золотые разряды и искры пробития Бесконечности вдоль лезвия
    if (pierceActive) {
      drawLightningArc(ctx, 5 * s, -4 * s, len * 0.96, 1.5 * s, time * 18, 4.2 * s, '#fff7c2', 1.45 * s);
      drawLightningArc(ctx, 8 * s, 4 * s, len * 0.88, -1.5 * s, time * 23 + 4.1, 3.6 * s, '#ffffff', 1.0 * s);

      for (let i = 0; i < 5; i++) {
        const phase = (time * 3.4 + i * 0.21) % 1;
        const sx = lerp(6 * s, len * 1.06, phase);
        const sy = Math.sin(time * 15 + i * 2.3) * (5.5 + phase * 3.5) * s;
        const sr = (1.9 - phase * 0.9) * s;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffe270';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.6, sr), 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawMahoraga(ctx, e, opts, anim) {
    // Махорага чуть крупнее и массивнее обычных героев
    const s = ((opts && opts.bodyScale) || 1.0) * 1.15;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const wheelRot = e.mahoWheelRot || 0;
    const wheelFlash = e.mahoWheelFlash || 0;
    const adaptTimer = e.mahoAdaptBuffTimer || 0;
    const adaptActive = adaptTimer > 0.01;
    const adaptStacks = clamp(e.jjkAdaptStacks || 0, 0, 8);
    const pierceActive = !!(e.jjkPierceReady || (state === 'skill_dash' && e.skillDashKind === 'maho_dash'));
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const isDash = state === 'dodge' || (state === 'skill_dash' && e.skillDashKind === 'maho_dash') || (isAttack && anim.attackType === 'heavy');
    const sway = Math.sin(anim.step * 1.1) * (1.8 + anim.moveAmp * 2.2) * s;

    ctx.save();

    // Прыжок Титана: тень на земле, приседание с трещинами и параболический подъём модели
    const leapZ = e.mahoragaLeapZ || 0;
    const isLeapCast = state === 'mahoraga_leap_cast';
    const isLeaping = leapZ > 0.5 || state === 'mahoraga_leap';
    const leapCastProg = isLeapCast
      ? clamp(1 - (e.superCastTimer || 0) / Math.max(0.01, e.superCastMax || 0.8), 0, 1)
      : 0;

    if (leapZ > 0.5) {
      const zFrac = clamp(leapZ / 185, 0, 1.25);
      const zScale = 1 + zFrac * 0.36;
      const shScale = clamp(1 - zFrac * 0.52, 0.36, 1.0);
      const ang = e.angle || 0;

      // Чёткая двухслойная тень на земле + лёгкий золотой отблеск под Титаном
      ctx.save();
      ctx.rotate(-ang);
      drawSoftGlow(
        ctx,
        0,
        0,
        30 * s * shScale,
        'rgba(255, 160, 48, 0.22)',
        'rgba(255, 100, 20, 0.08)',
        'rgba(20, 8, 2, 0)'
      );
      ctx.fillStyle = 'rgba(10, 6, 4, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 29 * s * shScale, 17 * s * shScale, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(8, 4, 2, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20 * s * shScale, 11.5 * s * shScale, 0, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Подъём в мировых экранных координатах (вверх по Y) + золотые полосы скорости
      const liftY = -leapZ * 0.72;
      ctx.rotate(-ang);
      ctx.translate(0, liftY);

      // Золотые воздушные полосы скорости, стекающие вниз от тела в полёте
      const streakAlpha = clamp(zFrac * 1.15, 0.25, 0.92);
      ctx.save();
      ctx.lineCap = 'round';
      for (let k = 0; k < 7; k++) {
        const sx = ((k - 3) * 8.5 + Math.sin(time * 18 + k * 2.1) * 2.5) * s * zScale;
        const phase = (time * 6.5 + k * 0.37) % 1;
        const sy0 = (-6 + phase * 18) * s;
        const slen = (24 + (k % 3) * 14 + zFrac * 22) * s;
        const grad = ctx.createLinearGradient(sx, sy0, sx, sy0 + slen);
        grad.addColorStop(0, `rgba(255, 245, 190, ${(0.85 * streakAlpha).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(255, 168, 48, ${(0.55 * streakAlpha).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 90, 16, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = (k % 2 === 0 ? 2.4 : 1.5) * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy0);
        ctx.lineTo(sx, sy0 + slen);
        ctx.stroke();
      }
      ctx.restore();
      ctx.rotate(ang);
      ctx.scale(zScale, zScale);
    } else if (isLeapCast) {
      const cPulse = 0.72 + 0.28 * Math.sin(time * 26);
      const easeCast = easeOut(leapCastProg);
      ctx.save();
      // Сгущение золотисто-оранжевого пламени под ногами
      drawSoftGlow(
        ctx,
        0,
        0,
        (30 + 18 * easeCast) * s * (0.94 + 0.08 * cPulse),
        `rgba(255, 240, 166, ${(0.34 + 0.32 * easeCast).toFixed(3)})`,
        `rgba(255, 122, 24, ${(0.28 + 0.26 * easeCast).toFixed(3)})`,
        'rgba(180, 42, 8, 0)'
      );

      // Растрескивание земли под ногами (7 ломаных лавовых трещин)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let k = 0; k < 7; k++) {
        const baseA = k * (TAU / 7) + 0.25;
        const crackLen = (15 + 24 * easeCast) * s * (0.85 + 0.25 * ((k * 3) % 2));
        const midR = crackLen * 0.54;
        const jitterA = baseA + (k % 2 === 0 ? 0.16 : -0.16);
        const mx = Math.cos(jitterA) * midR;
        const my = Math.sin(jitterA) * midR;
        const ex = Math.cos(baseA) * crackLen;
        const ey = Math.sin(baseA) * crackLen;

        ctx.strokeStyle = `rgba(28, 10, 4, ${(0.72 + 0.22 * easeCast).toFixed(3)})`;
        ctx.lineWidth = (4.2 + 1.6 * easeCast) * s;
        ctx.beginPath();
        ctx.moveTo(Math.cos(baseA) * 5 * s, Math.sin(baseA) * 5 * s);
        ctx.lineTo(mx, my);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 136, 36, ${(0.75 + 0.25 * cPulse).toFixed(3)})`;
        ctx.lineWidth = (2.1 + 0.8 * easeCast) * s;
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 240, 175, ${(0.8 * easeCast).toFixed(3)})`;
        ctx.lineWidth = 0.9 * s;
        ctx.stroke();
      }

      // Сходящиеся огненно-золотые дуги сгущения
      const ringR = lerp(38, 21, easeCast) * s;
      ctx.rotate(time * (4.5 + leapCastProg * 6));
      for (let k = 0; k < 3; k++) {
        const a0 = k * (TAU / 3);
        ctx.strokeStyle = `rgba(255, 152, 42, ${(0.62 + 0.34 * easeCast).toFixed(3)})`;
        ctx.lineWidth = (2.6 + 1.4 * easeCast) * s;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, a0, a0 + 1.25);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 244, 184, ${(0.7 * easeCast).toFixed(3)})`;
        ctx.lineWidth = 1.15 * s;
        ctx.beginPath();
        ctx.arc(0, 0, ringR - 2.6 * s, a0 + 0.2, a0 + 1.05);
        ctx.stroke();
      }

      // Поднимающиеся огненные искры-язычки
      for (let k = 0; k < 6; k++) {
        const a = k * (TAU / 6) - time * 3.2;
        const p = (time * 3.4 + k * 0.29) % 1;
        const rr = lerp(29, 13, p) * s;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255, 232, 140, 0.9)' : 'rgba(255, 118, 28, 0.85)';
        ctx.beginPath();
        ctx.arc(px, py, (2.2 * (1 - p * 0.5)) * s, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // Приседание Титана и дрожь напряжения перед толчком
      const jitterX = Math.sin(time * 58) * 1.15 * leapCastProg * s;
      const jitterY = Math.cos(time * 64) * 1.15 * leapCastProg * s;
      ctx.translate(jitterX, jitterY);
      const crouch = 1 - 0.11 * easeCast;
      ctx.scale(crouch, 1 + 0.09 * easeCast);
    }

    // Золотая боевая аура адаптации вокруг тела (mahoAdaptBuffTimer > 0)
    if (adaptActive) {
      const aFade = clamp(adaptTimer / 0.6, 0, 1);
      const aPulse = 0.82 + 0.18 * Math.sin(time * 10);
      ctx.save();
      ctx.globalAlpha = aFade;
      drawSoftGlow(
        ctx,
        0,
        0,
        30 * s * aPulse,
        'rgba(255, 242, 168, 0.34)',
        'rgba(235, 180, 48, 0.22)',
        'rgba(180, 120, 20, 0)'
      );
      ctx.strokeStyle = `rgba(255, 224, 110, ${(0.65 * aPulse).toFixed(3)})`;
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 23 * s, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Золотистая пульсирующая аура скорости «Рёв Колеса» (mahoRoarSpeedTimer > 0)
    const roarTimer = e.mahoRoarSpeedTimer || 0;
    if (roarTimer > 0.01) {
      const rFade = clamp(roarTimer / 0.45, 0, 1);
      const rPulse = 0.78 + 0.22 * Math.sin(time * 15.5);
      ctx.save();
      ctx.globalAlpha = rFade;
      drawSoftGlow(
        ctx,
        0,
        0,
        (34 + rPulse * 5) * s,
        'rgba(255, 244, 182, 0.26)',
        'rgba(245, 198, 66, 0.16)',
        'rgba(210, 146, 24, 0)'
      );
      ctx.rotate(time * 4.2);
      ctx.strokeStyle = `rgba(255, 230, 126, ${(0.72 * rPulse).toFixed(3)})`;
      ctx.lineWidth = 2.1 * s;
      ctx.lineCap = 'round';
      const ringR = (25.5 + rPulse * 2.4) * s;
      for (let k = 0; k < 4; k++) {
        const a0 = k * (PI * 0.5) + 0.14;
        const a1 = a0 + 0.92;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, a0, a1);
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(255, 250, 210, ${(0.55 * rPulse).toFixed(3)})`;
      ctx.lineWidth = 1.15 * s;
      ctx.setLineDash([4 * s, 7 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, (29.5 + rPulse * 1.8) * s, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Чёрно-золотая боевая поясная повязка (колышется сзади)
    const sashG = ctx.createLinearGradient(-16 * s, 0, 4 * s, 0);
    sashG.addColorStop(0, '#121016');
    sashG.addColorStop(0.7, '#26212b');
    sashG.addColorStop(1, '#3b3342');
    ctx.fillStyle = sashG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -13 * s);
    ctx.quadraticCurveTo(-9 * s, -14 * s + sway * 0.4, -15.5 * s, -8.5 * s + sway);
    ctx.lineTo(-17.5 * s, sway * 0.9);
    ctx.lineTo(-15.5 * s, 8.5 * s + sway);
    ctx.quadraticCurveTo(-9 * s, 14 * s + sway * 0.4, 0, 13 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотая кайма повязки
    ctx.strokeStyle = '#d9ae3c';
    ctx.lineWidth = 1.7 * s;
    ctx.beginPath();
    ctx.moveTo(-14.2 * s, -7.6 * s + sway);
    ctx.lineTo(-16.0 * s, sway * 0.9);
    ctx.lineTo(-14.2 * s, 7.6 * s + sway);
    ctx.stroke();

    // Кинематика рук и Меча Истребления
    let swordAngle = 0.28;
    let rHandX = 11 * s;
    let rHandY = 14.5 * s;
    let lHandX = 10 * s;
    let lHandY = -14.8 * s;

    if (isLeapCast) {
      const k = easeOut(leapCastProg);
      swordAngle = lerp(0.28, 1.32, k);
      rHandX = lerp(11 * s, 4.5 * s, k);
      rHandY = lerp(14.5 * s, 18.2 * s, k);
      lHandX = lerp(10 * s, 4.2 * s, k);
      lHandY = lerp(-14.8 * s, -18.2 * s, k);
    } else if (isLeaping) {
      swordAngle = -0.35;
      rHandX = 17.5 * s;
      rHandY = 10.0 * s;
      lHandX = 16.5 * s;
      lHandY = -10.5 * s;
    } else if (isDash) {
      swordAngle = -0.05;
      rHandX = 16.5 * s;
      rHandY = 10.5 * s;
      lHandX = 4.5 * s;
      lHandY = -16 * s;
    } else if (isAttack) {
      const dir = anim.swingDir;
      if (state === 'windup') {
        const k = easeOut(anim.t);
        swordAngle = lerp(0.28, dir * 1.45, k);
        rHandX = lerp(11 * s, 5 * s, k);
        rHandY = lerp(14.5 * s, 16.5 * s, k);
      } else if (state === 'active') {
        const k = easeInOut(anim.t);
        swordAngle = lerp(dir * 1.45, -dir * 1.35, k);
        rHandX = (14.5 + Math.sin(k * PI) * 4.5) * s;
        rHandY = lerp(15 * s, 4 * s, k);
      } else {
        const k = easeOut(anim.t);
        swordAngle = lerp(-dir * 1.35, 0.28, k);
        rHandX = lerp(14 * s, 11 * s, k);
        rHandY = lerp(8 * s, 14.5 * s, k);
      }
      lHandX = 6 * s;
      lHandY = -15.5 * s;
    } else if (anim.isBlocking) {
      swordAngle = -1.15;
      rHandX = 15 * s;
      rHandY = 9 * s;
      lHandX = 14 * s;
      lHandY = -9 * s;
    } else {
      const walkSwing = Math.sin(anim.step) * 2.5 * anim.moveAmp * s;
      lHandX += walkSwing;
      rHandX -= walkSwing * 0.7;
      swordAngle = 0.28 + Math.sin(time * 2.4) * 0.06;
    }

    // Левая мускулистая рука
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.4 * s;
    ctx.beginPath();
    ctx.moveTo(1 * s, -13.5 * s);
    ctx.lineTo(lHandX, lHandY);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#fff0ee' : '#dcd6c8';
    ctx.lineWidth = 5.6 * s;
    ctx.beginPath();
    ctx.moveTo(1 * s, -13.5 * s);
    ctx.lineTo(lHandX, lHandY);
    ctx.stroke();
    // Костяной кулак
    ctx.fillStyle = hurt ? '#ffffff' : '#e8e3d8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(lHandX + 1.2 * s, lHandY, 3.6 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Правая мускулистая рука + Меч Истребления
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.6 * s;
    ctx.beginPath();
    ctx.moveTo(1 * s, 13.5 * s);
    ctx.lineTo(rHandX, rHandY);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#fff0ee' : '#dcd6c8';
    ctx.lineWidth = 5.8 * s;
    ctx.beginPath();
    ctx.moveTo(1 * s, 13.5 * s);
    ctx.lineTo(rHandX, rHandY);
    ctx.stroke();

    ctx.translate(rHandX, rHandY);
    ctx.rotate(swordAngle);
    drawSwordOfExtermination(ctx, s, hurt, time, adaptActive, pierceActive);
    ctx.restore();

    // Массивный мускулистый бело-костяной торс и широченные плечи
    const torsoG = ctx.createRadialGradient(3 * s, -2 * s, 2, 0, 0, 18.5 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#ffffff');
      torsoG.addColorStop(0.55, '#ffe0dc');
      torsoG.addColorStop(1, '#c49690');
    } else {
      torsoG.addColorStop(0, '#f5f2ea');
      torsoG.addColorStop(0.55, '#dcd6c8');
      torsoG.addColorStop(1, '#9e9585');
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.ellipse(0.8 * s, 0, (12.8 + anim.breathe * 0.4) * s, (17.2 + anim.breathe * 0.3) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Мускульные тени плеч/дельт и рельеф спины
    ctx.strokeStyle = 'rgba(46, 40, 36, 0.48)';
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.arc(1 * s, -12.2 * s, 5.2 * s, -0.5, 2.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1 * s, 12.2 * s, 5.2 * s, -2.3, 0.5);
    ctx.stroke();

    // Вытянутая бело-костяная голова с 4 крыльями по бокам вместо глаз!
    const headX = 3.5 * s;
    ctx.save();
    // 4 белых крыла по бокам головы (2 верхних крупных, 2 нижних поменьше)
    for (const side of [-1, 1]) {
      // Крупное внешнее крыло
      ctx.fillStyle = hurt ? '#ffffff' : '#f2efe6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(headX + 2.5 * s, side * 5.2 * s);
      ctx.quadraticCurveTo(headX + 5.5 * s, side * 13.5 * s, headX - 3.5 * s, side * 17.5 * s);
      ctx.quadraticCurveTo(headX - 4.5 * s, side * 11.5 * s, headX - 2.0 * s, side * 5.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Второе (нижнее) крыло чуть позади
      ctx.fillStyle = hurt ? '#f5e8e6' : '#ddd7c9';
      ctx.beginPath();
      ctx.moveTo(headX - 0.5 * s, side * 5.0 * s);
      ctx.quadraticCurveTo(headX - 1.5 * s, side * 12.5 * s, headX - 9.2 * s, side * 14.5 * s);
      ctx.quadraticCurveTo(headX - 7.5 * s, side * 9.0 * s, headX - 4.5 * s, side * 4.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Прожилка пера
      ctx.strokeStyle = 'rgba(80, 72, 64, 0.45)';
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.moveTo(headX + 1 * s, side * 6.5 * s);
      ctx.quadraticCurveTo(headX + 1.2 * s, side * 11.5 * s, headX - 2.5 * s, side * 15.2 * s);
      ctx.stroke();
    }

    // Вытянутый череп и затылочный гребень
    const skullG = ctx.createRadialGradient(headX + 2 * s, -1.5 * s, 1, headX, 0, 11 * s);
    skullG.addColorStop(0, '#faf8f2');
    skullG.addColorStop(0.65, '#dfd9cb');
    skullG.addColorStop(1, '#9c9384');
    ctx.fillStyle = skullG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(headX + 9.2 * s, 0);
    ctx.quadraticCurveTo(headX + 8.0 * s, -6.2 * s, headX - 1.5 * s, -6.6 * s);
    ctx.quadraticCurveTo(headX - 8.5 * s, -5.0 * s, headX - 13.5 * s, 0);
    ctx.quadraticCurveTo(headX - 8.5 * s, 5.0 * s, headX - 1.5 * s, 6.6 * s);
    ctx.quadraticCurveTo(headX + 8.0 * s, 6.2 * s, headX + 9.2 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Скуловой контур челюсти спереди
    ctx.strokeStyle = 'rgba(40, 34, 30, 0.55)';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.moveTo(headX + 5.8 * s, -3.5 * s);
    ctx.quadraticCurveTo(headX + 8.2 * s, 0, headX + 5.8 * s, 3.5 * s);
    ctx.stroke();
    ctx.restore();

    // КОЛЕСО ДХАРМЫ — парит за/над головой, отображает 8 шагов адаптации и корону на 8/8!
    const wheelBob = Math.sin(time * 2.8) * 1.1 * s;
    const effectiveWheelFlash = isLeapCast
      ? Math.max(wheelFlash, 0.55 + 0.45 * leapCastProg)
      : isLeaping
        ? Math.max(wheelFlash, 0.5)
        : wheelFlash;
    const wheelX = -11.5 * s + wheelBob * 0.5;
    if (isLeapCast || isLeaping) {
      const wfPulse = 0.78 + 0.22 * Math.sin(time * 24);
      const wfPower = isLeapCast ? 0.45 + 0.55 * leapCastProg : 0.75;
      ctx.save();
      drawSoftGlow(
        ctx,
        wheelX,
        0,
        (22 + 12 * wfPower) * s * wfPulse,
        `rgba(255, 250, 204, ${(0.58 * wfPower).toFixed(3)})`,
        `rgba(255, 164, 38, ${(0.34 * wfPower).toFixed(3)})`,
        'rgba(255, 90, 16, 0)'
      );
      ctx.translate(wheelX, 0);
      ctx.rotate(time * 3.8);
      ctx.strokeStyle = `rgba(255, 242, 168, ${(0.78 * wfPower * wfPulse).toFixed(3)})`;
      ctx.lineWidth = 1.8 * s;
      ctx.lineCap = 'round';
      for (let k = 0; k < 8; k++) {
        const a = k * (TAU / 8);
        const r0 = 11.5 * s;
        const r1 = (17.5 + (k % 2) * 5.5) * s * (0.85 + 0.25 * wfPower);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawDharmaWheel(ctx, wheelX, 0, 11.4 * s, wheelRot, s, effectiveWheelFlash, adaptActive, adaptStacks, time);

    drawVoidSlowAura(ctx, e, s, time);
    if (state === 'drinking') drawBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // ГЛАВНЫЕ ТОЧКИ ВХОДА ДЛЯ БОЙЦОВ (drawModel / drawDead)
  // =========================================================================
  function drawModel(ctx, e, opts) {
    if (!handles(e)) return;
    if (window.JjkPack2Renderer && window.JjkPack2Renderer.handles(e)) {
      window.JjkPack2Renderer.drawModel(ctx, e, opts);
      return;
    }
    if (window.JjkPack3Renderer && window.JjkPack3Renderer.handles(e)) {
      window.JjkPack3Renderer.drawModel(ctx, e, opts);
      return;
    }
    if (window.JjkPack4Renderer && window.JjkPack4Renderer.handles(e)) {
      window.JjkPack4Renderer.drawModel(ctx, e, opts);
      return;
    }
    const anim = getAnim(e, opts);
    if (e.heroClass === 'gojo') drawGojo(ctx, e, opts, anim);
    else if (e.heroClass === 'sukuna') drawSukuna(ctx, e, opts, anim);
    else if (e.heroClass === 'mahoraga') drawMahoraga(ctx, e, opts, anim);
  }

  function drawDead(ctx, e, opts) {
    if (!handles(e)) return;
    if (window.JjkPack2Renderer && window.JjkPack2Renderer.handles(e)) {
      window.JjkPack2Renderer.drawDead(ctx, e, opts);
      return;
    }
    if (window.JjkPack3Renderer && window.JjkPack3Renderer.handles(e)) {
      window.JjkPack3Renderer.drawDead(ctx, e, opts);
      return;
    }
    if (window.JjkPack4Renderer && window.JjkPack4Renderer.handles(e)) {
      window.JjkPack4Renderer.drawDead(ctx, e, opts);
      return;
    }
    const s = ((opts && opts.bodyScale) || 1.0) * (e.heroClass === 'mahoraga' ? 1.14 : 1.0);
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.55);

    // Тёмная лужа под поверженным героем
    const pool = ctx.createRadialGradient(0, 2, 4, 0, 2, 27 * s);
    if (e.heroClass === 'gojo') {
      pool.addColorStop(0, 'rgba(38, 16, 36, 0.62)');
      pool.addColorStop(0.65, 'rgba(14, 10, 22, 0.36)');
    } else if (e.heroClass === 'sukuna') {
      pool.addColorStop(0, 'rgba(84, 10, 20, 0.66)');
      pool.addColorStop(0.65, 'rgba(30, 6, 10, 0.36)');
    } else {
      pool.addColorStop(0, 'rgba(42, 36, 26, 0.58)');
      pool.addColorStop(0.65, 'rgba(18, 16, 14, 0.32)');
    }
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(0, 3 * s, 28 * s, 17 * s, 0, 0, TAU);
    ctx.fill();

    if (e.heroClass === 'gojo') {
      ctx.fillStyle = '#121828';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-2 * s, 0, 18 * s, 11 * s, 0.1, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Голова с белыми волосами и повязкой
      ctx.fillStyle = '#d4e4f4';
      ctx.beginPath();
      ctx.arc(14 * s, 1 * s, 7.6 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090b10';
      ctx.fillRect(15 * s, -4.5 * s, 4.5 * s, 10.5 * s);
    } else if (e.heroClass === 'sukuna') {
      ctx.fillStyle = '#cfc5b4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-2 * s, 0, 19 * s, 11.5 * s, 0.12, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#8a1426';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, -4 * s);
      ctx.lineTo(10 * s, 4 * s);
      ctx.stroke();

      // Розовые волосы
      ctx.fillStyle = '#c45a70';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(14 * s, 1 * s, 7.6 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else {
      // Поверженный Махорага + потухшее Колесо Дхармы рядом
      ctx.fillStyle = '#c4bdb0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-2 * s, 0, 21 * s, 13 * s, 0.08, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1b181f';
      ctx.fillRect(-10 * s, -11 * s, 6 * s, 22 * s);

      ctx.fillStyle = '#dad4c6';
      ctx.beginPath();
      ctx.ellipse(15 * s, 1 * s, 9 * s, 6.2 * s, 0.1, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = 0.65;
      drawDharmaWheel(ctx, -18 * s, -12 * s, 8.8 * s, e.mahoWheelRot || 0, s * 0.85, 0, false);
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // 4. ЭФФЕКТЫ МИРА (ТЕРРИТОРИИ ПОД БОЙЦАМИ)
  // =========================================================================
  function drawVoidDomain(ctx, dom, gameTime) {
    const maxDur = Math.max(0.1, dom.maxDuration || 3.5);
    const fadeOut = clamp((dom.timer || 0) / 0.45, 0, 1);
    const openIn = easeOut(clamp((maxDur - (dom.timer || 0)) / 0.34, 0, 1));
    const pulse = 0.86 + 0.14 * Math.sin(gameTime * 5.2);

    // ПОЛНОЭКРАННАЯ «БЕЗГРАНИЧНАЯ ПУСТОТА» ГОДЖО (dom.fullMap === true)
    if (dom.fullMap) {
      const targetR = Math.max(1200, dom.radius || 2200);
      const r = targetR * (0.12 + 0.88 * openIn);

      ctx.save();
      ctx.translate(dom.x, dom.y);
      ctx.globalAlpha = fadeOut;

      // 1. Глубокий космический градиент на всю арену (прозрачность подобрана для 100% читаемости бойцов)
      const bg = ctx.createRadialGradient(0, 0, 28, 0, 0, r);
      bg.addColorStop(0, 'rgba(4, 8, 26, 0.58)');
      bg.addColorStop(0.2, 'rgba(8, 16, 46, 0.52)');
      bg.addColorStop(0.55, 'rgba(14, 24, 64, 0.46)');
      bg.addColorStop(0.86, 'rgba(26, 36, 86, 0.40)');
      bg.addColorStop(1, 'rgba(56, 178, 255, 0.18)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();

      // Клип по расширяющемуся фронту Пустоты
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.clip();

      // 2. Тонкие световые нити-потоки информации, сходящиеся к сингулярности в точке каста Годжо
      ctx.save();
      ctx.rotate(gameTime * 0.08);
      const streamCount = 26;
      for (let i = 0; i < streamCount; i++) {
        const a = (TAU / streamCount) * i + Math.sin(i * 1.7) * 0.04;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const perpX = -sinA;
        const perpY = cosA;
        const bend = Math.sin(gameTime * 0.7 + i * 2.1) * (36 + (i % 3) * 24);
        const startDist = 48;
        const endDist = r * 0.98;

        ctx.strokeStyle =
          i % 4 === 0
            ? 'rgba(220, 250, 255, 0.22)'
            : i % 3 === 0
              ? 'rgba(156, 128, 255, 0.18)'
              : 'rgba(92, 212, 255, 0.19)';
        ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.15;
        ctx.setLineDash([42 + (i % 4) * 18, 34 + (i % 3) * 16]);
        ctx.lineDashOffset = gameTime * (150 + (i % 5) * 32);
        ctx.beginPath();
        ctx.moveTo(cosA * startDist, sinA * startDist);
        ctx.quadraticCurveTo(
          cosA * (endDist * 0.45) + perpX * bend,
          sinA * (endDist * 0.45) + perpY * bend,
          cosA * endDist,
          sinA * endDist
        );
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      // 3. Россыпь мерцающих звёзд равномерно по всей площади арены
      const starCount = 96;
      for (let i = 0; i < starCount; i++) {
        const ang = i * 2.399963 + gameTime * (0.018 + (i % 3) * 0.01);
        const distF = 0.05 + 0.93 * Math.sqrt((i + 0.5) / starCount);
        const sx = Math.cos(ang) * targetR * distF;
        const sy = Math.sin(ang) * targetR * distF;
        if (sx * sx + sy * sy > r * r) continue;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(gameTime * (2.0 + (i % 5) * 0.55) + i * 1.3));
        const sz = 1.1 + (i % 3) * 0.75;
        ctx.fillStyle =
          i % 5 === 0
            ? `rgba(186, 152, 255, ${(0.82 * tw).toFixed(3)})`
            : i % 3 === 0
              ? `rgba(116, 228, 255, ${(0.88 * tw).toFixed(3)})`
              : `rgba(240, 252, 255, ${(0.86 * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sz, 0, TAU);
        ctx.fill();

        // Тонкий звёздный крестик на самых ярких звёздах
        if (i % 9 === 0 && tw > 0.68) {
          ctx.strokeStyle = `rgba(220, 250, 255, ${(0.48 * tw).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy);
          ctx.lineTo(sx + 5, sy);
          ctx.moveTo(sx, sy - 5);
          ctx.lineTo(sx, sy + 5);
          ctx.stroke();
        }
      }

      // 4. Мягкие пульсирующие кольца бесконечности вокруг сингулярности
      const ringRadii = [110, 230, 390, 600, 880, 1220];
      for (let i = 0; i < ringRadii.length; i++) {
        const rr = ringRadii[i] * (0.98 + 0.025 * Math.sin(gameTime * 3.4 - i * 0.9));
        if (rr > r) continue;
        ctx.strokeStyle =
          i === 0
            ? `rgba(210, 248, 255, ${(0.42 * pulse).toFixed(3)})`
            : i % 2 === 1
              ? 'rgba(104, 214, 255, 0.22)'
              : 'rgba(154, 122, 255, 0.18)';
        ctx.lineWidth = i === 0 ? 2.2 : 1.35;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, TAU);
        ctx.stroke();

        // Вращающаяся пунктирная дуга потока информации
        if (i > 0 && i <= 3) {
          ctx.save();
          ctx.rotate(gameTime * (i % 2 === 0 ? -0.25 : 0.32) + i);
          ctx.strokeStyle = 'rgba(180, 240, 255, 0.22)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([28, 42]);
          ctx.beginPath();
          ctx.arc(0, 0, rr + 6, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // 5. Сияющая чёрно-лазурная сингулярность (горизонт событий) в точке каста Годжо
      const singR = 46 * (0.95 + 0.05 * pulse);
      drawSoftGlow(
        ctx,
        0,
        0,
        singR * 3.8,
        'rgba(180, 245, 255, 0.45)',
        'rgba(76, 198, 255, 0.22)',
        'rgba(18, 42, 120, 0)'
      );

      // Чёрное ядро сингулярности
      const holeG = ctx.createRadialGradient(0, 0, 4, 0, 0, singR);
      holeG.addColorStop(0, 'rgba(3, 5, 14, 0.94)');
      holeG.addColorStop(0.72, 'rgba(6, 12, 32, 0.88)');
      holeG.addColorStop(0.92, 'rgba(92, 218, 255, 0.72)');
      holeG.addColorStop(1, 'rgba(230, 252, 255, 0)');
      ctx.fillStyle = holeG;
      ctx.beginPath();
      ctx.arc(0, 0, singR, 0, TAU);
      ctx.fill();

      // Ослепительный фотонный обод горизонта событий
      ctx.strokeStyle = `rgba(224, 252, 255, ${(0.88 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, singR * 0.86, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(104, 216, 255, 0.65)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, singR * 1.12, 0, TAU);
      ctx.stroke();

      // Тонкий светящийся символ бесконечности (∞) вокруг горизонта событий
      ctx.save();
      ctx.rotate(Math.sin(gameTime * 0.9) * 0.08);
      ctx.strokeStyle = `rgba(215, 248, 255, ${(0.34 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(36, -34, 86, -34, 86, 0);
      ctx.bezierCurveTo(86, 34, 36, 34, 0, 0);
      ctx.bezierCurveTo(-36, -34, -86, -34, -86, 0);
      ctx.bezierCurveTo(-86, 34, -36, 34, 0, 0);
      ctx.stroke();
      ctx.restore();

      ctx.restore(); // выход из клипа

      // Волна раскрытия Территории на фронте расширения
      if (openIn < 0.995) {
        const waveAlpha = clamp((1 - openIn) * 2.2, 0, 1);
        ctx.strokeStyle = `rgba(145, 236, 255, ${(0.85 * waveAlpha).toFixed(3)})`;
        ctx.lineWidth = 5.0;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = `rgba(240, 252, 255, ${(0.95 * waveAlpha).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();
      }

      ctx.restore();
      return;
    }

    // Фоллбэк: локальный купол Безграничной Пустоты (если fullMap === false)
    const r = (dom.radius || 215) * (0.25 + 0.75 * openIn);

    ctx.save();
    ctx.translate(dom.x, dom.y);
    ctx.globalAlpha = fadeOut;

    // Глубокий тёмно-космический купол
    const bg = ctx.createRadialGradient(0, 0, r * 0.06, 0, 0, r);
    bg.addColorStop(0, 'rgba(6, 10, 28, 0.78)');
    bg.addColorStop(0.45, 'rgba(10, 18, 48, 0.64)');
    bg.addColorStop(0.82, 'rgba(26, 48, 104, 0.44)');
    bg.addColorStop(0.95, 'rgba(82, 198, 255, 0.28)');
    bg.addColorStop(1, 'rgba(76, 201, 255, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();

    // Клип по кругу территории для звёзд и лучей
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.99, 0, TAU);
    ctx.clip();

    // Голубо-фиолетовые лучи искажения из горизонта событий
    ctx.save();
    ctx.rotate(gameTime * 0.22);
    for (let i = 0; i < 12; i++) {
      const a = (TAU / 12) * i;
      const rayG = ctx.createLinearGradient(0, 0, Math.cos(a) * r, Math.sin(a) * r);
      rayG.addColorStop(0, 'rgba(180, 240, 255, 0.18)');
      rayG.addColorStop(0.55, i % 2 === 0 ? 'rgba(90, 200, 255, 0.08)' : 'rgba(155, 110, 255, 0.08)');
      rayG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rayG;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, a - 0.08, a + 0.08);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Детерминированное звёздное поле внутри Пустоты
    for (let i = 0; i < 42; i++) {
      const ang = i * 2.39996 + gameTime * (0.04 + (i % 3) * 0.02);
      const distF = 0.14 + ((i * 37) % 83) / 100;
      const sx = Math.cos(ang) * r * distF;
      const sy = Math.sin(ang) * r * distF;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(gameTime * (2.2 + (i % 5) * 0.6) + i));
      const sz = 1.0 + (i % 3) * 0.7;
      ctx.fillStyle =
        i % 5 === 0
          ? `rgba(186, 150, 255, ${(0.85 * tw).toFixed(3)})`
          : i % 3 === 0
            ? `rgba(122, 230, 255, ${(0.9 * tw).toFixed(3)})`
            : `rgba(240, 250, 255, ${(0.85 * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sz, 0, TAU);
      ctx.fill();
    }

    // Концентрические световые кольца — горизонты событий
    const rings = [0.22, 0.46, 0.72];
    for (let i = 0; i < rings.length; i++) {
      const rr = r * rings[i];
      ctx.strokeStyle =
        i === 0
          ? `rgba(215, 248, 255, ${(0.48 * pulse).toFixed(3)})`
          : i === 1
            ? 'rgba(110, 215, 255, 0.28)'
            : 'rgba(154, 120, 255, 0.24)';
      ctx.lineWidth = i === 0 ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.stroke();
    }

    // Сияющее центральное ядро Пустоты (белый горизонт событий)
    drawSoftGlow(
      ctx,
      0,
      0,
      r * 0.24,
      'rgba(220, 250, 255, 0.42)',
      'rgba(96, 195, 255, 0.18)',
      'rgba(20, 40, 120, 0)'
    );
    ctx.restore();

    // Чёткая светящаяся граница radius
    ctx.strokeStyle = 'rgba(10, 18, 42, 0.82)';
    ctx.lineWidth = 6.0;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(110, 224, 255, ${(0.82 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(235, 252, 255, 0.9)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, r - 1.2, 0, TAU);
    ctx.stroke();

    ctx.restore();
  }

  function drawShrineDomain(ctx, dom, gameTime) {
    const maxDur = Math.max(0.1, dom.maxDuration || 4.5);
    const fadeOut = clamp((dom.timer || 0) / 0.45, 0, 1);
    const openIn = easeOut(clamp((maxDur - (dom.timer || 0)) / 0.3, 0, 1));
    const isFullMap = !!dom.fullMap;
    const W = typeof WORLD_W !== 'undefined' ? WORLD_W : 1152;
    const H = typeof WORLD_H !== 'undefined' ? WORLD_H : 720;
    const tile = typeof TILE !== 'undefined' ? TILE : 36;
    const r = (dom.radius || 320) * (0.22 + 0.78 * openIn);
    const pulse = 0.84 + 0.16 * Math.sin(gameTime * 6.8);

    ctx.save();
    ctx.translate(dom.x, dom.y);
    ctx.globalAlpha = fadeOut;

    if (isFullMap) {
      // Полнокартовая «Зловещая Святыня» после победы в Битве Территорий
      const fullR = Math.hypot(W, H);
      const refDist = fullR * 0.52;
      const innerZoneR = refDist * 0.32;
      const midZoneR = refDist * 0.68;

      const bgFull = ctx.createRadialGradient(0, 0, 24, 0, 0, fullR * 0.92);
      bgFull.addColorStop(0, 'rgba(92, 8, 22, 0.56)');
      bgFull.addColorStop(0.32, 'rgba(54, 6, 16, 0.44)');
      bgFull.addColorStop(0.68, 'rgba(32, 4, 11, 0.36)');
      bgFull.addColorStop(1, 'rgba(18, 3, 8, 0.32)');
      ctx.fillStyle = bgFull;
      ctx.fillRect(-dom.x, -dom.y, W, H);

      // Внутренняя алая зона «чаще» (refDist * 0.32)
      const innerGlow = ctx.createRadialGradient(0, 0, 16, 0, 0, innerZoneR);
      innerGlow.addColorStop(0, 'rgba(255, 36, 66, 0.16)');
      innerGlow.addColorStop(0.75, 'rgba(220, 24, 54, 0.08)');
      innerGlow.addColorStop(1, 'rgba(255, 36, 66, 0)');
      ctx.fillStyle = innerGlow;
      ctx.beginPath();
      ctx.arc(0, 0, innerZoneR, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 46, 76, ${(0.44 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, innerZoneR, 0, TAU);
      ctx.stroke();

      ctx.save();
      ctx.rotate(gameTime * 0.24);
      ctx.strokeStyle = `rgba(255, 132, 150, ${(0.34 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, innerZoneR - 5, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Средняя зона интенсивности (refDist * 0.68)
      ctx.strokeStyle = `rgba(255, 86, 112, ${(0.30 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, midZoneR, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      // Вращающееся руническое кольцо вокруг Святилища на средней границе
      ctx.save();
      ctx.rotate(-gameTime * 0.18);
      const runeCount = 28;
      const runeR = innerZoneR + 10;
      const gSz = 6.5;
      ctx.strokeStyle = `rgba(255, 118, 138, ${(0.45 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < runeCount; i++) {
        const a = (TAU / runeCount) * i;
        ctx.save();
        ctx.translate(Math.cos(a) * runeR, Math.sin(a) * runeR);
        ctx.rotate(a + PI * 0.5);
        ctx.beginPath();
        if (i % 2 === 0) {
          ctx.moveTo(0, -gSz);
          ctx.lineTo(0, gSz);
          ctx.moveTo(-gSz * 0.55, 0);
          ctx.lineTo(gSz * 0.55, 0);
        } else {
          ctx.moveTo(0, -gSz * 0.8);
          ctx.lineTo(gSz * 0.5, 0);
          ctx.lineTo(0, gSz * 0.8);
          ctx.lineTo(-gSz * 0.5, 0);
          ctx.closePath();
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else {
      // 1. Мрачный багрово-чёрный ритуальный круг (поддерживает гигантский радиус ~588px без потери читаемости)
      const bg = ctx.createRadialGradient(0, 0, r * 0.06, 0, 0, r);
      bg.addColorStop(0, 'rgba(72, 6, 16, 0.56)');
      bg.addColorStop(0.45, 'rgba(34, 4, 10, 0.44)');
      bg.addColorStop(0.8, 'rgba(98, 10, 24, 0.34)');
      bg.addColorStop(0.94, 'rgba(220, 24, 54, 0.30)');
      bg.addColorStop(1, 'rgba(255, 36, 66, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();

      // Насыщенный багровый ореол по границе купола
      const rimHalo = ctx.createRadialGradient(0, 0, Math.max(1, r * 0.86), 0, 0, r * 1.05);
      rimHalo.addColorStop(0, 'rgba(255, 24, 52, 0)');
      rimHalo.addColorStop(0.62, `rgba(255, 30, 62, ${(0.28 * pulse).toFixed(3)})`);
      rimHalo.addColorStop(0.85, `rgba(180, 12, 34, ${(0.22 * pulse).toFixed(3)})`);
      rimHalo.addColorStop(1, 'rgba(120, 6, 18, 0)');
      ctx.fillStyle = rimHalo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.05, 0, TAU);
      ctx.fill();

      // Внутренние ритуальные кольца и вращающееся руническое кольцо у границы
      ctx.strokeStyle = 'rgba(255, 48, 76, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 48, 76, 0.28)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, TAU);
      ctx.stroke();

      ctx.save();
      ctx.rotate(-gameTime * 0.28);
      ctx.strokeStyle = 'rgba(255, 62, 88, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      // Руническое кольцо по периметру купола (количество глифов масштабируется от radius)
      const runeCount = Math.round(clamp(r / 24, 16, 36));
      const runeR = r * 0.94;
      const gSz = clamp(r * 0.017, 5.5, 9.5);
      ctx.strokeStyle = `rgba(255, 118, 138, ${(0.56 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < runeCount; i++) {
        const a = (TAU / runeCount) * i;
        ctx.save();
        ctx.translate(Math.cos(a) * runeR, Math.sin(a) * runeR);
        ctx.rotate(a + PI * 0.5);
        ctx.beginPath();
        if (i % 3 === 0) {
          ctx.moveTo(0, -gSz);
          ctx.lineTo(0, gSz);
          ctx.moveTo(-gSz * 0.6, -gSz * 0.35);
          ctx.lineTo(gSz * 0.6, -gSz * 0.35);
          ctx.moveTo(-gSz * 0.45, gSz * 0.35);
          ctx.lineTo(gSz * 0.45, gSz * 0.35);
        } else if (i % 3 === 1) {
          ctx.moveTo(0, -gSz);
          ctx.lineTo(gSz * 0.55, 0);
          ctx.lineTo(0, gSz);
          ctx.lineTo(-gSz * 0.55, 0);
          ctx.closePath();
        } else {
          ctx.moveTo(-gSz * 0.55, -gSz * 0.7);
          ctx.lineTo(gSz * 0.55, 0);
          ctx.lineTo(-gSz * 0.55, gSz * 0.7);
          ctx.moveTo(gSz * 0.2, -gSz * 0.7);
          ctx.lineTo(gSz * 0.2, gSz * 0.7);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 2. Динамичные белые и алые вспышки-разрезы по всей площади зоны (масштабируемые от dom.radius или всей карты)
    const slashSpread = isFullMap ? Math.hypot(W, H) * 0.58 : r;
    const slashCount = isFullMap ? 26 : Math.round(clamp(r / 30, 10, 22));
    for (let i = 0; i < slashCount; i++) {
      const period = 0.34 + (i % 5) * 0.09;
      const phase = ((gameTime + i * 0.273) % period) / period;
      if (phase > 0.68) continue;
      const cycleIdx = Math.floor((gameTime + i * 0.273) / period);
      const seed = cycleIdx * 131 + i * 37;
      const angPos = (seed * 2.39996) % TAU;
      const distF = 0.12 + 0.84 * Math.sqrt(((seed * 17) % 100) / 100);
      const sx = Math.cos(angPos) * slashSpread * distF;
      const sy = Math.sin(angPos) * slashSpread * distF;
      const slAngle = ((seed * 53) % 314) / 100;
      const slAlpha = Math.sin((phase / 0.68) * PI);
      const slHalf = clamp(slashSpread * (0.055 + (i % 3) * 0.022), 22, 54);
      const isCrimson = i % 2 === 0;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(slAngle);
      ctx.globalAlpha = fadeOut * slAlpha * 0.85;

      // Тёмно-багровая подложка вспышки-разреза
      ctx.fillStyle = isCrimson ? 'rgba(255, 30, 62, 0.78)' : 'rgba(255, 110, 130, 0.62)';
      ctx.beginPath();
      ctx.moveTo(-slHalf, 0);
      ctx.quadraticCurveTo(0, -4.6 * slAlpha - 1.0, slHalf, 0);
      ctx.quadraticCurveTo(0, 4.6 * slAlpha + 1.0, -slHalf, 0);
      ctx.closePath();
      ctx.fill();

      // Ослепительно-белое лезвие реза
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-slHalf * 0.82, 0);
      ctx.quadraticCurveTo(0, -1.7 * slAlpha - 0.35, slHalf * 0.82, 0);
      ctx.quadraticCurveTo(0, 1.7 * slAlpha + 0.35, -slHalf * 0.82, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. TOP-DOWN СИЛУЭТ ДЕМОНИЧЕСКОГО СВЯТИЛИЩА В ЦЕНТРЕ (ступенчатый алтарь, черепа, рогатая кровля с тёмным контуром)
    const shScale = isFullMap ? 1.24 : clamp(r / 310, 0.72, 1.52);
    ctx.save();
    ctx.scale(shScale, shScale);

    // Адское багровое свечение под Святилищем
    drawSoftGlow(ctx, 0, 0, 78, 'rgba(255, 36, 66, 0.48)', 'rgba(140, 10, 26, 0.25)', 'rgba(40, 2, 8, 0)');

    // Нижняя ступенька обсидианового фундамента
    ctx.fillStyle = '#12080c';
    ctx.strokeStyle = '#070305';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (TAU / 8) * i + PI / 8;
      const px = Math.cos(a) * 52;
      const py = Math.sin(a) * 42;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Верхняя площадка алтаря с багровым кантом
    ctx.fillStyle = '#1d0d12';
    ctx.strokeStyle = '#7a1022';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (TAU / 8) * i + PI / 8;
      const px = Math.cos(a) * 41;
      const py = Math.sin(a) * 33;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 8 костяных черепов по периметру основания Святилища
    for (let i = 0; i < 8; i++) {
      const a = (TAU / 8) * i;
      const sx = Math.cos(a) * 37;
      const sy = Math.sin(a) * 29;
      ctx.fillStyle = '#dcd3c4';
      ctx.strokeStyle = '#0e0608';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.8, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Светящиеся алые глазницы
      ctx.fillStyle = '#ff2442';
      ctx.beginPath();
      ctx.arc(sx - 1.6, sy - 0.5, 1.05, 0, TAU);
      ctx.arc(sx + 1.6, sy - 0.5, 1.05, 0, TAU);
      ctx.fill();
    }

    // Демонические костяные рога, выступающие из-под кровли Святилища
    ctx.fillStyle = '#cfc4b2';
    ctx.strokeStyle = '#0a0406';
    ctx.lineWidth = 1.8;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * 32, sy * 16);
        ctx.quadraticCurveTo(sx * 52, sy * 20, sx * 60, sy * 34);
        ctx.quadraticCurveTo(sx * 42, sy * 28, sx * 26, sy * 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Выразительная багровая изогнутая кровля Святилища (пагода с острыми скатами и тёмным контуром)
    const roofG = ctx.createLinearGradient(-52, -28, 52, 28);
    roofG.addColorStop(0, '#420610');
    roofG.addColorStop(0.5, '#a8142b');
    roofG.addColorStop(1, '#36050d');
    ctx.fillStyle = roofG;
    ctx.strokeStyle = '#090305';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-54, -27);
    ctx.quadraticCurveTo(0, -14, 54, -27);
    ctx.quadraticCurveTo(35, 0, 54, 27);
    ctx.quadraticCurveTo(0, 14, -54, 27);
    ctx.quadraticCurveTo(-35, 0, -54, -27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Верхний конёк крыши и багровые рёбра черепицы
    ctx.strokeStyle = '#ff3858';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(40, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(20, 4, 8, 0.65)';
    ctx.lineWidth = 1.3;
    for (const rx of [-28, -14, 14, 28]) {
      ctx.beginPath();
      ctx.moveTo(rx, -18);
      ctx.lineTo(rx, 18);
      ctx.stroke();
    }

    // Зловещий алтарный зев в центре кровли с пульсирующим алым ядром
    ctx.fillStyle = '#140408';
    ctx.strokeStyle = '#ff2442';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 9, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 78, 102, ${(0.75 + 0.25 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 3.6, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 4. Пульсирующая кровавая граница (рамка всей арены при fullMap или круг radius)
    if (isFullMap) {
      ctx.strokeStyle = 'rgba(18, 4, 8, 0.84)';
      ctx.lineWidth = 7.5;
      ctx.strokeRect(tile - dom.x, tile - dom.y, W - tile * 2, H - tile * 2);

      ctx.strokeStyle = `rgba(255, 36, 66, ${(0.84 * pulse).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.strokeRect(tile - dom.x, tile - dom.y, W - tile * 2, H - tile * 2);
    } else {
      ctx.strokeStyle = 'rgba(18, 4, 8, 0.88)';
      ctx.lineWidth = 7.0;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 36, 66, ${(0.88 * pulse).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 200, 210, 0.84)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1.5, 0, TAU);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Обрезка полуплоскости строго по живой линии разлома clash.divider (keepSign: -1 для d1, +1 для d2)
  function clipDomainByDivider(ctx, div, keepSign) {
    const nx = div.nx * keepSign;
    const ny = div.ny * keepSign;
    const tx = div.tx;
    const ty = div.ty;
    const span = Math.max(
      typeof WORLD_W !== 'undefined' ? WORLD_W : 1728,
      typeof WORLD_H !== 'undefined' ? WORLD_H : 1152
    ) * 3.0;
    ctx.beginPath();
    ctx.moveTo(div.mx - tx * span, div.my - ty * span);
    ctx.lineTo(div.mx + tx * span, div.my + ty * span);
    ctx.lineTo(div.mx + tx * span + nx * span, div.my + ty * span + ny * span);
    ctx.lineTo(div.mx - tx * span + nx * span, div.my - ty * span + ny * span);
    ctx.closePath();
    ctx.clip();
  }

  // Обрезка полуплоскости: оставляет точки ближе к (domX, domY), чем к (otherX, otherY)
  function clipDomainHalfPlane(ctx, domX, domY, otherX, otherY) {
    const mx = (domX + otherX) * 0.5;
    const my = (domY + otherY) * 0.5;
    let dx = domX - otherX;
    let dy = domY - otherY;
    let len = Math.hypot(dx, dy);
    if (len < 1) {
      dx = 1;
      dy = 0;
      len = 1;
    }
    const nx = dx / len;
    const ny = dy / len;
    const tx = -ny;
    const ty = nx;
    const span = Math.max(
      typeof WORLD_W !== 'undefined' ? WORLD_W : 1728,
      typeof WORLD_H !== 'undefined' ? WORLD_H : 1152
    ) * 3.0;
    ctx.beginPath();
    ctx.moveTo(mx - tx * span, my - ty * span);
    ctx.lineTo(mx + tx * span, my + ty * span);
    ctx.lineTo(mx + tx * span + nx * span, my + ty * span + ny * span);
    ctx.lineTo(mx - tx * span + nx * span, my - ty * span + ny * span);
    ctx.closePath();
    ctx.clip();
  }

  function drawSingleDomain(ctx, dom, t) {
    if (dom.kind === 'void') drawVoidDomain(ctx, dom, t);
    else if (dom.kind === 'shrine') drawShrineDomain(ctx, dom, t);
    else if (dom.kind === 'itadori_domain' && window.JjkPack2Renderer && window.JjkPack2Renderer.drawDomain) {
      window.JjkPack2Renderer.drawDomain(ctx, dom, t);
    } else if (dom.kind === 'mahito_domain' || dom.kind === 'hakari_domain') {
      if (window.JjkPack3Renderer && window.JjkPack3Renderer.drawDomain) {
        window.JjkPack3Renderer.drawDomain(ctx, dom, t);
      } else if (typeof drawJjkPack3DomainFallback === 'function') {
        drawJjkPack3DomainFallback(ctx, dom, t);
      }
    } else if (dom.kind === 'yuta_domain' || dom.kind === 'geto_domain') {
      if (window.JjkPack4Renderer && window.JjkPack4Renderer.drawDomain) {
        window.JjkPack4Renderer.drawDomain(ctx, dom, t);
      } else if (typeof drawJjkPack4DomainFallback === 'function') {
        drawJjkPack4DomainFallback(ctx, dom, t);
      }
    }
  }

  function drawMahoragaSuperWorldEffects(ctx, t) {
    if (typeof jjkSuperEffects === 'undefined' || !Array.isArray(jjkSuperEffects)) return;
    for (let i = 0; i < jjkSuperEffects.length; i++) {
      const fx = jjkSuperEffects[i];
      if (!fx || (fx.timer || 0) <= 0) continue;

      if (fx.kind === 'mahoraga_fire_crack') {
        const pts =
          Array.isArray(fx.points) && fx.points.length >= 2
            ? fx.points
            : [
                { x: fx.x, y: fx.y },
                { x: fx.x2 || fx.x, y: fx.y2 || fx.y }
              ];
        const hw = fx.halfWidth || 24;
        const maxT = Math.max(0.1, fx.maxTimer || 10.0);
        const fade = clamp(fx.timer / 1.5, 0, 1);
        const appear = clamp((maxT - fx.timer) / 0.22, 0, 1);
        const alpha = fade * (0.35 + 0.65 * easeOut(appear));
        const pulse = 0.8 + 0.2 * Math.sin(t * 9.5 + i * 1.7);
        const magmaWave = 0.5 + 0.5 * Math.sin(t * 14.0 + i * 2.3);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = alpha;

        const traceCrackPath = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        };

        // 1. Широкий полупрозрачный оранжевый ореол жара (#ff5a00)
        ctx.strokeStyle = `rgba(255, 90, 0, ${(0.22 * pulse).toFixed(3)})`;
        ctx.lineWidth = hw * 2.15;
        traceCrackPath();
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 90, 0, ${(0.34 * pulse).toFixed(3)})`;
        ctx.lineWidth = hw * 1.35;
        ctx.stroke();

        // 2. Тёмная обугленная кайма по краям разлома
        ctx.strokeStyle = 'rgba(24, 9, 4, 0.88)';
        ctx.lineWidth = hw * 0.96;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(54, 18, 7, 0.82)';
        ctx.lineWidth = hw * 0.72;
        ctx.stroke();

        // 3. Мелкие боковые микро-трещинки вдоль каждого сегмента
        for (let k = 0; k < pts.length - 1; k++) {
          const p0 = pts[k];
          const p1 = pts[k + 1];
          const dx = p1.x - p0.x;
          const dy = p1.y - p0.y;
          const segLen = Math.hypot(dx, dy);
          if (segLen < 12) continue;
          const nx = -dy / segLen;
          const ny = dx / segLen;
          const ux = dx / segLen;
          const uy = dy / segLen;
          const branchCount = Math.min(3, Math.max(1, Math.floor(segLen / 55)));
          for (let b = 0; b < branchCount; b++) {
            const frac = (b + 0.5) / branchCount;
            const side = (k + b + i) % 2 === 0 ? 1 : -1;
            const bx = p0.x + dx * frac;
            const by = p0.y + dy * frac;
            const blen = 12 + ((k * 7 + b * 11 + i * 5) % 13);
            const midX = bx + (nx * side * 0.7 + ux * 0.35) * blen * 0.55;
            const midY = by + (ny * side * 0.7 + uy * 0.35) * blen * 0.55;
            const tipX = bx + (nx * side * 0.95 + ux * 0.45) * blen;
            const tipY = by + (ny * side * 0.95 + uy * 0.45) * blen;

            ctx.strokeStyle = 'rgba(26, 9, 4, 0.85)';
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(midX, midY);
            ctx.lineTo(tipX, tipY);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 158, 44, ${(0.72 * pulse).toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        }

        // 4. Пульсирующая живая магмовая сердцевина (#ff9e2c -> #fff0a6)
        ctx.strokeStyle = `rgba(255, 120, 22, ${(0.92 * pulse).toFixed(3)})`;
        ctx.lineWidth = 11.0 + magmaWave * 2.2;
        traceCrackPath();
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 158, 44, ${(0.95 * (0.85 + 0.15 * magmaWave)).toFixed(3)})`;
        ctx.lineWidth = 6.8 + magmaWave * 1.4;
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 240, 166, ${(0.88 + 0.12 * magmaWave).toFixed(3)})`;
        ctx.lineWidth = 2.8 + magmaWave * 0.9;
        ctx.stroke();

        // 5. Поднимающиеся вверх язычки пламени и угольки вдоль всей линии трещины
        for (let k = 0; k < pts.length - 1; k++) {
          const p0 = pts[k];
          const p1 = pts[k + 1];
          const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          const count = Math.min(5, Math.max(2, Math.floor(segLen / 42)));
          for (let c = 0; c < count; c++) {
            const seed = i * 31.7 + k * 13.3 + c * 7.9;
            const frac = (c + 0.35 + 0.3 * Math.sin(seed)) / count;
            const fx0 = lerp(p0.x, p1.x, clamp(frac, 0.05, 0.95));
            const fy0 = lerp(p0.y, p1.y, clamp(frac, 0.05, 0.95));

            // Мягкий язычок пламени
            const flameH = (11 + 8 * Math.sin(t * 11 + seed)) * (0.7 + 0.3 * fade);
            const swayX = Math.sin(t * 9 + seed) * 3.5;
            ctx.fillStyle = `rgba(255, 118, 24, ${(0.52 * pulse).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(fx0 - 4.2, fy0);
            ctx.quadraticCurveTo(fx0 - 2.5 + swayX * 0.5, fy0 - flameH * 0.55, fx0 + swayX, fy0 - flameH);
            ctx.quadraticCurveTo(fx0 + 2.5 + swayX * 0.5, fy0 - flameH * 0.55, fx0 + 4.2, fy0);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = `rgba(255, 240, 166, ${(0.72 * pulse).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(fx0 - 1.9, fy0);
            ctx.quadraticCurveTo(fx0 + swayX * 0.4, fy0 - flameH * 0.4, fx0 + swayX * 0.7, fy0 - flameH * 0.62);
            ctx.quadraticCurveTo(fx0 + 1.5, fy0 - flameH * 0.3, fx0 + 1.9, fy0);
            ctx.closePath();
            ctx.fill();

            // Поднимающийся уголёк
            const ep = (t * (0.75 + (c % 3) * 0.22) + (seed % 1)) % 1;
            const ex = fx0 + Math.sin(t * 5 + seed + ep * 4) * 7;
            const ey = fy0 - ep * 36;
            const ea = Math.sin(ep * PI) * 0.92;
            ctx.fillStyle = c % 2 === 0 ? `rgba(255, 240, 166, ${ea.toFixed(3)})` : `rgba(255, 138, 36, ${ea.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(ex, ey, 1.5 + (1 - ep) * 1.6, 0, TAU);
            ctx.fill();
          }
        }
        ctx.restore();
      } else if (fx.kind === 'mahoraga_slam') {
        const r = fx.radius || 155;
        const maxT = Math.max(0.01, fx.maxTimer || 1.0);
        const prog = clamp(1 - fx.timer / maxT, 0, 1);
        ctx.save();
        if (fx.phase === 'telegraph') {
          const pulse = 0.65 + 0.35 * Math.sin(t * 20);
          const eProg = easeOut(prog);

          // Угрожающая огненно-багровая заливка зоны приземления
          const zoneG = ctx.createRadialGradient(fx.x, fx.y, r * 0.1, fx.x, fx.y, r);
          zoneG.addColorStop(0, `rgba(255, 140, 32, ${(0.08 + prog * 0.18).toFixed(3)})`);
          zoneG.addColorStop(0.7, `rgba(255, 78, 18, ${(0.12 + prog * 0.16).toFixed(3)})`);
          zoneG.addColorStop(1, `rgba(180, 36, 10, ${(0.22 + prog * 0.2).toFixed(3)})`);
          ctx.fillStyle = zoneG;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r, 0, TAU);
          ctx.fill();

          // Нарастающая тень Титана, падающего сверху
          const shR = lerp(r * 0.85, r * 0.34, eProg);
          const shadowG = ctx.createRadialGradient(fx.x, fx.y, 4, fx.x, fx.y, shR);
          shadowG.addColorStop(0, `rgba(12, 6, 4, ${(0.18 + prog * 0.56).toFixed(3)})`);
          shadowG.addColorStop(0.65, `rgba(18, 8, 4, ${(0.1 + prog * 0.32).toFixed(3)})`);
          shadowG.addColorStop(1, 'rgba(12, 6, 4, 0)');
          ctx.fillStyle = shadowG;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, shR, 0, TAU);
          ctx.fill();

          // Пульсирующее огненно-золотое внешнее кольцо (двойной слой)
          ctx.strokeStyle = `rgba(255, 92, 18, ${(0.35 + pulse * 0.25).toFixed(3)})`;
          ctx.lineWidth = 9.5;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r, 0, TAU);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 196, 72, ${(0.75 + pulse * 0.25).toFixed(3)})`;
          ctx.lineWidth = 3.2;
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 246, 196, ${(0.65 + pulse * 0.3).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r - 4, 0, TAU);
          ctx.stroke();

          // Сходящееся внутрь кольцо тайминга
          const innerR = r * clamp(1 - prog * 0.88, 0.12, 1);
          ctx.strokeStyle = `rgba(255, 232, 138, ${(0.55 + prog * 0.4).toFixed(3)})`;
          ctx.lineWidth = 2.4;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, innerR, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);

          // 8 сходящихся стрел-засечек по периметру
          ctx.save();
          ctx.translate(fx.x, fx.y);
          ctx.rotate(t * 0.9);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const arrowDist = lerp(r * 1.04, r * 0.32, eProg);
          for (let k = 0; k < 8; k++) {
            const a = k * (TAU / 8);
            ctx.save();
            ctx.rotate(a);
            ctx.strokeStyle = `rgba(255, 118, 28, ${(0.65 + prog * 0.35).toFixed(3)})`;
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.moveTo(arrowDist + 13, -7);
            ctx.lineTo(arrowDist, 0);
            ctx.lineTo(arrowDist + 13, 7);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 244, 186, ${(0.75 + pulse * 0.25).toFixed(3)})`;
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        } else {
          const fade = clamp(fx.timer / maxT, 0, 1);
          const eProg = easeOut(prog);
          const curR = r * (0.38 + eProg * 0.82);

          // 1. Сокрушительный ударный кратер в центре
          ctx.save();
          ctx.globalAlpha = clamp(fade * 1.25, 0, 1);
          const craterR = r * 0.62;
          const craterG = ctx.createRadialGradient(fx.x, fx.y, 6, fx.x, fx.y, craterR);
          craterG.addColorStop(0, 'rgba(18, 7, 4, 0.86)');
          craterG.addColorStop(0.55, 'rgba(48, 16, 6, 0.58)');
          craterG.addColorStop(0.85, 'rgba(255, 108, 24, 0.22)');
          craterG.addColorStop(1, 'rgba(255, 90, 16, 0)');
          ctx.fillStyle = craterG;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, craterR, 0, TAU);
          ctx.fill();

          // Радиальные трещины кратера с огненной кромкой
          ctx.lineCap = 'round';
          for (let k = 0; k < 10; k++) {
            const a = k * (TAU / 10) + (k % 2) * 0.14;
            const len = craterR * (0.65 + (k % 3) * 0.22) * clamp(prog * 3.5, 0.35, 1);
            const midA = a + (k % 2 === 0 ? 0.12 : -0.12);
            const mx = fx.x + Math.cos(midA) * len * 0.55;
            const my = fx.y + Math.sin(midA) * len * 0.55;
            const ex = fx.x + Math.cos(a) * len;
            const ey = fx.y + Math.sin(a) * len;
            ctx.strokeStyle = 'rgba(24, 9, 4, 0.88)';
            ctx.lineWidth = 4.6;
            ctx.beginPath();
            ctx.moveTo(fx.x, fx.y);
            ctx.lineTo(mx, my);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(255, 152, 42, 0.85)';
            ctx.lineWidth = 1.7;
            ctx.stroke();
          }
          ctx.restore();

          // 2. Двойная огненно-золотая ударная волна
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.strokeStyle = 'rgba(255, 92, 18, 0.38)';
          ctx.lineWidth = 22 * fade + 4;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, curR, 0, TAU);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 134, 34, 0.94)';
          ctx.lineWidth = 8.5 * fade + 2;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 242, 168, 0.95)';
          ctx.lineWidth = 3.5 * fade + 1;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, curR * 0.78, 0, TAU);
          ctx.stroke();
          ctx.restore();

          // 3. Столб пламени из эпицентра (в первые 75% времени взрыва)
          if (prog < 0.78) {
            const pAlpha = clamp(1 - prog / 0.78, 0, 1);
            const pillarH = (120 + eProg * 95) * (0.65 + 0.35 * pAlpha);
            const pillarW = (46 - prog * 22) * (0.7 + 0.3 * pAlpha);
            ctx.save();
            ctx.globalAlpha = pAlpha;

            const pGrad = ctx.createLinearGradient(fx.x, fx.y, fx.x, fx.y - pillarH);
            pGrad.addColorStop(0, 'rgba(255, 248, 200, 0.92)');
            pGrad.addColorStop(0.28, 'rgba(255, 164, 42, 0.78)');
            pGrad.addColorStop(0.7, 'rgba(255, 76, 16, 0.48)');
            pGrad.addColorStop(1, 'rgba(255, 48, 8, 0)');
            ctx.fillStyle = pGrad;
            ctx.beginPath();
            ctx.moveTo(fx.x - pillarW, fx.y + 8);
            ctx.quadraticCurveTo(fx.x - pillarW * 0.72, fx.y - pillarH * 0.55, fx.x - pillarW * 0.25, fx.y - pillarH);
            ctx.lineTo(fx.x + pillarW * 0.25, fx.y - pillarH);
            ctx.quadraticCurveTo(fx.x + pillarW * 0.72, fx.y - pillarH * 0.55, fx.x + pillarW, fx.y + 8);
            ctx.closePath();
            ctx.fill();

            // Раскалённое белое ядро столба
            const coreW = pillarW * 0.42;
            ctx.fillStyle = 'rgba(255, 252, 224, 0.85)';
            ctx.beginPath();
            ctx.ellipse(fx.x, fx.y - pillarH * 0.18, coreW, pillarH * 0.32, 0, 0, TAU);
            ctx.fill();
            ctx.restore();
          }

          // 4. Разлетающиеся осколки камня по баллистической дуге
          ctx.save();
          ctx.globalAlpha = clamp(fade * 1.15, 0, 1);
          for (let k = 0; k < 14; k++) {
            const a = k * (TAU / 14) + ((k * 17) % 10) * 0.04;
            const dist = (22 + eProg * (r * 0.95 + (k % 4) * 24));
            const arcLift = Math.sin(prog * PI) * (34 + (k % 3) * 18);
            const rx = fx.x + Math.cos(a) * dist;
            const ry = fx.y + Math.sin(a) * dist - arcLift;
            const rSize = (4.5 + (k % 3) * 2.2) * (0.55 + 0.45 * fade);
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate(a + prog * (k % 2 === 0 ? 5.5 : -5.5));
            ctx.fillStyle = '#2b201b';
            ctx.strokeStyle = 'rgba(255, 146, 48, 0.82)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-rSize, -rSize * 0.4);
            ctx.lineTo(rSize * 0.3, -rSize * 0.85);
            ctx.lineTo(rSize, rSize * 0.25);
            ctx.lineTo(-rSize * 0.2, rSize * 0.75);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        }
        ctx.restore();
      }
    }
  }

  function drawWorldEffects(ctx, jjkDomains, jjkSlashes, gameTime) {
    const t = gameTime || 0;
    drawMahoragaSuperWorldEffects(ctx, t);
    if (!jjkDomains || jjkDomains.length === 0) return;
    const clash = typeof getActiveDomainClashState === 'function' ? getActiveDomainClashState() : null;
    const hasClash = !!(clash && (clash.mode === 'dual' || clash.mode === 'triple') && clash.domains.length >= 2);

    for (let i = 0; i < jjkDomains.length; i++) {
      const dom = jjkDomains[i];
      if (!dom || (dom.timer || 0) <= 0) continue;

      if (hasClash) {
        ctx.save();
        if (clash.mode === 'dual' && clash.divider && clash.domains.length >= 2) {
          const d0 = clash.domains[0];
          const isD1 = dom === d0 || dom.id === d0.id || (dom.ownerId && dom.ownerId === d0.ownerId);
          clipDomainByDivider(ctx, clash.divider, isD1 ? -1 : 1);
        } else if (clash.mode === 'triple') {
          for (let k = 0; k < clash.domains.length; k++) {
            const other = clash.domains[k];
            if (!other || other === dom || (dom.ownerId && other.ownerId === dom.ownerId)) continue;
            clipDomainHalfPlane(ctx, dom.x, dom.y, other.x, other.y);
          }
        }
        drawSingleDomain(ctx, dom, t);
        ctx.restore();
      } else {
        drawSingleDomain(ctx, dom, t);
      }
    }
  }

  // Трескучая линия столкновения барьеров между двумя Территориями (0 shadowBlur!)
  function drawClashCrackLine(ctx, x1, y1, x2, y2, nx, ny, colA, colB, t, seed) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const segs = clamp(Math.round(len / 44), 10, 46);
    const pts = [];
    const flicker = Math.floor(t * 14);
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const edgeFade = i === 0 || i === segs ? 0 : 1;
      const jag =
        (Math.sin(f * 37.0 + seed * 5.3 + flicker * 1.9) * 7.5 +
          Math.cos(f * 83.0 - seed * 3.1 + t * 9.0) * 3.2) *
        edgeFade;
      pts.push({
        x: x1 + dx * f + nx * jag,
        y: y1 + dy * f + ny * jag
      });
    }

    const traceOffset = (ox, oy) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x + ox, pts[i].y + oy);
      }
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Тёмный шов-подложка разлома
    ctx.strokeStyle = 'rgba(13, 10, 12, 0.78)';
    ctx.lineWidth = 11.5;
    traceOffset(0, 0);
    ctx.stroke();

    // Цветная трещина стороны A
    ctx.strokeStyle = colA;
    ctx.lineWidth = 4.2;
    traceOffset(-nx * 3.4, -ny * 3.4);
    ctx.stroke();

    // Цветная трещина стороны B
    ctx.strokeStyle = colB;
    ctx.lineWidth = 4.2;
    traceOffset(nx * 3.4, ny * 3.4);
    ctx.stroke();

    // Ослепительно-белое трескучее ядро по стыку
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.95;
    traceOffset(0, 0);
    ctx.stroke();

    // Боковые микро-трещины и искры вдоль шва
    for (let i = 2; i < pts.length - 1; i += 3) {
      const p = pts[i];
      const side = (i + flicker) % 2 === 0 ? 1 : -1;
      const bLen = 12 + ((i * 7 + flicker * 3) % 16);
      const bx = p.x + nx * side * bLen + (dx / len) * (side * 6);
      const by = p.y + ny * side * bLen + (dy / len) * (side * 6);
      ctx.strokeStyle = side < 0 ? colA : colB;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo((p.x + bx) * 0.5 + ny * 3, (p.y + by) * 0.5 - nx * 3);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Яркая искра на узле
      ctx.fillStyle = (i + flicker) % 3 === 0 ? '#ffffff' : side < 0 ? colA : colB;
      ctx.beginPath();
      ctx.arc(p.x + nx * side * 5, p.y + ny * side * 5, 2.2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Табличка-бейдж для Битвы Территорий (0 shadowBlur!)
  function drawClashLabelBadge(ctx, x, y, text, borderCol, textCol, pulse) {
    ctx.save();
    ctx.font = '800 12.5px "Segoe UI", Tahoma, sans-serif';
    const tw = ctx.measureText(text).width;
    const pw = tw + 26;
    const ph = 26;
    ctx.fillStyle = 'rgba(13, 10, 14, 0.88)';
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.8 + pulse * 0.7;
    ctx.beginPath();
    ctx.roundRect(x - pw * 0.5, y - ph * 0.5, pw, ph, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0d0a0c';
    ctx.fillText(text, x + 1, y + 1);
    ctx.fillStyle = textCol;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // Визуализация Битвы 2 и 3 Территорий + разлёт гранёных осколков барьеров
  function drawDomainClashOverlay(ctx, t) {
    const bounds =
      typeof getArenaBounds === 'function'
        ? getArenaBounds()
        : { w: typeof WORLD_W !== 'undefined' ? WORLD_W : 1152, h: typeof WORLD_H !== 'undefined' ? WORLD_H : 720 };
    const W = bounds.w;
    const H = bounds.h;
    const getCol = typeof getDomainClashColor === 'function' ? getDomainClashColor : () => '#ffe07d';
    const clash = typeof getActiveDomainClashState === 'function' ? getActiveDomainClashState() : null;

    if (clash && clash.mode === 'dual' && clash.divider && clash.domains.length >= 2) {
      const div = clash.divider;
      const c1 = clash.color1 || getCol(clash.domains[0].kind);
      const c2 = clash.color2 || getCol(clash.domains[1].kind);
      const pulse = 0.5 + 0.5 * Math.sin(t * 10.5);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.clip();
      drawClashCrackLine(ctx, div.x1, div.y1, div.x2, div.y2, div.nx, div.ny, c1, c2, t, 1.7);

      // Пульсирующий Узел Разлома в (divider.mx, divider.my) — визуальный центр перетягивания
      const nx = div.nx;
      const ny = div.ny;
      const nodeX = clamp(div.mx, 28, W - 28);
      const nodeY = clamp(div.my, 28, H - 28);
      const normalAng = Math.atan2(ny, nx);
      const nodeR = 17 + pulse * 4.5;

      drawSoftGlow(
        ctx,
        nodeX,
        nodeY,
        42 + pulse * 12,
        'rgba(255, 255, 255, 0.55)',
        'rgba(255, 224, 125, 0.24)',
        'rgba(0, 0, 0, 0)'
      );

      // Тёмная подложка узла
      ctx.fillStyle = 'rgba(12, 9, 16, 0.78)';
      ctx.beginPath();
      ctx.arc(nodeX, nodeY, nodeR - 2, 0, TAU);
      ctx.fill();

      // Двухцветное внешнее кольцо (полудуга d1 в color1, полудуга d2 в color2)
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = c1;
      ctx.beginPath();
      ctx.arc(nodeX, nodeY, nodeR, normalAng + PI * 0.5, normalAng + PI * 1.5);
      ctx.stroke();

      ctx.strokeStyle = c2;
      ctx.beginPath();
      ctx.arc(nodeX, nodeY, nodeR, normalAng - PI * 0.5, normalAng + PI * 0.5);
      ctx.stroke();

      // Вращающийся рунный маркер (ромб + крест) внутри Узла Разлома
      ctx.save();
      ctx.translate(nodeX, nodeY);
      ctx.rotate(t * 2.1);
      const rSz = 9.5 + pulse * 1.5;
      ctx.strokeStyle = '#fff5d6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -rSz);
      ctx.lineTo(rSz, 0);
      ctx.lineTo(0, rSz);
      ctx.lineTo(-rSz, 0);
      ctx.closePath();
      ctx.stroke();

      ctx.rotate(-t * 4.2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-rSz * 0.72, -rSz * 0.72);
      ctx.lineTo(rSz * 0.72, rSz * 0.72);
      ctx.moveTo(rSz * 0.72, -rSz * 0.72);
      ctx.lineTo(-rSz * 0.72, rSz * 0.72);
      ctx.stroke();

      // Яркое белое ядро
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2 + pulse * 1.1, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    } else if (clash && clash.mode === 'triple' && clash.tripleCenter && clash.domains.length >= 3) {
      const tc = clash.tripleCenter;
      const d = clash.domains;
      const pairs = [
        [0, 1, 2],
        [1, 2, 0],
        [2, 0, 1]
      ];
      const span = Math.max(W, H) * 1.35;
      const pulse = 0.5 + 0.5 * Math.sin(t * 16.0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.clip();
      for (let i = 0; i < pairs.length; i++) {
        const da = d[pairs[i][0]];
        const db = d[pairs[i][1]];
        const dc = d[pairs[i][2]];
        let vx = -(db.y - da.y);
        let vy = db.x - da.x;
        const vLen = Math.hypot(vx, vy) || 1;
        vx /= vLen;
        vy /= vLen;

        // Выбираем направление луча ОТ третьего домена dc (в сторону границы между da и db)
        const testX = tc.x + vx * 40;
        const testY = tc.y + vy * 40;
        const distA = (testX - da.x) * (testX - da.x) + (testY - da.y) * (testY - da.y);
        const distC = (testX - dc.x) * (testX - dc.x) + (testY - dc.y) * (testY - dc.y);
        if (distC < distA) {
          vx = -vx;
          vy = -vy;
        }
        const nx = -vy;
        const ny = vx;
        drawClashCrackLine(
          ctx,
          tc.x,
          tc.y,
          tc.x + vx * span,
          tc.y + vy * span,
          nx,
          ny,
          getCol(da.kind),
          getCol(db.kind),
          t,
          3.1 + i * 2.4
        );
      }

      // Нестабильный узел стыка 3 барьеров
      drawSoftGlow(
        ctx,
        tc.x,
        tc.y,
        54 + pulse * 18,
        'rgba(255, 255, 255, 0.82)',
        'rgba(255, 210, 96, 0.36)',
        'rgba(255, 46, 76, 0)'
      );
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(tc.x, tc.y, 16 + pulse * 6, 0, TAU);
      ctx.stroke();
      ctx.restore();

      const lx = clamp(tc.x, 155, W - 155);
      const ly = clamp(tc.y - 38, 76, H - 76);
      const rem = Math.max(0, clash.tripleTimer || 0).toFixed(1);
      drawClashLabelBadge(ctx, lx, ly, `ТРОЙНОЙ РАСКОЛ: ${rem}с`, '#ff4d6a', '#ffe89c', pulse);
    }

    // Осколки и белая вспышка раскола трёх Территорий
    if (typeof jjkDomainShatterEffects !== 'undefined' && Array.isArray(jjkDomainShatterEffects) && jjkDomainShatterEffects.length > 0) {
      for (let i = 0; i < jjkDomainShatterEffects.length; i++) {
        const eff = jjkDomainShatterEffects[i];
        if (!eff || (eff.life || 0) <= 0) continue;
        const maxL = Math.max(0.01, eff.maxLife || 0.95);
        const alpha = clamp(eff.life / maxL, 0, 1);
        const prog = 1 - alpha;

        // Белая вспышка и ударное кольцо разлома в начале раскола
        if (prog < 0.38) {
          const fAlpha = (1 - prog / 0.38);
          drawSoftGlow(
            ctx,
            eff.x,
            eff.y,
            90 + prog * 480,
            `rgba(255, 255, 255, ${(0.88 * fAlpha).toFixed(3)})`,
            `rgba(255, 232, 168, ${(0.42 * fAlpha).toFixed(3)})`,
            'rgba(255, 255, 255, 0)'
          );
          ctx.save();
          ctx.globalAlpha = fAlpha;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4.2 * fAlpha;
          ctx.beginPath();
          ctx.arc(eff.x, eff.y, 32 + prog * 540, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }

        // Разлетающиеся гранёные осколки барьеров
        const shards = eff.shards || [];
        for (let s = 0; s < shards.length; s++) {
          const sh = shards[s];
          const sz = sh.size || 10;
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot || 0);
          ctx.globalAlpha = clamp(alpha * 1.15, 0, 1);

          // Гранёный кристалл-осколок
          ctx.fillStyle = sh.color || '#ffe07d';
          ctx.strokeStyle = '#0d0a0c';
          ctx.lineWidth = 1.4;
          ctx.lineJoin = 'miter';
          ctx.beginPath();
          ctx.moveTo(sz * 1.15, 0);
          ctx.lineTo(sz * 0.2, -sz * 0.62);
          ctx.lineTo(-sz * 0.95, -sz * 0.28);
          ctx.lineTo(-sz * 0.55, sz * 0.58);
          ctx.lineTo(sz * 0.45, sz * 0.42);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Светлая стеклянная грань-блик
          ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.beginPath();
          ctx.moveTo(sz * 1.0, 0);
          ctx.lineTo(sz * 0.18, -sz * 0.52);
          ctx.lineTo(-sz * 0.25, -sz * 0.05);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }
      }
    }
  }

  // =========================================================================
  // 5. ПОВЕРХНОСТНЫЕ ЭФФЕКТЫ (РАЗРЕЗЫ СУКУНЫ ПОВЕРХ БОЙЦОВ + БИТВА ТЕРРИТОРИЙ)
  // =========================================================================
  function drawOverlayEffects(ctx, jjkDomains, jjkSlashes, gameTime) {
    const t = gameTime || 0;
    if (window.JjkPack2Renderer && window.JjkPack2Renderer.drawOverlayEffects) {
      window.JjkPack2Renderer.drawOverlayEffects(ctx, jjkDomains, jjkSlashes, t);
    }
    if (window.JjkPack3Renderer && window.JjkPack3Renderer.drawOverlayEffects) {
      window.JjkPack3Renderer.drawOverlayEffects(ctx, jjkDomains, jjkSlashes, t);
    } else if (typeof drawJjkPack3BoltsFallback === 'function') {
      drawJjkPack3BoltsFallback(ctx);
    }
    if (window.JjkPack4Renderer && window.JjkPack4Renderer.drawOverlayEffects) {
      window.JjkPack4Renderer.drawOverlayEffects(ctx, jjkDomains, jjkSlashes, t);
    } else if (typeof drawJjkPack4OverlayFallback === 'function') {
      drawJjkPack4OverlayFallback(ctx, t);
    }
    drawDomainClashOverlay(ctx, t);

    // ОРБИТАЛЬНЫЙ СИНИЙ ГОДЖО (360° за 1.5с, радиус 75 -> 165 px)
    if (typeof players !== 'undefined' && Array.isArray(players)) {
      for (let pi = 0; pi < players.length; pi++) {
        const pl = players[pi];
        if (!pl || pl.state === 'dead' || pl.heroClass !== 'gojo' || (pl.gojoOrbitTimer || 0) <= 0.01) continue;
        const orbR = pl.gojoOrbitRadius || 100;
        const orbA = pl.gojoOrbitAngle || 0;
        const ox = pl.x + Math.cos(orbA) * orbR;
        const oy = pl.y + Math.sin(orbA) * orbR;
        const fade = clamp(pl.gojoOrbitTimer / 0.25, 0, 1);

        ctx.save();
        ctx.globalAlpha = fade;
        // Траектория орбиты вокруг Годжо
        ctx.strokeStyle = 'rgba(76, 201, 255, 0.34)';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, orbR, orbA - 1.5, orbA);
        ctx.stroke();
        ctx.setLineDash([]);

        // Гравитационное поле втягивания
        drawSoftGlow(ctx, ox, oy, 74, 'rgba(180, 245, 255, 0.32)', 'rgba(56, 189, 248, 0.18)', 'rgba(14, 70, 180, 0)');
        drawSoftGlow(ctx, ox, oy, 38, 'rgba(235, 252, 255, 0.95)', 'rgba(76, 201, 255, 0.72)', 'rgba(20, 88, 220, 0)');

        // Вращающиеся вихревые дуги
        ctx.translate(ox, oy);
        ctx.rotate(t * 11.0);
        for (let k = 0; k < 3; k++) {
          const ka = (TAU / 3) * k;
          ctx.strokeStyle = k === 0 ? '#ffffff' : '#7ae6ff';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, 24, ka, ka + 1.25);
          ctx.stroke();
        }
        const coreG = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
        coreG.addColorStop(0, '#ffffff');
        coreG.addColorStop(0.5, '#7ae6ff');
        coreG.addColorStop(1, '#1d4ed8');
        ctx.fillStyle = coreG;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    if (!jjkSlashes || jjkSlashes.length === 0) return;
    for (let i = 0; i < jjkSlashes.length; i++) {
      const sl = jjkSlashes[i];
      if (!sl || (sl.timer || 0) <= 0) continue;
      const a = clamp(sl.timer / Math.max(0.01, sl.maxTimer || 0.22), 0, 1);
      const half = (sl.len || 78) * 0.5 * (0.85 + 0.25 * (1 - a));
      const wOuter = (sl.heavy ? 8.5 : 4.8) * a + 1.2;
      const wCore = (sl.heavy ? 3.2 : 1.7) * a + 0.4;
      const col = sl.color || '#ff2442';

      ctx.save();
      ctx.translate(sl.x, sl.y);
      ctx.rotate(sl.angle || 0);
      ctx.globalAlpha = a;

      // Тёмно-чёрная проклятая тень разреза (заострённый веретенообразный контур)
      ctx.fillStyle = 'rgba(12, 4, 8, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-half * 1.06, 0);
      ctx.quadraticCurveTo(0, -wOuter * 1.25, half * 1.06, 0);
      ctx.quadraticCurveTo(0, wOuter * 1.25, -half * 1.06, 0);
      ctx.closePath();
      ctx.fill();

      // Алый/цветной бритвенный слой
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-half, 0);
      ctx.quadraticCurveTo(0, -wOuter * 0.8, half, 0);
      ctx.quadraticCurveTo(0, wOuter * 0.8, -half, 0);
      ctx.closePath();
      ctx.fill();

      // Ослепительно-белое режущее ядро
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-half * 0.84, 0);
      ctx.quadraticCurveTo(0, -wCore, half * 0.84, 0);
      ctx.quadraticCurveTo(0, wCore, -half * 0.84, 0);
      ctx.closePath();
      ctx.fill();

      // Перекрёстная вспышка в центре для тяжёлых разрезов
      if (sl.heavy) {
        drawSoftGlow(ctx, 0, 0, 18 * a + 4, 'rgba(255, 240, 245, 0.8)', 'rgba(255, 36, 66, 0.42)', 'rgba(180, 10, 30, 0)');
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6 * a;
        ctx.beginPath();
        ctx.moveTo(0, -11 * a);
        ctx.lineTo(0, 11 * a);
        ctx.stroke();
      }

      // Летящие микро-искры вдоль линии реза
      ctx.fillStyle = '#ffd6de';
      for (let k = -1; k <= 1; k += 2) {
        const sx = k * half * (0.45 + (1 - a) * 0.35);
        const sy = k * (1 - a) * 6.5;
        ctx.beginPath();
        ctx.arc(sx, sy, (sl.heavy ? 2.1 : 1.4) * a, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // 6. СНАРЯДЫ JJK (jjk_blue, jjk_red, jjk_purple, jjk_dismantle)
  // Вызывается из vfx.js уже после ctx.translate(pr.x, pr.y); ctx.rotate(pr.angle);
  // =========================================================================
  function drawProjectile(ctx, pr, gameTime) {
    if (!pr || !pr.kind) return false;
    if (window.JjkPack2Renderer && window.JjkPack2Renderer.drawProjectile && window.JjkPack2Renderer.drawProjectile(ctx, pr, gameTime)) {
      return true;
    }
    if (window.JjkPack3Renderer && window.JjkPack3Renderer.drawProjectile && window.JjkPack3Renderer.drawProjectile(ctx, pr, gameTime)) {
      return true;
    }
    if (window.JjkPack4Renderer && window.JjkPack4Renderer.drawProjectile && window.JjkPack4Renderer.drawProjectile(ctx, pr, gameTime)) {
      return true;
    }
    if (pr.kind === 'jjk_geto_mini' && typeof drawJjkPack4ProjectileFallback === 'function' && drawJjkPack4ProjectileFallback(ctx, pr)) {
      return true;
    }
    const t = gameTime || 0;
    const r = pr.radius || 14;

    if (pr.kind === 'jjk_blue') {
      // Синяя вихревая сингулярность с затягивающими дугами
      const tailLen = r * 3.1;
      const tailG = ctx.createLinearGradient(-tailLen, 0, r * 0.5, 0);
      tailG.addColorStop(0, 'rgba(28, 120, 255, 0)');
      tailG.addColorStop(0.55, 'rgba(64, 188, 255, 0.38)');
      tailG.addColorStop(1, 'rgba(205, 248, 255, 0.82)');
      ctx.fillStyle = tailG;
      ctx.beginPath();
      ctx.moveTo(r * 0.3, -r * 0.85);
      ctx.quadraticCurveTo(-tailLen * 0.45, -r * 0.4, -tailLen, 0);
      ctx.quadraticCurveTo(-tailLen * 0.45, r * 0.4, r * 0.3, r * 0.85);
      ctx.closePath();
      ctx.fill();

      drawSoftGlow(ctx, 0, 0, r * 2.35, 'rgba(220, 252, 255, 0.95)', 'rgba(60, 192, 255, 0.72)', 'rgba(20, 88, 220, 0)');

      // Затягивающие вихревые дуги
      ctx.save();
      ctx.rotate(t * 9.5);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = (TAU / 3) * i;
        ctx.strokeStyle = i === 0 ? 'rgba(230, 252, 255, 0.9)' : 'rgba(92, 214, 255, 0.78)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, a, a + 1.15);
        ctx.stroke();
      }
      ctx.restore();

      // Глубокое кобальтово-белое ядро сингулярности
      const coreG = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.78);
      coreG.addColorStop(0, '#ffffff');
      coreG.addColorStop(0.5, '#7ae6ff');
      coreG.addColorStop(1, '#1d4ed8');
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, TAU);
      ctx.fill();
      return true;
    }

    if (pr.kind === 'jjk_red') {
      // Пульсирующая алая сфера отталкивания с ударным кольцом
      const pulse = 0.86 + 0.14 * Math.sin(t * 24);
      const tailLen = r * 3.4;
      const tailG = ctx.createLinearGradient(-tailLen, 0, r * 0.6, 0);
      tailG.addColorStop(0, 'rgba(180, 14, 42, 0)');
      tailG.addColorStop(0.5, 'rgba(255, 42, 74, 0.52)');
      tailG.addColorStop(1, 'rgba(255, 224, 232, 0.9)');
      ctx.fillStyle = tailG;
      ctx.beginPath();
      ctx.moveTo(r * 0.4, -r * 0.9);
      ctx.quadraticCurveTo(-tailLen * 0.45, -r * 0.35, -tailLen, 0);
      ctx.quadraticCurveTo(-tailLen * 0.45, r * 0.35, r * 0.4, r * 0.9);
      ctx.closePath();
      ctx.fill();

      drawSoftGlow(ctx, 0, 0, r * 2.5 * pulse, 'rgba(255, 235, 240, 0.96)', 'rgba(255, 36, 68, 0.78)', 'rgba(160, 10, 32, 0)');

      // Ударное кольцо давления вокруг Красного
      ctx.strokeStyle = 'rgba(255, 160, 178, 0.85)';
      ctx.lineWidth = pr.charged ? 3.0 : 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.12 + 0.15 * Math.sin(t * 18)), 0, TAU);
      ctx.stroke();
      if (pr.charged) {
        ctx.strokeStyle = 'rgba(255, 64, 96, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * (1.52 + 0.14 * Math.cos(t * 20)), 0, TAU);
        ctx.stroke();
      }

      // Сжатое рубиново-белое ядро
      const coreG = ctx.createRadialGradient(1, 0, 1, 0, 0, r * 0.72);
      coreG.addColorStop(0, '#ffffff');
      coreG.addColorStop(0.45, '#ff6b84');
      coreG.addColorStop(1, '#b80c28');
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, TAU);
      ctx.fill();
      return true;
    }

    if (pr.kind === 'jjk_purple') {
      // Гигантская фиолетово-белая сфера Пустотного Фиолетового с молниями и хвостом искажения!
      const pulse = 0.9 + 0.1 * Math.sin(t * 18);
      const tailLen = r * 3.8;
      const tailG = ctx.createLinearGradient(-tailLen, 0, r * 0.6, 0);
      tailG.addColorStop(0, 'rgba(88, 28, 180, 0)');
      tailG.addColorStop(0.45, 'rgba(168, 85, 247, 0.48)');
      tailG.addColorStop(0.85, 'rgba(232, 160, 255, 0.78)');
      tailG.addColorStop(1, 'rgba(255, 245, 255, 0.95)');
      ctx.fillStyle = tailG;
      ctx.beginPath();
      ctx.moveTo(r * 0.4, -r * 1.05);
      ctx.quadraticCurveTo(-tailLen * 0.5, -r * 0.65, -tailLen, Math.sin(t * 20) * 4);
      ctx.quadraticCurveTo(-tailLen * 0.5, r * 0.65, r * 0.4, r * 1.05);
      ctx.closePath();
      ctx.fill();

      // Внешнее фиолетово-пурпурное сияние
      drawSoftGlow(ctx, 0, 0, r * 2.4 * pulse, 'rgba(255, 244, 255, 0.98)', 'rgba(168, 85, 247, 0.78)', 'rgba(76, 16, 158, 0)');

      // Вращающееся кольцо искажения
      const is200 = !!pr.charged || r >= 90;
      ctx.save();
      ctx.rotate(t * 7.2);
      ctx.strokeStyle = 'rgba(233, 180, 255, 0.82)';
      ctx.lineWidth = is200 ? 4.2 : 2.6;
      ctx.setLineDash([r * 0.55, r * 0.35]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, TAU);
      ctx.stroke();
      if (is200) {
        ctx.strokeStyle = 'rgba(255, 240, 255, 0.78)';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([r * 0.35, r * 0.25]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.96, 0, TAU);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      // Молнии вокруг сферы
      const boltCount = is200 ? 8 : 4;
      for (let i = 0; i < boltCount; i++) {
        const a0 = t * 6 + i * (TAU / boltCount);
        const a1 = a0 + 0.95;
        drawLightningArc(
          ctx,
          Math.cos(a0) * r * 0.75,
          Math.sin(a0) * r * 0.75,
          Math.cos(a1) * r * 1.32,
          Math.sin(a1) * r * 1.32,
          t * 15 + i * 3,
          r * 0.2,
          i % 2 === 0 ? '#f5d0fe' : '#c084fc',
          is200 ? 2.8 : 1.7
        );
      }

      // Ослепительное бело-фиолетовое ядро
      const coreG = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.9);
      coreG.addColorStop(0, '#ffffff');
      coreG.addColorStop(0.55, '#f0abfc');
      coreG.addColorStop(1, '#7e22ce');
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, TAU);
      ctx.fill();
      return true;
    }

    if (pr.kind === 'jjk_dismantle') {
      // Широкий багрово-белый серп Мирового Разреза Сукуны
      const R = r * 1.25;
      const cx = -R * 0.42;

      // Багровый ореол вдоль серпа
      drawSoftGlow(ctx, r * 0.25, 0, R * 1.3, 'rgba(255, 66, 94, 0.42)', 'rgba(180, 12, 36, 0.18)', 'rgba(40, 4, 10, 0)');

      // Заострённый серп с чёрным проклятым контуром
      ctx.fillStyle = '#0e0509';
      ctx.beginPath();
      ctx.arc(cx, 0, R * 1.08, -1.12, 1.12);
      ctx.arc(cx - R * 0.22, 0, R * 0.94, 1.05, -1.05, true);
      ctx.closePath();
      ctx.fill();

      // Пылающее багровое лезвие
      const bladeG = ctx.createLinearGradient(cx, 0, cx + R, 0);
      bladeG.addColorStop(0, '#8a0c22');
      bladeG.addColorStop(0.6, '#ff2442');
      bladeG.addColorStop(1, '#ff8096');
      ctx.fillStyle = bladeG;
      ctx.beginPath();
      ctx.arc(cx, 0, R * 1.02, -1.04, 1.04);
      ctx.arc(cx - R * 0.16, 0, R * 0.92, 0.98, -0.98, true);
      ctx.closePath();
      ctx.fill();

      // Бритвенно-белая режущая кромка (пропорциональна расширенному радиусу 50 px!)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2.6, r * 0.085);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, 0, R * 0.98, -0.88, 0.88);
      ctx.stroke();

      // Проклятые чёрно-алые искры шлейфа
      for (let i = -3; i <= 3; i++) {
        const ang = i * 0.28;
        const sx = cx + Math.cos(ang) * R * 0.74 - 6;
        const sy = Math.sin(ang) * R * 0.74;
        ctx.fillStyle = i % 2 === 0 ? '#ff3856' : '#18060c';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.9, r * 0.055), 0, TAU);
        ctx.fill();
      }
      return true;
    }

    if (pr.kind === 'jjk_fuga') {
      // Огромная детализированная пылающая Огненная Стрела «Фуга» Сукуны (0 shadowBlur!)
      const pulse = 0.88 + 0.12 * Math.sin(t * 28);
      const tailLen = r * 5.2;
      const tipX = r * 1.9;

      // Внешнее раскалённое огненное сияние
      drawSoftGlow(
        ctx,
        r * 0.25,
        0,
        r * 2.8 * pulse,
        'rgba(255, 250, 210, 0.92)',
        'rgba(255, 112, 24, 0.68)',
        'rgba(190, 20, 8, 0)'
      );

      // Длинный многослойный огненный шлейф (алый -> оранжевый -> золотой)
      const outerTailG = ctx.createLinearGradient(-tailLen, 0, tipX, 0);
      outerTailG.addColorStop(0, 'rgba(180, 18, 8, 0)');
      outerTailG.addColorStop(0.45, 'rgba(255, 68, 18, 0.55)');
      outerTailG.addColorStop(0.82, 'rgba(255, 152, 36, 0.85)');
      outerTailG.addColorStop(1, 'rgba(255, 244, 195, 0.95)');
      ctx.fillStyle = outerTailG;
      ctx.beginPath();
      ctx.moveTo(tipX, 0);
      ctx.quadraticCurveTo(r * 0.2, -r * 1.15, -tailLen, Math.sin(t * 24) * 4.5);
      ctx.quadraticCurveTo(r * 0.2, r * 1.15, tipX, 0);
      ctx.closePath();
      ctx.fill();

      // Средний золотисто-оранжевый язык пламени
      const midTailG = ctx.createLinearGradient(-tailLen * 0.7, 0, tipX, 0);
      midTailG.addColorStop(0, 'rgba(255, 120, 24, 0)');
      midTailG.addColorStop(0.5, 'rgba(255, 186, 56, 0.78)');
      midTailG.addColorStop(1, 'rgba(255, 252, 224, 0.98)');
      ctx.fillStyle = midTailG;
      ctx.beginPath();
      ctx.moveTo(tipX * 0.96, 0);
      ctx.quadraticCurveTo(r * 0.15, -r * 0.68, -tailLen * 0.72, -Math.sin(t * 30) * 3.0);
      ctx.quadraticCurveTo(r * 0.15, r * 0.68, tipX * 0.96, 0);
      ctx.closePath();
      ctx.fill();

      // Массивный огненный наконечник стрелы
      ctx.fillStyle = '#ff6a1a';
      ctx.beginPath();
      ctx.moveTo(tipX + r * 0.55, 0);
      ctx.lineTo(r * 0.15, -r * 0.95);
      ctx.lineTo(r * 0.55, 0);
      ctx.lineTo(r * 0.15, r * 0.95);
      ctx.closePath();
      ctx.fill();

      // Ослепительное бело-жёлтое ядро и древко стрелы
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.moveTo(tipX + r * 0.35, 0);
      ctx.lineTo(r * 0.35, -r * 0.45);
      ctx.lineTo(-tailLen * 0.46, 0);
      ctx.lineTo(r * 0.35, r * 0.45);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-tailLen * 0.36, 0);
      ctx.lineTo(tipX + r * 0.18, 0);
      ctx.stroke();

      // Летящие раскалённые искры вдоль хвоста
      for (let i = 0; i < 6; i++) {
        const phase = ((t * 14 + i * 1.37) % 1);
        const sx = lerp(r * 0.8, -tailLen * 0.95, phase);
        const sy = Math.sin(t * 20 + i * 2.4) * r * (0.45 + phase * 0.65);
        ctx.fillStyle = i % 2 === 0 ? '#fff2b2' : '#ff6b24';
        ctx.beginPath();
        ctx.arc(sx, sy, (2.6 - phase * 1.4), 0, TAU);
        ctx.fill();
      }
      return true;
    }

    return false;
  }

  // Верхняя HUD-шкала Битвы 2 Территорий (в экранных координатах канваса, по центру под #enemy-panel)
  function drawScreenHud(ctx, canvasW, canvasH, gameTime) {
    const clash = typeof getActiveDomainClashState === 'function' ? getActiveDomainClashState() : null;
    if (!clash || clash.mode !== 'dual' || !clash.domains || clash.domains.length < 2) return;

    const t = gameTime || 0;
    const ratio = clamp(clash.ratio !== undefined ? clash.ratio : 0.5, 0, 1);
    const pct1 = Math.round(ratio * 100);
    const pct2 = 100 - pct1;
    const c1 = clash.color1 || '#7ae6ff';
    const c2 = clash.color2 || '#ff2e4c';
    const name1 = clash.owner1Name || 'Маг 1';
    const name2 = clash.owner2Name || 'Маг 2';
    const remSec = Math.max(0, clash.dualTimer || 0).toFixed(1);
    const pulse = 0.5 + 0.5 * Math.sin(t * 11);

    const panelW = Math.min(456, canvasW - 48);
    const panelH = 68;
    const px = Math.round((canvasW - panelW) * 0.5);
    const py = 92; // Ниже #enemy-panel (top: 14px, высота ~68-74px), не перекрывает верхний HUD

    ctx.save();

    // Подложка панели с тёмным фоном и золотисто-пепельной рамкой
    ctx.fillStyle = 'rgba(11, 9, 15, 0.88)';
    ctx.strokeStyle = 'rgba(232, 196, 118, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 8);
    ctx.fill();
    ctx.stroke();

    // Внутренний тонкий акцентный кант
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 2, panelW - 4, panelH - 4, 6);
    ctx.stroke();

    // Заголовок: БИТВА ТЕРРИТОРИЙ • X.Xс
    const cx = px + panelW * 0.5;
    ctx.font = '800 12px "Segoe UI", Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleText = `БИТВА ТЕРРИТОРИЙ • ${remSec}с`;
    ctx.fillStyle = '#09070b';
    ctx.fillText(titleText, cx + 1, py + 14);
    ctx.fillStyle = '#ffe69c';
    ctx.fillText(titleText, cx, py + 13);

    // Имена и проценты по краям над полосой
    const barPad = 14;
    const barX = px + barPad;
    const barW = panelW - barPad * 2;
    const barY = py + 34;
    const barH = 12;

    ctx.font = '700 11px Consolas, "Courier New", monospace';
    ctx.textBaseline = 'middle';
    const leftText = `${name1} ${pct1}%`;
    const rightText = `${pct2}% ${name2}`;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#09070b';
    ctx.fillText(leftText, barX + 1, py + 26);
    ctx.fillStyle = c1;
    ctx.fillText(leftText, barX, py + 25);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#09070b';
    ctx.fillText(rightText, barX + barW + 1, py + 26);
    ctx.fillStyle = c2;
    ctx.fillText(rightText, barX + barW, py + 25);

    // Двухцветная полоса перетягивания (обрезка по скруглённому треку)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 5);
    ctx.fillStyle = 'rgba(18, 16, 22, 0.96)';
    ctx.fill();
    ctx.clip();

    const splitW = barW * ratio;
    if (splitW > 0.5) {
      ctx.fillStyle = c1;
      ctx.fillRect(barX, barY, splitW, barH);
    }
    if (barW - splitW > 0.5) {
      ctx.fillStyle = c2;
      ctx.fillRect(barX + splitW, barY, barW - splitW, barH);
    }

    // Лёгкий верхний блик на полосе
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(barX, barY, barW, barH * 0.36);

    // Центральная метка 50%
    ctx.fillStyle = 'rgba(12, 10, 14, 0.55)';
    ctx.fillRect(barX + barW * 0.5 - 1, barY, 2, barH);
    ctx.restore();

    // Рамка трека
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 5);
    ctx.stroke();

    // Яркая белая искра на стыке двух цветов
    const splitX = barX + splitW;
    const splitY = barY + barH * 0.5;
    drawSoftGlow(
      ctx,
      splitX,
      splitY,
      14 + pulse * 4,
      'rgba(255, 255, 255, 0.95)',
      'rgba(255, 240, 180, 0.45)',
      'rgba(255, 255, 255, 0)'
    );
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(splitX, barY - 3 - pulse * 1.5);
    ctx.lineTo(splitX + 3.4, splitY);
    ctx.lineTo(splitX, barY + barH + 3 + pulse * 1.5);
    ctx.lineTo(splitX - 3.4, splitY);
    ctx.closePath();
    ctx.fill();

    // Мелкая подпись снизу
    ctx.font = '700 9.5px Consolas, "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(214, 202, 180, 0.88)';
    ctx.fillText('БЛИЖНИЙ БОЙ ×1.6 • КОНТРОЛЬ РАЗЛОМА', cx, py + 57);

    ctx.restore();
  }

  // =========================================================================
  // 8. ПОЛНОЭКРАННЫЙ ОВЕРЛЕЙ «ШКВАЛА МИРОВЫХ РАЗРЕЗОВ» СУКУНЫ (0 shadowBlur!)
  // =========================================================================
  const sukunaStormFx = { active: false, phase: '', timer: 0, maxTimer: 0.8, seed: 1 };
  let stormCanvasEl = null;
  let stormCtx = null;

  function ensureStormOverlay() {
    if (!stormCanvasEl) {
      stormCanvasEl = document.getElementById('sukuna-storm-overlay');
      if (stormCanvasEl) stormCtx = stormCanvasEl.getContext('2d');
    }
    return !!(stormCanvasEl && stormCtx);
  }

  function triggerSukunaStormOverlay(phase, dur, seed) {
    sukunaStormFx.active = true;
    sukunaStormFx.phase = phase || 'telegraph';
    sukunaStormFx.timer = Math.max(0.05, Number(dur) || 0.8);
    sukunaStormFx.maxTimer = sukunaStormFx.timer;
    sukunaStormFx.seed = Number(seed) || 1;
    if (ensureStormOverlay()) {
      stormCanvasEl.style.display = 'block';
    }
  }

  function clearSukunaStormOverlay() {
    sukunaStormFx.active = false;
    sukunaStormFx.timer = 0;
    if (stormCanvasEl) {
      stormCanvasEl.style.display = 'none';
      if (stormCtx) stormCtx.clearRect(0, 0, stormCanvasEl.width, stormCanvasEl.height);
    }
  }

  function updateSukunaStormOverlay(dt, time) {
    if (!sukunaStormFx.active) return;
    sukunaStormFx.timer -= dt;
    if (sukunaStormFx.timer <= 0) {
      clearSukunaStormOverlay();
      return;
    }
    if (!ensureStormOverlay()) return;
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    if (stormCanvasEl.width !== w || stormCanvasEl.height !== h) {
      stormCanvasEl.width = w;
      stormCanvasEl.height = h;
    }
    const c = stormCtx;
    c.clearRect(0, 0, w, h);

    const prog = 1 - clamp(sukunaStormFx.timer / Math.max(0.01, sukunaStormFx.maxTimer), 0, 1);
    const diag = Math.hypot(w, h) * 1.15;
    const seed = sukunaStormFx.seed || 1;

    c.save();
    if (sukunaStormFx.phase === 'telegraph') {
      // Предупреждающая сетка красно-белых линий поверх всего окна браузера
      const pulse = 0.55 + 0.45 * Math.sin((time || 0) * 28);
      const alpha = clamp(0.28 + prog * 0.55, 0, 0.9) * pulse;
      c.fillStyle = `rgba(90, 4, 16, ${(0.08 + prog * 0.1).toFixed(3)})`;
      c.fillRect(0, 0, w, h);
      const count = 18;
      for (let i = 0; i < count; i++) {
        const h1 = Math.abs(Math.sin(seed * 12.7 + i * 7.31));
        const h2 = Math.abs(Math.cos(seed * 5.9 + i * 11.17));
        const cx = h1 * w;
        const cy = h2 * h;
        const ang = ((i % 4) * PI * 0.25) + Math.sin(seed + i * 3.1) * 0.16;
        const dx = Math.cos(ang) * diag * 0.55;
        const dy = Math.sin(ang) * diag * 0.55;

        c.strokeStyle = `rgba(255, 34, 64, ${alpha.toFixed(3)})`;
        c.lineWidth = 2.4 + prog * 1.8;
        c.beginPath();
        c.moveTo(cx - dx, cy - dy);
        c.lineTo(cx + dx, cy + dy);
        c.stroke();

        c.strokeStyle = `rgba(255, 240, 244, ${(alpha * 0.72).toFixed(3)})`;
        c.lineWidth = 1.0;
        c.beginPath();
        c.moveTo(cx - dx, cy - dy);
        c.lineTo(cx + dx, cy + dy);
        c.stroke();
      }
    } else {
      // Фаза шквала: мощная лавина белых, алых и чёрных росчерков поверх всей страницы!
      const fade = clamp(sukunaStormFx.timer / 0.22, 0, 1);
      const step = Math.floor((time || 0) * 22);
      c.fillStyle = `rgba(120, 6, 22, ${(0.18 * fade).toFixed(3)})`;
      c.fillRect(0, 0, w, h);
      const count = 26;
      for (let i = 0; i < count; i++) {
        const s0 = seed * 3.7 + step * 1.9 + i * 13.37;
        const cx = Math.abs(Math.sin(s0 * 1.13)) * w;
        const cy = Math.abs(Math.cos(s0 * 1.71)) * h;
        const ang = Math.sin(s0 * 2.3) * PI;
        const len = diag * (0.28 + 0.42 * Math.abs(Math.sin(s0 * 0.77)));
        const thick = (4 + 8 * Math.abs(Math.cos(s0 * 1.3))) * fade;

        c.save();
        c.translate(cx, cy);
        c.rotate(ang);
        // Чёрная подложка росчерка
        c.fillStyle = `rgba(12, 4, 8, ${(0.82 * fade).toFixed(3)})`;
        c.beginPath();
        c.moveTo(-len * 0.5, 0);
        c.lineTo(0, -thick * 1.25);
        c.lineTo(len * 0.5, 0);
        c.lineTo(0, thick * 1.25);
        c.closePath();
        c.fill();
        // Алое лезвие
        c.fillStyle = i % 3 === 0 ? `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})` : `rgba(255, 32, 62, ${(0.9 * fade).toFixed(3)})`;
        c.beginPath();
        c.moveTo(-len * 0.48, 0);
        c.lineTo(0, -thick * 0.72);
        c.lineTo(len * 0.48, 0);
        c.lineTo(0, thick * 0.72);
        c.closePath();
        c.fill();
        // Белое ядро
        c.fillStyle = `rgba(255, 245, 248, ${(0.92 * fade).toFixed(3)})`;
        c.beginPath();
        c.moveTo(-len * 0.36, 0);
        c.lineTo(0, -thick * 0.25);
        c.lineTo(len * 0.36, 0);
        c.lineTo(0, thick * 0.25);
        c.closePath();
        c.fill();
        c.restore();
      }
    }
    c.restore();
  }

  window.JjkRenderer = {
    handles,
    drawModel,
    drawDead,
    drawWorldEffects,
    drawOverlayEffects,
    drawScreenHud,
    drawProjectile,
    triggerSukunaStormOverlay,
    clearSukunaStormOverlay,
    updateSukunaStormOverlay
  };
})();
