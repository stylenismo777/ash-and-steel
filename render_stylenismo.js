(() => {
  'use strict';
  // TOP-DOWN РЕНДЕР И VFX ГЕРОЯ «STYLENISMO» (ПОВЕЛИТЕЛЬ ГРАВИТАЦИИ, 0 ctx.shadowBlur)
  // Контракт:
  //   e.heroClass === 'stylenismo'
  //   e.gravOrbCount (0..3, при 2 следующая сфера усиленная!)
  //   e.gravDrawTimer (>0 при рисовании Дуги Искажения)
  //   e.gravPressActive (активный Гравитационный Пресс)
  //   e.gravOverloadTimer (>0 — метка «Перегрузка массы» на враге)
  //   Мировые массивы: stylenismoArcs, stylenismoPresses, stylenismoCages
  //   Снаряд: pr.kind === 'grav_orb' (pr.gravEmpowered)

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#0e0717';

  function handles(e) {
    return !!(e && e.heroClass === 'stylenismo');
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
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

  // ============================================================================
  // 1. ПОВЕРЖЕННЫЙ STYLENISMO
  // ============================================================================
  function drawDead(ctx, e, opts) {
    const t = (opts && opts.gameTime) || (typeof gameTime === 'number' ? gameTime : 0);
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.5);

    drawGlow(ctx, 0, 2, 32, 'rgba(88, 28, 135, 0.45)', 'rgba(24, 10, 42, 0.35)', 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = '#190f26';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 20, 13, 0.14, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d1a45';
    ctx.beginPath();
    ctx.ellipse(2, -1, 14, 9.5, -0.06, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#140b1f';
    ctx.beginPath();
    ctx.arc(11, 1, 6.4, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Затухающее кольцо гравитации вокруг павшего
    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.22 + 0.12 * Math.sin(t * 3)).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 14, 0.1, 0, TAU);
    ctx.stroke();

    ctx.restore();
  }

  // ============================================================================
  // 2. ТОП-ДАУН МОДЕЛЬ STYLENISMO (ПЛАЩ, ГРАВИ-ПЕРЧАТКИ, ПАРЯЩИЕ ОРБЫ)
  // ============================================================================
  function drawModel(ctx, e, opts) {
    const t = (opts && opts.gameTime) || 0;
    const bob = (opts && opts.bob) || 0;
    const isDrawing = e.state === 'grav_draw' || (e.gravDrawTimer || 0) > 0;
    const isUltCast = e.state === 'grav_ult_cast';
    const isPressing = !!e.gravPressActive;
    const nextEmpowered = (e.gravOrbCount || 0) === 2;

    ctx.save();

    // Гравитационная аура под ногами при активном умении
    if (isDrawing || isUltCast || isPressing) {
      const auraR = isUltCast ? 34 : 26;
      drawGlow(
        ctx,
        0,
        0,
        auraR,
        'rgba(192, 132, 252, 0.45)',
        'rgba(126, 34, 206, 0.25)',
        'rgba(0, 0, 0, 0)'
      );
      ctx.strokeStyle = isUltCast ? '#f0abfc' : '#c084fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, auraR - 4, t * 3, t * 3 + PI * 1.4);
      ctx.stroke();
    }

    // 1) Развевающийся тёмно-фиолетовый плащ Повелителя Гравитации
    const wave = Math.sin(t * 6.5 + bob) * 2.4;
    const capeG = ctx.createLinearGradient(-24, 0, 4, 0);
    capeG.addColorStop(0, '#0d0618');
    capeG.addColorStop(0.55, '#221138');
    capeG.addColorStop(1, '#3b1d63');
    ctx.fillStyle = capeG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.quadraticCurveTo(-15, -15, -22 + wave * 0.4, -8);
    ctx.lineTo(-24, wave * 0.5);
    ctx.lineTo(-22 - wave * 0.4, 8);
    ctx.quadraticCurveTo(-15, 15, -2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Фиолетовая окантовка плаща
    ctx.strokeStyle = '#9333ea';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-18, -9);
    ctx.lineTo(-22, wave * 0.4);
    ctx.lineTo(-18, 9);
    ctx.stroke();

    // 2) Торс и наплечники с гравитационными вставками
    const torsoG = ctx.createRadialGradient(2, 0, 2, 0, 0, 14);
    torsoG.addColorStop(0, '#3b1d63');
    torsoG.addColorStop(0.6, '#1f1133');
    torsoG.addColorStop(1, '#0e0717');
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11.8, 14.0, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    for (const side of [-1, 1]) {
      ctx.fillStyle = '#2e1650';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0.5, side * 11.5, 6.4, 4.8, side * 0.25, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 3) Гравитационные перчатки (левая и правая руки)
    for (const side of [-1, 1]) {
      const gx = 9.5 + (isUltCast || isPressing ? 3.5 : 0);
      const gy = side * (9.5 - (isUltCast ? 2.0 : 0)) + bob * 0.25 * side;
      ctx.fillStyle = '#180c29';
      ctx.strokeStyle = nextEmpowered ? '#f0abfc' : '#a855f7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(gx, gy, 4.6, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Энергетическое ядро на тыльной стороне перчатки
      drawGlow(
        ctx,
        gx + 1.5,
        gy,
        nextEmpowered ? 8.5 : 6.0,
        'rgba(243, 232, 255, 0.9)',
        'rgba(168, 85, 247, 0.45)',
        'rgba(0, 0, 0, 0)'
      );
      ctx.fillStyle = nextEmpowered ? '#fdf4ff' : '#c084fc';
      ctx.beginPath();
      ctx.arc(gx + 1.5, gy, nextEmpowered ? 2.4 : 1.7, 0, TAU);
      ctx.fill();
    }

    // 4) Парящий орб-индикатор заряда 3-й сферы перед руками
    if (nextEmpowered) {
      const orbR = 4.2 + Math.sin(t * 14) * 0.7;
      drawGlow(ctx, 16, 0, 12, 'rgba(232, 121, 249, 0.75)', 'rgba(126, 34, 206, 0.35)', 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = '#140524';
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(16, 0, orbR, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 5) Голова в капюшоне со светящимися гравитационными глазами
    const headG = ctx.createRadialGradient(0, -1, 1.5, 2, 0, 9.2);
    headG.addColorStop(0, '#361b57');
    headG.addColorStop(0.65, '#190c2b');
    headG.addColorStop(1, '#090412');
    ctx.fillStyle = headG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(2, 0, 8.6, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Сияющий грави-визор / глаза
    for (const ey of [-2.8, 2.8]) {
      ctx.fillStyle = '#f3e8ff';
      ctx.beginPath();
      ctx.ellipse(7.2, ey, 1.5, 2.1, 0, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // ============================================================================
  // 3. ЛКМ «ГРАВИТАЦИОННЫЙ ЗАЛП» — ЧЁРНО-ФИОЛЕТОВАЯ СФЕРА (3-Я С КОЛЬЦОМ)
  // ============================================================================
  function drawProjectile(ctx, pr, gameTime) {
    if (!pr || pr.kind !== 'grav_orb') return false;
    const t = gameTime || 0;
    const r = pr.radius || 10;
    const isEmp = !!pr.gravEmpowered;

    ctx.save();

    // Шлейф искажения
    const trailLen = isEmp ? 30 : 20;
    const trailG = ctx.createLinearGradient(0, 0, -trailLen, 0);
    trailG.addColorStop(0, isEmp ? 'rgba(232, 121, 249, 0.72)' : 'rgba(168, 85, 247, 0.6)');
    trailG.addColorStop(0.55, 'rgba(88, 28, 135, 0.3)');
    trailG.addColorStop(1, 'rgba(30, 10, 60, 0)');
    ctx.fillStyle = trailG;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(-trailLen, 0);
    ctx.lineTo(0, r * 0.65);
    ctx.closePath();
    ctx.fill();

    // Внешнее фиолетовое свечение
    drawGlow(
      ctx,
      0,
      0,
      r * (isEmp ? 2.1 : 1.75),
      isEmp ? 'rgba(232, 121, 249, 0.62)' : 'rgba(168, 85, 247, 0.48)',
      'rgba(88, 28, 135, 0.25)',
      'rgba(0, 0, 0, 0)'
    );

    // Аккреционное кольцо для усиленной 3-й сферы
    if (isEmp) {
      ctx.save();
      ctx.rotate(t * 9);
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.45, r * 0.58, 0.35, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Чёрное ядро сингулярности с яркой фиолетовой кромкой
    ctx.fillStyle = '#090312';
    ctx.strokeStyle = isEmp ? '#f0abfc' : '#c084fc';
    ctx.lineWidth = isEmp ? 2.2 : 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fdf4ff';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.22, r * 0.22, 0, TAU);
    ctx.fill();

    ctx.restore();
    return true;
  }

  // ============================================================================
  // 4. МИРОВЫЕ ЭФФЕКТЫ: ГРАВИ-ПРЕСС, ДУГИ ИСКАЖЕНИЯ, КЛЕТКИ СЖАТИЯ ПРОСТРАНСТВА
  // ============================================================================
  function drawWorldEffects(ctx, gameTime) {
    const t = gameTime || 0;

    // 4.1. Гравитационный Пресс (ПКМ удержание)
    if (typeof stylenismoPresses !== 'undefined' && Array.isArray(stylenismoPresses)) {
      for (let i = 0; i < stylenismoPresses.length; i++) {
        const pr = stylenismoPresses[i];
        if (!pr) continue;
        const rad = pr.radius || 74;
        const pulse = 0.5 + 0.5 * Math.sin(t * 16);

        ctx.save();
        ctx.translate(pr.x, pr.y);

        const zoneG = ctx.createRadialGradient(0, 0, 6, 0, 0, rad);
        zoneG.addColorStop(0, 'rgba(30, 8, 58, 0.62)');
        zoneG.addColorStop(0.65, `rgba(147, 51, 234, ${(0.28 + pulse * 0.1).toFixed(3)})`);
        zoneG.addColorStop(1, 'rgba(192, 132, 252, 0.08)');
        ctx.fillStyle = zoneG;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, TAU);
        ctx.fill();

        // Стягивающиеся кольца давления
        for (let k = 0; k < 2; k++) {
          const ph = (t * 1.8 + k * 0.5) % 1;
          const cr = rad * (1 - ph * 0.82);
          ctx.strokeStyle = `rgba(216, 180, 254, ${((1 - ph) * 0.68).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, cr, 0, TAU);
          ctx.stroke();
        }

        // Внешняя граница пресса
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, TAU);
        ctx.stroke();

        ctx.restore();
      }
    }

    // 4.2. Дуги Искажения (E — рисование мышкой)
    if (typeof stylenismoArcs !== 'undefined' && Array.isArray(stylenismoArcs)) {
      for (let i = 0; i < stylenismoArcs.length; i++) {
        const arc = stylenismoArcs[i];
        if (!arc || !Array.isArray(arc.points) || arc.points.length < 2) continue;
        const fade = arc.drawing ? 0.9 : clamp((arc.life || 0) / 0.6, 0, 1);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Внешний ореол искажения
        ctx.strokeStyle = `rgba(147, 51, 234, ${(0.36 * fade).toFixed(3)})`;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(arc.points[0].x, arc.points[0].y);
        for (let j = 1; j < arc.points.length; j++) {
          ctx.lineTo(arc.points[j].x, arc.points[j].y);
        }
        ctx.stroke();

        // Основной фиолетовый гребень дуги
        ctx.strokeStyle = `rgba(192, 132, 252, ${(0.88 * fade).toFixed(3)})`;
        ctx.lineWidth = 6.5;
        ctx.stroke();

        // Яркое светлое ядро линии
        ctx.strokeStyle = `rgba(250, 245, 255, ${(0.92 * fade).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Узловые точки-якоря по концам дуги
        const first = arc.points[0];
        const last = arc.points[arc.points.length - 1];
        for (const pt of [first, last]) {
          ctx.fillStyle = `rgba(232, 121, 249, ${(0.9 * fade).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.5, 0, TAU);
          ctx.fill();
        }

        ctx.restore();
      }
    }

    // 4.3. Сжимающиеся квадраты ульты R («Сжатие Пространства»)
    if (typeof stylenismoCages !== 'undefined' && Array.isArray(stylenismoCages)) {
      for (let i = 0; i < stylenismoCages.length; i++) {
        const cage = stylenismoCages[i];
        if (!cage) continue;
        const hs = Math.max(12, cage.halfSize || 22);
        const prog = clamp(1 - (cage.timer || 0) / Math.max(0.1, cage.maxTimer || 2.2), 0, 1);
        const pulse = 0.5 + 0.5 * Math.sin(t * (14 + prog * 28));

        ctx.save();
        ctx.translate(cage.cx, cage.cy);

        // Внутренняя затемнённая область сжатия
        ctx.fillStyle = `rgba(88, 28, 135, ${(0.12 + prog * 0.24).toFixed(3)})`;
        ctx.fillRect(-hs, -hs, hs * 2, hs * 2);

        // 4 стороны квадрата: 0=верх, 1=право, 2=низ, 3=лево
        const sides = [
          [-hs, -hs, hs, -hs],
          [hs, -hs, hs, hs],
          [hs, hs, -hs, hs],
          [-hs, hs, -hs, -hs]
        ];
        for (let s = 0; s < 4; s++) {
          const [x1, y1, x2, y2] = sides[s];
          if (s === cage.weakSide) {
            // Слабая грань — пунктирная голубовато-белая (понятный выход для контригры!)
            ctx.save();
            ctx.setLineDash([8, 6]);
            ctx.strokeStyle = `rgba(103, 232, 249, ${(0.75 + pulse * 0.25).toFixed(3)})`;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.restore();
          } else {
            // Твёрдая гравитационная стена
            ctx.strokeStyle = `rgba(168, 85, 247, ${(0.35 + prog * 0.35).toFixed(3)})`;
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.strokeStyle = prog > 0.72 ? '#f0abfc' : '#c084fc';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }

        // Угловые якоря квадрата
        ctx.fillStyle = '#fdf4ff';
        for (const [cx, cy] of [
          [-hs, -hs],
          [hs, -hs],
          [hs, hs],
          [-hs, hs]
        ]) {
          ctx.beginPath();
          ctx.arc(cx, cy, 4.0, 0, TAU);
          ctx.fill();
        }

        ctx.restore();
      }
    }
  }

  // ============================================================================
  // 5. OVERLAY ЭФФЕКТЫ: МЕТКА «ПЕРЕГРУЗКА МАССЫ» НА ВРАГАХ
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
        const r = (e.radius || 18) + 8;
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(t * 4.2);
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, PI * 0.75);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r, PI, PI * 1.75);
        ctx.stroke();
        ctx.restore();
      } else if ((e.gravStacks || 0) > 0) {
        const stacks = Math.min(2, e.gravStacks);
        const r = (e.radius || 18) + 6;
        ctx.save();
        ctx.translate(e.x, e.y);
        for (let k = 0; k < stacks; k++) {
          const a = t * 3.5 + k * PI;
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3.0, 0, TAU);
          ctx.fill();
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
