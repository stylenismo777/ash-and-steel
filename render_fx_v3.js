// РЕНДЕР ПАКЕТА 3 «МАГИЧЕСКОЙ БИТВЫ» (JJK):
// Махито (mahito — обычный скин, Истинная форма, форма Слизня на любой жертве, Территория «Самовоплощение совершенства»),
// Хадзимэ Касимо (kashimo — обычный скин с посохом Нёи, электрическая аура, «Мифический зверь: Янтарь», Истощение, молнии jjkBolts),
// Киндзи Хакари (hakari — стойки, щит, Джекпот, полнокартовая Территория Казино «Праздная смертельная авантюра» + анимированное табло слот-машины).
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

  // Ломаная дуга молнии между (x0,y0) и (x1,y1)
  function drawLightningArc(ctx, x0, y0, x1, y1, seed, amp, color, width, segs = 6) {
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
      const jag = Math.sin(seed * 19.3 + i * 11.7) * amp * Math.sin(f * PI);
      ctx.lineTo(x0 + dx * f + nx * jag, y0 + dy * f + ny * jag);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  function handles(e) {
    return !!(e && (e.heroClass === 'mahito' || e.heroClass === 'kashimo' || e.heroClass === 'hakari'));
  }

  function getAnim(e, opts) {
    const dur = Math.max(0.01, e.stateDuration || (opts && opts.dur) || 0.35);
    const t = clamp((e.stateTimer || 0) / dur, 0, 1);
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const moveAmp = clamp(speed / 160, 0, 1);
    const step = e.stepPhase || 0;
    const time = (opts && opts.gameTime) || 0;
    const breathe = Math.sin(time * 3.1 + (e.x || 0) * 0.03) * 0.65;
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

  // =========================================================================
  // 0. ПРОКЛЯТЫЙ СЛИЗЕНЬ МАХИТО (НА ЛЮБОМ ИГРОКЕ ИЛИ ВРАГЕ ПРИ slimeTimer > 0)
  // =========================================================================
  function drawSlime(ctx, e, opts) {
    const rawS = (opts && opts.bodyScale) || 1.0;
    const s = clamp(rawS, 0.85, 1.35);
    const time = (opts && opts.gameTime) || 0;
    const hurt = (e.hurtFlash || 0) > 0;
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const moveAmp = clamp(speed / 120, 0, 1);
    const wobble = Math.sin(time * (6.2 + moveAmp * 5.0) + (e.x || 0) * 0.04);
    const squashX = 1.0 + wobble * (0.09 + moveAmp * 0.08);
    const squashY = 1.0 - wobble * (0.08 + moveAmp * 0.07);

    ctx.save();

    // 1. Полупрозрачный слизистый след позади Слизня
    for (let i = 1; i <= 3; i++) {
      const tx = (-12 - i * 6.5) * s;
      const ty = Math.sin(time * 4.5 + i * 1.9) * (2.5 + moveAmp * 3.0) * s;
      const tr = (5.2 - i * 1.1) * s;
      ctx.fillStyle = `rgba(134, 168, 122, ${(0.34 - i * 0.08).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(tx, ty, tr * 1.25, tr * 0.85, 0, 0, TAU);
      ctx.fill();
    }

    // 2. Мягкий фиолетово-болотный ореол проклятой трансфигурации
    drawSoftGlow(
      ctx,
      0,
      0,
      23 * s,
      'rgba(168, 122, 232, 0.34)',
      'rgba(104, 152, 98, 0.20)',
      'rgba(32, 16, 48, 0)'
    );

    ctx.scale(squashX, squashY);

    // 3. Основное желеобразное пупырчатое тело Слизня (лилово-болотная капля)
    const bodyG = ctx.createRadialGradient(4 * s, -4 * s, 2 * s, -2 * s, 1 * s, 18.5 * s);
    if (hurt) {
      bodyG.addColorStop(0, 'rgba(244, 224, 255, 0.94)');
      bodyG.addColorStop(0.55, 'rgba(186, 146, 234, 0.90)');
      bodyG.addColorStop(1, 'rgba(108, 72, 156, 0.88)');
    } else {
      bodyG.addColorStop(0, 'rgba(164, 206, 150, 0.90)');
      bodyG.addColorStop(0.42, 'rgba(128, 134, 162, 0.88)');
      bodyG.addColorStop(0.78, 'rgba(106, 68, 152, 0.90)');
      bodyG.addColorStop(1, 'rgba(54, 30, 86, 0.94)');
    }
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.75;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Каплевидный колышущийся силуэт (перед шире, хвост чуть вытянут назад)
    ctx.moveTo(15.5 * s, 0);
    ctx.bezierCurveTo(15.5 * s, -9.5 * s, 6.5 * s, -14.5 * s, -3.5 * s, -12.5 * s);
    ctx.bezierCurveTo(-11.5 * s, -10.8 * s, -17.5 * s, -5.5 * s + wobble * 2.2 * s, -16.8 * s, wobble * 1.8 * s);
    ctx.bezierCurveTo(-17.5 * s, 5.5 * s + wobble * 2.2 * s, -11.5 * s, 10.8 * s, -3.5 * s, 12.5 * s);
    ctx.bezierCurveTo(6.5 * s, 14.5 * s, 15.5 * s, 9.5 * s, 15.5 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Пупырышки и пузырьки на спинке слизня
    const bumps = [
      { x: -6.5, y: -5.8, r: 2.9 },
      { x: -1.8, y: 6.4, r: 2.5 },
      { x: -9.8, y: 2.4, r: 2.2 },
      { x: 2.2, y: -7.6, r: 1.9 }
    ];
    for (let i = 0; i < bumps.length; i++) {
      const b = bumps[i];
      const br = b.r * s * (0.92 + 0.12 * Math.sin(time * 5.2 + i * 2.1));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(186, 224, 170, 0.62)' : 'rgba(176, 134, 228, 0.56)';
      ctx.strokeStyle = 'rgba(20, 12, 28, 0.72)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(b.x * s, b.y * s, br, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Влажный блик сверху
    ctx.fillStyle = 'rgba(235, 252, 230, 0.36)';
    ctx.beginPath();
    ctx.ellipse(3.5 * s, -4.8 * s, 5.2 * s, 2.3 * s, -0.35, 0, TAU);
    ctx.fill();

    // 5. Характерный шов Махито поперёк тела Слизня
    ctx.strokeStyle = '#181020';
    ctx.lineWidth = 1.3 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4.5 * s, -10.5 * s);
    ctx.quadraticCurveTo(-1.2 * s, 0, -4.2 * s, 10.5 * s);
    ctx.stroke();
    for (let k = -2; k <= 2; k++) {
      const sy = k * 3.8 * s;
      const sx = -2.8 * s - Math.abs(k) * 0.45 * s;
      ctx.beginPath();
      ctx.moveTo(sx - 2.2 * s, sy - 0.6 * s);
      ctx.lineTo(sx + 2.2 * s, sy + 0.6 * s);
      ctx.stroke();
    }

    // 6. Два потешных перекошенных глазка разного размера с дрожащими зрачками
    const twitchX = Math.sin(time * 13.5) * 0.55 * s;
    const twitchY = Math.cos(time * 11.0) * 0.45 * s;
    const eyes = [
      { x: 8.2 * s, y: -4.6 * s, r: 3.4 * s, pr: 1.55 * s },
      { x: 6.4 * s, y: 4.9 * s, r: 2.55 * s, pr: 1.15 * s }
    ];
    for (const eye of eyes) {
      ctx.fillStyle = '#f6f2d8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(eye.x, eye.y, eye.r, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#180d24';
      ctx.beginPath();
      ctx.arc(eye.x + 0.9 * s + twitchX, eye.y + twitchY, eye.pr, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eye.x + 1.5 * s, eye.y - 0.8 * s, 0.6 * s, 0, TAU);
      ctx.fill();
    }

    // 7. Кривой жалобный ротик спереди
    ctx.strokeStyle = '#1e1026';
    ctx.lineWidth = 1.25 * s;
    ctx.beginPath();
    ctx.moveTo(12.2 * s, -2.2 * s);
    ctx.quadraticCurveTo(10.8 * s, 0.3 * s, 12.6 * s, 2.6 * s);
    ctx.stroke();

    ctx.restore();
  }

  // =========================================================================
  // 1. TOP-DOWN МОДЕЛЬ МАХИТО (mahito — Обычный скин + Истинная форма)
  // =========================================================================
  function drawMahito(ctx, e, opts, anim) {
    const s = (opts && opts.bodyScale) || 1.0;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const isTrueForm = (e.mahitoTrueFormTimer || 0) > 0;
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const sway = Math.sin(anim.step * 1.15) * (1.8 + anim.moveAmp * 2.4) * s;

    // Расчёт позиции рук/лезвий при атаке
    const sideDir = anim.swingDir;
    let bodyTwist = 0;
    let lHandX = 9.5 * s;
    let lHandY = -12.0 * s;
    let rHandX = 10.5 * s;
    let rHandY = 12.0 * s;
    let slashExt = 0;

    if (isAttack) {
      if (state === 'windup') {
        const w = easeOut(anim.t);
        slashExt = -0.45 * w;
        bodyTwist = -sideDir * 0.25 * w;
      } else if (state === 'active') {
        const a = easeOut(anim.t);
        slashExt = lerp(-0.2, 1.0, a);
        bodyTwist = sideDir * 0.3 * a;
      } else {
        const r = easeInOut(anim.t);
        slashExt = lerp(1.0, 0, r);
        bodyTwist = sideDir * 0.3 * (1 - r);
      }
      if (sideDir > 0) {
        rHandX = (10.5 + 14.0 * slashExt) * s;
        rHandY = (11.5 - 6.8 * Math.max(0, slashExt)) * s;
        lHandX = (8.5 - 3.5 * Math.max(0, slashExt)) * s;
        lHandY = -12.5 * s;
      } else {
        lHandX = (10.5 + 14.0 * slashExt) * s;
        lHandY = (-11.5 + 6.8 * Math.max(0, slashExt)) * s;
        rHandX = (8.5 - 3.5 * Math.max(0, slashExt)) * s;
        rHandY = 12.5 * s;
      }
    } else if (anim.isBlocking) {
      lHandX = 14.0 * s;
      lHandY = -6.0 * s;
      rHandX = 14.0 * s;
      rHandY = 6.0 * s;
    } else {
      const walkSwing = Math.sin(anim.step) * 2.5 * anim.moveAmp * s;
      lHandX += walkSwing;
      rHandX -= walkSwing;
    }

    ctx.save();

    // Телеграфия каста «Монстр Трансфигурации (Душевный Червь)» (0.85с)
    if (state === 'mahito_worm_cast' && (e.superCastTimer || 0) > 0) {
      const wProg = clamp(1 - (e.superCastTimer || 0) / Math.max(0.01, e.superCastMax || 0.85), 0, 1);
      const wPulse = 0.82 + 0.18 * Math.sin(time * 24);
      drawSoftGlow(
        ctx,
        0,
        0,
        (26 + wProg * 28) * s * wPulse,
        'rgba(192, 132, 252, 0.56)',
        'rgba(88, 28, 135, 0.36)',
        'rgba(18, 6, 30, 0)'
      );
      ctx.save();
      ctx.strokeStyle = 'rgba(18, 6, 30, 0.85)';
      ctx.lineWidth = 4.6 * s;
      ctx.beginPath();
      ctx.arc(0, 0, (24 + wProg * 8) * s, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.arc(0, 0, (24 + wProg * 8) * s, -PI * 0.5, -PI * 0.5 + TAU * wProg);
      ctx.stroke();

      // Стягивающиеся душевные нити и шипы
      for (let k = 0; k < 6; k++) {
        const a = time * 4.2 + (k * TAU) / 6;
        const rOut = (36 - wProg * 12) * s;
        const rIn = (14 + wProg * 6) * s;
        ctx.strokeStyle = k % 2 === 0 ? 'rgba(94, 234, 212, 0.85)' : 'rgba(216, 180, 254, 0.85)';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        ctx.lineTo(Math.cos(a + 0.35) * rIn, Math.sin(a + 0.35) * rIn);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (isTrueForm) {
      // =====================================================================
      // ИСТИННОЕ ОБЛИЧЬЕ МГНОВЕННОГО УБИЙСТВА ДУШИ (бронированный хитин)
      // =====================================================================
      const pulse = 0.86 + 0.14 * Math.sin(time * 8.5);
      drawSoftGlow(
        ctx,
        0,
        0,
        34 * s * pulse,
        'rgba(168, 85, 247, 0.42)',
        'rgba(88, 28, 135, 0.22)',
        'rgba(18, 6, 30, 0)'
      );

      // Вращающееся проклятое кольцо Истинной формы
      ctx.save();
      ctx.rotate(time * 2.6);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.52)';
      ctx.lineWidth = 1.6 * s;
      ctx.setLineDash([7 * s, 6 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, 23 * s, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.rotate(bodyTwist);

      // Развевающийся сзади длинный шлейф пепельных волос
      const tailG = ctx.createLinearGradient(-24 * s, 0, -4 * s, 0);
      tailG.addColorStop(0, hurt ? '#e2e8f0' : '#58677c');
      tailG.addColorStop(0.6, hurt ? '#f1f5f9' : '#94a6bc');
      tailG.addColorStop(1, hurt ? '#ffffff' : '#c4d2e0');
      ctx.fillStyle = tailG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -7.5 * s);
      ctx.quadraticCurveTo(-15 * s, -10.5 * s + sway * 0.6, -24.5 * s, -4.5 * s + sway);
      ctx.lineTo(-19.5 * s, 0.5 * s + sway * 0.9);
      ctx.lineTo(-25.0 * s, 5.5 * s + sway);
      ctx.quadraticCurveTo(-14 * s, 10.5 * s + sway * 0.6, -4 * s, 7.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Бронированные руки с длинными лезвиями на предплечьях
      const drawTrueArm = (hx, hy, side, isLead) => {
        const shX = 1.5 * s;
        const shY = side * 13.5 * s;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8.4 * s;
        ctx.beginPath();
        ctx.moveTo(shX, shY);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.strokeStyle = hurt ? '#cbb6e8' : '#2d263a';
        ctx.lineWidth = 5.4 * s;
        ctx.beginPath();
        ctx.moveTo(shX, shY);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Длинное хитиново-костяное лезвие на предплечье
        const ang = Math.atan2(hy - shY, hx - shX);
        ctx.translate(hx, hy);
        ctx.rotate(ang);
        drawSoftGlow(
          ctx,
          10 * s,
          0,
          (isLead && state === 'active' ? 16 : 10) * s,
          'rgba(216, 180, 254, 0.62)',
          'rgba(147, 51, 234, 0.24)',
          'rgba(30, 8, 50, 0)'
        );
        const bladeG = ctx.createLinearGradient(-4 * s, 0, 22 * s, 0);
        bladeG.addColorStop(0, hurt ? '#ffffff' : '#3a314a');
        bladeG.addColorStop(0.55, hurt ? '#f3e8ff' : '#aba4be');
        bladeG.addColorStop(1, '#f3e8ff');
        ctx.fillStyle = bladeG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(-6.5 * s, -side * 2.2 * s);
        ctx.lineTo(12.5 * s, -side * 4.4 * s);
        ctx.lineTo(22.5 * s, 0);
        ctx.lineTo(9.0 * s, side * 2.8 * s);
        ctx.lineTo(-4.0 * s, side * 2.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Фиолетово-серебристая режущая кромка
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 1.25 * s;
        ctx.beginPath();
        ctx.moveTo(2 * s, -side * 2.6 * s);
        ctx.lineTo(20.5 * s, 0);
        ctx.stroke();
        ctx.restore();
      };
      drawTrueArm(lHandX, lHandY, -1, isAttack && sideDir < 0);
      drawTrueArm(rHandX, rHandY, 1, isAttack && sideDir > 0);

      // Бронированный хитиновый торс
      const torsoG = ctx.createRadialGradient(2 * s, -2 * s, 1, 0, 0, 16 * s);
      if (hurt) {
        torsoG.addColorStop(0, '#e9d5ff');
        torsoG.addColorStop(1, '#6b4c9a');
      } else {
        torsoG.addColorStop(0, '#453c58');
        torsoG.addColorStop(0.55, '#241e30');
        torsoG.addColorStop(1, '#120e1a');
      }
      ctx.fillStyle = torsoG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.ellipse(0.5 * s, 0, (12.0 + anim.breathe * 0.3) * s, (15.4 + anim.breathe * 0.25) * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Костяные рёбра-пластины на груди/спине
      ctx.strokeStyle = '#c4bdd4';
      ctx.lineWidth = 1.35 * s;
      for (const ry of [-6.5, 0, 6.5]) {
        ctx.beginPath();
        ctx.moveTo(-4.5 * s, ry * s);
        ctx.quadraticCurveTo(2.5 * s, ry * 0.75 * s, 8.2 * s, ry * 0.55 * s);
        ctx.stroke();
      }

      // Угловатые шипастые наплечники
      for (const side of [-1, 1]) {
        const py = side * 13.8 * s;
        const pG = ctx.createLinearGradient(-6 * s, py - 5 * s, 8 * s, py + 5 * s);
        pG.addColorStop(0, hurt ? '#f3e8ff' : '#63587a');
        pG.addColorStop(0.55, hurt ? '#c4b5fd' : '#322a42');
        pG.addColorStop(1, '#161120');
        ctx.fillStyle = pG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(6.5 * s, py - side * 3.5 * s);
        ctx.lineTo(2.0 * s, py + side * 6.5 * s);
        ctx.lineTo(-6.5 * s, py + side * 5.2 * s);
        ctx.lineTo(-9.5 * s, py + side * 1.2 * s);
        ctx.lineTo(-3.5 * s, py - side * 4.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Голова в костяной маске с крестом и светящимися глазами
      const headX = 3.2 * s;
      const headR = 8.4 * s;
      const maskG = ctx.createRadialGradient(headX + 2.5 * s, -1.5 * s, 1, headX, 0, headR);
      maskG.addColorStop(0, hurt ? '#ffffff' : '#e6e0f0');
      maskG.addColorStop(0.65, hurt ? '#d8b4fe' : '#a8a0b8');
      maskG.addColorStop(1, '#4c445c');
      ctx.fillStyle = maskG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(headX + headR * 1.12, 0);
      ctx.quadraticCurveTo(headX + headR * 0.85, -headR * 0.95, headX - headR * 0.35, -headR * 0.98);
      ctx.lineTo(headX - headR * 1.0, -headR * 0.45);
      ctx.lineTo(headX - headR * 1.0, headR * 0.45);
      ctx.lineTo(headX - headR * 0.35, headR * 0.98);
      ctx.quadraticCurveTo(headX + headR * 0.85, headR * 0.95, headX + headR * 1.12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Тёмный крест-шов на маске
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(headX + 0.5 * s, -headR * 0.85);
      ctx.lineTo(headX + 0.5 * s, headR * 0.85);
      ctx.moveTo(headX - 5.5 * s, 0);
      ctx.lineTo(headX + 8.0 * s, 0);
      ctx.stroke();

      // Светящиеся фиолетово-белые глаза маски
      for (const ey of [-3.2, 3.2]) {
        drawSoftGlow(ctx, headX + 4.8 * s, ey * s, 4.2 * s, 'rgba(243, 232, 255, 0.95)', 'rgba(168, 85, 247, 0.55)', 'rgba(88, 28, 135, 0)');
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(headX + 4.8 * s, ey * s, 1.8 * s, 1.1 * s, 0, 0, TAU);
        ctx.fill();
      }
    } else {
      // =====================================================================
      // ОБЫЧНЫЙ СКИН МАХИТО (тёмная туника, стежки-швы, пепельно-голубые волосы)
      // =====================================================================
      ctx.rotate(bodyTwist);

      // Просторный развевающийся подол тёмной туники
      const coatG = ctx.createLinearGradient(-16 * s, 0, 6 * s, 0);
      coatG.addColorStop(0, hurt ? '#b8b8d8' : '#10121c');
      coatG.addColorStop(0.55, hurt ? '#d0d0eb' : '#1b2030');
      coatG.addColorStop(1, hurt ? '#e8e8fa' : '#262d42');
      ctx.fillStyle = coatG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(2 * s, -12.8 * s);
      ctx.quadraticCurveTo(-8.5 * s, -14.2 * s + sway * 0.45, -16.5 * s, -9.2 * s + sway);
      ctx.quadraticCurveTo(-18.8 * s, sway * 0.95, -16.5 * s, 9.2 * s + sway);
      ctx.quadraticCurveTo(-8.5 * s, 14.2 * s + sway * 0.45, 2 * s, 12.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Руки: широкие тёмные рукава + светлые кисти с фиолетово-серебристым свечением душ
      const drawSoulArm = (hx, hy, side, isLead) => {
        const shX = 1.2 * s;
        const shY = side * 12.2 * s;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8.0 * s;
        ctx.beginPath();
        ctx.moveTo(shX, shY);
        ctx.lineTo(hx - 1.5 * s, hy);
        ctx.stroke();

        ctx.strokeStyle = hurt ? '#c8c8e8' : '#1e2436';
        ctx.lineWidth = 5.2 * s;
        ctx.beginPath();
        ctx.moveTo(shX, shY);
        ctx.lineTo(hx - 1.5 * s, hy);
        ctx.stroke();

        // Свечение трансфигурации душ на ладонях
        const pulse = 0.85 + 0.15 * Math.sin(time * 8.0 + side * 2.0);
        const glowR = (isLead && state === 'active' ? 14.5 : 9.2) * s * pulse;
        drawSoftGlow(
          ctx,
          hx,
          hy,
          glowR,
          'rgba(236, 224, 255, 0.82)',
          'rgba(168, 85, 247, 0.44)',
          'rgba(88, 28, 135, 0)'
        );

        // Светлая бледная ладонь
        ctx.fillStyle = hurt ? '#ffffff' : '#ebe6f0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(hx, hy, 3.6 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Тёмный шов-стежок на запястье
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.95 * s;
        ctx.beginPath();
        ctx.moveTo(hx - 2.6 * s, hy - 2.2 * s);
        ctx.lineTo(hx - 2.6 * s, hy + 2.2 * s);
        ctx.stroke();
        ctx.restore();
      };
      drawSoulArm(lHandX, lHandY, -1, isAttack && sideDir < 0);
      drawSoulArm(rHandX, rHandY, 1, isAttack && sideDir > 0);

      // Торс: тёмная просторная туника
      const torsoG = ctx.createRadialGradient(2 * s, -2 * s, 1, 0, 0, 15.5 * s);
      if (hurt) {
        torsoG.addColorStop(0, '#e2e2f8');
        torsoG.addColorStop(1, '#58587c');
      } else {
        torsoG.addColorStop(0, '#2a3146');
        torsoG.addColorStop(0.55, '#191d2c');
        torsoG.addColorStop(1, '#0e101a');
      }
      ctx.fillStyle = torsoG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.ellipse(0.4 * s, 0, (11.0 + anim.breathe * 0.3) * s, (14.2 + anim.breathe * 0.25) * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Свободный тёмный воротник и бледная шея со швом
      ctx.fillStyle = '#e5dfeb';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(4.8 * s, 0, 4.4 * s, 5.2 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Голова Махито
      const headX = 2.8 * s;
      const headR = 8.0 * s;
      const skinG = ctx.createRadialGradient(headX + 2.2 * s, -1.0 * s, 1, headX, 0, headR);
      skinG.addColorStop(0, hurt ? '#ffffff' : '#f2edf7');
      skinG.addColorStop(1, hurt ? '#dcd4e8' : '#cec6d8');
      ctx.fillStyle = skinG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.arc(headX, 0, headR, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Характерные тёмные стежки-швы на лице/лбу
      ctx.strokeStyle = '#1b1424';
      ctx.lineWidth = 1.05 * s;
      ctx.beginPath();
      ctx.moveTo(headX + 3.2 * s, -6.2 * s);
      ctx.lineTo(headX + 5.8 * s, 5.8 * s);
      ctx.stroke();
      for (const k of [-3.5, -0.5, 2.5]) {
        ctx.beginPath();
        ctx.moveTo(headX + 3.2 * s + k * 0.25, k * s - 0.8 * s);
        ctx.lineTo(headX + 5.6 * s + k * 0.25, k * s + 0.8 * s);
        ctx.stroke();
      }

      // Светло-пепельные / голубовато-серые растрёпанные волосы с длинными прядями
      const hairG = ctx.createRadialGradient(headX + 1 * s, -1.5 * s, 1, headX - 3 * s, 0, headR * 2.0);
      if (hurt) {
        hairG.addColorStop(0, '#ffffff');
        hairG.addColorStop(1, '#b8c8dc');
      } else {
        hairG.addColorStop(0, '#d8e4f0');
        hairG.addColorStop(0.55, '#9cb0c8');
        hairG.addColorStop(1, '#5c6e86');
      }
      ctx.fillStyle = hairG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(headX + 5.6 * s, -5.8 * s);
      ctx.lineTo(headX + 8.6 * s, -2.6 * s);
      ctx.lineTo(headX + 4.8 * s, -0.6 * s);
      ctx.lineTo(headX + 8.2 * s, 2.2 * s);
      ctx.lineTo(headX + 4.6 * s, 5.8 * s);
      ctx.lineTo(headX + 1.2 * s, 9.6 * s);
      ctx.lineTo(headX - 3.6 * s, 8.8 * s);
      ctx.lineTo(headX - 11.5 * s, 11.2 * s + sway * 0.65);
      ctx.lineTo(headX - 9.8 * s, 5.2 * s + sway * 0.5);
      ctx.lineTo(headX - 18.8 * s, 4.2 * s + sway * 0.9);
      ctx.lineTo(headX - 13.5 * s, 0.2 * s + sway * 0.7);
      ctx.lineTo(headX - 19.2 * s, -3.8 * s + sway * 0.9);
      ctx.lineTo(headX - 9.8 * s, -5.2 * s + sway * 0.5);
      ctx.lineTo(headX - 11.2 * s, -11.0 * s + sway * 0.65);
      ctx.lineTo(headX - 3.4 * s, -8.8 * s);
      ctx.lineTo(headX + 1.4 * s, -9.6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Светлые блики на прядях волос
      ctx.strokeStyle = 'rgba(240, 248, 255, 0.52)';
      ctx.lineWidth = 1.15 * s;
      ctx.beginPath();
      ctx.moveTo(headX + 2.5 * s, -3.4 * s);
      ctx.quadraticCurveTo(headX - 3.5 * s, -2.5 * s, headX - 12.5 * s, -3.2 * s + sway * 0.6);
      ctx.moveTo(headX + 2.0 * s, 3.2 * s);
      ctx.quadraticCurveTo(headX - 3.5 * s, 2.4 * s, headX - 12.2 * s, 3.0 * s + sway * 0.6);
      ctx.stroke();
    }

    if (state === 'heal') drawBloodFlask(ctx, s);
    drawVoidSlowAura(ctx, e, s, time);
    ctx.restore();
  }

  // =========================================================================
  // 2. TOP-DOWN МОДЕЛЬ ХАДЗИМЭ КАСИМО (kashimo — Нёи, Аура, Янтарь, Истощение)
  // =========================================================================
  function drawKashimoStaff(ctx, s, time, isAmber, isExhaust, isActive) {
    ctx.save();
    const lenBack = -20 * s;
    const lenFront = 29 * s;

    // Свечение наконечника посоха
    if (!isExhaust) {
      const pulse = 0.85 + 0.15 * Math.sin(time * 12.0);
      drawSoftGlow(
        ctx,
        lenFront - 3 * s,
        0,
        (isActive ? 16 : 11) * s * pulse,
        isAmber ? 'rgba(255, 240, 180, 0.85)' : 'rgba(185, 250, 255, 0.80)',
        isAmber ? 'rgba(250, 180, 50, 0.42)' : 'rgba(56, 210, 248, 0.38)',
        'rgba(20, 80, 160, 0)'
      );
    }

    // Длинный металлический Боевой посох Нёи
    const stG = ctx.createLinearGradient(0, -2.6 * s, 0, 2.6 * s);
    stG.addColorStop(0, isAmber ? '#fff3c4' : '#dcecf5');
    stG.addColorStop(0.5, isAmber ? '#d9a441' : '#7b93a8');
    stG.addColorStop(1, '#263140');
    ctx.fillStyle = stG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.roundRect(lenBack, -2.1 * s, lenFront - lenBack, 4.2 * s, 1.8 * s);
    ctx.fill();
    ctx.stroke();

    // Кольца-утолщения на концах посоха
    ctx.fillStyle = isAmber ? '#facc15' : '#a5c8dc';
    for (const rx of [lenBack + 2.5 * s, lenFront - 5.5 * s]) {
      ctx.beginPath();
      ctx.roundRect(rx, -3.0 * s, 3.2 * s, 6.0 * s, 1.0 * s);
      ctx.fill();
      ctx.stroke();
    }

    // Трескучие искры вдоль посоха
    if (!isExhaust) {
      const boltCol = isAmber ? '#ffd86b' : '#60efff';
      const seedBase = Math.floor(time * 16);
      drawLightningArc(ctx, 4 * s, -2 * s, lenFront, 1 * s, seedBase + 3, 4.5 * s, boltCol, 1.5 * s, 5);
      drawLightningArc(ctx, 8 * s, 2 * s, lenFront - 2 * s, -1.5 * s, seedBase + 11, 3.4 * s, '#ffffff', 0.8 * s, 5);
    }
    ctx.restore();
  }

  function drawKashimo(ctx, e, opts, anim) {
    const s = (opts && opts.bodyScale) || 1.0;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const isAmber = (e.kashimoAmberTimer || 0) > 0;
    const isExhaust = !isAmber && (e.kashimoExhaustTimer || 0) > 0;
    const hasAura = !!(e.kashimoAuraActive || isAmber);
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const sway = Math.sin(anim.step * 1.15) * (1.7 + anim.moveAmp * 2.2) * s;

    // Угол замаха посоха Нёи
    let staffAngle = 0.62 * anim.swingDir;
    let staffOffX = 9.5 * s;
    let staffOffY = 10.5 * s;
    let bodyTwist = 0;

    if (isAttack) {
      if (state === 'windup') {
        const w = easeOut(anim.t);
        staffAngle = lerp(0.55, -1.15, w) * anim.swingDir;
        bodyTwist = -0.24 * w * anim.swingDir;
      } else if (state === 'active') {
        const a = easeOut(anim.t);
        staffAngle = lerp(-1.15, 1.35, a) * anim.swingDir;
        staffOffX = (11.5 + 5.0 * a) * s;
        staffOffY = 4.5 * s * anim.swingDir;
        bodyTwist = 0.28 * a * anim.swingDir;
      } else {
        const r = easeInOut(anim.t);
        staffAngle = lerp(1.35, 0.62, r) * anim.swingDir;
        bodyTwist = 0.28 * (1 - r) * anim.swingDir;
      }
    } else if (anim.isBlocking) {
      staffAngle = PI * 0.5;
      staffOffX = 14.5 * s;
      staffOffY = 0;
    }

    ctx.save();

    // 1. Электрическая аура или сияние «Мифического зверя: Янтарь»
    if (isAmber) {
      const pulse = 0.85 + 0.15 * Math.sin(time * 13.0);
      drawSoftGlow(
        ctx,
        0,
        0,
        36 * s * pulse,
        'rgba(255, 245, 200, 0.55)',
        'rgba(96, 239, 255, 0.34)',
        'rgba(147, 51, 234, 0)'
      );
      drawSoftGlow(
        ctx,
        0,
        0,
        28 * s,
        'rgba(255, 216, 107, 0.36)',
        'rgba(168, 85, 247, 0.22)',
        'rgba(40, 10, 80, 0)'
      );
    } else if (hasAura) {
      const pulse = 0.86 + 0.14 * Math.sin(time * 11.0);
      drawSoftGlow(
        ctx,
        0,
        0,
        29 * s * pulse,
        'rgba(180, 250, 255, 0.36)',
        'rgba(56, 214, 248, 0.20)',
        'rgba(14, 65, 125, 0)'
      );
    } else if (isExhaust) {
      // Серая дымка усталости
      drawSoftGlow(
        ctx,
        -2 * s,
        0,
        24 * s,
        'rgba(148, 163, 184, 0.26)',
        'rgba(100, 116, 139, 0.14)',
        'rgba(30, 41, 59, 0)'
      );
    }

    // Трескучее кольцо молний вокруг тела (активная аура или Янтарь)
    if (hasAura) {
      const segCount = isAmber ? 6 : 4;
      const ringR = (isAmber ? 22.5 : 19.5) * s;
      const seedTick = Math.floor(time * 14);
      for (let i = 0; i < segCount; i++) {
        const a0 = time * (isAmber ? 4.2 : 2.8) + i * (TAU / segCount);
        const a1 = a0 + (TAU / segCount) * 0.85;
        const x0 = Math.cos(a0) * ringR;
        const y0 = Math.sin(a0) * ringR;
        const x1 = Math.cos(a1) * ringR;
        const y1 = Math.sin(a1) * ringR;
        const col = isAmber ? (i % 2 === 0 ? '#ffd86b' : '#c084fc') : '#60efff';
        drawLightningArc(ctx, x0, y0, x1, y1, seedTick + i * 7, 4.2 * s, col, (isAmber ? 2.4 : 1.9) * s, 5);
        drawLightningArc(ctx, x0, y0, x1, y1, seedTick + i * 7, 3.4 * s, '#ffffff', 0.85 * s, 5);
      }
    }

    ctx.rotate(bodyTwist);

    // 2. Полы белого хаори сзади
    const coatG = ctx.createLinearGradient(-15 * s, 0, 6 * s, 0);
    if (isAmber) {
      coatG.addColorStop(0, '#3a225c');
      coatG.addColorStop(0.5, '#68d4f0');
      coatG.addColorStop(1, '#fff6d6');
    } else if (hurt) {
      coatG.addColorStop(0, '#c2d8ec');
      coatG.addColorStop(1, '#ffffff');
    } else {
      coatG.addColorStop(0, '#9aa8ba');
      coatG.addColorStop(0.5, '#dde5ef');
      coatG.addColorStop(1, '#f4f7fb');
    }
    ctx.fillStyle = coatG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(2 * s, -12.8 * s);
    ctx.quadraticCurveTo(-8 * s, -14.2 * s + sway * 0.4, -15.8 * s, -9.4 * s + sway);
    ctx.quadraticCurveTo(-18.2 * s, sway * 0.9, -15.8 * s, 9.4 * s + sway);
    ctx.quadraticCurveTo(-8 * s, 14.2 * s + sway * 0.4, 2 * s, 12.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Фиолетовые отвороты и тёмный пояс-оби
    ctx.strokeStyle = isAmber ? '#c084fc' : '#5e348a';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-2 * s, -12.0 * s);
    ctx.lineTo(-13.5 * s, -8.5 * s + sway * 0.8);
    ctx.moveTo(-2 * s, 12.0 * s);
    ctx.lineTo(-13.5 * s, 8.5 * s + sway * 0.8);
    ctx.stroke();

    // 3. Боевой посох Нёи (в руках)
    ctx.save();
    ctx.translate(staffOffX, staffOffY);
    ctx.rotate(staffAngle);
    drawKashimoStaff(ctx, s, time, isAmber, isExhaust, isAttack && state === 'active');
    ctx.restore();

    // 4. Руки в широких белых рукавах
    const drawKashimoArm = (hx, hy, side) => {
      const shX = 1.2 * s;
      const shY = side * 12.2 * s;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.2 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx - 1.0 * s, hy);
      ctx.stroke();

      ctx.strokeStyle = isAmber ? '#b8f2ff' : hurt ? '#e2f0fa' : '#e6edf5';
      ctx.lineWidth = 5.4 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx - 1.0 * s, hy);
      ctx.stroke();

      ctx.fillStyle = isAmber ? '#e0f7ff' : '#f2dcd0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.2 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawKashimoArm(8.5 * s, -11.5 * s, -1);
    drawKashimoArm(staffOffX - 1.2 * s, staffOffY, 1);

    // 5. Торс: белое хаори с фиолетовыми отворотами и тёмным поясом
    const torsoG = ctx.createRadialGradient(2 * s, -2 * s, 1, 0, 0, 15.5 * s);
    if (isAmber) {
      torsoG.addColorStop(0, '#ffffff');
      torsoG.addColorStop(0.55, '#80e8ff');
      torsoG.addColorStop(1, '#4c2678');
    } else if (hurt) {
      torsoG.addColorStop(0, '#ffffff');
      torsoG.addColorStop(1, '#9fb6cc');
    } else {
      torsoG.addColorStop(0, '#f5f8fc');
      torsoG.addColorStop(0.6, '#d3dce8');
      torsoG.addColorStop(1, '#8c9bb0');
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.ellipse(0.4 * s, 0, (11.2 + anim.breathe * 0.3) * s, (14.4 + anim.breathe * 0.25) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // V-образный фиолетовый отворот спереди
    ctx.fillStyle = isAmber ? '#a855f7' : '#5b3286';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(4.2 * s, -6.5 * s);
    ctx.lineTo(10.5 * s, 0);
    ctx.lineTo(4.2 * s, 6.5 * s);
    ctx.lineTo(6.8 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 6. Голова Касимо
    const headX = 2.6 * s;
    const headR = 8.0 * s;
    if (isAmber) {
      // Сияющая «рогатая» электрическая маска/гребень Янтаря!
      const mG = ctx.createRadialGradient(headX + 2 * s, 0, 1, headX, 0, headR * 1.25);
      mG.addColorStop(0, '#ffffff');
      mG.addColorStop(0.5, '#8cefff');
      mG.addColorStop(0.85, '#c084fc');
      mG.addColorStop(1, '#4c1d95');
      ctx.fillStyle = mG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(headX, 0, headR * 1.04, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Два загнутых электрических рога/гребня
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#ffd86b';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(headX + 1.5 * s, side * 5.8 * s);
        ctx.quadraticCurveTo(headX + 8.5 * s, side * 11.2 * s, headX + 13.5 * s, side * 6.8 * s);
        ctx.quadraticCurveTo(headX + 6.5 * s, side * 7.8 * s, headX + 3.5 * s, side * 3.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Светящийся визор / третий глаз Янтаря
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.ellipse(headX + 5.2 * s, 0, 2.2 * s, 4.4 * s, 0, 0, TAU);
      ctx.fill();
    } else {
      // Обычное лицо + светло-бирюзовые волосы с двумя культовыми пучками по бокам!
      const skinG = ctx.createRadialGradient(headX + 2.2 * s, -1 * s, 1, headX, 0, headR);
      skinG.addColorStop(0, hurt ? '#ffffff' : '#f7e1d4');
      skinG.addColorStop(1, hurt ? '#d8c4c4' : '#d2b2a0');
      ctx.fillStyle = skinG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.arc(headX, 0, headR, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Два культовых объёмных бирюзовых пучка по бокам
      const hairG = ctx.createRadialGradient(headX, -1.5 * s, 1, headX - 1 * s, 0, headR * 1.5);
      hairG.addColorStop(0, hurt ? '#e0faff' : '#9ef4ff');
      hairG.addColorStop(0.55, hurt ? '#9be8f5' : '#4ad0e8');
      hairG.addColorStop(1, '#1e7894');

      for (const side of [-1, 1]) {
        const bx = headX - 1.5 * s;
        const by = side * 9.8 * s;
        ctx.fillStyle = hairG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.ellipse(bx, by, 4.6 * s, 4.0 * s, side * 0.25, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Тёмная перевязка-лента на пучке
        ctx.strokeStyle = '#1b1824';
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        ctx.moveTo(bx + 2.2 * s, by - side * 2.5 * s);
        ctx.lineTo(bx - 2.0 * s, by - side * 1.8 * s);
        ctx.stroke();
      }

      // Основная масса бирюзовых волос с колючей чёлкой
      ctx.fillStyle = hairG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(headX + 5.8 * s, -5.4 * s);
      ctx.lineTo(headX + 8.8 * s, -2.5 * s);
      ctx.lineTo(headX + 5.5 * s, 0);
      ctx.lineTo(headX + 8.8 * s, 2.5 * s);
      ctx.lineTo(headX + 5.6 * s, 5.4 * s);
      ctx.lineTo(headX + 1.5 * s, 8.6 * s);
      ctx.lineTo(headX - 4.5 * s, 7.8 * s);
      ctx.lineTo(headX - 9.2 * s, 3.8 * s);
      ctx.lineTo(headX - 7.5 * s, 0);
      ctx.lineTo(headX - 9.2 * s, -3.8 * s);
      ctx.lineTo(headX - 4.5 * s, -7.8 * s);
      ctx.lineTo(headX + 1.5 * s, -8.6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Заряженная фиолетовая Молния Касимо (удержание ПКМ, 0.85с): сочная фиолетовая зарядка вокруг тела и посоха
    if ((state === 'kashimo_rmb_hold' || state === 'kashimo_e_hold') && (e.kashimoChargeTimer || 0) >= 0.16) {
      const kProg = clamp((e.kashimoChargeTimer - 0.16) / 0.69, 0, 1);
      const pulse = 0.84 + 0.16 * Math.sin(time * 30);
      const seedBase = Math.floor(time * 24);
      const tipX = staffOffX + Math.cos(staffAngle) * 27 * s;
      const tipY = staffOffY + Math.sin(staffAngle) * 27 * s;
      ctx.save();

      // Ярко-фиолетовый + белый ореол вокруг тела и посоха
      drawSoftGlow(
        ctx,
        0,
        0,
        (24 + kProg * 20) * s * pulse,
        'rgba(250, 236, 255, 0.72)',
        'rgba(184, 77, 255, 0.48)',
        'rgba(88, 28, 135, 0)'
      );
      drawSoftGlow(
        ctx,
        tipX,
        tipY,
        (14 + kProg * 16) * s * pulse,
        'rgba(255, 255, 255, 0.92)',
        'rgba(192, 84, 255, 0.62)',
        'rgba(126, 34, 206, 0)'
      );

      // Внешнее кольцо прогресса заряда
      ctx.strokeStyle = 'rgba(184, 77, 255, 0.35)';
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 25.5 * s, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = '#d896ff';
      ctx.lineWidth = 3.0 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 25.5 * s, -PI * 0.5, -PI * 0.5 + TAU * kProg);
      ctx.stroke();

      // Внутреннее вращающееся фиолетовое кольцо
      ctx.save();
      ctx.rotate(-time * 5.2);
      ctx.strokeStyle = 'rgba(240, 196, 255, 0.75)';
      ctx.lineWidth = 1.4 * s;
      ctx.setLineDash([6 * s, 5 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, (19 + kProg * 3) * s, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 6 стягивающихся фиолетово-белых дуг от периметра к телу и наконечнику посоха
      for (let i = 0; i < 6; i++) {
        const a0 = time * 4.8 + (TAU / 6) * i;
        const rOut = (23 + kProg * 13) * s;
        const x0 = Math.cos(a0) * rOut;
        const y0 = Math.sin(a0) * rOut;
        const toTip = i % 2 === 0;
        const tx = toTip ? tipX : Math.cos(a0 + 0.9) * 11 * s;
        const ty = toTip ? tipY : Math.sin(a0 + 0.9) * 11 * s;
        drawLightningArc(ctx, x0, y0, tx, ty, seedBase + i * 7, (5.2 + kProg * 2.5) * s, '#b84dff', 2.6 * s, 5);
        drawLightningArc(ctx, x0, y0, tx, ty, seedBase + i * 7, (3.8 + kProg * 1.8) * s, '#ffffff', 1.0 * s, 5);
      }

      // Ослепительная искра-звезда на наконечнике посоха при высоком заряде
      if (kProg > 0.35) {
        const starR = (7 + kProg * 10) * s * pulse;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(tipX + starR, tipY);
        ctx.lineTo(tipX + 1.8 * s, tipY + 1.8 * s);
        ctx.lineTo(tipX, tipY + starR * 0.7);
        ctx.lineTo(tipX - 1.8 * s, tipY + 1.8 * s);
        ctx.lineTo(tipX - starR, tipY);
        ctx.lineTo(tipX - 1.8 * s, tipY - 1.8 * s);
        ctx.lineTo(tipX, tipY - starR * 0.7);
        ctx.lineTo(tipX + 1.8 * s, tipY - 1.8 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Затухающие искры при Истощении
    if (isExhaust && Math.sin(time * 9.0) > 0.35) {
      drawLightningArc(ctx, -6 * s, -8 * s, 4 * s, -12 * s, Math.floor(time * 8), 2.5 * s, 'rgba(148, 210, 224, 0.55)', 1.2 * s, 4);
    }

    if (state === 'heal') drawBloodFlask(ctx, s);
    drawVoidSlowAura(ctx, e, s, time);
    ctx.restore();
  }

  // =========================================================================
  // 3. TOP-DOWN МОДЕЛЬ КИНДЗИ ХАКАРИ (hakari — Стойки, Щит, Джекпот)
  // =========================================================================
  const HAKARI_STANCE_STYLE = {
    phys: { inner: 'rgba(255, 226, 150, 0.85)', mid: 'rgba(249, 115, 22, 0.45)', stroke: '#fb923c' },
    mag: { inner: 'rgba(220, 200, 255, 0.85)', mid: 'rgba(139, 92, 246, 0.45)', stroke: '#a855f7' },
    pure: { inner: 'rgba(240, 255, 245, 0.90)', mid: 'rgba(74, 222, 128, 0.48)', stroke: '#4ade80' }
  };

  function drawHakari(ctx, e, opts, anim) {
    const s = (opts && opts.bodyScale) || 1.0;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const isJackpot = (e.hakariJackpotTimer || 0) > 0;
    const isBuff = (e.hakariBuffTimer || 0) > 0;
    const isGambleStance = (e.hakariGambleStanceTimer || 0) > 0 || state === 'hakari_gamble_stance';
    const isTripleFever = (e.hakariTripleTimer || 0) > 0;
    const hasShield = (e.hakariShieldHp || 0) > 0 && (e.hakariShieldTimer || 0) > 0;

    // Трёхцветная переливающаяся аура Стойки Ва-Банк / Тройного Кулака (СТРОГО без цифр Банка!)
    const triRgb = ['46, 255, 138', '255, 59, 92', '184, 77, 255']; // #2eff8a / #ff3b5c / #b84dff
    const triHex = ['#2eff8a', '#ff3b5c', '#b84dff'];
    if (isGambleStance || isTripleFever) {
      const phaseIdx = Math.floor(time * (isGambleStance ? 14 : 8)) % 3;
      const nextIdx = (phaseIdx + 1) % 3;
      const pulse = 0.74 + 0.26 * Math.sin(time * (isGambleStance ? 22 : 13));
      ctx.save();

      // Переливающийся трёхцветный ореол под Хакари (без shadowBlur)
      drawSoftGlow(
        ctx,
        0,
        0,
        (isGambleStance ? 38 : 33) * s * (0.94 + 0.1 * pulse),
        `rgba(${triRgb[phaseIdx]}, ${(isGambleStance ? 0.44 : 0.34).toFixed(3)})`,
        `rgba(${triRgb[nextIdx]}, ${(isGambleStance ? 0.28 : 0.22).toFixed(3)})`,
        'rgba(14, 8, 24, 0)'
      );

      // Внешнее и внутреннее встречно вращающиеся вихревые кольца из 3 стоек
      const outerRad = (isGambleStance ? 29.5 : 25.5) * s * (0.94 + 0.09 * pulse);
      const innerRad = (isGambleStance ? 22.5 : 20.0) * s;
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const colIdx = (k + phaseIdx) % 3;
        const a0 = time * (isGambleStance ? 7.2 : 4.6) + (k * TAU) / 3;
        const a1 = a0 + TAU * (isGambleStance ? 0.26 : 0.22);

        // Внешний мягкий ореол дуги
        ctx.strokeStyle = `rgba(${triRgb[colIdx]}, ${(isGambleStance ? 0.32 : 0.24).toFixed(3)})`;
        ctx.lineWidth = (isGambleStance ? 7.4 : 5.4) * s;
        ctx.beginPath();
        ctx.arc(0, 0, outerRad, a0, a1);
        ctx.stroke();

        // Яркая резкая дуга
        ctx.strokeStyle = `rgba(${triRgb[colIdx]}, ${(isGambleStance ? 0.94 : 0.82).toFixed(3)})`;
        ctx.lineWidth = (isGambleStance ? 3.0 : 2.2) * s;
        ctx.stroke();

        // Внутренняя встречная дуга с белым бликом
        const b0 = -time * (isGambleStance ? 5.8 : 3.6) + (k * TAU) / 3;
        ctx.strokeStyle = `rgba(${triRgb[(colIdx + 1) % 3]}, ${(isGambleStance ? 0.82 : 0.65).toFixed(3)})`;
        ctx.lineWidth = (isGambleStance ? 2.0 : 1.5) * s;
        ctx.beginPath();
        ctx.arc(0, 0, innerRad, b0, b0 + TAU * 0.19);
        ctx.stroke();
      }

      // Вихревые трёхцветные искры вокруг Хакари
      const sparkCount = isGambleStance ? 9 : 6;
      for (let k = 0; k < sparkCount; k++) {
        const spA = time * (isGambleStance ? 6.4 : 4.2) + k * (TAU / sparkCount);
        const spR = (isGambleStance ? 24 + (k % 3) * 5.2 : 21 + (k % 2) * 4.5) * s;
        const sx = Math.cos(spA) * spR;
        const sy = Math.sin(spA) * spR;
        const tx = Math.cos(spA - 0.24) * (spR - 1.5 * s);
        const ty = Math.sin(spA - 0.24) * (spR - 1.5 * s);
        ctx.strokeStyle = triHex[(k + phaseIdx) % 3];
        ctx.lineWidth = (isGambleStance ? 2.2 : 1.7) * s;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, (isGambleStance ? 1.5 : 1.15) * s, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const stanceKey =
      (e.hakariStanceTimer || 0) > 0 && HAKARI_STANCE_STYLE[e.hakariStance]
        ? e.hakariStance
        : HAKARI_STANCE_STYLE[e.hakariLastHitMode]
          ? e.hakariLastHitMode
          : 'phys';
    const stanceCol = HAKARI_STANCE_STYLE[stanceKey];
    const sway = Math.sin(anim.step * 1.15) * (1.7 + anim.moveAmp * 2.2) * s;

    // Боксёрская поочерёдная анимация ударов кулаками
    const punchSide = anim.swingDir;
    let bodyTwist = 0;
    let lFistX = 9.8 * s;
    let lFistY = -11.5 * s;
    let rFistX = 11.4 * s;
    let rFistY = 11.0 * s;
    let punchExt = 0;

    if (isAttack) {
      if (state === 'windup') {
        const w = easeOut(anim.t);
        punchExt = -0.45 * w;
        bodyTwist = -punchSide * 0.24 * w;
      } else if (state === 'active') {
        const a = easeOut(anim.t);
        punchExt = lerp(-0.2, 1.0, a);
        bodyTwist = punchSide * 0.28 * a;
      } else {
        const r = easeInOut(anim.t);
        punchExt = lerp(1.0, 0, r);
        bodyTwist = punchSide * 0.28 * (1 - r);
      }
      if (punchSide > 0) {
        rFistX = (11.2 + 13.8 * punchExt) * s;
        rFistY = (10.5 - 6.0 * Math.max(0, punchExt)) * s;
        lFistX = (8.8 - 3.6 * Math.max(0, punchExt)) * s;
        lFistY = -12.0 * s;
      } else {
        lFistX = (11.2 + 13.8 * punchExt) * s;
        lFistY = (-10.5 + 6.0 * Math.max(0, punchExt)) * s;
        rFistX = (8.8 - 3.6 * Math.max(0, punchExt)) * s;
        rFistY = 12.0 * s;
      }
    } else if (isGambleStance) {
      // Плотная провокационная боксёрская стойка «Ва-Банк»
      const guardBob = Math.sin(time * 12) * 1.1 * s;
      lFistX = 13.6 * s + guardBob;
      lFistY = -7.2 * s;
      rFistX = 14.4 * s - guardBob;
      rFistY = 7.2 * s;
    } else if (anim.isBlocking) {
      lFistX = 14.0 * s;
      lFistY = -5.5 * s;
      rFistX = 14.0 * s;
      rFistY = 5.5 * s;
    } else {
      const walkSwing = Math.sin(anim.step) * 2.6 * anim.moveAmp * s;
      lFistX += walkSwing;
      rFistX -= walkSwing;
    }

    ctx.save();

    // 1. Аура Джекпота (яркая изумрудно-зелёная и золотая бесконечная проклятая энергия + вихрь фишек!)
    if (isJackpot) {
      const pulse = 0.86 + 0.14 * Math.sin(time * 11.0);
      drawSoftGlow(
        ctx,
        0,
        0,
        38 * s * pulse,
        'rgba(187, 247, 208, 0.56)',
        'rgba(74, 222, 128, 0.36)',
        'rgba(16, 100, 48, 0)'
      );
      drawSoftGlow(
        ctx,
        0,
        0,
        26 * s,
        'rgba(254, 240, 138, 0.44)',
        'rgba(250, 204, 21, 0.24)',
        'rgba(120, 80, 10, 0)'
      );

      // Вращающееся изумрудное кольцо и вихрь золотых фишек
      ctx.save();
      ctx.rotate(time * 3.4);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.78)';
      ctx.lineWidth = 2.0 * s;
      ctx.setLineDash([8 * s, 6 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, 24 * s, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 6; i++) {
        const a = i * (TAU / 6) + Math.sin(time * 4 + i) * 0.15;
        const fr = (22 + (i % 2) * 5.5) * s;
        const fx = Math.cos(a) * fr;
        const fy = Math.sin(a) * fr;
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#4ade80';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.7 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (isBuff) {
      // Куш силы 3-3-3: золотистая аура
      drawSoftGlow(
        ctx,
        0,
        0,
        28 * s,
        'rgba(254, 240, 138, 0.42)',
        'rgba(250, 204, 21, 0.20)',
        'rgba(120, 80, 10, 0)'
      );
    }

    ctx.rotate(bodyTwist);

    // Скоростной трёхцветный шлейф при беге или ударах в режиме «Тройной Кулак (Лихорадка)»
    if (isTripleFever && (anim.moveAmp > 0.14 || isAttack)) {
      ctx.save();
      const trailLen = (isAttack ? 34 : 26) * s * clamp(anim.moveAmp + (isAttack ? 0.75 : 0), 0.35, 1.25);
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const ty = (k - 1) * 7.8 * s;
        const tg = ctx.createLinearGradient(-4 * s, ty, -4 * s - trailLen, ty);
        tg.addColorStop(0, `rgba(${triRgb[k]}, 0.72)`);
        tg.addColorStop(0.55, `rgba(${triRgb[k]}, 0.32)`);
        tg.addColorStop(1, `rgba(${triRgb[k]}, 0)`);
        ctx.strokeStyle = tg;
        ctx.lineWidth = 3.6 * s;
        ctx.beginPath();
        ctx.moveTo(-4 * s, ty);
        ctx.lineTo(-4 * s - trailLen, ty + Math.sin(time * 16 + k * 2) * 2.2 * s);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Полы тёмного пиджака/куртки нараспашку
    const coatG = ctx.createLinearGradient(-15 * s, 0, 6 * s, 0);
    coatG.addColorStop(0, hurt ? '#b4bcc8' : '#11131a');
    coatG.addColorStop(0.55, hurt ? '#ced6e2' : '#1d202b');
    coatG.addColorStop(1, hurt ? '#e6ecf5' : '#2a2f3e');
    ctx.fillStyle = coatG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(2 * s, -13.0 * s);
    ctx.quadraticCurveTo(-8 * s, -14.6 * s + sway * 0.4, -15.2 * s, -9.6 * s + sway);
    ctx.quadraticCurveTo(-17.5 * s, sway * 0.9, -15.2 * s, 9.6 * s + sway);
    ctx.quadraticCurveTo(-8 * s, 14.6 * s + sway * 0.4, 2 * s, 13.0 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Руки и крепкие кулаки с цветной аурой стойки
    const drawHakariArm = (fx, fy, side, isLead) => {
      const shX = 1.4 * s;
      const shY = side * 12.6 * s;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.4 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(fx - 1.2 * s, fy);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#c8d2e0' : '#222634';
      ctx.lineWidth = 5.6 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(fx - 1.2 * s, fy);
      ctx.stroke();

      // Цветная аура стойки на кулаке (Тройной Кулак / Ва-Банк / Джекпот / обычная стойка)
      const pulse = 0.88 + 0.12 * Math.sin(time * 9.5 + side * 2.0);
      const glowR = (isLead && state === 'active' ? 14.5 : 9.8) * s * pulse;
      if (isTripleFever) {
        // Кулаки горят всеми тремя цветами одновременно!
        for (let k = 0; k < 3; k++) {
          const oa = time * 6.5 * side + k * (TAU / 3);
          const ox = fx + Math.cos(oa) * 2.6 * s;
          const oy = fy + Math.sin(oa) * 2.6 * s;
          drawSoftGlow(
            ctx,
            ox,
            oy,
            glowR * 1.15,
            `rgba(${triRgb[k]}, 0.72)`,
            `rgba(${triRgb[k]}, 0.32)`,
            `rgba(${triRgb[k]}, 0)`
          );
        }
        drawSoftGlow(ctx, fx, fy, glowR * 0.65, 'rgba(255, 255, 255, 0.88)', 'rgba(255, 255, 255, 0.25)', 'rgba(255, 255, 255, 0)');
      } else if (isGambleStance) {
        const gIdx = Math.floor(time * 14 + (side > 0 ? 1 : 0)) % 3;
        drawSoftGlow(
          ctx,
          fx,
          fy,
          glowR * 1.18,
          'rgba(255, 255, 255, 0.78)',
          `rgba(${triRgb[gIdx]}, 0.56)`,
          `rgba(${triRgb[gIdx]}, 0)`
        );
      } else if (isJackpot) {
        drawSoftGlow(ctx, fx, fy, glowR * 1.15, 'rgba(220, 255, 232, 0.88)', 'rgba(74, 222, 128, 0.52)', 'rgba(20, 100, 50, 0)');
      } else {
        drawSoftGlow(ctx, fx, fy, glowR, stanceCol.inner, stanceCol.mid, 'rgba(20, 12, 30, 0)');
      }

      // Крепкий сжатый кулак
      const fistG = ctx.createRadialGradient(fx + 1 * s, fy - 1 * s, 0.5 * s, fx, fy, 4.4 * s);
      fistG.addColorStop(0, hurt ? '#ffffff' : '#f8dfd0');
      fistG.addColorStop(1, hurt ? '#d8c0c0' : '#c8a28e');
      ctx.fillStyle = fistG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4.3 * s, 3.7 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Кольца стойки вокруг кулака
      if (isTripleFever) {
        // Трёхслойная вращающаяся дуга (зелёный / красный / фиолетовый) вокруг каждого кулака
        for (let k = 0; k < 3; k++) {
          const rArc = (5.8 + k * 1.85) * s;
          const dir = k % 2 === 0 ? 1 : -1;
          const a0 = time * (6.2 + k * 1.6) * side * dir + k * 2.1;
          ctx.strokeStyle = triHex[k];
          ctx.lineWidth = 1.55 * s;
          ctx.beginPath();
          ctx.arc(fx, fy, rArc, a0, a0 + 2.35);
          ctx.stroke();
        }
        // Трёхцветный ударный веер при активном ударе
        if (isLead && state === 'active') {
          for (let k = 0; k < 3; k++) {
            const oy = (k - 1) * 3.1 * s;
            const tg = ctx.createLinearGradient(fx - 20 * s, fy + oy, fx + 6 * s, fy + oy);
            tg.addColorStop(0, `rgba(${triRgb[k]}, 0)`);
            tg.addColorStop(0.55, `rgba(${triRgb[k]}, 0.85)`);
            tg.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
            ctx.strokeStyle = tg;
            ctx.lineWidth = 2.6 * s;
            ctx.beginPath();
            ctx.moveTo(fx - 19 * s, fy + oy);
            ctx.lineTo(fx + 5 * s, fy + oy * 0.45);
            ctx.stroke();
          }
        }
      } else {
        ctx.strokeStyle = isJackpot ? '#facc15' : stanceCol.stroke;
        ctx.lineWidth = 1.35 * s;
        ctx.beginPath();
        ctx.arc(fx, fy, 6.2 * s, time * 5 * side, time * 5 * side + 2.2);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawHakariArm(lFistX, lFistY, -1, isAttack && punchSide < 0);
    drawHakariArm(rFistX, rFistY, 1, isAttack && punchSide > 0);

    // 4. Торс: тёмный пиджак нараспашку поверх светлой рубашки + золотая пряжка
    const torsoG = ctx.createRadialGradient(2.5 * s, -2 * s, 1, 0, 0, 16 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#e2e8f2');
      torsoG.addColorStop(1, '#5c6678');
    } else {
      torsoG.addColorStop(0, '#303546');
      torsoG.addColorStop(0.55, '#1d202c');
      torsoG.addColorStop(1, '#10121a');
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0, (11.6 + anim.breathe * 0.3) * s, (15.0 + anim.breathe * 0.25) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Светлая футболка/рубашка в вырезе пиджака нараспашку
    ctx.fillStyle = hurt ? '#ffffff' : '#ece9e4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4.0 * s, -5.0 * s);
    ctx.lineTo(11.6 * s, -3.2 * s);
    ctx.lineTo(11.6 * s, 3.2 * s);
    ctx.lineTo(4.0 * s, 5.0 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотая пряжка ремня спереди
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.roundRect(9.2 * s, -2.2 * s, 2.8 * s, 4.4 * s, 0.7 * s);
    ctx.fill();
    ctx.stroke();

    // 5. Голова Хакари: короткие светлые / золотисто-пепельные волосы
    const headX = 2.6 * s;
    const headR = 8.1 * s;
    const skinG = ctx.createRadialGradient(headX + 2.2 * s, -1.2 * s, 1, headX, 0, headR);
    skinG.addColorStop(0, hurt ? '#ffffff' : '#f5ddd0');
    skinG.addColorStop(1, hurt ? '#d8c2c2' : '#cda996');
    ctx.fillStyle = skinG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Короткие светлые волосы с фактурным начёсом
    const hairG = ctx.createRadialGradient(headX + 1 * s, -1 * s, 1, headX - 1 * s, 0, headR * 1.35);
    if (hurt) {
      hairG.addColorStop(0, '#ffffff');
      hairG.addColorStop(1, '#e6d8b4');
    } else {
      hairG.addColorStop(0, '#f3e4bc');
      hairG.addColorStop(0.58, '#d4bc84');
      hairG.addColorStop(1, '#8c7446');
    }
    ctx.fillStyle = hairG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(headX + 5.2 * s, -5.6 * s);
    ctx.lineTo(headX + 7.2 * s, -2.4 * s);
    ctx.lineTo(headX + 5.6 * s, 0);
    ctx.lineTo(headX + 7.2 * s, 2.4 * s);
    ctx.lineTo(headX + 5.2 * s, 5.6 * s);
    ctx.lineTo(headX + 0.5 * s, 8.4 * s);
    ctx.lineTo(headX - 5.2 * s, 7.6 * s);
    ctx.lineTo(headX - 8.2 * s, 3.2 * s);
    ctx.lineTo(headX - 8.5 * s, -3.2 * s);
    ctx.lineTo(headX - 5.2 * s, -7.6 * s);
    ctx.lineTo(headX + 0.5 * s, -8.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 6. Изумрудно-золотой щит казино (1-1-1 Страховка)
    if (hasShield) {
      ctx.save();
      ctx.rotate(-bodyTwist + time * 1.5);
      const shR = 22.0 * s;
      drawSoftGlow(ctx, 0, 0, shR * 1.15, 'rgba(74, 222, 128, 0.12)', 'rgba(74, 222, 128, 0.22)', 'rgba(16, 80, 40, 0)');
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.88)';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i * (TAU / 6);
        const px = Math.cos(a) * shR;
        const py = Math.sin(a) * shR;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.arc(0, 0, shR - 3.2 * s, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (state === 'heal') drawBloodFlask(ctx, s);
    drawVoidSlowAura(ctx, e, s, time);
    ctx.restore();
  }

  // =========================================================================
  // 4. ПОВЕРЖЕННЫЕ МОДЕЛИ (drawDead)
  // =========================================================================
  function drawDead(ctx, e, opts) {
    if (!handles(e)) return;
    const s = (opts && opts.bodyScale) || 1.0;
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.52);

    const pool = ctx.createRadialGradient(0, 2, 3, 0, 2, 26 * s);
    if (e.heroClass === 'mahito') {
      pool.addColorStop(0, 'rgba(92, 34, 146, 0.60)');
      pool.addColorStop(0.65, 'rgba(32, 12, 54, 0.34)');
      pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (e.heroClass === 'kashimo') {
      pool.addColorStop(0, 'rgba(42, 134, 158, 0.56)');
      pool.addColorStop(0.65, 'rgba(14, 42, 58, 0.30)');
      pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      pool.addColorStop(0, 'rgba(34, 118, 72, 0.56)');
      pool.addColorStop(0.65, 'rgba(16, 44, 30, 0.30)');
      pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(0, 2, 26 * s, 16 * s, 0, 0, TAU);
    ctx.fill();

    // Поверженный силуэт
    ctx.fillStyle = e.heroClass === 'kashimo' ? '#cfd8e4' : '#1b1f2c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-2 * s, 0, 17 * s, 10 * s, 0.1, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Голова
    const hairCol = e.heroClass === 'mahito' ? '#9cb0c8' : e.heroClass === 'kashimo' ? '#4ad0e8' : '#d4bc84';
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.arc(13 * s, 0.5 * s, 6.8 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // =========================================================================
  // 5. ТЕРРИТОРИЯ МАХИТО «САМОВОПЛОЩЕНИЕ СОВЕРШЕНСТВА» (mahito_domain, fullMap)
  // =========================================================================
  function drawMahitoHandSilhouette(ctx, x, y, ang, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(scale, scale);

    // Ладонь и запястье
    ctx.fillStyle = 'rgba(26, 12, 42, 0.88)';
    ctx.strokeStyle = 'rgba(200, 162, 248, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 14);
    ctx.lineTo(-7, 2);
    // 5 растопыренных пальцев
    ctx.lineTo(-13, -6);
    ctx.lineTo(-9, -8);
    ctx.lineTo(-6, -1);
    ctx.lineTo(-7, -14);
    ctx.lineTo(-3.5, -15);
    ctx.lineTo(-2, -3);
    ctx.lineTo(-0.5, -17);
    ctx.lineTo(3, -17);
    ctx.lineTo(2.5, -3);
    ctx.lineTo(6.5, -14);
    ctx.lineTo(9.5, -12.5);
    ctx.lineTo(6.5, -1);
    ctx.lineTo(12, -7);
    ctx.lineTo(14, -4);
    ctx.lineTo(7, 4);
    ctx.lineTo(6, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Жуткая анимированная рука, вылезающая прямо из фиолетовой трещины в полу арены (0 shadowBlur!)
  function drawMahitoFloorHand(ctx, x, y, rot, scale, t, seed, emerge) {
    if (emerge <= 0.02) return;
    const s = scale * (0.55 + 0.45 * emerge);
    const rise = (1 - emerge) * 14;
    const sway = Math.sin(t * 2.9 + seed * 1.7) * 0.14;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // 1. Тёмно-фиолетовая трещина-разлом на полу, из которой тянется рука
    drawSoftGlow(
      ctx,
      0,
      8 * scale,
      20 * scale * emerge,
      'rgba(168, 85, 247, 0.34)',
      'rgba(88, 28, 135, 0.16)',
      'rgba(18, 6, 30, 0)'
    );
    ctx.fillStyle = 'rgba(11, 5, 18, 0.90)';
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.62)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, 9 * scale, 13.5 * scale * emerge, 4.6 * scale * emerge, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Короткие боковые трещины от разлома
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.42)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-12 * scale * emerge, 9 * scale);
    ctx.lineTo(-19 * scale * emerge, 11.5 * scale);
    ctx.moveTo(12 * scale * emerge, 9 * scale);
    ctx.lineTo(18 * scale * emerge, 6.5 * scale);
    ctx.stroke();

    // 2. Вылезающее запястье и растопыренная ладонь с шевелящимися пальцами
    ctx.translate(0, rise);
    ctx.rotate(sway);
    ctx.scale(s, s);

    // 5 шевелящихся пальцев (каждый со своей фазой)
    const fingers = [
      { bx: -6.8, by: 0.5, a: -0.95, len: 10.5, w: 2.3 },
      { bx: -4.2, by: -2.2, a: -0.38, len: 13.5, w: 2.3 },
      { bx: -0.4, by: -3.2, a: -0.02, len: 15.2, w: 2.4 },
      { bx: 3.5, by: -2.2, a: 0.36, len: 13.4, w: 2.2 },
      { bx: 6.4, by: 0.2, a: 0.88, len: 10.2, w: 2.0 }
    ];

    // Пальцы
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let f = 0; f < fingers.length; f++) {
      const fg = fingers[f];
      const twitch = Math.sin(t * 4.4 + seed * 2.3 + f * 1.45) * 0.24;
      const fa = fg.a + twitch;
      const midX = fg.bx + Math.sin(fa) * fg.len * 0.54;
      const midY = fg.by - Math.cos(fa) * fg.len * 0.54;
      const tipX = fg.bx + Math.sin(fa + twitch * 0.65) * fg.len;
      const tipY = fg.by - Math.cos(fa + twitch * 0.65) * fg.len;

      // Тёмный лайнарт пальца
      ctx.strokeStyle = INK;
      ctx.lineWidth = fg.w * 2.05;
      ctx.beginPath();
      ctx.moveTo(fg.bx, fg.by);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      // Бледно-сиреневая плоть пальца
      ctx.strokeStyle = '#c8bed6';
      ctx.lineWidth = fg.w * 1.15;
      ctx.beginPath();
      ctx.moveTo(fg.bx, fg.by);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();
    }

    // Ладонь и запястье
    const palmG = ctx.createLinearGradient(0, -4, 0, 11);
    palmG.addColorStop(0, '#cfc5de');
    palmG.addColorStop(0.6, '#9e92b2');
    palmG.addColorStop(1, '#3b2b4e');
    ctx.fillStyle = palmG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-5.8, 10.2);
    ctx.lineTo(-7.2, 1.2);
    ctx.quadraticCurveTo(-6.2, -4.2, 0, -4.5);
    ctx.quadraticCurveTo(6.2, -4.2, 7.2, 1.2);
    ctx.lineTo(5.8, 10.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Фирменный шов-стежок Махито на запястье
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-5.0, 5.2);
    ctx.lineTo(5.0, 5.2);
    ctx.moveTo(-2.6, 3.6);
    ctx.lineTo(-2.6, 6.8);
    ctx.moveTo(0.2, 3.6);
    ctx.lineTo(0.2, 6.8);
    ctx.moveTo(2.9, 3.6);
    ctx.lineTo(2.9, 6.8);
    ctx.stroke();

    ctx.restore();
  }

  function drawMahitoDomain(ctx, dom, t) {
    const maxDur = Math.max(0.5, dom.maxDuration || 10.0);
    const elapsed = maxDur - dom.timer;
    const enter = clamp(elapsed / 0.55, 0, 1);
    const exit = clamp(dom.timer / 0.65, 0, 1);
    const alpha = Math.min(enter, exit);
    if (alpha <= 0.01) return;

    const pulse = 0.5 + 0.5 * Math.sin(t * 5.4);

    if (dom.fullMap) {
      const bounds =
        typeof getArenaBounds === 'function'
          ? getArenaBounds()
          : { w: typeof WORLD_W !== 'undefined' ? WORLD_W : 1152, h: typeof WORLD_H !== 'undefined' ? WORLD_H : 720 };
      const W = bounds.w;
      const H = bounds.h;
      const tile = typeof TILE !== 'undefined' ? TILE : 48;
      const cx = W * 0.5;
      const cy = H * 0.5;
      const diagR = Math.hypot(cx, cy);

      ctx.save();
      ctx.globalAlpha = alpha;

      // 1. Глубокая тёмно-фиолетовая мрачная бездна на всю арену (0.64–0.74 альфа для 100% читаемости бойцов)
      const bgG = ctx.createRadialGradient(cx, cy, diagR * 0.08, cx, cy, diagR * 1.05);
      bgG.addColorStop(0, 'rgba(26, 9, 44, 0.64)');
      bgG.addColorStop(0.54, 'rgba(38, 12, 64, 0.68)');
      bgG.addColorStop(0.84, 'rgba(24, 7, 42, 0.72)');
      bgG.addColorStop(1, 'rgba(14, 4, 26, 0.74)');
      ctx.fillStyle = bgG;
      ctx.fillRect(0, 0, W, H);

      // 2. Бледно-лиловая дымка душ, дрейфующая по арене
      for (let i = 0; i < 7; i++) {
        const a = t * 0.28 * (i % 2 === 0 ? 1 : -1) + i * (TAU / 7);
        const rx = cx + Math.cos(a) * (W * 0.28 + (i % 3) * 42);
        const ry = cy + Math.sin(a * 1.1) * (H * 0.26 + (i % 2) * 38);
        drawSoftGlow(ctx, rx, ry, 130 + (i % 3) * 35, 'rgba(192, 132, 252, 0.14)', 'rgba(126, 34, 206, 0.07)', 'rgba(24, 6, 42, 0)');
      }

      // 3. Мистический символ души в центре арены
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.45);
      ctx.strokeStyle = `rgba(216, 180, 254, ${(0.44 + pulse * 0.22).toFixed(3)})`;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(168, 85, 247, 0.52)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let k = 0; k < 8; k++) {
        const a = k * (TAU / 8);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
        ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
        ctx.stroke();
      }
      drawSoftGlow(ctx, 0, 0, 32, 'rgba(243, 232, 255, 0.36)', 'rgba(168, 85, 247, 0.18)', 'rgba(30, 8, 52, 0)');
      ctx.restore();

      // 4. ЖУТКИЕ АНИМИРОВАННЫЕ РУКИ, ТОРЧАЩИЕ ПРЯМО ИЗ ПОЛА ПО ВСЕЙ АРЕНЕ (30 шт., статичны по карте!)
      const cols = 6;
      const rows = 5;
      const padX = tile * 1.75;
      const padY = tile * 1.65;
      const spanX = Math.max(120, W - padX * 2);
      const spanY = Math.max(120, H - padY * 2);
      for (let rIdx = 0; rIdx < rows; rIdx++) {
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          const idx = rIdx * cols + cIdx;
          const jx = Math.sin(idx * 12.9898 + 1.3) * 0.26;
          const jy = Math.cos(idx * 78.233 + 2.7) * 0.26;
          const hx = padX + ((cIdx + 0.5 + jx) / cols) * spanX;
          const hy = padY + ((rIdx + 0.5 + jy) / rows) * spanY;
          // Не перекрываем центральный символ души
          if (Math.hypot(hx - cx, hy - cy) < 92) continue;
          const rot = Math.sin(idx * 4.7) * 0.42;
          const sc = 0.82 + ((idx * 17) % 10) * 0.036;
          const staggerEnter = clamp((elapsed - (idx % 6) * 0.045) / 0.38, 0, 1);
          const emerge = Math.min(easeOut(staggerEnter), exit);
          drawMahitoFloorHand(ctx, hx, hy, rot, sc, t, idx + 1, emerge);
        }
      }

      // 5. Переплетённые ладони вдоль всех 4 краёв арены
      const edgeStep = 104;
      for (let x = tile * 1.6; x < W - tile * 1.4; x += edgeStep) {
        const idx = Math.floor(x / edgeStep);
        const wv = Math.sin(t * 2.8 + idx * 1.3) * 0.14;
        drawMahitoHandSilhouette(ctx, x, tile * 0.92, PI + wv, 0.82);
        drawMahitoHandSilhouette(ctx, x, H - tile * 0.92, wv, 0.82);
      }
      for (let y = tile * 1.7; y < H - tile * 1.5; y += edgeStep) {
        const idx = Math.floor(y / edgeStep);
        const wv = Math.sin(t * 2.8 + idx * 1.7 + 1.0) * 0.14;
        drawMahitoHandSilhouette(ctx, tile * 0.92, y, PI * 0.5 + wv, 0.80);
        drawMahitoHandSilhouette(ctx, W - tile * 0.92, y, -PI * 0.5 + wv, 0.80);
      }

      // 6. Пульсирующая фиолетовая рамка границ Территории
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.52 + pulse * 0.26).toFixed(3)})`;
      ctx.lineWidth = 3.0;
      ctx.strokeRect(tile * 0.76, tile * 0.76, W - tile * 1.52, H - tile * 1.52);

      ctx.strokeStyle = `rgba(168, 85, 247, ${(0.34 + pulse * 0.18).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([12, 9]);
      ctx.strokeRect(tile * 0.94, tile * 0.94, W - tile * 1.88, H - tile * 1.88);
      ctx.setLineDash([]);

      ctx.restore();
      return;
    }

    // Фоллбэк: круговой купол (если fullMap не задан)
    const r = dom.radius || 320;
    ctx.save();
    ctx.globalAlpha = alpha;
    const domeG = ctx.createRadialGradient(dom.x, dom.y, r * 0.08, dom.x, dom.y, r);
    domeG.addColorStop(0, 'rgba(34, 10, 56, 0.68)');
    domeG.addColorStop(0.58, 'rgba(54, 16, 86, 0.52)');
    domeG.addColorStop(0.88, 'rgba(98, 30, 148, 0.36)');
    domeG.addColorStop(1, 'rgba(168, 85, 247, 0.14)');
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(dom.x, dom.y, r, 0, TAU);
    ctx.fill();

    const handCount = 24;
    for (let i = 0; i < handCount; i++) {
      const baseA = i * (TAU / handCount);
      const wave = Math.sin(t * 3.2 + i * 1.4) * 0.12;
      const hx = dom.x + Math.cos(baseA) * (r - 12);
      const hy = dom.y + Math.sin(baseA) * (r - 12);
      const handAng = baseA - PI * 0.5 + wave + (i % 2 === 0 ? 0.22 : -0.22);
      drawMahitoHandSilhouette(ctx, hx, hy, handAng, i % 2 === 0 ? 0.92 : 0.78);
    }

    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.62 + pulse * 0.30).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(dom.x, dom.y, r, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 6. ПОЛНОКАРТОВАЯ ТЕРРИТОРИЯ КАЗИНО ХАКАРИ (hakari_domain — ПОЛ + АВТОМАТЫ)
  // =========================================================================
  function drawPachinkoMachine(ctx, x, y, angle, t, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Мягкая неоновая подсветка под автоматом
    const neonHue = seed % 2 === 0 ? 'rgba(74, 222, 128, 0.28)' : 'rgba(250, 204, 21, 0.28)';
    drawSoftGlow(ctx, 0, 0, 32, neonHue, 'rgba(18, 52, 38, 0.12)', 'rgba(0, 0, 0, 0)');

    // Корпус слот-машины (вид сверху 2.5D, неразрушаемый декор)
    const bodyG = ctx.createLinearGradient(-22, -16, 22, 16);
    bodyG.addColorStop(0, '#2e1a24');
    bodyG.addColorStop(0.5, '#191c26');
    bodyG.addColorStop(1, '#0e1017');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-22, -14, 44, 28, 4);
    ctx.fill();
    ctx.stroke();

    // Тёмный внутренний обод и неоновый экранчик с 3 мини-барабанами
    ctx.fillStyle = '#091210';
    ctx.strokeStyle = seed % 2 === 0 ? '#4ade80' : '#f472b6';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-16, -9, 32, 13, 2);
    ctx.fill();
    ctx.stroke();

    // 3 мигающие цветные полоски-барабаны
    const blink = Math.floor(t * 7 + seed * 3);
    const slotCols = ['#4ade80', '#facc15', '#f472b6', '#38bdf8'];
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = slotCols[(blink + k) % slotCols.length];
      ctx.fillRect(-13 + k * 10, -6.5, 6.5, 8);
    }

    // Панель кнопок пачинко спереди
    for (let k = 0; k < 4; k++) {
      const lit = (blink + k) % 2 === 0;
      ctx.fillStyle = lit ? '#fde047' : '#854d0e';
      ctx.beginPath();
      ctx.arc(-11 + k * 7.4, 9.2, 2.2, 0, TAU);
      ctx.fill();
    }

    // Рычаг слот-машины сбоку
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(27, -4);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(27.5, -4.5, 2.8, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawHakariDomainFloor(ctx, dom, t) {
    const maxDur = Math.max(0.5, dom.maxDuration || 11.5);
    const elapsed = maxDur - dom.timer;
    const enter = clamp(elapsed / 0.45, 0, 1);
    const exit = clamp(dom.timer / 0.65, 0, 1);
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
    const diagR = Math.hypot(cx, cy);

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Неоновый тёмно-изумрудный / бордовый ковровый пол казино (~0.80 альфа — 100% читаемость бойцов!)
    const bgG = ctx.createRadialGradient(cx, cy, diagR * 0.1, cx, cy, diagR * 1.02);
    bgG.addColorStop(0, 'rgba(10, 44, 32, 0.78)');
    bgG.addColorStop(0.52, 'rgba(16, 32, 34, 0.80)');
    bgG.addColorStop(0.82, 'rgba(44, 12, 26, 0.82)');
    bgG.addColorStop(1, 'rgba(24, 6, 16, 0.84)');
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, W, H);

    // 2. Геометрический ромбовидный узор ковра казино
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.09)';
    ctx.lineWidth = 1.1;
    const step = 64;
    ctx.beginPath();
    for (let x = tile; x < W - tile; x += step) {
      for (let y = tile; y < H - tile; y += step) {
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 16, y);
        ctx.lineTo(x, y + 16);
        ctx.lineTo(x - 16, y);
        ctx.closePath();
      }
    }
    ctx.stroke();

    // 3. Золотые ковровые дорожки (крест-накрест через зал)
    ctx.fillStyle = 'rgba(122, 18, 38, 0.42)';
    ctx.fillRect(cx - 46, tile, 92, H - tile * 2);
    ctx.fillRect(tile, cy - 42, W - tile * 2, 84);

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.52)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(cx - 46, tile, 92, H - tile * 2);
    ctx.strokeRect(tile, cy - 42, W - tile * 2, 84);

    // Центральный медальон «777» на полу
    ctx.fillStyle = 'rgba(12, 48, 34, 0.65)';
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Неразрушаемые декоративные игровые автоматы (слот-машины / пачинко) по краям и вдоль дорожек
    const machines = [
      { x: W * 0.14, y: H * 0.16, a: 0.12 },
      { x: W * 0.30, y: H * 0.14, a: 0.0 },
      { x: W * 0.70, y: H * 0.14, a: 0.0 },
      { x: W * 0.86, y: H * 0.16, a: -0.12 },
      { x: W * 0.14, y: H * 0.84, a: PI - 0.12 },
      { x: W * 0.30, y: H * 0.86, a: PI },
      { x: W * 0.70, y: H * 0.86, a: PI },
      { x: W * 0.86, y: H * 0.84, a: PI + 0.12 },
      { x: W * 0.11, y: H * 0.40, a: PI * 0.5 },
      { x: W * 0.89, y: H * 0.60, a: -PI * 0.5 }
    ];
    for (let i = 0; i < machines.length; i++) {
      const m = machines[i];
      drawPachinkoMachine(ctx, m.x, m.y, m.a, t, i);
    }

    // 5. Неоновая изумрудно-золотая рамка казино с бегущими огоньками по периметру
    const pulse = 0.5 + 0.5 * Math.sin(t * 7.0);
    ctx.strokeStyle = `rgba(74, 222, 128, ${(0.55 + pulse * 0.30).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.strokeRect(tile * 0.78, tile * 0.78, W - tile * 1.56, H - tile * 1.56);

    ctx.strokeStyle = `rgba(250, 204, 21, ${(0.42 + pulse * 0.22).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(tile * 0.94, tile * 0.94, W - tile * 1.88, H - tile * 1.88);

    // Бегущие лампочки вдоль верхней и нижней кромок зала
    const bulbStep = 56;
    const phase = Math.floor(t * 9);
    for (let x = tile * 1.2; x < W - tile * 1.2; x += bulbStep) {
      const idx = Math.floor(x / bulbStep);
      const lit = (idx + phase) % 2 === 0;
      ctx.fillStyle = lit ? '#fde047' : '#4ade80';
      ctx.beginPath();
      ctx.arc(x, tile * 0.78, lit ? 3.2 : 2.1, 0, TAU);
      ctx.arc(x, H - tile * 0.78, lit ? 3.2 : 2.1, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // Анимированное неоновое табло слот-машины с 3 барабанами (поверх мира, не закрывает бойцов)
  function drawHakariSlotBoard(ctx, dom, t) {
    const maxDur = Math.max(0.5, dom.maxDuration || 11.5);
    const elapsed = maxDur - dom.timer;
    const enter = clamp(elapsed / 0.30, 0, 1);
    const exit = clamp(dom.timer / 0.55, 0, 1);
    const alpha = Math.min(enter, exit);
    if (alpha <= 0.01) return;

    const bounds = typeof getArenaBounds === 'function'
      ? getArenaBounds()
      : { w: typeof WORLD_W !== 'undefined' ? WORLD_W : 1152, h: typeof WORLD_H !== 'undefined' ? WORLD_H : 720 };
    const W = bounds.w;
    const H = bounds.h;
    const bx = W * 0.5;
    const by = 96;
    const bw = 310;
    const bh = 96;

    const spinLeft = Math.max(0, dom.casinoSpinTimer || 0);
    const resolved = !!dom.casinoResolved && spinLeft <= 0;
    const res = dom.casinoResult || '';
    const isJackpot = resolved && res === 'jackpot';

    // Настройка символов и заголовка исхода
    let targetReels = ['7', '7', '7'];
    let bannerText = 'БАРАБАНЫ ВРАЩАЮТСЯ...';
    let accent = '#4ade80';
    let accentGlow = 'rgba(74, 222, 128, 0.38)';

    if (resolved) {
      if (res === 'jackpot') {
        targetReels = ['7', '7', '7'];
        bannerText = '★ 7-7-7 ДЖЕКПОТ! БЕССМЕРТИЕ! ★';
        accent = '#fde047';
        accentGlow = 'rgba(250, 204, 21, 0.56)';
      } else if (res === 'triple3') {
        targetReels = ['3', '3', '3'];
        bannerText = '3-3-3 КУШ СИЛЫ!';
        accent = '#facc15';
        accentGlow = 'rgba(250, 204, 21, 0.42)';
      } else if (res === 'triple1') {
        targetReels = ['1', '1', '1'];
        bannerText = '1-1-1 СТРАХОВКА • ЩИТ!';
        accent = '#86efac';
        accentGlow = 'rgba(74, 222, 128, 0.42)';
      } else if (res === 'respin') {
        targetReels = ['↻', '↻', '↻'];
        bannerText = 'РЕ-СПИН! КД −50%';
        accent = '#38bdf8';
        accentGlow = 'rgba(56, 189, 248, 0.42)';
      } else {
        targetReels = ['4', '2', '9'];
        bannerText = 'ПРОМАХ! ВРАГИ В НЕУДАЧЕ';
        accent = '#f87171';
        accentGlow = 'rgba(248, 113, 113, 0.42)';
      }
    }

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Золотой дождь фишек и искр по всему экрану при Джекпоте!
    if (isJackpot) {
      const chipCount = 26;
      for (let i = 0; i < chipCount; i++) {
        const speedY = 120 + (i % 5) * 32;
        const px = ((i * 97.3 + Math.sin(t * 2.4 + i) * 28) % W + W) % W;
        const py = ((t * speedY + i * 71.9) % (H + 40)) - 20;
        const rot = t * (4.0 + (i % 3)) + i;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.fillStyle = i % 3 === 0 ? '#4ade80' : '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.2, 4.2, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(0, 0, 1.8, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Свечение позади табло
    drawSoftGlow(ctx, bx, by, bw * 0.62, accentGlow, 'rgba(10, 36, 26, 0.18)', 'rgba(0, 0, 0, 0)');

    // 3. Корпус неонового табло слот-машины
    const panelG = ctx.createLinearGradient(bx, by - bh * 0.5, bx, by + bh * 0.5);
    panelG.addColorStop(0, '#132620');
    panelG.addColorStop(0.5, '#0b1514');
    panelG.addColorStop(1, '#1a0c14');
    ctx.fillStyle = panelG;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(bx - bw * 0.5, by - bh * 0.5, bw, bh, 10);
    ctx.fill();
    ctx.stroke();

    // Внешняя золотая кайма
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx - bw * 0.5 + 4, by - bh * 0.5 + 4, bw - 8, bh - 8, 7);
    ctx.stroke();

    // 4. Бегущие лампочки по верхнему краю табло
    const bulbN = 13;
    const bulbPhase = Math.floor(t * 12);
    for (let i = 0; i < bulbN; i++) {
      const lx = bx - bw * 0.44 + (bw * 0.88 * i) / (bulbN - 1);
      const ly = by - bh * 0.5 + 1;
      const lit = (i + bulbPhase) % 2 === 0;
      ctx.fillStyle = lit ? '#fef08a' : accent;
      ctx.beginPath();
      ctx.arc(lx, ly, lit ? 3.0 : 2.0, 0, TAU);
      ctx.fill();
    }

    // 5. 3 анимированных барабана
    const reelW = 64;
    const reelH = 44;
    const reelGap = 16;
    const reelY = by - 8;
    const startX = bx - reelW - reelGap;

    for (let i = 0; i < 3; i++) {
      const rx = startX + i * (reelW + reelGap);
      // Барабаны останавливаются каскадом в последние 0.64с из 2.5с вращения
      const stopThreshold = (2 - i) * 0.32;
      const isReelSpinning = !resolved && spinLeft > stopThreshold;

      // Фон окошка барабана
      const rG = ctx.createLinearGradient(rx, reelY - reelH * 0.5, rx, reelY + reelH * 0.5);
      rG.addColorStop(0, '#070b0a');
      rG.addColorStop(0.24, '#182422');
      rG.addColorStop(0.5, '#22322e');
      rG.addColorStop(0.76, '#182422');
      rG.addColorStop(1, '#070b0a');
      ctx.fillStyle = rG;
      ctx.strokeStyle = isJackpot ? '#fde047' : '#4ade80';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(rx - reelW * 0.5, reelY - reelH * 0.5, reelW, reelH, 6);
      ctx.fill();
      ctx.stroke();

      // Клиппинг внутри окошка для честной вертикальной прокрутки цифр
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rx - reelW * 0.5 + 2, reelY - reelH * 0.5 + 2, reelW - 4, reelH - 4, 4);
      ctx.clip();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 28px Consolas, "Courier New", monospace';

      if (isReelSpinning) {
        const rollSpeed = 20 + i * 5;
        const pos = t * rollSpeed + i * 3.1;
        const digitIdx = Math.floor(pos);
        const frac = pos - digitIdx;
        const curNum = (digitIdx % 9) + 1;
        const nextNum = ((digitIdx + 1) % 9) + 1;

        ctx.fillStyle = '#a7f3d0';
        ctx.fillText(String(curNum), rx, reelY + frac * 34);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
        ctx.fillText(String(nextNum), rx, reelY + (frac - 1) * 34);
      } else {
        const sym = resolved ? targetReels[i] : String((Math.floor(t * 2 + i * 3) % 7) + 1);
        const pop = isJackpot ? 1.0 + Math.sin(t * 14 + i) * 0.08 : 1.0;
        ctx.save();
        ctx.translate(rx, reelY + 1);
        ctx.scale(pop, pop);
        ctx.fillStyle = INK;
        ctx.fillText(sym, 1.5, 1.5);
        ctx.fillStyle = accent;
        ctx.fillText(sym, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }

    // 6. Нижний неоновый баннер исхода + компактная полоска таймера спина (2.5с) / зала (9.0с)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px "Segoe UI", Tahoma, sans-serif';
    const labelWithTime = resolved
      ? `${bannerText} • ${Math.max(0, dom.timer || 0).toFixed(1)}с`
      : `${bannerText} (${spinLeft.toFixed(1)}с)`;
    ctx.fillStyle = INK;
    ctx.fillText(labelWithTime, bx + 1, by + 29);
    ctx.fillStyle = accent;
    ctx.fillText(labelWithTime, bx, by + 28);

    const barW = bw - 28;
    const barX = bx - barW * 0.5;
    const barY = by + bh * 0.5 - 9;
    const ratio = resolved
      ? clamp((dom.timer || 0) / Math.max(1, maxDur - 2.5), 0, 1)
      : clamp(1 - spinLeft / 2.5, 0, 1);
    ctx.fillStyle = 'rgba(8, 12, 11, 0.85)';
    ctx.fillRect(barX, barY, barW, 3.5);
    ctx.fillStyle = accent;
    ctx.fillRect(barX, barY, barW * ratio, 3.5);

    ctx.restore();
  }

  // =========================================================================
  // 7. РАЗРЯДЫ МОЛНИЙ КАСИМО (jjkBolts) И ОВЕРЛЕЙ-ЭФФЕКТЫ
  // =========================================================================
  function drawKashimoBolts(ctx) {
    if (typeof jjkBolts === 'undefined' || !Array.isArray(jjkBolts) || jjkBolts.length === 0) return;
    for (let i = 0; i < jjkBolts.length; i++) {
      const b = jjkBolts[i];
      if (!b || b.life <= 0) continue;
      const a = clamp(b.life / Math.max(0.01, b.maxLife || 0.28), 0, 1);
      const dx = b.x2 - b.x1;
      const dy = b.y2 - b.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const segs = clamp(Math.round(len / 34), 6, 14);
      const baseW = b.width || 4.2;
      const mainCol = b.color || '#60efff';
      const isGold = mainCol === '#ffd86b' || mainCol === '#facc15';
      const isPurple =
        mainCol === '#b84dff' ||
        mainCol === '#d896ff' ||
        mainCol === '#f0c4ff' ||
        mainCol === '#a855f7' ||
        mainCol === '#c084fc' ||
        mainCol === '#e879f9';
      const auraCol = isPurple
        ? 'rgba(184, 77, 255, 0.50)'
        : isGold
          ? 'rgba(192, 132, 252, 0.42)'
          : 'rgba(56, 189, 248, 0.42)';

      // Строим точки главного ствола молнии один раз
      const pts = [{ x: b.x1, y: b.y1 }];
      for (let s = 1; s < segs; s++) {
        const f = s / segs;
        const jag = Math.sin((b.seed || 1) * 1.7 + s * 11.3) * (13 + baseW * 1.4) * Math.sin(f * PI);
        pts.push({
          x: b.x1 + dx * f + nx * jag,
          y: b.y1 + dy * f + ny * jag
        });
      }
      pts.push({ x: b.x2, y: b.y2 });

      ctx.save();
      ctx.globalAlpha = a;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Вспышки на концах разряда
      drawSoftGlow(ctx, b.x1, b.y1, baseW * (isPurple ? 5.2 : 4.5), 'rgba(255, 255, 255, 0.82)', auraCol, 'rgba(0, 0, 0, 0)');
      drawSoftGlow(ctx, b.x2, b.y2, baseW * (isPurple ? 6.0 : 5.2), 'rgba(255, 255, 255, 0.88)', auraCol, 'rgba(0, 0, 0, 0)');

      const tracePts = () => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
      };

      // Слой 1: широкий внешний ореол (без shadowBlur!)
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = baseW * (2.6 + a * 1.2);
      tracePts();
      ctx.stroke();

      // Слой 2: насыщенный бирюзовый/янтарный/фиолетовый ствол
      ctx.strokeStyle = isPurple ? '#b84dff' : mainCol;
      ctx.lineWidth = baseW * (1.2 + a * 0.55);
      tracePts();
      ctx.stroke();

      // Дополнительный сиреневый контрастный слой для фиолетовой заряженной молнии
      if (isPurple) {
        ctx.strokeStyle = '#f0c4ff';
        ctx.lineWidth = baseW * (0.78 + a * 0.25);
        tracePts();
        ctx.stroke();
      }

      // Слой 3: ярко-белое ядро
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.3, baseW * (isPurple ? 0.52 : 0.48) * a);
      tracePts();
      ctx.stroke();

      // Мелкая обвивающая фиолетовая дуга вдоль заряженного разряда (не увеличивая его ширину!)
      if (isPurple && baseW >= 4.0) {
        drawLightningArc(ctx, b.x1, b.y1, b.x2, b.y2, (b.seed || 1) * 2.7 + 9.1, 10.5, '#e879f9', 1.6, segs);
        drawLightningArc(ctx, b.x1, b.y1, b.x2, b.y2, (b.seed || 1) * 2.7 + 9.1, 9.2, '#ffffff', 0.75, segs);
      }

      // Ветвящиеся боковые искры от узлов ствола
      const branchStep = isPurple ? 1 : 2;
      for (let k = 2; k < pts.length - 1; k += branchStep) {
        const p = pts[k];
        const side = (k + Math.floor(b.seed || 0)) % 2 === 0 ? 1 : -1;
        const bLen = Math.min(isPurple ? 36 : 48, len * (isPurple ? 0.16 : 0.22));
        const bx = p.x + (dx / len) * bLen * 0.55 + nx * side * bLen * 0.85;
        const by = p.y + (dy / len) * bLen * 0.55 + ny * side * bLen * 0.85;
        const brCol = isPurple ? (k % 2 === 0 ? '#d896ff' : '#b84dff') : mainCol;
        drawLightningArc(ctx, p.x, p.y, bx, by, (b.seed || 1) + k * 5.3, 6.0, brCol, Math.max(1.25, baseW * 0.4), 4);
        drawLightningArc(ctx, p.x, p.y, bx, by, (b.seed || 1) + k * 5.3, 4.8, '#ffffff', 0.8, 4);
      }

      ctx.restore();
    }
  }

  function drawMahitoWorm(ctx, e, opts, anim) {
    const s = ((opts && opts.bodyScale) || 1.0) * 1.5;
    const t = anim.time || 0;
    const hurt = anim.hurt;
    const moveAmp = clamp(anim.moveAmp || 0.75, 0.35, 1.15);

    ctx.save();

    // 1. Шлейф душевного дыма и искр позади Душевного Червя
    for (let sm = 0; sm < 6; sm++) {
      const ph = (t * 2.2 + sm * 0.17) % 1;
      const sx = (-28 - ph * 96) * s;
      const sy = Math.sin(t * 7.5 - sm * 1.4 - ph * 4) * (10 + ph * 14) * s;
      const sr = (8 + ph * 14) * s;
      const sa = Math.sin(ph * PI) * 0.28;
      drawSoftGlow(
        ctx,
        sx,
        sy,
        sr,
        sm % 2 === 0 ? `rgba(168, 85, 247, ${sa.toFixed(3)})` : `rgba(94, 234, 212, ${(sa * 0.85).toFixed(3)})`,
        `rgba(59, 18, 92, ${(sa * 0.45).toFixed(3)})`,
        'rgba(18, 6, 30, 0)'
      );
      if (sm % 2 === 0) {
        ctx.fillStyle = `rgba(216, 180, 254, ${(sa * 2.2).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx + 4 * s, sy - 3 * s, 1.8 * s, 0, TAU);
        ctx.fill();
      }
    }

    // 2. Расчёт позиций 9 извивающихся сегментов тела (0 = шея/голова, 8 = кончик хвоста)
    const segCount = 9;
    const segs = [];
    for (let i = 0; i < segCount; i++) {
      const f = i / (segCount - 1);
      const distBack = i * (11.2 - f * 1.8) * s;
      const waveAmp = (1.8 + Math.pow(f, 0.85) * 14.5) * moveAmp * s;
      const sy = Math.sin(t * 13.5 - i * 0.82) * waveAmp;
      const r = lerp(18.5, 6.2, Math.pow(f, 0.92)) * s;
      segs.push({ x: -distBack, y: sy, r, f });
    }

    // Мрачный душевный ореол вокруг передней части монстра
    drawSoftGlow(
      ctx,
      4 * s,
      0,
      40 * s,
      'rgba(168, 85, 247, 0.34)',
      'rgba(56, 189, 248, 0.16)',
      'rgba(16, 6, 28, 0)'
    );

    // 3. Отрисовка сегментов от хвоста к голове
    for (let i = segCount - 1; i >= 1; i--) {
      const seg = segs[i];
      const prev = segs[i - 1];
      const segAng = Math.atan2(prev.y - seg.y, prev.x - seg.x);

      ctx.save();
      ctx.translate(seg.x, seg.y);
      ctx.rotate(segAng);

      // Костяное жало на самом кончике хвоста
      if (i === segCount - 1) {
        ctx.fillStyle = hurt ? '#f3e8ff' : '#d6d0e4';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -3.6 * s);
        ctx.lineTo(-14 * s, 0);
        ctx.lineTo(0, 3.6 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Острые костяные шипы по бокам сегмента
      const spikeLen = lerp(11.5, 5.2, seg.f) * s;
      for (const side of [-1, 1]) {
        const spG = ctx.createLinearGradient(0, side * seg.r * 0.6, -4 * s, side * (seg.r + spikeLen));
        spG.addColorStop(0, hurt ? '#ffffff' : '#968da8');
        spG.addColorStop(0.55, hurt ? '#f5e8ff' : '#dbd5ea');
        spG.addColorStop(1, '#f8fafc');
        ctx.fillStyle = spG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.35;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(4.2 * s, side * (seg.r * 0.72));
        ctx.quadraticCurveTo(-1.5 * s, side * (seg.r + spikeLen * 0.55), -6.5 * s, side * (seg.r + spikeLen));
        ctx.quadraticCurveTo(-5.8 * s, side * (seg.r * 0.92), -5.2 * s, side * (seg.r * 0.65));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Основная мясистая сегментированная плоть (сине-серая / лилово-пепельная кожа Махито)
      const bodyG = ctx.createRadialGradient(2 * s, -seg.r * 0.25, 1, 0, 0, seg.r * 1.15);
      if (hurt) {
        bodyG.addColorStop(0, '#f3e8ff');
        bodyG.addColorStop(0.6, '#b794d6');
        bodyG.addColorStop(1, '#583878');
      } else if (i % 2 === 0) {
        bodyG.addColorStop(0, '#625e78');
        bodyG.addColorStop(0.55, '#3b324e');
        bodyG.addColorStop(1, '#191326');
      } else {
        bodyG.addColorStop(0, '#544a6b');
        bodyG.addColorStop(0.55, '#2f2442');
        bodyG.addColorStop(1, '#130e1e');
      }
      ctx.fillStyle = bodyG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, seg.r * 1.08, seg.r * 0.96, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Светящиеся бирюзово-фиолетовые прожилки душ
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(94, 234, 212, 0.58)' : 'rgba(192, 132, 252, 0.62)';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(-seg.r * 0.55, -seg.r * 0.42);
      ctx.lineTo(0, -seg.r * 0.14);
      ctx.lineTo(seg.r * 0.52, -seg.r * 0.36);
      ctx.moveTo(-seg.r * 0.45, seg.r * 0.46);
      ctx.lineTo(seg.r * 0.1, seg.r * 0.18);
      ctx.lineTo(seg.r * 0.48, seg.r * 0.34);
      ctx.stroke();

      // Фирменные швы-стежки Махито поперёк сегмента
      ctx.strokeStyle = '#120c18';
      ctx.lineWidth = 1.15 * s;
      ctx.beginPath();
      ctx.moveTo(0, -seg.r * 0.85);
      ctx.lineTo(0, seg.r * 0.85);
      ctx.stroke();
      for (let st = -1; st <= 1; st++) {
        const sySt = st * seg.r * 0.44;
        ctx.beginPath();
        ctx.moveTo(-2.4 * s, sySt - 0.5 * s);
        ctx.lineTo(2.4 * s, sySt + 0.5 * s);
        ctx.stroke();
      }

      // Спинной костяной гребень в центре сегмента
      ctx.fillStyle = '#cfc8de';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(3.2 * s, 0);
      ctx.lineTo(-2.2 * s, -2.6 * s);
      ctx.lineTo(-5.4 * s, 0);
      ctx.lineTo(-2.2 * s, 2.6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Жуткие мелкие глазки поглощённых душ на средних сегментах
      if (i === 2 || i === 4) {
        const eySide = i === 2 ? -1 : 1;
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(1.5 * s, eySide * seg.r * 0.45, 2.4 * s, 1.5 * s, 0.2, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#140820';
        ctx.beginPath();
        ctx.arc(2.0 * s, eySide * seg.r * 0.45, 0.9 * s, 0, TAU);
        ctx.fill();
      }

      ctx.restore();
    }

    // 4. УСТРАШАЮЩАЯ ГОЛОВА МОНСТРА-БОССА СПЕРЕДИ (seg[0])
    const head = segs[0];
    const jawOpen = 0.72 + 0.28 * Math.sin(t * 16);

    ctx.save();
    ctx.translate(head.x, head.y);

    // Искажённые тентакли-руки, тянущиеся вперёд и в стороны (2 пары)
    for (const side of [-1, 1]) {
      for (let armIdx = 0; armIdx < 2; armIdx++) {
        const wv = Math.sin(t * 12 + side * 1.4 + armIdx * 2.2) * 4.5 * s;
        const baseX = (armIdx === 0 ? 5 : -2) * s;
        const baseY = side * (armIdx === 0 ? 13 : 16) * s;
        const midX = (armIdx === 0 ? 19 : 12) * s;
        const midY = side * (armIdx === 0 ? 19 : 25) * s + wv * 0.5;
        const tipX = (armIdx === 0 ? 31 : 24) * s;
        const tipY = side * (armIdx === 0 ? 12 : 21) * s + wv;

        ctx.lineCap = 'round';
        ctx.strokeStyle = INK;
        ctx.lineWidth = (armIdx === 0 ? 6.2 : 4.8) * s;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = hurt ? '#e9d5ff' : armIdx === 0 ? '#5c5572' : '#463c5e';
        ctx.lineWidth = (armIdx === 0 ? 3.8 : 2.8) * s;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();

        // 3 острых костяных когтя на конце тентакля
        ctx.strokeStyle = '#ece8f6';
        ctx.lineWidth = 1.3 * s;
        for (let c = -1; c <= 1; c++) {
          const ca = c * 0.28 - side * 0.18;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(tipX + Math.cos(ca) * 6.5 * s, tipY + Math.sin(ca) * 6.5 * s);
          ctx.stroke();
        }
      }
    }

    // Раскрытая зубастая пасть с душевным свечением изнутри
    const mouthG = ctx.createRadialGradient(17 * s, 0, 1, 14 * s, 0, 15 * s);
    mouthG.addColorStop(0, '#c084fc');
    mouthG.addColorStop(0.45, '#581c87');
    mouthG.addColorStop(1, '#14061f');
    ctx.fillStyle = mouthG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8 * s, -11.5 * s * jawOpen);
    ctx.quadraticCurveTo(25 * s, -9.5 * s * jawOpen, 27 * s, 0);
    ctx.quadraticCurveTo(25 * s, 9.5 * s * jawOpen, 8 * s, 11.5 * s * jawOpen);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Два ряда острых костяных клыков вдоль челюстей
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.05;
    for (const side of [-1, 1]) {
      for (let f = 0; f < 4; f++) {
        const fx = (11.5 + f * 3.8) * s;
        const fy = side * (10.5 - f * 1.45) * s * jawOpen;
        const toothLen = (4.8 - f * 0.45) * s;
        ctx.beginPath();
        ctx.moveTo(fx - 1.5 * s, fy);
        ctx.lineTo(fx + 1.4 * s, fy - side * toothLen);
        ctx.lineTo(fx + 1.8 * s, fy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Массивный череп-панцирь головы со швами
    const headG = ctx.createRadialGradient(4 * s, -3 * s, 2, 0, 0, 21 * s);
    if (hurt) {
      headG.addColorStop(0, '#ffffff');
      headG.addColorStop(0.55, '#d8b4fe');
      headG.addColorStop(1, '#6b21a8');
    } else {
      headG.addColorStop(0, '#726d8a');
      headG.addColorStop(0.52, '#433859');
      headG.addColorStop(1, '#1a1228');
    }
    ctx.fillStyle = headG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(19.5 * s, -6.5 * s * jawOpen);
    ctx.quadraticCurveTo(10 * s, -18.5 * s, -5 * s, -16.8 * s);
    ctx.quadraticCurveTo(-15.5 * s, -11 * s, -14 * s, 0);
    ctx.quadraticCurveTo(-15.5 * s, 11 * s, -5 * s, 16.8 * s);
    ctx.quadraticCurveTo(10 * s, 18.5 * s, 19.5 * s, 6.5 * s * jawOpen);
    ctx.quadraticCurveTo(14.5 * s, 0, 19.5 * s, -6.5 * s * jawOpen);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Проступающие светящиеся прожилки душ и крестовой шов на черепе
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.72)';
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(-8 * s, -9 * s);
    ctx.lineTo(2 * s, -3 * s);
    ctx.lineTo(11 * s, -6 * s);
    ctx.moveTo(-8 * s, 9 * s);
    ctx.lineTo(2 * s, 3 * s);
    ctx.lineTo(11 * s, 6 * s);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45 * s;
    ctx.beginPath();
    ctx.moveTo(-10 * s, 0);
    ctx.lineTo(13 * s, 0);
    ctx.stroke();
    for (let st = -2; st <= 2; st++) {
      const sxSt = st * 4.4 * s;
      ctx.beginPath();
      ctx.moveTo(sxSt, -2.5 * s);
      ctx.lineTo(sxSt, 2.5 * s);
      ctx.stroke();
    }

    // Множество светящихся жутких глаз (6 разноразмерных глаз на голове!)
    const wormEyes = [
      { x: 10.5, y: -7.2, r: 3.1, col: '#f0abfc', glow: 'rgba(192, 132, 252, 0.75)' },
      { x: 10.5, y: 7.2, r: 3.1, col: '#f0abfc', glow: 'rgba(192, 132, 252, 0.75)' },
      { x: 4.2, y: -11.4, r: 2.1, col: '#67e8f9', glow: 'rgba(94, 234, 212, 0.65)' },
      { x: 4.2, y: 11.4, r: 2.1, col: '#67e8f9', glow: 'rgba(94, 234, 212, 0.65)' },
      { x: 2.5, y: -4.2, r: 1.75, col: '#ffffff', glow: 'rgba(232, 121, 249, 0.65)' },
      { x: -1.5, y: 5.0, r: 1.85, col: '#ffffff', glow: 'rgba(103, 232, 249, 0.65)' }
    ];
    for (let ei = 0; ei < wormEyes.length; ei++) {
      const we = wormEyes[ei];
      drawSoftGlow(ctx, we.x * s, we.y * s, we.r * 2.5 * s, '#ffffff', we.glow, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = we.col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(we.x * s, we.y * s, we.r * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14061f';
      ctx.beginPath();
      ctx.arc((we.x + 0.7) * s, we.y * s, we.r * 0.42 * s, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  function drawKashimoDragonEffects(ctx, t) {
    if (typeof jjkSuperEffects === 'undefined' || !Array.isArray(jjkSuperEffects)) return;
    for (let i = 0; i < jjkSuperEffects.length; i++) {
      const fx = jjkSuperEffects[i];
      if (!fx || (fx.timer || 0) <= 0) continue;
      if (fx.kind === 'hakari_jackpot_burst') {
        const maxT = Math.max(0.01, fx.maxTimer || 0.75);
        const prog = clamp(1 - fx.timer / maxT, 0, 1);
        const fade = clamp(fx.timer / maxT, 0, 1);
        const eProg = easeOut(prog);
        const r = (fx.radius || 130) * (0.32 + eProg * 0.94);

        ctx.save();
        ctx.translate(fx.x, fx.y);

        // 1. Вспышка-ореол в центре (бело-золотое ядро + изумруд)
        ctx.globalAlpha = clamp(fade * 1.15, 0, 1);
        drawSoftGlow(
          ctx,
          0,
          0,
          r * 0.92,
          'rgba(255, 252, 214, 0.78)',
          'rgba(46, 255, 138, 0.34)',
          'rgba(184, 77, 255, 0)'
        );

        // 2. Трёхцветные энергетические кольца (зелёный + алый + фиолетовый)
        const cols = ['#2eff8a', '#ff3b5c', '#b84dff'];
        const rgbs = ['46, 255, 138', '255, 59, 92', '184, 77, 255'];
        for (let k = 0; k < 3; k++) {
          const rr = r * (1 - k * 0.16);
          ctx.strokeStyle = `rgba(${rgbs[k]}, ${(0.34 * fade).toFixed(3)})`;
          ctx.lineWidth = (14 - k * 2.2) * fade + 3;
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, TAU);
          ctx.stroke();

          ctx.strokeStyle = cols[k];
          ctx.lineWidth = (5.2 - k * 1.0) * fade + 1.4;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = (1.6 - k * 0.3) * fade + 0.5;
          ctx.beginPath();
          ctx.arc(0, 0, rr * 0.96, prog * 4 + k * 2.1, prog * 4 + k * 2.1 + 1.6);
          ctx.stroke();
        }

        // 3. Веер трёхцветных искр-лучей
        ctx.lineCap = 'round';
        for (let k = 0; k < 18; k++) {
          const a = k * (TAU / 18) + (k % 2) * 0.08;
          const dist = r * (0.28 + eProg * (0.78 + (k % 3) * 0.18));
          const len = (14 + (k % 3) * 9) * fade;
          ctx.strokeStyle = cols[k % 3];
          ctx.lineWidth = 2.6 * fade + 0.9;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * dist, Math.sin(a) * dist);
          ctx.lineTo(Math.cos(a) * (dist + len), Math.sin(a) * (dist + len));
          ctx.stroke();
        }

        // 4. Веер золотых монет/фишек казино, разлетающихся в стороны
        for (let k = 0; k < 14; k++) {
          const a = k * (TAU / 14) + 0.18;
          const dist = (18 + eProg * (r * 1.08 + (k % 3) * 22));
          const lift = Math.sin(prog * PI) * (26 + (k % 4) * 10);
          const cx = Math.cos(a) * dist;
          const cy = Math.sin(a) * dist - lift;
          const spin = Math.abs(Math.cos(t * 14 + k * 1.7));
          const coinR = (4.8 + (k % 2) * 1.4) * (0.65 + 0.35 * fade);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(a + prog * 3.5);
          ctx.fillStyle = k % 4 === 0 ? '#2eff8a' : '#facc15';
          ctx.strokeStyle = '#422006';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.ellipse(0, 0, coinR, Math.max(1.4, coinR * spin), 0, 0, TAU);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(255, 255, 240, 0.85)';
          ctx.beginPath();
          ctx.ellipse(-coinR * 0.25, -coinR * 0.15 * spin, coinR * 0.32, Math.max(0.7, coinR * 0.25 * spin), 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }

        // 5. Яркая вспышка-надпись «КУШ СОРВАН!» над эпицентром (без цифр Банка)
        const popScale = prog < 0.22 ? lerp(0.55, 1.24, easeOut(prog / 0.22)) : lerp(1.24, 1.02, clamp((prog - 0.22) / 0.3, 0, 1));
        const textY = -36 - eProg * 38;
        ctx.save();
        ctx.translate(0, textY);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = clamp(fade * 1.35, 0, 1);

        // Сияющая подложка-лучи за надписью
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 2.0;
        for (let k = 0; k < 8; k++) {
          const a = k * (TAU / 8) + t * 2.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 10);
          ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 20);
          ctx.stroke();
        }

        ctx.font = '900 18px "Cinzel", "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#140c1f';
        ctx.lineWidth = 5.5;
        ctx.strokeText('КУШ СОРВАН!', 0, 0);

        const txtG = ctx.createLinearGradient(0, -10, 0, 10);
        txtG.addColorStop(0, '#fef08a');
        txtG.addColorStop(0.55, '#facc15');
        txtG.addColorStop(1, '#2eff8a');
        ctx.fillStyle = txtG;
        ctx.fillText('КУШ СОРВАН!', 0, 0);
        ctx.restore();

        ctx.restore();
        continue;
      }
      if (fx.kind !== 'kashimo_dragon') continue;
      const r1 = fx.r1 || 115;
      const r2 = fx.r2 || 240;
      const pulse = 0.5 + 0.5 * Math.sin(t * 24);
      const seedTick = Math.floor(t * 20) + i * 13;

      ctx.save();
      if (fx.phase === 'telegraph') {
        const prog = 1 - clamp(fx.timer / Math.max(0.01, fx.maxTimer || 0.9), 0, 1);
        const eProg = easeOut(prog);

        // 1. Сгущение тёмно-синей грозовой тени в эпицентре
        const shadowG = ctx.createRadialGradient(fx.x, fx.y, 12, fx.x, fx.y, r2 * 1.25);
        shadowG.addColorStop(0, `rgba(12, 18, 48, ${(0.24 + prog * 0.36).toFixed(3)})`);
        shadowG.addColorStop(0.55, `rgba(28, 16, 64, ${(0.18 + prog * 0.24).toFixed(3)})`);
        shadowG.addColorStop(1, 'rgba(8, 12, 28, 0)');
        ctx.fillStyle = shadowG;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r2 * 1.25, 0, TAU);
        ctx.fill();

        // 2. Внешнее эхо (3-я зона)
        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.rotate(t * 0.65);
        ctx.strokeStyle = `rgba(96, 239, 255, ${(0.18 + prog * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([16, 14]);
        ctx.beginPath();
        ctx.arc(0, 0, r2 * 1.26, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // 3. Средняя зона (r2 = 240): вращающееся руническое/молниевое кольцо
        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.rotate(-t * (1.2 + prog * 1.8));
        ctx.strokeStyle = `rgba(184, 77, 255, ${(0.42 + prog * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, r2, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = `rgba(96, 239, 255, ${(0.36 + prog * 0.44).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([18, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, r2 - 8, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // 12 рунических засечек-молний на кольце r2
        for (let k = 0; k < 12; k++) {
          const ka = k * (TAU / 12);
          const c = Math.cos(ka);
          const sn = Math.sin(ka);
          ctx.strokeStyle = k % 2 === 0 ? 'rgba(96, 239, 255, 0.72)' : 'rgba(216, 150, 255, 0.72)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(c * (r2 - 14), sn * (r2 - 14));
          ctx.lineTo(c * (r2 + 8), sn * (r2 + 8));
          ctx.stroke();
        }
        ctx.restore();

        // 4. Эпицентр (r1 = 115): двойное руническое кольцо + сжимающееся кольцо таймера
        drawSoftGlow(
          ctx,
          fx.x,
          fx.y,
          r1 * (0.75 + prog * 0.45),
          `rgba(186, 246, 255, ${(0.20 + prog * 0.32).toFixed(3)})`,
          `rgba(184, 77, 255, ${(0.18 + prog * 0.24).toFixed(3)})`,
          'rgba(14, 22, 56, 0)'
        );

        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.rotate(t * (2.2 + prog * 2.5));
        ctx.strokeStyle = `rgba(125, 249, 255, ${(0.62 + pulse * 0.35).toFixed(3)})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, r1, 0, TAU);
        ctx.stroke();

        // Внутренняя 6-лучевая грозовая печать
        ctx.strokeStyle = `rgba(240, 196, 255, ${(0.35 + prog * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        for (let tri = 0; tri < 2; tri++) {
          ctx.beginPath();
          for (let v = 0; v < 3; v++) {
            const va = tri * (PI / 3) + v * (TAU / 3);
            const vx = Math.cos(va) * (r1 * 0.92);
            const vy = Math.sin(va) * (r1 * 0.92);
            if (v === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();

        // Стягивающееся кольцо таймера
        const shrinkR = lerp(r2, 14, eProg);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, shrinkR, 0, TAU);
        ctx.stroke();

        // 5. Стягивающиеся к центру разряды-молнии + восходящие разряды с земли в небо
        for (let b = 0; b < 7; b++) {
          const ba = t * 2.4 + b * (TAU / 7);
          const rStart = lerp(r2, r1 * 0.6, (prog * 1.4 + b * 0.13) % 1);
          const x0 = fx.x + Math.cos(ba) * rStart;
          const y0 = fx.y + Math.sin(ba) * rStart;
          const x1 = fx.x + Math.cos(ba + 0.3) * 14;
          const y1 = fx.y + Math.sin(ba + 0.3) * 14;
          drawLightningArc(ctx, x0, y0, x1, y1, seedTick + b * 5, 11, b % 2 === 0 ? '#60efff' : '#d896ff', 2.0, 5);
          drawLightningArc(ctx, x0, y0, x1, y1, seedTick + b * 5, 8, '#ffffff', 0.85, 5);
        }
        // Восходящие грозовые разряды вверх из эпицентра
        for (let u = 0; u < 3; u++) {
          const ux = fx.x + Math.sin(seedTick * 0.7 + u * 2.4) * (24 + (1 - prog) * 35);
          const uLen = 90 + prog * 230;
          drawLightningArc(ctx, ux, fx.y, ux + Math.sin(u * 3.1) * 26, fx.y - uLen, seedTick + u * 11, 14, u === 1 ? '#b84dff' : '#60efff', 2.2, 6);
          drawLightningArc(ctx, ux, fx.y, ux + Math.sin(u * 3.1) * 26, fx.y - uLen, seedTick + u * 11, 10, '#ffffff', 0.9, 6);
        }
      } else if (fx.phase === 'strike') {
        const maxT = Math.max(0.01, fx.maxTimer || 0.95);
        const a = clamp(fx.timer / maxT, 0, 1);
        const p = 1 - a;
        const topX = fx.x2 !== undefined ? fx.x2 : fx.x;
        const topY = fx.y2 !== undefined ? fx.y2 : fx.y - 440;

        ctx.globalAlpha = clamp(a * 1.18, 0, 1);

        // 1. МОЩНЫЙ ЭЛЕКТРИЧЕСКИЙ КРАТЕР И 3 УДАРНЫЕ ВОЛНЫ В ЭПИЦЕНТРЕ
        const craterR = r1 * (0.65 + easeOut(clamp(p * 2.2, 0, 1)) * 0.32);
        const craterG = ctx.createRadialGradient(fx.x, fx.y, 8, fx.x, fx.y, craterR);
        craterG.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
        craterG.addColorStop(0.32, 'rgba(96, 239, 255, 0.52)');
        craterG.addColorStop(0.68, 'rgba(139, 92, 246, 0.34)');
        craterG.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = craterG;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, craterR, 0, TAU);
        ctx.fill();

        // Тёмный опалённый центр кратера с 8 светящимися трещинами
        ctx.fillStyle = `rgba(10, 14, 34, ${(0.58 * a).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(fx.x, fx.y + 4, 48 * (0.7 + p * 0.3), 28 * (0.7 + p * 0.3), 0, 0, TAU);
        ctx.fill();

        for (let cr = 0; cr < 8; cr++) {
          const ca = cr * (TAU / 8) + 0.2;
          const cl = (42 + (cr % 3) * 26) * (0.6 + easeOut(p) * 0.55);
          const cx1 = fx.x + Math.cos(ca) * cl;
          const cy1 = fx.y + Math.sin(ca) * cl * 0.78;
          drawLightningArc(ctx, fx.x, fx.y, cx1, cy1, cr * 7.3 + 2, 7.5, '#60efff', 2.4 * a + 0.6, 4);
          drawLightningArc(ctx, fx.x, fx.y, cx1, cy1, cr * 7.3 + 2, 5.5, '#ffffff', 1.1 * a, 4);
        }

        // 3 расходящиеся ударные волны (эпицентр, средняя зона r2, внешняя вспышка)
        const w1R = r1 * (0.35 + easeOut(clamp(p * 1.8, 0, 1)) * 0.85);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6.5 * a + 1.2;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, w1R, 0, TAU);
        ctx.stroke();

        const w2R = r2 * (0.32 + easeOut(p) * 0.78);
        ctx.strokeStyle = 'rgba(96, 239, 255, 0.82)';
        ctx.lineWidth = 8.0 * a + 1.5;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, w2R, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(184, 77, 255, 0.78)';
        ctx.lineWidth = 3.2 * a + 0.8;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, w2R - 6, 0, TAU);
        ctx.stroke();

        const w3R = r2 * (0.72 + easeOut(p) * 0.72);
        ctx.strokeStyle = `rgba(216, 150, 255, ${(0.58 * a).toFixed(3)})`;
        ctx.lineWidth = 2.8 * a;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, w3R, 0, TAU);
        ctx.stroke();

        // 10 ветвящихся ломаных молний, бегущих по полу во все стороны!
        for (let b = 0; b < 10; b++) {
          const ba = b * (TAU / 10) + Math.sin(b * 3.7) * 0.18;
          const bDist = (r1 * 0.85 + (b % 3) * 58) * (0.55 + easeOut(p) * 0.65);
          const bx = fx.x + Math.cos(ba) * bDist;
          const by = fx.y + Math.sin(ba) * bDist;
          const col = b % 3 === 0 ? '#b84dff' : '#60efff';
          drawLightningArc(ctx, fx.x, fx.y, bx, by, seedTick + b * 9, 16, col, 3.6 * a + 0.8, 6);
          drawLightningArc(ctx, fx.x, fx.y, bx, by, seedTick + b * 9, 12, '#ffffff', 1.4 * a, 6);
          // Боковое ответвление
          const midX = lerp(fx.x, bx, 0.56);
          const midY = lerp(fx.y, by, 0.56);
          const brAng = ba + (b % 2 === 0 ? 0.52 : -0.52);
          drawLightningArc(
            ctx,
            midX,
            midY,
            midX + Math.cos(brAng) * 54 * a,
            midY + Math.sin(brAng) * 54 * a,
            seedTick + b * 17,
            9,
            '#d896ff',
            1.8 * a,
            4
          );
        }

        // 2. ОГРОМНЫЙ ИЗВИВАЮЩИЙСЯ ЭЛЕКТРИЧЕСКИЙ ДРАКОН, ПАДАЮЩИЙ С НЕБА!
        const spineN = 16;
        const spine = [];
        for (let sIdx = 0; sIdx <= spineN; sIdx++) {
          const f = sIdx / spineN; // 0 = хвост в небе, 1 = голова в эпицентре (fx.x, fx.y)
          const sway = Math.sin(f * PI * 2.5 - t * 18 + i) * 44 * Math.sin(f * PI * 0.92) * (0.45 + a * 0.55);
          const px = lerp(topX, fx.x, f) + sway;
          const py = lerp(topY, fx.y, f);
          const radius = lerp(12, 30, Math.pow(f, 0.65)) * (0.45 + a * 0.65);
          spine.push({ x: px, y: py, r: radius, f });
        }

        // Внешний плазменный ореол тела дракона
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const traceSpine = () => {
          ctx.beginPath();
          ctx.moveTo(spine[0].x, spine[0].y);
          for (let k = 1; k < spine.length; k++) ctx.lineTo(spine[k].x, spine[k].y);
        };
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
        ctx.lineWidth = 66 * a + 12;
        traceSpine();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(184, 77, 255, 0.32)';
        ctx.lineWidth = 46 * a + 8;
        traceSpine();
        ctx.stroke();

        // Сегментированное чешуйчатое тело дракона со спинными плавниками-молниями
        for (let k = 0; k < spine.length - 1; k++) {
          const pt = spine[k];
          const nxt = spine[k + 1];
          const segAng = Math.atan2(nxt.y - pt.y, nxt.x - pt.x);
          const nx = -Math.sin(segAng);
          const ny = Math.cos(segAng);

          // Спинные электрические плавники-гребни по бокам сегмента
          if (k >= 2 && k <= spine.length - 3) {
            const finLen = pt.r * (1.25 + (k % 2) * 0.45);
            for (const side of [-1, 1]) {
              ctx.fillStyle = k % 2 === 0 ? 'rgba(96, 239, 255, 0.76)' : 'rgba(216, 150, 255, 0.72)';
              ctx.beginPath();
              ctx.moveTo(pt.x + nx * side * pt.r * 0.6, pt.y + ny * side * pt.r * 0.6);
              ctx.lineTo(
                pt.x + nx * side * (pt.r + finLen) - Math.cos(segAng) * 14,
                pt.y + ny * side * (pt.r + finLen) - Math.sin(segAng) * 14
              );
              ctx.lineTo(pt.x - Math.cos(segAng) * 12, pt.y - Math.sin(segAng) * 12);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Энергетический сегмент чешуи
          const sg = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, pt.r);
          sg.addColorStop(0, '#ffffff');
          sg.addColorStop(0.45, k % 2 === 0 ? '#7df9ff' : '#d8b4fe');
          sg.addColorStop(0.85, '#38bdf8');
          sg.addColorStop(1, 'rgba(124, 58, 237, 0.25)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, TAU);
          ctx.fill();
        }

        // Яркий белый плазменный хребет + 2 обвивающих разряда молнии вдоль тела
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 14 * a + 3;
        traceSpine();
        ctx.stroke();

        drawLightningArc(ctx, topX - 18, topY, fx.x - 10, fx.y, seedTick + 3, 28, '#60efff', 3.4 * a + 0.8, 10);
        drawLightningArc(ctx, topX + 18, topY, fx.x + 10, fx.y, seedTick + 11, 28, '#e879f9', 3.0 * a + 0.8, 10);

        // 3. ГОЛОВА ГРОМОВОГО ДРАКОНА В ЭПИЦЕНТРЕ (РОГА, ОСКАЛЕННАЯ ПАСТЬ, ГЛАЗА, УСЫ)!
        const headPt = spine[spine.length - 1];
        const neckPt = spine[spine.length - 2];
        const headAng = Math.atan2(headPt.y - neckPt.y, headPt.x - neckPt.x);
        const hs = 0.75 + a * 0.48;

        ctx.save();
        ctx.translate(headPt.x, headPt.y - 6);
        ctx.rotate(headAng);
        ctx.scale(hs, hs);

        drawSoftGlow(ctx, 8, 0, 58, 'rgba(255, 255, 255, 0.92)', 'rgba(96, 239, 255, 0.56)', 'rgba(184, 77, 255, 0)');

        // Два длинных ветвистых рога, уходящих назад
        for (const side of [-1, 1]) {
          ctx.strokeStyle = '#d896ff';
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.moveTo(-14, side * 14);
          ctx.quadraticCurveTo(-42, side * 34, -68, side * 24);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-14, side * 14);
          ctx.quadraticCurveTo(-42, side * 34, -68, side * 24);
          ctx.moveTo(-38, side * 28);
          ctx.lineTo(-54, side * 42);
          ctx.stroke();
        }

        // Развевающиеся электрические «усы» восточного дракона
        for (const side of [-1, 1]) {
          drawLightningArc(ctx, 18, side * 14, -18, side * 56, seedTick + side * 7, 9, '#60efff', 2.4, 5);
          drawLightningArc(ctx, 18, side * 14, -18, side * 56, seedTick + side * 7, 7, '#ffffff', 1.0, 5);
        }

        // Раскрытая оскаленная пасть и ослепительный разряд внутри
        ctx.fillStyle = '#1e1038';
        ctx.strokeStyle = '#7df9ff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(4, -22);
        ctx.lineTo(38, -14);
        ctx.lineTo(44, 0);
        ctx.lineTo(38, 14);
        ctx.lineTo(4, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Острые белые плазменные клыки в оскале
        ctx.fillStyle = '#ffffff';
        for (const side of [-1, 1]) {
          for (let f = 0; f < 4; f++) {
            const fxT = 12 + f * 7.2;
            const fyT = side * (19 - f * 1.9);
            ctx.beginPath();
            ctx.moveTo(fxT - 2.5, fyT);
            ctx.lineTo(fxT + 2.5, fyT - side * 8.5);
            ctx.lineTo(fxT + 3.2, fyT);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Угловатый плазменный череп дракона
        const skullG = ctx.createLinearGradient(-26, 0, 32, 0);
        skullG.addColorStop(0, '#a855f7');
        skullG.addColorStop(0.45, '#38bdf8');
        skullG.addColorStop(0.85, '#e0faff');
        skullG.addColorStop(1, '#ffffff');
        ctx.fillStyle = skullG;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(34, 0);
        ctx.lineTo(14, -24);
        ctx.lineTo(-18, -22);
        ctx.lineTo(-30, -10);
        ctx.lineTo(-24, 0);
        ctx.lineTo(-30, 10);
        ctx.lineTo(-18, 22);
        ctx.lineTo(14, 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Яростные светящиеся глаза дракона
        for (const side of [-1, 1]) {
          drawSoftGlow(ctx, 8, side * 11, 12, '#ffffff', 'rgba(240, 196, 255, 0.85)', 'rgba(184, 77, 255, 0)');
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(16, side * 8);
          ctx.lineTo(4, side * 15);
          ctx.lineTo(0, side * 9);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // ГЛАВНЫЕ ТОЧКИ ВХОДА МОДУЛЯ
  // =========================================================================
  function drawModel(ctx, e, opts) {
    if (!e) return;
    if ((e.slimeTimer || 0) > 0) {
      drawSlime(ctx, e, opts);
      return;
    }
    if (!handles(e)) return;
    const anim = getAnim(e, opts);
    if (e.heroClass === 'mahito') {
      if ((e.mahitoWormTimer || 0) > 0) drawMahitoWorm(ctx, e, opts, anim);
      else drawMahito(ctx, e, opts, anim);
    } else if (e.heroClass === 'kashimo') drawKashimo(ctx, e, opts, anim);
    else if (e.heroClass === 'hakari') drawHakari(ctx, e, opts, anim);
  }

  function drawDomain(ctx, dom, gameTime) {
    if (!dom || (dom.timer || 0) <= 0) return;
    const t = gameTime || 0;
    if (dom.kind === 'mahito_domain') drawMahitoDomain(ctx, dom, t);
    else if (dom.kind === 'hakari_domain') drawHakariDomainFloor(ctx, dom, t);
  }

  function drawOverlayEffects(ctx, jjkDomains, _jjkSlashes, gameTime) {
    const t = gameTime || 0;
    // 1. Разряды молний Касимо и Громовой Дракон
    drawKashimoBolts(ctx);
    drawKashimoDragonEffects(ctx, t);

    // 2. Анимированное неоновое табло слот-машины Казино Хакари (поверх поля)
    if (Array.isArray(jjkDomains) && jjkDomains.length > 0) {
      for (let i = 0; i < jjkDomains.length; i++) {
        const dom = jjkDomains[i];
        if (dom && dom.kind === 'hakari_domain' && (dom.timer || 0) > 0) {
          drawHakariSlotBoard(ctx, dom, t);
        }
      }
    }
  }

  function drawProjectile() {
    return false;
  }

  window.JjkPack3Renderer = {
    handles,
    drawModel,
    drawDead,
    drawSlime,
    drawDomain,
    drawOverlayEffects,
    drawProjectile
  };
})();
