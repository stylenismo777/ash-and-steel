(() => {
  'use strict';
  // МАКСИМАЛЬНО ДЕТАЛИЗИРОВАННЫЙ TOP-DOWN РЕНДЕР И VFX ГЕРОЯ «WAXIDD» (0 ctx.shadowBlur)
  // Контракт:
  //   e.heroClass === 'waxidd'
  //   e.waxiddJumpZ (>0 во время Взрывного Прыжка)
  //   e.waxiddRmbHolding / e.waxiddRmbHold (зарядка липучки при удержании ПКМ)
  //   e.state === 'waxidd_ult_cast' (сигнальная ракета ульты R)
  //   Мировые массивы: waxiddMines, waxiddStickies, waxiddBarrages, waxiddSalutes
  //   Снаряд: pr.kind === 'waxidd_bomb'

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#120a08';

  function handles(e) {
    return !!(e && e.heroClass === 'waxidd');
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

  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
  }

  // КРИТИЧНО: строгая проверка видимости чужих не-триггернутых мин!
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

  function getActiveSaluteFor(e) {
    if (!e || typeof waxiddSalutes === 'undefined' || !Array.isArray(waxiddSalutes)) return null;
    for (let i = 0; i < waxiddSalutes.length; i++) {
      const s = waxiddSalutes[i];
      if (s && s.ownerId === e.id) return s;
    }
    return null;
  }

  // ============================================================================
  // 1. ПОВЕРЖЕННЫЙ WAXIDD: ОПРОКИНУТАЯ ДЫМЯЩАЯСЯ БОЧКА, УГЛИ И ПУЛЬСАЦИЯ «САЛЮТА»
  // ============================================================================
  function drawDead(ctx, e, opts) {
    const t = (opts && opts.gameTime) || (typeof gameTime === 'number' ? gameTime : 0);
    const salute = getActiveSaluteFor(e);
    const saluteProg = salute ? clamp(1 - (salute.timer || 0) / Math.max(0.05, salute.maxTimer || 0.6), 0, 1) : 0;

    ctx.save();
    ctx.rotate((e.angle || 0) + 0.45);

    // Пятно копоти и гари под телом
    const sootG = ctx.createRadialGradient(0, 2, 4, 0, 2, 34);
    sootG.addColorStop(0, 'rgba(26, 12, 10, 0.82)');
    sootG.addColorStop(0.6, 'rgba(18, 9, 8, 0.44)');
    sootG.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sootG;
    ctx.beginPath();
    ctx.arc(0, 2, 34, 0, TAU);
    ctx.fill();

    // Разбросанные тлеющие угли вокруг тела
    for (let i = 0; i < 7; i++) {
      const a = i * 1.12 + 0.3;
      const distU = 14 + (i % 3) * 6;
      const ux = Math.cos(a) * distU;
      const uy = Math.sin(a) * distU;
      const glow = 0.45 + 0.55 * Math.sin(t * 6 + i * 2.1);
      ctx.fillStyle = `rgba(255, ${Math.round(82 + glow * 115)}, 28, ${(0.55 + glow * 0.4).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ux, uy, 1.8 + (i % 2) * 0.7, 0, TAU);
      ctx.fill();
    }

    // Поверженный прокопчённый плащ и куртка подрывника
    ctx.fillStyle = '#241310';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 19, 13, 0.14, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#472a21';
    ctx.beginPath();
    ctx.ellipse(2, -1, 13.5, 9.5, -0.08, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Медный наплечник и шлем рядом
    ctx.fillStyle = '#9c562a';
    ctx.beginPath();
    ctx.arc(6, -7, 4.4, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#221410';
    ctx.beginPath();
    ctx.arc(10, 2, 6.2, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Опрокинутая пороховая бочка (бешено пульсирует красным, пока тикает «Последний салют»!)
    ctx.save();
    ctx.translate(-13, 8);
    ctx.rotate(-0.42);
    const beat = salute ? 1 + Math.sin(t * (26 + saluteProg * 36)) * (0.1 + saluteProg * 0.14) : 1;
    ctx.scale(beat, beat);

    if (salute) {
      drawGlow(
        ctx,
        0,
        0,
        22 + saluteProg * 14,
        `rgba(255, 110, 40, ${(0.55 + saluteProg * 0.38).toFixed(3)})`,
        'rgba(220, 38, 38, 0.35)',
        'rgba(0, 0, 0, 0)'
      );
    }

    ctx.fillStyle = salute ? '#7f1d1d' : '#5c331e';
    ctx.strokeStyle = salute ? '#ff5924' : '#1c0e09';
    ctx.lineWidth = salute ? 1.8 : 1.3;
    drawRoundRect(ctx, -8.5, -6, 17, 12, 3.5);
    ctx.fill();
    ctx.stroke();

    // Железные обручи опрокинутой бочки
    ctx.strokeStyle = salute ? '#ffd166' : '#85786e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(-4, 6);
    ctx.moveTo(4, -6);
    ctx.lineTo(4, 6);
    ctx.stroke();

    // Огненные трещины и бешеные искры при «Последнем салюте», либо лёгкий дымок после
    if (salute) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, -3);
      ctx.lineTo(1, 0);
      ctx.lineTo(-1, 3);
      ctx.moveTo(1, 0);
      ctx.lineTo(5, -2);
      ctx.stroke();

      for (let k = 0; k < 6; k++) {
        const sp = (t * 4.5 + k * 0.17) % 1;
        const sa = k * 1.05 + t * 5;
        const sx = Math.cos(sa) * (6 + sp * 18);
        const sy = Math.sin(sa) * (6 + sp * 18);
        ctx.fillStyle = k % 2 === 0 ? '#fffbeb' : '#ff6829';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2 * (1 - sp * 0.6), 0, TAU);
        ctx.fill();
      }
    } else {
      // Дымок из опрокинутой бочки
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.7 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(96, 86, 80, ${((1 - ph) * 0.3).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(8 + ph * 8, -ph * 10, 2.5 + ph * 4.2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.restore();
  }

  // ============================================================================
  // 2. ТОП-ДАУН МОДЕЛЬ WAXIDD (БОЧКА, ГОГГЛЫ, МОРТИРА, ПРЫЖОК-РАКЕТА, УЛЬТА)
  // ============================================================================
  function drawModel(ctx, e, opts) {
    const t = (opts && opts.gameTime) || 0;
    const bob = (opts && opts.bob) || 0;
    const jumpZ = e.waxiddJumpZ || 0;
    const isJumping = jumpZ > 0.5;
    const isUltCast = e.state === 'waxidd_ult_cast';
    const isHoldingSticky = !!(e.waxiddRmbHolding && (e.waxiddRmbHold || 0) > 0.05);
    const holdFrac = isHoldingSticky ? clamp((e.waxiddRmbHold || 0) / 0.35, 0, 1) : 0;

    // Отдача мортиры при выстреле ЛКМ (e.state === 'recovery')
    let recoil = 0;
    let muzzleFlash = 0;
    if (e.state === 'recovery' && e.stateDuration > 0) {
      const rp = clamp((e.stateTimer || 0) / e.stateDuration, 0, 1);
      recoil = Math.max(0, 1 - rp * 2.4) * 5.2;
      muzzleFlash = Math.max(0, 1 - rp * 4.2);
    }

    ctx.save();

    // --- ФАЗА «ВЗРЫВНОГО ПРЫЖКА» (BLAST OFF!): ТЕНЬ НА ЗЕМЛЕ + ШЛЕЙФ РАКЕТЫ + МАСШТАБ ---
    if (isJumping) {
      const shadowScale = clamp(1 - jumpZ / 190, 0.42, 1);
      // Контактная тень на земле с багровым отсветом от реактивной бочки
      drawGlow(
        ctx,
        0,
        2,
        22 * shadowScale,
        'rgba(18, 6, 4, 0.56)',
        'rgba(185, 36, 18, 0.22)',
        'rgba(0, 0, 0, 0)'
      );
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 17 * shadowScale, 11.5 * shadowScale, 0, 0, TAU);
      ctx.fill();

      // Поднимаем тело в экранной высоте (с учётом поворота контекста drawFighter на e.angle!)
      // Смещаем вверх в локальной оси + масштаб по формуле из ТЗ: 1 + z * 0.0045
      const ang = e.angle || 0;
      ctx.translate(-Math.sin(ang) * jumpZ, -Math.cos(ang) * jumpZ);
      const airScale = 1 + jumpZ * 0.0045;
      ctx.scale(airScale, airScale);

      // Вытянутый огненный шлейф дыма и искр от бочки за спиной (ракета-камикадзе!)
      const flameLen = 28 + Math.sin(t * 48) * 7 + jumpZ * 0.14;
      // Клубы дыма за спиной
      for (let i = 0; i < 4; i++) {
        const ph = (t * 4.2 + i * 0.25) % 1;
        const sx = -18 - ph * (flameLen + 14);
        const sy = Math.sin(t * 16 + i * 2.3) * (3 + ph * 6);
        ctx.fillStyle = `rgba(74, 62, 58, ${((1 - ph) * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5 + ph * 7.5, 0, TAU);
        ctx.fill();
      }
      // Внешний алый факел
      const jetG = ctx.createLinearGradient(-15, 0, -15 - flameLen, 0);
      jetG.addColorStop(0, 'rgba(255, 245, 180, 0.96)');
      jetG.addColorStop(0.35, 'rgba(255, 118, 32, 0.88)');
      jetG.addColorStop(0.75, 'rgba(220, 38, 38, 0.56)');
      jetG.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = jetG;
      ctx.beginPath();
      ctx.moveTo(-14, -7.5);
      ctx.quadraticCurveTo(-18 - flameLen * 0.55, -10.5, -15 - flameLen, 0);
      ctx.quadraticCurveTo(-18 - flameLen * 0.55, 10.5, -14, 7.5);
      ctx.closePath();
      ctx.fill();

      // Яркое бело-жёлтое ядро реактивной струи
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.moveTo(-14, -3.8);
      ctx.lineTo(-15 - flameLen * 0.46, 0);
      ctx.lineTo(-14, 3.8);
      ctx.closePath();
      ctx.fill();
    }

    // --- ИНДИКАТОР ЗАРЯДКИ ЛИПУЧКИ ПРИ УДЕРЖАНИИ ПКМ ---
    if (isHoldingSticky) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 159, 67, 0.35)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = holdFrac > 0.78 ? '#ffe066' : '#ff8c3a';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(0, 0, 22, -PI * 0.5, -PI * 0.5 + TAU * holdFrac);
      ctx.stroke();
      ctx.restore();
    }

    // --- 1. РАЗВЕВАЮЩИЙСЯ ПРОКОПЧЁННЫЙ ПЛАЩ САПЁРА ---
    const capeWave1 = Math.sin(t * 7.5 + bob) * 2.4;
    const capeWave2 = Math.cos(t * 6.2) * 2.0;
    // Багровая подкладка
    ctx.fillStyle = '#471212';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.quadraticCurveTo(-16, -15, -22 + capeWave1 * 0.5, -9 + capeWave2 * 0.4);
    ctx.lineTo(-24 - (isJumping ? 5 : 0), 0 + capeWave1 * 0.6);
    ctx.lineTo(-22 + capeWave2 * 0.5, 9 - capeWave1 * 0.4);
    ctx.quadraticCurveTo(-16, 15, -4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Внешнее кожаное полотно плаща
    const cloakG = ctx.createLinearGradient(-22, 0, 4, 0);
    cloakG.addColorStop(0, '#180d0a');
    cloakG.addColorStop(0.55, '#331d16');
    cloakG.addColorStop(1, '#47281e');
    ctx.fillStyle = cloakG;
    ctx.beginPath();
    ctx.moveTo(-2, -13);
    ctx.quadraticCurveTo(-14, -13.5, -19 + capeWave1 * 0.4, -7.5);
    ctx.lineTo(-21, 0 + capeWave1 * 0.45);
    ctx.lineTo(-19 + capeWave2 * 0.4, 7.5);
    ctx.quadraticCurveTo(-14, 13.5, -2, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // --- 2. ОГРОМНАЯ ПОРОХОВАЯ БОЧКА ЗА СПИНОЙ С ОБРУЧАМИ И ЖИВЫМ ФИТИЛЁМ ---
    const barrelG = ctx.createLinearGradient(-19, -11, -7, 11);
    barrelG.addColorStop(0, '#361a0f');
    barrelG.addColorStop(0.45, '#7a4124');
    barrelG.addColorStop(1, '#2a130b');
    ctx.fillStyle = barrelG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    drawRoundRect(ctx, -19.5, -11.5, 12.5, 23, 4.5);
    ctx.fill();
    ctx.stroke();

    // Деревянные линии клёпок
    ctx.strokeStyle = 'rgba(20, 9, 5, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-15.5, -11);
    ctx.lineTo(-15.5, 11);
    ctx.moveTo(-11.2, -11);
    ctx.lineTo(-11.2, 11);
    ctx.stroke();

    // 2 железных обруча с заклёпками
    ctx.strokeStyle = '#9e9288';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-19.5, -5.2);
    ctx.lineTo(-7, -5.2);
    ctx.moveTo(-19.5, 5.2);
    ctx.lineTo(-7, 5.2);
    ctx.stroke();
    ctx.fillStyle = '#e7dfd8';
    ctx.beginPath();
    ctx.arc(-13.2, -5.2, 1.0, 0, TAU);
    ctx.arc(-13.2, 5.2, 1.0, 0, TAU);
    ctx.fill();

    // Красная метка опасности на бочке
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(-13.2, 0, 2.5, 0, TAU);
    ctx.fill();

    // Живой шипящий фитиль, торчащий сзади-сбоку из бочки + искры!
    const fWave = Math.sin(t * 14) * 2.2;
    const fTipX = -23.5 + fWave * 0.4;
    const fTipY = -12.5 + fWave;
    ctx.strokeStyle = '#d4b48a';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -9);
    ctx.quadraticCurveTo(-21, -11, fTipX, fTipY);
    ctx.stroke();

    const fPulse = 0.7 + 0.3 * Math.sin(t * 32);
    drawGlow(
      ctx,
      fTipX,
      fTipY,
      8.5 * fPulse,
      'rgba(255, 248, 190, 0.92)',
      'rgba(255, 102, 32, 0.45)',
      'rgba(0, 0, 0, 0)'
    );
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(fTipX, fTipY, 2.1 * fPulse, 0, TAU);
    ctx.fill();
    // 2 мелкие живые искры от фитиля
    for (let k = 0; k < 2; k++) {
      const sp = (t * 3.4 + k * 0.5) % 1;
      const sx = fTipX - sp * (6 + k * 3);
      const sy = fTipY + Math.sin(t * 18 + k * 3) * 4 * sp;
      ctx.fillStyle = `rgba(255, 152, 48, ${(1 - sp).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.25 * (1 - sp * 0.5), 0, TAU);
      ctx.fill();
    }

    // --- 3. ПЛЕЧИ, МЕДНЫЕ НАПЛЕЧНИКИ И ПАТРОНТАШ ---
    const torsoG = ctx.createRadialGradient(2, 0, 2, 0, 0, 14);
    torsoG.addColorStop(0, '#5e3828');
    torsoG.addColorStop(0.65, '#3b2219');
    torsoG.addColorStop(1, '#1d100c');
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12.2, 14.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Медные наплечники с заклёпками
    for (const side of [-1, 1]) {
      const pg = ctx.createRadialGradient(-1, side * 10.5, 1, 0, side * 11.2, 7);
      pg.addColorStop(0, '#f0b162');
      pg.addColorStop(0.55, '#965024');
      pg.addColorStop(1, '#2b140a');
      ctx.fillStyle = pg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0.5, side * 11.4, 6.8, 5.2, side * 0.2, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(-2, side * 12.2, 1.0, 0, TAU);
      ctx.arc(3, side * 12.2, 1.0, 0, TAU);
      ctx.fill();
    }

    // Красные гранаты на грудной перевязи
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(6.5, -5.5, 2.5, 0, TAU);
    ctx.arc(7.8, 0.2, 2.5, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // --- 4. РУЧНАЯ ЧУГУННАЯ МОРТИРА В ПРАВОЙ РУКЕ (ОТДАЧА, ЗАРЯДКА, РАКЕТА R) ---
    ctx.save();
    ctx.translate(7.5 - recoil, 8.2 + bob * 0.35);
    if (isUltCast) {
      // Вскидываем ракетницу-мортиру при запуске «Кровавой Бомбардировки»
      ctx.rotate(-0.28);
    }

    // Деревянный приклад/рукоять
    ctx.fillStyle = '#5c311b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.fillRect(-5, -3.2, 7, 6.4);
    ctx.strokeRect(-5, -3.2, 7, 6.4);

    // Чугунный ствол с раструбом
    const gunG = ctx.createLinearGradient(0, -5.5, 0, 5.5);
    gunG.addColorStop(0, '#1e1a19');
    gunG.addColorStop(0.42, '#4e4744');
    gunG.addColorStop(1, '#141110');
    ctx.fillStyle = gunG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -4.0);
    ctx.lineTo(14.5, -5.2);
    ctx.lineTo(18.5, -6.5);
    ctx.lineTo(18.5, 6.5);
    ctx.lineTo(14.5, 5.2);
    ctx.lineTo(0, 4.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Медные стяжные кольца на мортире
    ctx.fillStyle = '#bd7236';
    ctx.fillRect(4.5, -4.4, 2.4, 8.8);
    ctx.fillRect(12.2, -5.2, 2.5, 10.4);

    // Тлеющий жар дула / вспышка отдачи / зарядка липучки / сигнальная ракета R
    const glow = 0.55 + 0.45 * Math.sin(t * 12);
    if (isUltCast) {
      drawGlow(
        ctx,
        19,
        0,
        22 + Math.sin(t * 42) * 5,
        'rgba(255, 240, 200, 0.96)',
        'rgba(255, 42, 68, 0.65)',
        'rgba(220, 38, 38, 0)'
      );
      // Столб алой сигнальной ракеты
      ctx.strokeStyle = '#ff3344';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(36 + Math.sin(t * 36) * 5, 0);
      ctx.stroke();
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(32, 0);
      ctx.stroke();
    } else if (muzzleFlash > 0.05) {
      drawGlow(
        ctx,
        19,
        0,
        15 * muzzleFlash,
        'rgba(255, 250, 200, 0.95)',
        'rgba(255, 110, 36, 0.55)',
        'rgba(0, 0, 0, 0)'
      );
    } else {
      drawGlow(
        ctx,
        18,
        0,
        6.8 + glow * 2.5,
        `rgba(255, 186, 76, ${(0.55 + glow * 0.35).toFixed(3)})`,
        'rgba(255, 80, 28, 0.25)',
        'rgba(0, 0, 0, 0)'
      );
    }
    ctx.restore();

    // --- 5. ЛЕВАЯ РУКА: ПЕРЧАТКА САПЁРА И БОМБА/ЛИПУЧКА ---
    ctx.save();
    ctx.translate(6.5, -10.5 - bob * 0.3);
    ctx.fillStyle = '#241410';
    ctx.strokeStyle = '#b46938';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 4.8, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // В левой руке — красная бомба или заряжающаяся зубастая липучка!
    if (isHoldingSticky) {
      const sGlow = 0.6 + 0.4 * Math.sin(t * 28);
      drawGlow(
        ctx,
        3.5,
        -1.5,
        10 + holdFrac * 6,
        `rgba(255, 224, 102, ${(0.5 + holdFrac * 0.45).toFixed(3)})`,
        'rgba(255, 118, 36, 0.35)',
        'rgba(0, 0, 0, 0)'
      );
      ctx.fillStyle = '#3b1d14';
      ctx.strokeStyle = sGlow > 0.5 ? '#ffe066' : '#ff6b2b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(3.5, -1.5, 4.4 + holdFrac * 1.4, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(3.2, -1.2, 3.6, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(2.4, -2.0, 1.0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // --- 6. ГОЛОВА В КОЖАНОМ ШЛЕМЕ САПЁРА С ПОДНЯТЫМИ МЕДНЫМИ ГОГГЛАМИ ---
    const headG = ctx.createRadialGradient(0, -2, 1.5, 2, 0, 9.5);
    headG.addColorStop(0, '#4f3327');
    headG.addColorStop(0.6, '#281712');
    headG.addColorStop(1, '#110907');
    ctx.fillStyle = headG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(2, 0, 8.6, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Прошитый шов кожаного шлема
    ctx.strokeStyle = '#6e4028';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(7, 0);
    ctx.stroke();

    // Ремешок гогглов по бокам шлема
    ctx.strokeStyle = '#3b2114';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(2, 0, 8.3, 1.2, TAU - 1.2);
    ctx.stroke();

    // Поднятые медные гогглы на лбу с оранжево-красными линзами и белыми бликами!
    for (const ly of [-3.3, 3.3]) {
      // Медная оправа
      ctx.fillStyle = '#c88738';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(7.2, ly, 2.7, 3.2, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Огненная линза
      ctx.fillStyle = '#ff4b2b';
      ctx.beginPath();
      ctx.ellipse(7.6, ly, 1.8, 2.2, 0, 0, TAU);
      ctx.fill();

      // Яркий янтарно-белый блик на линзе
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(8.1, ly - 0.6, 0.9, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // ============================================================================
  // 3. ЛКМ «ПОРОХОВАЯ БОМБА» — ВРАЩАЮЩАЯСЯ ЧУГУННАЯ БОМБА ПО ДУГЕ С ФИТИЛЁМ
  // ============================================================================
  function drawProjectile(ctx, pr, gameTime) {
    if (!pr || pr.kind !== 'waxidd_bomb') return false;
    const t = gameTime || 0;
    const r = pr.radius || 9;

    // Небольшая визуальная дуга полёта (подпрыгивание по высоте)
    const maxL = pr.maxLife || 0.72;
    const frac = clamp(1 - (pr.life || 0) / Math.max(0.05, maxL), 0, 1);
    const arc = Math.sin(frac * PI) * 14;
    const airScale = 1 + arc * 0.022;

    ctx.save();

    // 1) Контактная тень на земле позади/под бомбой
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-arc * 0.35, arc * 0.28, r * 0.92, r * 0.62, 0, 0, TAU);
    ctx.fill();

    // 2) Огненный шлейф дыма и искр позади бомбы
    for (let i = 1; i <= 4; i++) {
      const k = i / 4;
      ctx.fillStyle = `rgba(92, 76, 68, ${((1 - k) * 0.36).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(-r - i * 5.5, Math.sin(t * 22 + i * 1.7) * 2.5, 3.2 + i * 1.4, 0, TAU);
      ctx.fill();
    }
    const trailG = ctx.createLinearGradient(0, 0, -24, 0);
    trailG.addColorStop(0, 'rgba(255, 168, 56, 0.72)');
    trailG.addColorStop(0.55, 'rgba(255, 86, 28, 0.32)');
    trailG.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = trailG;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-24, 0);
    ctx.lineTo(0, r * 0.55);
    ctx.closePath();
    ctx.fill();

    // 3) Сама вращающаяся чугунная бомба с красной полосой и фитилём
    ctx.scale(airScale, airScale);
    ctx.save();
    ctx.rotate(t * 12);

    const bombG = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1.5, 0, 0, r);
    bombG.addColorStop(0, '#57504d');
    bombG.addColorStop(0.5, '#262120');
    bombG.addColorStop(1, '#0e0b0a');
    ctx.fillStyle = bombG;
    ctx.strokeStyle = '#ff6b2b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Красная опознавательная полоса вокруг корпуса бомбы
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.86, 0);
    ctx.lineTo(r * 0.86, 0);
    ctx.stroke();

    // Металлический блик
    ctx.fillStyle = 'rgba(255, 240, 220, 0.55)';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.35, r * 0.22, 0, TAU);
    ctx.fill();

    // Колпачок и горящий фитиль
    ctx.fillStyle = '#b46938';
    ctx.fillRect(-2.4, -r - 2.2, 4.8, 3.0);
    ctx.strokeStyle = '#d4b48a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -r - 2);
    ctx.quadraticCurveTo(-4, -r - 6, -6, -r - 4);
    ctx.stroke();

    const pulse = 0.7 + 0.3 * Math.sin(t * 36);
    drawGlow(
      ctx,
      -6,
      -r - 4,
      8.5 * pulse,
      'rgba(255, 250, 190, 0.95)',
      'rgba(255, 108, 32, 0.5)',
      'rgba(0, 0, 0, 0)'
    );
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(-6, -r - 4, 2.4 * pulse, 0, TAU);
    ctx.fill();

    ctx.restore();
    ctx.restore();
    return true;
  }

  // ============================================================================
  // 4. МИРОВЫЕ ЭФФЕКТЫ НА ЗЕМЛЕ: МИНЫ, ПРИЦЕЛЫ УЛЬТЫ R, «ПОСЛЕДНИЙ САЛЮТ»
  // ============================================================================
  function drawWorldEffects(ctx, gameTime) {
    const t = gameTime || 0;

    // --- 4.1. НЕВИДИМЫЕ МИНЫ (СТРОГО СОХРАНЯЕМ isMineVisibleToLocalViewer!) ---
    if (typeof waxiddMines !== 'undefined' && Array.isArray(waxiddMines)) {
      for (let i = 0; i < waxiddMines.length; i++) {
        const m = waxiddMines[i];
        if (!isMineVisibleToLocalViewer(m)) continue;

        ctx.save();
        ctx.translate(m.x, m.y);
        const blastR = m.radius || 88;
        const trigR = m.triggerRadius || 64;

        if (m.triggered) {
          // ТРИГГЕРНУТАЯ МИНА — ВИДЯТ ВСЕ! ПРОБИРАЮЩАЯ ТРЕВОЖНАЯ КРАСНАЯ ЗОНА!
          const prog = clamp(1 - (m.triggerTimer || 0) / 0.45, 0, 1);
          const pulse = 0.5 + 0.5 * Math.sin(t * 44);

          // Насыщенное багровое заполнение зоны взрыва
          const zoneG = ctx.createRadialGradient(0, 0, 8, 0, 0, blastR);
          zoneG.addColorStop(0, `rgba(255, 62, 42, ${(0.34 + prog * 0.28).toFixed(3)})`);
          zoneG.addColorStop(0.65, `rgba(220, 28, 38, ${(0.20 + prog * 0.20 + pulse * 0.06).toFixed(3)})`);
          zoneG.addColorStop(1, `rgba(127, 29, 29, ${(0.12 + prog * 0.16).toFixed(3)})`);
          ctx.fillStyle = zoneG;
          ctx.beginPath();
          ctx.arc(0, 0, blastR, 0, TAU);
          ctx.fill();

          // Внешняя пульсирующая граница опасности
          ctx.strokeStyle = `rgba(255, 76, 60, ${(0.82 + pulse * 0.18).toFixed(3)})`;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, blastR, 0, TAU);
          ctx.stroke();

          // Вращающиеся предупреждающие сегменты по краю зоны
          ctx.save();
          ctx.rotate(t * 4.5);
          ctx.strokeStyle = 'rgba(255, 224, 130, 0.85)';
          ctx.lineWidth = 3.2;
          for (let s = 0; s < 6; s++) {
            const a0 = (s / 6) * TAU;
            ctx.beginPath();
            ctx.arc(0, 0, blastR - 4, a0, a0 + 0.42);
            ctx.stroke();
          }
          ctx.restore();

          // Сходящееся кольцо таймера (сужается к центру) + расширяющееся ядро
          const shrinkR = Math.max(8, blastR * (1 - prog));
          ctx.strokeStyle = 'rgba(255, 236, 150, 0.96)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, shrinkR, 0, TAU);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 118, 42, ${(0.65 + prog * 0.35).toFixed(3)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(10, blastR * prog), 0, TAU);
          ctx.stroke();

          // Тень подпрыгнувшей мины
          const hop = Math.sin(prog * PI) * 14;
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.beginPath();
          ctx.ellipse(0, 3, 10, 6.5, 0, 0, TAU);
          ctx.fill();

          // Сама подпрыгивающая алая шипастая мина + треск искр!
          ctx.translate(0, -hop);
          drawGlow(
            ctx,
            0,
            0,
            24 + pulse * 8,
            'rgba(255, 240, 170, 0.85)',
            'rgba(255, 48, 48, 0.5)',
            'rgba(0, 0, 0, 0)'
          );

          // 6 шипов-датчиков
          ctx.strokeStyle = '#ff6b57';
          ctx.lineWidth = 2.4;
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU + t * 8;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
            ctx.lineTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5);
            ctx.stroke();
          }

          // Корпус мины
          ctx.fillStyle = '#3b0c0c';
          ctx.strokeStyle = '#ff3b30';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 10.5, 0, TAU);
          ctx.fill();
          ctx.stroke();

          // Бешеная вспышка детонатора в центре
          ctx.fillStyle = pulse > 0.5 ? '#fffbeb' : '#ff2a2a';
          ctx.beginPath();
          ctx.arc(0, 0, 5.0, 0, TAU);
          ctx.fill();

          // Треск искр вокруг активированной мины
          for (let k = 0; k < 5; k++) {
            const sp = (t * 6 + k * 0.2) % 1;
            const sa = k * 1.3 + t * 9;
            ctx.fillStyle = k % 2 === 0 ? '#fde047' : '#ff5924';
            ctx.beginPath();
            ctx.arc(Math.cos(sa) * (10 + sp * 14), Math.sin(sa) * (10 + sp * 14), 1.8 * (1 - sp * 0.5), 0, TAU);
            ctx.fill();
          }
        } else {
          // СВОЯ / СОЮЗНАЯ НЕ-ТРИГГЕРНУТАЯ МИНА (СТИЛЬНЫЙ ПОЛУПРОЗРАЧНЫЙ КОНТУР)
          const slowPulse = 0.5 + 0.5 * Math.sin(t * 3.4 + (m.x + m.y) * 0.02);
          ctx.globalAlpha = m.armed ? 0.56 + slowPulse * 0.14 : 0.34;

          // Медленно вращающийся пунктирный контур зоны срабатывания
          ctx.save();
          ctx.rotate(t * 0.35);
          ctx.strokeStyle = m.armed ? 'rgba(255, 128, 56, 0.85)' : 'rgba(148, 163, 184, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, trigR, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Пока мина взводится (!m.armed) — дуга прогресса взведения
          if (!m.armed) {
            const armFrac = clamp(1 - (m.armTimer || 0) / 0.8, 0, 1);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(0, 0, 14, -PI * 0.5, -PI * 0.5 + TAU * armFrac);
            ctx.stroke();
          }

          // 6 коротких металлических шипов-датчиков
          ctx.strokeStyle = m.armed ? '#8c4b24' : '#64748b';
          ctx.lineWidth = 2.0;
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7);
            ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
            ctx.stroke();
          }

          // Тёмно-металлический корпус шипастой мины
          const mg = ctx.createRadialGradient(-2, -2, 1, 0, 0, 9.5);
          mg.addColorStop(0, '#473a36');
          mg.addColorStop(1, '#1a1210');
          ctx.fillStyle = mg;
          ctx.strokeStyle = m.armed ? '#ff7b3a' : '#94a3b8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, 9.2, 0, TAU);
          ctx.fill();
          ctx.stroke();

          // Тлеющий огонёк-индикатор в центре
          if (m.armed) {
            drawGlow(
              ctx,
              0,
              0,
              9 + slowPulse * 4,
              'rgba(255, 118, 42, 0.85)',
              'rgba(220, 38, 38, 0.3)',
              'rgba(0, 0, 0, 0)'
            );
            ctx.fillStyle = slowPulse > 0.5 ? '#fde047' : '#ff4524';
            ctx.beginPath();
            ctx.arc(0, 0, 3.0, 0, TAU);
            ctx.fill();
          } else {
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(0, 0, 2.5, 0, TAU);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    // --- 4.2. ЗЛОВЕЩИЕ БАГРОВЫЕ ПРИЦЕЛЫ-КРУГИ УЛЬТЫ R «КРОВАВАЯ БОМБАРДИРОВКА» ---
    if (typeof waxiddBarrages !== 'undefined' && Array.isArray(waxiddBarrages)) {
      for (let i = 0; i < waxiddBarrages.length; i++) {
        const b = waxiddBarrages[i];
        if (!b || b.delay > 0.35) continue;

        const rad = b.radius || 82;
        const fallFrac = b.delay > 0 ? 0 : clamp(1 - (b.z || 0) / 360, 0, 1);
        const appearAlpha = b.delay > 0 ? clamp(1 - b.delay / 0.35, 0.15, 1) : 1;

        ctx.save();
        ctx.translate(b.targetX, b.targetY);
        ctx.globalAlpha = appearAlpha;

        // Багровое заполнение зоны бомбардировки
        const bg = ctx.createRadialGradient(0, 0, 6, 0, 0, rad);
        bg.addColorStop(0, `rgba(220, 24, 48, ${(0.24 + fallFrac * 0.28).toFixed(3)})`);
        bg.addColorStop(0.7, `rgba(159, 18, 57, ${(0.14 + fallFrac * 0.18).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(69, 10, 10, 0.06)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, TAU);
        ctx.fill();

        // Внешний пунктирный багровый круг
        ctx.save();
        ctx.rotate(t * 2.2 + i);
        ctx.strokeStyle = `rgba(255, 62, 82, ${(0.62 + fallFrac * 0.38).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // 4 тактические засечки прицела по сторонам света
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 2.2;
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TAU;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (rad - 12), Math.sin(a) * (rad - 12));
          ctx.lineTo(Math.cos(a) * (rad + 4), Math.sin(a) * (rad + 4));
          ctx.stroke();
        }
        ctx.restore();

        // Сужающееся внутреннее кольцо (чем ближе бомба, тем уже кольцо!)
        const innerR = Math.max(8, rad * (1 - fallFrac));
        ctx.strokeStyle = `rgba(255, 196, 120, ${(0.55 + fallFrac * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, innerR, 0, TAU);
        ctx.stroke();

        // Тень-прицел бомбы в центре (чем ближе к земле, тем темнее и концентрированнее!)
        const shR = 26 - fallFrac * 13;
        ctx.fillStyle = `rgba(18, 4, 8, ${(0.18 + fallFrac * 0.56).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 2, shR, shR * 0.65, 0, 0, TAU);
        ctx.fill();

        ctx.restore();
      }
    }

    // --- 4.3. «ПОСЛЕДНИЙ САЛЮТ» — ПУЛЬСИРУЮЩАЯ ПРЕДВЗРЫВНАЯ ВОЛНА ---
    if (typeof waxiddSalutes !== 'undefined' && Array.isArray(waxiddSalutes)) {
      for (let i = 0; i < waxiddSalutes.length; i++) {
        const sal = waxiddSalutes[i];
        const rad = sal.radius || 130;
        const prog = clamp(1 - (sal.timer || 0) / Math.max(0.05, sal.maxTimer || 0.6), 0, 1);
        const pulse = 0.5 + 0.5 * Math.sin(t * 42);

        ctx.save();
        ctx.translate(sal.x, sal.y);

        // Горящая багрово-оранжевая зона детонации
        const sg = ctx.createRadialGradient(0, 0, 12, 0, 0, rad);
        sg.addColorStop(0, `rgba(255, 224, 110, ${(0.28 + prog * 0.34).toFixed(3)})`);
        sg.addColorStop(0.55, `rgba(255, 76, 32, ${(0.20 + prog * 0.28 + pulse * 0.08).toFixed(3)})`);
        sg.addColorStop(1, `rgba(185, 28, 28, ${(0.12 + prog * 0.18).toFixed(3)})`);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, TAU);
        ctx.fill();

        // Внешний контур и вращающиеся сегменты паники
        ctx.strokeStyle = `rgba(255, 92, 42, ${(0.8 + pulse * 0.2).toFixed(3)})`;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, TAU);
        ctx.stroke();

        ctx.save();
        ctx.rotate(-t * 5.2);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5;
        for (let s = 0; s < 8; s++) {
          const a0 = (s / 8) * TAU;
          ctx.beginPath();
          ctx.arc(0, 0, rad - 5, a0, a0 + 0.32);
          ctx.stroke();
        }
        ctx.restore();

        // Надвигающееся красное/золотое кольцо детонации
        ctx.strokeStyle = '#fff3b0';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(12, rad * prog), 0, TAU);
        ctx.stroke();

        // Встречное сжимающееся кольцо
        ctx.strokeStyle = 'rgba(255, 42, 42, 0.9)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(10, rad * (1 - prog * 0.88)), 0, TAU);
        ctx.stroke();

        // Радиальные лучи-трещины жара от тела
        ctx.strokeStyle = `rgba(255, 196, 86, ${(0.4 + prog * 0.5).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        for (let rIdx = 0; rIdx < 8; rIdx++) {
          const ra = (rIdx / 8) * TAU + 0.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ra) * 16, Math.sin(ra) * 16);
          ctx.lineTo(Math.cos(ra) * (24 + rad * prog * 0.72), Math.sin(ra) * (24 + rad * prog * 0.72));
          ctx.stroke();
        }

        ctx.restore();
      }
    }
  }

  // ============================================================================
  // 5. ПЕРЕДНИЕ ЭФФЕКТЫ (ПОВЕРХ БОЙЦОВ): ЛИПУЧКИ И ПАДАЮЩИЕ КРАСНЫЕ ШИПАСТЫЕ БОМБЫ
  // ============================================================================
  function drawOverlayEffects(ctx, gameTime) {
    const t = gameTime || 0;

    // --- 5.1. ЗУБАСТЫЕ АЛХИМИЧЕСКИЕ БОМБЫ-ЛИПУЧКИ ---
    if (typeof waxiddStickies !== 'undefined' && Array.isArray(waxiddStickies)) {
      for (let i = 0; i < waxiddStickies.length; i++) {
        const st = waxiddStickies[i];
        if (!st) continue;

        ctx.save();
        ctx.translate(st.x, st.y);

        const maxFuse = st.stuck ? 1.25 : 1.1;
        const prog = st.stuck || st.landed ? clamp(1 - (st.fuseTimer || 0) / maxFuse, 0, 1) : 0;
        const blinkFreq = 18 + prog * 34;
        const blink = 0.5 + 0.5 * Math.sin(t * blinkFreq);

        if (st.stuck || st.landed) {
          const rad = st.radius || 92;

          // Зона взрыва липучки с нарастающим кольцом таймера
          ctx.strokeStyle = `rgba(255, 148, 56, ${(0.38 + prog * 0.44).toFixed(3)})`;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);

          // Нарастающее кольцо до детонации
          ctx.strokeStyle = `rgba(255, 224, 102, ${(0.5 + prog * 0.45).toFixed(3)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(10, rad * prog), 0, TAU);
          ctx.stroke();

          // Если прилипла к врагу — липкие нити и кольцо замедления -35% вокруг жертвы!
          if (st.stuck) {
            ctx.strokeStyle = `rgba(255, 174, 66, ${(0.55 + blink * 0.35).toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, 22 + Math.sin(t * 10) * 2, 0, TAU);
            ctx.stroke();

            // Тонкие липкие янтарные нити, стягивающие жертву
            ctx.strokeStyle = 'rgba(255, 140, 42, 0.72)';
            ctx.lineWidth = 1.5;
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * TAU + t * 1.4;
              ctx.beginPath();
              ctx.moveTo(0, -6);
              ctx.quadraticCurveTo(Math.cos(a + 0.35) * 14, Math.sin(a + 0.35) * 14, Math.cos(a) * 21, Math.sin(a) * 21);
              ctx.stroke();
            }
          }
        } else {
          // В полёте — яркий янтарный шлейф позади
          const ang = Math.atan2(st.vy || 0, st.vx || 1);
          ctx.save();
          ctx.rotate(ang);
          const flG = ctx.createLinearGradient(0, 0, -24, 0);
          flG.addColorStop(0, 'rgba(255, 174, 66, 0.85)');
          flG.addColorStop(1, 'rgba(255, 92, 32, 0)');
          ctx.fillStyle = flG;
          ctx.beginPath();
          ctx.moveTo(0, -5);
          ctx.lineTo(-24, 0);
          ctx.lineTo(0, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Корпус зубастой алхимической бомбы-липучки
        ctx.save();
        ctx.translate(0, -6);
        const rot = st.stuck || st.landed ? 0 : t * 14;
        ctx.rotate(rot);

        // 6 зацепов-зубцов по периметру
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a - 0.25) * 6.5, Math.sin(a - 0.25) * 6.5);
          ctx.lineTo(Math.cos(a) * 11.8, Math.sin(a) * 11.8);
          ctx.lineTo(Math.cos(a + 0.25) * 6.5, Math.sin(a + 0.25) * 6.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Тёмный металлический корпус
        ctx.fillStyle = '#2c1710';
        ctx.strokeStyle = '#ff9f43';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(0, 0, 8.2, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Пульсирующий красный кристалл-детонатор в центре
        drawGlow(
          ctx,
          0,
          0,
          10 + blink * 5,
          'rgba(255, 236, 150, 0.85)',
          'rgba(255, 59, 48, 0.45)',
          'rgba(0, 0, 0, 0)'
        );
        ctx.fillStyle = blink > 0.5 ? '#ff2a2a' : '#ffe066';
        ctx.beginPath();
        ctx.moveTo(0, -4.4);
        ctx.lineTo(3.6, 0);
        ctx.lineTo(0, 4.4);
        ctx.lineTo(-3.6, 0);
        ctx.closePath();
        ctx.fill();

        // Шипящий фитиль сверху липучки
        ctx.strokeStyle = '#e5c69b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(3, -7);
        ctx.quadraticCurveTo(8, -12, 10, -9);
        ctx.stroke();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(10, -9, 2.2 * (0.7 + blink * 0.4), 0, TAU);
        ctx.fill();

        ctx.restore();
        ctx.restore();
      }
    }

    // --- 5.2. ПАДАЮЩИЕ КРАСНЫЕ ШИПАСТЫЕ БОМБЫ УЛЬТЫ R (МАКСИМАЛЬНО ЖИРНО!) ---
    if (typeof waxiddBarrages !== 'undefined' && Array.isArray(waxiddBarrages)) {
      for (let i = 0; i < waxiddBarrages.length; i++) {
        const b = waxiddBarrages[i];
        if (!b || b.delay > 0) continue;

        const z = b.z || 0;
        const fallFrac = clamp(1 - z / 360, 0, 1);
        const bScale = 1.15 - fallFrac * 0.12; // Чуть крупнее высоко в небе (перспектива сверху!)

        ctx.save();
        ctx.translate(b.targetX, b.targetY - z);
        ctx.scale(bScale, bScale);

        // 1) Закручивающийся алый огненно-дымовой хвост вверх по траектории падения
        const tailLen = 68 + fallFrac * 36;
        const tailG = ctx.createLinearGradient(0, -6, 0, -tailLen);
        tailG.addColorStop(0, 'rgba(255, 224, 130, 0.92)');
        tailG.addColorStop(0.28, 'rgba(255, 56, 68, 0.80)');
        tailG.addColorStop(0.68, 'rgba(159, 18, 57, 0.36)');
        tailG.addColorStop(1, 'rgba(69, 10, 10, 0)');
        ctx.fillStyle = tailG;
        ctx.beginPath();
        ctx.moveTo(-11, -4);
        ctx.quadraticCurveTo(-15 + Math.sin(t * 28 + i) * 5, -tailLen * 0.5, 0, -tailLen);
        ctx.quadraticCurveTo(15 + Math.cos(t * 26 + i) * 5, -tailLen * 0.5, 11, -4);
        ctx.closePath();
        ctx.fill();

        // Закрученная алая спираль дыма/пламени вдоль хвоста
        ctx.strokeStyle = 'rgba(255, 148, 96, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let s = 0; s <= 10; s++) {
          const sf = s / 10;
          const sx = Math.sin(sf * 7 + t * 26 + i * 2) * (10 * (1 - sf * 0.65));
          const sy = -10 - sf * (tailLen * 0.85);
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // 2) Белый полупрозрачный конус свиста воздуха / ударной волны вокруг носа бомбы
        ctx.strokeStyle = `rgba(255, 245, 245, ${(0.35 + fallFrac * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 4, 21, 0.25, PI - 0.25);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 220, 220, ${(0.22 + fallFrac * 0.3).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 7, 26, 0.38, PI - 0.38);
        ctx.stroke();

        // Ореол багрового жара вокруг бомбы
        drawGlow(
          ctx,
          0,
          0,
          28,
          'rgba(255, 86, 86, 0.52)',
          'rgba(220, 38, 38, 0.24)',
          'rgba(0, 0, 0, 0)'
        );

        // 3) 8 острых стальных шипов с градиентом (вращаются в падении!)
        const spin = t * 5.2 + i * 1.1;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU + spin;
          const x0 = Math.cos(a - 0.17) * 11.5;
          const y0 = Math.sin(a - 0.17) * 11.5;
          const x1 = Math.cos(a) * 22.5;
          const y1 = Math.sin(a) * 22.5;
          const x2 = Math.cos(a + 0.17) * 11.5;
          const y2 = Math.sin(a + 0.17) * 11.5;

          const spG = ctx.createLinearGradient(x0, y0, x1, y1);
          spG.addColorStop(0, '#450a0a');
          spG.addColorStop(0.55, '#b91c1c');
          spG.addColorStop(1, '#e2e8f0');
          ctx.fillStyle = spG;
          ctx.strokeStyle = '#240505';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // 4) Крупный багровый металлический корпус бомбы
        const bodyG = ctx.createRadialGradient(-4.5, -4.5, 2, 0, 0, 15);
        bodyG.addColorStop(0, '#ff6b78');
        bodyG.addColorStop(0.45, '#dc2626');
        bodyG.addColorStop(0.85, '#7f1d1d');
        bodyG.addColorStop(1, '#2b0608');
        ctx.fillStyle = bodyG;
        ctx.strokeStyle = '#240406';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 14.5, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // 5) Светящееся ядро-трещина в центре бомбы (раскалённая начинка рвётся наружу!)
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-7, -2);
        ctx.lineTo(-1, 1);
        ctx.lineTo(6, -4);
        ctx.moveTo(-1, 1);
        ctx.lineTo(3, 7);
        ctx.stroke();

        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(-1, 1, 3.0 + Math.sin(t * 38) * 0.7, 0, TAU);
        ctx.fill();

        // Металлический блик на корпусе
        ctx.fillStyle = 'rgba(255, 232, 232, 0.72)';
        ctx.beginPath();
        ctx.ellipse(-5.5, -5.5, 3.8, 2.4, -0.6, 0, TAU);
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
