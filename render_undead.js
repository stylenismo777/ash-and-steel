// РЕНДЕР НЕЖИТИ ЛИНЕЙКИ НЕКРОМАНТА: НЕКРОМАНТ ПЕПЛА, КОСТЯНОЙ ГОЛЕМ, СКЕЛЕТ-ВОИН, СКЕЛЕТ-ЛУЧНИК
// Чистый Canvas (без PNG), вид сверху, локальные координаты уже повёрнуты по e.angle (+X — вперёд).
// Только визуал: читает уже сериализуемые поля (state, stateTimer, attackType, swingDir, blocking,
// hurtFlash, stepPhase, necroPhase, necroShield*, golemAirborne, aiLabel) и глобальные списки рендера.
(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#120c16';

  // Палитры с концепт-листа
  const BONE = { hi: '#f1e8d0', mid: '#d3c5a5', low: '#a39373', deep: '#5f533f' };
  const UNDEAD_ARCHES = {
    miniboss_necro: true,
    bone_golem: true,
    skeleton_melee: true,
    skeleton_archer: true
  };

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

  // Поворот точки локального кадра тела в кадр сущности
  function rotPt(x, y, ang, tx, ty) {
    const c = Math.cos(ang);
    const sn = Math.sin(ang);
    return { x: x * c - y * sn + tx, y: x * sn + y * c + ty };
  }

  // =========================================================================
  // ОБЩИЕ КОСТЯНЫЕ ПРИМИТИВЫ
  // =========================================================================
  // Кость: тёмный ink-контур + кость + блик
  function boneLine(ctx, x0, y0, x1, y1, w, hurt) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.hi;
    ctx.lineWidth = Math.max(0.7, w * 0.3);
    ctx.beginPath();
    ctx.moveTo(lerp(x0, x1, 0.15), lerp(y0, y1, 0.15) - w * 0.18);
    ctx.lineTo(lerp(x0, x1, 0.82), lerp(y0, y1, 0.82) - w * 0.18);
    ctx.stroke();
  }

  // Суставная шишка
  function boneKnob(ctx, x, y, r, hurt) {
    ctx.fillStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hurt ? '#ffffff' : BONE.hi;
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.38, 0, TAU);
    ctx.fill();
  }

  // Костяной шип: основание w в точке (x0,y0), остриё в (x1,y1)
  function boneSpike(ctx, x0, y0, x1, y1, w, hurt) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * w * 0.5;
    const ny = (dx / len) * w * 0.5;
    ctx.fillStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 + nx, y0 + ny);
    ctx.quadraticCurveTo(lerp(x0, x1, 0.55) + nx * 0.5, lerp(y0, y1, 0.55) + ny * 0.5, x1, y1);
    ctx.quadraticCurveTo(lerp(x0, x1, 0.55) - nx * 0.5, lerp(y0, y1, 0.55) - ny * 0.5, x0 - nx, y0 - ny);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.hi;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * 0.4, y0 + ny * 0.4);
    ctx.lineTo(lerp(x0, x1, 0.7), lerp(y0, y1, 0.7));
    ctx.stroke();
  }

  // Череп (вид сверху, лицом к +X); glowA — сила фиолетового свечения глазниц
  function drawSkull(ctx, x, y, r, rot, hurt, glowA) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1, r * 0.2);
    ctx.lineJoin = 'round';
    // Свод черепа
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, 0, r, r * 0.86, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Лицевая часть
    ctx.beginPath();
    ctx.ellipse(r * 0.7, 0, r * 0.44, r * 0.56, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Блик и тень свода
    ctx.fillStyle = hurt ? '#ffffff' : BONE.hi;
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.3, r * 0.46, r * 0.28, -0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(64, 48, 34, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, r * 0.42, r * 0.62, r * 0.28, 0.2, 0, TAU);
    ctx.fill();
    // Глазницы
    ctx.fillStyle = '#140c18';
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(r * 0.5, sy * r * 0.33, r * 0.23, r * 0.2, 0, 0, TAU);
      ctx.fill();
    }
    if (glowA > 0) {
      ctx.fillStyle = `rgba(186, 104, 255, ${0.42 * Math.min(1, glowA)})`;
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(r * 0.53, sy * r * 0.33, r * 0.36, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(248, 230, 255, ${Math.min(1, glowA)})`;
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(r * 0.55, sy * r * 0.33, r * 0.11, 0, TAU);
        ctx.fill();
      }
    }
    // Носовая впадина и зубы
    ctx.fillStyle = '#140c18';
    ctx.beginPath();
    ctx.moveTo(r * 0.92, 0);
    ctx.lineTo(r * 0.74, -r * 0.1);
    ctx.lineTo(r * 0.74, r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.6, r * 0.09);
    ctx.beginPath();
    ctx.moveTo(r * 1.0, -r * 0.3);
    ctx.lineTo(r * 1.0, r * 0.3);
    for (const ty of [-0.2, 0, 0.2]) {
      ctx.moveTo(r * 0.9, ty * r);
      ctx.lineTo(r * 1.1, ty * r);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Костлявая кисть (пальцы к +X)
  function drawBonyHand(ctx, x, y, r, rot, hurt, open) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.lineCap = 'round';
    const reach = open ? 2.0 : 1.35;
    const spread = open ? 0.62 : 0.4;
    ctx.beginPath();
    for (let i = -1.5; i <= 1.5; i += 1) {
      ctx.moveTo(r * 0.45, i * r * 0.36);
      ctx.lineTo(r * reach, i * r * spread);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = r * 0.55 + 1.6;
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.lineWidth = r * 0.42;
    ctx.stroke();
    ctx.fillStyle = hurt ? '#ffffff' : BONE.low;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.86, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Рёбра скелета: позвоночник, полость с фиолетовым отсветом, рёбра, ключицы
  function drawRibcage(ctx, s, hurt, glowA) {
    ctx.fillStyle = '#17111b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-0.5 * s, 0, 9.4 * s, 11.8 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Фиолетовый отсвет нежити внутри
    ctx.fillStyle = `rgba(158, 76, 232, ${0.24 * glowA})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6 * s, 7.6 * s, 0, 0, TAU);
    ctx.fill();
    // Рёбра одним путём
    ctx.beginPath();
    for (const rx of [-6.4, -2.8, 0.8]) {
      for (const side of [-1, 1]) {
        ctx.moveTo(rx * s, side * 1.2 * s);
        ctx.quadraticCurveTo((rx + 1.2) * s, side * 10.8 * s, (rx + 5.4) * s, side * 9.6 * s);
      }
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7 * s + 1.8;
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.lineWidth = 1.7 * s;
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.hi;
    ctx.lineWidth = 0.6 * s;
    ctx.stroke();
    // Позвоночник и позвонки
    boneLine(ctx, -10 * s, 0, 5 * s, 0, 2.1 * s, hurt);
    for (const vx of [-8, -5, -2, 1]) boneKnob(ctx, vx * s, 0, 1.3 * s, hurt);
    // Ключицы
    for (const side of [-1, 1]) boneLine(ctx, 6 * s, side * 0.8 * s, 1.8 * s, side * 10.4 * s, 1.8 * s, hurt);
  }

  // Рука скелета: плечо → локоть → кисть
  function drawSkeletonArm(ctx, sx, sy, hx, hy, side, s, hurt) {
    const ex = (sx + hx) * 0.5 - 1.5 * s;
    const ey = (sy + hy) * 0.5 + side * 2.4 * s;
    boneLine(ctx, sx, sy, ex, ey, 1.9 * s, hurt);
    boneLine(ctx, ex, ey, hx, hy, 1.5 * s, hurt);
    boneKnob(ctx, ex, ey, 1.4 * s, hurt);
  }

  // Рваный короткий плащ/накидка за спиной
  function drawRaggedCape(ctx, e, s, t, hurt, L, W, stops, key) {
    const sway = Math.sin((e.stepPhase || 0) * 0.85 + t * 2.2) * 1.9;
    ctx.save();
    ctx.fillStyle = hurt ? '#e6dcef' : linGrad(ctx, key + s, -L - 5 * s, 0, 2 * s, 0, stops);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-1 * s, -W * 0.8);
    ctx.quadraticCurveTo(-L * 0.6, -W * 1.02, -L * 0.9, -W * 0.64 + sway * 0.4);
    const teeth = 7;
    for (let i = 1; i < teeth; i++) {
      const f = i / teeth;
      const y = lerp(-W * 0.64, W * 0.64, f) + sway * (0.45 + 0.4 * Math.sin(f * PI));
      const deep = i % 2 === 1;
      const x = -L - (deep ? (3.8 + 1.4 * Math.sin(t * 3.3 + i * 1.7)) * s : 0.2 * s);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(-L * 0.9, W * 0.64 + sway * 0.4);
    ctx.quadraticCurveTo(-L * 0.6, W * 1.02, -1 * s, W * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Прорехи и складки
    ctx.fillStyle = 'rgba(8, 6, 10, 0.75)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.62, -W * 0.3 + sway * 0.3, 1.6 * s, 0.9 * s, 0.4, 0, TAU);
    ctx.ellipse(-L * 0.45, W * 0.42 + sway * 0.25, 1.2 * s, 0.7 * s, -0.3, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8, 6, 10, 0.5)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-3.5 * s, -4 * s);
    ctx.lineTo(-L * 0.86, -5 * s + sway * 0.5);
    ctx.moveTo(-3.5 * s, 4 * s);
    ctx.lineTo(-L * 0.86, 5 * s + sway * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 1. НЕКРОМАНТ ПЕПЛА
  // =========================================================================
  // Память рендера для отслеживания кастов (только визуал, без сетевых полей)
  const necroMem = new Map();
  const seenSkullIds = new Set();

  function countAliveSkeletons() {
    if (typeof enemies === 'undefined' || !Array.isArray(enemies)) return 0;
    let n = 0;
    for (const en of enemies) {
      if (en.state !== 'dead' && (en.archetype === 'skeleton_melee' || en.archetype === 'skeleton_archer')) n++;
    }
    return n;
  }

  function eruptCount() {
    return typeof necroEruptions !== 'undefined' && Array.isArray(necroEruptions) ? necroEruptions.length : 0;
  }

  function getNecroMemory(e, t) {
    let m = necroMem.get(e.id);
    if (!m) {
      if (necroMem.size > 6) necroMem.clear();
      m = {
        x: e.x,
        y: e.y,
        teleT: -99,
        castT: -99,
        castKind: '',
        label: e.aiLabel || '',
        skel: countAliveSkeletons(),
        er: eruptCount()
      };
      necroMem.set(e.id, m);
      return m;
    }
    const trigger = (kind) => {
      m.castT = t;
      m.castKind = kind;
    };
    if (t < m.castT) m.castT = -99;
    if (t < m.teleT) m.teleT = -99;
    // Телепорт: резкий скачок позиции
    if (Math.hypot(e.x - m.x, e.y - m.y) > 140) m.teleT = t;
    m.x = e.x;
    m.y = e.y;
    // Удар ладонью (метка ИИ сериализуется)
    const lbl = e.aiLabel || '';
    if (lbl !== m.label) {
      if (lbl === 'ОТТАЛКИВАЕТ!') trigger('palm');
      m.label = lbl;
    }
    // Новый проклятый череп рядом с Некромантом — каст посохом
    if (typeof projectiles !== 'undefined' && Array.isArray(projectiles)) {
      if (seenSkullIds.size > 240) seenSkullIds.clear();
      for (const pr of projectiles) {
        if (pr.kind !== 'skull' || seenSkullIds.has(pr.id)) continue;
        seenSkullIds.add(pr.id);
        if (Math.hypot(pr.x - e.x, pr.y - e.y) < e.radius + 70) trigger('skull');
      }
    }
    // Шипы из-под земли
    const er = eruptCount();
    if (er > m.er) trigger('erupt');
    m.er = er;
    // Призыв скелетов
    const sk = countAliveSkeletons();
    if (sk > m.skel) trigger('summon');
    m.skel = sk;
    return m;
  }

  function castEnvelope(age, dur) {
    if (age < 0 || age > dur) return 0;
    const rise = Math.min(1, age / 0.1);
    const fall = 1 - Math.max(0, (age - dur * 0.35) / (dur * 0.65));
    return clamp(Math.min(rise, fall), 0, 1);
  }

  // Живое фиолетовое пламя души с искрами
  function drawSoulFlame(ctx, x, y, r, t, k, phase) {
    const pk = clamp(k, 0, 1.2);
    const hot = phase >= 3;
    const glowR = r * (2.3 + pk * 1.5);
    const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, glowR);
    g.addColorStop(0, `rgba(238, 204, 255, ${0.5 + 0.35 * Math.min(1, pk)})`);
    g.addColorStop(0.35, `rgba(176, 84, 255, ${0.32 + 0.3 * Math.min(1, pk)})`);
    g.addColorStop(1, 'rgba(70, 10, 130, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, glowR, 0, TAU);
    ctx.fill();

    // Языки пламени, отлетающие назад/в стороны
    for (let i = 0; i < 7; i++) {
      const inner = i >= 5;
      const a = PI + (inner ? (i - 5.5) * 0.5 : (i - 2) * 0.55) + Math.sin(t * 5 + i * 1.7) * 0.14;
      const len = r * ((inner ? 0.9 : 1.5) + pk * 1.3 + 0.45 * Math.sin(t * 11 + i * 2.3));
      const bx = x + Math.cos(a) * r * 0.45;
      const by = y + Math.sin(a) * r * 0.45;
      const tx = x + Math.cos(a) * (r * 0.45 + len);
      const ty = y + Math.sin(a) * (r * 0.45 + len);
      const nx = -Math.sin(a) * r * (inner ? 0.3 : 0.48);
      const ny = Math.cos(a) * r * (inner ? 0.3 : 0.48);
      const mx = lerp(bx, tx, 0.5);
      const my = lerp(by, ty, 0.5);
      ctx.fillStyle = inner
        ? 'rgba(248, 232, 255, 0.85)'
        : i % 2
          ? 'rgba(146, 58, 238, 0.78)'
          : hot
            ? 'rgba(255, 126, 228, 0.72)'
            : 'rgba(206, 142, 255, 0.8)';
      ctx.beginPath();
      ctx.moveTo(bx + nx, by + ny);
      ctx.quadraticCurveTo(mx + nx * 0.8, my + ny * 0.8, tx, ty);
      ctx.quadraticCurveTo(mx - nx * 0.8, my - ny * 0.8, bx - nx, by - ny);
      ctx.closePath();
      ctx.fill();
    }

    // Искры
    for (let i = 0; i < 6; i++) {
      const ph = (t * 1.15 + i * 0.19) % 1;
      const a = PI + Math.sin(i * 12.9898) * 1.4;
      const d = r * (1 + ph * (3 + pk * 1.5));
      const sx = x + Math.cos(a) * d + Math.sin(t * 7 + i) * r * 0.25;
      const sy = y + Math.sin(a) * d;
      ctx.fillStyle = `rgba(234, 192, 255, ${(1 - ph) * 0.9})`;
      ctx.fillRect(sx - 0.9, sy - 0.9, 1.8, 1.8);
    }
  }

  // Посох Некроманта: кривое тёмное дерево, развилка-корни, череп в фиолетовом пламени
  function drawNecroStaff(ctx, s, hurt, t, flameK, phase, lenK) {
    const L = lenK;
    const pts = [
      [-15, 0.6],
      [-7, -0.9],
      [1, 0.7],
      [9, -0.7],
      [17, 0.9],
      [24, -0.4],
      [29, 0.3]
    ];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const tracePath = (dy) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const px = pts[i][0] * s * L;
        const py = (pts[i][1] + dy) * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    };
    tracePath(0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.2 * s;
    ctx.stroke();
    ctx.strokeStyle = hurt
      ? '#ffffff'
      : linGrad(ctx, 'nStaff' + s, 0, -2 * s, 0, 2 * s, [
          [0, '#6e5038'],
          [0.5, '#3c2a1c'],
          [1, '#1c120a']
        ]);
    ctx.lineWidth = 3.2 * s;
    ctx.stroke();
    // Блик древесины
    tracePath(-0.8);
    ctx.strokeStyle = hurt ? '#ffffff' : 'rgba(156, 118, 84, 0.7)';
    ctx.lineWidth = 0.8 * s;
    ctx.stroke();
    // Сучки
    ctx.fillStyle = '#170f08';
    ctx.beginPath();
    for (const kx of [-4, 12, 21]) {
      ctx.moveTo(kx * s * L + 1.1 * s, 0);
      ctx.ellipse(kx * s * L, 0, 1.1 * s, 0.7 * s, 0.4, 0, TAU);
    }
    ctx.fill();
    // Кожаная обмотка рукояти
    ctx.strokeStyle = '#5c3b24';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    for (let wx = -3.2; wx <= 3.2; wx += 1.6) {
      ctx.moveTo((wx - 0.8) * s * L, -1.8 * s);
      ctx.lineTo((wx + 0.8) * s * L, 1.8 * s);
    }
    ctx.stroke();
    // Костяное кольцо на древке
    ctx.fillStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(14 * s * L, 0, 1.3 * s, 2.5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Корни-развилка, обнимающие череп
    const hx = 33 * s * L;
    const skR = 4.5 * s * (1 + (1 - L) * 0.7);
    ctx.beginPath();
    for (const sy of [-1, 1]) {
      ctx.moveTo(27 * s * L, 0);
      ctx.quadraticCurveTo(hx - skR * 0.8, sy * skR * 1.55, hx + skR * 0.45, sy * skR * 1.1);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6 * s;
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : '#3c2a1c';
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();

    drawSoulFlame(ctx, hx, 0, skR, t, flameK, phase);
    drawSkull(ctx, hx, 0, skR, 0, hurt, 0.6 + 0.4 * Math.min(1, flameK));

    // Кончики корней поверх черепа (когти)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    for (const sy of [-1, 1]) {
      ctx.moveTo(hx + skR * 0.3, sy * skR * 1.12);
      ctx.quadraticCurveTo(hx + skR * 0.75, sy * skR * 0.95, hx + skR * 0.6, sy * skR * 0.55);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Рваный широкий рукав мантии от плеча к кисти
  function drawRobeSleeve(ctx, s, side, hx, hy, hurt) {
    const sx = 1.5 * s;
    const sy = side * 12.5 * s;
    const dx = hx - sx;
    const dy = hy - sy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const w0 = 4.4 * s;
    const w1 = 5.4 * s;
    const cx = hx - ux * 2.4 * s;
    const cy = hy - uy * 2.4 * s;
    ctx.fillStyle = hurt ? '#d2b2ec' : '#2a173b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + nx * w0, sy + ny * w0);
    ctx.lineTo(cx + nx * w1, cy + ny * w1);
    ctx.lineTo(cx + ux * 1.8 * s + nx * w1 * 0.45, cy + uy * 1.8 * s + ny * w1 * 0.45);
    ctx.lineTo(cx + ux * 0.3 * s, cy + uy * 0.3 * s);
    ctx.lineTo(cx + ux * 2.2 * s - nx * w1 * 0.55, cy + uy * 2.2 * s - ny * w1 * 0.55);
    ctx.lineTo(cx - nx * w1, cy - ny * w1);
    ctx.lineTo(sx - nx * w0, sy - ny * w0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Складка и фиолетовая кайма манжеты
    ctx.strokeStyle = 'rgba(8, 4, 12, 0.6)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150, 82, 220, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + nx * w1 * 0.9, cy + ny * w1 * 0.9);
    ctx.lineTo(cx - nx * w1 * 0.9, cy - ny * w1 * 0.9);
    ctx.stroke();
  }

  // Аура призыва: свечение и вращающийся рунный круг
  function drawNecroAura(ctx, s, t, k) {
    const R = 30 * s;
    const g = ctx.createRadialGradient(0, 0, 4 * s, 0, 0, R);
    g.addColorStop(0, `rgba(176, 86, 255, ${0.34 * k})`);
    g.addColorStop(0.6, `rgba(110, 30, 200, ${0.18 * k})`);
    g.addColorStop(1, 'rgba(60, 10, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = `rgba(204, 136, 255, ${0.6 * k})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5 * s, 4 * s]);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.82, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (TAU / 6) * i;
      const rx = Math.cos(a) * R * 0.66;
      const ry = Math.sin(a) * R * 0.66;
      ctx.moveTo(rx - 2 * s, ry);
      ctx.lineTo(rx, ry - 2.4 * s);
      ctx.lineTo(rx + 2 * s, ry);
      ctx.moveTo(rx, ry - 2.4 * s);
      ctx.lineTo(rx, ry + 2.2 * s);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Длинный рваный плащ Некроманта со шлейфом и свисающими лоскутами
  function drawNecroCloak(ctx, e, s, t, hurt, phase) {
    const sway = Math.sin((e.stepPhase || 0) * 0.85 + t * 2.1) * 2.3 * (phase >= 2 ? 1.3 : 1);
    const L = 21 * s;
    const W = 17 * s;
    ctx.save();
    ctx.lineJoin = 'round';
    // Свисающие лоскуты (под плащом)
    ctx.fillStyle = hurt ? '#a888c4' : '#130a1c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    for (const [ly, ph] of [
      [-0.45, 0],
      [0.08, 1.7],
      [0.52, 3.1]
    ]) {
      const y0 = ly * W;
      const wv = Math.sin(t * 3.4 + ph) * 2.4 * s + sway * 0.7;
      ctx.beginPath();
      ctx.moveTo(-L * 0.85, y0 - 1.7 * s);
      ctx.quadraticCurveTo(-L - 5 * s, y0 + wv * 0.5, -L - 10 * s, y0 + wv);
      ctx.lineTo(-L - 8.2 * s, y0 + wv + 1.7 * s);
      ctx.quadraticCurveTo(-L - 3 * s, y0 + 1.7 * s + wv * 0.4, -L * 0.85, y0 + 1.9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Основной плащ
    ctx.fillStyle = hurt
      ? '#c7a3e4'
      : linGrad(ctx, 'nCloak' + s, -L - 8 * s, 0, 2 * s, 0, [
          [0, '#050307'],
          [0.45, '#1a0d26'],
          [1, '#301a46']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-1 * s, -W * 0.86);
    ctx.quadraticCurveTo(-L * 0.6, -W * 1.14, -L * 0.92, -W * 0.78 + sway * 0.4);
    const teeth = 8;
    for (let i = 1; i < teeth; i++) {
      const f = i / teeth;
      const y = lerp(-W * 0.78, W * 0.78, f) + sway * (0.5 + 0.4 * Math.sin(f * PI));
      const deep = i % 2 === 1;
      const x = -L - (deep ? (5.5 + 1.8 * Math.sin(t * 3.1 + i * 1.9)) * s : 0.5 * s);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(-L * 0.92, W * 0.78 + sway * 0.4);
    ctx.quadraticCurveTo(-L * 0.6, W * 1.14, -1 * s, W * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Складки
    ctx.strokeStyle = 'rgba(4, 2, 6, 0.6)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const fy of [-9, -3, 3, 9]) {
      ctx.moveTo(-4 * s, fy * 0.6 * s);
      ctx.quadraticCurveTo(-L * 0.55, fy * s + sway * 0.3, -L * 0.95, fy * 1.15 * s + sway * 0.6);
    }
    ctx.stroke();
    // Фиолетовый отсвет подкладки по подолу
    ctx.strokeStyle = `rgba(150, 80, 222, ${0.28 + (phase - 1) * 0.12})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-L * 0.8, -W * 0.7 + sway * 0.4);
    ctx.quadraticCurveTo(-L - 2 * s, sway * 0.7, -L * 0.8, W * 0.7 + sway * 0.4);
    ctx.stroke();
    ctx.restore();
  }

  function drawNecromancer(ctx, e, o) {
    const s = o.bodyScale;
    const t = o.gameTime;
    const bob = o.bob || 0;
    const hurt = e.hurtFlash > 0;
    const phase = e.necroPhase || 1;
    const m = getNecroMemory(e, t);
    const age = t - m.castT;
    const castDur = m.castKind === 'summon' || m.castKind === 'erupt' ? 0.85 : 0.5;
    let castK = castEnvelope(age, castDur);
    let kind = castK > 0 ? m.castKind : '';
    const cs = typeof necroCutscene !== 'undefined' ? necroCutscene : null;
    if (cs && (!cs.necroId || cs.necroId === e.id)) {
      kind = 'summon';
      castK = 0.75 + 0.25 * Math.sin(t * 6);
    }
    const shielded = !!(e.necroShieldInvuln || (e.necroShieldHp || 0) > 0);
    const isStagger = e.state === 'stagger';
    const teleA = clamp((t - m.teleT) / 0.45, 0, 1);
    const stepSway = Math.sin(e.stepPhase || 0);

    // --- Поза ---
    let lean = 0;
    let tilt = stepSway * 0.035;
    let stX = 8.5 * s;
    let stY = 12.5 * s;
    let stAng = -0.2 + stepSway * 0.05;
    let stPush = 0;
    let stLen = 1;
    let lhX = 8 * s;
    let lhY = -12.5 * s;
    let lhOpen = false;
    let flameK = 0.25 + (phase - 1) * 0.18;
    let auraK = 0;
    if (shielded) {
      // Поддержание щита: посох приподнят, ладонь раскрыта вперёд
      stAng = -0.36;
      lhX = 12 * s;
      lhY = -8 * s;
      lhOpen = true;
      flameK += 0.2;
      auraK = 0.35;
    }
    if (kind === 'skull') {
      stAng = lerp(stAng, -0.04, castK);
      stPush = 6 * s * castK;
      stX += 2 * s * castK;
      lean = 2 * s * castK;
      flameK = Math.max(flameK, castK * 1.15);
    } else if (kind === 'palm') {
      lhX = lerp(lhX, 19 * s, castK);
      lhY = lerp(lhY, -3 * s, castK);
      lhOpen = true;
      lean = 3 * s * castK;
      tilt -= 0.12 * castK;
    } else if (kind === 'summon' || kind === 'erupt') {
      // Призыв: руки разведены, посох воздет к небу (укорочен в перспективе)
      stX = lerp(stX, 5 * s, castK);
      stY = lerp(stY, 13 * s, castK);
      stAng = lerp(stAng, -0.3, castK);
      stLen = lerp(1, 0.6, castK);
      lhX = lerp(lhX, 3 * s, castK);
      lhY = lerp(lhY, -19 * s, castK);
      lhOpen = true;
      lean = -1.5 * s * castK;
      flameK = Math.max(flameK, 0.6 + castK * 0.5);
      auraK = Math.max(auraK, castK);
    }
    if (isStagger) {
      tilt = Math.sin(t * 26) * 0.13;
      lean = -2.5 * s;
      flameK *= 0.6;
    }

    ctx.save();
    // Проявление после телепорта
    if (teleA < 1) {
      ctx.strokeStyle = `rgba(196, 116, 255, ${0.75 * (1 - teleA)})`;
      ctx.lineWidth = 2 + 5 * (1 - teleA);
      ctx.beginPath();
      ctx.arc(0, 0, (e.radius + 28) * (1 - teleA * 0.6), 0, TAU);
      ctx.stroke();
      ctx.globalAlpha *= 0.2 + 0.8 * teleA;
    }
    if (auraK > 0) drawNecroAura(ctx, s, t, auraK);

    ctx.translate(lean, bob * 0.45);
    ctx.rotate(tilt);

    // 1. Плащ
    drawNecroCloak(ctx, e, s, t, hurt, phase);

    // 2. Правая рука с посохом
    drawRobeSleeve(ctx, s, 1, stX, stY, hurt);
    ctx.save();
    ctx.translate(stX, stY);
    ctx.rotate(stAng);
    ctx.translate(stPush, 0);
    drawNecroStaff(ctx, s, hurt, t, flameK, phase, stLen);
    ctx.restore();
    drawBonyHand(ctx, stX + Math.cos(stAng) * stPush, stY + Math.sin(stAng) * stPush, 2.4 * s, stAng, hurt, false);

    // 3. Левая рука (ладонь, отталкивание, призыв)
    drawRobeSleeve(ctx, s, -1, lhX, lhY, hurt);
    const lhRot = Math.atan2(lhY + 12.5 * s, lhX - 1.5 * s);
    if (kind === 'palm' || kind === 'summon' || kind === 'erupt' || shielded) {
      const pk = kind ? castK : 0.4 + 0.15 * Math.sin(t * 7);
      const pr = (kind === 'palm' ? 12 : 8) * s * (0.5 + pk * 0.6);
      const pg = ctx.createRadialGradient(lhX, lhY, 0.5, lhX, lhY, pr);
      pg.addColorStop(0, `rgba(246, 222, 255, ${0.8 * pk})`);
      pg.addColorStop(0.45, `rgba(178, 86, 255, ${0.5 * pk})`);
      pg.addColorStop(1, 'rgba(90, 20, 170, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(lhX, lhY, pr, 0, TAU);
      ctx.fill();
      if (kind === 'palm') {
        ctx.strokeStyle = `rgba(226, 160, 255, ${0.8 * castK})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lhX, lhY, pr * 1.1, lhRot - 0.9, lhRot + 0.9);
        ctx.stroke();
      }
    }
    drawBonyHand(ctx, lhX, lhY, 2.3 * s, lhRot, hurt, lhOpen);

    // 4. Торс: мантия, пояс с подсумками и черепом
    ctx.save();
    const breath = 1 + Math.sin(t * 2.6) * 0.018;
    ctx.scale(breath, 2 - breath);
    ctx.fillStyle = hurt
      ? '#dcc0f2'
      : radGrad(ctx, 'nTorso' + s, 3 * s, -3 * s, 1.5, 0, 0, 17 * s, [
          [0, '#4b2f68'],
          [0.55, '#2a183c'],
          [1, '#0c0612']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0, 12.5 * s, 16 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Рваные складки мантии
    ctx.strokeStyle = 'rgba(6, 3, 9, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-8 * s, -6 * s);
    ctx.quadraticCurveTo(-2 * s, -9 * s, 5 * s, -11 * s);
    ctx.moveTo(-8 * s, 6 * s);
    ctx.quadraticCurveTo(-2 * s, 9 * s, 5 * s, 11 * s);
    ctx.stroke();
    // Пояс
    ctx.lineCap = 'butt';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath();
    ctx.arc(0.5 * s, 0, 11.6 * s, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : '#4b3020';
    ctx.lineWidth = 2.2 * s;
    ctx.stroke();
    // Подсумки
    for (const pa of [-0.82, 1.02]) {
      ctx.save();
      ctx.translate(0.5 * s + Math.cos(pa) * 12 * s, Math.sin(pa) * 12 * s);
      ctx.rotate(pa);
      ctx.fillStyle = hurt ? '#ffffff' : '#5a3a22';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-1.6 * s, -2.4 * s, 3.4 * s, 4.8 * s, 1 * s);
      else ctx.rect(-1.6 * s, -2.4 * s, 3.4 * s, 4.8 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3a2414';
      ctx.fillRect(-1.6 * s, -2.4 * s, 1.4 * s, 4.8 * s);
      ctx.restore();
    }
    // Черепок-оберег на поясе
    drawSkull(ctx, 0.5 * s + Math.cos(0.62) * 12.2 * s, Math.sin(0.62) * 12.2 * s, 2.2 * s, 0.62, hurt, 0.35);
    ctx.restore();

    // 5. Костяные наплечники с черепами
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(1 * s, side * 12.8 * s);
      for (let k = 0; k < 3; k++) {
        boneSpike(
          ctx,
          (-1 - k * 2.6) * s,
          side * 2 * s,
          (-5 - k * 3) * s,
          side * (6.8 + k * 0.6) * s,
          2.2 * s,
          hurt
        );
      }
      ctx.fillStyle = hurt
        ? '#ffffff'
        : radGrad(ctx, 'nPaul' + s, 1.5 * s, -1.5 * s, 0.5, 0, 0, 7.5 * s, [
            [0, BONE.hi],
            [0.55, BONE.mid],
            [1, BONE.deep]
          ]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 * s, 5.6 * s, side * 0.25, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(70, 56, 40, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-0.5 * s, 0, 4.4 * s, side === -1 ? -2.6 : 0.5, side === -1 ? -0.5 : 2.6);
      ctx.stroke();
      drawSkull(ctx, 1.8 * s, side * 0.6 * s, 3.2 * s, side * 0.25, hurt, phase >= 2 ? 0.75 : 0.45);
      ctx.restore();
    }

    // 6. Капюшон с горящими глазами в тени
    const hR = 8.8 * s;
    const hoodSway = Math.sin(t * 2 + (e.stepPhase || 0) * 0.5) * 0.8 * s;
    ctx.save();
    ctx.translate(1.5 * s, 0);
    ctx.fillStyle = hurt
      ? '#d4b4ee'
      : radGrad(ctx, 'nHood' + s, 2 * s, -2 * s, 1, -1 * s, 0, hR * 1.6, [
          [0, '#40265a'],
          [0.6, '#24143a'],
          [1, '#0c0614']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-hR * 1.7, hoodSway);
    ctx.quadraticCurveTo(-hR * 0.35, -hR * 1.22, hR * 0.95, -hR * 0.82);
    ctx.quadraticCurveTo(hR * 1.32, 0, hR * 0.95, hR * 0.82);
    ctx.quadraticCurveTo(-hR * 0.35, hR * 1.22, -hR * 1.7, hoodSway);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Шов и складки
    ctx.strokeStyle = 'rgba(6, 3, 10, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-hR * 1.45, hoodSway * 0.8);
    ctx.lineTo(hR * 0.2, 0);
    ctx.moveTo(-hR * 0.95, -hR * 0.4);
    ctx.quadraticCurveTo(-hR * 0.1, -hR * 0.66, hR * 0.55, -hR * 0.5);
    ctx.moveTo(-hR * 0.95, hR * 0.4);
    ctx.quadraticCurveTo(-hR * 0.1, hR * 0.66, hR * 0.55, hR * 0.5);
    ctx.stroke();
    // Глубокая тень лица
    ctx.fillStyle = '#060309';
    ctx.beginPath();
    ctx.ellipse(hR * 0.74, 0, hR * 0.4, hR * 0.58, 0, 0, TAU);
    ctx.fill();
    // Рваная фиолетовая кайма проёма
    ctx.strokeStyle = '#6f3fa6';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(hR * 0.3, 0, hR * 0.78, -1.08, 1.08);
    ctx.stroke();
    // Горящие глаза
    const eyeA = clamp(0.7 + (phase - 1) * 0.15 + castK * 0.25 + Math.sin(t * 9) * 0.06, 0, 1);
    for (const sy of [-1, 1]) {
      const ex = hR * 0.86;
      const ey = sy * hR * 0.26;
      const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, 3.4 * s);
      eg.addColorStop(0, `rgba(250, 232, 255, ${eyeA})`);
      eg.addColorStop(0.35, `rgba(192, 110, 255, ${eyeA * 0.75})`);
      eg.addColorStop(1, 'rgba(110, 30, 200, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, 3.4 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fbefff';
      ctx.fillRect(ex - 0.5 * s, ey - 0.75 * s, 1.4 * s, 1.5 * s);
    }
    ctx.restore();

    ctx.restore();

    // 7. Парящие огоньки душ вокруг Некроманта
    const nW = phase >= 2 ? 4 : 3;
    const wSpeed = phase >= 2 ? 3 : 2.2;
    for (let k = 0; k < nW; k++) {
      const a = t * wSpeed + (TAU / nW) * k;
      const R = e.radius + 10 + Math.sin(t * 3 + k) * 2;
      const wx = Math.cos(a) * R;
      const wy = Math.sin(a) * R;
      const tx = Math.sin(a) * 7;
      const ty = -Math.cos(a) * 7;
      ctx.strokeStyle = 'rgba(176, 96, 255, 0.4)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + tx, wy + ty);
      ctx.stroke();
      ctx.fillStyle = 'rgba(186, 108, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(wx, wy, 3.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#efd8ff';
      ctx.beginPath();
      ctx.arc(wx, wy, 1.6, 0, TAU);
      ctx.fill();
    }
  }

  // =========================================================================
  // 2. КОСТЯНОЙ ГОЛЕМ
  // =========================================================================
  function drawGolemFist(ctx, f, s, hurt, chargeK) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.sc, f.sc);
    const r = 6.2 * s;
    if (chargeK > 0.02) {
      const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.2);
      g.addColorStop(0, `rgba(226, 170, 255, ${0.55 * chargeK})`);
      g.addColorStop(1, 'rgba(120, 30, 210, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.2, 0, TAU);
      ctx.fill();
    }
    // Шипы на костяшках
    for (let i = 0; i < 4; i++) {
      const y = (i - 1.5) * r * 0.5;
      boneSpike(ctx, r * 0.95, y, r * 1.55, y * 1.1, r * 0.3, hurt);
    }
    // Кисть
    ctx.fillStyle = hurt
      ? '#ffffff'
      : radGrad(ctx, 'gFist' + s, -r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.1, [
          [0, BONE.hi],
          [0.55, BONE.mid],
          [1, BONE.deep]
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.92, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Фаланги
    ctx.strokeStyle = 'rgba(60, 48, 34, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const y = (i - 1.5) * r * 0.5;
      ctx.moveTo(-r * 0.2, y * 0.8);
      ctx.lineTo(r * 0.6, y);
    }
    ctx.stroke();
    // Костяшки
    for (let i = 0; i < 4; i++) boneKnob(ctx, r * 0.78, (i - 1.5) * r * 0.5, r * 0.28, hurt);
    // Большой палец (к центру тела)
    boneKnob(ctx, r * 0.15, -f.side * r * 0.86, r * 0.3, hurt);
    // Фиолетовые трещины-руны
    ctx.strokeStyle = `rgba(198, 112, 255, ${0.55 + 0.4 * chargeK})`;
    ctx.lineWidth = Math.max(1, 0.45 * s);
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.3);
    ctx.lineTo(-r * 0.15, r * 0.05);
    ctx.lineTo(-r * 0.35, r * 0.45);
    ctx.moveTo(-r * 0.15, r * 0.05);
    ctx.lineTo(r * 0.3, -r * 0.15);
    ctx.stroke();
    ctx.restore();
  }

  function drawBoneGolem(ctx, e, o, airPose) {
    const s = o.bodyScale;
    const t = o.gameTime;
    const bob = airPose ? 0 : o.bob || 0;
    const dur = Math.max(0.01, o.dur || e.stateDuration || 0.7);
    const hurt = e.hurtFlash > 0;
    const st = e.state;
    const k = clamp((e.stateTimer || 0) / dur, 0, 1);
    const slamWind = !airPose && st === 'windup';
    const slamRec = !airPose && st === 'recovery' && e.attackType === 'golem_slam';
    const stride = airPose ? 0 : Math.sin(e.stepPhase || 0);
    let lean = 0;
    let tilt = stride * 0.03;
    let raise = 0;
    if (slamWind) {
      raise = easeOut(k);
      lean = -3 * s * raise;
    } else if (airPose) {
      raise = 1;
    }
    if (slamRec) lean = 2.5 * s * (1 - k);
    if (!airPose && st === 'stagger') {
      tilt = Math.sin(t * 22) * 0.08;
      lean = -2 * s;
    }
    const pulse = 0.65 + 0.35 * Math.sin(t * (slamWind ? 14 : 5));
    const coreK = clamp(pulse + raise * 0.4, 0, 1.3);

    const fists = [-1, 1].map((side) => {
      let x = (13 + stride * side * 2.2) * s;
      let y = side * 17.5 * s;
      let sc = 1;
      if (raise > 0) {
        x = lerp(x, 5 * s, raise);
        y = lerp(y, side * 8.5 * s, raise);
        sc = 1 + 0.38 * raise;
      }
      if (slamRec) {
        const r = easeOut(k);
        x = lerp(21 * s, 13 * s, r);
        y = side * lerp(10.5, 17.5, r) * s;
        sc = lerp(0.9, 1, r);
      }
      return { side, x, y, sc };
    });

    ctx.save();
    ctx.translate(lean, bob * 0.5);
    ctx.rotate(tilt);

    // Ударная волна от кулаков после «Удара по земле»
    if (slamRec) {
      const fade = 1 - k;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const ix = 21 * s;
        const iy = side * 10.5 * s;
        ctx.strokeStyle = `rgba(196, 110, 255, ${0.7 * fade})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ix, iy, (6 + 10 * k) * s, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = `rgba(40, 20, 50, ${0.75 * fade})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let c = 0; c < 6; c++) {
          const a = (TAU / 6) * c + side * 0.4;
          ctx.moveTo(ix + Math.cos(a) * 3 * s, iy + Math.sin(a) * 3 * s);
          ctx.lineTo(ix + Math.cos(a + 0.2) * 8 * s, iy + Math.sin(a + 0.2) * 8 * s);
          ctx.lineTo(ix + Math.cos(a - 0.1) * 12 * s, iy + Math.sin(a - 0.1) * 12 * s);
        }
        ctx.stroke();
      }
    }

    // 1. Таз и шипастый хребет за спиной
    ctx.fillStyle = hurt ? '#ffffff' : BONE.low;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-14.5 * s, 0, 4.6 * s, 9 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const x = (-16 + i * 4.4) * s;
      for (const side of [-1, 1]) boneSpike(ctx, x, side * 1.4 * s, x - 4.2 * s, side * 5 * s, 2 * s, hurt);
    }

    // 2. Грудная клетка с пульсирующим ядром
    ctx.save();
    const breath = 1 + Math.sin(t * 2.2) * 0.02;
    ctx.scale(breath, 2 - breath);
    ctx.fillStyle = '#150b1b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-1 * s, 0, 14 * s, 15.5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    const cR = 12 * s * (0.85 + 0.15 * Math.min(1, coreK));
    const cg = ctx.createRadialGradient(3 * s, 0, 1, 3 * s, 0, cR);
    cg.addColorStop(0, `rgba(244, 210, 255, ${0.9 * Math.min(1, coreK)})`);
    cg.addColorStop(0.35, `rgba(178, 80, 255, ${0.62 * Math.min(1, coreK)})`);
    cg.addColorStop(1, 'rgba(80, 14, 150, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(3 * s, 0, cR, 0, TAU);
    ctx.fill();
    // Кристалл-сердце
    const dS = (2.6 + 0.5 * coreK) * s;
    ctx.fillStyle = '#f6e2ff';
    ctx.strokeStyle = '#7b2fd0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(3 * s + dS * 1.2, 0);
    ctx.lineTo(3 * s, -dS);
    ctx.lineTo(3 * s - dS * 1.2, 0);
    ctx.lineTo(3 * s, dS);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Позвоночник
    boneLine(ctx, -15 * s, 0, 6 * s, 0, 2.6 * s, hurt);
    for (const vx of [-12, -8, -4]) boneKnob(ctx, vx * s, 0, 1.7 * s, hurt);
    // Рёбра одним путём
    ctx.beginPath();
    for (const rx of [-10, -6, -2, 2]) {
      for (const side of [-1, 1]) {
        ctx.moveTo(rx * s, side * 1.6 * s);
        ctx.quadraticCurveTo((rx + 2) * s, side * 15 * s, (rx + 7) * s, side * 12.4 * s);
      }
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2 * s + 2.6;
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.lineWidth = 2.2 * s;
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.hi;
    ctx.lineWidth = 0.7 * s;
    ctx.stroke();
    // Грудина
    boneLine(ctx, 6 * s, 0, 10.5 * s, 0, 2.3 * s, hurt);
    // Фиолетовые жилы-связки
    ctx.strokeStyle = `rgba(190, 96, 255, ${0.3 + 0.3 * Math.min(1, coreK)})`;
    ctx.lineWidth = Math.max(1, 0.5 * s);
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(-8 * s, side * 6 * s);
      ctx.lineTo(-4 * s, side * 9 * s);
      ctx.lineTo(0, side * 7 * s);
      ctx.lineTo(4 * s, side * 10 * s);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Руки (плечо → локоть → две кости предплечья)
    for (const f of fists) {
      const shx = 1 * s;
      const shy = f.side * 16 * s;
      const ex = (shx + f.x) * 0.5 - 3 * s;
      const ey = f.side * (Math.max(Math.abs(shy), Math.abs(f.y)) + 3.5 * s);
      boneLine(ctx, shx, shy, ex, ey, 3.4 * s, hurt);
      const dx = f.x - ex;
      const dy = f.y - ey;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 1.2 * s;
      const ny = (dx / len) * 1.2 * s;
      boneLine(ctx, ex + nx, ey + ny, f.x + nx, f.y + ny, 1.8 * s, hurt);
      boneLine(ctx, ex - nx, ey - ny, f.x - nx, f.y - ny, 1.8 * s, hurt);
      ctx.strokeStyle = `rgba(190, 96, 255, ${0.45 + 0.3 * raise})`;
      ctx.lineWidth = Math.max(1, 0.55 * s);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(f.x, f.y);
      ctx.stroke();
      boneKnob(ctx, ex, ey, 2.4 * s, hurt);
      boneSpike(ctx, ex - 1 * s, ey + f.side * 1.5 * s, ex - 5 * s, ey + f.side * 5 * s, 1.8 * s, hurt);
    }

    // 4. Кулаки (опущенные — под наплечниками и головой)
    if (raise <= 0.5) for (const f of fists) drawGolemFist(ctx, f, s, hurt, raise + (slamRec ? 0.5 * (1 - k) : 0));

    // 5. Наплечники из сросшихся черепов и шипов
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0, side * 16 * s);
      boneSpike(ctx, -2 * s, side * 3 * s, -10 * s, side * 9.5 * s, 3.2 * s, hurt);
      boneSpike(ctx, 2 * s, side * 4 * s, -1.5 * s, side * 11 * s, 2.6 * s, hurt);
      boneSpike(ctx, -6 * s, side * 1.5 * s, -14 * s, side * 4 * s, 2.4 * s, hurt);
      ctx.fillStyle = hurt
        ? '#ffffff'
        : radGrad(ctx, 'gPaul' + s, 2 * s, -2 * s, 1, 0, 0, 8.5 * s, [
            [0, BONE.hi],
            [0.55, BONE.mid],
            [1, BONE.deep]
          ]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8 * s, 7 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      drawSkull(ctx, -3 * s, side * 2.6 * s, 2.8 * s, side * 0.9, hurt, 0.4 * coreK);
      drawSkull(ctx, -1.5 * s, -side * 2.6 * s, 2.4 * s, -side * 0.2, hurt, 0.35 * coreK);
      drawSkull(ctx, 2.5 * s, side * 0.5 * s, 3.4 * s, side * 0.35, hurt, 0.55 * coreK);
      ctx.restore();
    }

    // 6. Голова-череп с тяжёлой надбровной дугой и горящими глазами
    const hx = 9.5 * s - 1.5 * s * raise;
    const eyeG = ctx.createRadialGradient(hx + 3 * s, 0, 0, hx + 3 * s, 0, 7 * s);
    eyeG.addColorStop(0, `rgba(220, 150, 255, ${0.4 * Math.min(1, coreK)})`);
    eyeG.addColorStop(1, 'rgba(120, 30, 210, 0)');
    ctx.fillStyle = eyeG;
    ctx.beginPath();
    ctx.arc(hx + 3 * s, 0, 7 * s, 0, TAU);
    ctx.fill();
    drawSkull(ctx, hx, 0, 5.6 * s, 0, hurt, 1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx + 1.6 * s, -4.4 * s);
    ctx.quadraticCurveTo(hx + 4.2 * s, 0, hx + 1.6 * s, 4.4 * s);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.lineWidth = 0.9 * s;
    ctx.stroke();

    // 7. Поднятые над головой кулаки (ближе к камере)
    if (raise > 0.5) for (const f of fists) drawGolemFist(ctx, f, s, hurt, raise);

    ctx.restore();
  }

  // Прыжок Голема: взлёт с места и падение в зону удара (вызывается из render_world.drawGolemDrops)
  function drawGolemLeap(ctx, gd, prog, gameTime) {
    if (typeof enemies === 'undefined' || !Array.isArray(enemies)) return;
    let golem = null;
    for (const en of enemies) {
      if (en.archetype === 'bone_golem' && en.golemAirborne && en.state !== 'dead' && (!gd.golemId || en.id === gd.golemId)) {
        golem = en;
        break;
      }
    }
    if (!golem) return;
    const opts = { bodyScale: 2.45, bob: 0, dur: 1, gameTime };
    // Взлёт: модель уходит вверх, растёт и тает
    if (prog < 0.28) {
      const k = prog / 0.28;
      ctx.save();
      ctx.translate(golem.x, golem.y - k * 60);
      ctx.globalAlpha *= 1 - k;
      ctx.rotate(golem.angle || 0);
      const sc = 1 + k * 0.9;
      ctx.scale(sc, sc);
      drawBoneGolem(ctx, golem, opts, true);
      ctx.restore();
    }
    // Падение: модель проявляется сверху и уменьшается до реального размера к приземлению
    if (prog > 0.55) {
      const k = (prog - 0.55) / 0.45;
      const h = (1 - k) * (1 - k);
      ctx.save();
      ctx.translate(gd.x, gd.y - h * 90);
      ctx.globalAlpha *= clamp(k * 1.6, 0, 1);
      ctx.rotate(golem.angle || 0);
      const sc = 1 + h * 0.8;
      ctx.scale(sc, sc);
      drawBoneGolem(ctx, golem, opts, true);
      ctx.restore();
    }
  }

  // =========================================================================
  // 3. СКЕЛЕТ-ВОИН
  // =========================================================================
  // Ржавый меч с кожаной рукоятью (клинок к +X)
  function drawRustySword(ctx, s, hurt) {
    ctx.save();
    ctx.lineJoin = 'round';
    // Навершие
    ctx.fillStyle = hurt ? '#ffffff' : '#5c5650';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-9.6 * s, 0, 2 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Рукоять с кожаной обмоткой
    ctx.fillStyle = hurt ? '#ffffff' : '#4a2e1a';
    ctx.fillRect(-8.2 * s, -1.6 * s, 7.6 * s, 3.2 * s);
    ctx.strokeRect(-8.2 * s, -1.6 * s, 7.6 * s, 3.2 * s);
    ctx.strokeStyle = '#7a5232';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let gx = -7.4; gx <= -1.6; gx += 1.8) {
      ctx.moveTo(gx * s, -1.4 * s);
      ctx.lineTo((gx + 1.1) * s, 1.4 * s);
    }
    ctx.stroke();
    // Простая железная гарда
    ctx.fillStyle = hurt ? '#ffffff' : '#45403b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-1 * s, -6 * s);
    ctx.lineTo(1.4 * s, -5.4 * s);
    ctx.lineTo(1.4 * s, 5.4 * s);
    ctx.lineTo(-1 * s, 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(132, 72, 34, 0.7)';
    ctx.fillRect(-0.6 * s, 3 * s, 1.4 * s, 1.6 * s);
    // Клинок с зазубринами
    const bladeLen = 31 * s;
    const hw = 2.7 * s;
    const bx = 1.4 * s;
    ctx.fillStyle = hurt
      ? '#ffffff'
      : linGrad(ctx, 'skBlade' + s, 0, -hw, 0, hw, [
          [0, '#d2ccc0'],
          [0.45, '#9c968c'],
          [0.55, '#5f5951'],
          [1, '#37332d']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx, -hw);
    ctx.lineTo(bx + bladeLen * 0.3, -hw * 0.92);
    ctx.lineTo(bx + bladeLen * 0.33, -hw * 0.55);
    ctx.lineTo(bx + bladeLen * 0.37, -hw * 0.9);
    ctx.lineTo(bx + bladeLen * 0.82, -hw * 0.7);
    ctx.lineTo(bx + bladeLen, 0);
    ctx.lineTo(bx + bladeLen * 0.8, hw * 0.72);
    ctx.lineTo(bx + bladeLen * 0.6, hw * 0.82);
    ctx.lineTo(bx + bladeLen * 0.56, hw * 0.5);
    ctx.lineTo(bx + bladeLen * 0.52, hw * 0.86);
    ctx.lineTo(bx, hw);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!hurt) {
      // Пятна ржавчины
      ctx.fillStyle = 'rgba(128, 66, 30, 0.62)';
      ctx.beginPath();
      ctx.ellipse(bx + 5 * s, 0.9 * s, 2 * s, 1 * s, 0.2, 0, TAU);
      ctx.ellipse(bx + 14 * s, -1 * s, 2.6 * s, 0.9 * s, -0.1, 0, TAU);
      ctx.ellipse(bx + 22 * s, 0.7 * s, 1.6 * s, 0.8 * s, 0.3, 0, TAU);
      ctx.fill();
    }
    // Дол
    ctx.strokeStyle = 'rgba(36, 32, 28, 0.7)';
    ctx.lineWidth = 0.9 * s;
    ctx.beginPath();
    ctx.moveTo(bx + 2 * s, 0);
    ctx.lineTo(bx + bladeLen * 0.62, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Круглый деревянный щит с железной оковкой и умбоном (лицевая сторона к +X)
  function drawRoundShield(ctx, s, hurt, open) {
    const rx = lerp(3.6, 5.6, open) * s;
    const ry = 11 * s;
    ctx.save();
    ctx.fillStyle = hurt
      ? '#ffffff'
      : linGrad(ctx, 'skShield' + s, 0, -ry, 0, ry, [
          [0, '#8c6642'],
          [0.5, '#6a4a2c'],
          [1, '#3c2816']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Доски и трещина
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = 'rgba(28, 16, 8, 0.7)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (const py of [-5.5, -1.8, 1.8, 5.5]) {
      ctx.moveTo(-rx, py * s);
      ctx.lineTo(rx, (py + 0.4) * s);
    }
    ctx.moveTo(rx * 0.2, -9 * s);
    ctx.lineTo(rx * 0.5, -6.5 * s);
    ctx.lineTo(rx * 0.1, -4.2 * s);
    ctx.stroke();
    ctx.restore();
    // Железный обод
    ctx.strokeStyle = '#2c2e32';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx - 0.5 * s, ry - 0.5 * s, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160, 166, 172, 0.55)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx - 0.5 * s, ry - 0.5 * s, 0, PI * 1.1, PI * 1.7);
    ctx.stroke();
    // Заклёпки по ободу
    ctx.fillStyle = '#8a8e94';
    ctx.beginPath();
    for (const a of [-1.2, -0.4, 0.4, 1.2, 2.2, 4.1]) {
      const px = Math.cos(a) * (rx - 0.6 * s);
      const py = Math.sin(a) * (ry - 0.6 * s);
      ctx.moveTo(px + 0.75 * s, py);
      ctx.arc(px, py, 0.75 * s, 0, TAU);
    }
    ctx.fill();
    // Умбон
    ctx.save();
    ctx.translate(rx * 0.45, 0);
    ctx.fillStyle = hurt
      ? '#ffffff'
      : radGrad(ctx, 'skUmb' + s, -0.6 * s, -0.8 * s, 0.3, 0, 0, 3 * s, [
          [0, '#c9ced4'],
          [0.5, '#7c8187'],
          [1, '#32353a']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.2 * s, 2.9 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // Помятый стальной шлем + череп с горящими глазницами
  function drawDentedHelm(ctx, s, hurt) {
    const hR = 7.8 * s;
    ctx.save();
    ctx.translate(2 * s, 0);
    // Лицевая часть черепа из-под шлема
    ctx.fillStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(hR * 0.86, 0, hR * 0.36, hR * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(hR * 1.15, -hR * 0.22);
    ctx.lineTo(hR * 1.15, hR * 0.22);
    for (const ty of [-0.12, 0, 0.12]) {
      ctx.moveTo(hR * 1.08, ty * hR);
      ctx.lineTo(hR * 1.2, ty * hR);
    }
    ctx.stroke();
    // Купол шлема
    ctx.fillStyle = hurt
      ? '#ffffff'
      : radGrad(ctx, 'skHelm' + s, -1.5 * s, -2.5 * s, 0.8, 0, 0, hR * 1.1, [
          [0, '#bcc1c6'],
          [0.45, '#767c82'],
          [1, '#2a2e33']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-0.4 * s, 0, hR * 0.9, hR * 0.92, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Гребень-ребро
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-hR * 0.92, 0);
    ctx.lineTo(hR * 0.62, 0);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : '#a2a8ae';
    ctx.lineWidth = 1.3 * s;
    ctx.stroke();
    // Наносник
    ctx.fillStyle = hurt ? '#ffffff' : '#5a6066';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.fillRect(hR * 0.62, -0.8 * s, hR * 0.5, 1.6 * s);
    ctx.strokeRect(hR * 0.62, -0.8 * s, hR * 0.5, 1.6 * s);
    if (!hurt) {
      // Вмятины
      ctx.strokeStyle = 'rgba(18, 20, 24, 0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-2 * s, -3.6 * s, 1.7 * s, 0.4, 2.6);
      ctx.moveTo(4.1 * s, 3.6 * s);
      ctx.arc(2.6 * s, 3.6 * s, 1.5 * s, 0, 2.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 238, 242, 0.5)';
      ctx.beginPath();
      ctx.arc(-2 * s, -3.9 * s, 1.7 * s, 3.6, 5.6);
      ctx.stroke();
      // Ржавые потёки
      ctx.fillStyle = 'rgba(122, 68, 32, 0.5)';
      ctx.beginPath();
      ctx.ellipse(-4 * s, 3 * s, 1.8 * s, 1 * s, 0.6, 0, TAU);
      ctx.ellipse(3 * s, -4.4 * s, 1.3 * s, 0.7 * s, -0.4, 0, TAU);
      ctx.fill();
    }
    // Заклёпки по ободу
    ctx.fillStyle = '#9ea4aa';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = -2.3 + i * 0.77;
      const px = -0.4 * s + Math.cos(a) * hR * 0.78;
      const py = Math.sin(a) * hR * 0.8;
      ctx.moveTo(px + 0.6 * s, py);
      ctx.arc(px, py, 0.6 * s, 0, TAU);
    }
    ctx.fill();
    // Горящие фиолетовые глазницы
    for (const sy of [-1, 1]) {
      ctx.fillStyle = '#120a16';
      ctx.beginPath();
      ctx.arc(hR * 0.98, sy * 2 * s, 1.15 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 104, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(hR * 1.0, sy * 2 * s, 2 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#f4e2ff';
      ctx.beginPath();
      ctx.arc(hR * 1.0, sy * 2 * s, 0.65 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSkeletonWarrior(ctx, e, o) {
    const s = o.bodyScale;
    const t = o.gameTime;
    const bob = o.bob || 0;
    const dur = Math.max(0.01, o.dur || 0.3);
    const hurt = e.hurtFlash > 0;
    const st = e.state;
    const sd = e.swingDir || 1;
    const isAttack = st === 'windup' || st === 'active' || st === 'recovery';
    const k = clamp((e.stateTimer || 0) / dur, 0, 1);
    const stepSway = Math.sin(e.stepPhase || 0);
    let tilt = stepSway * 0.05;
    let shiftX = 0;
    if (st === 'windup') {
      tilt = 0.22 * k * sd;
      shiftX = -2 * k * s;
    } else if (st === 'active') {
      tilt = lerp(0.22, -0.24, k) * sd;
      shiftX = 3.4 * (1 - k * 0.35) * s;
    } else if (st === 'recovery') {
      tilt = lerp(-0.24, 0, k) * sd;
    } else if (st === 'stagger') {
      tilt = Math.sin(t * 26) * 0.15;
      shiftX = -2.5 * s;
    }
    const by = bob * 0.5;

    ctx.save();
    // 1. Рваная фиолетовая накидка
    ctx.save();
    ctx.translate(shiftX, by);
    ctx.rotate(tilt);
    drawRaggedCape(ctx, e, s, t, hurt, 12.5 * s, 12.5 * s, [
      [0, '#140a1c'],
      [0.55, '#33193f'],
      [1, '#4c2a5e']
    ], 'skCape');
    ctx.restore();

    // Плечи в кадре сущности (с учётом наклона корпуса)
    const shL = rotPt(1.5 * s, -10.8 * s, tilt, shiftX, by);
    const shR = rotPt(1.5 * s, 10.8 * s, tilt, shiftX, by);

    // 2. Щит в левой руке (прижат к боку, вперёд при блоке)
    let shX = 3.5 * s + shiftX * 0.6;
    let shY = -13 * s;
    let shAng = -1.32 - stepSway * 0.08;
    let shOpen = 0;
    if (e.blocking) {
      shX = 13.5 * s;
      shY = -1 * s;
      shAng = 0.05;
      shOpen = 1;
    } else if (isAttack) {
      if (st === 'windup') {
        shX = lerp(3.5, 8, k) * s;
        shY = lerp(-13, -11, k) * s;
        shAng = lerp(-1.32, -0.85, k);
      } else if (st === 'active') {
        shX = lerp(8, 1.5, k) * s;
        shY = -14 * s;
        shAng = lerp(-0.85, -1.5, k);
      } else {
        shX = lerp(1.5, 3.5, k) * s;
        shY = -13.5 * s;
        shAng = lerp(-1.5, -1.32, k);
      }
    }
    const grip = rotPt(-1.6 * s, 0, shAng, shX, shY + bob * 0.35);
    drawSkeletonArm(ctx, shL.x, shL.y, grip.x, grip.y, -1, s, hurt);
    ctx.save();
    ctx.translate(shX, shY + bob * 0.35);
    ctx.rotate(shAng);
    drawRoundShield(ctx, s, hurt, shOpen);
    ctx.restore();

    // 3. Ржавый меч в правой руке (кинематика удара по swordAngle)
    let swX = 9 * s + shiftX * 0.65;
    let swY = 11 * s;
    let swAng = 0.5 + stepSway * 0.1;
    if (e.blocking) {
      swX = 6 * s;
      swY = 12.5 * s;
      swAng = 0.95;
    } else if (isAttack) {
      swAng = o.swordAngle;
      const fwd = st === 'active' ? 6 : st === 'windup' ? -2.5 : 1;
      swX = (10 + fwd) * s;
      swY = (st === 'active' ? 7 : 11) * s * (sd >= 0 ? 1 : -0.6);
    } else if (st === 'stagger') {
      swAng = 1.7;
      swX = 5 * s;
    }
    drawSkeletonArm(ctx, shR.x, shR.y, swX, swY + bob * 0.4, 1, s, hurt);
    ctx.save();
    ctx.translate(swX, swY + bob * 0.4);
    ctx.rotate(swAng);
    drawRustySword(ctx, s, hurt);
    ctx.restore();
    drawBonyHand(ctx, swX, swY + bob * 0.4, 1.7 * s, swAng, hurt, false);

    // 4. Корпус: рёбра, перевязь, стальной наплечник, шлем
    ctx.save();
    ctx.translate(shiftX, by);
    ctx.rotate(tilt);
    const breath = 1 + Math.sin(t * 3.1 + (typeof e.id === 'string' ? e.id.length : 0)) * 0.015;
    ctx.scale(breath, 2 - breath);
    drawRibcage(ctx, s, hurt, 1);
    // Кожаная перевязь с пряжкой
    ctx.lineCap = 'butt';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(6 * s, -8.5 * s);
    ctx.lineTo(-6.5 * s, 8.5 * s);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : '#5a3a22';
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    ctx.fillStyle = '#8a7a5a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.fillRect(-1.4 * s, -1.2 * s, 2.4 * s, 2.4 * s);
    ctx.strokeRect(-1.4 * s, -1.2 * s, 2.4 * s, 2.4 * s);
    // Плечевые суставы
    for (const side of [-1, 1]) boneKnob(ctx, 1.5 * s, side * 10.8 * s, 2.2 * s, hurt);
    // Помятый стальной наплечник на правом плече
    ctx.save();
    ctx.translate(1 * s, 11 * s);
    ctx.fillStyle = hurt
      ? '#ffffff'
      : radGrad(ctx, 'skPaul' + s, 1 * s, -1 * s, 0.5, 0, 0, 6 * s, [
          [0, '#b4b9be'],
          [0.5, '#6c7278'],
          [1, '#2a2e33']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.6 * s, 4.6 * s, 0.25, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20, 22, 26, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-0.4 * s, 0, 3.4 * s, 0.4, 2.6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(122, 68, 32, 0.55)';
    ctx.beginPath();
    ctx.ellipse(1.5 * s, 1.6 * s, 1.4 * s, 0.8 * s, 0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
    drawDentedHelm(ctx, s, hurt);
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // 4. СКЕЛЕТ-ЛУЧНИК
  // =========================================================================
  // Старый деревянный лук (брюшко к +X), тетива и стрела
  function drawOldBow(ctx, s, hurt, pull, hasArrow, vib) {
    const R = 16.5 * s;
    const cx = -5 * s;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.4 * s;
    ctx.beginPath();
    ctx.arc(cx, 0, R, -1.08, 1.08);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : '#76563a';
    ctx.lineWidth = 2.6 * s;
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : 'rgba(170, 132, 92, 0.75)';
    ctx.lineWidth = 0.8 * s;
    ctx.beginPath();
    ctx.arc(cx, 0, R + 0.6 * s, -0.95, 0.95);
    ctx.stroke();
    // Тёмные трещины на древке
    ctx.strokeStyle = '#2a1a0e';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(cx, 0, R, -0.7, -0.55);
    ctx.moveTo(cx + R * Math.cos(0.5), R * Math.sin(0.5));
    ctx.arc(cx, 0, R, 0.5, 0.62);
    ctx.stroke();
    // Рукоять с истрёпанной обмоткой
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6 * s;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, 0, R, -0.17, 0.17);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : '#5e5644';
    ctx.lineWidth = 3.2 * s;
    ctx.stroke();
    ctx.strokeStyle = '#3a3428';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const a of [-0.12, -0.04, 0.04, 0.12]) {
      ctx.moveTo(cx + Math.cos(a) * (R - 1.6 * s), Math.sin(a) * (R - 1.6 * s));
      ctx.lineTo(cx + Math.cos(a + 0.05) * (R + 1.6 * s), Math.sin(a + 0.05) * (R + 1.6 * s));
    }
    ctx.stroke();
    // Тетива
    const tipX = cx + R * Math.cos(1.05);
    const tipY = R * Math.sin(1.05);
    const nockX = tipX - pull;
    ctx.strokeStyle = '#d8d0bc';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(tipX, -tipY);
    ctx.lineTo(nockX, vib);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    // Стрела
    if (hasArrow) {
      const headX = cx + R + 7 * s - pull * 0.25;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(nockX, 0);
      ctx.lineTo(headX - 2 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = '#8c6a46';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Серое оперение
      ctx.fillStyle = '#7d7f74';
      ctx.beginPath();
      ctx.moveTo(nockX + 0.5 * s, 0);
      ctx.lineTo(nockX + 4.5 * s, -1.8 * s);
      ctx.lineTo(nockX + 5.5 * s, 0);
      ctx.lineTo(nockX + 4.5 * s, 1.8 * s);
      ctx.closePath();
      ctx.fill();
      // Ржавый железный наконечник
      ctx.fillStyle = hurt ? '#ffffff' : '#6e5c4c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(headX + 2.4 * s, 0);
      ctx.lineTo(headX - 2 * s, -1.7 * s);
      ctx.lineTo(headX - 1.2 * s, 0);
      ctx.lineTo(headX - 2 * s, 1.7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Колчан со стрелами за спиной
  function drawQuiver(ctx, s, hurt) {
    ctx.save();
    ctx.translate(-5 * s, 10 * s);
    ctx.rotate(-0.25);
    ctx.fillStyle = hurt
      ? '#ffffff'
      : linGrad(ctx, 'skQuiv' + s, 0, -2.6 * s, 0, 2.6 * s, [
          [0, '#6a4a30'],
          [0.5, '#4a321e'],
          [1, '#24160c']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-7 * s, -2.6 * s, 14 * s, 5.2 * s, 2 * s);
    else ctx.rect(-7 * s, -2.6 * s, 14 * s, 5.2 * s);
    ctx.fill();
    ctx.stroke();
    // Кожаные кольца-ремешки
    ctx.strokeStyle = '#2a1a0e';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3 * s, -2.6 * s);
    ctx.lineTo(-3 * s, 2.6 * s);
    ctx.moveTo(3.5 * s, -2.6 * s);
    ctx.lineTo(3.5 * s, 2.6 * s);
    ctx.stroke();
    // Торчащие стрелы с серым оперением
    for (const [ay, al] of [
      [-1.4, 3.6],
      [0, 4.4],
      [1.3, 3.2]
    ]) {
      ctx.strokeStyle = '#8c6a46';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(6 * s, ay * s);
      ctx.lineTo((7 + al) * s, ay * 1.15 * s);
      ctx.stroke();
      ctx.fillStyle = '#7a7c70';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo((7 + al) * s, ay * 1.15 * s);
      ctx.lineTo((5 + al) * s, (ay * 1.15 - 1.3) * s);
      ctx.lineTo((3.5 + al) * s, ay * 1.15 * s);
      ctx.lineTo((5 + al) * s, (ay * 1.15 + 1.3) * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSkeletonArcher(ctx, e, o) {
    const s = o.bodyScale;
    const t = o.gameTime;
    const bob = o.bob || 0;
    const dur = Math.max(0.01, o.dur || 0.5);
    const hurt = e.hurtFlash > 0;
    const st = e.state;
    const k = clamp((e.stateTimer || 0) / dur, 0, 1);
    const stepSway = Math.sin(e.stepPhase || 0);
    let tilt = stepSway * 0.04;
    let shiftX = 0;
    // Прицеливание: 0 — лук опущен, 1 — боевая стойка с натяжением
    let aim = 0;
    let pull = 0;
    let hasArrow = false;
    let vib = 0;
    let reachQuiver = 0;
    if (st === 'windup') {
      aim = Math.min(1, k * 2.2);
      pull = 9 * s * easeOut(k);
      hasArrow = true;
      shiftX = -1.2 * s * k;
    } else if (st === 'active') {
      aim = 1;
      vib = Math.sin(t * 90) * 1.4 * s * (1 - k);
    } else if (st === 'recovery') {
      aim = 1 - k;
      reachQuiver = Math.sin(k * PI);
    } else if (st === 'stagger') {
      tilt = Math.sin(t * 26) * 0.15;
      shiftX = -2.5 * s;
    }
    const by = bob * 0.5;

    ctx.save();
    // 1. Колчан и рваная накидка
    ctx.save();
    ctx.translate(shiftX, by);
    ctx.rotate(tilt);
    drawQuiver(ctx, s, hurt);
    drawRaggedCape(ctx, e, s, t, hurt, 13 * s, 12.5 * s, [
      [0, '#121510'],
      [0.55, '#2b3226'],
      [1, '#3e4836']
    ], 'skaCape');
    ctx.restore();

    const shL = rotPt(1.5 * s, -10.6 * s, tilt, shiftX, by);
    const shR = rotPt(1.5 * s, 10.6 * s, tilt, shiftX, by);

    // 2. Лук в левой руке
    const bowX = lerp(4 * s, 6 * s, aim);
    const bowY = lerp(-7 * s, 0, aim);
    const bowAng = lerp(-0.55, 0, aim) + (1 - aim) * stepSway * 0.06;
    const gripP = rotPt(11.5 * s, 0, bowAng, bowX, bowY + bob * 0.3);
    drawSkeletonArm(ctx, shL.x, shL.y, gripP.x, gripP.y, -1, s, hurt);
    ctx.save();
    ctx.translate(bowX, bowY + bob * 0.3);
    ctx.rotate(bowAng);
    drawOldBow(ctx, s, hurt, pull, hasArrow, vib);
    ctx.restore();
    drawBonyHand(ctx, gripP.x, gripP.y, 1.6 * s, bowAng + PI * 0.5, hurt, false);

    // 3. Правая рука: тетива / тянется к колчану
    const tipX = -5 * s + 16.5 * s * Math.cos(1.05);
    let rh = rotPt(tipX - pull, 0, bowAng, bowX, bowY + bob * 0.3);
    if (aim < 1 && st !== 'windup') {
      const rest = { x: 7 * s, y: 9.5 * s };
      rh = { x: lerp(rest.x, rh.x, aim), y: lerp(rest.y, rh.y, aim) };
    }
    if (reachQuiver > 0) {
      rh = { x: lerp(rh.x, -1 * s, reachQuiver), y: lerp(rh.y, 9 * s, reachQuiver) };
    }
    drawSkeletonArm(ctx, shR.x, shR.y, rh.x, rh.y, 1, s, hurt);
    drawBonyHand(ctx, rh.x, rh.y, 1.5 * s, bowAng, hurt, false);

    // 4. Корпус: рёбра, ремень колчана, наплечная накидка, капюшон
    ctx.save();
    ctx.translate(shiftX, by);
    ctx.rotate(tilt);
    const breath = 1 + Math.sin(t * 3 + (typeof e.id === 'string' ? e.id.length : 0)) * 0.015;
    ctx.scale(breath, 2 - breath);
    drawRibcage(ctx, s, hurt, 0.85);
    // Ремень колчана наискосок
    ctx.lineCap = 'butt';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-4 * s, 9.5 * s);
    ctx.lineTo(6 * s, -8 * s);
    ctx.stroke();
    ctx.strokeStyle = hurt ? '#ffffff' : '#4e3622';
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();
    for (const side of [-1, 1]) boneKnob(ctx, 1.5 * s, side * 10.6 * s, 2.1 * s, hurt);
    // Рваная наплечная накидка (задняя половина плеч)
    const sway = Math.sin((e.stepPhase || 0) * 0.85 + t * 2.4) * 0.8 * s;
    ctx.fillStyle = hurt
      ? '#e2e8dc'
      : radGrad(ctx, 'skaMantle' + s, 0, 0, 2 * s, 0, 0, 13 * s, [
          [0, '#3c4634'],
          [0.7, '#2c3326'],
          [1, '#171b13']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(4 * s, -12.5 * s);
    const mTeeth = 9;
    for (let i = 0; i <= mTeeth; i++) {
      const a = -PI * 0.5 - (i / mTeeth) * PI;
      const rr = (i % 2 ? 10.5 : 13) * s;
      ctx.lineTo(Math.cos(a) * rr * 0.75 - 1 * s + (i % 2 ? 0 : sway * 0.4), Math.sin(a) * rr);
    }
    ctx.lineTo(4 * s, 12.5 * s);
    ctx.quadraticCurveTo(-3 * s, 5 * s, -3 * s, 0);
    ctx.quadraticCurveTo(-3 * s, -5 * s, 4 * s, -12.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Рваный тёмно-зелёно-серый капюшон, череп в проёме
    const hR = 8 * s;
    ctx.save();
    ctx.translate(1.5 * s, 0);
    ctx.fillStyle = '#0a0c08';
    ctx.beginPath();
    ctx.ellipse(hR * 0.55, 0, hR * 0.5, hR * 0.72, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = hurt ? '#ffffff' : BONE.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(hR * 0.72, 0, hR * 0.38, hR * 0.48, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(hR * 1.02, -hR * 0.2);
    ctx.lineTo(hR * 1.02, hR * 0.2);
    ctx.stroke();
    ctx.fillStyle = hurt
      ? '#eef2e8'
      : radGrad(ctx, 'skaHood' + s, 2 * s, -2 * s, 1, -1 * s, 0, hR * 1.6, [
          [0, '#505b48'],
          [0.6, '#323a2e'],
          [1, '#141811']
        ]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-hR * 1.6, sway * 0.5);
    ctx.quadraticCurveTo(-hR * 0.4, -hR * 1.2, hR * 0.62, -hR * 0.88);
    ctx.lineTo(hR * 0.8, -hR * 0.62);
    ctx.lineTo(hR * 0.5, -hR * 0.5);
    ctx.quadraticCurveTo(hR * 0.22, -hR * 0.3, hR * 0.28, 0);
    ctx.quadraticCurveTo(hR * 0.22, hR * 0.3, hR * 0.5, hR * 0.5);
    ctx.lineTo(hR * 0.8, hR * 0.62);
    ctx.lineTo(hR * 0.62, hR * 0.88);
    ctx.quadraticCurveTo(-hR * 0.4, hR * 1.2, -hR * 1.6, sway * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(8, 10, 6, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-hR * 1.35, sway * 0.4);
    ctx.lineTo(hR * 0.1, 0);
    ctx.moveTo(-hR * 0.9, -hR * 0.45);
    ctx.quadraticCurveTo(-hR * 0.1, -hR * 0.7, hR * 0.45, -hR * 0.62);
    ctx.moveTo(-hR * 0.9, hR * 0.45);
    ctx.quadraticCurveTo(-hR * 0.1, hR * 0.7, hR * 0.45, hR * 0.62);
    ctx.stroke();
    // Горящие фиолетовые глазницы
    for (const sy of [-1, 1]) {
      ctx.fillStyle = '#120a16';
      ctx.beginPath();
      ctx.arc(hR * 0.74, sy * 1.8 * s, 1.05 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 104, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(hR * 0.76, sy * 1.8 * s, 1.9 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#f4e2ff';
      ctx.beginPath();
      ctx.arc(hR * 0.77, sy * 1.8 * s, 0.6 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // ПАВШАЯ НЕЖИТЬ (груды костей вместо крови)
  // =========================================================================
  function drawUndeadDead(ctx, e) {
    const arch = e.archetype;
    const t = typeof gameTime !== 'undefined' ? gameTime : 0;
    const s = arch === 'bone_golem' ? 2.45 : arch === 'miniboss_necro' ? 1.35 : 1;
    ctx.rotate((e.angle || 0) + 0.6);
    // Прах с фиолетовым отсветом
    ctx.fillStyle = 'rgba(34, 14, 48, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 19 * s, 12 * s, 0, 0, TAU);
    ctx.fill();

    if (arch === 'miniboss_necro') {
      // Опавшая мантия, сломанный посох с погасшим черепом
      ctx.fillStyle = '#1c1028';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-16 * s, -8 * s);
      ctx.lineTo(-10 * s, -12 * s);
      ctx.lineTo(4 * s, -10 * s);
      ctx.lineTo(12 * s, -3 * s);
      ctx.lineTo(10 * s, 8 * s);
      ctx.lineTo(-2 * s, 11 * s);
      ctx.lineTo(-14 * s, 8 * s);
      ctx.lineTo(-18 * s, 1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(-6 * s, 12 * s);
      ctx.rotate(-0.2);
      drawNecroStaff(ctx, s * 0.8, false, t, 0.05, 1, 1);
      ctx.restore();
      drawSkull(ctx, 9 * s, 0, 3.6 * s, 0.4, false, 0);
      return;
    }

    if (arch === 'bone_golem') {
      boneLine(ctx, -14 * s, -6 * s, 4 * s, -9 * s, 3 * s, false);
      boneLine(ctx, -10 * s, 7 * s, 8 * s, 4 * s, 3 * s, false);
      boneLine(ctx, -4 * s, -12 * s, 2 * s, 10 * s, 2.4 * s, false);
      for (const side of [-1, 1]) boneSpike(ctx, -6 * s, side * 3 * s, -14 * s, side * 9 * s, 3 * s, false);
      ctx.fillStyle = 'rgba(120, 50, 180, 0.5)';
      ctx.strokeStyle = '#3a1460';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(1 * s, -2.4 * s);
      ctx.lineTo(3.4 * s, 0);
      ctx.lineTo(1 * s, 2.4 * s);
      ctx.lineTo(-1.4 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSkull(ctx, 12 * s, 2 * s, 5 * s, 0.8, false, 0);
      return;
    }

    // Скелеты: рассыпавшиеся кости, череп, снаряжение
    boneLine(ctx, -9 * s, -4 * s, 3 * s, -7 * s, 2 * s, false);
    boneLine(ctx, -6 * s, 5 * s, 6 * s, 3 * s, 2 * s, false);
    boneLine(ctx, -12 * s, 1 * s, -2 * s, 0, 1.8 * s, false);
    ctx.strokeStyle = BONE.low;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const rx of [-4, -1, 2]) {
      ctx.moveTo(rx * s, -2 * s);
      ctx.quadraticCurveTo((rx + 2) * s, 2 * s, rx * s, 6 * s);
    }
    ctx.stroke();
    drawSkull(ctx, 9 * s, 2 * s, 3.8 * s, 0.8, false, 0);
    if (arch === 'skeleton_melee') {
      ctx.save();
      ctx.translate(-3 * s, 11 * s);
      ctx.rotate(-0.3);
      drawRustySword(ctx, s * 0.85, false);
      ctx.restore();
      ctx.fillStyle = '#62686e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(13 * s, -7 * s, 5 * s, 4.4 * s, 0.4, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(-2 * s, -9 * s);
      ctx.rotate(0.5);
      drawOldBow(ctx, s * 0.85, false, 0, false, 0);
      ctx.restore();
    }
  }

  // =========================================================================
  // ПУБЛИЧНЫЙ ФАСАД
  // =========================================================================
  function handles(arch) {
    return !!(arch && UNDEAD_ARCHES[arch]);
  }

  function drawModel(ctx, e, opts) {
    switch (e.archetype) {
      case 'miniboss_necro':
        drawNecromancer(ctx, e, opts);
        break;
      case 'bone_golem':
        drawBoneGolem(ctx, e, opts, false);
        break;
      case 'skeleton_melee':
        drawSkeletonWarrior(ctx, e, opts);
        break;
      case 'skeleton_archer':
        drawSkeletonArcher(ctx, e, opts);
        break;
      default:
        break;
    }
  }

  window.UndeadRenderer = {
    handles,
    drawModel,
    drawDead: drawUndeadDead,
    drawGolemLeap
  };
})();
