// РЕНДЕР ПАКЕТА 2 «МАГИЧЕСКОЙ БИТВЫ» (JJK):
// Юдзи Итадори (itadori), Тодзи Фусигуро (toji — обычный скин и Пробуждение 2-го сезона),
// Кровавые копья (jjk_blood_spear) и Территория «Родной город» (itadori_domain).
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
  function drawLightningArc(ctx, x0, y0, x1, y1, seed, amp, color, width, segs = 5) {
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
      const jag = Math.sin(seed * 19.7 + i * 11.3) * amp * Math.sin(f * PI);
      ctx.lineTo(x0 + dx * f + nx * jag, y0 + dy * f + ny * jag);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  // Чёрно-багровая молния (Чёрная молния Итадори)
  function drawBlackFlashArc(ctx, x0, y0, x1, y1, seed, amp, s) {
    drawLightningArc(ctx, x0, y0, x1, y1, seed, amp, '#0d0409', 3.4 * s, 5);
    drawLightningArc(ctx, x0, y0, x1, y1, seed, amp, '#ff1c3c', 1.9 * s, 5);
    drawLightningArc(ctx, x0, y0, x1, y1, seed, amp * 0.85, '#ffd4dc', 0.8 * s, 5);
  }

  function handles(e) {
    return !!(e && (e.heroClass === 'itadori' || e.heroClass === 'toji'));
  }

  function getAnim(e, opts) {
    const dur = Math.max(0.01, e.stateDuration || (opts && opts.dur) || 0.35);
    const t = clamp((e.stateTimer || 0) / dur, 0, 1);
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const moveAmp = clamp(speed / 160, 0, 1);
    const step = e.stepPhase || 0;
    const time = (opts && opts.gameTime) || 0;
    const breathe = Math.sin(time * 3.2 + (e.x || 0) * 0.03) * 0.65;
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
  // 1. TOP-DOWN МОДЕЛЬ ЮДЗИ ИТАДОРИ (itadori)
  // =========================================================================
  function drawDivergentBolt(ctx, x0, y0, x1, y1, seed, amp, scale, alpha) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const nx = -dy / len;
    const ny = dx / len;
    const segs = 4;
    const pts = [{ x: x0, y: y0 }];
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const off = Math.sin(seed * 12.7 + i * 7.3) * amp * Math.sin(f * PI);
      pts.push({
        x: x0 + dx * f + nx * off,
        y: y0 + dy * f + ny * off
      });
    }
    pts.push({ x: x1, y: y1 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha !== undefined ? alpha : 1;

    // Чёрно-синяя тень молнии (сигнатура Дивергентного кулака)
    ctx.strokeStyle = 'rgba(6, 12, 28, 0.92)';
    ctx.lineWidth = 4.2 * scale;
    trace();
    ctx.stroke();

    // Бирюзово-синее свечение
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.95)';
    ctx.lineWidth = 2.1 * scale;
    ctx.stroke();

    // Белое ледяное ядро
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.95)';
    ctx.lineWidth = 0.95 * scale;
    ctx.stroke();
    ctx.restore();
  }

  function drawItadori(ctx, e, opts, anim) {
    const s = (opts && opts.bodyScale) || 1.0;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';
    const isDivCast = state === 'itadori_div_cast';
    const isDivDash = state === 'itadori_div_dash';
    const divCastProg = isDivCast
      ? clamp(1 - (e.superCastTimer || 0) / Math.max(0.01, e.superCastMax || 0.35), 0, 1)
      : 0;
    const inDomain = typeof hasActiveItadoriDomain === 'function' && hasActiveItadoriDomain(e);
    const bfReady = inDomain && (e.itadoriBfCd || 0) <= 0;

    // Поочерёдная анимация ударов кулаками (swingDir: 1 -> правый, -1 -> левый)
    const punchSide = anim.swingDir;
    let bodyTwist = 0;
    let lFistX = 9.5 * s;
    let lFistY = -11.5 * s;
    let rFistX = 11.2 * s;
    let rFistY = 10.8 * s;
    let punchExt = 0;

    if (isDivCast) {
      const k = easeOut(divCastProg);
      bodyTwist = -0.42 * k;
      // Правый кулак оттянут назад в мощнейший замах, левый наводит цель
      rFistX = lerp(11.2, 2.2, k) * s;
      rFistY = lerp(10.8, 15.6, k) * s;
      lFistX = lerp(9.5, 16.2, k) * s;
      lFistY = lerp(-11.5, -7.2, k) * s;
    } else if (isDivDash) {
      bodyTwist = 0.32;
      // Спринт-пролом: правый кулак максимально выстрелен вперёд
      rFistX = 24.5 * s;
      rFistY = 2.6 * s;
      lFistX = 2.5 * s;
      lFistY = -14.2 * s;
    } else if (isAttack) {
      if (state === 'windup') {
        const w = easeOut(anim.t);
        punchExt = -0.45 * w;
        bodyTwist = -punchSide * 0.22 * w;
      } else if (state === 'active') {
        const a = easeOut(anim.t);
        punchExt = lerp(-0.2, 1.0, a);
        bodyTwist = punchSide * 0.26 * a;
      } else {
        const r = easeInOut(anim.t);
        punchExt = lerp(1.0, 0, r);
        bodyTwist = punchSide * 0.26 * (1 - r);
      }

      if (punchSide > 0) {
        // Правый удар вперёд, левый в противовес
        rFistX = (11.0 + 13.5 * punchExt) * s;
        rFistY = (10.5 - 6.2 * Math.max(0, punchExt)) * s;
        lFistX = (8.5 - 3.8 * Math.max(0, punchExt)) * s;
        lFistY = (-11.8 - 1.4 * Math.max(0, punchExt)) * s;
      } else {
        // Левый удар вперёд, правый в противовес
        lFistX = (11.0 + 13.5 * punchExt) * s;
        lFistY = (-10.5 + 6.2 * Math.max(0, punchExt)) * s;
        rFistX = (8.5 - 3.8 * Math.max(0, punchExt)) * s;
        rFistY = (11.8 + 1.4 * Math.max(0, punchExt)) * s;
      }
    } else if (anim.isBlocking) {
      lFistX = 13.8 * s;
      lFistY = -5.6 * s;
      rFistX = 13.8 * s;
      rFistY = 5.6 * s;
    } else {
      const walkSwing = Math.sin(anim.step) * 2.8 * anim.moveAmp * s;
      const bob = Math.sin(time * 4.4) * 0.8 * s;
      lFistX = 9.5 * s + walkSwing + bob * 0.5;
      lFistY = -11.4 * s;
      rFistX = 11.4 * s - walkSwing - bob * 0.5;
      rFistY = 10.6 * s;
      bodyTwist = Math.sin(anim.step) * 0.08 * anim.moveAmp;
    }

    ctx.save();

    // Остаточные силуэты и конус рассекаемого воздуха при спринте Дивергентного Кулака
    if (isDivDash) {
      ctx.save();
      // 3 остаточных бирюзово-тёмно-синих силуэта позади тела
      for (let g = 3; g >= 1; g--) {
        const gx = -g * 14.5 * s;
        const ga = (4 - g) * 0.13;
        ctx.fillStyle = `rgba(12, 24, 52, ${(ga * 1.15).toFixed(3)})`;
        ctx.strokeStyle = `rgba(56, 189, 248, ${(ga * 1.8).toFixed(3)})`;
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.ellipse(gx, 0, 11.2 * s, 14.2 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = `rgba(56, 189, 248, ${(ga * 0.75).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(gx + 3 * s, 0, 7.6 * s, 0, TAU);
        ctx.fill();
      }

      // Конус рассекаемого воздуха и бирюзово-синий пробойный шлейф
      const coneG = ctx.createLinearGradient(32 * s, 0, -28 * s, 0);
      coneG.addColorStop(0, 'rgba(224, 248, 255, 0.88)');
      coneG.addColorStop(0.28, 'rgba(56, 189, 248, 0.56)');
      coneG.addColorStop(0.68, 'rgba(2, 132, 199, 0.24)');
      coneG.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = coneG;
      ctx.beginPath();
      ctx.moveTo(33 * s, 0);
      ctx.quadraticCurveTo(10 * s, -22 * s, -30 * s, -28 * s);
      ctx.lineTo(-18 * s, 0);
      ctx.lineTo(-30 * s, 28 * s);
      ctx.quadraticCurveTo(10 * s, 22 * s, 33 * s, 0);
      ctx.closePath();
      ctx.fill();

      // Острые ударные грани конуса
      ctx.strokeStyle = 'rgba(186, 238, 255, 0.9)';
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, -22 * s);
      ctx.quadraticCurveTo(12 * s, -12 * s, 33 * s, 0);
      ctx.quadraticCurveTo(12 * s, 12 * s, -14 * s, 22 * s);
      ctx.stroke();

      // Сине-чёрные молнии вдоль рывка
      const boltTick = Math.floor(time * 28);
      drawDivergentBolt(ctx, 26 * s, 2 * s, -24 * s, -16 * s, boltTick + 1, 6.5 * s, s, 0.95);
      drawDivergentBolt(ctx, 26 * s, 2 * s, -26 * s, 15 * s, boltTick + 5, 6.5 * s, s, 0.95);
      drawDivergentBolt(ctx, 14 * s, -8 * s, -36 * s, 0, boltTick + 9, 5.2 * s, s, 0.85);
      ctx.restore();
    } else if (isDivCast) {
      // Подложка сгущения проклятой энергии вокруг Итадори
      const pulse = 0.78 + 0.22 * Math.sin(time * 26);
      drawSoftGlow(
        ctx,
        2 * s,
        0,
        (26 + 14 * divCastProg) * s * pulse,
        'rgba(125, 211, 252, 0.44)',
        'rgba(2, 132, 199, 0.26)',
        'rgba(10, 18, 42, 0)'
      );
      ctx.save();
      const ringR = lerp(34, 18, easeOut(divCastProg)) * s;
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 + 0.4 * divCastProg).toFixed(3)})`;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, time * 7, time * 7 + PI * 1.35);
      ctx.stroke();
      ctx.strokeStyle = `rgba(15, 23, 42, ${(0.75 * divCastProg).toFixed(3)})`;
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.arc(0, 0, ringR + 3.2 * s, -time * 5, -time * 5 + PI * 1.15);
      ctx.stroke();
      ctx.restore();
    }

    // Подложка-аура при готовности гарантированной Чёрной молнии в Территории
    if (bfReady) {
      const pulse = 0.82 + 0.18 * Math.sin(time * 12);
      drawSoftGlow(
        ctx,
        2 * s,
        0,
        28 * s * pulse,
        'rgba(255, 42, 74, 0.34)',
        'rgba(120, 10, 32, 0.18)',
        'rgba(16, 4, 10, 0)'
      );
    } else if (inDomain) {
      drawSoftGlow(
        ctx,
        1 * s,
        0,
        24 * s,
        'rgba(255, 168, 128, 0.22)',
        'rgba(210, 68, 86, 0.10)',
        'rgba(40, 10, 18, 0)'
      );
    }

    ctx.rotate(bodyTwist);

    // Шагающие ступни (красные кроссовки видны при быстром шаге)
    if (anim.moveAmp > 0.18) {
      const stride = Math.sin(anim.step) * 5.2 * anim.moveAmp * s;
      ctx.fillStyle = hurt ? '#f5a5b0' : '#b81d2c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      for (const side of [-1, 1]) {
        const fx = -2 * s + stride * side;
        const fy = side * 7.2 * s;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 4.4 * s, 2.7 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Функция отрисовки руки, рукава техникума и кулака с проклятой энергией
    const drawItadoriArm = (fx, fy, side, isLeadPunch) => {
      const shX = 1.2 * s;
      const shY = side * 12.2 * s;
      const elbX = lerp(shX, fx, 0.45) - 1.5 * s;
      const elbY = lerp(shY, fy, 0.45) + side * 2.2 * s;

      // Рукав тёмно-синей куртки техникума
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.2 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(elbX, elbY);
      ctx.lineTo(fx - 1.4 * s, fy);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#a6c4e8' : '#18233d';
      ctx.lineWidth = 5.4 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(elbX, elbY);
      ctx.lineTo(fx - 1.4 * s, fy);
      ctx.stroke();

      // Лёгкий светлый блик вдоль рукава
      ctx.strokeStyle = hurt ? '#e0f0ff' : 'rgba(110, 145, 205, 0.34)';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(shX + 0.6 * s, shY - side * 1.1 * s);
      ctx.lineTo(fx - 2.2 * s, fy - side * 0.9 * s);
      ctx.stroke();

      // Красная кромка манжеты (отсылка к красной толстовке под курткой)
      const wristX = lerp(elbX, fx, 0.78);
      const wristY = lerp(elbY, fy, 0.78);
      ctx.fillStyle = hurt ? '#ff9ea8' : '#c91f34';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(wristX, wristY, 3.1 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Лазурный ореол проклятой энергии вокруг кулака (Дивергентный кулак)
      const isDivLead = (isDivCast || isDivDash) && side > 0;
      const energyR = (isDivLead ? (isDivDash ? 21.0 : 14.5 + divCastProg * 7.5) : isLeadPunch && state === 'active' ? 13.5 : 9.4) * s;
      const pulse = 0.88 + 0.12 * Math.sin(time * (isDivLead ? 22 : 9.5) + side * 2.1);
      if (isDivLead) {
        // Сверх-сгущение бирюзово-синей проклятой энергии на ведущем кулаке
        drawSoftGlow(
          ctx,
          fx,
          fy,
          energyR * 1.35 * pulse,
          'rgba(224, 248, 255, 0.94)',
          'rgba(56, 189, 248, 0.62)',
          'rgba(2, 64, 148, 0)'
        );
        // Стягивающиеся лучи энергии при зарядке
        if (isDivCast) {
          ctx.save();
          ctx.translate(fx, fy);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
          ctx.lineWidth = 1.5 * s;
          for (let k = 0; k < 6; k++) {
            const a = k * (TAU / 6) + time * 4.5;
            const rOut = lerp(24, 9, easeOut(divCastProg)) * s;
            const rIn = Math.max(4 * s, rOut - 9 * s);
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
            ctx.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
            ctx.stroke();
          }
          ctx.restore();
        }
        // Сине-чёрные разряды на кулаке
        const bSeed = Math.floor(time * 24) + side * 5;
        for (let k = 0; k < 2; k++) {
          const a0 = time * 9.5 + k * PI;
          const a1 = a0 + 1.4;
          const rr = (isDivDash ? 14.5 : 11.5) * s;
          drawDivergentBolt(
            ctx,
            fx + Math.cos(a0) * 4 * s,
            fy + Math.sin(a0) * 4 * s,
            fx + Math.cos(a1) * rr,
            fy + Math.sin(a1) * rr,
            bSeed + k * 7,
            3.5 * s,
            s,
            0.95
          );
        }
      } else if (bfReady) {
        // Гарантированная Чёрная молния готова: багрово-чёрное ядро + лазурный край
        drawSoftGlow(
          ctx,
          fx,
          fy,
          energyR * 1.35 * pulse,
          'rgba(255, 80, 108, 0.82)',
          'rgba(195, 16, 48, 0.44)',
          'rgba(18, 4, 12, 0)'
        );
      } else {
        drawSoftGlow(
          ctx,
          fx,
          fy,
          energyR * pulse,
          'rgba(175, 248, 255, 0.76)',
          'rgba(52, 204, 255, 0.42)',
          'rgba(18, 92, 195, 0)'
        );
      }

      // Костяшки и сжатый кулак
      const fistG = ctx.createRadialGradient(fx + 1 * s, fy - 1 * s, 0.6 * s, fx, fy, 4.2 * s);
      fistG.addColorStop(0, hurt ? '#ffffff' : '#fbe3d5');
      fistG.addColorStop(1, hurt ? '#d8bcbc' : '#cfac9a');
      ctx.fillStyle = fistG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4.1 * s, 3.5 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Вращающиеся лазурные дуги проклятой энергии на кулаке
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(time * (5.2 * side) + side);
      ctx.strokeStyle = bfReady ? 'rgba(255, 92, 118, 0.85)' : 'rgba(130, 238, 255, 0.82)';
      ctx.lineWidth = 1.35 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 5.8 * s, 0, 1.9);
      ctx.stroke();
      ctx.strokeStyle = bfReady ? 'rgba(16, 6, 12, 0.9)' : 'rgba(46, 178, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, 7.2 * s, PI, PI + 1.7);
      ctx.stroke();
      ctx.restore();

      // Вспыхивающие чёрно-багровые зигзаги Чёрной молнии вокруг кулаков при готовности!
      if (bfReady) {
        const arcCount = isLeadPunch && state === 'active' ? 3 : 2;
        for (let k = 0; k < arcCount; k++) {
          const a0 = time * 8.5 * side + k * (TAU / arcCount) + side * 0.7;
          const a1 = a0 + 1.35;
          const r0 = 3.8 * s;
          const r1 = (10.5 + (k % 2) * 3.0) * s;
          drawBlackFlashArc(
            ctx,
            fx + Math.cos(a0) * r0,
            fy + Math.sin(a0) * r0,
            fx + Math.cos(a1) * r1,
            fy + Math.sin(a1) * r1,
            Math.floor(time * 16) + k * 7 + side * 3,
            3.2 * s,
            s
          );
        }
      }

      // Ударный прочерк при активной фазе
      if (isLeadPunch && state === 'active') {
        const trailG = ctx.createLinearGradient(fx - 18 * s, fy, fx + 5 * s, fy);
        if (bfReady) {
          trailG.addColorStop(0, 'rgba(255, 24, 58, 0)');
          trailG.addColorStop(0.55, 'rgba(255, 36, 68, 0.65)');
          trailG.addColorStop(1, 'rgba(255, 210, 220, 0.92)');
        } else {
          trailG.addColorStop(0, 'rgba(38, 186, 255, 0)');
          trailG.addColorStop(0.55, 'rgba(72, 220, 255, 0.58)');
          trailG.addColorStop(1, 'rgba(220, 252, 255, 0.9)');
        }
        ctx.strokeStyle = trailG;
        ctx.lineWidth = 4.2 * s;
        ctx.beginPath();
        ctx.moveTo(fx - 16 * s, fy);
        ctx.lineTo(fx + 4 * s, fy);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawItadoriArm(lFistX, lFistY, -1, isAttack && punchSide < 0);
    drawItadoriArm(rFistX, rFistY, 1, isAttack && punchSide > 0);

    // Торс: тёмно-синяя куртка Магического техникума
    const torsoG = ctx.createRadialGradient(2.5 * s, -2 * s, 1, 0, 0, 15.5 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#d8ecff');
      torsoG.addColorStop(0.6, '#7ba4cf');
      torsoG.addColorStop(1, '#31496b');
    } else {
      torsoG.addColorStop(0, '#253558');
      torsoG.addColorStop(0.55, '#151f36');
      torsoG.addColorStop(1, '#0b101e');
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0.4 * s, 0, (11.2 + anim.breathe * 0.3) * s, (14.6 + anim.breathe * 0.25) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Золотая пуговица и застёжка куртки техникума спереди
    ctx.fillStyle = '#e0be6e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(8.2 * s, 2.2 * s, 1.5 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // ЯРКИЙ КРАСНЫЙ КАПЮШОН на плечах и за спиной (визитная карточка Юдзи!)
    const hoodG = ctx.createLinearGradient(-14 * s, 0, 7 * s, 0);
    if (hurt) {
      hoodG.addColorStop(0, '#ff8e9c');
      hoodG.addColorStop(0.55, '#ff5c72');
      hoodG.addColorStop(1, '#ffadb8');
    } else {
      hoodG.addColorStop(0, '#780e1c');
      hoodG.addColorStop(0.45, '#c91e32');
      hoodG.addColorStop(1, '#e83448');
    }
    ctx.fillStyle = hoodG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.55;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(4.8 * s, -9.8 * s);
    ctx.quadraticCurveTo(-5.5 * s, -12.6 * s, -12.4 * s, -7.2 * s);
    ctx.quadraticCurveTo(-15.6 * s, 0, -12.4 * s, 7.2 * s);
    ctx.quadraticCurveTo(-5.5 * s, 12.6 * s, 4.8 * s, 9.8 * s);
    ctx.quadraticCurveTo(8.2 * s, 5.2 * s, 7.6 * s, 0);
    ctx.quadraticCurveTo(8.2 * s, -5.2 * s, 4.8 * s, -9.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Складки красного капюшона на спине
    ctx.strokeStyle = 'rgba(42, 6, 12, 0.55)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(-4.5 * s, -8.2 * s);
    ctx.quadraticCurveTo(-9.6 * s, -3.5 * s, -11.6 * s, 0);
    ctx.quadraticCurveTo(-9.6 * s, 3.5 * s, -4.5 * s, 8.2 * s);
    ctx.stroke();

    // Два светлых шнурка капюшона спереди
    ctx.strokeStyle = '#f2dede';
    ctx.lineWidth = 1.05 * s;
    ctx.beginPath();
    ctx.moveTo(6.8 * s, -2.6 * s);
    ctx.lineTo(10.0 * s, -3.4 * s);
    ctx.moveTo(6.8 * s, 2.6 * s);
    ctx.lineTo(10.0 * s, 3.4 * s);
    ctx.stroke();

    // Голова Юдзи
    const headX = 2.6 * s;
    const headR = 8.1 * s;
    const skinG = ctx.createRadialGradient(headX + 2.4 * s, -1.2 * s, 1, headX, 0, headR);
    skinG.addColorStop(0, hurt ? '#ffffff' : '#f7e0d2');
    skinG.addColorStop(1, hurt ? '#d8c2c2' : '#d2b09e');
    ctx.fillStyle = skinG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Тёмный подбритый затылок (виден сзади и по бокам головы под розовой шапкой волос)
    ctx.fillStyle = hurt ? '#4a3d4e' : '#18131c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(headX - 0.6 * s, 0, headR + 0.35 * s, PI * 0.56, PI * 1.44);
    ctx.quadraticCurveTo(headX - 1.4 * s, 0, headX - 0.6 * s + Math.cos(PI * 0.56) * (headR + 0.35 * s), Math.sin(PI * 0.56) * (headR + 0.35 * s));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Колючие розово-коралловые волосы Юдзи (многослойные острые пряди)
    const hairG = ctx.createRadialGradient(headX + 1 * s, -1.5 * s, 1, headX - 1 * s, 0, headR * 1.45);
    if (hurt) {
      hairG.addColorStop(0, '#ffe6ea');
      hairG.addColorStop(1, '#f29ea8');
    } else {
      hairG.addColorStop(0, '#ffadb6');
      hairG.addColorStop(0.55, '#eb7488');
      hairG.addColorStop(1, '#ad3f54');
    }
    ctx.fillStyle = hairG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(headX + 6.4 * s, -5.2 * s);
    ctx.lineTo(headX + 9.2 * s, -2.8 * s);
    ctx.lineTo(headX + 6.2 * s, -1.2 * s);
    ctx.lineTo(headX + 9.5 * s, 0.2 * s);
    ctx.lineTo(headX + 6.0 * s, 2.0 * s);
    ctx.lineTo(headX + 8.8 * s, 3.8 * s);
    ctx.lineTo(headX + 5.2 * s, 6.2 * s);
    ctx.lineTo(headX + 2.8 * s, 9.6 * s);
    ctx.lineTo(headX - 0.2 * s, 7.6 * s);
    ctx.lineTo(headX - 4.4 * s, 9.8 * s);
    ctx.lineTo(headX - 4.8 * s, 5.4 * s);
    ctx.lineTo(headX - 8.4 * s, 4.6 * s);
    ctx.lineTo(headX - 5.6 * s, 1.2 * s);
    ctx.lineTo(headX - 8.6 * s, -1.8 * s);
    ctx.lineTo(headX - 5.0 * s, -4.8 * s);
    ctx.lineTo(headX - 4.6 * s, -9.6 * s);
    ctx.lineTo(headX - 0.2 * s, -7.5 * s);
    ctx.lineTo(headX + 2.8 * s, -9.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Светлый блик на макушке розовых волос
    ctx.strokeStyle = 'rgba(255, 224, 230, 0.55)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(headX + 3.2 * s, -3.5 * s);
    ctx.quadraticCurveTo(headX + 0.2 * s, -1.5 * s, headX - 2.6 * s, -3.2 * s);
    ctx.moveTo(headX + 3.0 * s, 3.2 * s);
    ctx.quadraticCurveTo(headX + 0.5 * s, 1.8 * s, headX - 2.2 * s, 3.0 * s);
    ctx.stroke();

    // Визуал одышки после Блица (клубы пара от дыхания и капли пота)
    if (isWinded) {
      ctx.save();
      const breathPhase = (time * 1.45) % 1;
      for (let b = 0; b < 3; b++) {
        const bp = (breathPhase + b * 0.33) % 1;
        const bx = headX + (9.5 + bp * 11.5) * s;
        const by = (b - 1) * 3.2 * s + Math.sin(time * 4 + b * 2) * 2.2 * s;
        const br = (2.1 + bp * 3.2) * s;
        const ba = Math.sin(bp * PI) * 0.42;
        ctx.fillStyle = `rgba(226, 232, 240, ${ba.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, TAU);
        ctx.fill();
      }
      // Мелкая капля пота на виске
      const dropP = (time * 2.1) % 1;
      const dx = headX + 3.5 * s;
      const dy = (-9.2 - dropP * 3.5) * s;
      ctx.fillStyle = `rgba(186, 230, 253, ${(0.85 * (1 - dropP)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.3 * s, 2.0 * s, 0.3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    if (state === 'heal') drawBloodFlask(ctx, s);
    drawVoidSlowAura(ctx, e, s, time);
    ctx.restore();
  }

  // =========================================================================
  // 2. TOP-DOWN МОДЕЛЬ ТОДЗИ ФУСИГУРО (toji)
  // =========================================================================
  function drawTojiWeapon(ctx, isSpear, s, hurt, time, awakened) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (isSpear) {
      // ПРОКЛЯТОЕ КОПЬЁ НЕБЕС (Inverted Spear of Heaven)
      // Светлое серебристо-голубое сияние обнуления техник
      const pulse = 0.86 + 0.14 * Math.sin(time * 9.0);
      drawSoftGlow(
        ctx,
        14 * s,
        0,
        20 * s * pulse,
        'rgba(220, 250, 255, 0.72)',
        'rgba(96, 214, 255, 0.34)',
        'rgba(40, 120, 210, 0)'
      );

      // Кольцо-навершие на торце рукояти (для цепи)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.arc(-11.8 * s, 0, 2.5 * s, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#9aa8ba';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.arc(-11.8 * s, 0, 2.5 * s, 0, TAU);
      ctx.stroke();

      // Рукоять с белой обмоткой
      ctx.fillStyle = '#e4e8f0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-9.5 * s, -2.1 * s, 10.5 * s, 4.2 * s, 1.4 * s);
      ctx.fill();
      ctx.stroke();

      // Косые витки обмотки
      ctx.strokeStyle = '#384050';
      ctx.lineWidth = 0.95 * s;
      for (let i = 0; i < 4; i++) {
        const wx = (-7.8 + i * 2.2) * s;
        ctx.beginPath();
        ctx.moveTo(wx, -2.0 * s);
        ctx.lineTo(wx + 1.4 * s, 2.0 * s);
        ctx.stroke();
      }

      // Гарда-расширение с культовым круглым отверстием у основания клинка
      const guardG = ctx.createLinearGradient(0, -5 * s, 7 * s, 5 * s);
      guardG.addColorStop(0, '#5a6678');
      guardG.addColorStop(0.5, '#cbd8e8');
      guardG.addColorStop(1, '#3a4454');
      ctx.fillStyle = guardG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(0.4 * s, -3.0 * s);
      ctx.lineTo(4.2 * s, -5.6 * s);
      ctx.lineTo(8.4 * s, -4.4 * s);
      ctx.lineTo(8.4 * s, 4.4 * s);
      ctx.lineTo(4.2 * s, 5.6 * s);
      ctx.lineTo(0.4 * s, 3.0 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Культовый зубчатый клинок Проклятого копья небес
      const bladeG = ctx.createLinearGradient(6 * s, -6 * s, 30 * s, 6 * s);
      if (hurt) {
        bladeG.addColorStop(0, '#ffffff');
        bladeG.addColorStop(1, '#a8e6ff');
      } else {
        bladeG.addColorStop(0, '#96aec4');
        bladeG.addColorStop(0.45, '#e8f7ff');
        bladeG.addColorStop(0.8, '#b4e4ff');
        bladeG.addColorStop(1, '#ffffff');
      }
      ctx.fillStyle = bladeG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(7.2 * s, -4.0 * s);
      // Нижняя/верхняя ступенька-зубец (характерный профиль копья Тодзи)
      ctx.lineTo(13.8 * s, -6.2 * s);
      ctx.lineTo(12.6 * s, -3.5 * s);
      ctx.lineTo(22.5 * s, -4.6 * s);
      ctx.lineTo(31.5 * s, 0);
      ctx.lineTo(23.0 * s, 3.8 * s);
      ctx.lineTo(15.2 * s, 5.2 * s);
      ctx.lineTo(16.2 * s, 2.8 * s);
      ctx.lineTo(7.2 * s, 4.0 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Круглое сквозное отверстие у гарды (поверх стыка)
      ctx.fillStyle = '#0d0a0c';
      ctx.strokeStyle = '#9be8ff';
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.arc(5.2 * s, 0, 1.85 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Серебристо-голубой блик-ребро обнуления техник
      ctx.strokeStyle = '#d4f8ff';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(9.5 * s, 0);
      ctx.lineTo(28.5 * s, 0);
      ctx.stroke();
    } else {
      // ХИЩНЫЙ КИНЖАЛ ИЗ ТЁМНОЙ СТАЛИ С БАГРОВЫМ БЛИКОМ КРОВОТЕЧЕНИЯ
      drawSoftGlow(
        ctx,
        10 * s,
        0,
        12 * s,
        awakened ? 'rgba(220, 42, 86, 0.35)' : 'rgba(210, 32, 58, 0.24)',
        'rgba(120, 12, 30, 0.1)',
        'rgba(20, 4, 8, 0)'
      );

      // Тёмная обмотанная рукоять
      ctx.fillStyle = '#222630';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.roundRect(-7.5 * s, -1.8 * s, 8.2 * s, 3.6 * s, 1.2 * s);
      ctx.fill();
      ctx.stroke();

      // Короткая хищная гарда
      ctx.fillStyle = '#3d4454';
      ctx.beginPath();
      ctx.roundRect(0.2 * s, -3.8 * s, 2.4 * s, 7.6 * s, 0.9 * s);
      ctx.fill();
      ctx.stroke();

      // Клинок из тёмной стали
      const dgG = ctx.createLinearGradient(2 * s, -3.5 * s, 21 * s, 3.5 * s);
      dgG.addColorStop(0, '#1e2430');
      dgG.addColorStop(0.5, '#465266');
      dgG.addColorStop(1, '#98a6bc');
      ctx.fillStyle = dgG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(2.4 * s, -2.7 * s);
      ctx.lineTo(14.5 * s, -3.2 * s);
      ctx.lineTo(21.5 * s, 0);
      ctx.lineTo(13.8 * s, 2.5 * s);
      ctx.lineTo(2.4 * s, 2.7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Багровый блик кровотечения вдоль режущей кромки
      ctx.strokeStyle = '#ff3858';
      ctx.lineWidth = 1.35 * s;
      ctx.beginPath();
      ctx.moveTo(5.0 * s, -1.9 * s);
      ctx.lineTo(19.5 * s, -0.3 * s);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Проклятый Червь-инвентарь, обвитый вокруг торса и левого плеча Тодзи
  function drawInventoryWorm(ctx, s, hurt, awakened, time) {
    ctx.save();
    const wiggle = Math.sin(time * 4.2) * 0.8 * s;

    // Сегменты тела червя (идут диагонально по спине/боку к левому плечу)
    const segs = [
      { x: -7.5, y: 9.2, r: 2.6 },
      { x: -9.8, y: 5.5, r: 3.1 },
      { x: -10.8, y: 1.0, r: 3.4 },
      { x: -9.8, y: -3.8, r: 3.5 },
      { x: -7.2, y: -8.2, r: 3.6 },
      { x: -3.2, y: -11.2, r: 3.7 },
      { x: 1.4, y: -12.0, r: 3.6 }
    ];

    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const sx = seg.x * s;
      const sy = seg.y * s + (i % 2 === 0 ? wiggle * 0.4 : -wiggle * 0.3);
      const sr = seg.r * s;
      const wg = ctx.createRadialGradient(sx + 0.8 * s, sy - 0.8 * s, 0.4 * s, sx, sy, sr);
      if (hurt) {
        wg.addColorStop(0, '#f2d6ff');
        wg.addColorStop(1, '#9c6ec4');
      } else if (awakened) {
        wg.addColorStop(0, '#7c5399');
        wg.addColorStop(0.6, '#4c2c66');
        wg.addColorStop(1, '#261436');
      } else {
        wg.addColorStop(0, '#b58fd4');
        wg.addColorStop(0.55, '#825ba3');
        wg.addColorStop(1, '#4b2f66');
      }
      ctx.fillStyle = wg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Голова Червя-инвентаря на левом плече (смотрит чуть вперёд-влево)
    const hx = 5.4 * s;
    const hy = -10.8 * s + wiggle * 0.45;
    const hg = ctx.createRadialGradient(hx + 1 * s, hy - 1 * s, 0.5 * s, hx, hy, 4.3 * s);
    if (awakened) {
      hg.addColorStop(0, '#8e62ad');
      hg.addColorStop(1, '#331c47');
    } else {
      hg.addColorStop(0, '#c6a2e3');
      hg.addColorStop(1, '#5d3c7a');
    }
    ctx.fillStyle = hg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 4.2 * s, 3.4 * s, -0.25, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Крошечные глазки Червя
    for (const eyOff of [-1.25, 1.15]) {
      const ex = hx + 2.0 * s;
      const ey = hy + eyOff * s;
      ctx.fillStyle = awakened ? '#ffcad6' : '#f4eef8';
      ctx.beginPath();
      ctx.arc(ex, ey, 0.95 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#0d0810';
      ctx.beginPath();
      ctx.arc(ex + 0.35 * s, ey, 0.45 * s, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawToji(ctx, e, opts, anim) {
    const s = ((opts && opts.bodyScale) || 1.0) * 1.03;
    const hurt = anim.hurt;
    const time = anim.time;
    const state = anim.state;
    const awakened = !!e.tojiAwakened;
    const isSpear = (e.tojiWeapon || 'dagger') === 'spear';
    const isBlitz = (e.tojiBlitzTimer || 0) > 0;
    const isWinded = !isBlitz && (e.tojiWindedTimer || 0) > 0;
    const isDash = state === 'skill_dash' && e.skillDashKind === 'toji_dash';
    const isAttack = state === 'windup' || state === 'active' || state === 'recovery';

    ctx.save();

    // 1. Остаточные силуэты (afterimages) при Блице Небесного Ограничения, Небесном рывке или Пробуждении
    if (isBlitz) {
      const ghostCount = 4;
      const stepDist = 14.5 * s;
      const jitter = Math.sin(time * 42) * 3.8 * s;
      // Резкие скоростные шлейфы сверхскорости позади Тодзи
      ctx.save();
      ctx.lineCap = 'round';
      for (let ln = -2; ln <= 2; ln++) {
        const ly = ln * 6.4 * s + Math.sin(time * 30 + ln * 1.9) * 1.8 * s;
        const lLen = (34 + (Math.abs(ln) % 2) * 18) * s;
        const gLine = ctx.createLinearGradient(-lLen - 8 * s, ly, 4 * s, ly);
        gLine.addColorStop(0, 'rgba(103, 232, 249, 0)');
        gLine.addColorStop(0.55, ln % 2 === 0 ? 'rgba(103, 232, 249, 0.55)' : 'rgba(255, 46, 85, 0.52)');
        gLine.addColorStop(1, 'rgba(255, 255, 255, 0.85)');
        ctx.strokeStyle = gLine;
        ctx.lineWidth = (ln === 0 ? 2.4 : 1.5) * s;
        ctx.beginPath();
        ctx.moveTo(-lLen - 8 * s, ly);
        ctx.lineTo(4 * s, ly);
        ctx.stroke();
      }
      ctx.restore();

      for (let g = ghostCount; g >= 1; g--) {
        const gx = -g * stepDist;
        const gy = (g % 2 === 0 ? 1 : -1) * jitter * (g / ghostCount);
        const alpha = 0.44 * (1 - (g - 1) / (ghostCount + 0.4));
        ctx.save();
        ctx.globalAlpha = alpha;
        // Силуэт торса и плеч в сверхскорости
        ctx.fillStyle = g % 2 === 0 ? '#112a3d' : '#2a0e22';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 11.5 * s, 15.6 * s, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = g % 2 === 0 ? 'rgba(103, 232, 249, 0.88)' : 'rgba(255, 56, 98, 0.82)';
        ctx.lineWidth = 1.6 * s;
        ctx.stroke();
        // Силуэт головы
        ctx.fillStyle = g % 2 === 0 ? '#193b54' : '#3a142d';
        ctx.beginPath();
        ctx.arc(gx + 2.6 * s, gy, 7.6 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Вспышка-ореол Небесного Ограничения вокруг Тодзи в Блице
      drawSoftGlow(
        ctx,
        2 * s,
        0,
        34 * s * (0.9 + 0.1 * Math.sin(time * 28)),
        'rgba(224, 249, 255, 0.48)',
        'rgba(103, 232, 249, 0.24)',
        'rgba(255, 46, 85, 0)'
      );
    } else if (isDash || (awakened && anim.moveAmp > 0.22)) {
      const ghostCount = isDash ? 3 : 2;
      const stepDist = isDash ? 13.5 * s : 9.0 * s * anim.moveAmp;
      for (let g = ghostCount; g >= 1; g--) {
        const gx = -g * stepDist;
        const alpha = (isDash ? 0.36 : 0.24) * (1 - (g - 1) / (ghostCount + 0.5));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = isDash && isSpear ? '#224a68' : awakened ? '#361248' : '#1a1b28';
        ctx.beginPath();
        ctx.ellipse(gx, 0, 12 * s, 14.5 * s, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = isDash && isSpear ? 'rgba(120, 232, 255, 0.7)' : 'rgba(186, 86, 255, 0.58)';
        ctx.lineWidth = 1.4 * s;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Приглушённый контур и дымка усталости при одышке после Блица
    if (isWinded) {
      drawSoftGlow(
        ctx,
        0,
        0,
        25 * s,
        'rgba(148, 163, 184, 0.24)',
        'rgba(100, 116, 139, 0.14)',
        'rgba(30, 41, 59, 0)'
      );
    }

    // 2. Пульсирующая тёмно-фиолетовая / багровая хищная аура Пробуждения 2-го сезона
    if (awakened) {
      const pulse = 0.85 + 0.15 * Math.sin(time * 8.5);
      drawSoftGlow(
        ctx,
        0,
        0,
        30 * s * pulse,
        'rgba(148, 42, 210, 0.34)',
        'rgba(185, 22, 68, 0.20)',
        'rgba(20, 4, 28, 0)'
      );
      // Вращающиеся хищные тёмно-фиолетовые вихри
      ctx.save();
      ctx.rotate(-time * 3.2);
      for (let i = 0; i < 3; i++) {
        const a0 = i * (TAU / 3);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(184, 88, 255, 0.56)' : 'rgba(232, 38, 86, 0.48)';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.arc(0, 0, (19.5 + (i % 2) * 3) * s, a0, a0 + 1.15);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Расчёт позы рук и угла оружия
    let weaponAngle = isSpear ? 0.25 : 0.15;
    let rHandX = 11.5 * s;
    let rHandY = 12.2 * s;
    let lHandX = 8.0 * s;
    let lHandY = -12.6 * s;
    let torsoTwist = 0;

    if (isBlitz) {
      rHandX = 18.5 * s;
      rHandY = 5.5 * s;
      lHandX = -3.5 * s;
      lHandY = -14.2 * s;
      weaponAngle = -0.14 + Math.sin(time * 45) * 0.22;
      torsoTwist = 0.26;
    } else if (isDash) {
      rHandX = 17.5 * s;
      rHandY = 6.5 * s;
      lHandX = -2.0 * s;
      lHandY = -13.5 * s;
      weaponAngle = -0.05;
      torsoTwist = 0.18;
    } else if (isAttack) {
      const dir = anim.swingDir;
      if (state === 'windup') {
        const w = easeOut(anim.t);
        weaponAngle = dir * (-1.35 * w);
        rHandX = (10.5 - 3.5 * w) * s;
        rHandY = (12.0 + dir * 4.5 * w) * s;
        torsoTwist = -dir * 0.22 * w;
      } else if (state === 'active') {
        const a = easeOut(anim.t);
        weaponAngle = lerp(-dir * 1.25, dir * 1.35, a);
        rHandX = (14.5 + 4.5 * Math.sin(a * PI)) * s;
        rHandY = (10.5 - dir * 8.0 * a) * s;
        torsoTwist = dir * 0.28 * a;
      } else {
        const r = easeInOut(anim.t);
        weaponAngle = lerp(dir * 1.35, isSpear ? 0.25 : 0.15, r);
        rHandX = lerp(14.5, 11.5, r) * s;
        rHandY = lerp(10.5 - dir * 6.0, 12.2, r) * s;
        torsoTwist = dir * 0.28 * (1 - r);
      }
    } else if (anim.isBlocking) {
      rHandX = 13.5 * s;
      rHandY = 5.5 * s;
      lHandX = 11.5 * s;
      lHandY = -8.0 * s;
      weaponAngle = -0.95;
    } else {
      const walkSwing = Math.sin(anim.step) * 2.5 * anim.moveAmp * s;
      rHandX += walkSwing;
      lHandX -= walkSwing;
      torsoTwist = Math.sin(anim.step) * 0.07 * anim.moveAmp;
    }

    ctx.rotate(torsoTwist);

    // Светлые шаровары (видны при шаге/стойке чуть позади и по бокам таза)
    const stride = Math.sin(anim.step) * 4.8 * anim.moveAmp * s;
    const pantsFill = hurt ? '#d8d2cc' : awakened ? '#534c5c' : '#d6cfc2';
    ctx.fillStyle = pantsFill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    for (const side of [-1, 1]) {
      const px = -3.5 * s + stride * side;
      const py = side * 7.8 * s;
      ctx.beginPath();
      ctx.ellipse(px, py, 6.2 * s, 4.6 * s, side * 0.15, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Мускулистые открытые предплечья Тодзи
    const drawTojiArm = (hx, hy, side) => {
      const shX = 1.2 * s;
      const shY = side * 13.4 * s;
      const midX = lerp(shX, hx, 0.45);
      const midY = lerp(shY, hy, 0.45) + side * 1.6 * s;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Короткий рукав облегающей чёрной футболки
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.4 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(midX, midY);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#8a94a8' : awakened ? '#14101a' : '#1b1e26';
      ctx.lineWidth = 5.6 * s;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(midX, midY);
      ctx.stroke();

      // Открытое мускулистое предплечье
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.8 * s;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.strokeStyle = hurt ? '#ffe8e0' : awakened ? '#cfaea2' : '#e8c4b0';
      ctx.lineWidth = 4.2 * s;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Кисть
      ctx.fillStyle = hurt ? '#ffffff' : awakened ? '#d8b8ac' : '#f0d0be';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.3 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    drawTojiArm(lHandX, lHandY, -1);
    drawTojiArm(rHandX, rHandY, 1);

    // Оружие в правой руке
    ctx.save();
    ctx.translate(rHandX, rHandY);
    ctx.rotate(weaponAngle);
    drawTojiWeapon(ctx, isSpear, s, hurt, time, awakened);
    ctx.restore();

    // Атлетичный торс в облегающей чёрной футболке (широкие плечи, рельеф)
    const shirtG = ctx.createRadialGradient(2.5 * s, -2 * s, 1, 0, 0, 16.5 * s);
    if (hurt) {
      shirtG.addColorStop(0, '#c8d0dc');
      shirtG.addColorStop(0.6, '#6e7688');
      shirtG.addColorStop(1, '#2a2e3a');
    } else if (awakened) {
      shirtG.addColorStop(0, '#2a1834');
      shirtG.addColorStop(0.55, '#130e18');
      shirtG.addColorStop(1, '#08060b');
    } else {
      shirtG.addColorStop(0, '#2c313d');
      shirtG.addColorStop(0.55, '#171a22');
      shirtG.addColorStop(1, '#0a0c10');
    }
    ctx.fillStyle = shirtG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.ellipse(0.6 * s, 0, (11.4 + anim.breathe * 0.35) * s, (16.0 + anim.breathe * 0.25) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Рельеф плеч и трапеций на облегающей футболке
    ctx.strokeStyle = awakened ? 'rgba(180, 92, 230, 0.32)' : 'rgba(130, 146, 175, 0.26)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.arc(0.5 * s, -9.5 * s, 5.2 * s, -0.6, 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.5 * s, 9.5 * s, 5.2 * s, -1.4, 0.6);
    ctx.stroke();

    // Проклятый Червь-инвентарь, обвитый вокруг торса и плеча
    drawInventoryWorm(ctx, s, hurt, awakened, time);

    // Голова Тодзи
    const headX = 2.8 * s;
    const headR = 8.2 * s;
    const skinG = ctx.createRadialGradient(headX + 2.4 * s, -1.2 * s, 1, headX, 0, headR);
    skinG.addColorStop(0, hurt ? '#ffffff' : awakened ? '#e0c4ba' : '#f2d5c4');
    skinG.addColorStop(1, hurt ? '#d2bcbc' : awakened ? '#a6887e' : '#c8a492');
    ctx.fillStyle = skinG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Холодные светящиеся глаза / хищный отблеск в Пробуждении 2-го сезона!
    if (awakened) {
      const eyeX = headX + 5.8 * s;
      for (const eyOff of [-2.4, 2.4]) {
        const ey = eyOff * s;
        drawSoftGlow(
          ctx,
          eyeX,
          ey,
          4.8 * s,
          'rgba(240, 210, 255, 0.92)',
          'rgba(182, 84, 255, 0.55)',
          'rgba(120, 20, 180, 0)'
        );
        ctx.fillStyle = '#f5e8ff';
        ctx.beginPath();
        ctx.ellipse(eyeX, ey, 1.45 * s, 0.95 * s, 0, 0, TAU);
        ctx.fill();
      }
    }

    // Растрёпанные чёрные волосы Тодзи
    const hairG = ctx.createRadialGradient(headX + 0.5 * s, -1.5 * s, 1, headX - 1 * s, 0, headR * 1.35);
    if (hurt) {
      hairG.addColorStop(0, '#6a7284');
      hairG.addColorStop(1, '#262a34');
    } else if (awakened) {
      hairG.addColorStop(0, '#2a2236');
      hairG.addColorStop(0.55, '#120e18');
      hairG.addColorStop(1, '#07050a');
    } else {
      hairG.addColorStop(0, '#2c313f');
      hairG.addColorStop(0.55, '#13161e');
      hairG.addColorStop(1, '#08090d');
    }
    ctx.fillStyle = hairG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(headX + 5.6 * s, -5.8 * s);
    ctx.lineTo(headX + 8.6 * s, -3.0 * s);
    ctx.lineTo(headX + 5.2 * s, -1.2 * s);
    ctx.lineTo(headX + 8.2 * s, 0.8 * s);
    ctx.lineTo(headX + 5.4 * s, 2.6 * s);
    ctx.lineTo(headX + 6.4 * s, 5.4 * s);
    ctx.lineTo(headX + 2.4 * s, 8.8 * s);
    ctx.lineTo(headX - 1.2 * s, 7.6 * s);
    ctx.lineTo(headX - 5.2 * s, 9.2 * s);
    ctx.lineTo(headX - 6.2 * s, 5.0 * s);
    ctx.lineTo(headX - 9.4 * s, 3.2 * s);
    ctx.lineTo(headX - 7.2 * s, 0);
    ctx.lineTo(headX - 9.2 * s, -3.4 * s);
    ctx.lineTo(headX - 5.8 * s, -5.4 * s);
    ctx.lineTo(headX - 5.0 * s, -9.2 * s);
    ctx.lineTo(headX - 0.8 * s, -7.8 * s);
    ctx.lineTo(headX + 2.6 * s, -8.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Прохладный блик на чёрных волосах
    ctx.strokeStyle = awakened ? 'rgba(176, 118, 240, 0.36)' : 'rgba(130, 152, 192, 0.28)';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.moveTo(headX + 2.5 * s, -3.6 * s);
    ctx.quadraticCurveTo(headX - 1.5 * s, -1.8 * s, headX - 4.8 * s, -3.0 * s);
    ctx.moveTo(headX + 2.2 * s, 3.4 * s);
    ctx.quadraticCurveTo(headX - 1.5 * s, 2.0 * s, headX - 4.5 * s, 3.0 * s);
    ctx.stroke();

    // Визуал одышки после Блица (клубы пара от дыхания и капли пота)
    if (isWinded) {
      ctx.save();
      const breathPhase = (time * 1.45) % 1;
      for (let b = 0; b < 3; b++) {
        const bp = (breathPhase + b * 0.33) % 1;
        const bx = headX + (9.5 + bp * 11.5) * s;
        const by = (b - 1) * 3.2 * s + Math.sin(time * 4 + b * 2) * 2.2 * s;
        const br = (2.1 + bp * 3.2) * s;
        const ba = Math.sin(bp * PI) * 0.42;
        ctx.fillStyle = `rgba(226, 232, 240, ${ba.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, TAU);
        ctx.fill();
      }
      // Мелкая капля пота на виске
      const dropP = (time * 2.1) % 1;
      const dx = headX + 3.5 * s;
      const dy = (-9.2 - dropP * 3.5) * s;
      ctx.fillStyle = `rgba(186, 230, 253, ${(0.85 * (1 - dropP)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.3 * s, 2.0 * s, 0.3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    if (state === 'heal') drawBloodFlask(ctx, s);
    drawVoidSlowAura(ctx, e, s, time);
    ctx.restore();
  }

  // =========================================================================
  // 3. ПОВЕРЖЕННЫЕ МОДЕЛИ (drawDead)
  // =========================================================================
  function drawDead(ctx, e, opts) {
    if (!handles(e)) return;
    const s = (opts && opts.bodyScale) || 1.0;
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.5);

    const pool = ctx.createRadialGradient(0, 2, 4, 0, 2, 26 * s);
    if (e.heroClass === 'itadori') {
      pool.addColorStop(0, 'rgba(92, 14, 28, 0.62)');
      pool.addColorStop(0.65, 'rgba(32, 8, 16, 0.34)');
    } else {
      pool.addColorStop(0, 'rgba(54, 18, 66, 0.58)');
      pool.addColorStop(0.65, 'rgba(20, 10, 28, 0.32)');
    }
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(0, 2.5 * s, 26 * s, 16 * s, 0, 0, TAU);
    ctx.fill();

    if (e.heroClass === 'itadori') {
      // Тёмно-синяя куртка и красный капюшон
      ctx.fillStyle = '#151f36';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-2 * s, 0, 17 * s, 10.5 * s, 0.08, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#b81c2e';
      ctx.beginPath();
      ctx.ellipse(5 * s, 0, 7.5 * s, 9.5 * s, 0.1, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Голова с розовыми волосами
      ctx.fillStyle = '#e67688';
      ctx.beginPath();
      ctx.arc(13.5 * s, 1 * s, 7.2 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else {
      // Светлые шаровары + чёрная футболка + свернувшийся червь + чёрные волосы
      ctx.fillStyle = '#bfb6a6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-10 * s, 1 * s, 9.5 * s, 7.5 * s, 0.1, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#151820';
      ctx.beginPath();
      ctx.ellipse(1 * s, 0, 13 * s, 10.5 * s, 0.05, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#754e94';
      ctx.beginPath();
      ctx.ellipse(3 * s, -7.5 * s, 7.2 * s, 3.2 * s, -0.3, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#141720';
      ctx.beginPath();
      ctx.arc(14 * s, 1 * s, 7.2 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // 4. КРОВАВЫЕ КОПЬЯ ИТАДОРИ (jjk_blood_spear)
  // Вызывается после ctx.translate(pr.x, pr.y); ctx.rotate(pr.angle);
  // =========================================================================
  function drawProjectile(ctx, pr, gameTime) {
    if (!pr || pr.kind !== 'jjk_blood_spear') return false;
    if (pr.destroyedByTech) return true;
    const t = gameTime || 0;
    const r = pr.radius || 9;
    const pulse = 0.9 + 0.1 * Math.sin(t * 28 + (pr.x || 0) * 0.05);
    const tailLen = r * 4.4;
    const tipX = r * 2.35;

    ctx.save();

    // Лазурно-золотой ореол отражённого / перенаправленного копья
    if (pr.redirected) {
      drawSoftGlow(
        ctx,
        r * 0.2,
        0,
        r * 3.15 * pulse,
        'rgba(255, 236, 158, 0.72)',
        'rgba(76, 201, 255, 0.44)',
        'rgba(28, 120, 220, 0)'
      );
      ctx.strokeStyle = 'rgba(122, 230, 255, 0.85)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(r * 0.25, 0, r * 1.95, r * 0.95, 0, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 222, 118, 0.88)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(r * 0.25, 0, r * 2.35, r * 1.25, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Багровый шлейф позади копья
    const tailG = ctx.createLinearGradient(-tailLen, 0, tipX * 0.85, 0);
    tailG.addColorStop(0, 'rgba(98, 8, 22, 0)');
    tailG.addColorStop(0.45, 'rgba(176, 16, 42, 0.45)');
    tailG.addColorStop(0.85, 'rgba(232, 28, 58, 0.82)');
    tailG.addColorStop(1, 'rgba(255, 118, 138, 0.95)');
    ctx.fillStyle = tailG;
    ctx.beginPath();
    ctx.moveTo(tipX * 0.75, 0);
    ctx.quadraticCurveTo(-tailLen * 0.15, -r * 0.68, -tailLen, Math.sin(t * 26) * 2.2);
    ctx.quadraticCurveTo(-tailLen * 0.15, r * 0.68, tipX * 0.75, 0);
    ctx.closePath();
    ctx.fill();

    // Мягкое алое свечение вокруг острия
    drawSoftGlow(
      ctx,
      r * 0.65,
      0,
      r * 2.05 * pulse,
      'rgba(255, 128, 148, 0.72)',
      'rgba(212, 18, 48, 0.34)',
      'rgba(90, 6, 18, 0)'
    );

    // Вытянутое сжатое копьё из тёмно-алой крови с чётким тёмным контуром
    const spearG = ctx.createLinearGradient(-tailLen * 0.45, 0, tipX, 0);
    spearG.addColorStop(0, '#5a0614');
    spearG.addColorStop(0.55, '#c4122e');
    spearG.addColorStop(1, '#ff405e');
    ctx.fillStyle = spearG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(tipX, 0);
    ctx.lineTo(r * 0.45, -r * 0.56);
    ctx.lineTo(-r * 0.1, -r * 0.28);
    ctx.lineTo(-tailLen * 0.52, 0);
    ctx.lineTo(-r * 0.1, r * 0.28);
    ctx.lineTo(r * 0.45, r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Яркое ядро сжатой крови вдоль оси
    ctx.strokeStyle = '#ffd0d8';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-tailLen * 0.26, 0);
    ctx.lineTo(tipX * 0.86, 0);
    ctx.stroke();

    // Капли крови, срывающиеся по бокам копья
    for (let i = 0; i < 4; i++) {
      const phase = ((t * 11 + i * 0.27) % 1);
      const side = i % 2 === 0 ? -1 : 1;
      const dx = lerp(r * 0.9, -tailLen * 0.85, phase);
      const dy = side * (r * 0.42 + phase * r * 0.72);
      const dr = (2.1 - phase * 1.15);
      ctx.fillStyle = i % 2 === 0 ? '#ff4664' : '#9c0c24';
      ctx.beginPath();
      ctx.ellipse(dx, dy, dr * 1.45, dr * 0.85, 0, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  // =========================================================================
  // 5. ТЕРРИТОРИЯ «РОДНОЙ ГОРОД» (itadori_domain, fullMap: true)
  // Белый молочно-снежный сквер родного города с декоративными объектами под бойцами!
  // 0 ctx.shadowBlur, статичная привязка к (W, H), плавный fadeIn / fadeOut.
  // =========================================================================
  function drawTownParkBench(ctx, x, y, rot, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Мягкая тень на снегу
    ctx.fillStyle = 'rgba(110, 124, 148, 0.24)';
    ctx.beginPath();
    ctx.roundRect(-27 * s, -7 * s, 58 * s, 21 * s, 4 * s);
    ctx.fill();

    // Чугунные ножки и боковые подлокотники
    ctx.fillStyle = '#2d333d';
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 1.25;
    for (const lx of [-21, 21]) {
      ctx.beginPath();
      ctx.roundRect((lx - 2.6) * s, -10.5 * s, 5.2 * s, 21 * s, 1.5 * s);
      ctx.fill();
      ctx.stroke();
    }

    // Деревянные рейки сиденья и спинки (3 рейки сверху вниз)
    const slats = [
      { y: -8.2, h: 4.4, col: '#9e6c3f' },
      { y: -2.4, h: 4.8, col: '#b8824e' },
      { y: 3.6, h: 4.6, col: '#c7925c' }
    ];
    for (const sl of slats) {
      ctx.fillStyle = sl.col;
      ctx.strokeStyle = '#261d17';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.roundRect(-25 * s, sl.y * s, 50 * s, sl.h * s, 1.2 * s);
      ctx.fill();
      ctx.stroke();

      // Лёгкий снежный блик по верхнему краю рейки
      ctx.strokeStyle = 'rgba(248, 250, 255, 0.42)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-23 * s, (sl.y + 0.9) * s);
      ctx.lineTo(23 * s, (sl.y + 0.9) * s);
      ctx.stroke();
    }

    // Заклёпки на чугунных планках
    ctx.fillStyle = '#5d6778';
    for (const lx of [-21, 21]) {
      for (const ry of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.arc(lx * s, ry * s, 1.1 * s, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawTownSandbox(ctx, x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);

    // Тень под песочницей
    ctx.fillStyle = 'rgba(116, 128, 150, 0.22)';
    ctx.beginPath();
    ctx.roundRect(-w * 0.5 + 4, -h * 0.5 + 5, w, h, 6);
    ctx.fill();

    // Деревянный бортик
    ctx.fillStyle = '#b48454';
    ctx.strokeStyle = '#2e2219';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 5);
    ctx.fill();
    ctx.stroke();

    // Внутренний песок
    const pad = 7;
    const sandG = ctx.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
    sandG.addColorStop(0, '#efe1be');
    sandG.addColorStop(0.55, '#e4d1a6');
    sandG.addColorStop(1, '#d4bc8c');
    ctx.fillStyle = sandG;
    ctx.strokeStyle = '#6e5236';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5 + pad, -h * 0.5 + pad, w - pad * 2, h - pad * 2, 3);
    ctx.fill();
    ctx.stroke();

    // Лёгкие волны песка
    ctx.strokeStyle = 'rgba(168, 138, 92, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.26, -h * 0.12);
    ctx.quadraticCurveTo(0, -h * 0.22, w * 0.24, -h * 0.06);
    ctx.moveTo(-w * 0.22, h * 0.14);
    ctx.quadraticCurveTo(w * 0.04, h * 0.04, w * 0.26, h * 0.18);
    ctx.stroke();

    // Маленькое красное ведёрко и жёлтый совочек в углу
    const bx = -w * 0.22;
    const by = h * 0.15;
    ctx.fillStyle = '#d6454e';
    ctx.strokeStyle = '#24181b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, 5.2, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2d399';
    ctx.beginPath();
    ctx.arc(bx, by, 3.0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = '#e5b23a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 8, by + 3);
    ctx.lineTo(bx + 17, by - 4);
    ctx.stroke();

    ctx.restore();
  }

  function drawTownSlide(ctx, x, y, rot, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Мягкая падающая тень на снегу
    ctx.fillStyle = 'rgba(105, 118, 142, 0.24)';
    ctx.beginPath();
    ctx.roundRect(-48 * s, -11 * s, 102 * s, 28 * s, 6 * s);
    ctx.fill();

    // Лесенка слева (4 жёлтые ступеньки между стальными поручнями)
    ctx.fillStyle = '#e8b63a';
    ctx.strokeStyle = '#232026';
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 4; i++) {
      const sx = (-44 + i * 7.5) * s;
      ctx.beginPath();
      ctx.roundRect(sx, -9.5 * s, 4.2 * s, 19 * s, 1.0 * s);
      ctx.fill();
      ctx.stroke();
    }

    // Стальные боковые поручни лесенки
    ctx.strokeStyle = '#232026';
    ctx.lineWidth = 4.2 * s;
    ctx.lineCap = 'round';
    for (const py of [-10.5, 10.5]) {
      ctx.beginPath();
      ctx.moveTo(-46 * s, py * s);
      ctx.lineTo(-14 * s, py * s);
      ctx.stroke();
    }
    ctx.strokeStyle = '#6c7c92';
    ctx.lineWidth = 2.2 * s;
    for (const py of [-10.5, 10.5]) {
      ctx.beginPath();
      ctx.moveTo(-46 * s, py * s);
      ctx.lineTo(-14 * s, py * s);
      ctx.stroke();
    }

    // Верхняя площадка горки
    ctx.fillStyle = '#e3b23c';
    ctx.strokeStyle = '#232026';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-16 * s, -12.5 * s, 20 * s, 25 * s, 3 * s);
    ctx.fill();
    ctx.stroke();

    // Ограждение площадки
    ctx.strokeStyle = '#cf4646';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-14 * s, -12 * s);
    ctx.lineTo(3 * s, -12 * s);
    ctx.moveTo(-14 * s, 12 * s);
    ctx.lineTo(3 * s, 12 * s);
    ctx.stroke();

    // Гладкий голубовато-стальной скат горки
    const chuteG = ctx.createLinearGradient(4 * s, -11 * s, 48 * s, 11 * s);
    chuteG.addColorStop(0, '#5a9ec9');
    chuteG.addColorStop(0.45, '#9ed4f2');
    chuteG.addColorStop(0.85, '#6cb0db');
    chuteG.addColorStop(1, '#4b86b0');
    ctx.fillStyle = chuteG;
    ctx.strokeStyle = '#232026';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.roundRect(3 * s, -10.5 * s, 45 * s, 21 * s, 4 * s);
    ctx.fill();
    ctx.stroke();

    // Яркие красно-коралловые бортики ската
    ctx.fillStyle = '#d64747';
    ctx.strokeStyle = '#232026';
    ctx.lineWidth = 1.2;
    for (const by of [-12.2, 9.2]) {
      ctx.beginPath();
      ctx.roundRect(3 * s, by * s, 45 * s, 3.0 * s, 1.2 * s);
      ctx.fill();
      ctx.stroke();
    }

    // Продольные блики металла на скате
    ctx.strokeStyle = 'rgba(245, 252, 255, 0.72)';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo(8 * s, -3.5 * s);
    ctx.lineTo(43 * s, -3.5 * s);
    ctx.stroke();

    ctx.restore();
  }

  function drawTownLampPost(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);

    // Тёплый мягкий ореол света вокруг фонаря
    drawSoftGlow(
      ctx,
      0,
      0,
      46 * s,
      'rgba(255, 224, 152, 0.28)',
      'rgba(255, 206, 122, 0.12)',
      'rgba(255, 196, 110, 0)'
    );

    // Длинная тень от столба на снегу
    ctx.strokeStyle = 'rgba(104, 118, 144, 0.24)';
    ctx.lineWidth = 4.5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(24 * s, 16 * s);
    ctx.stroke();

    // Основание и верхний кованый плафон (вид сверху)
    ctx.fillStyle = '#2b323d';
    ctx.strokeStyle = '#14171d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 7.2 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Тёплое стекло фонаря
    ctx.fillStyle = '#ffebb8';
    ctx.strokeStyle = '#4a4030';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(0, 0, 4.0 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Навершие колпака
    ctx.fillStyle = '#1f252e';
    ctx.beginPath();
    ctx.arc(0, 0, 1.8 * s, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  function drawTownTree(ctx, x, y, r, variant) {
    ctx.save();
    ctx.translate(x, y);

    // Мягкая тень кроны на белом снегу
    ctx.fillStyle = 'rgba(106, 120, 146, 0.22)';
    ctx.beginPath();
    ctx.ellipse(6, 7, r * 1.04, r * 0.96, 0.2, 0, TAU);
    ctx.fill();

    // Палитра кроны: 0 = парковая зелень, 1 = осенний янтарный клён, 2 = приглушённая ель
    const pal =
      variant === 1
        ? { dark: '#9e5838', mid: '#cf7c4e', light: '#e8aa68', snow: 'rgba(250, 252, 255, 0.58)' }
        : variant === 2
          ? { dark: '#3e6650', mid: '#59876c', light: '#7ca88d', snow: 'rgba(246, 250, 255, 0.65)' }
          : { dark: '#4d7856', mid: '#6e9c74', light: '#95bf94', snow: 'rgba(248, 251, 255, 0.60)' };

    // Нижний слой листвы (5 перекрывающихся пушистых лепестков)
    const lobes = [
      { a: 0.2, d: 0.34, sr: 0.62 },
      { a: 1.45, d: 0.36, sr: 0.60 },
      { a: 2.75, d: 0.35, sr: 0.64 },
      { a: 4.05, d: 0.33, sr: 0.58 },
      { a: 5.25, d: 0.35, sr: 0.61 }
    ];
    ctx.fillStyle = pal.dark;
    ctx.strokeStyle = '#252e29';
    ctx.lineWidth = 1.45;
    for (const lb of lobes) {
      ctx.beginPath();
      ctx.arc(Math.cos(lb.a) * r * lb.d, Math.sin(lb.a) * r * lb.d, r * lb.sr, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Средний слой листвы
    ctx.fillStyle = pal.mid;
    for (let i = 0; i < lobes.length; i++) {
      const lb = lobes[i];
      ctx.beginPath();
      ctx.arc(
        Math.cos(lb.a + 0.35) * r * (lb.d * 0.72),
        Math.sin(lb.a + 0.35) * r * (lb.d * 0.72),
        r * (lb.sr * 0.74),
        0,
        TAU
      );
      ctx.fill();
    }

    // Светлая верхушка кроны + лёгкая припорошенность снегом
    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.arc(-r * 0.1, -r * 0.1, r * 0.44, 0, TAU);
    ctx.fill();

    ctx.fillStyle = pal.snow;
    ctx.beginPath();
    ctx.arc(-r * 0.14, -r * 0.16, r * 0.26, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.22, -r * 0.2, r * 0.16, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  function drawDomain(ctx, dom, gameTime) {
    if (!dom || dom.kind !== 'itadori_domain' || (dom.timer || 0) <= 0) return;

    const t = gameTime || 0;
    const maxDur = Math.max(1, dom.maxDuration || 12);
    const elapsed = maxDur - dom.timer;
    const enter = clamp(elapsed / 0.55, 0, 1);
    const exit = clamp(dom.timer / 0.75, 0, 1);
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

    // Позиция владельца для кольца «ударов по душе»
    let owner = null;
    if (typeof players !== 'undefined' && Array.isArray(players)) {
      owner = players.find((p) => p && p.id === dom.ownerId) || null;
    }
    const ox = owner ? owner.x : dom.x;
    const oy = owner ? owner.y : dom.y;
    const ownerBfReady = !!(owner && (owner.itadoriBfCd || 0) <= 0);

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Светлый белый / молочно-снежный фон на всю карту (~0.83–0.88 альфа, чтобы арена стала белой, а бойцы и зоны атак были 100% контрастны)
    const bgG = ctx.createRadialGradient(cx, cy, diagR * 0.12, cx, cy, diagR * 1.04);
    bgG.addColorStop(0, 'rgba(249, 250, 253, 0.83)');
    bgG.addColorStop(0.58, 'rgba(240, 244, 250, 0.85)');
    bgG.addColorStop(0.86, 'rgba(224, 231, 242, 0.87)');
    bgG.addColorStop(1, 'rgba(198, 210, 228, 0.88)');
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, W, H);

    // Мягкие зимние сугробы-блики по углам для объёма
    drawSoftGlow(ctx, W * 0.14, H * 0.18, Math.min(W, H) * 0.32, 'rgba(255, 255, 255, 0.34)', 'rgba(232, 240, 252, 0.16)', 'rgba(220, 232, 248, 0)');
    drawSoftGlow(ctx, W * 0.86, H * 0.80, Math.min(W, H) * 0.34, 'rgba(255, 255, 255, 0.30)', 'rgba(226, 236, 250, 0.14)', 'rgba(215, 228, 246, 0)');

    // 2. Извилистая парковая тропинка через сквер (статична по координатам карты)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(182, 176, 166, 0.62)';
    ctx.lineWidth = 60;
    ctx.beginPath();
    ctx.moveTo(W * 0.10, H * 0.86);
    ctx.bezierCurveTo(W * 0.32, H * 0.66, W * 0.36, H * 0.44, W * 0.54, H * 0.46);
    ctx.bezierCurveTo(W * 0.72, H * 0.48, W * 0.74, H * 0.26, W * 0.90, H * 0.14);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(228, 223, 214, 0.78)';
    ctx.lineWidth = 52;
    ctx.beginPath();
    ctx.moveTo(W * 0.10, H * 0.86);
    ctx.bezierCurveTo(W * 0.32, H * 0.66, W * 0.36, H * 0.44, W * 0.54, H * 0.46);
    ctx.bezierCurveTo(W * 0.72, H * 0.48, W * 0.74, H * 0.26, W * 0.90, H * 0.14);
    ctx.stroke();

    // Аккуратная пунктирная кромка плиток дорожки
    ctx.strokeStyle = 'rgba(164, 158, 148, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(W * 0.10, H * 0.86);
    ctx.bezierCurveTo(W * 0.32, H * 0.66, W * 0.36, H * 0.44, W * 0.54, H * 0.46);
    ctx.bezierCurveTo(W * 0.72, H * 0.48, W * 0.74, H * 0.26, W * 0.90, H * 0.14);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 3. Декоративные неразрушаемые объекты родного города (строго под бойцами)
    // Песочница и детская горка в зоне площадки
    drawTownSandbox(ctx, W * 0.23, H * 0.31, 86, 62);
    drawTownSlide(ctx, W * 0.34, H * 0.26, -0.22, 1.0);

    // Парковые скамейки
    drawTownParkBench(ctx, W * 0.66, H * 0.23, 0.18, 1.0);
    drawTownParkBench(ctx, W * 0.27, H * 0.73, -0.26, 1.0);
    drawTownParkBench(ctx, W * 0.74, H * 0.71, -0.14, 1.0);

    // Фонарные столбы вдоль тропинки
    drawTownLampPost(ctx, W * 0.43, H * 0.33, 1.0);
    drawTownLampPost(ctx, W * 0.58, H * 0.64, 1.0);
    drawTownLampPost(ctx, W * 0.79, H * 0.40, 1.0);

    // Деревья по краям сквера (зелень + осенние клёны, не перекрывают центр боя)
    drawTownTree(ctx, W * 0.12, H * 0.20, 34, 0);
    drawTownTree(ctx, W * 0.87, H * 0.24, 36, 1);
    drawTownTree(ctx, W * 0.13, H * 0.77, 35, 2);
    drawTownTree(ctx, W * 0.85, H * 0.79, 34, 0);
    drawTownTree(ctx, W * 0.52, H * 0.13, 30, 1);
    drawTownTree(ctx, W * 0.47, H * 0.87, 32, 2);

    // 4. Аккуратная рамка границ Территории по периметру арены
    const borderPulse = 0.5 + 0.5 * Math.sin(t * 3.8);
    ctx.strokeStyle = `rgba(186, 48, 72, ${(0.36 + borderPulse * 0.2).toFixed(3)})`;
    ctx.lineWidth = 3.0;
    ctx.strokeRect(tile * 0.75, tile * 0.75, W - tile * 1.5, H - tile * 1.5);

    ctx.strokeStyle = `rgba(110, 134, 168, ${(0.28 + borderPulse * 0.14).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(tile * 0.92, tile * 0.92, W - tile * 1.84, H - tile * 1.84);
    ctx.setLineDash([]);

    // 5. Спокойно падающие снежинки и редкие лепестки
    const flakeCount = 26;
    for (let i = 0; i < flakeCount; i++) {
      const speedX = 10 + (i % 5) * 4;
      const speedY = 14 + (i % 4) * 5;
      const px = ((i * 173.7 + t * speedX + Math.sin(t * 1.0 + i) * 24) % W + W) % W;
      const py = ((i * 119.3 + t * speedY + Math.cos(t * 0.8 + i * 1.3) * 14) % H + H) % H;
      const fAlpha = 0.45 + 0.25 * Math.sin(t * 2.2 + i * 1.9);

      ctx.save();
      ctx.translate(px, py);
      ctx.globalAlpha = alpha * fAlpha;
      if (i % 6 === 0) {
        ctx.rotate(t * 1.3 + i);
        ctx.fillStyle = '#e06478';
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.8, 1.8, 0, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(130, 152, 185, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, 2.0 + (i % 3) * 0.65, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Контрастное кольцо «ударов по душе» вокруг Итадори (чётко читается на белом фоне!)
    if (ox != null && oy != null) {
      const soulR = 46 + Math.sin(t * 4.5) * 2.5;
      drawSoftGlow(
        ctx,
        ox,
        oy,
        soulR * 1.3,
        ownerBfReady ? 'rgba(220, 24, 58, 0.22)' : 'rgba(185, 58, 78, 0.14)',
        'rgba(150, 28, 52, 0.07)',
        'rgba(40, 8, 16, 0)'
      );

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(t * 0.85);
      ctx.strokeStyle = ownerBfReady ? 'rgba(210, 20, 52, 0.78)' : 'rgba(156, 48, 68, 0.56)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, soulR, 0, TAU);
      ctx.stroke();

      ctx.rotate(-t * 1.55);
      ctx.strokeStyle = ownerBfReady ? 'rgba(24, 10, 16, 0.62)' : 'rgba(92, 36, 52, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([7, 9]);
      ctx.beginPath();
      ctx.arc(0, 0, soulR - 6.5, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let k = 0; k < 6; k++) {
        const a = k * (TAU / 6);
        ctx.strokeStyle = ownerBfReady ? 'rgba(218, 24, 56, 0.82)' : 'rgba(148, 46, 66, 0.62)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (soulR - 4), Math.sin(a) * (soulR - 4));
        ctx.lineTo(Math.cos(a) * (soulR + 4), Math.sin(a) * (soulR + 4));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Редкие трескучие чёрно-алые разряды Чёрной молнии по периметру и у кольца
    for (let i = 0; i < 4; i++) {
      const cycle = (t * 1.45 + i * 0.73) % 1;
      if (cycle > 0.22) continue;
      const slot = Math.floor(t * 1.45 + i * 0.73);
      const sparkAlpha = Math.sin((cycle / 0.22) * PI) * 0.88;
      ctx.save();
      ctx.globalAlpha = alpha * sparkAlpha;
      let x0, y0, x1, y1;
      if (i === 0 && ox != null && oy != null) {
        const a = (slot * 2.1) % TAU;
        x0 = ox + Math.cos(a) * 34;
        y0 = oy + Math.sin(a) * 34;
        x1 = ox + Math.cos(a + 0.65) * 62;
        y1 = oy + Math.sin(a + 0.65) * 62;
      } else {
        const edge = (slot + i) % 4;
        const f = ((slot * 37 + i * 53) % 70 + 15) / 100;
        if (edge === 0) {
          x0 = W * f; y0 = tile * 0.85; x1 = x0 + 48; y1 = y0 + 28;
        } else if (edge === 1) {
          x0 = W * f; y0 = H - tile * 0.85; x1 = x0 - 48; y1 = y0 - 28;
        } else if (edge === 2) {
          x0 = tile * 0.85; y0 = H * f; x1 = x0 + 30; y1 = y0 + 46;
        } else {
          x0 = W - tile * 0.85; y0 = H * f; x1 = x0 - 30; y1 = y0 - 46;
        }
      }
      drawBlackFlashArc(ctx, x0, y0, x1, y1, slot * 11 + i, 9.5, 1.0);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawModel(ctx, e, opts) {
    if (!handles(e)) return;
    const anim = getAnim(e, opts);
    if (e.heroClass === 'itadori') drawItadori(ctx, e, opts, anim);
    else if (e.heroClass === 'toji') drawToji(ctx, e, opts, anim);
  }

  function drawOverlayEffects(ctx, _jjkDomains, _jjkSlashes, gameTime) {
    const t = gameTime || 0;
    // Метки задержки Дивергентного Кулака на любых целях
    const allEnts = [
      ...(typeof players !== 'undefined' && Array.isArray(players) ? players : []),
      ...(typeof enemies !== 'undefined' && Array.isArray(enemies) ? enemies : [])
    ];
    for (let i = 0; i < allEnts.length; i++) {
      const ent = allEnts[i];
      if (!ent || ent.state === 'dead' || (ent.itadoriDivMarkTimer || 0) <= 0) continue;
      const frac = clamp(ent.itadoriDivMarkTimer / 1.1, 0, 1);
      const tension = 1 - frac; // 0 -> 1 по мере приближения взрыва
      const baseR = ent.radius || 18;
      // Сжимается к цели и ускоряет пульсацию перед детонацией!
      const freq = 14 + tension * 28;
      const pulse = 0.68 + 0.32 * Math.sin(t * freq);
      const outerR = baseR + lerp(22, 4, easeOut(tension)) + pulse * (2.5 + tension * 3.5);
      const rot = t * (3.2 + tension * 8.5);

      ctx.save();
      ctx.translate(ent.x, ent.y);

      // 1. Сине-чёрный ореол напряжения на цели
      drawSoftGlow(
        ctx,
        0,
        0,
        outerR * 1.38,
        `rgba(56, 189, 248, ${(0.24 + tension * 0.36).toFixed(3)})`,
        `rgba(2, 132, 199, ${(0.18 + tension * 0.28).toFixed(3)})`,
        'rgba(8, 15, 36, 0)'
      );

      // 2. Вращающаяся бирюзово-синяя спираль сгущающейся проклятой энергии (3 рукава)
      ctx.save();
      ctx.rotate(rot);
      ctx.lineCap = 'round';
      for (let arm = 0; arm < 3; arm++) {
        const aBase = arm * (TAU / 3);
        const traceSpiral = () => {
          ctx.beginPath();
          for (let step = 0; step <= 10; step++) {
            const p = step / 10;
            const sr = lerp(outerR * 1.02, Math.max(4, baseR * 0.25), p);
            const sa = aBase + p * 2.1;
            const sx = Math.cos(sa) * sr;
            const sy = Math.sin(sa) * sr;
            if (step === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
        };
        ctx.strokeStyle = 'rgba(8, 14, 34, 0.85)';
        ctx.lineWidth = 4.2 + tension * 1.4;
        traceSpiral();
        ctx.stroke();

        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.72 + 0.28 * pulse).toFixed(3)})`;
        ctx.lineWidth = 2.0 + tension * 0.8;
        ctx.stroke();

        if (tension > 0.45) {
          ctx.strokeStyle = `rgba(224, 248, 255, ${((tension - 0.45) * 1.6 * pulse).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3. Дуга-таймер и тёмное внутреннее кольцо
      ctx.strokeStyle = 'rgba(8, 14, 34, 0.86)';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, -PI * 0.5, -PI * 0.5 + TAU * frac);
      ctx.stroke();

      ctx.strokeStyle = tension > 0.72 ? '#e0f2fe' : '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // 4. Сжимающийся прицел-крест (4 острые засечки)
      ctx.save();
      ctx.rotate(-rot * 0.45 + PI * 0.25);
      const retR = outerR + 3;
      for (let k = 0; k < 4; k++) {
        ctx.rotate(PI * 0.5);
        ctx.strokeStyle = 'rgba(8, 14, 34, 0.9)';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(retR + 7, 0);
        ctx.lineTo(retR - 4, 0);
        ctx.stroke();

        ctx.strokeStyle = tension > 0.7 ? '#ffffff' : '#7dd3fc';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      ctx.restore();

      // 5. Критическое искрение в последние ~0.4с перед взрывом
      if (tension > 0.62) {
        const crit = clamp((tension - 0.62) / 0.38, 0, 1);
        const bSeed = Math.floor(t * 28) + i * 11;
        for (let k = 0; k < 2; k++) {
          const a = k * PI + t * 11;
          drawDivergentBolt(
            ctx,
            Math.cos(a) * (baseR * 0.35),
            Math.sin(a) * (baseR * 0.35),
            Math.cos(a + 0.8) * (outerR + 8),
            Math.sin(a + 0.8) * (outerR + 8),
            bSeed + k * 5,
            4.5,
            0.95,
            0.6 + 0.4 * crit
          );
        }
        ctx.fillStyle = `rgba(224, 248, 255, ${(0.35 + 0.45 * crit * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 5 + crit * 5, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    if (typeof jjkSuperEffects === 'undefined' || !Array.isArray(jjkSuperEffects)) return;
    for (let i = 0; i < jjkSuperEffects.length; i++) {
      const fx = jjkSuperEffects[i];
      if (!fx || (fx.timer || 0) <= 0) continue;

      if (fx.kind === 'itadori_div_hit') {
        const maxT = Math.max(0.01, fx.maxTimer || 0.45);
        const fade = clamp(fx.timer / maxT, 0, 1);
        const prog = 1 - fade;
        const eProg = easeOut(prog);
        const r = (fx.radius || 76) * (0.42 + eProg * 0.82);
        const ang = fx.angle || 0;

        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.rotate(ang);
        ctx.globalAlpha = fade;

        // 1. Мощный конусный пролом-вспышка физического удара с бирюзовой каймой
        const coneLen = r * 1.48;
        const coneHalfW = r * (0.58 + 0.25 * eProg);
        const coneG = ctx.createLinearGradient(-12, 0, coneLen, 0);
        coneG.addColorStop(0, 'rgba(240, 250, 255, 0.95)');
        coneG.addColorStop(0.32, 'rgba(56, 189, 248, 0.72)');
        coneG.addColorStop(0.72, 'rgba(2, 132, 199, 0.34)');
        coneG.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = coneG;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(coneLen, -coneHalfW);
        ctx.quadraticCurveTo(coneLen * 0.72, 0, coneLen, coneHalfW);
        ctx.closePath();
        ctx.fill();

        // Бирюзовая и тёмно-синяя кайма конуса
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.lineWidth = 5.5 * fade + 1.5;
        ctx.beginPath();
        ctx.moveTo(coneLen * 0.96, -coneHalfW * 0.92);
        ctx.lineTo(-8, 0);
        ctx.lineTo(coneLen * 0.96, coneHalfW * 0.92);
        ctx.stroke();

        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.6 * fade + 1;
        ctx.stroke();

        // 2. Ударное кольцо пробоя (сплюснутый фронт + внешняя волна)
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 5.5 * fade + 1.5;
        ctx.beginPath();
        ctx.ellipse(12 * eProg, 0, r * 0.26, r * 0.82, 0, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.8 * fade + 1;
        ctx.stroke();

        // Белая вспышка контакта в точке удара
        drawSoftGlow(ctx, 4, 0, r * 0.55 * fade + 12, 'rgba(255, 255, 255, 0.95)', 'rgba(56, 189, 248, 0.55)', 'rgba(15, 23, 42, 0)');

        // 3. Разлетающиеся вперёд по конусу искры
        ctx.lineCap = 'round';
        for (let k = 0; k < 10; k++) {
          const sa = ((k / 9) - 0.5) * 1.15;
          const dist = (18 + eProg * (coneLen * 0.92 + (k % 3) * 18));
          const slen = (10 + (k % 3) * 6) * fade;
          const sx0 = Math.cos(sa) * dist;
          const sy0 = Math.sin(sa) * dist;
          const sx1 = Math.cos(sa) * (dist + slen);
          const sy1 = Math.sin(sa) * (dist + slen);
          ctx.strokeStyle = k % 2 === 0 ? '#e0f2fe' : '#38bdf8';
          ctx.lineWidth = 2.4 * fade + 0.8;
          ctx.beginPath();
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx1, sy1);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      if (fx.kind === 'itadori_div_detonate') {
        const maxT = Math.max(0.01, fx.maxTimer || 0.65);
        const fade = clamp(fx.timer / maxT, 0, 1);
        const prog = 1 - fade;
        const eProg = easeOut(prog);
        const r = (fx.radius || 110) * (0.34 + eProg * 0.92);

        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.globalAlpha = clamp(fade * 1.15, 0, 1);

        // 1. Тёмно-синее ядро Дивергентного Кулака (сине-чёрный взрыв!)
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.05);
        g.addColorStop(0, 'rgba(5, 10, 24, 0.94)');
        g.addColorStop(0.36, 'rgba(8, 32, 74, 0.84)');
        g.addColorStop(0.68, 'rgba(2, 132, 199, 0.58)');
        g.addColorStop(0.88, 'rgba(56, 189, 248, 0.28)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.05, 0, TAU);
        ctx.fill();

        // 2. Разрыв пространства — рваная чёрно-бирюзовая звезда в центре
        ctx.save();
        ctx.rotate(prog * 0.35 + i * 0.7);
        const spikes = 12;
        ctx.fillStyle = 'rgba(4, 8, 20, 0.94)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6 * fade + 0.8;
        ctx.beginPath();
        for (let k = 0; k < spikes * 2; k++) {
          const a = k * (PI / spikes);
          const rad = k % 2 === 0
            ? r * (0.58 + (k % 4 === 0 ? 0.22 : 0.04)) * (0.5 + 0.5 * fade)
            : r * 0.22 * (0.45 + 0.55 * fade);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 3. Двойное ударное кольцо (внешнее чёрно-бирюзовое + внутреннее ледяное)
        ctx.strokeStyle = 'rgba(6, 12, 28, 0.92)';
        ctx.lineWidth = 12 * fade + 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5.5 * fade + 1.5;
        ctx.stroke();

        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.8 * fade + 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.74, 0, TAU);
        ctx.stroke();

        // 4. Яркие бирюзовые и чёрные ломаные молнии-лучи (10 штук)
        const boltSeed = Math.floor(t * 22) + i * 19;
        for (let k = 0; k < 10; k++) {
          const a = k * (TAU / 10) + (k % 2) * 0.16;
          const bLen = r * (0.95 + (k % 3) * 0.22);
          drawDivergentBolt(
            ctx,
            Math.cos(a) * (r * 0.14),
            Math.sin(a) * (r * 0.14),
            Math.cos(a) * bLen,
            Math.sin(a) * bLen,
            boltSeed + k * 7,
            10 + (k % 3) * 4,
            1.15 * fade + 0.45,
            fade
          );
        }

        // 5. Разлетающиеся сгустки чёрно-бирюзовой проклятой энергии
        for (let k = 0; k < 12; k++) {
          const a = k * (TAU / 12) + 0.22;
          const d = r * (0.45 + eProg * 0.75) + (k % 3) * 14;
          const ox = Math.cos(a) * d;
          const oy = Math.sin(a) * d;
          const orad = (3.5 + (k % 3) * 1.8) * fade;
          ctx.fillStyle = k % 2 === 0 ? '#060c1c' : '#38bdf8';
          ctx.strokeStyle = k % 2 === 0 ? '#7dd3fc' : '#060c1c';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(ox, oy, orad, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      if (fx.kind !== 'toji_blitz_slash') continue;
      const maxT = Math.max(0.01, fx.maxTimer || 0.28);
      const a = clamp(fx.timer / maxT, 0, 1);
      const p = 1 - a;
      const dx = (fx.x2 !== undefined ? fx.x2 : fx.x) - fx.x;
      const dy = (fx.y2 !== undefined ? fx.y2 : fx.y) - fx.y;
      const len = Math.hypot(dx, dy);
      if (len < 2) continue;
      const ang = Math.atan2(dy, dx);
      const seed = (fx.x * 0.13 + fx.y * 0.29 + i * 7.1);

      ctx.save();
      ctx.globalAlpha = clamp(a * 1.15, 0, 1);

      // 1. Аниме-росчерк клинка в локальных координатах отрезка (0 -> len)
      ctx.save();
      ctx.translate(fx.x, fx.y);
      ctx.rotate(ang);

      const bladeHalfW = (5.5 + a * 8.5) * (0.85 + 0.15 * Math.sin(p * PI));

      // Широкий бирюзово-алый ореол разрыва воздуха
      const auraG = ctx.createLinearGradient(0, 0, len, 0);
      auraG.addColorStop(0, 'rgba(103, 232, 249, 0)');
      auraG.addColorStop(0.28, 'rgba(103, 232, 249, 0.32)');
      auraG.addColorStop(0.75, 'rgba(255, 46, 85, 0.34)');
      auraG.addColorStop(1, 'rgba(255, 255, 255, 0.55)');
      ctx.fillStyle = auraG;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.quadraticCurveTo(len * 0.52, -bladeHalfW * 1.9, len + 14, 0);
      ctx.quadraticCurveTo(len * 0.52, bladeHalfW * 1.9, -10, 0);
      ctx.closePath();
      ctx.fill();

      // Алая кромка кровотечения (верхняя грань росчерка)
      const crimsonG = ctx.createLinearGradient(0, 0, len, 0);
      crimsonG.addColorStop(0, 'rgba(255, 46, 85, 0)');
      crimsonG.addColorStop(0.35, 'rgba(255, 46, 85, 0.85)');
      crimsonG.addColorStop(0.88, 'rgba(255, 92, 128, 0.95)');
      crimsonG.addColorStop(1, 'rgba(255, 228, 235, 0.9)');
      ctx.fillStyle = crimsonG;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.56, -bladeHalfW * 1.05, len + 10, 0);
      ctx.quadraticCurveTo(len * 0.56, -bladeHalfW * 0.22, 0, 0);
      ctx.closePath();
      ctx.fill();

      // Бирюзовая кромка Небесного Копья (нижняя грань росчерка)
      const cyanG = ctx.createLinearGradient(0, 0, len, 0);
      cyanG.addColorStop(0, 'rgba(56, 224, 255, 0)');
      cyanG.addColorStop(0.35, 'rgba(103, 232, 249, 0.88)');
      cyanG.addColorStop(0.88, 'rgba(186, 246, 255, 0.96)');
      cyanG.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
      ctx.fillStyle = cyanG;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.56, bladeHalfW * 0.22, len + 10, 0);
      ctx.quadraticCurveTo(len * 0.56, bladeHalfW * 1.05, 0, 0);
      ctx.closePath();
      ctx.fill();

      // Бритвенно-острое бело-серебряное лезвие в центре
      const coreG = ctx.createLinearGradient(0, 0, len, 0);
      coreG.addColorStop(0, 'rgba(226, 232, 240, 0.15)');
      coreG.addColorStop(0.42, 'rgba(248, 250, 252, 0.92)');
      coreG.addColorStop(1, '#ffffff');
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.quadraticCurveTo(len * 0.6, -bladeHalfW * 0.42, len + 16, 0);
      ctx.quadraticCurveTo(len * 0.6, bladeHalfW * 0.42, 4, 0);
      ctx.closePath();
      ctx.fill();

      // Тонкие скоростные линии-шлейфы (speedlines) параллельно удару
      ctx.lineCap = 'round';
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        const sy = (sIdx - 1) * (11 + a * 6);
        const sx0 = len * (0.12 + sIdx * 0.11);
        const sx1 = len * (0.68 + sIdx * 0.1);
        ctx.strokeStyle = sIdx === 1 ? 'rgba(255, 255, 255, 0.72)' : sIdx === 0 ? 'rgba(103, 232, 249, 0.65)' : 'rgba(255, 46, 85, 0.62)';
        ctx.lineWidth = (sIdx === 1 ? 1.4 : 1.15) * a;
        ctx.beginPath();
        ctx.moveTo(sx0, sy);
        ctx.lineTo(sx1, sy);
        ctx.stroke();
      }

      // 6 острых искр-осколков, разлетающихся вдоль вектора удара
      for (let sp = 0; sp < 6; sp++) {
        const f = 0.2 + (sp / 5) * 0.75;
        const side = sp % 2 === 0 ? 1 : -1;
        const drift = p * (22 + (sp % 3) * 14);
        const sx = len * f + drift * 0.65;
        const sy = side * (4 + (sp % 3) * 5 + drift * 0.55);
        const sl = (7 + (sp % 2) * 5) * a;
        ctx.strokeStyle = sp % 3 === 0 ? '#ffffff' : sp % 2 === 0 ? '#67e8f9' : '#ff385c';
        ctx.lineWidth = 1.6 * a;
        ctx.beginPath();
        ctx.moveTo(sx - sl, sy - side * sl * 0.25);
        ctx.lineTo(sx + sl * 0.4, sy + side * sl * 0.15);
        ctx.stroke();
      }

      ctx.restore();

      // 2. «Разрыв воздуха» в точке старта и точке удара (крестообразная звезда + ударное кольцо)
      const drawAirTear = (px, py, scaleMul) => {
        const ringR = (10 + p * 34) * scaleMul;
        drawSoftGlow(
          ctx,
          px,
          py,
          24 * scaleMul * a,
          'rgba(255, 255, 255, 0.75)',
          'rgba(103, 232, 249, 0.34)',
          'rgba(255, 46, 85, 0)'
        );
        ctx.strokeStyle = `rgba(186, 246, 255, ${(0.72 * a).toFixed(3)})`;
        ctx.lineWidth = 1.8 * a;
        ctx.beginPath();
        ctx.arc(px, py, ringR, 0, TAU);
        ctx.stroke();

        // Острая 4-лучевая аниме-звезда
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang + 0.35 + Math.sin(seed + t) * 0.12);
        const rayLong = (22 + a * 18) * scaleMul;
        const rayShort = (11 + a * 10) * scaleMul;
        const rayW = (2.4 * a + 0.6) * scaleMul;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(rayLong, 0);
        ctx.lineTo(rayW, rayW);
        ctx.lineTo(0, rayShort);
        ctx.lineTo(-rayW, rayW);
        ctx.lineTo(-rayLong, 0);
        ctx.lineTo(-rayW, -rayW);
        ctx.lineTo(0, -rayShort);
        ctx.lineTo(rayW, -rayW);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawAirTear(fx.x, fx.y, 0.72);
      drawAirTear(fx.x2, fx.y2, 1.08);

      ctx.restore();
    }
  }

  window.JjkPack2Renderer = {
    handles,
    drawModel,
    drawDead,
    drawProjectile,
    drawDomain,
    drawOverlayEffects
  };
})();
