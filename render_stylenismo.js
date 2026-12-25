(() => {
  'use strict';
  // TOP-DOWN РЕНДЕР И VFX ГЕРОЯ «STYLENISMO» (ПОВЕЛИТЕЛЬ ГРАВИТАЦИИ, 0 ctx.shadowBlur)
  // Контракт:
  //   e.heroClass === 'stylenismo'
  //   e.gravOrbCount (0..3, при 2 следующая сфера усиленная!)
  //   e.gravDrawTimer (>0 при рисовании Дуги Искажения), e.state === 'grav_draw'
  //   e.gravPressActive (активный Гравитационный Пресс)
  //   e.state === 'grav_ult_cast' (каст ульты «Сжатие Пространства»)
  //   e.gravStacks (1..2) и e.gravOverloadTimer (>0 — метка «Перегрузка массы» на враге)
  //   Мировые массивы: stylenismoArcs, stylenismoPresses, stylenismoCages
  //   Снаряд: pr.kind === 'grav_orb' (pr.gravEmpowered)

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#0c0514';

  function handles(e) {
    return !!(e && e.heroClass === 'stylenismo');
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, k) {
    return a + (b - a) * k;
  }

  function drawGlow(ctx, x, y, r, c0, c1, c2) {
    if (r <= 0.5) return;
    const g = ctx.createRadialGradient(x, y, r * 0.05, x, y, r);
    g.addColorStop(0, c0);
    g.addColorStop(0.55, c1);
    g.addColorStop(1, c2 || 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // Перевод мировой точки (wx, wy) в локальные повёрнутые координаты сущности e
  function worldToLocal(e, wx, wy) {
    const dx = wx - (e.x || 0);
    const dy = wy - (e.y || 0);
    const a = e.angle || 0;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return {
      x: dx * c + dy * s,
      y: -dx * s + dy * c
    };
  }

  // Огранённый обсидиановый осколок-монолит (используется и в живой, и в павшей модели)
  function drawObsidianShard(ctx, x, y, r, rot, empowered, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    if (empowered) {
      drawGlow(ctx, 0, 0, r * 2.4, 'rgba(240, 171, 252, 0.72)', 'rgba(147, 51, 234, 0.30)', 'rgba(0, 0, 0, 0)');
    } else {
      drawGlow(ctx, 0, 0, r * 1.65, 'rgba(168, 85, 247, 0.42)', 'rgba(88, 28, 135, 0.16)', 'rgba(0, 0, 0, 0)');
    }

    const cg = ctx.createLinearGradient(-r, -r, r, r);
    cg.addColorStop(0, empowered ? '#6b21a8' : '#3b1d63');
    cg.addColorStop(0.5, '#190b2e');
    cg.addColorStop(1, '#090312');
    ctx.fillStyle = cg;
    ctx.strokeStyle = empowered ? '#fdf4ff' : '#c084fc';
    ctx.lineWidth = empowered ? 1.45 : 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.lineTo(r * 0.72, -r * 0.25);
    ctx.lineTo(r * 0.52, r * 0.92);
    ctx.lineTo(0, r * 1.25);
    ctx.lineTo(-r * 0.65, r * 0.5);
    ctx.lineTo(-r * 0.7, -r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Руническая трещина внутри осколка
    const pulse = 0.65 + 0.35 * Math.sin((t || 0) * 8);
    ctx.strokeStyle = empowered
      ? `rgba(255, 255, 255, ${pulse.toFixed(3)})`
      : `rgba(232, 121, 249, ${(pulse * 0.85).toFixed(3)})`;
    ctx.lineWidth = empowered ? 1.2 : 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(r * 0.18, 0);
    ctx.lineTo(-r * 0.14, r * 0.75);
    ctx.stroke();

    ctx.restore();
  }

  // Детализированная растрёпанная русая причёска (вид сверху)
  function drawMessyHairTopDown(ctx, cx, cy, r, t, isDead) {
    const wave = isDead ? 0 : Math.sin(t * 2.6) * 0.75;

    // Объёмный базовый контур русых волос
    const hairG = ctx.createRadialGradient(cx - 1.5, cy - 1.5, 1.2, cx, cy, r * 1.15);
    hairG.addColorStop(0, '#b09362');
    hairG.addColorStop(0.5, '#826840');
    hairG.addColorStop(0.85, '#523f24');
    hairG.addColorStop(1, '#261b0e');
    ctx.fillStyle = hairG;
    ctx.strokeStyle = '#1c130a';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Растрёпанные пряди по периметру (направлены назад и в стороны, лёгкая чёлка спереди)
    const spikes = [
      [-2.85, 1.42, 0.32, '#695230'],
      [-2.35, 1.52, 0.34, '#8b7045'],
      [-1.78, 1.48, 0.32, '#9e8152'],
      [-1.18, 1.38, 0.28, '#7c633b'],
      [-0.55, 1.28, 0.24, '#a68959'],
      [0.0, 1.24, 0.22, '#b09362'],
      [0.55, 1.28, 0.24, '#967a4b'],
      [1.18, 1.38, 0.28, '#7c633b'],
      [1.78, 1.48, 0.32, '#8b7045'],
      [2.35, 1.52, 0.34, '#6e5632'],
      [2.85, 1.42, 0.32, '#5a4628']
    ];
    for (let i = 0; i < spikes.length; i++) {
      const [ang, lenMul, halfAng, color] = spikes[i];
      const wOff = wave * (i % 2 === 0 ? 0.04 : -0.04);
      const a = ang + wOff;
      const tipR = r * lenMul;
      const baseR = r * 0.72;
      ctx.fillStyle = color;
      ctx.strokeStyle = '#24190c';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a - halfAng) * baseR, cy + Math.sin(a - halfAng) * baseR);
      ctx.lineTo(cx + Math.cos(a) * tipR, cy + Math.sin(a) * tipR);
      ctx.lineTo(cx + Math.cos(a + halfAng) * baseR, cy + Math.sin(a + halfAng) * baseR);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Светлый блик на макушке + деликатный фиолетовый грави-отблеск спереди
    ctx.fillStyle = 'rgba(232, 210, 168, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx - 1.2, cy - 1.2, r * 0.42, r * 0.32, -0.4, 0, TAU);
    ctx.fill();

    if (!isDead) {
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.96, -0.75, 0.75);
      ctx.stroke();
    }
  }

  // ============================================================================
  // 1. ПОВЕРЖЕННЫЙ STYLENISMO
  // ============================================================================
  function drawDead(ctx, e, opts) {
    const t = (opts && opts.gameTime) || (typeof gameTime === 'number' ? gameTime : 0);
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.5);

    drawGlow(ctx, 0, 2, 34, 'rgba(88, 28, 135, 0.42)', 'rgba(24, 10, 42, 0.32)', 'rgba(0, 0, 0, 0)');

    // Затухающее грави-кольцо на земле
    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.18 + 0.1 * Math.sin(t * 2.8)).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 16, 0.12, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // Распластанный обсидиановый плащ с аметистовой подкладкой
    ctx.fillStyle = '#3b0764';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-5, 1, 22, 14, 0.14, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#140924';
    ctx.strokeStyle = '#7e22ce';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-3, 0, 19.5, 12, 0.12, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Торс и упавшие грави-перчатки
    ctx.fillStyle = '#22103c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(2, -1, 13, 9.2, -0.06, 0, TAU);
    ctx.fill();
    ctx.stroke();

    for (const [gx, gy] of [[10, -8], [12, 8]]) {
      ctx.fillStyle = '#120720';
      ctx.strokeStyle = '#6b21a8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, gy, 4.0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 3 потухших обсидиановых осколка рядом
    for (const [sx, sy, rot] of [[-18, -12, 0.4], [-14, 15, 1.9], [18, -14, 2.7]]) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.fillStyle = '#190b2e';
      ctx.strokeStyle = '#581c87';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.lineTo(3, 0);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(-3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Голова с растрёпанной русой причёской
    drawMessyHairTopDown(ctx, 11.5, 0.5, 6.8, t, true);

    ctx.restore();
  }

  // ============================================================================
  // 2. ТОП-ДАУН МОДЕЛЬ STYLENISMO (ЛЕВИТАЦИЯ, ПЛАЩ, 3 ОСКОЛКА, УНИКАЛЬНЫЕ ПОЗЫ)
  // ============================================================================
  function drawModel(ctx, e, opts) {
    const t = (opts && opts.gameTime) || 0;
    const isDrawing = e.state === 'grav_draw' || (e.gravDrawTimer || 0) > 0;
    const isUltCast = e.state === 'grav_ult_cast';
    const isPressing = !!e.gravPressActive;
    const nextEmpowered = (e.gravOrbCount || 0) === 2;

    // Плавная левитация без тряски шагов!
    const hover = Math.sin(t * 2.6) * 2.2;
    const ultLift = isUltCast ? 4.5 + Math.sin(t * 12) * 1.2 : 0;
    const bodyScale = isUltCast ? 1.08 : 1.0 + Math.sin(t * 2.6) * 0.025;
    const shadowShiftX = -3.5 - hover * 0.45 - ultLift * 0.5;
    const shadowShiftY = 4.5 + hover * 0.45 + ultLift * 0.65;

    ctx.save();

    // 0) ГРАВИТАЦИОННАЯ ТЕНЬ НА ЗЕМЛЕ И КОЛЬЦО ПОД НОГАМИ (ниже парящего тела)
    ctx.save();
    ctx.translate(shadowShiftX, shadowShiftY);
    drawGlow(ctx, 0, 0, isUltCast ? 32 : 24, 'rgba(18, 5, 36, 0.72)', 'rgba(88, 28, 135, 0.34)', 'rgba(0, 0, 0, 0)');

    // Вращающееся грави-кольцо левитации под ногами
    ctx.strokeStyle = isUltCast
      ? 'rgba(240, 171, 252, 0.85)'
      : nextEmpowered
        ? 'rgba(232, 121, 249, 0.72)'
        : 'rgba(168, 85, 247, 0.55)';
    ctx.lineWidth = isUltCast ? 2.1 : 1.45;
    ctx.beginPath();
    ctx.arc(0, 0, (isUltCast ? 24 : 18.5) + Math.sin(t * 4) * 1.2, t * 2.2, t * 2.2 + PI * 1.45);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(216, 180, 254, 0.38)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(0, 0, isUltCast ? 19 : 14.5, -t * 2.8, -t * 2.8 + PI * 1.2);
    ctx.stroke();
    ctx.restore();

    // СПЕЦ-ЭФФЕКТ КАСТА УЛЬТЫ R (grav_ult_cast): ОГРОМНЫЙ РУНИЧЕСКИЙ КВАДРАТ-ВСПЫШКА!
    if (isUltCast) {
      const castProg = clamp((e.stateTimer || 0) / Math.max(0.1, e.stateDuration || 0.45), 0, 1);
      const sqR = 28 + castProg * 36;
      const sqAlpha = 0.92 - castProg * 0.35;

      ctx.save();
      drawGlow(ctx, 0, 0, sqR * 1.35, 'rgba(240, 171, 252, 0.55)', 'rgba(126, 34, 206, 0.28)', 'rgba(0, 0, 0, 0)');

      // Внешний вращающийся рунический квадрат
      ctx.save();
      ctx.rotate(t * 2.8 + castProg * 0.8);
      ctx.strokeStyle = `rgba(232, 121, 249, ${sqAlpha.toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.strokeRect(-sqR, -sqR, sqR * 2, sqR * 2);

      ctx.strokeStyle = `rgba(253, 244, 255, ${(sqAlpha * 0.95).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-sqR * 0.84, -sqR * 0.84, sqR * 1.68, sqR * 1.68);

      // Угловые вспышки-узлы квадрата
      ctx.fillStyle = '#ffffff';
      for (const [ux, uy] of [[-sqR, -sqR], [sqR, -sqR], [sqR, sqR], [-sqR, sqR]]) {
        ctx.beginPath();
        ctx.arc(ux, uy, 4.2, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // Внутренний контр-вращающийся квадрат (ромб)
      ctx.save();
      ctx.rotate(-t * 3.4 + PI * 0.25);
      ctx.strokeStyle = `rgba(192, 132, 252, ${(sqAlpha * 0.82).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(-sqR * 0.72, -sqR * 0.72, sqR * 1.44, sqR * 1.44);
      ctx.setLineDash([]);
      ctx.restore();

      ctx.restore();
    }

    // СПЕЦ-ЭФФЕКТ АКТИВНОГО ГРАВИ-ПРЕССА (gravPressActive): ГРАВИТАЦИОННЫЕ ВОЛНЫ ОТ ГЕРОЯ К ЗОНЕ ПРЕССА!
    if (isPressing && typeof stylenismoPresses !== 'undefined' && Array.isArray(stylenismoPresses)) {
      const myPress = stylenismoPresses.find((pr) => pr && pr.ownerId === e.id);
      if (myPress) {
        const lp = worldToLocal(e, myPress.x, myPress.y);
        const distP = Math.hypot(lp.x, lp.y);
        if (distP > 18) {
          const angP = Math.atan2(lp.y, lp.x);
          ctx.save();
          // Тонкий луч грави-связи
          const beamG = ctx.createLinearGradient(14, 0, lp.x, lp.y);
          beamG.addColorStop(0, 'rgba(240, 171, 252, 0.65)');
          beamG.addColorStop(0.5, 'rgba(168, 85, 247, 0.35)');
          beamG.addColorStop(1, 'rgba(192, 132, 252, 0.72)');
          ctx.strokeStyle = beamG;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(15, 0);
          ctx.lineTo(lp.x, lp.y);
          ctx.stroke();

          // Бегущие от героя к зоне пресса тонкие гравитационные волны искажения
          for (let w = 0; w < 4; w++) {
            const ph = (t * 2.4 + w * 0.25) % 1;
            const dCur = 22 + ph * Math.max(10, distP - 34);
            const wx = Math.cos(angP) * dCur;
            const wy = Math.sin(angP) * dCur;
            const arcR = 11 + ph * 14;
            const aW = Math.sin(ph * PI) * 0.78;
            ctx.strokeStyle = `rgba(232, 121, 249, ${aW.toFixed(3)})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(wx, wy, arcR, angP - 0.75, angP + 0.75);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // СПЕЦ-ЭФФЕКТ РИСОВАНИЯ ДУГИ E (grav_draw): ЖИВАЯ НИТЬ ЭНЕРГИИ ОТ ПАЛЬЦЕВ К КОНЧИКУ ДУГИ!
    if (isDrawing) {
      let tipLocal = { x: 75, y: 0 };
      if (typeof stylenismoArcs !== 'undefined' && Array.isArray(stylenismoArcs)) {
        const myArc = stylenismoArcs.find((a) => a && a.ownerId === e.id && a.drawing && a.points && a.points.length > 0);
        if (myArc) {
          const lastPt = myArc.points[myArc.points.length - 1];
          tipLocal = worldToLocal(e, lastPt.x, lastPt.y);
        }
      }
      const handX = 18;
      const handY = 7;
      const midX = (handX + tipLocal.x) * 0.5 + Math.sin(t * 14) * 6;
      const midY = (handY + tipLocal.y) * 0.5 + Math.cos(t * 12) * 6;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.42)';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.quadraticCurveTo(midX, midY, tipLocal.x, tipLocal.y);
      ctx.stroke();

      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.strokeStyle = '#fdf4ff';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }

    // Применяем плавное масштабирование левитации для тела
    ctx.save();
    ctx.scale(bodyScale, bodyScale);

    // 1) РАЗВЕВАЮЩИЙСЯ В НЕВЕСОМОСТИ ОБСИДИАНОВЫЙ ПЛАЩ С АМЕТИСТОВОЙ ПОДКЛАДКОЙ
    const wave1 = Math.sin(t * 3.4) * 3.0;
    const wave2 = Math.cos(t * 2.7 + 0.6) * 2.2;

    // Аметистовая светящаяся подкладка
    const linG = ctx.createLinearGradient(-26, 0, 2, 0);
    linG.addColorStop(0, '#9333ea');
    linG.addColorStop(0.55, '#581c87');
    linG.addColorStop(1, '#2e1065');
    ctx.fillStyle = linG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1, -15.5);
    ctx.quadraticCurveTo(-16, -17.5, -24 + wave1 * 0.45, -10.5);
    ctx.lineTo(-27.5, wave1 * 0.55);
    ctx.lineTo(-24 - wave1 * 0.45, 10.5);
    ctx.quadraticCurveTo(-16, 17.5, -1, 15.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Основное обсидиановое полотно плаща
    const capeG = ctx.createLinearGradient(-25, 0, 4, 0);
    capeG.addColorStop(0, '#090312');
    capeG.addColorStop(0.52, '#1a0c2e');
    capeG.addColorStop(1, '#311654');
    ctx.fillStyle = capeG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-2, -13.8);
    ctx.quadraticCurveTo(-15, -15.2, -22 + wave1 * 0.4, -8.5);
    ctx.lineTo(-25.2, wave1 * 0.48);
    ctx.lineTo(-22 - wave1 * 0.4, 8.5);
    ctx.quadraticCurveTo(-15, 15.2, -2, 13.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Серебряно-фиолетовая геометрическая вышивка по плащу
    ctx.strokeStyle = nextEmpowered || isUltCast ? '#f0abfc' : '#c084fc';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-18.5, -9.2);
    ctx.lineTo(-22.8, wave1 * 0.42);
    ctx.lineTo(-18.5, 9.2);
    ctx.stroke();

    // Центральный рунический ромб на спине плаща
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.moveTo(-12.5, wave2 * 0.25);
    ctx.lineTo(-16.0, wave2 * 0.25 - 2.6);
    ctx.lineTo(-19.5, wave2 * 0.25);
    ctx.lineTo(-16.0, wave2 * 0.25 + 2.6);
    ctx.closePath();
    ctx.fill();

    // 2) ТОРС И НАПЛЕЧНИКИ С СЕРЕБРЯНО-ФИОЛЕТОВЫМИ РУНАМИ
    const torsoG = ctx.createRadialGradient(2, 0, 2, 0, 0, 14.5);
    torsoG.addColorStop(0, '#3b1d63');
    torsoG.addColorStop(0.58, '#1b0d30');
    torsoG.addColorStop(1, '#0b0414');
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11.4, 14.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Наплечники с грави-рунами
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#251042';
      ctx.strokeStyle = nextEmpowered || isUltCast ? '#f0abfc' : '#c084fc';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0.5, side * 11.8, 6.8, 5.0, side * 0.24, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Светящаяся руна на плече
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2.5, side * 11.2);
      ctx.lineTo(3.5, side * 12.2);
      ctx.stroke();
    }

    // 3) ТЁМНЫЕ ГРАВИТАЦИОННЫЕ ПЕРЧАТКИ С УНИКАЛЬНЫМИ ПОЗАМИ ПОД КАЖДЫЙ СКИЛЛ
    const leftHand = { x: 9.5, y: -10.5 };
    const rightHand = { x: 9.5, y: 10.5 };

    if (isDrawing) {
      // Правая рука вытянута далеко вперёд к курсору, левая чуть отведена для баланса
      rightHand.x = 16.5;
      rightHand.y = 6.5;
      leftHand.x = 6.5;
      leftHand.y = -12.5;
    } else if (isPressing) {
      // Обе руки вытянуты вперёд и сведены к центру — сжимают сферу между ладонями!
      leftHand.x = 15.0;
      leftHand.y = -6.2;
      rightHand.x = 15.0;
      rightHand.y = 6.2;
    } else if (isUltCast) {
      // Руки широко разведены в стороны и слегка вперёд (призыв Сжатия Пространства!)
      leftHand.x = 8.0;
      leftHand.y = -16.5;
      rightHand.x = 8.0;
      rightHand.y = 16.5;
    } else if (nextEmpowered) {
      // Слегка сведены вперёд, держат заряженную 3-ю сферу
      leftHand.x = 12.2;
      leftHand.y = -8.2;
      rightHand.x = 12.2;
      rightHand.y = 8.2;
    }

    // Предплечья + перчатки с грави-каналами
    for (const [side, hand] of [[-1, leftHand], [1, rightHand]]) {
      const shX = 2.0;
      const shY = side * 11.5;

      // Рукав/наруч
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hand.x, hand.y);
      ctx.stroke();

      ctx.strokeStyle = '#1e0e36';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      // Светящийся грави-канал по наручу
      ctx.strokeStyle = nextEmpowered || isUltCast || isPressing ? '#f0abfc' : '#a855f7';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(shX + (hand.x - shX) * 0.25, shY + (hand.y - shY) * 0.25);
      ctx.lineTo(hand.x, hand.y);
      ctx.stroke();

      // Перчатка
      ctx.fillStyle = '#10061e';
      ctx.strokeStyle = nextEmpowered || isUltCast ? '#f5d0fe' : '#c084fc';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 4.6, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Энергетическое ядро на ладони
      drawGlow(
        ctx,
        hand.x + 1.2,
        hand.y,
        nextEmpowered || isPressing || isUltCast ? 9.5 : 6.5,
        'rgba(245, 208, 254, 0.92)',
        'rgba(168, 85, 247, 0.45)',
        'rgba(0, 0, 0, 0)'
      );
      ctx.fillStyle = '#fdf4ff';
      ctx.beginPath();
      ctx.arc(hand.x + 1.2, hand.y, nextEmpowered || isPressing ? 2.3 : 1.7, 0, TAU);
      ctx.fill();
    }

    // Пульсирующая сжатая сфера между ладонями при Гравитационном Прессе!
    if (isPressing) {
      const prR = 4.8 + Math.sin(t * 20) * 1.1;
      drawGlow(ctx, 18.5, 0, 14, 'rgba(240, 171, 252, 0.85)', 'rgba(126, 34, 206, 0.4)', 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = '#070210';
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(18.5, 0, prR, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 4) ЗАРЯЖЕННАЯ 3-Я УСИЛЕННАЯ СФЕРА ЛКМ ПЕРЕД РУКАМИ
    if (nextEmpowered && !isPressing && !isUltCast) {
      const orbR = 4.6 + Math.sin(t * 14) * 0.7;
      drawGlow(ctx, 18, 0, 14, 'rgba(240, 171, 252, 0.82)', 'rgba(126, 34, 206, 0.38)', 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.translate(18, 0);
      ctx.rotate(t * 7);
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, orbR * 1.7, orbR * 0.65, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#090312';
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(18, 0, orbR, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 5) ГОЛОВА: ДЕТАЛИЗИРОВАННАЯ РАСТРЁПАННАЯ РУСАЯ ПРИЧЁСКА (БЕЗ КАПЮШОНА!)
    // Высокий воротник за затылком
    ctx.fillStyle = '#140824';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(-1.5, 0, 9.6, PI * 0.52, PI * 1.48);
    ctx.stroke();

    drawMessyHairTopDown(ctx, 2.2, 0, 8.2, t, false);

    // 6) 3 ПАРЯЩИХ ОРБИТАЛЬНЫХ КАМЕННЫХ ОСКОЛКА ВОКРУГ STYLENISMO
    // Когда заряжена 3-я усиленная сфера ЛКМ — все 3 вспыхивают ярко-сиреневым и сходятся вперёд к рукам!
    for (let k = 0; k < 3; k++) {
      let ox;
      let oy;
      let rot;
      if (nextEmpowered && !isUltCast) {
        // Боевое схождение вперёд вокруг заряженного орба!
        const aFocus = (k - 1) * 0.85 + Math.sin(t * 9 + k) * 0.08;
        const radFocus = 12.5 + (k === 1 ? 7.5 : 4.5);
        ox = 15.5 + Math.cos(aFocus) * radFocus * 0.68;
        oy = Math.sin(aFocus) * radFocus;
        rot = aFocus + PI * 0.5;
      } else {
        // Плавная орбита вокруг левитирующего Stylenismo
        const orbitA = t * (isUltCast ? 4.4 : 1.75) + k * (TAU / 3);
        const orbitR = isUltCast ? 30 : 24.5 + Math.sin(t * 2.2 + k) * 1.8;
        ox = Math.cos(orbitA) * orbitR;
        oy = Math.sin(orbitA) * orbitR;
        rot = orbitA + t * 1.6;
      }
      drawObsidianShard(ctx, ox, oy, nextEmpowered ? 4.3 : 3.6, rot, nextEmpowered || isUltCast, t);
    }

    ctx.restore(); // bodyScale
    ctx.restore();
  }

  // ============================================================================
  // 3. ЛКМ «ГРАВИТАЦИОННЫЙ ЗАЛП» — МИНИ-ЧЁРНАЯ ДЫРА (3-Я С ДВОЙНЫМ КОЛЬЦОМ)
  // ============================================================================
  function drawProjectile(ctx, pr, gameTime) {
    if (!pr || pr.kind !== 'grav_orb') return false;
    const t = gameTime || 0;
    const r = pr.radius || 10;
    const isEmp = !!pr.gravEmpowered;

    ctx.save();

    // Закручивающийся фиолетовый шлейф искажения
    const trailLen = isEmp ? 42 : 28;
    const trailG = ctx.createLinearGradient(0, 0, -trailLen, 0);
    trailG.addColorStop(0, isEmp ? 'rgba(240, 171, 252, 0.82)' : 'rgba(192, 132, 252, 0.68)');
    trailG.addColorStop(0.5, 'rgba(107, 33, 168, 0.34)');
    trailG.addColorStop(1, 'rgba(30, 10, 60, 0)');
    ctx.fillStyle = trailG;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.quadraticCurveTo(-trailLen * 0.5, -r * 0.35 + Math.sin(t * 18) * 3, -trailLen, 0);
    ctx.quadraticCurveTo(-trailLen * 0.5, r * 0.35 - Math.sin(t * 18) * 3, 0, r * 0.72);
    ctx.closePath();
    ctx.fill();

    // Две закручивающиеся энергетические ленты в шлейфе
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = isEmp ? 'rgba(245, 208, 254, 0.68)' : 'rgba(216, 180, 254, 0.52)';
      ctx.lineWidth = isEmp ? 1.8 : 1.3;
      ctx.beginPath();
      for (let s = 0; s <= 8; s++) {
        const u = s / 8;
        const tx = -u * trailLen * 0.92;
        const ty = Math.sin(u * PI * 2.2 - t * 18 + (dir > 0 ? 0 : PI)) * r * 0.55 * (1 - u * 0.65);
        if (s === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
    }

    // Внешнее фиолетово-сиреневое свечение горизонта событий
    drawGlow(
      ctx,
      0,
      0,
      r * (isEmp ? 2.5 : 1.95),
      isEmp ? 'rgba(240, 171, 252, 0.72)' : 'rgba(192, 132, 252, 0.55)',
      'rgba(107, 33, 168, 0.28)',
      'rgba(0, 0, 0, 0)'
    );

    // 3-я усиленная сфера: ДВОЙНОЕ ВРАЩАЮЩЕЕСЯ АККРЕЦИОННОЕ КОЛЬЦО + ЗАТЯГИВАЮЩИЕСЯ ИСКРЫ!
    if (isEmp) {
      // Первое аккреционное кольцо
      ctx.save();
      ctx.rotate(t * 8.5);
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.65, r * 0.62, 0.25, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.52, r * 0.54, 0.25, 0, PI * 1.2);
      ctx.stroke();
      ctx.restore();

      // Второе перекрещивающееся аккреционное кольцо
      ctx.save();
      ctx.rotate(-t * 6.5 + PI * 0.42);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.5, r * 0.55, -0.35, 0, TAU);
      ctx.stroke();
      ctx.restore();

      // Затягивающиеся внутрь искры воронки
      for (let i = 0; i < 6; i++) {
        const ph = (t * 2.8 + i / 6) % 1;
        const a = t * 6.0 + i * (TAU / 6) + ph * 2.2;
        const d = (1 - ph) * r * 2.15 + r * 0.85;
        const sx = Math.cos(a) * d;
        const sy = Math.sin(a) * d;
        ctx.fillStyle = `rgba(253, 244, 255, ${(Math.sin(ph * PI) * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.0 * (1 - ph * 0.45), 0, TAU);
        ctx.fill();
      }
    }

    // Угольно-чёрное ядро мини-чёрной дыры
    ctx.fillStyle = '#05010a';
    ctx.strokeStyle = isEmp ? '#fdf4ff' : '#f0abfc';
    ctx.lineWidth = isEmp ? 2.5 : 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Ослепительное тонкое кольцо горизонта событий
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, t * 7, t * 7 + PI * 1.3);
    ctx.stroke();

    ctx.restore();
    return true;
  }

  // ============================================================================
  // 4. МИРОВЫЕ ЭФФЕКТЫ: ГРАВИ-ПРЕСС, ДУГИ ИСКАЖЕНИЯ, КЛЕТКИ СЖАТИЯ ПРОСТРАНСТВА
  // ============================================================================
  function drawWorldEffects(ctx, gameTime) {
    const t = gameTime || 0;

    // --------------------------------------------------------------------------
    // 4.1. ГРАВИТАЦИОННЫЙ ПРЕСС (ПКМ удержание) — МНОГОСЛОЙНАЯ ВОРОНКА ТЯЖЕСТИ
    // --------------------------------------------------------------------------
    if (typeof stylenismoPresses !== 'undefined' && Array.isArray(stylenismoPresses)) {
      for (let i = 0; i < stylenismoPresses.length; i++) {
        const pr = stylenismoPresses[i];
        if (!pr) continue;
        const rad = pr.radius || 74;
        const pulse = 0.5 + 0.5 * Math.sin(t * 14);

        ctx.save();
        ctx.translate(pr.x, pr.y);

        // Глубокая гравитационная яма на земле
        const zoneG = ctx.createRadialGradient(0, 0, 4, 0, 0, rad * 1.08);
        zoneG.addColorStop(0, 'rgba(12, 3, 28, 0.80)');
        zoneG.addColorStop(0.45, 'rgba(66, 18, 118, 0.46)');
        zoneG.addColorStop(0.8, `rgba(147, 51, 234, ${(0.24 + pulse * 0.1).toFixed(3)})`);
        zoneG.addColorStop(1, 'rgba(192, 132, 252, 0)');
        ctx.fillStyle = zoneG;
        ctx.beginPath();
        ctx.arc(0, 0, rad * 1.08, 0, TAU);
        ctx.fill();

        // Тёмно-фиолетовые трещины-линии искажения, стягивающиеся к центру
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.36)';
        ctx.lineWidth = 1.4;
        for (let c = 0; c < 8; c++) {
          const a = (c / 8) * TAU + Math.sin(c * 2.1) * 0.15;
          const midA = a + 0.14 * (c % 2 === 0 ? 1 : -1);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rad * 0.96, Math.sin(a) * rad * 0.96);
          ctx.lineTo(Math.cos(midA) * rad * 0.52, Math.sin(midA) * rad * 0.52);
          ctx.lineTo(Math.cos(a) * rad * 0.16, Math.sin(a) * rad * 0.16);
          ctx.stroke();
        }

        // 4 сходящихся СВЕРХУ ВНИЗ и ВНУТРЬ кольца давления (3D-иллюзия тяжести!)
        for (let k = 0; k < 4; k++) {
          const ph = (t * 1.55 + k * 0.25) % 1;
          const cr = rad * (1.02 - ph * 0.86);
          const liftY = -(1 - ph) * 28; // опускаются сверху на пол!
          const aRing = Math.sin(ph * PI) * 0.85;
          ctx.strokeStyle =
            k % 2 === 0
              ? `rgba(240, 171, 252, ${aRing.toFixed(3)})`
              : `rgba(192, 132, 252, ${(aRing * 0.85).toFixed(3)})`;
          ctx.lineWidth = 2.6 - ph * 1.1;
          ctx.beginPath();
          ctx.ellipse(0, liftY, cr, cr * (0.78 + ph * 0.22), 0, 0, TAU);
          ctx.stroke();
        }

        // Внешний рунический обод пресса
        ctx.strokeStyle = `rgba(216, 180, 254, ${(0.72 + pulse * 0.22).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(245, 208, 254, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -t * 26;
        ctx.beginPath();
        ctx.arc(0, 0, rad - 6, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // Вертикальные нисходящие потоки фиолетовых частиц (давят сверху вниз!)
        for (let p = 0; p < 12; p++) {
          const ph = (t * (1.7 + (p % 3) * 0.35) + p * 0.17) % 1;
          const a = p * 2.399 + t * 0.35;
          const d = (0.18 + ((p * 0.37) % 0.72)) * rad;
          const px = Math.cos(a) * d;
          const pyEnd = Math.sin(a) * d;
          const pyCur = pyEnd - (1 - ph) * 58;
          const alpha = Math.sin(ph * PI) * 0.88;
          const streakLen = 10 + (p % 3) * 4;

          ctx.strokeStyle =
            p % 2 === 0
              ? `rgba(245, 208, 254, ${alpha.toFixed(3)})`
              : `rgba(168, 85, 247, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, pyCur - streakLen);
          ctx.lineTo(px, pyCur);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    // --------------------------------------------------------------------------
    // 4.2. ДУГА ИСКАЖЕНИЯ (E — РИСОВАНИЕ МЫШКОЙ) — ЖИВАЯ ЛЕНТА С СИЛОВЫМИ РЁБРАМИ
    // --------------------------------------------------------------------------
    if (typeof stylenismoArcs !== 'undefined' && Array.isArray(stylenismoArcs)) {
      for (let i = 0; i < stylenismoArcs.length; i++) {
        const arc = stylenismoArcs[i];
        if (!arc || !Array.isArray(arc.points) || arc.points.length < 1) continue;
        const pts = arc.points;
        const isDraw = !!arc.drawing;
        const life = arc.life || 0;
        const isDissolving = !isDraw && life < 0.8;
        const fade = isDraw ? 0.95 : isDissolving ? clamp(life / 0.8, 0, 1) : 1.0;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const tracePolyline = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let j = 1; j < pts.length; j++) {
            if (isDissolving) {
              const jit = (1 - fade) * 4.5;
              const jx = Math.sin(t * 28 + j * 3.1) * jit;
              const jy = Math.cos(t * 24 + j * 2.7) * jit;
              ctx.lineTo(pts[j].x + jx, pts[j].y + jy);
            } else {
              ctx.lineTo(pts[j].x, pts[j].y);
            }
          }
        };

        if (isDraw) {
          // ПОКА РИСУЕТСЯ: яркая светящаяся сиреневая нить траектории + пульсирующий кончик кисти!
          if (pts.length >= 2) {
            tracePolyline();
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.36)';
            ctx.lineWidth = 14;
            ctx.stroke();

            ctx.strokeStyle = 'rgba(232, 121, 249, 0.92)';
            ctx.lineWidth = 4.5;
            ctx.setLineDash([10, 6]);
            ctx.lineDashOffset = -t * 48;
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.strokeStyle = '#fdf4ff';
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }

          // Пульсирующий кончик кисти гравитации на последней точке
          const tip = pts[pts.length - 1];
          const brushR = 8 + Math.sin(t * 18) * 2.2;
          drawGlow(ctx, tip.x, tip.y, brushR * 2.4, 'rgba(245, 208, 254, 0.92)', 'rgba(168, 85, 247, 0.45)', 'rgba(0, 0, 0, 0)');
          ctx.strokeStyle = '#f0abfc';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, brushR, t * 7, t * 7 + PI * 1.45);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 3.8, 0, TAU);
          ctx.fill();
        } else if (pts.length >= 2) {
          // МАТЕРИАЛИЗОВАННАЯ ДУГА: многослойная живая искривляющая пространство лента!
          // Слой 1: широкий фиолетовый ореол искажения
          tracePolyline();
          ctx.strokeStyle = `rgba(126, 34, 206, ${(0.36 * fade).toFixed(3)})`;
          ctx.lineWidth = 22 * (0.75 + 0.25 * fade);
          ctx.stroke();

          // Слой 2: тёмно-обсидиановое ядро разлома пространства
          ctx.strokeStyle = `rgba(18, 6, 38, ${(0.88 * fade).toFixed(3)})`;
          ctx.lineWidth = 11.5 * (0.7 + 0.3 * fade);
          ctx.stroke();

          // Слой 3: яркий сиреневый гребень
          ctx.strokeStyle = `rgba(216, 180, 254, ${(0.92 * fade).toFixed(3)})`;
          ctx.lineWidth = 5.2 * fade;
          ctx.stroke();

          // Слой 4: ослепительная сиренево-белая сердцевина
          ctx.strokeStyle = `rgba(253, 244, 255, ${(0.96 * fade).toFixed(3)})`;
          ctx.lineWidth = 2.0 * fade;
          ctx.stroke();

          // Пульсирующие поперёк дуги рунические силовые рёбра / дуги отталкивания + искры
          let accum = 0;
          const ribStep = 24;
          let ribIdx = 0;
          for (let j = 1; j < pts.length; j++) {
            const ax = pts[j - 1].x;
            const ay = pts[j - 1].y;
            const bx = pts[j].x;
            const by = pts[j].y;
            const segLen = Math.hypot(bx - ax, by - ay);
            if (segLen < 0.5) continue;
            const tx = (bx - ax) / segLen;
            const ty = (by - ay) / segLen;
            const nx = -ty;
            const ny = tx;

            let pos = ribStep - (accum % ribStep);
            while (pos < segLen) {
              const rx = ax + tx * pos;
              const ry = ay + ty * pos;
              const ribPulse = 0.55 + 0.45 * Math.sin(t * 7.5 + ribIdx * 0.9);
              const ribLen = (11 + ribPulse * 5) * fade;

              // Силовое ребро поперёк дуги
              ctx.strokeStyle = `rgba(232, 121, 249, ${(0.72 * fade * ribPulse).toFixed(3)})`;
              ctx.lineWidth = 1.7;
              ctx.beginPath();
              ctx.moveTo(rx - nx * ribLen, ry - ny * ribLen);
              ctx.lineTo(rx + nx * ribLen, ry + ny * ribLen);
              ctx.stroke();

              // Маленькие парящие фиолетовые искры вдоль дуги (при затухании разлетаются!)
              const spDrift = isDissolving ? (1 - fade) * 26 : Math.sin(t * 5.2 + ribIdx * 1.7) * 9;
              const sideSign = ribIdx % 2 === 0 ? 1 : -1;
              const sx = rx + nx * (sideSign * (8 + Math.abs(spDrift)));
              const sy = ry + ny * (sideSign * (8 + Math.abs(spDrift)));
              ctx.fillStyle = `rgba(245, 208, 254, ${(0.85 * fade).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(sx, sy, (isDissolving ? 2.6 : 1.9) * fade, 0, TAU);
              ctx.fill();

              pos += ribStep;
              ribIdx++;
            }
            accum += segLen;
          }

          // Концевые рунические якоря по краям дуги
          const first = pts[0];
          const last = pts[pts.length - 1];
          for (const pt of [first, last]) {
            drawGlow(ctx, pt.x, pt.y, 13 * fade, `rgba(232, 121, 249, ${(0.7 * fade).toFixed(3)})`, 'rgba(126, 34, 206, 0.2)', 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = `rgba(253, 244, 255, ${(0.95 * fade).toFixed(3)})`;
            ctx.strokeStyle = `rgba(168, 85, 247, ${(0.9 * fade).toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 4.4 * fade, 0, TAU);
            ctx.fill();
            ctx.stroke();
          }
        }

        ctx.restore();
      }
    }

    // --------------------------------------------------------------------------
    // 4.3. УЛЬТА R «СЖАТИЕ ПРОСТРАНСТВА» (stylenismoCages) — ГЛАВНЫЙ ВАУ-ЭФФЕКТ!
    //      weakSide: 0 = верх, 1 = право, 2 = низ, 3 = лево (СТРОГО СОХРАНЕНО!)
    // --------------------------------------------------------------------------
    if (typeof stylenismoCages !== 'undefined' && Array.isArray(stylenismoCages)) {
      for (let i = 0; i < stylenismoCages.length; i++) {
        const cage = stylenismoCages[i];
        if (!cage) continue;
        const hs = Math.max(12, cage.halfSize || 22);
        const timer = Math.max(0, cage.timer || 0);
        const maxT = Math.max(0.1, cage.maxTimer || 2.2);
        const prog = clamp(1 - timer / maxT, 0, 1);
        const pulse = 0.5 + 0.5 * Math.sin(t * (14 + prog * 30));
        // Последние 0.4с перед «Сингулярным Хлопком» — критический перегрев и коллапс!
        const heat = timer <= 0.4 ? clamp(1 - timer / 0.4, 0, 1) : 0;

        ctx.save();
        ctx.translate(cage.cx, cage.cy);

        // 1) Внутренняя затемнённая зона искажения + перегрев в последние 0.4с
        const bgG = ctx.createRadialGradient(0, 0, 4, 0, 0, hs * 1.42);
        if (heat > 0) {
          bgG.addColorStop(0, `rgba(253, 244, 255, ${(0.22 + heat * 0.52).toFixed(3)})`);
          bgG.addColorStop(0.45, `rgba(217, 70, 239, ${(0.28 + heat * 0.36).toFixed(3)})`);
          bgG.addColorStop(1, `rgba(59, 7, 100, ${(0.42 + heat * 0.3).toFixed(3)})`);
        } else {
          bgG.addColorStop(0, `rgba(20, 5, 42, ${(0.18 + prog * 0.24).toFixed(3)})`);
          bgG.addColorStop(0.7, `rgba(88, 28, 135, ${(0.16 + prog * 0.26).toFixed(3)})`);
          bgG.addColorStop(1, `rgba(147, 51, 234, ${(0.24 + prog * 0.26).toFixed(3)})`);
        }
        ctx.fillStyle = bgG;
        ctx.fillRect(-hs, -hs, hs * 2, hs * 2);

        // 2) Тёмная гравитационная сетка внутри квадрата (слегка прогибается к центру!)
        const gridStep = Math.max(18, hs * 0.45);
        ctx.strokeStyle =
          heat > 0
            ? `rgba(245, 208, 254, ${(0.35 + heat * 0.45).toFixed(3)})`
            : `rgba(192, 132, 252, ${(0.18 + prog * 0.2).toFixed(3)})`;
        ctx.lineWidth = 1.0;
        for (let gx = -hs + gridStep; gx < hs - 2; gx += gridStep) {
          ctx.beginPath();
          ctx.moveTo(gx, -hs);
          ctx.quadraticCurveTo(gx * 0.82, 0, gx, hs);
          ctx.stroke();
        }
        for (let gy = -hs + gridStep; gy < hs - 2; gy += gridStep) {
          ctx.beginPath();
          ctx.moveTo(-hs, gy);
          ctx.quadraticCurveTo(0, gy * 0.82, hs, gy);
          ctx.stroke();
        }

        // В последние 0.4с: лучи коллапса от всех 4 углов к центру!
        if (heat > 0) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(heat * 0.85).toFixed(3)})`;
          ctx.lineWidth = 1.6 + heat * 2.0;
          for (const [ux, uy] of [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs]]) {
            ctx.beginPath();
            ctx.moveTo(ux, uy);
            ctx.lineTo(ux * (1 - heat * 0.72), uy * (1 - heat * 0.72));
            ctx.stroke();
          }
        }

        // 3) 4 стороны квадрата: СТРОГО 0=верх, 1=право, 2=низ, 3=лево!
        const sides = [
          { x1: -hs, y1: -hs, x2: hs, y2: -hs, outX: 0, outY: -1 }, // 0: верх
          { x1: hs, y1: -hs, x2: hs, y2: hs, outX: 1, outY: 0 },    // 1: право
          { x1: hs, y1: hs, x2: -hs, y2: hs, outX: 0, outY: 1 },    // 2: низ
          { x1: -hs, y1: hs, x2: -hs, y2: -hs, outX: -1, outY: 0 } // 3: лево
        ];

        for (let s = 0; s < 4; s++) {
          const sd = sides[s];
          if (s === cage.weakSide) {
            // СЛАБАЯ ГРАНЬ: обычная фиолетовая, но чуть бледнее (alpha * 0.58) и слегка рябящая/подёргивающаяся
            ctx.save();
            const segCount = 6;
            const traceRippleSide = (offsetNormal) => {
              ctx.beginPath();
              for (let k = 0; k <= segCount; k++) {
                const u = k / segCount;
                const bx = sd.x1 + (sd.x2 - sd.x1) * u;
                const by = sd.y1 + (sd.y2 - sd.y1) * u;
                const jitter =
                  k === 0 || k === segCount
                    ? 0
                    : Math.sin(t * 24 + k * 2.35 + s * 1.7) * 2.1 + Math.cos(t * 17 + k * 4.1) * 0.6;
                const px = bx + sd.outX * (jitter + offsetNormal);
                const py = by + sd.outY * (jitter + offsetNormal);
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
            };

            // Приглушённый фиолетовый ореол (alpha * 0.58)
            const haloA = (heat > 0 ? 0.55 + heat * 0.42 : 0.42 + prog * 0.36) * 0.58;
            ctx.strokeStyle =
              heat > 0
                ? `rgba(240, 171, 252, ${haloA.toFixed(3)})`
                : `rgba(147, 51, 234, ${haloA.toFixed(3)})`;
            ctx.lineWidth = 10 + heat * 3;
            ctx.setLineDash([16, 6]);
            ctx.lineDashOffset = -t * 18;
            traceRippleSide(0);
            ctx.stroke();

            // Бледное тёмно-фиолетовое тело стены с лёгким разрывом
            ctx.strokeStyle = `rgba(15, 5, 28, ${(0.58).toFixed(3)})`;
            ctx.lineWidth = 5.0;
            traceRippleSide(0);
            ctx.stroke();

            // Слегка мерцающий сиреневый внутренний край (alpha * 0.58)
            const edgeA = (0.72 + pulse * 0.16) * 0.58;
            ctx.strokeStyle =
              heat > 0
                ? `rgba(255, 255, 255, ${edgeA.toFixed(3)})`
                : `rgba(216, 180, 254, ${edgeA.toFixed(3)})`;
            ctx.lineWidth = 2.0 + heat * 0.9;
            ctx.setLineDash([12, 5]);
            ctx.lineDashOffset = t * 22;
            traceRippleSide(-2.0);
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.restore();
          } else {
            // ТВЁРДАЯ ГРАНЬ: монолитная фиолетово-чёрная стена искривлённого пространства!
            ctx.save();
            ctx.lineCap = 'square';
            // Внешний фиолетовый ореол стены
            ctx.strokeStyle =
              heat > 0
                ? `rgba(240, 171, 252, ${(0.55 + heat * 0.42).toFixed(3)})`
                : `rgba(147, 51, 234, ${(0.42 + prog * 0.36).toFixed(3)})`;
            ctx.lineWidth = 12 + heat * 4;
            ctx.beginPath();
            ctx.moveTo(sd.x1, sd.y1);
            ctx.lineTo(sd.x2, sd.y2);
            ctx.stroke();

            // Обсидианово-чёрный монолит стены
            ctx.strokeStyle = heat > 0.55 ? '#581c87' : '#0f051c';
            ctx.lineWidth = 6.2;
            ctx.stroke();

            // Яркий сиренево-белый внутренний край стены
            ctx.strokeStyle = heat > 0 ? '#ffffff' : prog > 0.65 ? '#f5d0fe' : '#d8b4fe';
            ctx.lineWidth = 2.4 + heat * 1.4;
            ctx.beginPath();
            ctx.moveTo(sd.x1 - sd.outX * 2.2, sd.y1 - sd.outY * 2.2);
            ctx.lineTo(sd.x2 - sd.outX * 2.2, sd.y2 - sd.outY * 2.2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // 4) Угловые рунические узлы-якоря (искрят и сходятся к центру!)
        for (const [ux, uy] of [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs]]) {
          const nodeR = 5.2 + pulse * 1.6 + heat * 3.0;
          drawGlow(
            ctx,
            ux,
            uy,
            nodeR * 2.5,
            heat > 0 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(240, 171, 252, 0.78)',
            'rgba(147, 51, 234, 0.3)',
            'rgba(0, 0, 0, 0)'
          );
          ctx.save();
          ctx.translate(ux, uy);
          ctx.rotate(PI * 0.25 + t * (2.5 + heat * 6));
          ctx.fillStyle = heat > 0.3 ? '#ffffff' : '#fdf4ff';
          ctx.strokeStyle = '#9333ea';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-nodeR * 0.65, -nodeR * 0.65, nodeR * 1.3, nodeR * 1.3);
          ctx.strokeRect(-nodeR * 0.65, -nodeR * 0.65, nodeR * 1.3, nodeR * 1.3);
          ctx.restore();
        }

        ctx.restore();
      }
    }

    // --------------------------------------------------------------------------
    // 4.4. УЛЬТА R «ЧЁРНАЯ ДЫРА» (stylenismoBlackHoles) — ГРАВИТАЦИОННАЯ ВОРОНКА
    // --------------------------------------------------------------------------
    if (typeof stylenismoBlackHoles !== 'undefined' && Array.isArray(stylenismoBlackHoles)) {
      for (let i = 0; i < stylenismoBlackHoles.length; i++) {
        const bh = stylenismoBlackHoles[i];
        if (!bh) continue;
        const maxT = Math.max(0.2, bh.maxTimer || 4.2);
        const timer = Math.max(0, bh.timer || 0);
        const elapsed = Math.max(0, maxT - timer);
        const openK = clamp(elapsed / 0.35, 0, 1);
        const collapseHeat = timer < 0.35 ? clamp(1 - timer / 0.35, 0, 1) : 0;
        const scale = openK * (1 - collapseHeat * 0.42);
        const pullR = (bh.pullRadius || 540) * (0.45 + 0.55 * openK);
        const coreR = Math.max(10, (bh.coreRadius || 66) * Math.max(0.28, scale));
        const pulse = 0.5 + 0.5 * Math.sin(t * 10);

        ctx.save();
        ctx.translate(bh.x, bh.y);

        // 1) Общее гравитационное поле притяжения по всей зоне pullRadius (540 px)
        const fieldG = ctx.createRadialGradient(0, 0, coreR * 0.8, 0, 0, pullR);
        fieldG.addColorStop(0, `rgba(46, 16, 101, ${(0.44 * openK).toFixed(3)})`);
        fieldG.addColorStop(0.28, `rgba(88, 28, 135, ${(0.22 * openK).toFixed(3)})`);
        fieldG.addColorStop(0.7, `rgba(126, 34, 206, ${(0.08 * openK).toFixed(3)})`);
        fieldG.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = fieldG;
        ctx.beginPath();
        ctx.arc(0, 0, pullR, 0, TAU);
        ctx.fill();

        // Едва заметный внешний край поля притяжения
        ctx.strokeStyle = `rgba(192, 132, 252, ${(0.18 * openK * (1 - collapseHeat * 0.5)).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([14, 16]);
        ctx.lineDashOffset = -t * 36;
        ctx.beginPath();
        ctx.arc(0, 0, pullR, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // 2) Закручивающиеся спиральные гравитационные потоки от края 540 px к ядру!
        const streamCount = 14;
        for (let s = 0; s < streamCount; s++) {
          const ph = (t * (0.65 + (s % 3) * 0.12) + s / streamCount) % 1;
          const rOuter = lerp(pullR * 0.96, coreR * 1.4, ph);
          const rInner = Math.max(coreR * 1.05, rOuter - lerp(110, 42, ph));
          const aStart = (s / streamCount) * TAU + t * 0.42 + ph * 1.45;
          const aEnd = aStart + 0.68;
          const aMid = (aStart + aEnd) * 0.5;
          const rMid = (rOuter + rInner) * 0.5;
          const alpha = Math.sin(ph * PI) * (0.42 + (s % 2) * 0.18) * openK;

          ctx.strokeStyle =
            s % 3 === 0
              ? `rgba(245, 208, 254, ${alpha.toFixed(3)})`
              : `rgba(192, 132, 252, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.2 + (1 - ph) * 1.3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(Math.cos(aStart) * rOuter, Math.sin(aStart) * rOuter);
          ctx.quadraticCurveTo(
            Math.cos(aMid) * rMid,
            Math.sin(aMid) * rMid,
            Math.cos(aEnd) * rInner,
            Math.sin(aEnd) * rInner
          );
          ctx.stroke();
        }

        // 3) Многослойный вращающийся аккреционный диск (фиолетово-аметистовый вихрь)
        const diskR = coreR * 2.35;
        const diskG = ctx.createRadialGradient(0, 0, coreR * 0.92, 0, 0, diskR);
        diskG.addColorStop(0, `rgba(245, 208, 254, ${(0.82 * openK).toFixed(3)})`);
        diskG.addColorStop(0.24, `rgba(192, 132, 252, ${(0.62 * openK).toFixed(3)})`);
        diskG.addColorStop(0.58, `rgba(107, 33, 168, ${(0.36 * openK).toFixed(3)})`);
        diskG.addColorStop(1, 'rgba(30, 10, 60, 0)');
        ctx.fillStyle = diskG;
        ctx.beginPath();
        ctx.arc(0, 0, diskR, 0, TAU);
        ctx.fill();

        // Вращающиеся дуги плазмы аккреционного диска
        for (let ring = 0; ring < 3; ring++) {
          const rr = coreR * (1.22 + ring * 0.34);
          const rotDir = ring % 2 === 0 ? 1 : -1;
          const speed = (2.8 - ring * 0.55) * rotDir;
          ctx.save();
          ctx.rotate(t * speed + ring * 1.1);
          ctx.strokeStyle =
            ring === 0
              ? `rgba(253, 244, 255, ${(0.88 * openK).toFixed(3)})`
              : ring === 1
                ? `rgba(232, 121, 249, ${(0.72 * openK).toFixed(3)})`
                : `rgba(168, 85, 247, ${(0.52 * openK).toFixed(3)})`;
          ctx.lineWidth = ring === 0 ? 3.2 : ring === 1 ? 2.6 : 2.0;
          for (let seg = 0; seg < 3; seg++) {
            const a0 = seg * (TAU / 3);
            ctx.beginPath();
            ctx.arc(0, 0, rr, a0, a0 + PI * 0.44);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Втягивающиеся осколки камней/материи по спирали в аккреционном диске
        for (let dIdx = 0; dIdx < 10; dIdx++) {
          const ph = (t * (0.95 + (dIdx % 3) * 0.22) + dIdx * 0.1) % 1;
          const dr = lerp(coreR * 2.65, coreR * 1.05, ph);
          const da = dIdx * 0.628 + t * 2.6 + ph * 3.1;
          const dx = Math.cos(da) * dr;
          const dy = Math.sin(da) * dr;
          const sz = (3.8 - ph * 1.8) * openK;
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(da + t * 4);
          ctx.fillStyle = dIdx % 2 === 0 ? '#1e0b36' : '#3b1d63';
          ctx.strokeStyle = dIdx % 2 === 0 ? '#e879f9' : '#c084fc';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.75, 0);
          ctx.lineTo(0, sz);
          ctx.lineTo(-sz * 0.75, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // 4) Пульсирующая тёмно-фиолетовая аура вокруг горизонта событий
        drawGlow(
          ctx,
          0,
          0,
          coreR * (1.55 + pulse * 0.12 + collapseHeat * 0.35),
          collapseHeat > 0 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(232, 121, 249, 0.78)',
          'rgba(88, 28, 135, 0.42)',
          'rgba(0, 0, 0, 0)'
        );

        // 5) ГОРИЗОНТ СОБЫТИЙ — угольно-чёрная сфера в центре
        ctx.fillStyle = '#030106';
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, TAU);
        ctx.fill();

        // Ослепительная тонкая бело-сиреневая кромка фотонного кольца
        ctx.strokeStyle = collapseHeat > 0.2 ? '#ffffff' : '#f5d0fe';
        ctx.lineWidth = 2.6 + collapseHeat * 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, coreR + 1.2, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.35 + collapseHeat * 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, coreR + 0.5, t * 4.5, t * 4.5 + PI * 1.45);
        ctx.stroke();

        ctx.restore();
      }
    }
  }

  // ============================================================================
  // 5. OVERLAY ЭФФЕКТЫ: ПАССИВКА «ГОРИЗОНТ СОБЫТИЙ» (СТАКИ И ПЕРЕГРУЗКА МАССЫ)
  // ============================================================================
  function drawOverlayEffects(ctx, gameTime) {
    const t = gameTime || 0;
    const all = [
      ...(typeof players !== 'undefined' && Array.isArray(players) ? players : []),
      ...(typeof enemies !== 'undefined' && Array.isArray(enemies) ? enemies : [])
    ];
    for (let i = 0; i < all.length; i++) {
      const e = all[i];
      if (!e || e.state === 'dead') continue;

      if ((e.gravOverloadTimer || 0) > 0) {
        // ПЕРЕГРУЗКА МАССЫ: чёткое фиолетовое грави-кольцо тяжести + направленные вниз шевроны!
        const r = (e.radius || 18) + 10;
        const pulse = 0.5 + 0.5 * Math.sin(t * 10);

        ctx.save();
        ctx.translate(e.x, e.y);

        // Вращающееся фиолетовое кольцо тяжести (3 сегмента)
        ctx.save();
        ctx.rotate(t * 3.8);
        ctx.strokeStyle = `rgba(232, 121, 249, ${(0.78 + pulse * 0.22).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        for (let seg = 0; seg < 3; seg++) {
          const a0 = seg * (TAU / 3);
          ctx.beginPath();
          ctx.arc(0, 0, r, a0, a0 + PI * 0.45);
          ctx.stroke();
        }
        ctx.restore();

        // Тонкое внутреннее пунктирное кольцо
        ctx.strokeStyle = 'rgba(245, 208, 254, 0.58)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, r - 4, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3 направленных ВНИЗ шеврона тяжести вокруг цели (слева, справа и сверху)
        const drop = ((t * 2.4) % 1) * 7;
        const chevronPos = [
          [-r - 3, -6 + drop],
          [r + 3, -6 + drop],
          [0, -r - 8 + drop]
        ];
        ctx.strokeStyle = `rgba(245, 208, 254, ${(0.95 - (drop / 7) * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const [cx, cy] of chevronPos) {
          ctx.beginPath();
          ctx.moveTo(cx - 4.2, cy - 3.2);
          ctx.lineTo(cx, cy + 2.2);
          ctx.lineTo(cx + 4.2, cy - 3.2);
          ctx.stroke();
        }

        ctx.restore();
      } else if ((e.gravStacks || 0) > 0) {
        // СТАКИ «ГОРИЗОНТА СОБЫТИЙ» (1..2): аккуратные вращающиеся фиолетовые точки-орбиты со шлейфом
        const stacks = Math.min(2, e.gravStacks);
        const r = (e.radius || 18) + 7;

        ctx.save();
        ctx.translate(e.x, e.y);

        // Тонкая орбитальная нить
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.28)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();

        for (let k = 0; k < stacks; k++) {
          const a = t * 3.8 + k * PI;
          const ox = Math.cos(a) * r;
          const oy = Math.sin(a) * r;

          // Короткий дуговой шлейф за орбитальной точкой
          ctx.strokeStyle = 'rgba(216, 180, 254, 0.62)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, r, a - 0.55, a);
          ctx.stroke();

          ctx.fillStyle = '#fdf4ff';
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(ox, oy, 3.2, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
      }
    }
  }

  window.StylenismoRenderer = {
    handles,
    drawModel,
    drawDead,
    drawProjectile,
    drawWorldEffects,
    drawOverlayEffects
  };
})();
