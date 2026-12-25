(() => {
  'use strict';
  // БАЗОВЫЙ TOP-DOWN РЕНДЕР ГЕРОЯ «WAXIDD» (0 ctx.shadowBlur)
  // Контракт:
  //   e.heroClass === 'waxidd'
  //   e.waxiddJumpZ (>0 во время Взрывного Прыжка)
  //   Мировые массивы: waxiddMines, waxiddStickies, waxiddBarrages, waxiddSalutes
  //   Снаряд: pr.kind === 'waxidd_bomb'

  const TAU = Math.PI * 2;

  function handles(e) {
    return !!(e && e.heroClass === 'waxidd');
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function isMineVisibleToLocalViewer(mine) {
    if (!mine) return false;
    // Как только мина активирована (triggered) — она ВИДНА ВСЕМ как яркая красная зона взрыва!
    if (mine.triggered) return true;
    // Иначе мина видна ТОЛЬКО владельцу (и союзникам в коопе)
    const myId = typeof getMyPlayerId === 'function' ? getMyPlayerId() : 'p1';
    if (mine.ownerId === myId) return true;
    if (typeof gameMode !== 'undefined' && (gameMode === 'coop' || gameMode === 'solo' || gameMode === 'training')) {
      const me = typeof getMyPlayer === 'function' ? getMyPlayer() : null;
      if (me && mine.team && me.team && mine.team === me.team) return true;
      if (mine.ownerId && mine.ownerId.startsWith('p')) return true;
    }
    return false;
  }

  function drawDead(ctx, e) {
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.5);

    // Пятно копоти под телом
    const g = ctx.createRadialGradient(0, 2, 3, 0, 2, 28);
    g.addColorStop(0, 'rgba(32, 18, 16, 0.72)');
    g.addColorStop(0.65, 'rgba(18, 10, 10, 0.38)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 2, 28, 0, TAU);
    ctx.fill();

    // Поверженный плащ и куртка подрывника
    ctx.fillStyle = '#241414';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 18, 12, 0.12, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#3c2924';
    ctx.strokeStyle = '#120d0c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(1, 0, 14, 9.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Пороховая бочка рядом
    ctx.fillStyle = '#5c3824';
    ctx.strokeStyle = '#22140d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-11, 7, 6.5, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawModel(ctx, e, opts) {
    const gameTime = (opts && opts.gameTime) || 0;
    const bob = (opts && opts.bob) || 0;
    const jumpZ = e.waxiddJumpZ || 0;

    ctx.save();
    if (jumpZ > 0.5) {
      // Тень на земле остаётся внизу, а сама моделька поднимается на высоту прыжка
      const shadowScale = clamp(1 - jumpZ / 180, 0.45, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 16 * shadowScale, 11 * shadowScale, 0, 0, TAU);
      ctx.fill();
      ctx.translate(0, -jumpZ);
      const airScale = 1 + (jumpZ / 96) * 0.24;
      ctx.scale(airScale, airScale);
    }

    // Пороховой бочонок-ранец за спиной
    ctx.fillStyle = '#5c3420';
    ctx.strokeStyle = '#1a0e0a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-17, -10, 11, 20, 4) : ctx.rect(-17, -10, 11, 20);
    ctx.fill();
    ctx.stroke();
    // Металлические обручи на бочке
    ctx.strokeStyle = '#8b7a6b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-17, -4);
    ctx.lineTo(-6, -4);
    ctx.moveTo(-17, 4);
    ctx.lineTo(-6, 4);
    ctx.stroke();

    // Плащ и плечи подрывника
    ctx.fillStyle = '#2a1616';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 14, 15, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#4a3028';
    ctx.strokeStyle = '#140c0a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12.5, 13.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Мортира / пушка-метатель в правой руке
    ctx.save();
    ctx.translate(8, 7 + bob * 0.4);
    ctx.fillStyle = '#2c2726';
    ctx.strokeStyle = '#110f0e';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.rect(-3, -4, 17, 8);
    ctx.fill();
    ctx.stroke();
    // Горящее дуло
    const glow = 0.55 + 0.45 * Math.sin(gameTime * 10);
    ctx.fillStyle = `rgba(255, 108, 42, ${glow.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(13, 0, 3.2, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Мешок с минами в левой руке
    ctx.fillStyle = '#3d2e24';
    ctx.strokeStyle = '#16100c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(5, -10 - bob * 0.3, 5.2, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Голова в тёмном капюшоне-маске с горящими очками
    ctx.fillStyle = '#231614';
    ctx.strokeStyle = '#100908';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(2, 0, 8.2, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Светящиеся янтарно-красные линзы очков
    ctx.fillStyle = '#ff4b2b';
    ctx.beginPath();
    ctx.arc(7.2, -3, 2.2, 0, TAU);
    ctx.arc(7.2, 3, 2.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.arc(7.8, -3, 0.9, 0, TAU);
    ctx.arc(7.8, 3, 0.9, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  function drawProjectile(ctx, pr, gameTime) {
    if (!pr || pr.kind !== 'waxidd_bomb') return false;
    // Снаряд рисуется в локальных координатах (pr.x, pr.y) повёрнутых на pr.angle
    ctx.fillStyle = '#1f1a19';
    ctx.strokeStyle = '#ff6b2b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius || 9, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Фитиль и яркая искра
    const pulse = 0.65 + 0.35 * Math.sin((gameTime || 0) * 28);
    ctx.fillStyle = `rgba(255, 212, 92, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-6, -5, 3.2 * pulse, 0, TAU);
    ctx.fill();
    return true;
  }

  function drawWorldEffects(ctx, gameTime) {
    const t = gameTime || 0;

    // 1. Установленные мины (невидимы врагам до срабатывания!)
    if (typeof waxiddMines !== 'undefined' && Array.isArray(waxiddMines)) {
      for (const m of waxiddMines) {
        if (!isMineVisibleToLocalViewer(m)) continue;

        ctx.save();
        ctx.translate(m.x, m.y);
        if (m.triggered) {
          // Яркая красная зона взрыва видна ВСЕМ!
          const prog = clamp(1 - (m.triggerTimer || 0) / 0.45, 0, 1);
          const pulse = 0.5 + 0.5 * Math.sin(t * 36);
          ctx.fillStyle = `rgba(235, 38, 38, ${(0.18 + prog * 0.24 + pulse * 0.08).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(0, 0, m.radius || 88, 0, TAU);
          ctx.fill();

          ctx.strokeStyle = `rgba(255, 86, 64, ${(0.75 + pulse * 0.25).toFixed(3)})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, m.radius || 88, 0, TAU);
          ctx.stroke();

          // Растущее кольцо до детонации
          ctx.strokeStyle = 'rgba(255, 224, 130, 0.9)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(8, (m.radius || 88) * prog), 0, TAU);
          ctx.stroke();

          // Корпус мины
          ctx.fillStyle = '#2d1414';
          ctx.strokeStyle = '#ff3b30';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ff2a2a';
          ctx.beginPath();
          ctx.arc(0, 0, 4.2, 0, TAU);
          ctx.fill();
        } else {
          // Полупрозрачный контур мины только для владельца / союзников
          ctx.globalAlpha = m.armed ? 0.52 : 0.32;
          ctx.strokeStyle = m.armed ? '#ff7b3a' : '#94a3b8';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, m.triggerRadius || 64, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#2a1d1b';
          ctx.strokeStyle = m.armed ? '#ff6b2b' : '#94a3b8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0, TAU);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = m.armed ? '#ff4524' : '#cbd5e1';
          ctx.beginPath();
          ctx.arc(0, 0, 3, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 2. Тени-прицелы падающих бомб ульты R на земле
    if (typeof waxiddBarrages !== 'undefined' && Array.isArray(waxiddBarrages)) {
      for (const b of waxiddBarrages) {
        if (!b || b.delay > 0.25) continue;
        const fallFrac = clamp(1 - (b.z || 0) / 360, 0, 1);
        ctx.save();
        ctx.translate(b.targetX, b.targetY);
        ctx.fillStyle = `rgba(220, 28, 48, ${(0.12 + fallFrac * 0.24).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius || 82, 0, TAU);
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 68, 86, ${(0.55 + fallFrac * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, b.radius || 82, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // Тень бомбы
        const shR = 7 + fallFrac * 14;
        ctx.fillStyle = `rgba(20, 4, 8, ${(0.25 + fallFrac * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 2, shR, shR * 0.65, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. Таймер пассивки «Последний салют»
    if (typeof waxiddSalutes !== 'undefined' && Array.isArray(waxiddSalutes)) {
      for (const sal of waxiddSalutes) {
        const prog = clamp(1 - (sal.timer || 0) / Math.max(0.05, sal.maxTimer || 0.6), 0, 1);
        ctx.save();
        ctx.translate(sal.x, sal.y);
        ctx.fillStyle = `rgba(255, 88, 32, ${(0.15 + prog * 0.26).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, sal.radius || 130, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#ff6829';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(10, (sal.radius || 130) * prog), 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawOverlayEffects(ctx, gameTime) {
    const t = gameTime || 0;

    // 1. Бомбы-липучки (в полёте, на земле или прилипшие к врагу)
    if (typeof waxiddStickies !== 'undefined' && Array.isArray(waxiddStickies)) {
      for (const st of waxiddStickies) {
        ctx.save();
        ctx.translate(st.x, st.y);
        const blink = 0.5 + 0.5 * Math.sin(t * 28);
        if (st.stuck || st.landed) {
          ctx.strokeStyle = `rgba(255, 148, 56, ${(0.45 + blink * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, st.radius || 92, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = '#301d16';
        ctx.strokeStyle = '#ff9f43';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, -4, 7.5, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = blink > 0.5 ? '#ff3b30' : '#ffe066';
        ctx.beginPath();
        ctx.arc(0, -4, 3.1, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Падающие красные шипастые бомбы ульты R
    if (typeof waxiddBarrages !== 'undefined' && Array.isArray(waxiddBarrages)) {
      for (const b of waxiddBarrages) {
        if (!b || b.delay > 0) continue;
        ctx.save();
        ctx.translate(b.targetX, b.targetY - (b.z || 0));
        // Шипы
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2.6;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU + t * 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
          ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
          ctx.stroke();
        }
        // Тело красной бомбы
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, TAU);
        ctx.fill();
        ctx.stroke();
        // Блик
        ctx.fillStyle = '#fca5a5';
        ctx.beginPath();
        ctx.arc(-4, -4, 3.4, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  window.WaxiddRenderer = {
    handles,
    drawModel,
    drawDead,
    drawProjectile,
    drawWorldEffects,
    drawOverlayEffects
  };
})();
