// РЕНДЕР ФИНАЛЬНОГО БОССА: ЖЕЛЕЗНЫЙ КОЛОСС → ДЕМОН ПЕПЛА → КРАСНЫЙ ДЕМОН (5 ФОРМ) И ЧЁРТИКОВ (imp_caster, imp_blade)
// Чистый Canvas (без PNG и без ctx.shadowBlur), вид сверху, локальные координаты уже повёрнуты по e.angle (+X — вперёд).
// Только визуал: читает исключительно сериализуемые в коопе поля (colossusStage, colossusDualSwords,
// colossusIntangible, crossbowLoaded, crossbowLeftLoaded, crossbowRightLoaded, state, stateTimer,
// stateDuration, attackType, swingDir, hurtFlash, stepPhase, vx, vy, radius, angle, aiLabel).
(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#120e10';

  const COLOSSUS_ARCHES = {
    boss_knight: true,
    imp_caster: true,
    imp_blade: true
  };

  // =========================================================================
  // ПАЛИТРЫ ПО КОНЦЕПТ-ЛИСТУ (все 5 форм Колосса + Чёртик)
  // =========================================================================
  const PAL = {
    // Форма I: Железный Колосс (холодная тёмная готическая сталь)
    iron: {
      hi: '#9aa2ad',
      light: '#6f7682',
      mid: '#4a4f59',
      low: '#2e323a',
      deep: '#191b20',
      leather: '#4d382b',
      leatherDark: '#2c1f17'
    },
    // Форма II: Красный Колосс (обугленная броня + лавовые трещины)
    redCol: {
      hi: '#695c58',
      light: '#4d413e',
      mid: '#342a28',
      low: '#221a19',
      deep: '#140f0f',
      lavaCore: '#fff2a6',
      lavaMid: '#ff9e2c',
      lavaHot: '#e83a1c',
      lavaDeep: '#8c160c'
    },
    // Форма III: Демон Пепла (тёмно-багровый мускулистый демон + пепельная кость/железо)
    ashDemon: {
      skinHi: '#783c3c',
      skinMid: '#522528',
      skinLow: '#331518',
      skinDeep: '#1d0b0e',
      boneHi: '#6b6362',
      boneMid: '#484142',
      boneDeep: '#262122',
      hornBase: '#4a3530',
      hornTip: '#181112'
    },
    // Форма IV: Демон Парных Мечей (обсидиановый доспех + огненные щели)
    dualDemon: {
      obsHi: '#636873',
      obsMid: '#3a3d46',
      obsLow: '#23252c',
      obsDeep: '#131419',
      under: '#5e1a18',
      glowCore: '#ffe07d',
      glowMid: '#ff6e24',
      glowHot: '#c92418'
    },
    // Форма V: Красный Демон Пепла (раскалённый алый гигант)
    redDemon: {
      skinHi: '#e85832',
      skinMid: '#b5291d',
      skinLow: '#781614',
      skinDeep: '#420a0c',
      clawHi: '#4a3532',
      clawDeep: '#170d0e',
      lavaCore: '#fff7bd',
      lavaMid: '#ffae30',
      lavaHot: '#ff4a1c'
    },
    // Чёртик / Бес (imp_caster)
    imp: {
      skinHi: '#8a2c3a',
      skinMid: '#5c1a26',
      skinLow: '#380e17',
      skinDeep: '#1f070d',
      wingMem: '#3a101b',
      wingRib: '#220910',
      horn: '#291a1d',
      hornTip: '#140c0e',
      fireCore: '#fff0a8',
      fireMid: '#ff6e2b',
      fireEdge: '#d91e48'
    }
  };

  // Локальный визуальный таймер вспышки каста у Чёртика (синхронизируется через aiLabel)
  const impCastAnim = new Map();

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOut(t) {
    const k = 1 - clamp(t, 0, 1);
    return 1 - k * k;
  }

  function easeInOut(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) * 0.5;
  }

  // =========================================================================
  // МЯГКОЕ СВЕЧЕНИЕ БЕЗ ctx.shadowBlur И ОБЩИЕ ПРИМИТИВЫ
  // =========================================================================
  function drawSoftGlow(ctx, x, y, r, inner, mid, outer) {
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

  // Живая раскалённая трещина (двойной штрих: оранжевый жар + яркое ядро)
  function drawLavaCrack(ctx, pts, width, pulse) {
    if (!pts || pts.length < 2) return;
    const p = 0.72 + 0.28 * pulse;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = `rgba(255, 76, 24, ${(0.55 * p).toFixed(3)})`;
    ctx.lineWidth = width * 2.2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 190, 56, ${(0.88 * p).toFixed(3)})`;
    ctx.lineWidth = width;
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 246, 188, ${(0.82 * p).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.7, width * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  // Определение визуальной формы Колосса (1..5)
  function getColossusForm(e) {
    const st = Number(e.colossusStage) || 1;
    if (st >= 5) return 5;
    if (st === 4 && e.colossusDualSwords) return 4;
    if (st >= 3) return 3;
    if (st === 2) return 2;
    return 1;
  }

  // =========================================================================
  // ОРУЖИЕ КОЛОССА (МЕЧИ, ПЫЛАЮЩИЙ МЕЧ, ОБСИДИАНОВЫЕ МЕЧИ, АРБАЛЕТ)
  // =========================================================================

  // Двуручный меч (форма 1: сталь, форма 2: пылающий огненный, форма 3: тёмно-огненный зазубренный)
  function drawColossusGreatsword(ctx, form, s, hurt, t, isPowerGlow) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const len = form >= 2 ? 70 * s : 58 * s;
    const hw = form >= 2 ? 5.6 * s : 4.8 * s;
    const guardHalf = form >= 2 ? 12.5 * s : 11 * s;
    const pulse = 0.5 + 0.5 * Math.sin(t * 11);

    // 1. Аура пламени вдоль клинка для Формы II и Формы III (без shadowBlur!)
    if (form === 2 || form === 3) {
      const auraLen = len + 10 * s;
      const ag = ctx.createLinearGradient(0, 0, auraLen, 0);
      if (form === 2) {
        ag.addColorStop(0, 'rgba(255, 130, 32, 0.34)');
        ag.addColorStop(0.55, `rgba(255, 186, 48, ${(0.42 + pulse * 0.16).toFixed(3)})`);
        ag.addColorStop(1, 'rgba(255, 92, 24, 0)');
      } else {
        ag.addColorStop(0, 'rgba(215, 42, 28, 0.28)');
        ag.addColorStop(0.6, `rgba(255, 86, 36, ${(0.32 + pulse * 0.14).toFixed(3)})`);
        ag.addColorStop(1, 'rgba(180, 24, 38, 0)');
      }
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(2 * s, -hw * 1.9);
      ctx.quadraticCurveTo(len * 0.55, -hw * (2.3 + pulse * 0.35), auraLen, 0);
      ctx.quadraticCurveTo(len * 0.55, hw * (2.3 + pulse * 0.35), 2 * s, hw * 1.9);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Рукоять и гранёное навершие
    ctx.fillStyle = hurt ? '#ffffff' : form === 1 ? PAL.iron.leather : '#2a1816';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.rect(-15 * s, -2.2 * s, 14 * s, 4.4 * s);
    ctx.fill();
    ctx.stroke();

    // Обмотка рукояти
    ctx.strokeStyle = 'rgba(255, 220, 190, 0.22)';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 4; i++) {
      const gx = (-12.5 + i * 3.0) * s;
      ctx.beginPath();
      ctx.moveTo(gx, -2.0 * s);
      ctx.lineTo(gx + 1.4 * s, 2.0 * s);
      ctx.stroke();
    }

    // Навершие (ромб)
    ctx.fillStyle = hurt ? '#ffffff' : form === 2 ? '#c46a24' : form === 3 ? '#4f3a38' : PAL.iron.light;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-19.5 * s, 0);
    ctx.lineTo(-15.5 * s, -3.6 * s);
    ctx.lineTo(-12.5 * s, 0);
    ctx.lineTo(-15.5 * s, 3.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Клинок
    const blG = ctx.createLinearGradient(0, -hw, 0, hw);
    if (hurt) {
      blG.addColorStop(0, '#ffffff');
      blG.addColorStop(1, '#ffe4d6');
    } else if (form === 2) {
      blG.addColorStop(0, '#d94816');
      blG.addColorStop(0.28, '#ffb632');
      blG.addColorStop(0.5, '#fff8c7');
      blG.addColorStop(0.72, '#ff9824');
      blG.addColorStop(1, '#b82e12');
    } else if (form === 3) {
      blG.addColorStop(0, '#221c1e');
      blG.addColorStop(0.32, '#4a3d3f');
      blG.addColorStop(0.5, '#ff7b29');
      blG.addColorStop(0.68, '#382d2f');
      blG.addColorStop(1, '#181214');
    } else {
      blG.addColorStop(0, PAL.iron.low);
      blG.addColorStop(0.38, PAL.iron.hi);
      blG.addColorStop(0.52, '#d8dee8');
      blG.addColorStop(0.62, PAL.iron.mid);
      blG.addColorStop(1, PAL.iron.deep);
    }

    ctx.fillStyle = blG;
    ctx.strokeStyle = form === 2 ? '#7a1f0b' : INK;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(0, -hw * 0.92);
    // Характерные зазубрины-выступы у основания (рикоссо) как на концепт-листе
    ctx.lineTo(len * 0.16, -hw * 1.16);
    ctx.lineTo(len * 0.22, -hw * 0.86);
    ctx.lineTo(len * 0.78, -hw * 0.78);
    if (form === 3) {
      // Демоническая зазубрина ближе к острию
      ctx.lineTo(len * 0.84, -hw * 1.05);
    }
    ctx.lineTo(len + 10 * s, 0);
    if (form === 3) {
      ctx.lineTo(len * 0.84, hw * 1.05);
    }
    ctx.lineTo(len * 0.78, hw * 0.78);
    ctx.lineTo(len * 0.22, hw * 0.86);
    ctx.lineTo(len * 0.16, hw * 1.16);
    ctx.lineTo(0, hw * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Центральный дол / огненная жила
    if (form === 1) {
      ctx.strokeStyle = '#1f232a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(4 * s, 0);
      ctx.lineTo(len * 0.74, 0);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(235, 242, 250, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(5 * s, -0.9 * s);
      ctx.lineTo(len * 0.72, -0.9 * s);
      ctx.stroke();
    } else if (form === 2) {
      // Живые языки пламени по кромке меча (Форма II)
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.moveTo(5 * s, 0);
      ctx.lineTo(len * 0.92, 0);
      ctx.strokeStyle = '#fff9cc';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const fx = (12 + i * 15) * s;
        const side = i % 2 === 0 ? -1 : 1;
        const wob = Math.sin(t * 16 + i * 2.1) * 2.2 * s;
        const fH = (4.2 + (i === 2 ? 2.0 : 0) + pulse * 1.6) * s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 118, 28, 0.82)' : 'rgba(255, 204, 58, 0.82)';
        ctx.beginPath();
        ctx.moveTo(fx - 4 * s, side * hw * 0.72);
        ctx.quadraticCurveTo(fx + 2 * s, side * (hw + fH) + wob * 0.4, fx + 9 * s, side * hw * 0.65);
        ctx.closePath();
        ctx.fill();
      }
    } else if (form === 3) {
      // Раскалённая трещина внутри тёмного клинка + горящая кромка (Форма III)
      drawLavaCrack(
        ctx,
        [
          [5 * s, 0],
          [len * 0.28, -1.2 * s],
          [len * 0.54, 1.1 * s],
          [len * 0.82, -0.4 * s],
          [len * 0.96, 0]
        ],
        1.5,
        pulse
      );
    }

    // 4. Гарда (изогнутая готическая / раскалённая / костяно-железная)
    const gG = ctx.createLinearGradient(-3 * s, -guardHalf, 3 * s, guardHalf);
    if (hurt) {
      gG.addColorStop(0, '#ffffff');
      gG.addColorStop(1, '#ffffff');
    } else if (form === 2) {
      gG.addColorStop(0, '#782610');
      gG.addColorStop(0.5, '#e89532');
      gG.addColorStop(1, '#5e1a0a');
    } else if (form === 3) {
      gG.addColorStop(0, PAL.ashDemon.boneDeep);
      gG.addColorStop(0.5, PAL.ashDemon.boneHi);
      gG.addColorStop(1, PAL.ashDemon.boneDeep);
    } else {
      gG.addColorStop(0, PAL.iron.deep);
      gG.addColorStop(0.5, PAL.iron.hi);
      gG.addColorStop(1, PAL.iron.deep);
    }
    ctx.fillStyle = gG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2.5 * s, -guardHalf);
    ctx.quadraticCurveTo(4.2 * s, -guardHalf * 0.52, 3.2 * s, 0);
    ctx.quadraticCurveTo(4.2 * s, guardHalf * 0.52, -2.5 * s, guardHalf);
    ctx.lineTo(-4.8 * s, guardHalf * 0.72);
    ctx.quadraticCurveTo(-1.2 * s, 0, -4.8 * s, -guardHalf * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Центральный жар в гарде (Формы II–III)
    if (form >= 2 || isPowerGlow) {
      drawSoftGlow(ctx, 0, 0, 5.2 * s, 'rgba(255, 240, 160, 0.9)', 'rgba(255, 112, 28, 0.55)', 'rgba(255, 60, 16, 0)');
    }

    ctx.restore();
  }

  // Изогнутый огненно-обсидиановый меч Формы IV (side: -1 левый, +1 правый)
  function drawObsidianDualSword(ctx, side, s, hurt, t) {
    ctx.save();
    ctx.scale(1, side);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const len = 62 * s;
    const hw = 4.9 * s;
    const pulse = 0.5 + 0.5 * Math.sin(t * 13 + side);

    // Огненное сияние вдоль режущей кромки (+Y)
    const ag = ctx.createLinearGradient(0, 0, len + 8 * s, 0);
    ag.addColorStop(0, 'rgba(255, 86, 24, 0.18)');
    ag.addColorStop(0.6, `rgba(255, 138, 36, ${(0.34 + pulse * 0.16).toFixed(3)})`);
    ag.addColorStop(1, 'rgba(255, 64, 18, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(2 * s, -hw);
    ctx.quadraticCurveTo(len * 0.58, -hw * 1.5, len + 9 * s, -1.5 * s);
    ctx.quadraticCurveTo(len * 0.56, hw * 2.4, 2 * s, hw * 1.5);
    ctx.closePath();
    ctx.fill();

    // Рукоять и острое навершие
    ctx.fillStyle = hurt ? '#ffffff' : '#241c1d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.fillRect(-13 * s, -2.0 * s, 12 * s, 4.0 * s);
    ctx.strokeRect(-13 * s, -2.0 * s, 12 * s, 4.0 * s);

    ctx.fillStyle = hurt ? '#ffffff' : PAL.dualDemon.obsHi;
    ctx.beginPath();
    ctx.moveTo(-17 * s, 0);
    ctx.lineTo(-13 * s, -3.0 * s);
    ctx.lineTo(-11 * s, 0);
    ctx.lineTo(-13 * s, 3.0 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Обсидиановый клинок с зазубренным обухом (-Y) и пламенной дугой лезвия (+Y)
    const bG = ctx.createLinearGradient(0, -hw, 0, hw * 1.2);
    if (hurt) {
      bG.addColorStop(0, '#ffffff');
      bG.addColorStop(1, '#ffe0cc');
    } else {
      bG.addColorStop(0, PAL.dualDemon.obsDeep);
      bG.addColorStop(0.45, PAL.dualDemon.obsMid);
      bG.addColorStop(0.72, '#c7341a');
      bG.addColorStop(0.9, '#ff9d2e');
      bG.addColorStop(1, '#fff2ad');
    }

    ctx.fillStyle = bG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(0, -hw * 0.72);
    ctx.lineTo(len * 0.25, -hw * 1.15); // зубчик обуха 1
    ctx.lineTo(len * 0.34, -hw * 0.65);
    ctx.lineTo(len * 0.62, -hw * 1.02); // зубчик обуха 2
    ctx.lineTo(len * 0.72, -hw * 0.62);
    ctx.quadraticCurveTo(len * 0.92, -hw * 0.55, len + 8 * s, -2.2 * s); // хищное остриё
    ctx.quadraticCurveTo(len * 0.85, hw * 1.25, len * 0.45, hw * 1.05);
    ctx.quadraticCurveTo(len * 0.2, hw * 0.9, 0, hw * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Пылающая режущая кромка (+Y)
    if (!hurt) {
      ctx.strokeStyle = `rgba(255, 224, 118, ${(0.82 + pulse * 0.18).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(3 * s, hw * 0.65);
      ctx.quadraticCurveTo(len * 0.52, hw * 0.95, len + 5 * s, -1.6 * s);
      ctx.stroke();
    }

    // Шипастая гарда
    ctx.fillStyle = hurt ? '#ffffff' : PAL.dualDemon.obsHi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2 * s, -9.2 * s);
    ctx.lineTo(4.2 * s, -5.2 * s);
    ctx.lineTo(2.4 * s, 0);
    ctx.lineTo(5.0 * s, 6.2 * s);
    ctx.lineTo(-2.5 * s, 9.5 * s);
    ctx.lineTo(-4.0 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawSoftGlow(ctx, 0.5 * s, 0, 4.4 * s, 'rgba(255, 232, 140, 0.92)', 'rgba(255, 96, 26, 0.55)', 'rgba(255, 50, 12, 0)');
    ctx.restore();
  }

  // Тяжёлый ручной арбалет (Форма II — стальной с огненным болтом; Форма III — демонический)
  function drawHeavyCrossbow(ctx, s, loaded, isDemon, t, firing) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const pulse = 0.5 + 0.5 * Math.sin(t * 12);

    // Ложе арбалета
    ctx.fillStyle = isDemon ? '#361f24' : '#4a3224';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.rect(-10 * s, -2.3 * s, 21 * s, 4.6 * s);
    ctx.fill();
    ctx.stroke();

    // Металлическая направляющая
    ctx.fillStyle = isDemon ? '#5c4a4e' : '#7a7e86';
    ctx.fillRect(-4 * s, -1.2 * s, 16 * s, 2.4 * s);

    // Дуги арбалета (выгнутые)
    const bowPull = loaded ? -2.2 * s : 1.5 * s;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2 * s;
    ctx.beginPath();
    ctx.moveTo(8 * s, 0);
    ctx.quadraticCurveTo(9.5 * s, -8.5 * s, 2.5 * s + bowPull * 0.4, -12.5 * s);
    ctx.moveTo(8 * s, 0);
    ctx.quadraticCurveTo(9.5 * s, 8.5 * s, 2.5 * s + bowPull * 0.4, 12.5 * s);
    ctx.stroke();

    ctx.strokeStyle = isDemon ? '#874c56' : '#8b8e96';
    ctx.lineWidth = 2.1 * s;
    ctx.stroke();

    // Тетива
    ctx.strokeStyle = loaded ? '#ffe29c' : 'rgba(180, 170, 160, 0.65)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(2.5 * s + bowPull * 0.4, -12.2 * s);
    ctx.lineTo(loaded ? -5.5 * s : 4.5 * s, 0);
    ctx.lineTo(2.5 * s + bowPull * 0.4, 12.2 * s);
    ctx.stroke();

    // Заряженный болт с тлеющим наконечником
    if (loaded || firing) {
      const boltCol = isDemon ? '#ff5c8a' : '#ffcf54';
      const glowInner = isDemon ? 'rgba(255, 224, 240, 0.92)' : 'rgba(255, 248, 192, 0.92)';
      const glowMid = isDemon ? 'rgba(255, 62, 120, 0.62)' : 'rgba(255, 140, 32, 0.62)';
      drawSoftGlow(ctx, 13.5 * s, 0, (6.5 + pulse * 2.5 + (firing ? 4 : 0)) * s, glowInner, glowMid, 'rgba(255, 60, 20, 0)');

      ctx.strokeStyle = '#241816';
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.moveTo(-5.5 * s, 0);
      ctx.lineTo(13 * s, 0);
      ctx.stroke();

      ctx.fillStyle = boltCol;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(17.5 * s, 0);
      ctx.lineTo(10.5 * s, -3.1 * s);
      ctx.lineTo(11.8 * s, 0);
      ctx.lineTo(10.5 * s, 3.1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // КИНЕМАТИКА ОРУЖИЯ ДЛЯ ФОРМ I–IV
  // =========================================================================
  function computeSingleSwordPose(e, s, t) {
    const dur = Math.max(0.01, e.stateDuration || 0.4);
    const p = clamp((e.stateTimer || 0) / dur, 0, 1);
    const dir = (e.swingDir || 1) >= 0 ? 1 : -1;
    let ang = 0.56 * dir + Math.sin(t * 3.1) * 0.04;
    let ox = 11 * s;
    let oy = 11 * s * dir;

    if (e.state === 'colossus_stage2_trans') {
      // Меч поднят/вонзён перед собой с дрожью
      const shake = Math.sin(t * 28) * 0.06;
      return { ang: -0.15 + shake, ox: 14 * s, oy: 6 * s, spin: false };
    }
    if ((e.colossusStage || 1) <= 2 && (e.colossusShieldTimer || 0) > 0) {
      // Прикрытая стойка мечом поперёк фронта под щитом
      const breathe = Math.sin(t * 6.5) * 0.03;
      return { ang: -1.08 + breathe, ox: 15.5 * s, oy: 7.5 * s, spin: false };
    }
    if (e.state === 'colossus_dodge_windup') {
      return { ang: 0.95 * dir, ox: 8 * s, oy: 12 * s * dir, spin: false };
    }
    if (e.state === 'colossus_dodge') {
      return { ang: 1.42 * dir, ox: 6 * s, oy: 13 * s * dir, spin: false };
    }
    if (e.state === 'stagger') {
      return { ang: 1.95 * dir, ox: 5 * s, oy: 13 * s * dir, spin: false };
    }
    if (e.attackType === 'boss_crossbow_fire' || e.attackType === 'boss_crossbow_load') {
      // Отводим меч вправо-назад, открывая левый арбалет
      const pull = e.state === 'windup' ? easeOut(p) : e.state === 'recovery' ? 1 - p : 0;
      return { ang: lerp(0.56, 1.38, pull), ox: lerp(11, 7, pull) * s, oy: 13 * s, spin: false };
    }
    if (e.attackType === 'boss_slam') {
      if (e.state === 'windup') {
        ang = lerp(0.4, -0.05, easeOut(p)) * dir;
        ox = lerp(11, 4, easeOut(p)) * s;
        oy = lerp(11 * dir, 0, easeOut(p)) * s;
      } else if (e.state === 'active') {
        ang = 0;
        ox = 19 * s;
        oy = 0;
      } else if (e.state === 'recovery') {
        ang = lerp(0, 0.56 * dir, easeOut(p));
        ox = lerp(18, 11, p) * s;
        oy = lerp(0, 11 * dir, p) * s;
      }
      return { ang, ox, oy, spin: false };
    }
    if (e.attackType === 'boss_spin') {
      if (e.state === 'windup') {
        ang = lerp(0.56, 1.9, easeOut(p)) * dir;
        ox = 9 * s;
        oy = 10 * s * dir;
      } else if (e.state === 'active') {
        ang = (1.9 - TAU * p) * dir;
        ox = 13 * s;
        oy = 4 * s * dir;
      } else if (e.state === 'recovery') {
        ang = lerp(1.9, 0.56, easeOut(p)) * dir;
        ox = 10 * s;
        oy = 10 * s * dir;
      }
      return { ang, ox, oy, spin: e.state === 'active' };
    }

    if (e.state === 'windup') {
      const heavy = e.attackType === 'heavy';
      ang = lerp(0.56, heavy ? 2.15 : 1.85, easeOut(p)) * dir;
      ox = lerp(11, heavy ? 5 : 8, easeOut(p)) * s;
      oy = lerp(11, 13, easeOut(p)) * s * dir;
    } else if (e.state === 'active') {
      ang = lerp(1.85, -1.65, easeOut(p)) * dir;
      ox = 15 * s;
      oy = lerp(12, -8, easeOut(p)) * s * dir;
    } else if (e.state === 'recovery') {
      ang = lerp(-1.65, 0.56, easeInOut(p)) * dir;
      ox = lerp(14, 11, p) * s;
      oy = lerp(-7, 11, p) * s * dir;
    }

    return { ang, ox, oy, spin: false };
  }

  // Фронтальный барьер-щит Колосса (Фаза I: холодная сталь, Фаза II: раскалённый пепельный жар, без shadowBlur)
  function drawColossusFrontShield(ctx, form, s, t, shieldTimer) {
    const halfArc = 1.31; // ±75°
    const r = 30.5 * s;
    const isHeat = form === 2;
    const pulse = 0.5 + 0.5 * Math.sin(t * 13);
    const fade = clamp(shieldTimer / 0.32, 0.25, 1);

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Внутреннее полупрозрачное поле дуги (мягкий градиент спереди)
    const fieldG = ctx.createRadialGradient(8 * s, 0, r * 0.48, 4 * s, 0, r + 6 * s);
    if (isHeat) {
      fieldG.addColorStop(0, 'rgba(255, 120, 32, 0)');
      fieldG.addColorStop(0.65, `rgba(255, 118, 36, ${(0.18 + pulse * 0.08).toFixed(3)})`);
      fieldG.addColorStop(0.92, `rgba(255, 198, 72, ${(0.34 + pulse * 0.12).toFixed(3)})`);
      fieldG.addColorStop(1, 'rgba(255, 72, 20, 0)');
    } else {
      fieldG.addColorStop(0, 'rgba(130, 168, 210, 0)');
      fieldG.addColorStop(0.65, `rgba(148, 178, 212, ${(0.16 + pulse * 0.07).toFixed(3)})`);
      fieldG.addColorStop(0.92, `rgba(208, 226, 245, ${(0.32 + pulse * 0.1).toFixed(3)})`);
      fieldG.addColorStop(1, 'rgba(120, 152, 192, 0)');
    }
    ctx.fillStyle = fieldG;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5 * s, -halfArc, halfArc);
    ctx.arc(0, 0, r - 9 * s, halfArc, -halfArc, true);
    ctx.closePath();
    ctx.fill();

    // 2. Тёмный кованый/обугленный обод дуги
    ctx.strokeStyle = isHeat ? '#2c110b' : '#181c24';
    ctx.lineWidth = 7.2 * s;
    ctx.beginPath();
    ctx.arc(0, 0, r, -halfArc, halfArc);
    ctx.stroke();

    // 3. Основное тело щита (сталь или лавовый жар)
    ctx.strokeStyle = isHeat
      ? `rgba(235, 84, 28, ${(0.88 + pulse * 0.1).toFixed(3)})`
      : `rgba(132, 154, 182, ${(0.86 + pulse * 0.1).toFixed(3)})`;
    ctx.lineWidth = 4.4 * s;
    ctx.beginPath();
    ctx.arc(0, 0, r, -halfArc, halfArc);
    ctx.stroke();

    // 4. Яркая передняя грань-блик
    ctx.strokeStyle = isHeat
      ? `rgba(255, 238, 158, ${(0.82 + pulse * 0.16).toFixed(3)})`
      : `rgba(228, 238, 250, ${(0.8 + pulse * 0.16).toFixed(3)})`;
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.2 * s, -halfArc * 0.92, halfArc * 0.92);
    ctx.stroke();

    // 5. Внутренняя энергетическая дуга и сегментные насечки
    ctx.strokeStyle = isHeat
      ? `rgba(255, 168, 56, ${(0.45 + pulse * 0.25).toFixed(3)})`
      : `rgba(176, 206, 236, ${(0.42 + pulse * 0.22).toFixed(3)})`;
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.arc(0, 0, r - 5.2 * s, -halfArc * 0.88, halfArc * 0.88);
    ctx.stroke();

    const notches = [-0.92, -0.46, 0, 0.46, 0.92];
    ctx.strokeStyle = isHeat ? '#ffe694' : '#dce8f5';
    ctx.lineWidth = 1.5 * s;
    for (const a of notches) {
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(ca * (r - 4.8 * s), sa * (r - 4.8 * s));
      ctx.lineTo(ca * (r + 2.6 * s), sa * (r + 2.6 * s));
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // РЕНДЕР ФОРМ I–IV (ЖЕЛЕЗНЫЙ КОЛОСС, КРАСНЫЙ КОЛОСС, ДЕМОН ПЕПЛА, ПАРНЫЕ МЕЧИ)
  // =========================================================================
  function drawColossusArmoredOrDemon(ctx, e, opts, form) {
    const s = opts.bodyScale || 1.35;
    const t = opts.gameTime || 0;
    const bob = opts.bob || 0;
    const hurt = (e.hurtFlash || 0) > 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
    const breath = Math.sin(t * 3.4) * 0.55 * s;
    const isTrans2 = e.state === 'colossus_stage2_trans';
    const isCrossbowFiring = e.attackType === 'boss_crossbow_fire' && (e.state === 'windup' || e.state === 'recovery');
    const isDodging = form <= 2 && e.state === 'colossus_dodge';
    const isDodgeWindup = form <= 2 && e.state === 'colossus_dodge_windup';
    const dodgeDir = (e.colossusDodgeDir || 1) >= 0 ? 1 : -1;

    // 0. Шлейф и лёгкий наклон корпуса во время бокового рывка (Фазы I–II, без shadowBlur)
    if (isDodging || isDodgeWindup) {
      ctx.save();
      if (isDodging) {
        const trailCol = form === 2 ? 'rgba(255, 134, 48, 0.34)' : 'rgba(176, 198, 224, 0.32)';
        ctx.strokeStyle = trailCol;
        ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const offY = (-10 + k * 10) * s - dodgeDir * 6 * s;
          ctx.lineWidth = (3.0 - k * 0.5) * s;
          ctx.beginPath();
          ctx.moveTo(-12 * s, offY);
          ctx.lineTo(-32 * s - k * 4 * s, offY - dodgeDir * 8 * s);
          ctx.stroke();
        }
        ctx.rotate(dodgeDir * 0.14);
        ctx.translate(2.5 * s, dodgeDir * 2.5 * s);
      } else {
        ctx.rotate(-dodgeDir * 0.08);
      }
    }

    // 1. Аура-жар под ногами для Форм II–IV (мягкий радиальный градиент без shadowBlur)
    if (form >= 2 || isTrans2) {
      const auraR = (form === 4 ? 32 : form === 3 ? 30 : 27) * s;
      const a0 = isTrans2 ? 0.36 : 0.16 + pulse * 0.08;
      drawSoftGlow(
        ctx,
        0,
        0,
        auraR,
        `rgba(255, 112, 32, ${a0.toFixed(3)})`,
        `rgba(195, 34, 18, ${(a0 * 0.55).toFixed(3)})`,
        'rgba(120, 12, 12, 0)'
      );
    }

    // 2. Оружие (рисуется под плечами/наплечниками для честного top-down наложения)
    if (form === 4) {
      // Форма IV: парные огненно-обсидиановые мечи
      const dur = Math.max(0.01, e.stateDuration || 0.35);
      const p = clamp((e.stateTimer || 0) / dur, 0, 1);
      const activeRight = (e.swingDir || 1) >= 0;
      const handY = 12 * s;
      const restOx = 10 * s;

      const drawPair = (lAng, lOx, rAng, rOx, rightOnTop) => {
        const drawL = () => {
          ctx.save();
          ctx.translate(lOx, -handY);
          ctx.rotate(lAng);
          drawObsidianDualSword(ctx, -1, s, hurt, t);
          ctx.restore();
        };
        const drawR = () => {
          ctx.save();
          ctx.translate(rOx, handY);
          ctx.rotate(rAng);
          drawObsidianDualSword(ctx, 1, s, hurt, t);
          ctx.restore();
        };
        if (rightOnTop) {
          drawL();
          drawR();
        } else {
          drawR();
          drawL();
        }
      };

      if (e.state === 'stagger') {
        drawPair(-1.85, 6 * s, 1.85, 6 * s, true);
      } else if (e.attackType === 'boss_spin' && (e.state === 'windup' || e.state === 'active' || e.state === 'recovery')) {
        if (e.state === 'windup') {
          const sp = lerp(0.68, 1.72, easeOut(p));
          drawPair(-sp, 9 * s, sp, 9 * s, true);
        } else if (e.state === 'active') {
          const spinDir = activeRight ? 1 : -1;
          drawPair(-1.72 - TAU * p * spinDir, 13 * s, 1.72 - TAU * p * spinDir, 13 * s, true);
        } else {
          const sp = lerp(1.72, 0.68, easeOut(p));
          drawPair(-sp, restOx, sp, restOx, true);
        }
      } else if (e.attackType === 'boss_slam' && (e.state === 'windup' || e.state === 'active' || e.state === 'recovery')) {
        const k = e.state === 'windup' ? easeOut(p) : e.state === 'active' ? 1 : 1 - easeOut(p);
        drawPair(lerp(-0.68, -0.18, k), lerp(restOx, 16 * s, k), lerp(0.68, 0.18, k), lerp(restOx, 16 * s, k), true);
      } else if (e.state === 'windup' || e.state === 'active' || e.state === 'recovery') {
        const aAng =
          e.state === 'windup'
            ? lerp(0.68, 1.95, easeOut(p))
            : e.state === 'active'
              ? lerp(1.95, -1.45, easeOut(p))
              : lerp(-1.45, 0.68, easeInOut(p));
        const aOx = e.state === 'active' ? 15 * s : e.state === 'windup' ? 8 * s : restOx;
        const oAng =
          e.state === 'windup'
            ? lerp(0.68, 1.08, p)
            : e.state === 'active'
              ? lerp(1.08, 0.78, p)
              : lerp(0.78, 0.68, p);
        if (activeRight) {
          drawPair(-oAng, 9 * s, aAng, aOx, true);
        } else {
          drawPair(-aAng, aOx, oAng, 9 * s, false);
        }
      } else {
        const sw = Math.sin(t * 4.2) * 0.06;
        drawPair(-0.68 - sw, restOx, 0.68 + sw, restOx, true);
      }
    } else {
      // Формы I, II, III: один двуручный меч
      const pose = computeSingleSwordPose(e, s, t);
      ctx.save();
      ctx.translate(pose.ox, pose.oy);
      ctx.rotate(pose.ang);
      drawColossusGreatsword(ctx, form, s, hurt, t, isTrans2);
      ctx.restore();
    }

    // 3. Арбалет в левой руке (Форма II) или боковые арбалеты (Форма III)
    if (form === 2) {
      const dur = Math.max(0.01, e.stateDuration || 0.44);
      const p = clamp((e.stateTimer || 0) / dur, 0, 1);
      const aimK =
        e.attackType === 'boss_crossbow_fire'
          ? e.state === 'windup'
            ? easeOut(p)
            : e.state === 'recovery'
              ? 1 - p
              : 0
          : 0;
      const loaded = !!e.crossbowLoaded || isCrossbowFiring;
      ctx.save();
      ctx.translate(lerp(6, 17, aimK) * s, lerp(-16.5, -13.5, aimK) * s);
      ctx.rotate(lerp(-0.34, 0, aimK));
      drawHeavyCrossbow(ctx, s * 0.92, loaded, false, t, aimK > 0.5);
      ctx.restore();
    } else if (form === 3) {
      // У Демона Пепла (Форма III) два боковых арбалета (cbL / cbR) — левый крупнее в руке, правый компактный у пояса/плеча
      const dur = Math.max(0.01, e.stateDuration || 0.44);
      const p = clamp((e.stateTimer || 0) / dur, 0, 1);
      const aimK = isCrossbowFiring ? (e.state === 'windup' ? easeOut(p) : 1 - p) : 0;

      // Левый ручной арбалет
      ctx.save();
      ctx.translate(lerp(5, 16, aimK) * s, lerp(-18, -14.5, aimK) * s);
      ctx.rotate(lerp(-0.26, 0, aimK));
      drawHeavyCrossbow(ctx, s * 0.88, !!e.crossbowLeftLoaded, true, t, aimK > 0.5 && !!e.crossbowLeftLoaded);
      ctx.restore();

      // Правый боковой арбалет (если заряжен или в целом виден у бока)
      if (e.crossbowRightLoaded || aimK > 0) {
        ctx.save();
        ctx.translate(lerp(3, 14, aimK) * s, lerp(18.5, 15, aimK) * s);
        ctx.rotate(lerp(0.24, 0, aimK));
        drawHeavyCrossbow(ctx, s * 0.78, !!e.crossbowRightLoaded, true, t, aimK > 0.5 && !!e.crossbowRightLoaded);
        ctx.restore();
      }
    }

    // 4. Торс / Кираса / Мускулистая спина
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const torsoRX = (form === 3 ? 13.5 : 13.0) * s + breath * 0.35;
    const torsoRY = (form === 3 ? 19.2 : 18.6) * s + breath * 0.45;

    const torsoG = ctx.createRadialGradient(4 * s, -3 * s, 2 * s, -1 * s, 0, torsoRY);
    if (hurt) {
      torsoG.addColorStop(0, '#ffffff');
      torsoG.addColorStop(0.55, '#ff8e7a');
      torsoG.addColorStop(1, '#7a1c1c');
    } else if (form === 1) {
      torsoG.addColorStop(0, PAL.iron.hi);
      torsoG.addColorStop(0.45, PAL.iron.mid);
      torsoG.addColorStop(0.82, PAL.iron.low);
      torsoG.addColorStop(1, PAL.iron.deep);
    } else if (form === 2) {
      torsoG.addColorStop(0, PAL.redCol.hi);
      torsoG.addColorStop(0.48, PAL.redCol.mid);
      torsoG.addColorStop(1, PAL.redCol.deep);
    } else if (form === 3) {
      torsoG.addColorStop(0, PAL.ashDemon.skinHi);
      torsoG.addColorStop(0.52, PAL.ashDemon.skinMid);
      torsoG.addColorStop(1, PAL.ashDemon.skinDeep);
    } else {
      // Форма IV: обсидиановая броня
      torsoG.addColorStop(0, PAL.dualDemon.obsHi);
      torsoG.addColorStop(0.48, PAL.dualDemon.obsMid);
      torsoG.addColorStop(1, PAL.dualDemon.obsDeep);
    }

    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, bob * 0.3, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Детализация торса по форме
    if (form === 1) {
      // Готический спинной/грудной хребет и стыки лат
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-torsoRX * 0.85, 0);
      ctx.lineTo(torsoRX * 0.88, 0);
      ctx.moveTo(-4 * s, -torsoRY * 0.72);
      ctx.quadraticCurveTo(3 * s, 0, -4 * s, torsoRY * 0.72);
      ctx.stroke();

      // Стальной блик на передней пластине
      ctx.strokeStyle = 'rgba(220, 230, 245, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(2 * s, 0, torsoRX * 0.65, -0.95, 0.95);
      ctx.stroke();

      // Поясной ремень с пряжкой сзади
      ctx.strokeStyle = PAL.iron.leather;
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.arc(-2 * s, 0, torsoRX * 0.85, PI - 0.7, PI + 0.7);
      ctx.stroke();
    } else if (form === 2) {
      // Раскалённые лавовые трещины на тёмной броне (как на концепте Формы II)
      drawLavaCrack(
        ctx,
        [
          [9.5 * s, -4.5 * s],
          [4.5 * s, -1.5 * s],
          [7.5 * s, 2.2 * s],
          [3.0 * s, 5.5 * s]
        ],
        1.5,
        pulse
      );
      drawLavaCrack(
        ctx,
        [
          [-7.5 * s, -6.5 * s],
          [-3.2 * s, -2.5 * s],
          [-6.5 * s, 3.8 * s]
        ],
        1.25,
        pulse
      );
      // Решетчатые огненные прорези на груди
      for (let k = -1; k <= 1; k++) {
        ctx.fillStyle = `rgba(255, 206, 82, ${(0.75 + pulse * 0.25).toFixed(3)})`;
        ctx.fillRect(6.2 * s, k * 3.1 * s - 0.8 * s, 3.6 * s, 1.6 * s);
      }
    } else if (form === 3) {
      // Мощный лавовый разлом на груди и бугры спины (Форма III)
      drawSoftGlow(ctx, 7 * s, 0, 10 * s, 'rgba(255, 186, 62, 0.55)', 'rgba(255, 76, 22, 0.28)', 'rgba(200, 20, 10, 0)');
      drawLavaCrack(
        ctx,
        [
          [11 * s, 0],
          [6.5 * s, -1.2 * s],
          [3.5 * s, 1.4 * s],
          [-1 * s, 0]
        ],
        1.9,
        pulse
      );
      drawLavaCrack(
        ctx,
        [
          [7.5 * s, -5.5 * s],
          [4.5 * s, -1.4 * s],
          [7.5 * s, 5.5 * s]
        ],
        1.2,
        pulse
      );
      // Мышечные складки и костяные шипы вдоль позвоночника сзади
      ctx.fillStyle = PAL.ashDemon.boneMid;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const sx = (-4.5 - i * 3.1) * s;
        ctx.beginPath();
        ctx.moveTo(sx - 2.6 * s, 0);
        ctx.lineTo(sx + 1.2 * s, -2.1 * s);
        ctx.lineTo(sx + 1.2 * s, 2.1 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Форма IV: остроконечные обсидиановые пластины и огненные V-щели
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10 * s, 0);
      ctx.lineTo(1 * s, -9 * s);
      ctx.lineTo(-9 * s, -5 * s);
      ctx.moveTo(10 * s, 0);
      ctx.lineTo(1 * s, 9 * s);
      ctx.lineTo(-9 * s, 5 * s);
      ctx.stroke();

      drawLavaCrack(
        ctx,
        [
          [8.8 * s, -4.2 * s],
          [4.2 * s, 0],
          [8.8 * s, 4.2 * s]
        ],
        1.45,
        pulse
      );
      drawLavaCrack(
        ctx,
        [
          [-3.2 * s, -7.2 * s],
          [-7.2 * s, 0],
          [-3.2 * s, 7.2 * s]
        ],
        1.15,
        pulse
      );
    }

    // 5. Наплечники (гранёные латы / шипастые лавовые / костяно-железные / обсидиановые лезвия)
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(1.2 * s, side * 14.8 * s);
      ctx.rotate(side * 0.22);

      if (form === 1) {
        // Широкие 3-сегментные стальные готические наплечники
        const pG = ctx.createLinearGradient(-7 * s, -side * 6 * s, 7 * s, side * 6 * s);
        pG.addColorStop(0, hurt ? '#ffffff' : PAL.iron.hi);
        pG.addColorStop(0.55, hurt ? '#ff9988' : PAL.iron.mid);
        pG.addColorStop(1, PAL.iron.deep);
        ctx.fillStyle = pG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.8 * s, 6.6 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Ребро жёсткости и сегментная линия
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-6.2 * s, side * 1.4 * s);
        ctx.quadraticCurveTo(0, side * 4.2 * s, 6.2 * s, side * 1.4 * s);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(230, 238, 250, 0.45)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-5.2 * s, -side * 2.2 * s);
        ctx.lineTo(5.2 * s, -side * 2.2 * s);
        ctx.stroke();
      } else if (form === 2) {
        // Шипастые раскалённые наплечники
        const pG = ctx.createRadialGradient(1 * s, 0, 1 * s, 0, 0, 9.5 * s);
        pG.addColorStop(0, hurt ? '#ffffff' : PAL.redCol.hi);
        pG.addColorStop(0.65, hurt ? '#ff8877' : PAL.redCol.mid);
        pG.addColorStop(1, PAL.redCol.deep);
        ctx.fillStyle = pG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.0 * s, 6.8 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Острые шипы наружу
        ctx.fillStyle = hurt ? '#ffffff' : '#5e4c48';
        for (const sx of [-3.5, 2.5]) {
          ctx.beginPath();
          ctx.moveTo(sx * s - 2.2 * s, side * 5.2 * s);
          ctx.lineTo(sx * s, side * 10.6 * s);
          ctx.lineTo(sx * s + 2.2 * s, side * 5.2 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        drawLavaCrack(
          ctx,
          [
            [-4.5 * s, 0],
            [0.5 * s, side * 1.6 * s],
            [4.5 * s, -side * 1.0 * s]
          ],
          1.2,
          pulse
        );
      } else if (form === 3) {
        // Костяно-железные шипастые наплечники Демона Пепла
        ctx.fillStyle = hurt ? '#ffffff' : PAL.ashDemon.boneMid;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-8.5 * s, -side * 3.5 * s);
        ctx.quadraticCurveTo(0, -side * 6.5 * s, 8.2 * s, -side * 2.5 * s);
        ctx.lineTo(6.5 * s, side * 5.2 * s);
        ctx.lineTo(1.2 * s, side * 11.8 * s); // крупный шип
        ctx.lineTo(-2.5 * s, side * 5.8 * s);
        ctx.lineTo(-8.2 * s, side * 4.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = PAL.ashDemon.boneHi;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-5.5 * s, 0);
        ctx.lineTo(5.2 * s, 0);
        ctx.stroke();
      } else {
        // Форма IV: многослойные остроконечные обсидиановые лезвия-наплечники
        ctx.fillStyle = hurt ? '#ffffff' : PAL.dualDemon.obsMid;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-9.5 * s, -side * 2.2 * s);
        ctx.lineTo(2.0 * s, -side * 6.5 * s);
        ctx.lineTo(9.5 * s, -side * 1.5 * s);
        ctx.lineTo(5.2 * s, side * 4.8 * s);
        ctx.lineTo(7.5 * s, side * 10.2 * s);
        ctx.lineTo(0.2 * s, side * 6.8 * s);
        ctx.lineTo(-4.5 * s, side * 12.2 * s);
        ctx.lineTo(-6.2 * s, side * 5.0 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        drawLavaCrack(
          ctx,
          [
            [-4.2 * s, side * 1.2 * s],
            [3.2 * s, side * 1.6 * s]
          ],
          1.15,
          pulse
        );
      }

      ctx.restore();
    }

    // 6. Голова / Шлем / Демонические рога
    const headX = 2.6 * s;
    const headR = (form === 3 ? 9.8 : 9.4) * s;

    // Задняя/боковая пара рогов
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (form === 1) {
      // Два загнутых вперёд-вверх стальных рога на шлеме
      for (const side of [-1, 1]) {
        ctx.fillStyle = hurt ? '#ffffff' : PAL.iron.hi;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(headX - 1.5 * s, side * 6.8 * s);
        ctx.quadraticCurveTo(headX - 5.5 * s, side * 16.5 * s, headX + 6.5 * s, side * 16.2 * s);
        ctx.quadraticCurveTo(headX - 0.5 * s, side * 12.8 * s, headX + 2.2 * s, side * 6.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (form === 2) {
      // Раскалённые рога Красного Колосса
      for (const side of [-1, 1]) {
        const hG = ctx.createLinearGradient(headX, side * 7 * s, headX + 7 * s, side * 18 * s);
        hG.addColorStop(0, hurt ? '#ffffff' : '#3d2a26');
        hG.addColorStop(0.55, '#d93818');
        hG.addColorStop(1, '#ffcf54');
        ctx.fillStyle = hG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(headX - 1.8 * s, side * 6.8 * s);
        ctx.quadraticCurveTo(headX - 6.5 * s, side * 18.5 * s, headX + 7.5 * s, side * 18.0 * s);
        ctx.quadraticCurveTo(headX - 0.2 * s, side * 13.8 * s, headX + 2.2 * s, side * 6.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (form === 3) {
      // Огромные толстые изогнутые рога Демона Пепла (главный силуэт Формы III)
      for (const side of [-1, 1]) {
        const hG = ctx.createLinearGradient(headX, side * 7 * s, headX + 10 * s, side * 26 * s);
        hG.addColorStop(0, hurt ? '#ffffff' : PAL.ashDemon.hornBase);
        hG.addColorStop(0.65, '#2b1d1c');
        hG.addColorStop(1, PAL.ashDemon.hornTip);
        ctx.fillStyle = hG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(headX - 2.5 * s, side * 6.5 * s);
        ctx.quadraticCurveTo(headX - 11 * s, side * 23 * s, headX + 9.5 * s, side * 26.5 * s);
        ctx.quadraticCurveTo(headX - 1.5 * s, side * 18.5 * s, headX + 2.8 * s, side * 6.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Форма IV: многорогая демоническая корона (4 острых рога)
      for (const side of [-1, 1]) {
        // Внешний длинный рог
        ctx.fillStyle = hurt ? '#ffffff' : PAL.dualDemon.obsLow;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(headX - 2.0 * s, side * 6.8 * s);
        ctx.quadraticCurveTo(headX - 9.5 * s, side * 19.5 * s, headX + 7.0 * s, side * 21.5 * s);
        ctx.quadraticCurveTo(headX - 1.2 * s, side * 14.5 * s, headX + 2.5 * s, side * 6.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Внутренний зубец короны
        ctx.fillStyle = hurt ? '#ffffff' : PAL.dualDemon.obsHi;
        ctx.beginPath();
        ctx.moveTo(headX - 3.5 * s, side * 3.8 * s);
        ctx.lineTo(headX - 11.2 * s, side * 9.5 * s);
        ctx.lineTo(headX - 1.2 * s, side * 6.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    // Купол шлема / голова
    const hG = ctx.createRadialGradient(headX + 2.5 * s, -2 * s, 1.5 * s, headX, 0, headR * 1.15);
    if (hurt) {
      hG.addColorStop(0, '#ffffff');
      hG.addColorStop(1, '#ff9888');
    } else if (form === 1) {
      hG.addColorStop(0, '#a8b0bc');
      hG.addColorStop(0.55, PAL.iron.mid);
      hG.addColorStop(1, PAL.iron.deep);
    } else if (form === 2) {
      hG.addColorStop(0, PAL.redCol.hi);
      hG.addColorStop(0.58, PAL.redCol.mid);
      hG.addColorStop(1, PAL.redCol.deep);
    } else if (form === 3) {
      hG.addColorStop(0, PAL.ashDemon.skinHi);
      hG.addColorStop(0.6, PAL.ashDemon.skinMid);
      hG.addColorStop(1, PAL.ashDemon.skinDeep);
    } else {
      hG.addColorStop(0, PAL.dualDemon.obsHi);
      hG.addColorStop(0.55, PAL.dualDemon.obsMid);
      hG.addColorStop(1, PAL.dualDemon.obsDeep);
    }
    ctx.fillStyle = hG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    if (form === 4) {
      // Угловатая демоническая маска-шлем
      ctx.moveTo(headX + headR * 1.18, 0);
      ctx.lineTo(headX + headR * 0.45, -headR * 0.92);
      ctx.lineTo(headX - headR * 0.88, -headR * 0.72);
      ctx.lineTo(headX - headR * 1.05, 0);
      ctx.lineTo(headX - headR * 0.88, headR * 0.72);
      ctx.lineTo(headX + headR * 0.45, headR * 0.92);
      ctx.closePath();
    } else {
      ctx.arc(headX, 0, headR, 0, TAU);
    }
    ctx.fill();
    ctx.stroke();

    // Центральный гребень шлема (Формы I и II)
    if (form === 1 || form === 2) {
      ctx.strokeStyle = form === 2 ? '#ff9632' : PAL.iron.hi;
      ctx.lineWidth = 2.1 * s;
      ctx.beginPath();
      ctx.moveTo(headX - headR * 0.82, 0);
      ctx.lineTo(headX + headR * 0.72, 0);
      ctx.stroke();

      // Забрало-прорезь спереди
      ctx.fillStyle = '#0d0b0d';
      ctx.fillRect(headX + headR * 0.42, -4.6 * s, 3.6 * s, 9.2 * s);
    }

    // Светящиеся глаза (без shadowBlur — мягкий ореол + яркая точка)
    const eyeX = headX + headR * 0.62;
    const eyeY = 2.5 * s;
    const eyeGlowInner =
      form === 1 ? 'rgba(235, 196, 130, 0.85)' : form === 2 ? 'rgba(255, 246, 168, 0.96)' : 'rgba(255, 232, 132, 0.96)';
    const eyeGlowMid =
      form === 1 ? 'rgba(218, 128, 62, 0.35)' : form === 2 ? 'rgba(255, 112, 24, 0.65)' : 'rgba(255, 58, 28, 0.65)';

    for (const sy of [-1, 1]) {
      drawSoftGlow(ctx, eyeX, sy * eyeY, (form >= 2 ? 4.4 : 2.8) * s, eyeGlowInner, eyeGlowMid, 'rgba(255, 40, 10, 0)');
      ctx.fillStyle = form === 1 ? '#f2c87e' : '#fff7be';
      ctx.beginPath();
      ctx.ellipse(eyeX + 0.4 * s, sy * eyeY, 1.45 * s, 1.05 * s, sy * -0.25, 0, TAU);
      ctx.fill();
    }

    ctx.restore();

    if (isDodging || isDodgeWindup) {
      ctx.restore();
    }

    // 7. Фронтальный щит Колосса (Фазы I–II)
    if (form <= 2 && (e.colossusShieldTimer || 0) > 0) {
      drawColossusFrontShield(ctx, form, s, t, e.colossusShieldTimer);
    }
  }

  // =========================================================================
  // РЕНДЕР ФОРМЫ V: КРАСНЫЙ ДЕМОН ПЕПЛА (ГИГАНТ С ЛАВОВЫМИ КОГТЯМИ)
  // =========================================================================
  function drawRedDemonArm(ctx, side, s, hurt, t, armPose, isIntangible) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const pulse = 0.5 + 0.5 * Math.sin(t * 9 + side);
    const { sx, sy, hx, hy, handRot, clawOpen, glowBoost } = armPose;

    // 1. Мускулистое плечо + предплечье (двойной контур: тёмный ink + алый объём)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10.6 * s;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + hx) * 0.48, (sy + hy) * 0.52 + side * 3.5 * s, hx, hy);
    ctx.stroke();

    const armG = ctx.createLinearGradient(sx, sy, hx, hy);
    if (hurt) {
      armG.addColorStop(0, '#ffffff');
      armG.addColorStop(1, '#ffaa99');
    } else {
      armG.addColorStop(0, PAL.redDemon.skinLow);
      armG.addColorStop(0.5, PAL.redDemon.skinMid);
      armG.addColorStop(1, PAL.redDemon.skinHi);
    }
    ctx.strokeStyle = armG;
    ctx.lineWidth = 7.4 * s;
    ctx.stroke();

    // Лавовые трещины вдоль предплечья (как на крупном плане руки в концепте!)
    drawLavaCrack(
      ctx,
      [
        [lerp(sx, hx, 0.25), lerp(sy, hy, 0.25)],
        [lerp(sx, hx, 0.55) + 1.2 * s, lerp(sy, hy, 0.55) + side * 1.4 * s],
        [lerp(sx, hx, 0.85), lerp(sy, hy, 0.85)]
      ],
      1.35 * (1 + glowBoost * 0.4),
      pulse
    );

    // 2. Массивная кисть-коготь
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(handRot);

    // Огненный всполох вокруг когтей
    const gR = (9.5 + glowBoost * 6.0 + pulse * 2.0 + (isIntangible ? 3.5 : 0)) * s;
    drawSoftGlow(
      ctx,
      2.5 * s,
      0,
      gR,
      `rgba(255, 224, 118, ${(0.38 + glowBoost * 0.45).toFixed(3)})`,
      `rgba(255, 76, 22, ${(0.28 + glowBoost * 0.32).toFixed(3)})`,
      'rgba(180, 18, 12, 0)'
    );

    // Ладонь/кулак
    const fG = ctx.createRadialGradient(2 * s, -1.5 * s, 1 * s, 0, 0, 7.6 * s);
    if (hurt) {
      fG.addColorStop(0, '#ffffff');
      fG.addColorStop(1, '#ff9080');
    } else {
      fG.addColorStop(0, PAL.redDemon.skinHi);
      fG.addColorStop(0.6, PAL.redDemon.skinMid);
      fG.addColorStop(1, PAL.redDemon.skinDeep);
    }
    ctx.fillStyle = fG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.2 * s, 6.2 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Лавовая жила на тыльной стороне кисти
    drawLavaCrack(
      ctx,
      [
        [-3.5 * s, -1.2 * s],
        [1.2 * s, 0.5 * s],
        [4.2 * s, -1.6 * s]
      ],
      1.2,
      pulse
    );

    // 4 острых тёмно-роговых когтя с раскалённой кромкой
    const spread = 0.28 + clawOpen * 0.14;
    for (let k = -1.5; k <= 1.5; k += 1) {
      const ca = k * spread;
      const cLen = (k === -0.5 || k === 0.5 ? 9.8 : 8.2) * s;
      const baseX = Math.cos(ca) * 5.2 * s;
      const baseY = Math.sin(ca) * 5.2 * s;
      const tipX = baseX + Math.cos(ca) * cLen;
      const tipY = baseY + Math.sin(ca) * cLen;
      const perpX = -Math.sin(ca) * 1.9 * s;
      const perpY = Math.cos(ca) * 1.9 * s;

      ctx.fillStyle = hurt ? '#ffffff' : PAL.redDemon.clawDeep;
      ctx.strokeStyle = glowBoost > 0.35 ? '#ffb84d' : '#ff6b2b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(baseX + perpX, baseY + perpY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(baseX - perpX, baseY - perpY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  }

  function drawColossusRedDemon(ctx, e, opts) {
    const s = opts.bodyScale || 2.45;
    const t = opts.gameTime || 0;
    const bob = opts.bob || 0;
    const hurt = (e.hurtFlash || 0) > 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 8.2);
    const breath = Math.sin(t * 3.0) * 0.65 * s;
    const isIntangible = !!e.colossusIntangible;

    const dur = Math.max(0.01, e.stateDuration || 0.75);
    const p = clamp((e.stateTimer || 0) / dur, 0, 1);
    const dir = (e.swingDir || 1) >= 0 ? 1 : -1;

    // 1. Мощная огненная аура под гигантом (без shadowBlur)
    drawSoftGlow(
      ctx,
      0,
      0,
      28 * s,
      `rgba(255, 86, 26, ${(0.22 + pulse * 0.1).toFixed(3)})`,
      'rgba(180, 24, 14, 0.12)',
      'rgba(120, 10, 10, 0)'
    );

    // 2. Расчёт поз рук-когтей для всех 3 атак + фазы бластеров + стаггера
    const basePose = (side) => ({
      sx: 2.0 * s,
      sy: side * 14.2 * s,
      hx: (14.5 + Math.sin(t * 3.5 + side) * 1.4) * s,
      hy: side * 17.5 * s,
      handRot: side * 0.18,
      clawOpen: 0.25,
      glowBoost: 0
    });

    const leftArm = basePose(-1);
    const rightArm = basePose(1);

    if (isIntangible) {
      // Фаза 20с Гастер-бластеров: руки широко разведены в ритуальном призыве
      leftArm.hx = 9 * s;
      leftArm.hy = -24 * s;
      leftArm.handRot = -0.65 + Math.sin(t * 6) * 0.12;
      leftArm.clawOpen = 1.0;
      leftArm.glowBoost = 0.8;

      rightArm.hx = 9 * s;
      rightArm.hy = 24 * s;
      rightArm.handRot = 0.65 - Math.sin(t * 6) * 0.12;
      rightArm.clawOpen = 1.0;
      rightArm.glowBoost = 0.8;
    } else if (e.state === 'stagger') {
      leftArm.hx = -3 * s;
      leftArm.hy = -21 * s;
      leftArm.handRot = -1.2;
      rightArm.hx = -3 * s;
      rightArm.hy = 21 * s;
      rightArm.handRot = 1.2;
    } else if (e.attackType === 'red_demon_delay') {
      // Удар двумя руками об землю с Elden Ring задержкой (дрожь на финале замаха!)
      if (e.state === 'windup') {
        const lift = easeOut(p);
        const tremor = p > 0.65 ? Math.sin(t * 48) * 1.2 * s : 0;
        const glow = p > 0.75 ? 1.0 : lift * 0.6;
        for (const [arm, side] of [
          [leftArm, -1],
          [rightArm, 1]
        ]) {
          arm.hx = lerp(14, -4, lift) * s + tremor;
          arm.hy = side * lerp(17.5, 22.5, lift) * s;
          arm.handRot = side * lerp(0.18, -0.55, lift);
          arm.clawOpen = 0.4 + lift * 0.6;
          arm.glowBoost = glow;
        }
      } else if (e.state === 'recovery') {
        const k = 1 - easeOut(p);
        for (const [arm, side] of [
          [leftArm, -1],
          [rightArm, 1]
        ]) {
          arm.hx = lerp(14.5, 23.5, k) * s;
          arm.hy = side * lerp(17.5, 11.5, k) * s;
          arm.handRot = side * lerp(0.18, -0.35, k);
          arm.clawOpen = 0.9 * k;
          arm.glowBoost = 0.7 * k;
        }
      }
    } else if (e.attackType === 'red_demon_sweep') {
      const activeArm = dir > 0 ? rightArm : leftArm;
      const offArm = dir > 0 ? leftArm : rightArm;
      const aSide = dir;
      if (e.state === 'windup') {
        const k = easeOut(p);
        activeArm.hx = lerp(14, -6, k) * s;
        activeArm.hy = aSide * lerp(17.5, 25, k) * s;
        activeArm.handRot = aSide * lerp(0.2, 1.35, k);
        activeArm.clawOpen = 0.9;
        activeArm.glowBoost = p > 0.75 ? 1.0 : k * 0.55;
        offArm.hx = lerp(14, 17, k) * s;
      } else if (e.state === 'recovery') {
        const k = 1 - easeOut(p);
        activeArm.hx = lerp(14.5, 21, k) * s;
        activeArm.hy = lerp(aSide * 17.5, -aSide * 12, k) * s;
        activeArm.handRot = lerp(aSide * 0.18, -aSide * 1.1, k);
        activeArm.glowBoost = 0.6 * k;
      }
    } else if (e.attackType === 'red_demon_thrust') {
      const activeArm = dir > 0 ? rightArm : leftArm;
      const aSide = dir;
      if (e.state === 'windup') {
        const k = easeOut(p);
        activeArm.hx = lerp(14, -7, k) * s;
        activeArm.hy = aSide * lerp(17.5, 13.5, k) * s;
        activeArm.handRot = 0;
        activeArm.clawOpen = 0.15;
        activeArm.glowBoost = p > 0.75 ? 1.0 : k * 0.6;
      } else if (e.state === 'recovery') {
        const k = 1 - easeOut(p);
        activeArm.hx = lerp(14.5, 29, k) * s;
        activeArm.hy = aSide * lerp(17.5, 9, k) * s;
        activeArm.handRot = 0;
        activeArm.glowBoost = 0.75 * k;
      }
    }

    // Рисуем руки-когти
    drawRedDemonArm(ctx, -1, s, hurt, t, leftArm, isIntangible);
    drawRedDemonArm(ctx, 1, s, hurt, t, rightArm, isIntangible);

    // 3. Гигантский мускулистый торс
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const torsoRX = 13.4 * s + breath * 0.35;
    const torsoRY = 18.6 * s + breath * 0.45;

    const tG = ctx.createRadialGradient(4 * s, -2 * s, 2 * s, -1 * s, 0, torsoRY);
    if (hurt) {
      tG.addColorStop(0, '#ffffff');
      tG.addColorStop(0.55, '#ff9988');
      tG.addColorStop(1, '#7a1614');
    } else {
      tG.addColorStop(0, PAL.redDemon.skinHi);
      tG.addColorStop(0.52, PAL.redDemon.skinMid);
      tG.addColorStop(0.86, PAL.redDemon.skinLow);
      tG.addColorStop(1, PAL.redDemon.skinDeep);
    }
    ctx.fillStyle = tG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, bob * 0.25, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Мощное лавовое ядро на груди и расходящиеся прожилки (по концепт-листу Формы V)
    drawSoftGlow(ctx, 6.5 * s, 0, 11.5 * s, 'rgba(255, 244, 178, 0.62)', 'rgba(255, 118, 28, 0.36)', 'rgba(200, 20, 12, 0)');
    drawLavaCrack(
      ctx,
      [
        [11.2 * s, 0],
        [5.5 * s, 0],
        [0.8 * s, 0]
      ],
      2.3,
      pulse
    );
    drawLavaCrack(
      ctx,
      [
        [8.5 * s, -7.2 * s],
        [4.8 * s, -1.8 * s],
        [8.5 * s, 7.2 * s]
      ],
      1.5,
      pulse
    );
    drawLavaCrack(
      ctx,
      [
        [-2.5 * s, -8.5 * s],
        [-5.2 * s, 0],
        [-2.5 * s, 8.5 * s]
      ],
      1.3,
      pulse
    );

    // Шипастые наросты на плечах и спине (как на концепте Формы V)
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(1.2 * s, side * 14.5 * s);

      // Бугор дельтовидной мышцы
      const shG = ctx.createRadialGradient(1.5 * s, 0, 1 * s, 0, 0, 8.2 * s);
      shG.addColorStop(0, hurt ? '#ffffff' : PAL.redDemon.skinHi);
      shG.addColorStop(0.7, hurt ? '#ff8877' : PAL.redDemon.skinMid);
      shG.addColorStop(1, PAL.redDemon.skinDeep);
      ctx.fillStyle = shG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.0 * s, 6.4 * s, side * 0.2, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Тёмно-роговые шипы на плечах
      ctx.fillStyle = hurt ? '#ffffff' : PAL.redDemon.clawDeep;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      for (const [ox, len] of [
        [-3.2, 6.2],
        [2.0, 5.2]
      ]) {
        ctx.beginPath();
        ctx.moveTo((ox - 1.8) * s, side * 4.5 * s);
        ctx.lineTo(ox * s, side * (4.5 + len) * s);
        ctx.lineTo((ox + 1.8) * s, side * 4.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Голова гиганта + огромные загнутые рога + пылающая пасть и глаза
    const headX = 3.2 * s;
    const headR = 9.2 * s;

    // Огромные толстые рога с ребристыми насечками
    for (const side of [-1, 1]) {
      const rG = ctx.createLinearGradient(headX, side * 6 * s, headX + 10 * s, side * 24 * s);
      rG.addColorStop(0, hurt ? '#ffffff' : '#592e28');
      rG.addColorStop(0.55, '#2b1615');
      rG.addColorStop(1, '#140a0b');
      ctx.fillStyle = rG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(headX - 2.2 * s, side * 6.0 * s);
      ctx.quadraticCurveTo(headX - 11.5 * s, side * 21.5 * s, headX + 9.5 * s, side * 23.5 * s);
      ctx.quadraticCurveTo(headX - 1.8 * s, side * 16.5 * s, headX + 3.0 * s, side * 5.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Огненный отблеск по внутренней кромке рога
      ctx.strokeStyle = 'rgba(255, 112, 42, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(headX + 1.5 * s, side * 7.8 * s);
      ctx.quadraticCurveTo(headX - 1.5 * s, side * 16.0 * s, headX + 7.2 * s, side * 21.5 * s);
      ctx.stroke();
    }

    // Голова
    const hdG = ctx.createRadialGradient(headX + 2.5 * s, -1.5 * s, 1.5 * s, headX, 0, headR * 1.15);
    if (hurt) {
      hdG.addColorStop(0, '#ffffff');
      hdG.addColorStop(1, '#ff9888');
    } else {
      hdG.addColorStop(0, PAL.redDemon.skinHi);
      hdG.addColorStop(0.58, PAL.redDemon.skinMid);
      hdG.addColorStop(1, PAL.redDemon.skinDeep);
    }
    ctx.fillStyle = hdG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Пылающая пасть (впереди снизу) и яркие глаза
    drawSoftGlow(ctx, headX + headR * 0.85, 0, 6.2 * s, 'rgba(255, 240, 152, 0.82)', 'rgba(255, 102, 24, 0.42)', 'rgba(255, 40, 10, 0)');
    for (const sy of [-1, 1]) {
      const ex = headX + headR * 0.56;
      const ey = sy * 2.8 * s;
      drawSoftGlow(ctx, ex, ey, 4.2 * s, 'rgba(255, 250, 184, 0.95)', 'rgba(255, 128, 28, 0.58)', 'rgba(255, 42, 12, 0)');
      ctx.fillStyle = '#fff9cc';
      ctx.beginPath();
      ctx.ellipse(ex + 0.4 * s, ey, 1.6 * s, 1.05 * s, sy * -0.32, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // СМЕРТЬ И ОБРУШЕНИЕ (collapsed / dead) КОЛОССА
  // =========================================================================
  function drawColossusDead(ctx, e) {
    const form = getColossusForm(e);
    const isCollapsed = e.state === 'collapsed';
    const s = form >= 5 ? 2.15 : 1.38;

    ctx.save();
    ctx.rotate((e.angle || 0) + 0.42);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Выжженный кратер пепла и тлеющих углей под телом
    drawSoftGlow(
      ctx,
      0,
      2 * s,
      28 * s,
      isCollapsed ? 'rgba(255, 92, 28, 0.42)' : 'rgba(120, 22, 14, 0.45)',
      'rgba(32, 12, 12, 0.45)',
      'rgba(0, 0, 0, 0)'
    );

    // Поверженный массивный торс
    const bodyCol =
      form >= 5
        ? PAL.redDemon.skinLow
        : form === 4
          ? PAL.dualDemon.obsLow
          : form === 3
            ? PAL.ashDemon.skinLow
            : form === 2
              ? PAL.redCol.low
              : PAL.iron.low;
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-2 * s, 0, 18.5 * s, 13.5 * s, 0.08, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Угасающие лавовые трещины на теле (у collapsed — ещё горячие, у dead — тлеющие)
    if (form >= 2 || isCollapsed) {
      drawLavaCrack(
        ctx,
        [
          [-8 * s, -4 * s],
          [0, 1 * s],
          [8 * s, -2 * s]
        ],
        1.4,
        isCollapsed ? 0.9 : 0.25
      );
    }

    // Рогатая голова / шлем на боку
    ctx.fillStyle = form >= 5 ? PAL.redDemon.skinMid : form === 1 ? PAL.iron.mid : PAL.redCol.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(14 * s, 1.5 * s, 7.6 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Один сломанный и один целый рог
    ctx.strokeStyle = form >= 3 ? '#261414' : PAL.iron.hi;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(13 * s, -5 * s);
    ctx.quadraticCurveTo(9 * s, -14 * s, 17 * s, -15 * s);
    ctx.moveTo(13 * s, 8 * s);
    ctx.lineTo(10 * s, 12.5 * s);
    ctx.stroke();

    // Отброшенный угасший клинок рядом (для форм I–IV)
    if (form <= 4) {
      ctx.save();
      ctx.translate(-8 * s, 16 * s);
      ctx.rotate(-0.35);
      ctx.fillStyle = form === 1 ? PAL.iron.mid : '#3a2c2c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6 * s, -2.5 * s);
      ctx.lineTo(28 * s, -1.6 * s);
      ctx.lineTo(34 * s, 0);
      ctx.lineTo(28 * s, 1.6 * s);
      ctx.lineTo(-6 * s, 2.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // ЧЁРТИК / БЕС (imp_caster) — ПОЛНОЦЕННАЯ ПЕРЕРИСОВКА
  // =========================================================================
  function getImpCastPower(e, t) {
    const id = e.id || 'imp';
    let st = impCastAnim.get(id);
    if (!st) {
      st = { lastLabel: '', castUntil: 0 };
      impCastAnim.set(id, st);
    }
    const label = e.aiLabel || '';
    if (label === 'ТЁМНЫЙ ЛУЧ!' && st.lastLabel !== 'ТЁМНЫЙ ЛУЧ!') {
      st.castUntil = t + 0.72;
    }
    st.lastLabel = label;

    if (e.state === 'windup' || e.state === 'active') {
      const dur = Math.max(0.01, e.stateDuration || 0.6);
      return clamp((e.stateTimer || 0) / dur, 0.35, 1);
    }
    if (t < st.castUntil) {
      return clamp((st.castUntil - t) / 0.72, 0, 1);
    }
    return 0;
  }

  // Огненный ритуальный жезл Чёртика с тлеющим черепком/углём на навершии
  function drawImpStaff(ctx, s, hurt, t, castPower) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const pulse = 0.5 + 0.5 * Math.sin(t * 14);

    // Искривлённое тёмное древко
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6 * s;
    ctx.beginPath();
    ctx.moveTo(-10 * s, 0);
    ctx.quadraticCurveTo(10 * s, 1.8 * s, 30 * s, 0);
    ctx.stroke();

    ctx.strokeStyle = hurt ? '#ffffff' : '#4a252a';
    ctx.lineWidth = 2.4 * s;
    ctx.stroke();

    // Костяная рогатина-вилка на навершии
    ctx.strokeStyle = hurt ? '#ffffff' : '#c9b3a3';
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.moveTo(27 * s, 0);
    ctx.quadraticCurveTo(32 * s, -6.5 * s, 38 * s, -5.0 * s);
    ctx.moveTo(27 * s, 0);
    ctx.quadraticCurveTo(32 * s, 6.5 * s, 38 * s, 5.0 * s);
    ctx.stroke();

    // Огненно-малиновый сгусток / тлеющий уголь-черепок в вилке (без shadowBlur)
    const orbR = (7.2 + pulse * 2.2 + castPower * 6.5) * s;
    drawSoftGlow(
      ctx,
      34.5 * s,
      0,
      orbR,
      `rgba(255, 240, 178, ${(0.88 + castPower * 0.12).toFixed(3)})`,
      `rgba(255, 72, 48, ${(0.62 + castPower * 0.25).toFixed(3)})`,
      'rgba(180, 18, 62, 0)'
    );

    // Маленький тлеющий черепок-уголёк
    ctx.fillStyle = hurt ? '#ffffff' : '#fff0c4';
    ctx.strokeStyle = '#8c1a2e';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(34.5 * s, 0, (2.6 + castPower * 0.8) * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawImpCaster(ctx, e, opts) {
    const s = opts.bodyScale || 1.0;
    const t = opts.gameTime || 0;
    const bob = opts.bob || 0;
    const hurt = (e.hurtFlash || 0) > 0;
    const castPower = getImpCastPower(e, t);
    const wingFlap = Math.sin(t * 15 + (e.stepPhase || 0)) * 4.2 * s;
    const tailWag = Math.sin(t * 9.5 + (e.stepPhase || 0) * 0.6) * 5.2 * s;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Хлещущий хвост с наконечником-стрелой сзади
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8 * s;
    ctx.beginPath();
    ctx.moveTo(-8 * s, 0);
    ctx.quadraticCurveTo(-17 * s, tailWag * 0.7, -24 * s, tailWag);
    ctx.stroke();

    ctx.strokeStyle = hurt ? '#ffffff' : PAL.imp.skinMid;
    ctx.lineWidth = 2.0 * s;
    ctx.stroke();

    // Наконечник-стрела хвоста
    ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.skinHi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-29 * s, tailWag * 1.08);
    ctx.lineTo(-22.5 * s, tailWag - 3.0 * s);
    ctx.lineTo(-24.2 * s, tailWag);
    ctx.lineTo(-22.5 * s, tailWag + 3.0 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Рваные перепончатые крылышки за спиной (слегка трепещут!)
    for (const side of [-1, 1]) {
      ctx.fillStyle = hurt ? '#ff9988' : PAL.imp.wingMem;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-3.5 * s, side * 5.5 * s);
      ctx.quadraticCurveTo((-11 - wingFlap * 0.45) * s, side * 19.5 * s, (-20 - wingFlap * 0.6) * s, side * 16.0 * s);
      // Рваный край перепонки (2 фестона)
      ctx.quadraticCurveTo((-14 - wingFlap * 0.3) * s, side * 12.2 * s, (-15.5 - wingFlap * 0.35) * s, side * 9.5 * s);
      ctx.quadraticCurveTo(-10 * s, side * 8.2 * s, -7.5 * s, side * 3.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Костяная прожилка крыла
      ctx.strokeStyle = PAL.imp.wingRib;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-4.5 * s, side * 6.0 * s);
      ctx.lineTo((-17.5 - wingFlap * 0.5) * s, side * 15.0 * s);
      ctx.stroke();
    }

    // 3. Огненный жезл в правой руке (выдвигается вперёд при касте!)
    ctx.save();
    ctx.translate((5 + castPower * 5.5) * s, (9.5 - castPower * 2.0) * s);
    ctx.rotate(lerp(0.36, 0.04, castPower));
    drawImpStaff(ctx, s * 0.92, hurt, t, castPower);
    ctx.restore();

    // Левая когтистая лапка (поднята вперёд при касте)
    ctx.save();
    ctx.translate((7 + castPower * 4.5) * s, (-9.2 + castPower * 1.5) * s);
    ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.skinMid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 3.2 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    if (castPower > 0.15) {
      drawSoftGlow(ctx, 2 * s, 0, (4.5 + castPower * 3.5) * s, 'rgba(255, 224, 150, 0.85)', 'rgba(255, 64, 92, 0.5)', 'rgba(180, 10, 40, 0)');
    }
    ctx.restore();

    // 4. Худощавый жилистый торс беса + рваный наплечный воротник
    const tG = ctx.createRadialGradient(2 * s, -1.5 * s, 1 * s, 0, 0, 12.5 * s);
    if (hurt) {
      tG.addColorStop(0, '#ffffff');
      tG.addColorStop(1, '#ff8a8a');
    } else {
      tG.addColorStop(0, PAL.imp.skinHi);
      tG.addColorStop(0.6, PAL.imp.skinMid);
      tG.addColorStop(1, PAL.imp.skinDeep);
    }
    ctx.fillStyle = tG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, bob * 0.35, 9.2 * s, 11.4 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Тёмная ритуальная перевязь на плечах
    ctx.strokeStyle = '#240b16';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-4.5 * s, -7.8 * s);
    ctx.lineTo(4.5 * s, 7.8 * s);
    ctx.stroke();

    // 5. Голова беса: острые уши, изогнутые рожки, пылающие оранжево-красные глаза
    const headX = 2.6 * s;
    const headR = 7.4 * s;

    // Острые уши в стороны
    ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.skinMid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(headX - 1.5 * s, side * 5.2 * s);
      ctx.lineTo(headX - 5.2 * s, side * 12.2 * s);
      ctx.lineTo(headX + 2.2 * s, side * 6.0 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Изогнутые рожки
    for (const side of [-1, 1]) {
      ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.horn;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(headX - 0.5 * s, side * 4.5 * s);
      ctx.quadraticCurveTo(headX - 3.5 * s, side * 13.0 * s, headX + 5.8 * s, side * 12.5 * s);
      ctx.quadraticCurveTo(headX + 0.4 * s, side * 9.5 * s, headX + 2.2 * s, side * 4.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Голова
    const hG = ctx.createRadialGradient(headX + 2 * s, -1.2 * s, 1 * s, headX, 0, headR * 1.1);
    if (hurt) {
      hG.addColorStop(0, '#ffffff');
      hG.addColorStop(1, '#ff9898');
    } else {
      hG.addColorStop(0, PAL.imp.skinHi);
      hG.addColorStop(0.62, PAL.imp.skinMid);
      hG.addColorStop(1, PAL.imp.skinDeep);
    }
    ctx.fillStyle = hG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Злобные горящие оранжево-красные глаза (без shadowBlur)
    const eyeX = headX + headR * 0.54;
    for (const sy of [-1, 1]) {
      const ey = sy * 2.4 * s;
      drawSoftGlow(ctx, eyeX, ey, (3.2 + castPower * 1.6) * s, 'rgba(255, 232, 140, 0.92)', 'rgba(255, 76, 36, 0.55)', 'rgba(200, 12, 32, 0)');
      ctx.fillStyle = '#fff2a6';
      ctx.beginPath();
      ctx.ellipse(eyeX + 0.3 * s, ey, 1.35 * s, 0.9 * s, sy * -0.35, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // Зазубренный огненно-чёрный клинок Чёрта-клинка (imp_blade)
  function drawImpSerratedBlade(ctx, s, hurt, t, heat) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const pulse = 0.5 + 0.5 * Math.sin(t * 15);
    const glow = clamp(0.35 + heat * 0.65, 0, 1);

    // Огненно-багровое свечение вдоль лезвия (без shadowBlur)
    const ag = ctx.createLinearGradient(0, 0, 42 * s, 0);
    ag.addColorStop(0, `rgba(217, 30, 72, ${(0.22 * glow).toFixed(3)})`);
    ag.addColorStop(0.6, `rgba(255, 110, 43, ${(0.34 * glow + pulse * 0.1).toFixed(3)})`);
    ag.addColorStop(1, 'rgba(217, 30, 72, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(4 * s, -5.5 * s);
    ctx.quadraticCurveTo(24 * s, -7.2 * s, 43 * s, 0);
    ctx.quadraticCurveTo(24 * s, 7.2 * s, 4 * s, 5.5 * s);
    ctx.closePath();
    ctx.fill();

    // Рукоять и гарда-рожки
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2 * s;
    ctx.beginPath();
    ctx.moveTo(-9 * s, 0);
    ctx.lineTo(4 * s, 0);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : '#3a1b20';
    ctx.lineWidth = 2.0 * s;
    ctx.stroke();

    // Гарда с загнутыми шипами
    ctx.fillStyle = hurt ? '#ffffff' : PAL.dualDemon.obsMid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(3 * s, -6.8 * s);
    ctx.lineTo(7.5 * s, -4.2 * s);
    ctx.lineTo(5.8 * s, 0);
    ctx.lineTo(7.5 * s, 4.2 * s);
    ctx.lineTo(3 * s, 6.8 * s);
    ctx.lineTo(1.5 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Обсидиановый зазубренный клинок (с тремя зубцами на обухе)
    const bg = ctx.createLinearGradient(4 * s, -4 * s, 38 * s, 4 * s);
    if (hurt) {
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(1, '#ffb0a0');
    } else {
      bg.addColorStop(0, PAL.dualDemon.obsMid);
      bg.addColorStop(0.55, PAL.dualDemon.obsLow);
      bg.addColorStop(1, PAL.dualDemon.obsDeep);
    }
    ctx.fillStyle = bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(5.2 * s, -3.2 * s);
    ctx.lineTo(13 * s, -4.4 * s);
    ctx.lineTo(14.5 * s, -2.2 * s);
    ctx.lineTo(21 * s, -4.2 * s);
    ctx.lineTo(22.5 * s, -2.0 * s);
    ctx.lineTo(29 * s, -3.5 * s);
    ctx.lineTo(39.5 * s, 0);
    ctx.lineTo(29 * s, 3.0 * s);
    ctx.lineTo(5.2 * s, 2.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Раскалённая режущая кромка и руническая жила
    ctx.strokeStyle = heat > 0.45 ? PAL.imp.fireCore : PAL.imp.fireMid;
    ctx.lineWidth = (1.35 + heat * 0.7) * s;
    ctx.beginPath();
    ctx.moveTo(7 * s, 2.1 * s);
    ctx.lineTo(29 * s, 2.3 * s);
    ctx.lineTo(38.5 * s, 0);
    ctx.stroke();

    ctx.strokeStyle = PAL.imp.fireEdge;
    ctx.lineWidth = 1.0 * s;
    ctx.beginPath();
    ctx.moveTo(8 * s, 0);
    ctx.lineTo(30 * s, 0);
    ctx.stroke();

    ctx.restore();
  }

  // Чёрт-клинок (imp_blade) — стремительный рогатый ближник с зазубренным огненно-чёрным клинком
  function drawImpBlade(ctx, e, opts) {
    const s = opts.bodyScale || 1.0;
    const t = opts.gameTime || 0;
    const bob = opts.bob || 0;
    const hurt = (e.hurtFlash || 0) > 0;
    const swingDir = e.swingDir || 1;
    const dur = Math.max(0.01, e.stateDuration || 0.28);
    const prog = clamp((e.stateTimer || 0) / dur, 0, 1);

    let bladeAngle = 0.25 * swingDir;
    let bladeX = 6 * s;
    let bladeY = 9.5 * s;
    let heat = 0.25;
    let bodyLean = 0;

    if (e.state === 'windup') {
      const k = easeInOut(prog);
      bladeAngle = lerp(0.25 * swingDir, -1.65 * swingDir, k);
      bladeX = lerp(6 * s, 1 * s, k);
      bladeY = lerp(9.5 * s, 11.5 * s * swingDir, k);
      heat = 0.55 + k * 0.45;
      bodyLean = -2.2 * k * s;
    } else if (e.state === 'active') {
      const k = easeOut(prog);
      bladeAngle = lerp(-1.55 * swingDir, 1.55 * swingDir, k);
      bladeX = lerp(3 * s, 12 * s, k);
      bladeY = lerp(11 * s * swingDir, -7 * s * swingDir, k);
      heat = 1.0;
      bodyLean = 3.8 * (1 - k * 0.4) * s;
    } else if (e.state === 'recovery') {
      const k = easeOut(prog);
      bladeAngle = lerp(1.55 * swingDir, 0.25 * swingDir, k);
      bladeX = lerp(11 * s, 6 * s, k);
      bladeY = lerp(-6 * s * swingDir, 9.5 * s, k);
      heat = lerp(0.7, 0.25, k);
    }

    const wingFlap = Math.sin(t * 18 + (e.stepPhase || 0)) * 4.6 * s;
    const tailWag = Math.sin(t * 12 + (e.stepPhase || 0) * 0.7) * 5.8 * s;

    ctx.save();
    ctx.translate(bodyLean, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Хлещущий хвост с зазубренным наконечником
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8 * s;
    ctx.beginPath();
    ctx.moveTo(-8 * s, 0);
    ctx.quadraticCurveTo(-17 * s, tailWag * 0.7, -24.5 * s, tailWag);
    ctx.stroke();

    ctx.strokeStyle = hurt ? '#ffffff' : PAL.imp.skinMid;
    ctx.lineWidth = 2.0 * s;
    ctx.stroke();

    ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.fireEdge;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-29.5 * s, tailWag * 1.08);
    ctx.lineTo(-22.5 * s, tailWag - 3.2 * s);
    ctx.lineTo(-24.2 * s, tailWag);
    ctx.lineTo(-22.5 * s, tailWag + 3.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Узкие острые крылья-лезвия (отличают силуэт от мага!)
    for (const side of [-1, 1]) {
      ctx.fillStyle = hurt ? '#ff9988' : PAL.imp.wingMem;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-3 * s, side * 5.2 * s);
      ctx.quadraticCurveTo((-10 - wingFlap * 0.4) * s, side * 18.5 * s, (-22 - wingFlap * 0.55) * s, side * 14.5 * s);
      ctx.lineTo((-14 - wingFlap * 0.3) * s, side * 10.5 * s);
      ctx.lineTo((-16 - wingFlap * 0.35) * s, side * 7.8 * s);
      ctx.lineTo(-7.5 * s, side * 3.6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = PAL.dualDemon.obsMid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4 * s, side * 5.6 * s);
      ctx.lineTo((-19.5 - wingFlap * 0.48) * s, side * 13.8 * s);
      ctx.stroke();
    }

    // 3. Левая рука с коротким когтистым клыком-кинжалом
    ctx.save();
    ctx.translate(6.5 * s, -9.8 * s);
    ctx.rotate(-0.42);
    ctx.fillStyle = hurt ? '#ffffff' : PAL.dualDemon.obsMid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(2 * s, -2.0 * s);
    ctx.lineTo(15.5 * s, 0);
    ctx.lineTo(2 * s, 2.0 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.skinMid;
    ctx.beginPath();
    ctx.arc(0, 0, 3.2 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. Правая рука с зазубренным огненно-чёрным клинком
    ctx.save();
    ctx.translate(bladeX, bladeY);
    ctx.rotate(bladeAngle);
    drawImpSerratedBlade(ctx, s * 0.94, hurt, t, heat);
    ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.skinMid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(0, 0, 3.3 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5. Атлетичный торс беса + обсидиановые шипастые наплечники
    const tG = ctx.createRadialGradient(2 * s, -1.5 * s, 1 * s, 0, 0, 12.5 * s);
    if (hurt) {
      tG.addColorStop(0, '#ffffff');
      tG.addColorStop(1, '#ff8a8a');
    } else {
      tG.addColorStop(0, '#99323e');
      tG.addColorStop(0.58, PAL.imp.skinMid);
      tG.addColorStop(1, PAL.imp.skinDeep);
    }
    ctx.fillStyle = tG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, bob * 0.35, 9.6 * s, 11.8 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Шипастые обсидиановые наплечники (отличительный знак ближника)
    for (const side of [-1, 1]) {
      ctx.fillStyle = hurt ? '#ffffff' : PAL.dualDemon.obsMid;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-4.5 * s, side * 6.8 * s);
      ctx.lineTo(1.5 * s, side * 12.8 * s);
      ctx.lineTo(5.8 * s, side * 7.8 * s);
      ctx.lineTo(0.8 * s, side * 5.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 6. Голова беса: направленные вперёд агрессивные рога + горящие оранжевые глаза
    const headX = 3.0 * s;
    const headR = 7.2 * s;

    // Острые уши
    ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.skinMid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(headX - 1.2 * s, side * 5.0 * s);
      ctx.lineTo(headX - 5.4 * s, side * 11.5 * s);
      ctx.lineTo(headX + 2.0 * s, side * 5.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Длинные острые рога, загнутые вперёд как таран
    for (const side of [-1, 1]) {
      ctx.fillStyle = hurt ? '#ffffff' : PAL.imp.horn;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(headX - 0.8 * s, side * 4.2 * s);
      ctx.quadraticCurveTo(headX + 2.5 * s, side * 13.8 * s, headX + 10.2 * s, side * 9.8 * s);
      ctx.quadraticCurveTo(headX + 3.8 * s, side * 8.6 * s, headX + 2.5 * s, side * 4.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const hG = ctx.createRadialGradient(headX + 2 * s, -1.2 * s, 1 * s, headX, 0, headR * 1.1);
    if (hurt) {
      hG.addColorStop(0, '#ffffff');
      hG.addColorStop(1, '#ff9898');
    } else {
      hG.addColorStop(0, '#99323e');
      hG.addColorStop(0.62, PAL.imp.skinMid);
      hG.addColorStop(1, PAL.imp.skinDeep);
    }
    ctx.fillStyle = hG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(headX, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Пылающие янтарно-огненные глаза
    const eyeX = headX + headR * 0.54;
    for (const sy of [-1, 1]) {
      const ey = sy * 2.3 * s;
      drawSoftGlow(ctx, eyeX, ey, (3.4 + heat * 1.4) * s, 'rgba(255, 240, 168, 0.92)', 'rgba(255, 110, 43, 0.58)', 'rgba(200, 18, 32, 0)');
      ctx.fillStyle = '#fff7bd';
      ctx.beginPath();
      ctx.ellipse(eyeX + 0.3 * s, ey, 1.4 * s, 0.9 * s, sy * -0.4, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // Смерть Чёртика: сдувшийся тлеющий бес в пепле с отброшенным оружием (жезлом или клинком)
  function drawImpDead(ctx, e) {
    const s = 1.0;
    const isBlade = e && e.archetype === 'imp_blade';
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.55);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Тёмная тлеющая лужица пепла
    drawSoftGlow(ctx, 0, 1 * s, 18 * s, 'rgba(130, 26, 44, 0.45)', 'rgba(32, 8, 16, 0.4)', 'rgba(0, 0, 0, 0)');

    // Сложенные рваные крылья
    ctx.fillStyle = PAL.imp.wingMem;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-4 * s, 0, 12 * s, 8.5 * s, 0.2, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Поверженный торс и голова с рожками
    ctx.fillStyle = PAL.imp.skinLow;
    ctx.beginPath();
    ctx.ellipse(1 * s, 0, 9.5 * s, 6.2 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.imp.skinMid;
    ctx.beginPath();
    ctx.arc(9.5 * s, 0.5 * s, 5.2 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Отброшенное погасшее оружие рядом
    ctx.save();
    ctx.translate(-5 * s, 12 * s);
    ctx.rotate(-0.32);
    if (isBlade) {
      ctx.fillStyle = PAL.dualDemon.obsLow;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -2.2 * s);
      ctx.lineTo(18 * s, 0);
      ctx.lineTo(-4 * s, 2.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(18 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = '#4a252a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  // Бес для кат-сцены перерождения Колосса в Демона Пепла (использует ту же модель imp_caster)
  function drawCutsceneImp(ctx, x, y, angle, t, casting) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const fakeImp = {
      id: 'cutscene_imp',
      archetype: 'imp_caster',
      state: casting ? 'windup' : 'idle',
      stateTimer: casting ? 0.5 : 0,
      stateDuration: 0.6,
      hurtFlash: 0,
      stepPhase: t * 11,
      aiLabel: casting ? 'ТЁМНЫЙ ЛУЧ!' : ''
    };
    drawImpCaster(ctx, fakeImp, { bodyScale: 0.92, gameTime: t, bob: Math.sin(t * 14) * 1.4 });
    ctx.restore();
  }

  // =========================================================================
  // ПУБЛИЧНЫЙ ФАСАД
  // =========================================================================
  function handles(arch) {
    return !!(arch && COLOSSUS_ARCHES[arch]);
  }

  function drawModel(ctx, e, opts) {
    if (!e) return;
    const o = opts || {};
    if (e.archetype === 'boss_knight') {
      const form = getColossusForm(e);
      if (form >= 5) {
        drawColossusRedDemon(ctx, e, o);
      } else {
        drawColossusArmoredOrDemon(ctx, e, o, form);
      }
    } else if (e.archetype === 'imp_caster') {
      drawImpCaster(ctx, e, o);
    } else if (e.archetype === 'imp_blade') {
      drawImpBlade(ctx, e, o);
    }
  }

  function drawDead(ctx, e) {
    if (!e) return;
    if (e.archetype === 'boss_knight') {
      drawColossusDead(ctx, e);
    } else if (e.archetype === 'imp_caster' || e.archetype === 'imp_blade') {
      drawImpDead(ctx, e);
    }
  }

  window.ColossusRenderer = {
    handles,
    drawModel,
    drawDead,
    drawCutsceneImp
  };
})();
