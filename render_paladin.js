// РЕНДЕР ЛИНЕЙКИ ПАЛАДИНА СВЕТА: ПАЛАДИН СВЕТА (3 ФАЗЫ) И СВЯЩЕННИК СВЕТА
// Чистый Canvas (без PNG), вид сверху, локальные координаты уже повёрнуты по e.angle (+X — вперёд).
// Только визуал: читает уже сериализуемые поля (paladinPhase, paladinHasShield, paladinShieldHp,
// paladinGiantActive, state, stateTimer, stateDuration, attackType, swingDir, blocking, hurtFlash,
// stepPhase, vx, vy, aiLabel) и opts.paladinThrownSpear.
(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#1a1410';

  // Палитры с концепт-листа Паладина Света
  const STEEL = {
    hi: '#f4f6f9',
    light: '#dcdfe5',
    mid: '#b4bac4',
    low: '#7c828f',
    deep: '#454a54'
  };
  const GOLD = {
    bright: '#fff7d4',
    hi: '#f7de88',
    mid: '#d8ab4c',
    low: '#9c6e22',
    deep: '#5c3d0e'
  };
  const CLOTH = {
    hi: '#faf6ec',
    mid: '#e8e0cc',
    low: '#c4b89c',
    deep: '#877a62'
  };
  const LEATHER = {
    hi: '#8c3732',
    mid: '#63221f',
    deep: '#381210'
  };

  const PALADIN_ARCHES = {
    miniboss_paladin: true,
    priest_light: true
  };

  // Локальный визуальный таймер вспышки каста у Священника (без изменения игровой логики)
  const priestCastAnim = new Map();

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOut(t) {
    return 1 - (1 - t) * (1 - t);
  }

  // =========================================================================
  // КЭШ ГРАДИЕНТОВ (координаты фиксированы в локальном пространстве элемента)
  // =========================================================================
  const gradCaches = new WeakMap();

  function cachedGrad(ctx, key, make) {
    let m = gradCaches.get(ctx);
    if (!m) {
      m = new Map();
      gradCaches.set(ctx, m);
    }
    let g = m.get(key);
    if (!g) {
      g = make();
      m.set(key, g);
    }
    return g;
  }

  function linGrad(ctx, key, x0, y0, x1, y1, stops) {
    return cachedGrad(ctx, key, () => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      for (const [o, c] of stops) g.addColorStop(o, c);
      return g;
    });
  }

  function radGrad(ctx, key, x0, y0, r0, x1, y1, r1, stops) {
    return cachedGrad(ctx, key, () => {
      const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
      for (const [o, c] of stops) g.addColorStop(o, c);
      return g;
    });
  }

  // Мягкое радиальное свечение без shadowBlur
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

  // Фирменный золотой крест Паладина (расширяющиеся концы + точка в перекрестии)
  function drawPaladinCross(ctx, x, y, lenX, lenY, thickness, color, strokeColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || GOLD.hi;
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 0.85;
    }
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
    if (strokeColor) ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // АУРА ЗОЛОТЫХ РУН (ФАЗА II И III)
  // =========================================================================
  function drawRuneAura(ctx, s, phase, t, isCast) {
    const isP3 = phase >= 3;
    const r = (isP3 ? 27.5 : 25.5) * s;
    const pulse = 0.72 + 0.28 * Math.sin(t * (isP3 ? 6.5 : 5.2));
    const baseA = isCast ? 0.92 : isP3 ? 0.78 : 0.68;

    ctx.save();
    // Мягкий золотой ореол на земле
    drawSoftGlow(
      ctx,
      0,
      0,
      r * 1.25,
      `rgba(255, 240, 168, ${(isP3 ? 0.24 : 0.16) * pulse})`,
      `rgba(255, 206, 84, ${(isP3 ? 0.14 : 0.1) * pulse})`,
      'rgba(255, 190, 50, 0)'
    );

    // Внешнее вращающееся рунное кольцо
    ctx.save();
    ctx.rotate(t * (isP3 ? 0.65 : 0.45));
    ctx.strokeStyle = `rgba(255, 224, 118, ${baseA * pulse * 0.78})`;
    ctx.lineWidth = (isP3 ? 2.1 : 1.7) * Math.min(1.25, s * 0.8);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    // Внутренний пунктирный обод
    ctx.strokeStyle = `rgba(255, 246, 196, ${baseA * pulse * 0.62})`;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4 * s, 3.5 * s]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // 8 стилизованных золотых рун по окружности
    const runeCount = 8;
    ctx.strokeStyle = `rgba(255, 244, 184, ${baseA * pulse})`;
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    for (let i = 0; i < runeCount; i++) {
      const a = (TAU / runeCount) * i;
      const rx = Math.cos(a) * r * 0.92;
      const ry = Math.sin(a) * r * 0.92;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a + PI * 0.5);
      const sz = 2.6 * s;
      ctx.beginPath();
      if (i % 3 === 0) {
        // Крестовая руна
        ctx.moveTo(0, -sz);
        ctx.lineTo(0, sz);
        ctx.moveTo(-sz * 0.7, -sz * 0.2);
        ctx.lineTo(sz * 0.7, -sz * 0.2);
      } else if (i % 3 === 1) {
        // Ромб-искра
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.65, 0);
        ctx.lineTo(0, sz);
        ctx.lineTo(-sz * 0.65, 0);
        ctx.closePath();
      } else {
        // Угловой глиф
        ctx.moveTo(-sz * 0.6, sz * 0.8);
        ctx.lineTo(0, -sz * 0.9);
        ctx.lineTo(sz * 0.6, sz * 0.8);
        ctx.moveTo(-sz * 0.45, sz * 0.15);
        ctx.lineTo(sz * 0.45, sz * 0.15);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Встречно вращающиеся искры-лепестки света
    for (let k = 0; k < (isP3 ? 6 : 4); k++) {
      const ang = -t * 1.15 + (TAU / (isP3 ? 6 : 4)) * k;
      const rad = r * (0.72 + 0.14 * Math.sin(t * 4 + k * 1.7));
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      ctx.fillStyle = `rgba(255, 250, 210, ${0.55 + 0.35 * Math.sin(t * 7 + k)})`;
      ctx.beginPath();
      ctx.arc(px, py, (isP3 ? 2.1 : 1.7) * Math.min(1.2, s * 0.75), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // БЕЛЫЙ ПЛАЩ ПАЛАДИНА С ЗОЛОТЫМ УЗОРОМ И ПОТРЁПАННЫМ КРАЕМ
  // =========================================================================
  function drawPaladinCloak(ctx, s, phase, sway, moveK, hurt) {
    const isP3 = phase >= 3;
    const cloakLen = (isP3 ? 21.5 : 19.5) * s + moveK * 3.5 * s;
    const cloakW = (isP3 ? 17.8 : 16.5) * s;

    ctx.save();
    const g = hurt
      ? '#ffffff'
      : linGrad(ctx, isP3 ? 'pal_cloak_p3' : 'pal_cloak_p1', -26, 0, 4, 0, [
          [0, isP3 ? '#d8c89c' : CLOTH.deep],
          [0.28, isP3 ? '#efe6ce' : CLOTH.low],
          [0.68, isP3 ? '#fbf6e8' : CLOTH.mid],
          [1, CLOTH.hi]
        ]);
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(-2.5 * s, -cloakW * 0.8);
    ctx.quadraticCurveTo(-cloakLen * 0.58, -cloakW * 1.02, -cloakLen, -cloakW * 0.62 + sway * 0.55);
    // Лёгкий потрёпанный подол (вырезки как на концепт-листе)
    ctx.lineTo(-cloakLen - 2.6 * s, -cloakW * 0.36 + sway * 0.72);
    ctx.lineTo(-cloakLen + 1.8 * s, -cloakW * 0.18 + sway * 0.68);
    ctx.lineTo(-cloakLen - 3.4 * s, sway * 0.85);
    ctx.lineTo(-cloakLen + 1.6 * s, cloakW * 0.2 + sway * 0.68);
    ctx.lineTo(-cloakLen - 2.4 * s, cloakW * 0.4 + sway * 0.72);
    ctx.lineTo(-cloakLen, cloakW * 0.62 + sway * 0.55);
    ctx.quadraticCurveTo(-cloakLen * 0.58, cloakW * 1.02, -2.5 * s, cloakW * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Внутренние складки ткани
    ctx.strokeStyle = 'rgba(110, 96, 74, 0.36)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-5.5 * s, -5.5 * s);
    ctx.quadraticCurveTo(-cloakLen * 0.55, -7 * s + sway * 0.3, -cloakLen + 1 * s, -cloakW * 0.38 + sway * 0.62);
    ctx.moveTo(-5.5 * s, 5.5 * s);
    ctx.quadraticCurveTo(-cloakLen * 0.55, 7 * s + sway * 0.3, -cloakLen + 1 * s, cloakW * 0.38 + sway * 0.62);
    ctx.stroke();

    // Золотая вышитая кайма по подолу
    ctx.strokeStyle = hurt ? '#ffffff' : isP3 ? GOLD.bright : GOLD.mid;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-cloakLen * 0.72, -cloakW * 0.72 + sway * 0.32);
    ctx.quadraticCurveTo(-cloakLen + 2.2 * s, -cloakW * 0.32 + sway * 0.55, -cloakLen + 0.5 * s, sway * 0.7);
    ctx.quadraticCurveTo(-cloakLen + 2.2 * s, cloakW * 0.32 + sway * 0.55, -cloakLen * 0.72, cloakW * 0.72 + sway * 0.32);
    ctx.stroke();

    // Золотой декоративный крест-узор на спине плаща
    if (!hurt) {
      drawPaladinCross(ctx, -cloakLen * 0.56, sway * 0.32, 3.2 * s, 2.2 * s, 1.35 * s, GOLD.mid, null);
    }
    ctx.restore();
  }

  // =========================================================================
  // АНГЕЛЬСКИЕ КРЫЛЬЯ СВЕТА (ФАЗА III — ВОСКРЕСШИЙ ПАЛАДИН)
  // =========================================================================
  function drawPaladinWings(ctx, s, t, spreadBonus, hurt) {
    const flap = Math.sin(t * 3.8) * 0.08 + spreadBonus * 0.24;
    const pulse = 0.8 + 0.2 * Math.sin(t * 6.2);

    ctx.save();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(-5.5 * s, side * 6.5 * s);
      ctx.rotate(side * (-0.32 - flap));

      // Мягкий золотой ореол позади крыла (без shadowBlur)
      drawSoftGlow(
        ctx,
        -12 * s,
        side * 16 * s,
        24 * s,
        `rgba(255, 248, 198, ${0.34 * pulse})`,
        `rgba(255, 214, 92, ${0.18 * pulse})`,
        'rgba(255, 200, 60, 0)'
      );

      // 1. Внешний веер длинных перьев (6 перьев)
      for (let i = 0; i < 6; i++) {
        const k = i / 5; // 0 — передний край (самое длинное), 1 — заднее короткое
        const ang = side * (0.28 + k * 0.88);
        const len = lerp(31, 16, k) * s;
        const wid = lerp(4.1, 2.9, k) * s;
        ctx.save();
        ctx.rotate(ang);
        const fg = ctx.createLinearGradient(0, 0, -len, 0);
        if (hurt) {
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(1, '#fff6d8');
        } else {
          fg.addColorStop(0, '#ffe89a');
          fg.addColorStop(0.45, '#fff7d4');
          fg.addColorStop(0.85, 'rgba(255, 250, 224, 0.92)');
          fg.addColorStop(1, 'rgba(255, 232, 146, 0.45)');
        }
        ctx.fillStyle = fg;
        ctx.strokeStyle = 'rgba(182, 128, 34, 0.72)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-len * 0.48, side * wid, -len, side * wid * 0.25);
        ctx.quadraticCurveTo(-len * 0.55, -side * wid * 0.45, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светлая ось пера
        ctx.strokeStyle = 'rgba(255, 255, 240, 0.75)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-2 * s, 0);
        ctx.lineTo(-len * 0.82, side * wid * 0.22);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Средний ярус золотых перьев (5 перьев)
      for (let i = 0; i < 5; i++) {
        const k = i / 4;
        const ang = side * (0.2 + k * 0.78);
        const len = lerp(21, 11, k) * s;
        const wid = lerp(3.4, 2.4, k) * s;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = hurt ? '#ffffff' : GOLD.bright;
        ctx.strokeStyle = 'rgba(156, 110, 34, 0.85)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-len * 0.5, side * wid, -len, side * wid * 0.15);
        ctx.quadraticCurveTo(-len * 0.52, -side * wid * 0.4, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 3. Золотой «сустав» основания крыла
      ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(-2.5 * s, side * 3.5 * s, 6.2 * s, 3.2 * s, side * 0.45, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }

  // =========================================================================
  // РОСТОВОЙ БЕЛО-ЗОЛОТОЙ ЩИТ ПАЛАДИНА (ФАЗА I, ВИД СВЕРХУ / С РЕБРА)
  // =========================================================================
  function drawPaladinShield(ctx, s, hurt, isBlocking, isDash, isCast) {
    ctx.save();
    const span = 18.2 * s; // Внушительный ростовой щит
    const curve = 6.8 * s;
    const thick = 6.0 * s;
    const glowing = isBlocking || isDash || isCast;

    // Мягкое золотое свечение при блоке / таране / касте (без shadowBlur)
    if (glowing) {
      drawSoftGlow(
        ctx,
        curve * 0.5,
        0,
        span * 1.18,
        isDash ? 'rgba(255, 246, 178, 0.44)' : 'rgba(255, 232, 132, 0.34)',
        'rgba(255, 212, 86, 0.16)',
        'rgba(255, 200, 60, 0)'
      );
    }

    // 1. Основная изогнутая бело-эмалевая пластина-дуга
    const shG = ctx.createLinearGradient(-thick, -span, curve + 3 * s, span);
    if (hurt) {
      shG.addColorStop(0, '#ffffff');
      shG.addColorStop(1, '#fff2d0');
    } else {
      shG.addColorStop(0, CLOTH.low);
      shG.addColorStop(0.28, CLOTH.hi);
      shG.addColorStop(0.5, '#ffffff');
      shG.addColorStop(0.75, CLOTH.mid);
      shG.addColorStop(1, CLOTH.deep);
    }
    ctx.fillStyle = shG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-2.6 * s, -span);
    ctx.quadraticCurveTo(curve, -span * 0.48, curve + 2.0 * s, 0);
    ctx.quadraticCurveTo(curve, span * 0.48, -2.6 * s, span);
    ctx.lineTo(-thick * 0.95, span * 0.86);
    ctx.quadraticCurveTo(curve - thick * 0.9, span * 0.42, curve - thick + 1.4 * s, 0);
    ctx.quadraticCurveTo(curve - thick * 0.9, -span * 0.42, -thick * 0.95, -span * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Богатая золотая кайма по внешнему ребру
    ctx.strokeStyle = glowing ? GOLD.bright : GOLD.mid;
    ctx.lineWidth = 2.5 * Math.min(1.25, s * 0.8);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2.2 * s, -span * 0.96);
    ctx.quadraticCurveTo(curve + 0.2 * s, -span * 0.46, curve + 2.1 * s, 0);
    ctx.quadraticCurveTo(curve + 0.2 * s, span * 0.46, -2.2 * s, span * 0.96);
    ctx.stroke();

    // Внутренний золотой рельеф креста-умбона на центре дуги
    ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
    ctx.strokeStyle = GOLD.deep;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.ellipse(curve - 1.1 * s, 0, 2.8 * s, 4.8 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Продольная золотая перекладина креста вдоль дуги
    ctx.strokeStyle = GOLD.mid;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(curve - 2.6 * s, -span * 0.56);
    ctx.quadraticCurveTo(curve - 0.6 * s, 0, curve - 2.6 * s, span * 0.56);
    ctx.stroke();

    // Центральный золотой самоцвет/заклёпка
    ctx.fillStyle = GOLD.bright;
    ctx.beginPath();
    ctx.arc(curve - 0.8 * s, 0, 1.5 * s, 0, TAU);
    ctx.fill();

    // Золотые заклёпки по краям щита
    ctx.fillStyle = GOLD.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    for (const ry of [-0.72, -0.38, 0.38, 0.72]) {
      const y = span * ry;
      const x = (1 - ry * ry) * (curve - 1.5 * s) - 0.8 * s;
      ctx.beginPath();
      ctx.arc(x, y, 1.25 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // ТЯЖЁЛАЯ ЗОЛОТАЯ БУЛАВА (ФАЗА I — ОДНОРУЧНАЯ, ФАЗА II — ДВУРУЧНАЯ)
  // =========================================================================
  function drawPaladinMace(ctx, s, twoHanded, hurt, glowPower) {
    ctx.save();
    const shaftStart = twoHanded ? -18 * s : -11 * s;
    const shaftLen = twoHanded ? 56 * s : 48 * s;
    const headX = shaftStart + shaftLen;
    const shaftH = (twoHanded ? 4.4 : 3.9) * s;

    // 1. Бордово-коричневая кожаная рукоять с перекрёстной обмоткой
    const gripG = ctx.createLinearGradient(0, -shaftH, 0, shaftH);
    gripG.addColorStop(0, hurt ? '#ffffff' : LEATHER.hi);
    gripG.addColorStop(0.55, hurt ? '#ffeedd' : LEATHER.mid);
    gripG.addColorStop(1, LEATHER.deep);
    ctx.fillStyle = gripG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect
      ? ctx.roundRect(shaftStart, -shaftH * 0.5, shaftLen, shaftH, 1.8 * s)
      : ctx.rect(shaftStart, -shaftH * 0.5, shaftLen, shaftH);
    ctx.fill();
    ctx.stroke();

    // Перекрёстная обмотка рукояти
    if (!hurt) {
      ctx.strokeStyle = 'rgba(26, 14, 12, 0.55)';
      ctx.lineWidth = 1.1;
      for (let x = shaftStart + 5 * s; x < headX - 10 * s; x += 5.5 * s) {
        ctx.beginPath();
        ctx.moveTo(x, -shaftH * 0.45);
        ctx.lineTo(x + 3 * s, shaftH * 0.45);
        ctx.stroke();
      }
    }

    // Золотой тыльник-яблоко и муфты-кольца
    ctx.fillStyle = hurt ? '#ffffff' : GOLD.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    // Тыльник с коротким шипом
    ctx.beginPath();
    ctx.moveTo(shaftStart - 4.2 * s, 0);
    ctx.lineTo(shaftStart + 0.5 * s, -shaftH * 0.78);
    ctx.lineTo(shaftStart + 3.2 * s, -shaftH * 0.68);
    ctx.lineTo(shaftStart + 3.2 * s, shaftH * 0.68);
    ctx.lineTo(shaftStart + 0.5 * s, shaftH * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотая муфта под головой булавы
    ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
    ctx.fillRect(headX - 6.5 * s, -shaftH * 0.78, 5.2 * s, shaftH * 1.56);
    ctx.strokeRect(headX - 6.5 * s, -shaftH * 0.78, 5.2 * s, shaftH * 1.56);

    // 2. Свечение рун на голове булавы (во II фазе или при спец-атаках)
    if (glowPower > 0.05) {
      drawSoftGlow(
        ctx,
        headX + 5.5 * s,
        0,
        (twoHanded ? 22 : 17) * s,
        `rgba(255, 246, 184, ${0.42 * glowPower})`,
        `rgba(255, 206, 76, ${0.22 * glowPower})`,
        'rgba(255, 190, 50, 0)'
      );
    }

    // 3. Массивная гранёная золотая боевая часть (как на концепт-листе!)
    const hw = (twoHanded ? 12.2 : 10.6) * s; // Длина блока по X
    const hh = (twoHanded ? 10.8 : 9.4) * s; // Полувысота блока по Y
    const cx = headX + hw * 0.42;

    // Короткие пирамидальные шипы (с торца и по бокам)
    ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    // Передний шип
    ctx.beginPath();
    ctx.moveTo(cx + hw * 0.48, -3.2 * s);
    ctx.lineTo(cx + hw * 0.48 + 5.6 * s, 0);
    ctx.lineTo(cx + hw * 0.48, 3.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Боковые шипы
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx - 3.0 * s, sy * hh);
      ctx.lineTo(cx, sy * (hh + 4.4 * s));
      ctx.lineTo(cx + 3.0 * s, sy * hh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Основной гранёный молото-булавный блок
    const headG = ctx.createLinearGradient(cx - hw * 0.5, -hh, cx + hw * 0.5, hh);
    if (hurt) {
      headG.addColorStop(0, '#ffffff');
      headG.addColorStop(1, '#fff2c8');
    } else {
      headG.addColorStop(0, GOLD.bright);
      headG.addColorStop(0.32, GOLD.hi);
      headG.addColorStop(0.68, GOLD.mid);
      headG.addColorStop(1, GOLD.low);
    }
    ctx.fillStyle = headG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.52, -hh * 0.72);
    ctx.lineTo(cx - hw * 0.28, -hh);
    ctx.lineTo(cx + hw * 0.28, -hh);
    ctx.lineTo(cx + hw * 0.52, -hh * 0.72);
    ctx.lineTo(cx + hw * 0.52, hh * 0.72);
    ctx.lineTo(cx + hw * 0.28, hh);
    ctx.lineTo(cx - hw * 0.28, hh);
    ctx.lineTo(cx - hw * 0.52, hh * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Внутренняя рельефная грань и золотой крест-гравировка
    if (!hurt) {
      ctx.strokeStyle = GOLD.deep;
      ctx.lineWidth = 1.15;
      ctx.strokeRect(cx - hw * 0.34, -hh * 0.62, hw * 0.68, hh * 1.24);
      // Яркий блик верхней грани
      ctx.fillStyle = 'rgba(255, 252, 232, 0.55)';
      ctx.fillRect(cx - hw * 0.28, -hh * 0.55, hw * 0.56, hh * 0.36);
      drawPaladinCross(ctx, cx, 0, 3.2 * s, 4.2 * s, 1.3 * s, GOLD.bright, GOLD.deep);
    }
    ctx.restore();
  }

  // =========================================================================
  // ЗОЛОТОЕ КОПЬЁ СВЕТА (ФАЗА III — ВОСКРЕСШИЙ ПАЛАДИН)
  // =========================================================================
  function drawPaladinSpear(ctx, s, hurt, giantMult, t) {
    ctx.save();
    const gm = giantMult || 1.0;
    const shaftStart = -22 * s * (gm > 1 ? 1.15 : 1);
    const shaftLen = 62 * s * gm;
    const tipStart = shaftStart + shaftLen;
    const bladeLen = 29 * s * gm;
    const shaftH = 3.4 * s * (gm > 1 ? 1.45 : 1);
    const pulse = 0.78 + 0.22 * Math.sin(t * 9);

    // 1. Ореол Света вокруг наконечника (без shadowBlur)
    drawSoftGlow(
      ctx,
      tipStart + bladeLen * 0.45,
      0,
      bladeLen * (gm > 1 ? 0.95 : 0.82),
      `rgba(255, 253, 224, ${(gm > 1 ? 0.55 : 0.36) * pulse})`,
      `rgba(255, 218, 96, ${(gm > 1 ? 0.32 : 0.2) * pulse})`,
      'rgba(255, 198, 60, 0)'
    );

    // 2. Резное золотое древко
    const shG = ctx.createLinearGradient(0, -shaftH, 0, shaftH);
    shG.addColorStop(0, hurt ? '#ffffff' : GOLD.bright);
    shG.addColorStop(0.45, hurt ? '#fff6dc' : GOLD.mid);
    shG.addColorStop(1, GOLD.deep);
    ctx.fillStyle = shG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.rect(shaftStart, -shaftH * 0.5, shaftLen, shaftH);
    ctx.fill();
    ctx.stroke();

    // Заострённый золотой тыльник
    ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
    ctx.beginPath();
    ctx.moveTo(shaftStart - 8 * s, 0);
    ctx.lineTo(shaftStart + 1 * s, -shaftH * 0.85);
    ctx.lineTo(shaftStart + 4 * s, 0);
    ctx.lineTo(shaftStart + 1 * s, shaftH * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Декоративные кольца на древке
    ctx.fillStyle = GOLD.bright;
    for (const k of [0.22, 0.55, 0.85]) {
      const rx = shaftStart + shaftLen * k;
      ctx.fillRect(rx - 1.4 * s, -shaftH * 0.78, 2.8 * s, shaftH * 1.56);
      ctx.strokeRect(rx - 1.4 * s, -shaftH * 0.78, 2.8 * s, shaftH * 1.56);
    }

    // 3. Резная крестообразная / крылатая гарда (как на концепте)
    const guardW = 10.5 * s * (gm > 1 ? 1.55 : 1);
    ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(tipStart - 7 * s * (gm > 1 ? 1.3 : 1), 0);
    ctx.lineTo(tipStart - 2.5 * s, -guardW * 0.45);
    ctx.lineTo(tipStart - 6 * s * (gm > 1 ? 1.3 : 1), -guardW);
    ctx.lineTo(tipStart + 2.5 * s, -guardW * 0.34);
    ctx.lineTo(tipStart + 6 * s, 0);
    ctx.lineTo(tipStart + 2.5 * s, guardW * 0.34);
    ctx.lineTo(tipStart - 6 * s * (gm > 1 ? 1.3 : 1), guardW);
    ctx.lineTo(tipStart - 2.5 * s, guardW * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Длинный сияющий наконечник Копья Света
    const bw = 6.2 * s * (gm > 1 ? 1.65 : 1);
    const blG = ctx.createLinearGradient(tipStart, 0, tipStart + bladeLen, 0);
    if (hurt) {
      blG.addColorStop(0, '#ffffff');
      blG.addColorStop(1, '#ffffff');
    } else {
      blG.addColorStop(0, GOLD.hi);
      blG.addColorStop(0.35, GOLD.bright);
      blG.addColorStop(0.75, '#fffef2');
      blG.addColorStop(1, '#ffffff');
    }
    ctx.fillStyle = blG;
    ctx.strokeStyle = GOLD.low;
    ctx.lineWidth = gm > 1 ? 2.2 : 1.55;
    ctx.beginPath();
    ctx.moveTo(tipStart - 1 * s, 0);
    ctx.lineTo(tipStart + bladeLen * 0.24, -bw);
    ctx.lineTo(tipStart + bladeLen, 0);
    ctx.lineTo(tipStart + bladeLen * 0.24, bw);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Яркая световая жила по центру клинка
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = gm > 1 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(tipStart + 2 * s, 0);
    ctx.lineTo(tipStart + bladeLen * 0.92, 0);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // МАССИВНЫЕ НАПЛЕЧНИКИ С ЗОЛОТЫМИ ЛЬВИНЫМИ РЕЛЬЕФАМИ
  // =========================================================================
  function drawPaladinPauldrons(ctx, s, phase, hurt) {
    const isP3 = phase >= 3;
    const rx = 7.4 * s;
    const ry = 6.6 * s;

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(1.2 * s, side * 12.6 * s);
      ctx.rotate(side * 0.22);

      // Основа наплечника (белая сталь в I–II, чистое золото в III)
      const pg = ctx.createRadialGradient(-1.5 * s, -side * 1.5 * s, 1, 0, 0, rx * 1.15);
      if (hurt) {
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(1, '#ffeec8');
      } else if (isP3) {
        pg.addColorStop(0, GOLD.bright);
        pg.addColorStop(0.5, GOLD.hi);
        pg.addColorStop(1, GOLD.low);
      } else {
        pg.addColorStop(0, STEEL.hi);
        pg.addColorStop(0.52, STEEL.mid);
        pg.addColorStop(1, STEEL.deep);
      }
      ctx.fillStyle = pg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Широкая золотая окантовка по внешнему краю
      ctx.strokeStyle = hurt ? '#ffffff' : isP3 ? GOLD.bright : GOLD.hi;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.84, ry * 0.84, 0, 0, TAU);
      ctx.stroke();

      // Золотой львиный рельеф (грива + выпуклая морда)
      if (!hurt) {
        ctx.fillStyle = isP3 ? GOLD.bright : GOLD.mid;
        ctx.strokeStyle = GOLD.deep;
        ctx.lineWidth = 0.85;
        // Лучики гривы
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (TAU / 8) * k;
          const rOut = 4.6 * s;
          const rIn = 2.8 * s;
          const xOut = Math.cos(a) * rOut;
          const yOut = Math.sin(a) * rOut;
          const xIn = Math.cos(a + TAU / 16) * rIn;
          const yIn = Math.sin(a + TAU / 16) * rIn;
          if (k === 0) ctx.moveTo(xOut, yOut);
          else ctx.lineTo(xOut, yOut);
          ctx.lineTo(xIn, yIn);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Центр львиного рельефа
        ctx.fillStyle = GOLD.hi;
        ctx.beginPath();
        ctx.arc(0.5 * s, 0, 2.2 * s, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // ЗОЛОТОЙ ЛУЧИСТЫЙ НИМБ ЗА ГОЛОВОЙ (ВСЕ 3 ФАЗЫ)
  // =========================================================================
  function drawPaladinHalo(ctx, s, phase, t, dimFactor) {
    const isP3 = phase >= 3;
    const isP2 = phase === 2;
    const dim = dimFactor !== undefined ? dimFactor : 1.0;
    const pulse = (0.78 + 0.22 * Math.sin(t * (isP3 ? 7 : 5))) * dim;
    const r = (isP3 ? 13.8 : isP2 ? 12.6 : 11.6) * s;
    const cx = -3.4 * s; // Смещён чуть за затылок, как на концепте

    ctx.save();
    ctx.translate(cx, 0);

    // Мягкий световой ореол нимба
    if (pulse > 0.08) {
      drawSoftGlow(
        ctx,
        0,
        0,
        r * 1.45,
        `rgba(255, 250, 206, ${(isP3 ? 0.36 : isP2 ? 0.24 : 0.16) * pulse})`,
        `rgba(255, 214, 92, ${(isP3 ? 0.18 : 0.1) * pulse})`,
        'rgba(255, 198, 60, 0)'
      );
    }

    // Кольцо нимба
    ctx.strokeStyle = isP3
      ? `rgba(255, 248, 196, ${0.95 * pulse})`
      : `rgba(247, 218, 122, ${0.9 * pulse})`;
    ctx.lineWidth = (isP3 ? 2.5 : 2.0) * Math.min(1.2, s * 0.8);
    ctx.beginPath();
    ctx.arc(0, 0, r, PI * 0.32, PI * 1.68);
    ctx.stroke();

    // Острые лучи света по дуге нимба (7–9 лучей)
    const rayCount = isP3 ? 9 : 7;
    ctx.fillStyle = isP3
      ? `rgba(255, 252, 224, ${0.95 * pulse})`
      : `rgba(252, 224, 128, ${0.88 * pulse})`;
    ctx.strokeStyle = `rgba(148, 102, 26, ${0.75 * dim})`;
    ctx.lineWidth = 0.85;
    for (let i = 0; i < rayCount; i++) {
      const k = i / (rayCount - 1);
      const a = lerp(PI * 0.42, PI * 1.58, k);
      const isMain = i === Math.floor(rayCount * 0.5) || i % 2 === 0;
      const rayLen = (isMain ? (isP3 ? 6.8 : 5.4) : 3.6) * s;
      const baseHalf = (isMain ? 1.55 : 1.1) * s;
      const bx = Math.cos(a) * r;
      const by = Math.sin(a) * r;
      const tx = Math.cos(a) * (r + rayLen);
      const ty = Math.sin(a) * (r + rayLen);
      const nx = -Math.sin(a) * baseHalf;
      const ny = Math.cos(a) * baseHalf;
      ctx.beginPath();
      ctx.moveTo(bx + nx, by + ny);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx - nx, by - ny);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // ШЛЕМ ПАЛАДИНА С Т-ОБРАЗНЫМ ЗАБРАЛОМ (В ФАЗЕ III — С ЗОЛОТЫМИ КРЫЛЬЯМИ)
  // =========================================================================
  function drawPaladinHelm(ctx, s, phase, hurt, t) {
    const isP3 = phase >= 3;
    const hr = 9.0 * s;

    ctx.save();
    ctx.translate(2.0 * s, 0);

    // В III фазе — золотые крылья-украшения по бокам шлема
    if (isP3) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = hurt ? '#ffffff' : GOLD.bright;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(1.5 * s, side * (hr * 0.72));
        ctx.quadraticCurveTo(-4 * s, side * (hr * 1.48), -11.5 * s, side * (hr * 1.32));
        ctx.lineTo(-7.5 * s, side * (hr * 0.96));
        ctx.lineTo(-10.2 * s, side * (hr * 0.82));
        ctx.quadraticCurveTo(-4 * s, side * (hr * 0.62), 0.5 * s, side * (hr * 0.52));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Купол шлема
    const hg = ctx.createRadialGradient(-2.2 * s, -2.2 * s, 1, 0, 0, hr * 1.15);
    if (hurt) {
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(1, '#fff0c8');
    } else if (isP3) {
      hg.addColorStop(0, '#fffce6');
      hg.addColorStop(0.45, GOLD.hi);
      hg.addColorStop(0.85, GOLD.mid);
      hg.addColorStop(1, GOLD.deep);
    } else {
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(0.42, STEEL.light);
      hg.addColorStop(0.82, STEEL.low);
      hg.addColorStop(1, STEEL.deep);
    }
    ctx.fillStyle = hg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 0, hr * 1.06, hr * 0.94, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Золотой обод/кайма по краю шлема
    ctx.strokeStyle = hurt ? '#ffffff' : isP3 ? GOLD.bright : GOLD.mid;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, hr * 0.88, -1.25, 1.25);
    ctx.stroke();

    // Центральный золотой гребень на макушке
    ctx.fillStyle = hurt ? '#ffffff' : isP3 ? GOLD.bright : GOLD.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-hr * 0.95, 0);
    ctx.lineTo(-hr * 0.25, -1.7 * s);
    ctx.lineTo(hr * 0.62, -1.1 * s);
    ctx.lineTo(hr * 0.85, 0);
    ctx.lineTo(hr * 0.62, 1.1 * s);
    ctx.lineTo(-hr * 0.25, 1.7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Т-образное забрало спереди (+X)
    ctx.fillStyle = '#151110';
    ctx.beginPath();
    // Поперечная прорезь глаз
    ctx.moveTo(hr * 0.56, -hr * 0.48);
    ctx.quadraticCurveTo(hr * 0.94, 0, hr * 0.56, hr * 0.48);
    ctx.lineTo(hr * 0.42, hr * 0.36);
    ctx.quadraticCurveTo(hr * 0.72, 0, hr * 0.42, -hr * 0.36);
    ctx.closePath();
    ctx.fill();
    // Продольная вертикальная прорезь Т-забрала
    ctx.fillRect(hr * 0.58, -1.05 * s, hr * 0.42, 2.1 * s);

    // Сияющие золотые глаза внутри забрала
    const eyePulse = 0.78 + 0.22 * Math.sin(t * 7.5);
    const eyeCol = isP3
      ? `rgba(255, 254, 224, ${eyePulse})`
      : `rgba(255, 230, 128, ${0.9 * eyePulse})`;
    ctx.fillStyle = eyeCol;
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(hr * 0.68, sy * hr * 0.22, 1.6 * s, 1.15 * s, sy * 0.25, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // ГЛАВНЫЙ РЕНДЕР ПАЛАДИНА СВЕТА (ВСЕ 3 ФАЗЫ)
  // =========================================================================
  function drawPaladin(ctx, e, opts) {
    const t = opts.gameTime || 0;
    const phase = clamp(e.paladinPhase || 1, 1, 3);
    const s = opts.bodyScale || (phase >= 3 ? 1.78 : 1.35);
    const hurt = (e.hurtFlash || 0) > 0;
    const hasShield = phase === 1 && e.paladinHasShield !== false;
    const isBlocking = e.state === 'guard' || !!e.blocking;
    const isDash = e.state === 'paladin_dash';
    const isCast = e.state === 'paladin_cast';
    const isWindup = e.state === 'windup';
    const isActive = e.state === 'active';
    const isRecovery = e.state === 'recovery';
    const isStagger = e.state === 'stagger';
    const dur = Math.max(0.01, opts.dur || e.stateDuration || 0.4);
    const prog = clamp((e.stateTimer || 0) / dur, 0, 1);
    const swingDir = e.swingDir === -1 ? -1 : 1;
    const attackType = e.attackType || 'light';
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const moveK = clamp(speed / 130, 0, 1);
    const stepSin = Math.sin(e.stepPhase || 0);
    const breath = Math.sin(t * (phase >= 3 ? 3.2 : 2.5));
    const sway = Math.sin((e.stepPhase || 0) * 0.8 + t * 2.2) * (2.0 + moveK * 1.4) * s;
    const spearAway = !!(opts.paladinThrownSpear && opts.paladinThrownSpear.ownerId === e.id);

    // 1. Аура золотых рун на земле (Фаза II, Фаза III и при касте Копья Небес)
    if (phase >= 2 || isCast) {
      drawRuneAura(ctx, s, phase, t, isCast);
    }

    // Расчёт поворота торса и кинематики оружия
    let torsoRot = stepSin * 0.045 * moveK;
    let weaponAngle = 0.42 * swingDir;
    let weaponOffX = 8 * s;
    let weaponOffY = 12 * s;
    let thrust = 0;

    if (isStagger) {
      torsoRot = -0.18 * swingDir;
      weaponAngle = 1.65 * swingDir;
      weaponOffX = 4 * s;
    } else if (isDash) {
      torsoRot = phase === 1 ? 0.24 : -0.16;
      weaponAngle = phase === 3 ? 0.04 : 1.15;
      thrust = phase === 3 ? 12 * s : -4 * s;
    } else if (isCast) {
      torsoRot = 0;
      weaponAngle = -0.35 + Math.sin(t * 9) * 0.06;
      weaponOffX = 12 * s;
    } else if (attackType === 'paladin_slam' && (isWindup || isRecovery)) {
      if (isWindup) {
        torsoRot = -0.14 * prog;
        weaponAngle = lerp(0.35, -0.15, easeOut(prog));
        weaponOffX = lerp(8, 15, prog) * s;
      } else {
        torsoRot = 0.12 * (1 - prog);
        weaponAngle = lerp(-0.1, 0.4, prog);
        weaponOffX = lerp(16, 8, prog) * s;
      }
    } else if (attackType === 'paladin_spin' && (isWindup || isActive || isRecovery)) {
      if (isWindup) {
        torsoRot = 0.42 * swingDir * prog;
        weaponAngle = lerp(0.5, 2.05, prog) * swingDir;
      } else if (isActive) {
        torsoRot = lerp(0.42, -0.55, prog) * swingDir;
        weaponAngle = lerp(2.05, -2.85, prog) * swingDir;
      } else {
        torsoRot = lerp(-0.55, 0, prog) * swingDir;
        weaponAngle = lerp(-2.85, 0.42, prog) * swingDir;
      }
    } else if (phase === 3 && (attackType === 'paladin_throw' || attackType === 'light')) {
      // Колющий выпад / бросок Копья Света
      if (isWindup) {
        torsoRot = 0.22 * prog;
        weaponAngle = 0.06;
        thrust = -15 * s * easeOut(prog);
      } else if (isActive) {
        torsoRot = -0.18;
        weaponAngle = 0.02;
        thrust = 22 * s * easeOut(prog);
      } else if (isRecovery) {
        torsoRot = -0.18 * (1 - prog);
        weaponAngle = 0.06;
        thrust = lerp(22, 0, prog) * s;
      } else {
        weaponAngle = 0.1 + breath * 0.03;
      }
    } else if (phase === 3 && (e.paladinGiantActive || attackType === 'paladin_giant')) {
      // Гигантский удар Копьём Света ×3
      if (isWindup) {
        torsoRot = 0.4 * prog;
        weaponAngle = lerp(0.35, 1.55, easeOut(prog));
      } else if (isRecovery) {
        torsoRot = lerp(-0.45, 0, prog);
        weaponAngle = lerp(-1.35, 0.2, prog);
      } else {
        weaponAngle = 0.18;
      }
    } else {
      // Стандартные удары булавой (I–II фаза)
      if (isWindup) {
        torsoRot = 0.28 * swingDir * prog;
        weaponAngle = lerp(0.45, 1.75, easeOut(prog)) * swingDir;
        weaponOffX = 6 * s;
      } else if (isActive) {
        torsoRot = lerp(0.28, -0.34, prog) * swingDir;
        weaponAngle = lerp(1.75, -1.45, easeOut(prog)) * swingDir;
        weaponOffX = 12 * s;
      } else if (isRecovery) {
        torsoRot = lerp(-0.34, 0, prog) * swingDir;
        weaponAngle = lerp(-1.45, 0.42, prog) * swingDir;
        weaponOffX = 9 * s;
      } else {
        weaponAngle = (phase === 2 ? 0.52 : 0.42) * swingDir + breath * 0.04;
      }
    }

    // 2. Сабатоны (латные ступни при шаге)
    if (moveK > 0.08 || isDash) {
      const stride = (isDash ? 5.5 : stepSin * 4.8 * moveK) * s;
      ctx.fillStyle = hurt ? '#ffffff' : phase >= 3 ? GOLD.mid : STEEL.mid;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      for (const side of [-1, 1]) {
        const fx = 2.5 * s + side * stride;
        const fy = side * 6.5 * s;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 4.8 * s, 2.7 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 3. Белый плащ за спиной
    drawPaladinCloak(ctx, s, phase, sway, moveK, hurt);

    // 4. Ангельские крылья Света (Фаза III)
    if (phase >= 3) {
      const spreadBonus = isDash ? 1.0 : isWindup || isActive || isCast ? 0.65 : 0;
      drawPaladinWings(ctx, s, t, spreadBonus, hurt);
    }

    ctx.save();
    ctx.rotate(torsoRot);

    // 5. Оружие и руки
    if (phase === 1) {
      // ФАЗА I: Одноручная булава справа + Ростовой щит слева
      ctx.save();
      ctx.translate(weaponOffX, weaponOffY * 0.55);
      ctx.rotate(weaponAngle);
      drawPaladinMace(ctx, s, false, hurt, isWindup || isActive || isCast ? 0.65 : 0.15);
      // Латная перчатка правой руки на рукояти
      ctx.fillStyle = hurt ? '#ffffff' : STEEL.light;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(4 * s, 0, 3.6 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (hasShield) {
        ctx.save();
        const shieldForward = isBlocking || isDash || isCast;
        const sx = (shieldForward ? 16.5 : 7.5) * s;
        const sy = (shieldForward ? -3.5 : -14.8) * s;
        const sRot = shieldForward ? -0.1 : -0.44 + stepSin * 0.05 * moveK;
        ctx.translate(sx, sy);
        ctx.rotate(sRot);
        drawPaladinShield(ctx, s, hurt, isBlocking, isDash, isCast);
        ctx.restore();
      }
    } else if (phase === 2) {
      // ФАЗА II: Щит сброшен — двуручная тяжёлая золотая булава!
      ctx.save();
      ctx.translate(weaponOffX * 0.9, 2.5 * s * swingDir);
      ctx.rotate(weaponAngle);
      const maceGlow = isWindup || isActive || isCast ? 1.0 : 0.58 + 0.2 * Math.sin(t * 6);
      drawPaladinMace(ctx, s, true, hurt, maceGlow);

      // Обе латные руки на длинной рукояти
      ctx.fillStyle = hurt ? '#ffffff' : STEEL.light;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      for (const hx of [-6.5 * s, 7.5 * s]) {
        ctx.beginPath();
        ctx.arc(hx, 0, 3.6 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
        // Золотой наруч
        ctx.strokeStyle = GOLD.mid;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(hx, 0, 2.3 * s, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
      }
      ctx.restore();
    } else {
      // ФАЗА III: Воскресший Паладин — Золотое Копьё Света (или призыв, если брошено)
      if (!spearAway) {
        ctx.save();
        ctx.translate(6 * s, 9.5 * s);
        ctx.rotate(weaponAngle);
        ctx.translate(thrust, 0);
        const giantMult = e.paladinGiantActive ? 2.15 : 1.0;
        drawPaladinSpear(ctx, s, hurt, giantMult, t);

        // Правая золотая перчатка на древке
        ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.arc(3 * s, 0, 3.5 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        // Копьё в полёте — рука вытянута вперёд с золотой искрой призыва
        ctx.save();
        ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(14 * s, 7 * s, 5.2 * s, 3.2 * s, -0.25, 0, TAU);
        ctx.fill();
        ctx.stroke();
        drawSoftGlow(
          ctx,
          17 * s,
          6 * s,
          9 * s,
          'rgba(255, 252, 212, 0.72)',
          'rgba(255, 212, 82, 0.3)',
          'rgba(255, 198, 60, 0)'
        );
        ctx.restore();
      }

      // Левая золотая рука-перчатка (балансир при выпаде / касте)
      ctx.save();
      ctx.fillStyle = hurt ? '#ffffff' : GOLD.hi;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse((isCast ? 13 : 9.5) * s, -10.5 * s, 4.6 * s, 3.2 * s, 0.35, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 6. Торс: кираса + передний край белого табарда с золотым крестом
    const torsoRX = (12.2 + breath * 0.28) * s;
    const torsoRY = (16.4 + breath * 0.22) * s;

    // Передний язычок белого табарда
    ctx.fillStyle = hurt ? '#ffffff' : CLOTH.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(torsoRX * 0.45, -5.8 * s);
    ctx.lineTo(torsoRX * 1.18, -4.4 * s);
    ctx.lineTo(torsoRX * 1.26, 0);
    ctx.lineTo(torsoRX * 1.18, 4.4 * s);
    ctx.lineTo(torsoRX * 0.45, 5.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Основная латная кираса
    const tg = ctx.createRadialGradient(-2.5 * s, -3 * s, 2, 0, 0, torsoRY);
    if (hurt) {
      tg.addColorStop(0, '#ffffff');
      tg.addColorStop(1, '#ffeec8');
    } else if (phase >= 3) {
      tg.addColorStop(0, '#fffce6');
      tg.addColorStop(0.45, GOLD.hi);
      tg.addColorStop(0.85, GOLD.mid);
      tg.addColorStop(1, GOLD.deep);
    } else {
      tg.addColorStop(0, STEEL.hi);
      tg.addColorStop(0.48, STEEL.light);
      tg.addColorStop(0.85, STEEL.low);
      tg.addColorStop(1, STEEL.deep);
    }
    ctx.fillStyle = tg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Золотой окантовочный обвод кирасы + крест на груди
    ctx.strokeStyle = hurt ? '#ffffff' : phase >= 3 ? GOLD.bright : GOLD.mid;
    ctx.lineWidth = phase >= 3 ? 2.1 : 1.7;
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0, torsoRX * 0.8, torsoRY * 0.8, 0, 0, TAU);
    ctx.stroke();

    if (!hurt) {
      // Во II фазе мягкое рунное свечение на стыках брони
      if (phase === 2) {
        const gA = 0.25 + 0.18 * Math.sin(t * 7);
        ctx.strokeStyle = `rgba(255, 232, 128, ${gA})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0.5 * s, 0, torsoRX * 0.88, torsoRY * 0.88, 0, 0, TAU);
        ctx.stroke();
      }
      drawPaladinCross(
        ctx,
        5.8 * s,
        0,
        3.4 * s,
        3.0 * s,
        1.45 * s,
        phase >= 3 ? GOLD.bright : GOLD.hi,
        GOLD.deep
      );
    }

    // 7. Массивные наплечники со львиными рельефами
    drawPaladinPauldrons(ctx, s, phase, hurt);

    // 8. Золотой лучистый нимб за головой
    drawPaladinHalo(ctx, s, phase, t, 1.0);

    // 9. Шлем с Т-образным забралом (и крыльями в Фазе III)
    drawPaladinHelm(ctx, s, phase, hurt, t);

    ctx.restore();
  }

  // =========================================================================
  // ОСОБЫЕ СОСТОЯНИЯ ПАЛАДИНА: COLLAPSED (ПЕРЕД ВОСКРЕШЕНИЕМ) И DEAD
  // =========================================================================
  function drawPaladinDead(ctx, e) {
    const isCollapsed = e.state === 'collapsed';
    const t = typeof window.gameTime === 'number' ? window.gameTime : performance.now() * 0.001;
    const phase = clamp(e.paladinPhase || 1, 1, 3);
    const s = isCollapsed ? 1.38 : phase >= 3 ? 1.72 : 1.38;

    ctx.save();
    ctx.rotate((e.angle || 0) + (isCollapsed ? 0.15 : 0.55));

    if (isCollapsed) {
      // ПОВЕРЖЕН НА КОЛЕНЯХ ПЕРЕД ВОСКРЕШЕНИЕМ В ФАЗУ III (стыкуется с 5 Епископами!)
      // Мягкое тёплое тление под коленями
      const fadePulse = 0.45 + 0.3 * Math.sin(t * 3.4);
      drawSoftGlow(
        ctx,
        0,
        0,
        30 * s,
        `rgba(255, 232, 140, ${0.18 * fadePulse})`,
        `rgba(255, 200, 78, ${0.09 * fadePulse})`,
        'rgba(255, 190, 50, 0)'
      );

      // Растёкшийся белый плащ вокруг коленей
      ctx.fillStyle = CLOTH.mid;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-6 * s, 1 * s, 21 * s, 16.5 * s, 0.08, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = GOLD.mid;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-6 * s, 1 * s, 17.5 * s, 13.5 * s, 0.08, 0, TAU);
      ctx.stroke();

      // Поверженная булава рядом с правой рукой
      ctx.save();
      ctx.translate(6 * s, 17 * s);
      ctx.rotate(-0.42);
      drawPaladinMace(ctx, s * 0.88, true, false, 0.12);
      ctx.restore();

      // Ссутуленный корпус (вид сверху на согнутые плечи)
      const tg = ctx.createRadialGradient(-2 * s, -2 * s, 2, 0, 0, 16 * s);
      tg.addColorStop(0, STEEL.hi);
      tg.addColorStop(0.6, STEEL.mid);
      tg.addColorStop(1, STEEL.deep);
      ctx.fillStyle = tg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5 * s, 15.2 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Левая рука упирается в плиты
      ctx.fillStyle = STEEL.light;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(11 * s, -10 * s, 5.2 * s, 3.5 * s, 0.3, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Наплечники со львами
      drawPaladinPauldrons(ctx, s * 0.94, 2, false);

      // Угасающий мерцающий нимб
      drawPaladinHalo(ctx, s * 0.9, 2, t, 0.35 + 0.22 * Math.sin(t * 4.2));

      // Склонённый вперёд шлем
      ctx.save();
      ctx.translate(5.5 * s, 0);
      drawPaladinHelm(ctx, s * 0.94, 2, false, t);
      ctx.restore();
    } else {
      // ОКОНЧАТЕЛЬНАЯ СМЕРТЬ (ФАЗА III — поверженные золотые доспехи, угасшее копьё, опадающие искры)
      // Тёплая угасающая световая дымка на камне
      drawSoftGlow(
        ctx,
        0,
        2,
        32 * s,
        'rgba(255, 226, 128, 0.16)',
        'rgba(182, 134, 46, 0.08)',
        'rgba(0, 0, 0, 0)'
      );

      // Поверженный белый плащ с золотой каймой
      ctx.fillStyle = CLOTH.low;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-6 * s, 2 * s, 23 * s, 14.5 * s, 0.14, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Угасшие полупрозрачные перья крыльев Света
      ctx.save();
      ctx.globalAlpha = 0.36;
      for (const side of [-1, 1]) {
        ctx.fillStyle = GOLD.bright;
        ctx.strokeStyle = GOLD.low;
        ctx.lineWidth = 1.0;
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.translate(-8 * s, side * 6 * s);
          ctx.rotate(side * (0.45 + i * 0.25));
          ctx.beginPath();
          ctx.ellipse(-11 * s, 0, 10 * s, 2.3 * s, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();

      // Поверженное угасшее Копьё Света рядом
      ctx.save();
      ctx.translate(-6 * s, 16 * s);
      ctx.rotate(-0.24);
      ctx.globalAlpha = 0.85;
      drawPaladinSpear(ctx, s * 0.78, false, 1.0, 0);
      ctx.restore();

      // Поверженные золотые доспехи (кираса)
      const dg = ctx.createRadialGradient(-2 * s, -2 * s, 2, 0, 0, 17 * s);
      dg.addColorStop(0, GOLD.hi);
      dg.addColorStop(0.55, GOLD.mid);
      dg.addColorStop(1, GOLD.deep);
      ctx.fillStyle = dg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(2 * s, 0, 15.5 * s, 10.5 * s, 0.06, 0, TAU);
      ctx.fill();
      ctx.stroke();

      drawPaladinCross(ctx, 3 * s, 0, 3.6 * s, 3.0 * s, 1.4 * s, GOLD.bright, GOLD.deep);

      // Откатившийся крылатый золотой шлем (глаза погасли)
      ctx.save();
      ctx.translate(15.5 * s, -1.5 * s);
      ctx.rotate(0.42);
      ctx.fillStyle = GOLD.mid;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.6 * s, 6.8 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Погасшее Т-забрало
      ctx.fillStyle = '#141010';
      ctx.fillRect(3.2 * s, -3.2 * s, 1.8 * s, 6.4 * s);
      ctx.fillRect(4.0 * s, -0.9 * s, 3.0 * s, 1.8 * s);
      ctx.restore();

      // 4 тихо опадающие/мерцающие золотые искорки света
      for (let k = 0; k < 4; k++) {
        const a = k * 1.65 + 0.4;
        const rr = (12 + (k % 2) * 8) * s;
        const fade = 0.25 + 0.35 * Math.sin(t * 2.6 + k * 1.9);
        ctx.fillStyle = `rgba(255, 240, 170, ${fade})`;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.8 * s, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // СВЯЩЕННИК СВЕТА (priest_light, оружие priest_staff)
  // =========================================================================
  function drawPriestStaff(ctx, s, hurt, castPower, t) {
    ctx.save();
    const len = 42 * s;
    const headX = len - 2 * s;
    const pulse = 0.72 + 0.28 * Math.sin(t * 6.5);

    // Резное древко посоха (светлое дерево + золотая обмотка)
    const sg = ctx.createLinearGradient(0, -2.5 * s, 0, 2.5 * s);
    sg.addColorStop(0, hurt ? '#ffffff' : GOLD.hi);
    sg.addColorStop(0.5, hurt ? '#fff2cc' : '#8c6830');
    sg.addColorStop(1, '#3e2b10');
    ctx.fillStyle = sg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.rect(-10 * s, -2.1 * s, len + 8 * s, 4.2 * s);
    ctx.fill();
    ctx.stroke();

    // Золотые кольца-усилители
    ctx.fillStyle = GOLD.hi;
    for (const rx of [-8 * s, 14 * s, headX - 7 * s]) {
      ctx.fillRect(rx, -2.8 * s, 2.8 * s, 5.6 * s);
      ctx.strokeRect(rx, -2.8 * s, 2.8 * s, 5.6 * s);
    }

    // Сияние навершия (усиливается при касте луча сверху!)
    const glowR = (11 + castPower * 12) * s;
    drawSoftGlow(
      ctx,
      headX + 3 * s,
      0,
      glowR,
      `rgba(255, 254, 224, ${(0.45 + castPower * 0.45) * pulse})`,
      `rgba(255, 218, 96, ${(0.25 + castPower * 0.3) * pulse})`,
      'rgba(255, 196, 60, 0)'
    );

    // Золотой солнечный обод навершия
    ctx.strokeStyle = hurt ? '#ffffff' : GOLD.hi;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.arc(headX + 3 * s, 0, 6.4 * s, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(headX + 3 * s, 0, 7.4 * s, 0, TAU);
    ctx.stroke();

    // Внутренний золотой крест в навершии посоха
    drawPaladinCross(ctx, headX + 3 * s, 0, 5.2 * s, 5.2 * s, 1.8 * s, hurt ? '#ffffff' : GOLD.bright, GOLD.deep);

    // Вспышка лучей света на навершии при касте
    if (castPower > 0.08) {
      ctx.strokeStyle = `rgba(255, 252, 214, ${0.85 * castPower})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = t * 2.5 + (PI * 0.5) * i;
        const r1 = 4 * s;
        const r2 = (10 + castPower * 7) * s;
        ctx.moveTo(headX + 3 * s + Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(headX + 3 * s + Math.cos(a) * r2, Math.sin(a) * r2);
      }
      ctx.stroke();
    }

    // Яркое ядро света
    ctx.fillStyle = '#fffef4';
    ctx.beginPath();
    ctx.arc(headX + 3 * s, 0, (2.2 + castPower * 1.4) * s, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  function drawPriestLight(ctx, e, opts) {
    const t = opts.gameTime || 0;
    const s = opts.bodyScale || 1.0;
    const hurt = (e.hurtFlash || 0) > 0;
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const moveK = clamp(speed / 100, 0, 1);
    const sway = Math.sin((e.stepPhase || 0) * 0.85 + t * 2.4) * (1.8 + moveK * 1.2) * s;
    const breath = Math.sin(t * 2.8);

    // Подхват каста луча сверху по синхронизируемым полям aiLabel / state
    const key = e.id || 'priest';
    const isCastingNow = e.aiLabel === 'ЛУЧ СВЕТА!' || e.state === 'windup';
    let castStart = priestCastAnim.get(key);
    if (isCastingNow) {
      if (castStart === undefined || t - castStart > 0.95) {
        castStart = t;
        priestCastAnim.set(key, castStart);
      }
    }
    let castPower = 0;
    if (castStart !== undefined) {
      const elapsed = t - castStart;
      if (elapsed >= 0 && elapsed < 0.95) {
        castPower = Math.sin(clamp(elapsed / 0.95, 0, 1) * PI);
      } else if (!isCastingNow && elapsed >= 0.95) {
        priestCastAnim.delete(key);
      }
    }

    // 1. Рунный круг света под ногами при касте
    if (castPower > 0.05) {
      const rr = (18 + castPower * 7) * s;
      drawSoftGlow(
        ctx,
        0,
        0,
        rr * 1.25,
        `rgba(255, 248, 196, ${0.24 * castPower})`,
        `rgba(255, 212, 86, ${0.12 * castPower})`,
        'rgba(255, 196, 60, 0)'
      );
      ctx.save();
      ctx.rotate(t * 1.2);
      ctx.strokeStyle = `rgba(255, 236, 146, ${0.78 * castPower})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([4 * s, 4 * s]);
      ctx.beginPath();
      ctx.arc(0, 0, rr * 0.76, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Развевающиеся бело-золотые ризы и длинная накидка
    ctx.save();
    const cloakLen = (16.5 + moveK * 2.5) * s;
    const cloakW = 14.5 * s;
    const cg = hurt
      ? '#ffffff'
      : linGrad(ctx, 'priest_cloak', -22, 0, 4, 0, [
          [0, CLOTH.deep],
          [0.35, CLOTH.low],
          [0.75, CLOTH.mid],
          [1, CLOTH.hi]
        ]);
    ctx.fillStyle = cg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.75;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-2 * s, -cloakW * 0.78);
    ctx.quadraticCurveTo(-cloakLen * 0.85, -cloakW * 1.05, -cloakLen, -cloakW * 0.45 + sway * 0.6);
    ctx.quadraticCurveTo(-cloakLen - 4 * s, sway * 0.85, -cloakLen, cloakW * 0.45 + sway * 0.6);
    ctx.quadraticCurveTo(-cloakLen * 0.85, cloakW * 1.05, -2 * s, cloakW * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотая вышитая кайма подола и крест на спине
    ctx.strokeStyle = hurt ? '#ffffff' : GOLD.mid;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-cloakLen * 0.72, -cloakW * 0.72 + sway * 0.35);
    ctx.quadraticCurveTo(-cloakLen - 0.5 * s, sway * 0.75, -cloakLen * 0.72, cloakW * 0.72 + sway * 0.35);
    ctx.stroke();
    if (!hurt) {
      drawPaladinCross(ctx, -cloakLen * 0.55, sway * 0.3, 2.8 * s, 2.0 * s, 1.15 * s, GOLD.mid, null);
    }
    ctx.restore();

    // 3. Посох Света в правой руке (поднимается/выдвигается при касте)
    ctx.save();
    ctx.translate((5 + castPower * 6) * s, (10.5 - castPower * 3) * s);
    ctx.rotate(0.32 - castPower * 0.28 + breath * 0.03);
    drawPriestStaff(ctx, s, hurt, castPower, t);
    // Правая рука в манжете
    ctx.fillStyle = hurt ? '#ffffff' : CLOTH.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(3.5 * s, 0, 3.2 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Левая молитвенная рука (вытягивается вперёд при касте с искрой света)
    ctx.save();
    const lx = (7.5 + castPower * 6.5) * s;
    const ly = (-10.5 + castPower * 2.5) * s;
    ctx.fillStyle = hurt ? '#ffffff' : CLOTH.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.4 * s, 3.0 * s, 0.35, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Золотой манжет
    ctx.strokeStyle = GOLD.mid;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(lx - 1.2 * s, ly, 2.5 * s, -1.2, 1.2);
    ctx.stroke();
    if (castPower > 0.1) {
      drawSoftGlow(
        ctx,
        lx + 2.5 * s,
        ly,
        7.5 * s * castPower,
        'rgba(255, 252, 214, 0.72)',
        'rgba(255, 218, 92, 0.28)',
        'rgba(255, 198, 60, 0)'
      );
    }
    ctx.restore();

    // 4. Торс в белой ризе и золотой пелерине-оплечье
    const torsoRX = (10.5 + breath * 0.2) * s;
    const torsoRY = (14.4 + breath * 0.18) * s;
    const rg = ctx.createRadialGradient(-2 * s, -2 * s, 1.5, 0, 0, torsoRY);
    if (hurt) {
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(1, '#fff0c8');
    } else {
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.5, CLOTH.mid);
      rg.addColorStop(1, CLOTH.deep);
    }
    ctx.fillStyle = rg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Золотая пелерина-вышивка по плечам
    ctx.strokeStyle = hurt ? '#ffffff' : GOLD.hi;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0, torsoRX * 0.76, torsoRY * 0.78, 0, 0, TAU);
    ctx.stroke();

    // Золотые наплечные медальоны
    for (const side of [-1, 1]) {
      ctx.fillStyle = hurt ? '#ffffff' : GOLD.mid;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0.5 * s, side * 11.2 * s, 4.8 * s, 3.6 * s, side * 0.25, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 5. Капюшон / митра священника с золотой вышивкой
    const hr = 8.6 * s;
    const hg = ctx.createRadialGradient(1.5 * s, -1.5 * s, 1, -1 * s, 0, hr * 1.45);
    if (hurt) {
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(1, '#fff0c8');
    } else {
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(0.55, CLOTH.hi);
      hg.addColorStop(1, CLOTH.low);
    }
    ctx.fillStyle = hg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.85;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-hr * 1.38, 0);
    ctx.quadraticCurveTo(-hr * 0.25, -hr * 1.12, hr * 0.92, -hr * 0.74);
    ctx.quadraticCurveTo(hr * 1.25, 0, hr * 0.92, hr * 0.74);
    ctx.quadraticCurveTo(-hr * 0.25, hr * 1.12, -hr * 1.38, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотая вышитая кромка и продольная полоса митры
    ctx.strokeStyle = hurt ? '#ffffff' : GOLD.hi;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(2.0 * s, 0, hr * 0.78, -1.02, 1.02);
    ctx.stroke();

    ctx.strokeStyle = hurt ? '#ffffff' : GOLD.mid;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-hr * 1.05, 0);
    ctx.lineTo(hr * 0.72, 0);
    ctx.stroke();

    // Тень внутри капюшона + сияющие золотые глаза
    ctx.fillStyle = '#241c18';
    ctx.beginPath();
    ctx.ellipse(hr * 0.62, 0, hr * 0.34, hr * 0.46, 0, 0, TAU);
    ctx.fill();

    const eyeGlow = 0.78 + 0.22 * Math.sin(t * 7) + castPower * 0.25;
    ctx.fillStyle = `rgba(255, 242, 168, ${Math.min(1, eyeGlow)})`;
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(hr * 0.68, sy * hr * 0.2, 1.3 * s, 0, TAU);
      ctx.fill();
    }
  }

  // Смерть Священника Света: опавшие бело-золотые ризы и погасший посох
  function drawPriestDead(ctx, e) {
    const s = 1.0;
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.5);

    // Опавшие бело-золотые ризы
    ctx.fillStyle = CLOTH.low;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-2 * s, 1 * s, 19 * s, 12.5 * s, 0.12, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = GOLD.mid;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-2 * s, 1 * s, 15.5 * s, 9.5 * s, 0.12, 0, TAU);
    ctx.stroke();

    // Упавший капюшон
    ctx.fillStyle = CLOTH.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(11 * s, -1 * s, 6.8 * s, 5.5 * s, 0.25, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Погасший Посох Света рядом
    ctx.save();
    ctx.translate(-6 * s, 13 * s);
    ctx.rotate(-0.28);
    drawPriestStaff(ctx, s * 0.86, false, 0, 0);
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // ПУБЛИЧНЫЙ ФАСАД
  // =========================================================================
  function handles(arch) {
    return !!(arch && PALADIN_ARCHES[arch]);
  }

  function drawModel(ctx, e, opts) {
    if (!e) return;
    if (e.archetype === 'miniboss_paladin') {
      drawPaladin(ctx, e, opts || {});
    } else if (e.archetype === 'priest_light') {
      drawPriestLight(ctx, e, opts || {});
    }
  }

  function drawDead(ctx, e) {
    if (!e) return;
    if (e.archetype === 'miniboss_paladin') {
      drawPaladinDead(ctx, e);
    } else if (e.archetype === 'priest_light') {
      drawPriestDead(ctx, e);
    }
  }

  window.PaladinRenderer = {
    handles,
    drawModel,
    drawDead
  };
})();
