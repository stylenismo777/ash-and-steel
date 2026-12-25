(() => {
  'use strict';

  // ============================================================================
  // РЕНДЕРЕР 4 СТИХИЙНЫХ АРЕН МИНИ-БОССОВ И ФИНАЛЬНОЙ АРЕНЫ ГЛАВЫ II
  // «Древний Лес Стихий» — Горнило Огня, Озеро Вод, Каменный Кряж,
  // Вершина Ветров и Сердце Мирового Древа.
  //
  // Экспортирует window.Ch2BossMapsRenderer:
  //   1. renderMap(ctx, map)           — богатый статический слой в arenaBuffer
  //   2. drawAmbient(ctx, map, time)   — живой стихийный слой каждый кадр (60 FPS)
  // ============================================================================

  const TAU = Math.PI * 2;

  function seededRand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Мягкое свечение через радиальный градиент (быстро и без размытия теней)
  function drawSoftGlow(ctx, x, y, rInner, rOuter, innerColor, midColor, outerColor) {
    const r0 = Math.max(0.5, rInner);
    const r1 = Math.max(r0 + 1, rOuter);
    const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    g.addColorStop(0, innerColor);
    if (midColor) g.addColorStop(0.45, midColor);
    g.addColorStop(1, outerColor || 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r1, 0, TAU);
    ctx.fill();
  }

  // Замкнутый органический многоугольник (камни, островки мха, угли)
  function traceOrganicPoly(ctx, cx, cy, rx, ry, sides, seed, jitter) {
    const n = Math.max(5, sides);
    const j = jitter != null ? jitter : 0.22;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const k = 1 - j + seededRand(seed + i * 17.3) * (j * 2);
      const px = cx + Math.cos(a) * rx * k;
      const py = cy + Math.sin(a) * ry * k;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  // Ломаная линия (трещины, жилы, корни) с возвратом точек для многослойной обводки
  function buildCrackPoints(x0, y0, x1, y1, segments, wobble, seed) {
    const pts = [];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const envelope = Math.sin(t * Math.PI);
      const off = (seededRand(seed + i * 31.7) - 0.5) * 2 * wobble * envelope;
      pts.push({
        x: x0 + dx * t + nx * off,
        y: y0 + dy * t + ny * off
      });
    }
    return pts;
  }

  function strokePolyline(ctx, pts) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  }

  // Рисует стихийную руну в заданной точке
  function drawElementRune(ctx, x, y, r, element, strokeStyle, lineWidth) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth || 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (element === 'fire') {
      // Треугольник пламени + внутренний язык
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.86, r * 0.65);
      ctx.lineTo(-r * 0.86, r * 0.65);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.quadraticCurveTo(r * 0.35, 0.1 * r, 0, r * 0.42);
      ctx.quadraticCurveTo(-r * 0.35, 0.1 * r, 0, -r * 0.45);
      ctx.stroke();
    } else if (element === 'water') {
      // Перевёрнутая чаша-треугольник + две волны
      ctx.beginPath();
      ctx.moveTo(0, r);
      ctx.lineTo(r * 0.86, -r * 0.62);
      ctx.lineTo(-r * 0.86, -r * 0.62);
      ctx.closePath();
      ctx.stroke();
      for (let k = -1; k <= 1; k += 2) {
        const wy = k * r * 0.14 - r * 0.12;
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, wy);
        ctx.quadraticCurveTo(-r * 0.22, wy - r * 0.18, 0, wy);
        ctx.quadraticCurveTo(r * 0.22, wy + r * 0.18, r * 0.45, wy);
        ctx.stroke();
      }
    } else if (element === 'earth') {
      // Ромб-кристалл + горизонтальная опора земли
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.78, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.78, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, r * 0.22);
      ctx.lineTo(r * 0.56, r * 0.22);
      ctx.moveTo(0, -r * 0.65);
      ctx.lineTo(0, r * 0.65);
      ctx.stroke();
    } else if (element === 'wind') {
      // Двойная воздушная спираль + верхний треугольник воздуха
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, -r * 0.18);
      ctx.quadraticCurveTo(0, -r * 0.88, r * 0.68, -r * 0.25);
      ctx.quadraticCurveTo(r * 0.95, 0, r * 0.55, r * 0.22);
      ctx.moveTo(-r * 0.7, r * 0.34);
      ctx.quadraticCurveTo(0, -r * 0.22, r * 0.52, r * 0.42);
      ctx.quadraticCurveTo(r * 0.25, r * 0.82, -r * 0.15, r * 0.62);
      ctx.stroke();
    } else {
      // Знак Мирового Древа
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, TAU);
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r);
      ctx.moveTo(-r * 0.7, 0);
      ctx.lineTo(r * 0.7, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Кластер гранёных кристаллов (Земля / Вода / Мировое Древо)
  function drawCrystalCluster(ctx, cx, cy, scale, seed, palette) {
    const count = 3 + Math.floor(seededRand(seed * 3.1) * 3);
    const baseGlow = palette.glow || 'rgba(92, 232, 168, 0.22)';
    drawSoftGlow(ctx, cx, cy, 2, 20 * scale, baseGlow, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');

    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.5 + (seededRand(seed + i * 11.3) - 0.5) * 2.1;
      const len = (11 + seededRand(seed + i * 23.7) * 12) * scale;
      const wid = (3.4 + seededRand(seed + i * 7.9) * 2.8) * scale;
      const useAlt = i % 2 === 1 && palette.altDark;
      const cDark = useAlt ? palette.altDark : palette.dark;
      const cMid = useAlt ? palette.altMid : palette.mid;
      const cLight = useAlt ? palette.altLight : palette.light;

      ctx.save();
      ctx.translate(cx + (seededRand(seed + i * 5.1) - 0.5) * 8 * scale, cy + (seededRand(seed + i * 9.3) - 0.5) * 6 * scale);
      ctx.rotate(ang);

      // Тень кристалла
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(2, 3, len * 0.45, wid * 0.7, 0, 0, TAU);
      ctx.fill();

      // Тёмная грань
      ctx.fillStyle = cDark;
      ctx.beginPath();
      ctx.moveTo(-wid * 0.65, 0);
      ctx.lineTo(len * 0.68, -wid * 0.95);
      ctx.lineTo(len, 0);
      ctx.lineTo(len * 0.68, wid * 0.95);
      ctx.closePath();
      ctx.fill();

      // Светлая верхняя грань
      ctx.fillStyle = cMid;
      ctx.beginPath();
      ctx.moveTo(-wid * 0.45, 0);
      ctx.lineTo(len * 0.68, -wid * 0.95);
      ctx.lineTo(len, 0);
      ctx.lineTo(len * 0.25, 0);
      ctx.closePath();
      ctx.fill();

      // Блик по ребру
      ctx.strokeStyle = cLight;
      ctx.lineWidth = Math.max(1, 1.2 * scale);
      ctx.beginPath();
      ctx.moveTo(len * 0.12, -wid * 0.18);
      ctx.lineTo(len * 0.88, -wid * 0.08);
      ctx.stroke();

      ctx.restore();
    }
  }

  // Кувшинка + опциональный цветок лотоса (Озеро Тихих Вод)
  function drawLilyPad(ctx, x, y, r, angle, hasLotus, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Тень под листом в воде
    ctx.fillStyle = 'rgba(4, 18, 28, 0.42)';
    ctx.beginPath();
    ctx.arc(2, 3, r * 1.03, 0.22, TAU - 0.22);
    ctx.lineTo(2, 3);
    ctx.closePath();
    ctx.fill();

    // Лист кувшинки с вырезом
    const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 1, 0, 0, r);
    g.addColorStop(0, '#4f9c68');
    g.addColorStop(0.7, '#2d6e49');
    g.addColorStop(1, '#1d4c34');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.22, TAU - 0.22);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(132, 214, 152, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Жилки листа
    ctx.strokeStyle = 'rgba(128, 208, 142, 0.3)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 6; i++) {
      const a = 0.55 + (i / 5) * (TAU - 1.1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
      ctx.stroke();
    }

    // Белый / нежно-розовый лотос
    if (hasLotus) {
      const lr = r * 0.56;
      const pink = seededRand(seed * 7.3) > 0.6;
      const outerCol = pink ? '#f2c8d8' : '#e4f2f8';
      const innerCol = pink ? '#fff0f6' : '#ffffff';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = outerCol;
        ctx.beginPath();
        ctx.ellipse(lr * 0.58, 0, lr * 0.52, lr * 0.22, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = innerCol;
        ctx.beginPath();
        ctx.ellipse(lr * 0.34, 0, lr * 0.34, lr * 0.16, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#f8d868';
      ctx.beginPath();
      ctx.arc(0, 0, lr * 0.22, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Золотой / осенний лист (Мировое Древо / Ветер)
  function drawLeafShape(ctx, x, y, size, angle, fillStyle, veinStyle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.quadraticCurveTo(0, -size * 0.62, size, 0);
    ctx.quadraticCurveTo(0, size * 0.62, -size, 0);
    ctx.closePath();
    ctx.fill();
    if (veinStyle) {
      ctx.strokeStyle = veinStyle;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-size * 0.75, 0);
      ctx.lineTo(size * 0.72, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ============================================================================
  // 1. ГОРНИЛО ЛЕСНОГО ОГНЯ (forest_spirit_fire, 21×14)
  // ============================================================================
  function drawLavaCrack(ctx, pts, thickness) {
    const t = thickness || 1;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Слой 1: широкий тёмно-багровый жар
    ctx.strokeStyle = 'rgba(138, 22, 10, 0.42)';
    ctx.lineWidth = 13 * t;
    strokePolyline(ctx, pts);

    // Слой 2: насыщенный багрово-красный разлом
    ctx.strokeStyle = 'rgba(218, 52, 16, 0.75)';
    ctx.lineWidth = 6.2 * t;
    strokePolyline(ctx, pts);

    // Слой 3: ярко-оранжевая магма
    ctx.strokeStyle = 'rgba(255, 134, 34, 0.92)';
    ctx.lineWidth = 3.0 * t;
    strokePolyline(ctx, pts);

    // Слой 4: золотисто-жёлтое раскалённое ядро
    ctx.strokeStyle = 'rgba(255, 232, 138, 0.95)';
    ctx.lineWidth = 1.25 * t;
    strokePolyline(ctx, pts);

    ctx.restore();
  }

  function renderFireArena(ctx, map) {
    const tile = map.tile || 48;
    const cols = map.cols || 21;
    const rows = map.rows || 14;
    const w = map.worldW || cols * tile;
    const h = map.worldH || rows * tile;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // 1. База выжженной прогалины (глубокий угольно-багровый градиент)
    const bg = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.max(w, h) * 0.64);
    bg.addColorStop(0, '#361c17');
    bg.addColorStop(0.55, '#251412');
    bg.addColorStop(1, '#160b0a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Потрескавшаяся обугленная корка грунта и пепельные пятна
    for (let r = 1; r < rows - 1; r++) {
      for (let col = 1; col < cols - 1; col++) {
        const seed = r * 47 + col * 19 + 7;
        const v = seededRand(seed);
        const x = col * tile;
        const y = r * tile;
        const shade = Math.floor(v * 14) - 6;
        ctx.fillStyle = `rgb(${clamp(38 + shade, 16, 56)}, ${clamp(23 + Math.floor(shade * 0.6), 11, 36)}, ${clamp(20 + Math.floor(shade * 0.5), 10, 32)})`;
        ctx.fillRect(x, y, tile, tile);

        // Тёмные швы обгоревшего грунта
        ctx.strokeStyle = 'rgba(12, 5, 4, 0.52)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);

        // Пятна серого пепла и сажи
        if (v > 0.62) {
          ctx.fillStyle = `rgba(74, 62, 58, ${0.12 + (v - 0.62) * 0.32})`;
          traceOrganicPoly(ctx, x + tile * 0.5, y + tile * 0.5, tile * 0.38, tile * 0.3, 7, seed + 5, 0.28);
          ctx.fill();
        }
        // Тлеющие угольки в грунте
        if (v < 0.24) {
          const ux = x + 10 + seededRand(seed + 13) * (tile - 20);
          const uy = y + 10 + seededRand(seed + 29) * (tile - 20);
          ctx.fillStyle = '#1b1110';
          ctx.beginPath();
          ctx.ellipse(ux, uy, 4.5, 3, seededRand(seed + 41) * Math.PI, 0, TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 118, 36, 0.72)';
          ctx.beginPath();
          ctx.arc(ux, uy, 1.5, 0, TAU);
          ctx.fill();
        }
      }
    }

    // 3. Раскалённые лавовые трещины от краёв к центру арены
    const crackSpecs = [
      { x0: tile * 1.1, y0: tile * 1.4, x1: cx - 115, y1: cy - 75, t: 1.05, s: 11 },
      { x0: w - tile * 1.1, y0: tile * 1.5, x1: cx + 118, y1: cy - 72, t: 1.05, s: 23 },
      { x0: tile * 1.2, y0: h - tile * 1.4, x1: cx - 116, y1: cy + 78, t: 1.05, s: 37 },
      { x0: w - tile * 1.2, y0: h - tile * 1.5, x1: cx + 114, y1: cy + 76, t: 1.05, s: 51 },
      { x0: cx - 22, y0: tile * 1.0, x1: cx - 6, y1: cy - 138, t: 0.9, s: 67 },
      { x0: cx + 18, y0: h - tile * 1.0, x1: cx + 4, y1: cy + 138, t: 0.9, s: 83 },
      { x0: tile * 1.0, y0: cy - 10, x1: cx - 150, y1: cy + 6, t: 0.85, s: 97 },
      { x0: w - tile * 1.0, y0: cy + 14, x1: cx + 150, y1: cy - 8, t: 0.85, s: 113 }
    ];
    for (const sp of crackSpecs) {
      const pts = buildCrackPoints(sp.x0, sp.y0, sp.x1, sp.y1, 9, 18, sp.s);
      drawLavaCrack(ctx, pts, sp.t);
      // Мелкое ответвление от середины
      const mid = pts[Math.floor(pts.length * 0.5)];
      const bx = mid.x + (seededRand(sp.s + 201) - 0.5) * 110;
      const by = mid.y + (seededRand(sp.s + 307) - 0.5) * 90;
      const branch = buildCrackPoints(mid.x, mid.y, bx, by, 5, 10, sp.s + 409);
      drawLavaCrack(ctx, branch, sp.t * 0.55);
    }

    // 4. Центральный огненный ритуальный круг с багровыми рунами
    drawSoftGlow(ctx, cx, cy, 18, 185, 'rgba(255, 92, 24, 0.24)', 'rgba(186, 36, 12, 0.12)', 'rgba(0,0,0,0)');

    ctx.save();
    ctx.translate(cx, cy);

    // Внешнее обугленное каменное кольцо
    ctx.strokeStyle = 'rgba(18, 8, 6, 0.85)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, TAU);
    ctx.stroke();

    // Раскалённый обод
    ctx.strokeStyle = 'rgba(232, 68, 22, 0.72)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 208, 96, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, TAU);
    ctx.stroke();

    // Внутреннее кольцо
    ctx.strokeStyle = 'rgba(255, 114, 38, 0.62)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 104, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 186, 78, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, TAU);
    ctx.stroke();

    // 8 огненных зубцов и багровых рун по кругу
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const rx = Math.cos(a) * 128;
      const ry = Math.sin(a) * 128;
      ctx.strokeStyle = 'rgba(255, 102, 32, 0.5)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
      ctx.lineTo(Math.cos(a) * 102, Math.sin(a) * 102);
      ctx.stroke();

      drawElementRune(ctx, rx, ry, 10, 'fire', 'rgba(255, 148, 56, 0.76)', 1.7);
    }

    // Большая центральная огненная руна
    drawElementRune(ctx, 0, 0, 34, 'fire', 'rgba(255, 168, 66, 0.85)', 2.4);
    drawElementRune(ctx, 0, 0, 34, 'fire', 'rgba(255, 238, 158, 0.62)', 1.0);
    ctx.restore();

    // 5. Периметр: базальтовые стены, обугленные корни и обгоревшие пни
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (r !== 0 && r !== rows - 1 && col !== 0 && col !== cols - 1) continue;
        const x = col * tile;
        const y = r * tile;
        const seed = r * 71 + col * 37;

        ctx.fillStyle = '#1b0f0d';
        ctx.fillRect(x, y, tile, tile);

        // Обгоревший базальтовый блок
        ctx.fillStyle = seededRand(seed) > 0.5 ? '#281614' : '#221210';
        traceOrganicPoly(ctx, x + tile * 0.5, y + tile * 0.5, tile * 0.48, tile * 0.46, 7, seed + 3, 0.14);
        ctx.fill();
        ctx.strokeStyle = '#0e0605';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Тлеющая прожилка жара в стене
        if (seededRand(seed + 19) > 0.45) {
          ctx.strokeStyle = 'rgba(255, 106, 28, 0.65)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x + 8, y + 10 + seededRand(seed + 23) * 26);
          ctx.lineTo(x + 24, y + 24);
          ctx.lineTo(x + 40, y + 12 + seededRand(seed + 29) * 24);
          ctx.stroke();
        }
      }
    }

    // Обугленные пни и корни по периметру (масштабируются под размер арены)
    const stumpSpots = [
      { x: tile * 0.72, y: h * 0.24, r: 17 },
      { x: tile * 0.75, y: h * 0.76, r: 16 },
      { x: w - tile * 0.72, y: h * 0.26, r: 17 },
      { x: w - tile * 0.75, y: h * 0.74, r: 18 },
      { x: w * 0.24, y: tile * 0.75, r: 16 },
      { x: w * 0.76, y: tile * 0.75, r: 16 },
      { x: w * 0.26, y: h - tile * 0.75, r: 16 },
      { x: w * 0.74, y: h - tile * 0.75, r: 16 }
    ];
    for (let i = 0; i < stumpSpots.length; i++) {
      const s = stumpSpots[i];
      // Обугленные корни, ползущие на арену
      ctx.strokeStyle = '#1d100e';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const a = Math.atan2(cy - s.y, cx - s.x) + (k - 1) * 0.55;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.quadraticCurveTo(
          s.x + Math.cos(a) * 20,
          s.y + Math.sin(a) * 20,
          s.x + Math.cos(a + 0.15) * 38,
          s.y + Math.sin(a + 0.15) * 38
        );
        ctx.stroke();
      }
      // Сам пень с тлеющей сердцевиной
      ctx.fillStyle = '#241412';
      traceOrganicPoly(ctx, s.x, s.y, s.r, s.r * 0.9, 9, i * 19 + 5, 0.18);
      ctx.fill();
      ctx.strokeStyle = '#0d0605';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawSoftGlow(ctx, s.x, s.y, 1, s.r * 0.72, 'rgba(255, 142, 42, 0.75)', 'rgba(218, 52, 16, 0.35)', 'rgba(0,0,0,0)');
    }

    // 6. Препятствия — обугленные базальтовые обелиски с прожилками жара
    const blocks = map.blocks || map.pillars || [];
    for (let i = 0; i < blocks.length; i++) {
      drawFireObstacle(ctx, blocks[i], tile, i);
    }
  }

  function drawFireObstacle(ctx, b, tile, idx) {
    const x = b.c * tile;
    const y = b.r * tile;
    const w = (b.w || 1) * tile;
    const h = (b.h || 1) * tile;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const rx = w * 0.45;
    const ry = h * 0.45;

    // Тёплый отсвет жара на земле и падающая тень
    drawSoftGlow(ctx, cx, cy, 4, Math.max(w, h) * 0.85, 'rgba(255, 96, 26, 0.28)', 'rgba(180, 32, 10, 0.1)', 'rgba(0,0,0,0)');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 7, rx * 1.05, ry * 0.85, 0, 0, TAU);
    ctx.fill();

    // Базальтовая скала-обелиск
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#3a221d');
    grad.addColorStop(0.55, '#251412');
    grad.addColorStop(1, '#140908');
    ctx.fillStyle = grad;
    traceOrganicPoly(ctx, cx, cy, rx, ry, 8, idx * 43 + 17, 0.16);
    ctx.fill();
    ctx.strokeStyle = '#0c0504';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Верхняя скошенная грань
    ctx.fillStyle = '#331d19';
    traceOrganicPoly(ctx, cx - 2, cy - 3, rx * 0.65, ry * 0.62, 6, idx * 43 + 29, 0.14);
    ctx.fill();

    // Раскалённые трещины жара на гранях
    const crack1 = buildCrackPoints(cx - rx * 0.62, cy + ry * 0.25, cx + rx * 0.55, cy - ry * 0.3, 4, 4, idx * 17 + 3);
    const crack2 = buildCrackPoints(cx - rx * 0.15, cy - ry * 0.65, cx + rx * 0.25, cy + ry * 0.62, 4, 4, idx * 17 + 9);
    ctx.strokeStyle = 'rgba(255, 108, 28, 0.88)';
    ctx.lineWidth = 2.2;
    strokePolyline(ctx, crack1);
    strokePolyline(ctx, crack2);
    ctx.strokeStyle = 'rgba(255, 224, 128, 0.9)';
    ctx.lineWidth = 0.9;
    strokePolyline(ctx, crack1);
    strokePolyline(ctx, crack2);

    // Огненная руна на вершине
    drawElementRune(ctx, cx, cy - 2, Math.min(w, h) * 0.2, 'fire', 'rgba(255, 186, 78, 0.9)', 1.5);
  }

  // ============================================================================
  // 2. ОЗЕРО ТИХИХ ВОД (forest_spirit_water, 21×14)
  // ============================================================================
  function renderWaterArena(ctx, map) {
    const tile = map.tile || 48;
    const cols = map.cols || 21;
    const rows = map.rows || 14;
    const w = map.worldW || cols * tile;
    const h = map.worldH || rows * tile;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // 1. Глубокое тёмно-лазурное озеро (фон под всем периметром)
    const lakeBg = ctx.createRadialGradient(cx, cy, 80, cx, cy, Math.max(w, h) * 0.72);
    lakeBg.addColorStop(0, '#133a4f');
    lakeBg.addColorStop(0.65, '#0c2738');
    lakeBg.addColorStop(1, '#061622');
    ctx.fillStyle = lakeBg;
    ctx.fillRect(0, 0, w, h);

    // Водные течения / блики глубины по периметру озера
    ctx.strokeStyle = 'rgba(86, 188, 224, 0.14)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const side = i % 4;
      let wx, wy;
      if (side === 0) {
        wx = 40 + seededRand(i * 19 + 3) * (w - 80);
        wy = 12 + seededRand(i * 23 + 5) * (tile - 16);
      } else if (side === 1) {
        wx = 40 + seededRand(i * 19 + 7) * (w - 80);
        wy = h - tile + 6 + seededRand(i * 23 + 9) * (tile - 16);
      } else if (side === 2) {
        wx = 10 + seededRand(i * 19 + 11) * (tile - 16);
        wy = 40 + seededRand(i * 23 + 13) * (h - 80);
      } else {
        wx = w - tile + 6 + seededRand(i * 19 + 15) * (tile - 16);
        wy = 40 + seededRand(i * 23 + 17) * (h - 80);
      }
      ctx.beginPath();
      ctx.ellipse(wx, wy, 14 + seededRand(i * 7) * 16, 4, 0, 0, TAU);
      ctx.stroke();
    }

    // 2. Береговые каменные уступы и бордюр помоста (внутренняя граница x: tile..w-tile)
    // Тень помоста в воде
    ctx.fillStyle = 'rgba(2, 10, 18, 0.52)';
    ctx.fillRect(tile - 5, tile - 3, w - tile * 2 + 12, h - tile * 2 + 12);

    // Светло-бирюзовый мрамор/сланец помоста
    for (let r = 1; r < rows - 1; r++) {
      for (let col = 1; col < cols - 1; col++) {
        const x = col * tile;
        const y = r * tile;
        const seed = r * 53 + col * 29 + 11;
        const v = seededRand(seed);
        const shade = Math.floor(v * 14) - 6;

        ctx.fillStyle = `rgb(${clamp(72 + shade, 54, 96)}, ${clamp(96 + shade, 76, 120)}, ${clamp(108 + shade, 88, 134)})`;
        ctx.fillRect(x, y, tile, tile);

        // Светлая верхне-левая фаска плиты
        ctx.strokeStyle = 'rgba(182, 232, 246, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + tile - 1);
        ctx.lineTo(x + 1, y + 1);
        ctx.lineTo(x + tile - 1, y + 1);
        ctx.stroke();

        // Тёмный шов между мраморными плитами
        ctx.strokeStyle = 'rgba(22, 48, 62, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 0.6, y + 0.6, tile - 1.2, tile - 1.2);

        // Тонкие мраморные прожилки
        if (v > 0.35) {
          ctx.strokeStyle = 'rgba(196, 240, 250, 0.16)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 4, y + 8 + seededRand(seed + 7) * 32);
          ctx.quadraticCurveTo(x + tile * 0.5, y + tile * 0.5 + (v - 0.5) * 18, x + tile - 4, y + 8 + seededRand(seed + 13) * 32);
          ctx.stroke();
        }

        // Лёгкий влажный мох у кромки помоста
        const isEdge = r === 1 || r === rows - 2 || col === 1 || col === cols - 2;
        if (isEdge && v < 0.38) {
          ctx.fillStyle = 'rgba(46, 118, 98, 0.3)';
          traceOrganicPoly(ctx, x + tile * 0.5, y + tile * 0.5, tile * 0.32, tile * 0.24, 6, seed + 19, 0.25);
          ctx.fill();
        }
      }
    }

    // Резной каменный бордюр по краю помоста
    ctx.strokeStyle = '#9cd0de';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(tile + 1.5, tile + 1.5, w - tile * 2 - 3, h - tile * 2 - 3);
    ctx.strokeStyle = '#183747';
    ctx.lineWidth = 3;
    ctx.strokeRect(tile - 1.5, tile - 1.5, w - tile * 2 + 3, h - tile * 2 + 3);

    // 3. Резные лазурные каналы воды в камне помоста (крест + диагонали к центру)
    const channels = [
      { x0: tile + 6, y0: cy, x1: cx - 150, y1: cy },
      { x0: w - tile - 6, y0: cy, x1: cx + 150, y1: cy },
      { x0: cx, y0: tile + 6, x1: cx, y1: cy - 150 },
      { x0: cx, y0: h - tile - 6, x1: cx, y1: cy + 150 }
    ];
    for (const ch of channels) {
      ctx.save();
      ctx.lineCap = 'butt';
      // Каменная выемка
      ctx.strokeStyle = '#1b3d4f';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(ch.x0, ch.y0);
      ctx.lineTo(ch.x1, ch.y1);
      ctx.stroke();
      // Глубокая вода в канале
      ctx.strokeStyle = '#19688c';
      ctx.lineWidth = 15;
      ctx.stroke();
      // Светлая бирюзовая струя в центре
      ctx.strokeStyle = 'rgba(132, 230, 255, 0.65)';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Светлый мраморный бортик
      ctx.strokeStyle = 'rgba(196, 240, 252, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Центральный резной водный круг
    drawSoftGlow(ctx, cx, cy, 24, 178, 'rgba(116, 224, 255, 0.24)', 'rgba(42, 148, 198, 0.1)', 'rgba(0,0,0,0)');

    ctx.save();
    ctx.translate(cx, cy);

    // Внешний водный ров-кольцо в камне
    ctx.strokeStyle = '#193a4d';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(0, 0, 144, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = '#1a729a';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 144, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 236, 255, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 144, 0, TAU);
    ctx.stroke();

    // 4 мраморных мостика поверх водного кольца (диагонали)
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.25 + i * Math.PI * 0.5;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = '#5f7d8b';
      ctx.fillRect(128, -14, 32, 28);
      ctx.strokeStyle = '#b4e4f2';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(128, -14, 32, 28);
      ctx.restore();
    }

    // Внутренний резной орнамент
    ctx.strokeStyle = 'rgba(148, 234, 255, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(196, 246, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, TAU);
    ctx.stroke();

    // Водные руны и волны по окружности
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      drawElementRune(ctx, Math.cos(a) * 116, Math.sin(a) * 116, 9, 'water', 'rgba(154, 238, 255, 0.72)', 1.5);
    }
    drawElementRune(ctx, 0, 0, 32, 'water', 'rgba(164, 242, 255, 0.84)', 2.3);
    ctx.restore();

    // 5. Декоративные потоки воды / мини-водопады с пеной по краям помоста
    const falls = [
      { x: cx, y: tile, dx: 0, dy: -1 },
      { x: cx, y: h - tile, dx: 0, dy: 1 },
      { x: tile, y: cy, dx: -1, dy: 0 },
      { x: w - tile, y: cy, dx: 1, dy: 0 }
    ];
    for (const f of falls) {
      ctx.save();
      // Поток воды в озеро
      ctx.strokeStyle = 'rgba(136, 232, 255, 0.72)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x + f.dx * 34, f.y + f.dy * 34);
      ctx.stroke();
      // Белая пена в точке падения
      const px = f.x + f.dx * 28;
      const py = f.y + f.dy * 28;
      drawSoftGlow(ctx, px, py, 2, 24, 'rgba(224, 250, 255, 0.65)', 'rgba(128, 224, 255, 0.24)', 'rgba(0,0,0,0)');
      ctx.fillStyle = 'rgba(232, 252, 255, 0.75)';
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.arc(px + f.dy * k * 6, py + f.dx * k * 6, 3.2 - Math.abs(k) * 0.4, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Береговые камни, кувшинки и белые лотосы в озере по периметру
    const lilies = [
      { x: 26, y: 28, r: 15, lotus: true },
      { x: w * 0.14, y: 24, r: 13, lotus: false },
      { x: w * 0.3, y: 26, r: 14, lotus: true },
      { x: w - 34, y: 28, r: 15, lotus: true },
      { x: w * 0.85, y: 24, r: 13, lotus: false },
      { x: w * 0.7, y: 25, r: 14, lotus: true },
      { x: 24, y: h * 0.28, r: 14, lotus: false },
      { x: 26, y: h * 0.72, r: 15, lotus: true },
      { x: 30, y: h - 26, r: 15, lotus: true },
      { x: w * 0.25, y: h - 24, r: 13, lotus: false },
      { x: w - 24, y: h * 0.28, r: 14, lotus: true },
      { x: w - 26, y: h * 0.72, r: 13, lotus: false },
      { x: w - 32, y: h - 26, r: 16, lotus: true },
      { x: w * 0.76, y: h - 24, r: 14, lotus: true }
    ];
    for (let i = 0; i < lilies.length; i++) {
      const l = lilies[i];
      drawLilyPad(ctx, l.x, l.y, l.r, seededRand(i * 17 + 9) * TAU, l.lotus, i + 1);
    }

    // Прибрежные замшелые камни в углах озера
    const edgeRocks = [
      { x: 64, y: 18, rx: 14, ry: 10 },
      { x: w - 74, y: 18, rx: 15, ry: 10 },
      { x: 70, y: h - 18, rx: 16, ry: 10 },
      { x: w - 76, y: h - 18, rx: 15, ry: 10 },
      { x: 18, y: 92, rx: 10, ry: 14 },
      { x: w - 18, y: h - 98, rx: 10, ry: 15 }
    ];
    for (let i = 0; i < edgeRocks.length; i++) {
      const er = edgeRocks[i];
      ctx.fillStyle = '#294856';
      traceOrganicPoly(ctx, er.x, er.y, er.rx, er.ry, 7, i * 29 + 3, 0.2);
      ctx.fill();
      ctx.strokeStyle = '#0e222e';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(64, 148, 108, 0.48)';
      traceOrganicPoly(ctx, er.x - 2, er.y - 2, er.rx * 0.55, er.ry * 0.5, 5, i * 29 + 11, 0.2);
      ctx.fill();
    }

    // 7. Препятствия — замшелые водные обелиски и каменные чаши со струящейся водой
    const blocks = map.blocks || map.pillars || [];
    for (let i = 0; i < blocks.length; i++) {
      drawWaterObstacle(ctx, blocks[i], tile, i);
    }
  }

  function drawWaterObstacle(ctx, b, tile, idx) {
    const x = b.c * tile;
    const y = b.r * tile;
    const w = (b.w || 1) * tile;
    const h = (b.h || 1) * tile;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const r = Math.min(w, h) * 0.44;

    // Небольшая лужица струящейся воды у подножия
    drawSoftGlow(ctx, cx, cy, 4, r * 1.65, 'rgba(98, 212, 248, 0.32)', 'rgba(32, 134, 186, 0.14)', 'rgba(0,0,0,0)');
    ctx.fillStyle = 'rgba(6, 22, 34, 0.46)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, cy + 6, r * 1.08, r * 0.88, 0, 0, TAU);
    ctx.fill();

    // Восьмигранная каменная чаша-обелиск
    const grad = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, r);
    grad.addColorStop(0, '#88b8c8');
    grad.addColorStop(0.65, '#4b7384');
    grad.addColorStop(1, '#254250');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#122936';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Внутренний бассейн чаши со светящейся водой
    ctx.fillStyle = '#1c7ca8';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.62, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 244, 255, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Струйки переливающейся воды с 4 сторон
    ctx.strokeStyle = 'rgba(156, 240, 255, 0.72)';
    ctx.lineWidth = 2.2;
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5 + (idx % 2) * 0.35;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.56, cy + Math.sin(a) * r * 0.56);
      ctx.lineTo(cx + Math.cos(a) * r * 1.18, cy + Math.sin(a) * r * 1.18);
      ctx.stroke();
    }

    // Мох на краю чаши
    ctx.fillStyle = 'rgba(54, 136, 98, 0.55)';
    traceOrganicPoly(ctx, cx - r * 0.45, cy + r * 0.42, 6, 4.5, 5, idx * 17 + 7, 0.25);
    ctx.fill();

    // Водная руна в сердцевине чаши
    drawElementRune(ctx, cx, cy, r * 0.34, 'water', 'rgba(218, 250, 255, 0.92)', 1.5);
  }

  // ============================================================================
  // 3. КАМЕННЫЙ КРЯЖ (forest_spirit_earth, 20×14)
  // ============================================================================
  const EARTH_CRYSTAL_PALETTE = {
    dark: '#196348',
    mid: '#3ec28c',
    light: '#c4ffe4',
    altDark: '#8c5a18',
    altMid: '#e6a83a',
    altLight: '#fff0b2',
    glow: 'rgba(84, 224, 158, 0.24)'
  };

  function renderEarthArena(ctx, map) {
    const tile = map.tile || 48;
    const cols = map.cols || 20;
    const rows = map.rows || 14;
    const w = map.worldW || cols * tile;
    const h = map.worldH || rows * tile;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // 1. База гранитного плато
    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.65);
    bg.addColorStop(0, '#443e35');
    bg.addColorStop(0.6, '#322d26');
    bg.addColorStop(1, '#201c18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Гранитные плиты амфитеатра + мох и сколы
    for (let r = 1; r < rows - 1; r++) {
      for (let col = 1; col < cols - 1; col++) {
        const x = col * tile;
        const y = r * tile;
        const seed = r * 59 + col * 31 + 13;
        const v = seededRand(seed);
        const shade = Math.floor(v * 16) - 7;

        ctx.fillStyle = `rgb(${clamp(56 + shade, 36, 78)}, ${clamp(51 + shade, 32, 72)}, ${clamp(44 + shade, 26, 64)})`;
        ctx.fillRect(x, y, tile, tile);

        // Светлая скошенная кромка
        ctx.strokeStyle = 'rgba(182, 168, 142, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + tile - 1);
        ctx.lineTo(x + 1, y + 1);
        ctx.lineTo(x + tile - 1, y + 1);
        ctx.stroke();

        // Глубокий шов между гранитными блоками
        ctx.strokeStyle = 'rgba(16, 13, 10, 0.56)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x + 0.7, y + 0.7, tile - 1.4, tile - 1.4);

        // Мох на стыках
        if (v < 0.2) {
          ctx.fillStyle = 'rgba(64, 108, 54, 0.36)';
          traceOrganicPoly(ctx, x + 12 + seededRand(seed + 5) * 24, y + 12 + seededRand(seed + 9) * 24, 11, 8, 6, seed + 17, 0.28);
          ctx.fill();
        }
        // Мелкие каменные крошки
        if (v > 0.75) {
          ctx.fillStyle = 'rgba(26, 22, 18, 0.5)';
          ctx.fillRect(x + 8 + seededRand(seed + 21) * 28, y + 8 + seededRand(seed + 25) * 28, 3.5, 2.5);
        }
      }
    }

    // 3. Глубокие тектонические швы + кластеры изумрудно-янтарных кристаллов
    const fissures = [
      { x0: tile * 1.1, y0: tile * 2.2, x1: cx - 125, y1: cy - 68, s: 17 },
      { x0: w - tile * 1.1, y0: tile * 2.1, x1: cx + 125, y1: cy - 66, s: 31 },
      { x0: tile * 1.1, y0: h - tile * 2.2, x1: cx - 125, y1: cy + 68, s: 47 },
      { x0: w - tile * 1.1, y0: h - tile * 2.1, x1: cx + 125, y1: cy + 66, s: 61 },
      { x0: cx, y0: tile * 1.1, x1: cx - 8, y1: cy - 145, s: 79 },
      { x0: cx, y0: h - tile * 1.1, x1: cx + 8, y1: cy + 145, s: 97 }
    ];
    for (let i = 0; i < fissures.length; i++) {
      const f = fissures[i];
      const pts = buildCrackPoints(f.x0, f.y0, f.x1, f.y1, 8, 14, f.s);

      // Светлая фаска скола
      ctx.save();
      ctx.translate(1.5, 1.5);
      ctx.strokeStyle = 'rgba(196, 178, 142, 0.24)';
      ctx.lineWidth = 5.5;
      strokePolyline(ctx, pts);
      ctx.restore();

      // Тёмный глубокий тектонический разлом
      ctx.strokeStyle = '#14110e';
      ctx.lineWidth = 5.2;
      ctx.lineCap = 'round';
      strokePolyline(ctx, pts);

      // Изумрудно-янтарная жила на дне трещины
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(66, 206, 144, 0.56)' : 'rgba(232, 178, 72, 0.56)';
      ctx.lineWidth = 1.6;
      strokePolyline(ctx, pts);

      // Кристаллический кластер, прорастающий из расщелины
      const mid = pts[Math.floor(pts.length * 0.45)];
      drawCrystalCluster(ctx, mid.x, mid.y, 0.95, f.s + 11, EARTH_CRYSTAL_PALETTE);
    }

    // 4. Древний гео-глиф в центре арены
    drawSoftGlow(ctx, cx, cy, 18, 176, 'rgba(222, 176, 84, 0.2)', 'rgba(62, 184, 128, 0.1)', 'rgba(0,0,0,0)');

    ctx.save();
    ctx.translate(cx, cy);

    // Внешний восьмиугольный каменный помост-медальон
    ctx.fillStyle = 'rgba(34, 30, 25, 0.55)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const px = Math.cos(a) * 150;
      const py = Math.sin(a) * 150;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#181410';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 182, 92, 0.68)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Внутренние концентрические кольца и квадрат-ромб
    ctx.strokeStyle = 'rgba(72, 208, 146, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(236, 192, 102, 0.62)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      const px = Math.cos(a) * 108;
      const py = Math.sin(a) * 108;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // 8 гео-рун по периметру
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      drawElementRune(
        ctx,
        Math.cos(a) * 126,
        Math.sin(a) * 126,
        9.5,
        'earth',
        i % 2 === 0 ? 'rgba(238, 192, 98, 0.78)' : 'rgba(84, 224, 158, 0.76)',
        1.6
      );
    }

    // Центральная массивная руна Земли
    drawElementRune(ctx, 0, 0, 36, 'earth', 'rgba(244, 202, 112, 0.88)', 2.5);
    drawElementRune(ctx, 0, 0, 20, 'earth', 'rgba(98, 238, 174, 0.78)', 1.6);
    ctx.restore();

    // 5. Периметр: ступенчатые гранитные террасы амфитеатра и гигантские мшистые валуны
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (r !== 0 && r !== rows - 1 && col !== 0 && col !== cols - 1) continue;
        const x = col * tile;
        const y = r * tile;
        const seed = r * 73 + col * 41;

        // Нижняя ступень террасы
        ctx.fillStyle = '#25211c';
        ctx.fillRect(x, y, tile, tile);

        // Верхняя гранитная плита террасы с объёмом
        ctx.fillStyle = seededRand(seed) > 0.5 ? '#353028' : '#2e2923';
        ctx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
        ctx.strokeStyle = 'rgba(176, 162, 136, 0.2)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 3, y + tile - 3);
        ctx.lineTo(x + 3, y + 3);
        ctx.lineTo(x + tile - 3, y + 3);
        ctx.stroke();

        ctx.strokeStyle = '#120f0c';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }

    // Гигантские мшистые валуны и кристаллы по углам и сторонам террасы
    const terraceBoulders = [
      { x: 26, y: 26, rx: 24, ry: 22 },
      { x: w - 26, y: 26, rx: 24, ry: 22 },
      { x: 26, y: h - 26, rx: 24, ry: 22 },
      { x: w - 26, y: h - 26, rx: 24, ry: 22 },
      { x: w * 0.32, y: 24, rx: 22, ry: 16 },
      { x: w * 0.68, y: 24, rx: 22, ry: 16 },
      { x: w * 0.32, y: h - 24, rx: 22, ry: 16 },
      { x: w * 0.68, y: h - 24, rx: 22, ry: 16 },
      { x: 24, y: cy, rx: 18, ry: 24 },
      { x: w - 24, y: cy, rx: 18, ry: 24 }
    ];
    for (let i = 0; i < terraceBoulders.length; i++) {
      const tb = terraceBoulders[i];
      ctx.fillStyle = '#3f3930';
      traceOrganicPoly(ctx, tb.x, tb.y, tb.rx, tb.ry, 7, i * 31 + 5, 0.16);
      ctx.fill();
      ctx.strokeStyle = '#14110e';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = 'rgba(72, 122, 58, 0.48)';
      traceOrganicPoly(ctx, tb.x - 3, tb.y - 3, tb.rx * 0.56, tb.ry * 0.52, 6, i * 31 + 13, 0.22);
      ctx.fill();

      if (i < 4) {
        drawCrystalCluster(ctx, tb.x + (tb.x < cx ? 12 : -12), tb.y + (tb.y < cy ? 12 : -12), 0.85, i * 43 + 7, EARTH_CRYSTAL_PALETTE);
      }
    }

    // 6. Препятствия — массивные гранёные скалы-валуны (2×1) с кристаллами и мхом
    const blocks = map.blocks || map.pillars || [];
    for (let i = 0; i < blocks.length; i++) {
      drawEarthObstacle(ctx, blocks[i], tile, i);
    }
  }

  function drawEarthObstacle(ctx, b, tile, idx) {
    const x = b.c * tile;
    const y = b.r * tile;
    const w = (b.w || 2) * tile;
    const h = (b.h || 1) * tile;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const rx = w * 0.46;
    const ry = h * 0.44;

    // Глубокая тень валуна
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 7, rx * 1.04, ry * 0.92, 0, 0, TAU);
    ctx.fill();

    // Основной массив гранитной скалы
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#6a6254');
    grad.addColorStop(0.5, '#484238');
    grad.addColorStop(1, '#29241e');
    ctx.fillStyle = grad;
    traceOrganicPoly(ctx, cx, cy, rx, ry, 9, idx * 53 + 11, 0.14);
    ctx.fill();
    ctx.strokeStyle = '#14110e';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Светлая верхняя грань-хребет
    ctx.fillStyle = '#786f5f';
    traceOrganicPoly(ctx, cx - rx * 0.14, cy - ry * 0.16, rx * 0.58, ry * 0.48, 6, idx * 53 + 23, 0.15);
    ctx.fill();

    // Грань разлома поперёк валуна
    ctx.strokeStyle = '#1b1713';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.6, cy + ry * 0.1);
    ctx.lineTo(cx, cy - ry * 0.2);
    ctx.lineTo(cx + rx * 0.65, cy + ry * 0.22);
    ctx.stroke();

    // Моховая шапка
    ctx.fillStyle = 'rgba(66, 118, 56, 0.52)';
    traceOrganicPoly(ctx, cx - rx * 0.36, cy - ry * 0.22, rx * 0.26, ry * 0.3, 6, idx * 53 + 37, 0.24);
    ctx.fill();

    // Светящийся кластер кристаллов земли, проросший из скалы
    drawCrystalCluster(ctx, cx + rx * 0.26, cy - ry * 0.08, 0.9, idx * 67 + 19, EARTH_CRYSTAL_PALETTE);
  }

  // ============================================================================
  // 4. ВЕРШИНА ВЕТРОВ (forest_spirit_wind, 22×15)
  // ============================================================================
  function drawCloudBank(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(182, 228, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.arc(x - r * 0.72, y + r * 0.16, r * 0.74, 0, TAU);
    ctx.arc(x + r * 0.78, y + r * 0.12, r * 0.78, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function renderWindArena(ctx, map) {
    const tile = map.tile || 48;
    const cols = map.cols || 22;
    const rows = map.rows || 15;
    const w = map.worldW || cols * tile;
    const h = map.worldH || rows * tile;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // 1. Глубокая сине-бирюзовая воздушная бездна за обрывом
    const abyss = ctx.createLinearGradient(0, 0, w, h);
    abyss.addColorStop(0, '#0c2334');
    abyss.addColorStop(0.5, '#133a4d');
    abyss.addColorStop(1, '#0b2030');
    ctx.fillStyle = abyss;
    ctx.fillRect(0, 0, w, h);

    // Слоистые облака в бездне по периметру
    const cloudCount = 40;
    for (let i = 0; i < cloudCount; i++) {
      const side = i % 4;
      let ox, oy;
      if (side === 0) {
        ox = (i / cloudCount) * w * 1.1;
        oy = 18 + seededRand(i * 17) * 26;
      } else if (side === 1) {
        ox = seededRand(i * 23) * w;
        oy = h - 18 - seededRand(i * 29) * 24;
      } else if (side === 2) {
        ox = 18 + seededRand(i * 31) * 22;
        oy = seededRand(i * 37) * h;
      } else {
        ox = w - 18 - seededRand(i * 41) * 22;
        oy = seededRand(i * 43) * h;
      }
      drawCloudBank(ctx, ox, oy, 16 + seededRand(i * 11) * 16, 0.16 + seededRand(i * 13) * 0.12);
    }

    // 2. Обрывистая каменная скала вершины (подложка обрыва и тень в бездну)
    ctx.fillStyle = '#18242c';
    ctx.fillRect(tile - 8, tile - 6, w - tile * 2 + 16, h - tile * 2 + 18);

    // Зубчатый скальный обрыв по краю плато
    ctx.fillStyle = '#25333c';
    for (let i = 0; i < cols - 2; i++) {
      const bx = (i + 1) * tile;
      const jTop = 4 + seededRand(i * 19 + 3) * 8;
      const jBot = 4 + seededRand(i * 23 + 7) * 10;
      ctx.fillRect(bx, tile - jTop, tile + 1, jTop + 2);
      ctx.fillRect(bx, h - tile - 2, tile + 1, jBot + 4);
    }
    for (let j = 0; j < rows - 2; j++) {
      const by = (j + 1) * tile;
      const jL = 4 + seededRand(j * 29 + 11) * 8;
      const jR = 4 + seededRand(j * 31 + 13) * 8;
      ctx.fillRect(tile - jL, by, jL + 2, tile + 1);
      ctx.fillRect(w - tile - 2, by, jR + 2, tile + 1);
    }

    // 3. Гладкий отполированный ветром светло-серый камень площадки
    for (let r = 1; r < rows - 1; r++) {
      for (let col = 1; col < cols - 1; col++) {
        const x = col * tile;
        const y = r * tile;
        const seed = r * 61 + col * 29 + 5;
        const v = seededRand(seed);
        const shade = Math.floor(v * 12) - 5;

        ctx.fillStyle = `rgb(${clamp(66 + shade, 50, 86)}, ${clamp(76 + shade, 58, 96)}, ${clamp(82 + shade, 64, 102)})`;
        ctx.fillRect(x, y, tile, tile);

        // Светлая полированная фаска
        ctx.strokeStyle = 'rgba(212, 246, 242, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + tile - 1);
        ctx.lineTo(x + 1, y + 1);
        ctx.lineTo(x + tile - 1, y + 1);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(20, 32, 38, 0.38)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x + 0.55, y + 0.55, tile - 1.1, tile - 1.1);

        // Тонкие полосы эрозии ветра на камне
        if (v > 0.55) {
          ctx.strokeStyle = 'rgba(186, 242, 232, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 5, y + tile * 0.4 + v * 12);
          ctx.quadraticCurveTo(x + tile * 0.5, y + tile * 0.3, x + tile - 5, y + tile * 0.52);
          ctx.stroke();
        }
      }
    }

    // Каменный бордюр обрыва
    ctx.strokeStyle = 'rgba(186, 242, 234, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(tile + 2, tile + 2, w - tile * 2 - 4, h - tile * 2 - 4);
    ctx.strokeStyle = '#111b22';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(tile - 1, tile - 1, w - tile * 2 + 2, h - tile * 2 + 2);

    // 4. Грандиозная вырезанная Роза Ветров и серебристо-бирюзовые спирали в центре
    drawSoftGlow(ctx, cx, cy, 20, 200, 'rgba(176, 248, 232, 0.22)', 'rgba(84, 198, 186, 0.08)', 'rgba(0,0,0,0)');

    ctx.save();
    ctx.translate(cx, cy);

    // Внешние кольца компаса ветров
    ctx.strokeStyle = 'rgba(178, 244, 228, 0.56)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 168, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(146, 224, 214, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, TAU);
    ctx.stroke();

    // 32 градусные засечки компаса
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      const r0 = i % 4 === 0 ? 144 : 154;
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(218, 255, 246, 0.65)' : 'rgba(164, 232, 220, 0.32)';
      ctx.lineWidth = i % 4 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * 168, Math.sin(a) * 168);
      ctx.stroke();
    }

    // 8 вторичных лучей Розы Ветров (диагонали)
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.25 + i * Math.PI * 0.5;
      ctx.save();
      ctx.rotate(a);
      // Светлая половинка луча
      ctx.fillStyle = 'rgba(182, 238, 228, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(122, 0);
      ctx.lineTo(24, -14);
      ctx.closePath();
      ctx.fill();
      // Тёмная половинка луча
      ctx.fillStyle = 'rgba(32, 54, 62, 0.52)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(122, 0);
      ctx.lineTo(24, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4 главных луча Розы Ветров (С, Ю, З, В)
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(214, 252, 244, 0.68)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(164, 0);
      ctx.lineTo(30, -20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(36, 68, 76, 0.64)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(164, 0);
      ctx.lineTo(30, 20);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(224, 255, 248, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(164, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Серебристо-бирюзовые воздушные спирали вокруг Розы
    ctx.strokeStyle = 'rgba(166, 246, 228, 0.42)';
    ctx.lineWidth = 2;
    for (let s = 0; s < 4; s++) {
      const baseA = s * Math.PI * 0.5 + 0.35;
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) {
        const t = k / 24;
        const rad = 52 + t * 110;
        const ang = baseA + t * 1.35;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Сердцевина Розы Ветров
    ctx.fillStyle = '#2d4752';
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(208, 255, 244, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawElementRune(ctx, 0, 0, 20, 'wind', 'rgba(218, 255, 246, 0.9)', 2);
    ctx.restore();

    // 5. Препятствия — стройные древние ветряные обелиски с прорезями и лентами
    const blocks = map.blocks || map.pillars || [];
    for (let i = 0; i < blocks.length; i++) {
      drawWindObstacle(ctx, blocks[i], tile, i);
    }
  }

  function drawWindObstacle(ctx, b, tile, idx) {
    const x = b.c * tile;
    const y = b.r * tile;
    const w = (b.w || 1) * tile;
    const h = (b.h || 1) * tile;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const r = Math.min(w, h) * 0.42;

    // Воздушный ореол и тень
    drawSoftGlow(ctx, cx, cy, 2, r * 1.7, 'rgba(156, 246, 228, 0.28)', 'rgba(72, 186, 174, 0.1)', 'rgba(0,0,0,0)');
    ctx.fillStyle = 'rgba(8, 18, 24, 0.46)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 7, r * 1.04, r * 0.84, 0, 0, TAU);
    ctx.fill();

    // Развевающиеся бирюзово-серебристые ленты ветра
    ctx.save();
    ctx.strokeStyle = 'rgba(176, 248, 234, 0.72)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.4, cy + k * 6);
      ctx.bezierCurveTo(
        cx + r * 1.1,
        cy + k * 14,
        cx + r * 1.45,
        cy + k * 2,
        cx + r * 1.9,
        cy + k * 10
      );
      ctx.stroke();
    }
    ctx.restore();

    // Восьмигранный ветряной обелиск
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#96b4bc');
    grad.addColorStop(0.55, '#59727c');
    grad.addColorStop(1, '#2b3d46');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#152229';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Резные прорези со светящимся потоком воздуха
    ctx.strokeStyle = 'rgba(196, 255, 244, 0.88)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5 + (idx % 2) * (Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.35);
      ctx.lineTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82);
      ctx.stroke();
    }

    // Руна Ветра на вершине
    drawElementRune(ctx, cx, cy, r * 0.34, 'wind', 'rgba(226, 255, 248, 0.94)', 1.6);
  }

  // ============================================================================
  // 5. ФИНАЛЬНАЯ 10-Я АРЕНА — СЕРДЦЕ МИРОВОГО ДРЕВА (forest_world_tree, 36×24)
  // ============================================================================
  const WT_SECTORS = [
    {
      id: 'fire',
      name: 'Огонь',
      a0: Math.PI,
      a1: Math.PI * 1.5,
      cxSign: -1,
      cySign: -1,
      glow: 'rgba(255, 118, 42, 0.26)',
      fill: 'rgba(182, 46, 18, 0.24)',
      vein: 'rgba(255, 146, 56, 0.85)',
      bright: 'rgba(255, 226, 134, 0.92)',
      dark: '#4a1b12'
    },
    {
      id: 'water',
      name: 'Вода',
      a0: Math.PI * 1.5,
      a1: TAU,
      cxSign: 1,
      cySign: -1,
      glow: 'rgba(92, 212, 255, 0.24)',
      fill: 'rgba(24, 108, 152, 0.24)',
      vein: 'rgba(116, 224, 255, 0.85)',
      bright: 'rgba(216, 250, 255, 0.92)',
      dark: '#133648'
    },
    {
      id: 'earth',
      name: 'Земля',
      a0: Math.PI * 0.5,
      a1: Math.PI,
      cxSign: -1,
      cySign: 1,
      glow: 'rgba(92, 218, 144, 0.24)',
      fill: 'rgba(46, 112, 68, 0.24)',
      vein: 'rgba(224, 184, 86, 0.85)',
      bright: 'rgba(146, 246, 188, 0.9)',
      dark: '#253824'
    },
    {
      id: 'wind',
      name: 'Ветер',
      a0: 0,
      a1: Math.PI * 0.5,
      cxSign: 1,
      cySign: 1,
      glow: 'rgba(176, 248, 228, 0.24)',
      fill: 'rgba(54, 138, 128, 0.22)',
      vein: 'rgba(182, 248, 232, 0.85)',
      bright: 'rgba(232, 255, 248, 0.92)',
      dark: '#1f3c3a'
    }
  ];

  function getWorldTreeCorner(sec, w, h, tile) {
    const pad = tile * 2.15;
    return {
      x: sec.cxSign < 0 ? pad : w - pad,
      y: sec.cySign < 0 ? pad : h - pad
    };
  }

  function getWorldTreeAltarMetrics(w, h) {
    const scale = clamp(Math.min(w, h) / 768, 1.0, 1.38);
    return {
      scale,
      outerR: Math.round(212 * scale),
      midR: Math.round(166 * scale),
      innerR: Math.round(72 * scale)
    };
  }

  // Могучий рельефный корень Мирового Древа с золотисто-изумрудной жилой
  function drawWorldTreeRoot(ctx, x0, y0, cpx, cpy, x1, y1, width, veinColor) {
    ctx.save();
    ctx.lineCap = 'round';

    // Тень корня на камне
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = width + 5;
    ctx.beginPath();
    ctx.moveTo(x0 + 3, y0 + 5);
    ctx.quadraticCurveTo(cpx + 3, cpy + 5, x1 + 3, y1 + 5);
    ctx.stroke();

    // Тёмная кора (контур)
    ctx.strokeStyle = '#18110b';
    ctx.lineWidth = width + 2.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cpx, cpy, x1, y1);
    ctx.stroke();

    // Основной объём древней коры
    ctx.strokeStyle = '#3b2919';
    ctx.lineWidth = width;
    ctx.stroke();

    // Светлый гребень рельефа коры
    ctx.strokeStyle = '#5a3f26';
    ctx.lineWidth = width * 0.45;
    ctx.beginPath();
    ctx.moveTo(x0 - 1.5, y0 - 1.5);
    ctx.quadraticCurveTo(cpx - 1.5, cpy - 1.5, x1 - 1.5, y1 - 1.5);
    ctx.stroke();

    // Светящаяся жила жизненной силы
    ctx.strokeStyle = veinColor || 'rgba(246, 214, 114, 0.75)';
    ctx.lineWidth = Math.max(1.2, width * 0.14);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cpx, cpy, x1, y1);
    ctx.stroke();

    ctx.restore();
  }

  function renderWorldTreeArena(ctx, map) {
    const tile = map.tile || 48;
    const cols = map.cols || 24;
    const rows = map.rows || 16;
    const w = map.worldW || cols * tile;
    const h = map.worldH || rows * tile;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // 1. Глубокая лесная и каменная основа древнего амфитеатра
    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.66);
    bg.addColorStop(0, '#314432');
    bg.addColorStop(0.55, '#223324');
    bg.addColorStop(1, '#121c14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Древний каменный амфитеатр: концентрическая кладка и мшистые плиты
    for (let r = 1; r < rows - 1; r++) {
      for (let col = 1; col < cols - 1; col++) {
        const x = col * tile;
        const y = r * tile;
        const px = x + tile * 0.5;
        const py = y + tile * 0.5;
        const dist = Math.hypot(px - cx, py - cy);
        const seed = r * 67 + col * 31 + 19;
        const v = seededRand(seed);
        const shade = Math.floor(v * 12) - 5;

        // Внутри каменного круга — благородный древний камень, ближе к краям — больше лесного мха
        const minDim = Math.min(w, h);
        const stoneMix = clamp(1 - (dist - minDim * 0.28) / (minDim * 0.44), 0.25, 1);
        const cr = Math.floor(lerp(30, 52, stoneMix) + shade);
        const cg = Math.floor(lerp(48, 56, stoneMix) + shade);
        const cb = Math.floor(lerp(32, 46, stoneMix) + shade);
        ctx.fillStyle = `rgb(${clamp(cr, 18, 74)}, ${clamp(cg, 28, 78)}, ${clamp(cb, 20, 68)})`;
        ctx.fillRect(x, y, tile, tile);

        // Тонкий шов плит
        ctx.strokeStyle = 'rgba(14, 24, 15, 0.36)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x + 0.55, y + 0.55, tile - 1.1, tile - 1.1);

        // Островки бархатного мха
        if (v < 0.26 || (dist > 300 && v < 0.45)) {
          ctx.fillStyle = `rgba(62, 124, 58, ${0.22 + (1 - v) * 0.16})`;
          traceOrganicPoly(ctx, px, py, tile * 0.38, tile * 0.32, 7, seed + 11, 0.26);
          ctx.fill();
        }
      }
    }

    // Ступени каменного амфитеатра (концентрические кольца кладки)
    const minDim = Math.min(w, h);
    const altarM = getWorldTreeAltarMetrics(w, h);
    ctx.save();
    ctx.translate(cx, cy);
    for (const ringR of [minDim * 0.31, minDim * 0.39, minDim * 0.47]) {
      ctx.strokeStyle = 'rgba(14, 22, 15, 0.42)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(222, 204, 134, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, ringR - 2, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    // 3. 4 Инкрустированных энергетических канала-жилы от центрального алтаря к 4 углам
    for (let i = 0; i < WT_SECTORS.length; i++) {
      const sec = WT_SECTORS[i];
      const corner = getWorldTreeCorner(sec, w, h, tile);
      const tx = corner.x;
      const ty = corner.y;
      const ang = Math.atan2(ty - cy, tx - cx);
      const sx = cx + Math.cos(ang) * (altarM.outerR - 8);
      const sy = cy + Math.sin(ang) * (altarM.outerR - 8);

      // Каменное русло канала
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#151c14';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Тёмно-стихийная подложка канала
      ctx.strokeStyle = sec.dark;
      ctx.lineWidth = 12;
      ctx.stroke();

      // Светящаяся энергетическая жила
      ctx.strokeStyle = sec.vein;
      ctx.lineWidth = 4.2;
      ctx.stroke();

      // Золотисто-яркая сердцевина
      ctx.strokeStyle = sec.bright;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Золотая инкрустация-узлы вдоль канала
      for (const t of [0.3, 0.62]) {
        const nx = lerp(sx, tx, t);
        const ny = lerp(sy, ty, t);
        ctx.fillStyle = '#25281f';
        ctx.beginPath();
        ctx.arc(nx, ny, 10, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = sec.vein;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      ctx.restore();

      // Декоративный стихийный постамент-алтарь в углу (под brazier)
      drawSoftGlow(ctx, tx, ty, 6, 54, sec.glow, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
      ctx.save();
      ctx.translate(tx, ty);
      ctx.fillStyle = '#262b22';
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU + Math.PI / 8;
        const px = Math.cos(a) * 32;
        const py = Math.sin(a) * 32;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111610';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = sec.vein;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, TAU);
      ctx.stroke();

      drawElementRune(ctx, 0, 0, 13, sec.id, sec.bright, 1.8);
      ctx.restore();
    }

    // 4. ГРАНДИОЗНЫЙ ЦЕНТРАЛЬНЫЙ АЛТАРЬ ЧЕТЫРЁХ СТИХИЙ
    const outerR = altarM.outerR;
    const midR = altarM.midR;
    const innerR = altarM.innerR;

    drawSoftGlow(ctx, cx, cy, 24, Math.round(outerR * 1.22), 'rgba(248, 218, 118, 0.24)', 'rgba(98, 206, 132, 0.08)', 'rgba(0,0,0,0)');

    ctx.save();
    ctx.translate(cx, cy);

    // Монументальное каменное основание круга
    ctx.fillStyle = 'rgba(22, 30, 22, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, outerR + 6, 0, TAU);
    ctx.fill();

    // 4 богато прорисованных стихийных сектора
    for (const sec of WT_SECTORS) {
      const aMid = (sec.a0 + sec.a1) * 0.5;

      // Заливка сектора
      ctx.fillStyle = sec.fill;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, midR, sec.a0 + 0.03, sec.a1 - 0.03);
      ctx.closePath();
      ctx.fill();

      // Стихийный узор внутри каждого сектора
      ctx.save();
      ctx.strokeStyle = sec.vein;
      ctx.lineWidth = 1.6;
      if (sec.id === 'fire') {
        // Языки пламени
        for (let k = -1; k <= 1; k++) {
          const a = aMid + k * 0.34;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (innerR + 8), Math.sin(a) * (innerR + 8));
          ctx.quadraticCurveTo(
            Math.cos(a + 0.12) * 124,
            Math.sin(a + 0.12) * 124,
            Math.cos(a) * (midR - 10),
            Math.sin(a) * (midR - 10)
          );
          ctx.stroke();
        }
      } else if (sec.id === 'water') {
        // Концентрические водные волны
        for (const wr of [94, 118, 142]) {
          ctx.beginPath();
          ctx.arc(0, 0, wr, sec.a0 + 0.14, sec.a1 - 0.14);
          ctx.stroke();
        }
      } else if (sec.id === 'earth') {
        // Гранёные каменные пластины
        for (const er of [96, 134]) {
          ctx.beginPath();
          for (let k = 0; k <= 4; k++) {
            const a = lerp(sec.a0 + 0.1, sec.a1 - 0.1, k / 4);
            const px = Math.cos(a) * er;
            const py = Math.sin(a) * er;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      } else if (sec.id === 'wind') {
        // Воздушные спирали
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          for (let s = 0; s <= 14; s++) {
            const t = s / 14;
            const a = lerp(sec.a0 + 0.12, sec.a1 - 0.12, t);
            const rad = 86 + k * 28 + Math.sin(t * Math.PI * 2) * 14;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      ctx.restore();

      // Внешняя цветная дуга сектора
      ctx.strokeStyle = sec.vein;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, midR, sec.a0 + 0.04, sec.a1 - 0.04);
      ctx.stroke();

      // Крупная руна стихии в центре сектора
      const runeDist = Math.round((innerR + midR) * 0.5);
      const rx = Math.cos(aMid) * runeDist;
      const ry = Math.sin(aMid) * runeDist;
      drawSoftGlow(ctx, rx, ry, 2, 32, sec.glow, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
      drawElementRune(ctx, rx, ry, Math.round(18 * altarM.scale), sec.id, sec.bright, 2.2);
    }

    // Внешнее золотое руническое кольцо алтаря
    ctx.strokeStyle = '#181e15';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, outerR - 8, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(242, 206, 108, 0.78)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(246, 224, 146, 0.56)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, outerR - 18, 0, TAU);
    ctx.stroke();

    // 24 золотых рунических деления по внешнему кольцу
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const major = i % 6 === 0;
      ctx.strokeStyle = major ? 'rgba(255, 238, 168, 0.88)' : 'rgba(222, 188, 96, 0.45)';
      ctx.lineWidth = major ? 2.6 : 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (outerR - 18), Math.sin(a) * (outerR - 18));
      ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
      ctx.stroke();
    }

    // 4 золотых разделительных ребра между стихийными секторами
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      ctx.strokeStyle = '#171d14';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
      ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(248, 214, 114, 0.86)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    // ЗОЛОТОЕ ЯДРО МИРОВОГО ДРЕВА (сердцевина алтаря — слияние 4 стихий)
    const coreGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, innerR);
    coreGrad.addColorStop(0, 'rgba(255, 248, 198, 0.92)');
    coreGrad.addColorStop(0.32, 'rgba(244, 206, 98, 0.65)');
    coreGrad.addColorStop(0.68, 'rgba(72, 186, 118, 0.38)');
    coreGrad.addColorStop(1, 'rgba(24, 42, 28, 0.82)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 234, 148, 0.9)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 8-лепестковый золотой цветок жизни внутри ядра
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.save();
      ctx.rotate(a);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 240, 168, 0.85)' : 'rgba(148, 248, 184, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(24, -12, 54, 0);
      ctx.quadraticCurveTo(24, 12, 0, 0);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#fff7cc';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#c89226';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 5. Россыпь золотых опавших листьев на полу амфитеатра
    for (let i = 0; i < 72; i++) {
      const lx = tile * 1.4 + seededRand(i * 37 + 11) * (w - tile * 2.8);
      const ly = tile * 1.4 + seededRand(i * 53 + 17) * (h - tile * 2.8);
      // Не засыпаем центр самого ядра
      if (Math.hypot(lx - cx, ly - cy) < 88) continue;
      const sz = 4 + seededRand(i * 19 + 5) * 4.5;
      const ang = seededRand(i * 29 + 3) * TAU;
      const gold = i % 3 !== 0;
      drawLeafShape(
        ctx,
        lx,
        ly,
        sz,
        ang,
        gold ? 'rgba(238, 194, 72, 0.68)' : 'rgba(112, 198, 108, 0.56)',
        gold ? 'rgba(255, 242, 178, 0.5)' : 'rgba(186, 248, 172, 0.45)'
      );
    }

    // 6. Периметр: могучие переплетённые корни Мирового Древа
    // Сначала тёмная лесная подложка периметра
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (r !== 0 && r !== rows - 1 && col !== 0 && col !== cols - 1) continue;
        const x = col * tile;
        const y = r * tile;
        ctx.fillStyle = '#151e13';
        ctx.fillRect(x, y, tile, tile);
      }
    }

    // Переплетённые гигантские корни вдоль всех 4 стен
    for (let i = 0; i < cols; i += 2) {
      const x0 = i * tile;
      const x1 = Math.min(w, (i + 2.4) * tile);
      const veinA = i % 4 === 0 ? 'rgba(248, 214, 110, 0.72)' : 'rgba(110, 232, 152, 0.66)';
      // Верхняя стена
      drawWorldTreeRoot(ctx, x0, 18, (x0 + x1) * 0.5, 42, x1, 22, 16, veinA);
      drawWorldTreeRoot(ctx, x0 + 18, 36, (x0 + x1) * 0.5, 14, x1 + 12, 34, 11, 'rgba(246, 212, 108, 0.58)');
      // Нижняя стена
      drawWorldTreeRoot(ctx, x0, h - 20, (x0 + x1) * 0.5, h - 44, x1, h - 22, 16, veinA);
      drawWorldTreeRoot(ctx, x0 + 16, h - 36, (x0 + x1) * 0.5, h - 14, x1 + 10, h - 34, 11, 'rgba(116, 234, 158, 0.56)');
    }
    for (let j = 0; j < rows; j += 2) {
      const y0 = j * tile;
      const y1 = Math.min(h, (j + 2.4) * tile);
      const veinB = j % 4 === 0 ? 'rgba(110, 232, 152, 0.68)' : 'rgba(248, 214, 110, 0.72)';
      // Левая стена
      drawWorldTreeRoot(ctx, 20, y0, 44, (y0 + y1) * 0.5, 22, y1, 16, veinB);
      drawWorldTreeRoot(ctx, 36, y0 + 14, 14, (y0 + y1) * 0.5, 34, y1 + 10, 11, 'rgba(246, 212, 108, 0.56)');
      // Правая стена
      drawWorldTreeRoot(ctx, w - 20, y0, w - 44, (y0 + y1) * 0.5, w - 22, y1, 16, veinB);
      drawWorldTreeRoot(ctx, w - 36, y0 + 14, w - 14, (y0 + y1) * 0.5, w - 34, y1 + 10, 11, 'rgba(116, 234, 158, 0.56)');
    }

    // Мощные корневые отростки, обвивающие углы арены
    drawWorldTreeRoot(ctx, 18, 18, 72, 26, 98, 62, 13, 'rgba(255, 142, 58, 0.72)');
    drawWorldTreeRoot(ctx, w - 18, 18, w - 72, 26, w - 98, 62, 13, 'rgba(116, 224, 255, 0.72)');
    drawWorldTreeRoot(ctx, 18, h - 18, 72, h - 26, 98, h - 62, 13, 'rgba(112, 236, 158, 0.72)');
    drawWorldTreeRoot(ctx, w - 18, h - 18, w - 72, h - 26, w - 98, h - 62, 13, 'rgba(182, 248, 232, 0.72)');

    // 7. МАССИВНОЕ РАСКОЛОТОЕ ОСНОВАНИЕ СТВОЛА МИРОВОГО ДРЕВА ВВЕРХУ АРЕНЫ
    drawSoftGlow(ctx, cx, 36, 12, 190, 'rgba(255, 238, 154, 0.58)', 'rgba(102, 232, 152, 0.22)', 'rgba(0,0,0,0)');

    // Лучи божественного света из раскола ствола на арену
    ctx.save();
    for (let k = -2; k <= 2; k++) {
      const a = Math.PI * 0.5 + k * 0.24;
      const g = ctx.createLinearGradient(cx, 32, cx + Math.cos(a) * 160, 32 + Math.sin(a) * 160);
      g.addColorStop(0, 'rgba(255, 244, 178, 0.28)');
      g.addColorStop(1, 'rgba(116, 238, 162, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - 10, 26);
      ctx.lineTo(cx + 10, 26);
      ctx.lineTo(cx + Math.cos(a - 0.08) * 165, 32 + Math.sin(a - 0.08) * 165);
      ctx.lineTo(cx + Math.cos(a + 0.08) * 165, 32 + Math.sin(a + 0.08) * 165);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Левая и правая половины колоссального расколотого ствола
    drawWorldTreeRoot(ctx, cx - 150, 10, cx - 92, 48, cx - 34, 58, 28, 'rgba(255, 224, 118, 0.85)');
    drawWorldTreeRoot(ctx, cx + 150, 10, cx + 92, 48, cx + 34, 58, 28, 'rgba(255, 224, 118, 0.85)');
    drawWorldTreeRoot(ctx, cx - 185, 24, cx - 122, 54, cx - 64, 72, 18, 'rgba(118, 242, 166, 0.78)');
    drawWorldTreeRoot(ctx, cx + 185, 24, cx + 122, 54, cx + 64, 72, 18, 'rgba(118, 242, 166, 0.78)');

    // Сияющий раскол в самой сердцевине ствола
    const cleftGrad = ctx.createRadialGradient(cx, 32, 2, cx, 38, 42);
    cleftGrad.addColorStop(0, '#ffffff');
    cleftGrad.addColorStop(0.32, '#fff09e');
    cleftGrad.addColorStop(0.68, 'rgba(118, 242, 164, 0.72)');
    cleftGrad.addColorStop(1, 'rgba(42, 92, 54, 0)');
    ctx.fillStyle = cleftGrad;
    ctx.beginPath();
    ctx.ellipse(cx, 34, 34, 24, 0, 0, TAU);
    ctx.fill();

    // Пышные золотисто-изумрудные пучки листвы по углам периметра
    for (let i = 0; i < 54; i++) {
      const side = i % 4;
      let lx, ly;
      if (side === 0) {
        lx = 18 + seededRand(i * 17) * (w - 36);
        ly = 8 + seededRand(i * 23) * 28;
      } else if (side === 1) {
        lx = 18 + seededRand(i * 19) * (w - 36);
        ly = h - 8 - seededRand(i * 29) * 28;
      } else if (side === 2) {
        lx = 8 + seededRand(i * 31) * 28;
        ly = 24 + seededRand(i * 37) * (h - 48);
      } else {
        lx = w - 8 - seededRand(i * 41) * 28;
        ly = 24 + seededRand(i * 43) * (h - 48);
      }
      drawLeafShape(
        ctx,
        lx,
        ly,
        7 + seededRand(i * 13) * 6,
        seededRand(i * 11) * TAU,
        i % 2 === 0 ? 'rgba(246, 208, 86, 0.72)' : 'rgba(84, 186, 98, 0.68)',
        'rgba(255, 248, 198, 0.45)'
      );
    }

    // 8. Препятствия (4 могучих стихийных корня-древа + центральный золотой монолит сверху)
    const blocks = map.blocks || map.pillars || [];
    for (let i = 0; i < blocks.length; i++) {
      drawWorldTreeObstacle(ctx, blocks[i], tile, i, cx, cy);
    }
  }

  function drawWorldTreeObstacle(ctx, b, tile, idx, arenaCx, arenaCy) {
    const x = b.c * tile;
    const y = b.r * tile;
    const w = (b.w || 2) * tile;
    const h = (b.h || 1) * tile;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;

    // Центральный верхний обелиск (11, 3) — Древний Золотой Монолит Сердца Древа
    if (b.visualKind === 'obelisk') {
      drawSoftGlow(ctx, cx, cy, 4, 68, 'rgba(255, 232, 134, 0.42)', 'rgba(104, 232, 154, 0.16)', 'rgba(0,0,0,0)');
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.ellipse(cx + 3, cy + 7, w * 0.46, h * 0.44, 0, 0, TAU);
      ctx.fill();

      // Резное золотисто-каменное основание
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#6a5b3c');
      grad.addColorStop(0.5, '#423927');
      grad.addColorStop(1, '#241e14');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 4);
      ctx.lineTo(x + w - 12, y + 4);
      ctx.lineTo(x + w - 4, cy);
      ctx.lineTo(x + w - 12, y + h - 4);
      ctx.lineTo(x + 12, y + h - 4);
      ctx.lineTo(x + 4, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#15110a';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Золотая окантовка и изумрудно-золотой кристалл в центре
      ctx.strokeStyle = 'rgba(248, 216, 114, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(x + 14, y + 9, w - 28, h - 18);

      drawCrystalCluster(ctx, cx, cy, 0.95, 999, {
        dark: '#22724c',
        mid: '#52dc98',
        light: '#e4fff0',
        altDark: '#9e7218',
        altMid: '#f6cb52',
        altLight: '#fff8cc',
        glow: 'rgba(255, 236, 146, 0.35)'
      });
      return;
    }

    // 4 стихийных древесно-корневых бастиона (СЗ-огонь, СВ-вода, ЮЗ-земля, ЮВ-ветер)
    let sec = WT_SECTORS[0];
    if (cx > arenaCx && cy < arenaCy) sec = WT_SECTORS[1];
    else if (cx < arenaCx && cy > arenaCy) sec = WT_SECTORS[2];
    else if (cx > arenaCx && cy > arenaCy) sec = WT_SECTORS[3];

    drawSoftGlow(ctx, cx, cy, 4, 62, sec.glow, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 7, w * 0.48, h * 0.46, 0, 0, TAU);
    ctx.fill();

    // Расходящиеся корни у подножия
    drawWorldTreeRoot(ctx, cx - w * 0.36, cy, cx - w * 0.12, cy - 10, cx + w * 0.38, cy + 4, 14, sec.vein);
    drawWorldTreeRoot(ctx, cx - w * 0.3, cy + 8, cx, cy + 12, cx + w * 0.32, cy - 8, 11, 'rgba(246, 214, 112, 0.72)');

    // Массивный обхват древнего ствола/корня
    const grad = ctx.createRadialGradient(cx - 8, cy - 6, 4, cx, cy, w * 0.45);
    grad.addColorStop(0, '#5c4228');
    grad.addColorStop(0.6, '#392717');
    grad.addColorStop(1, '#1d130b');
    ctx.fillStyle = grad;
    traceOrganicPoly(ctx, cx, cy, w * 0.44, h * 0.42, 10, idx * 41 + 7, 0.14);
    ctx.fill();
    ctx.strokeStyle = '#110a06';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Инкрустированный стихийный медальон на вершине корня
    ctx.fillStyle = sec.dark;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = sec.vein;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawElementRune(ctx, cx, cy, 9.5, sec.id, sec.bright, 1.7);

    // Золотые и зелёные листья по краям
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + idx * 0.5;
      drawLeafShape(
        ctx,
        cx + Math.cos(a) * (w * 0.34),
        cy + Math.sin(a) * (h * 0.32),
        6.5,
        a,
        k % 2 === 0 ? 'rgba(246, 208, 86, 0.78)' : 'rgba(98, 198, 112, 0.72)',
        null
      );
    }
  }

  // ============================================================================
  // ГЛАВНАЯ ТОЧКА ВХОДА СТАТИЧЕСКОГО РЕНДЕРА
  // ============================================================================
  function renderMap(ctx, map) {
    if (!ctx || !map) return;
    const id = map.id || '';
    const el = map.element || '';

    if (id === 'forest_spirit_fire' || el === 'fire') {
      renderFireArena(ctx, map);
    } else if (id === 'forest_spirit_water' || el === 'water') {
      renderWaterArena(ctx, map);
    } else if (id === 'forest_spirit_earth' || el === 'earth') {
      renderEarthArena(ctx, map);
    } else if (id === 'forest_spirit_wind' || el === 'wind') {
      renderWindArena(ctx, map);
    } else {
      renderWorldTreeArena(ctx, map);
    }
  }

  // ============================================================================
  // ЖИВАЯ СТИХИЙНАЯ МАГИЯ — drawAmbient(ctx, map, gameTime) (60 FPS)
  // ============================================================================
  function drawFireAmbient(ctx, w, h, t) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);

    // 1. Пульсирующий жар из центра и лавовых трещин
    drawSoftGlow(
      ctx,
      cx,
      cy,
      16,
      195,
      `rgba(255, 114, 34, ${0.08 + pulse * 0.09})`,
      `rgba(218, 46, 14, ${0.04 + pulse * 0.05})`,
      'rgba(0,0,0,0)'
    );

    // 2. Лёгкие язычки теплового марева у краёв
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? 52 : w - 52;
      const my = 110 + (i * 95 + Math.sin(t * 1.4 + i) * 18) % (h - 220);
      const a = 0.08 + 0.07 * Math.sin(t * 3.1 + i * 1.7);
      drawSoftGlow(ctx, side, my, 2, 46, `rgba(255, 108, 32, ${a})`, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
    }

    // 3. 32 поднимающихся раскалённых искры и уголька
    for (let i = 0; i < 32; i++) {
      const rx = seededRand(i * 31 + 7);
      const speed = 22 + seededRand(i * 19 + 3) * 28;
      const phase = seededRand(i * 43 + 11) * (h - 96);
      const py = h - 48 - ((t * speed + phase) % (h - 96));
      const px = 52 + rx * (w - 104) + Math.sin(t * 2.2 + i * 1.3) * 18;
      const life = clamp(Math.sin(((py - 48) / (h - 96)) * Math.PI), 0, 1);
      const alpha = life * (0.45 + 0.45 * Math.sin(t * 5.2 + i * 2.1));
      const size = 1.6 + (i % 3) * 0.9;

      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = i % 3 === 0 ? '#ffe588' : i % 2 === 0 ? '#ff9234' : '#ff561c';
      ctx.beginPath();
      ctx.arc(px, py, size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWaterAmbient(ctx, w, h, t) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const tile = 48;

    ctx.save();
    // 1. Живые расходящиеся круги ряби на воде по краям озера и в центре
    const rippleCenters = [
      { x: cx, y: cy, maxR: 52, p: 0.0 },
      { x: 28, y: 120, maxR: 26, p: 0.25 },
      { x: w - 28, y: 140, maxR: 26, p: 0.55 },
      { x: 28, y: h - 130, maxR: 28, p: 0.72 },
      { x: w - 28, y: h - 110, maxR: 26, p: 0.14 },
      { x: cx - 220, y: 24, maxR: 24, p: 0.38 },
      { x: cx + 220, y: h - 24, maxR: 24, p: 0.84 }
    ];
    for (let i = 0; i < rippleCenters.length; i++) {
      const rc = rippleCenters[i];
      const prog = (t * 0.42 + rc.p) % 1;
      const rad = 4 + prog * rc.maxR;
      const alpha = (1 - prog) * 0.48;
      ctx.strokeStyle = `rgba(176, 242, 255, ${alpha})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rc.x, rc.y, rad, 0, TAU);
      ctx.stroke();
    }

    // 2. Мерцающие блики на поверхности озера и в центральном водном кольце
    for (let i = 0; i < 18; i++) {
      const blink = 0.5 + 0.5 * Math.sin(t * 3.4 + i * 2.1);
      if (blink < 0.2) continue;
      let gx, gy;
      if (i < 8) {
        const a = (i / 8) * TAU + t * 0.12;
        gx = cx + Math.cos(a) * 144;
        gy = cy + Math.sin(a) * 144;
      } else {
        const side = i % 4;
        gx = side === 2 ? 22 : side === 3 ? w - 22 : 64 + seededRand(i * 29) * (w - 128);
        gy = side === 0 ? 22 : side === 1 ? h - 22 : 64 + seededRand(i * 37) * (h - 128);
      }
      ctx.globalAlpha = blink * 0.65;
      ctx.fillStyle = '#dcf9ff';
      ctx.beginPath();
      ctx.ellipse(gx, gy, 4.5 * blink, 1.5, 0, 0, TAU);
      ctx.fill();
    }

    // 3. Лёгкая бирюзовая водяная дымка у краёв помоста
    ctx.globalAlpha = 1;
    const mistPulse = 0.06 + 0.04 * Math.sin(t * 1.5);
    drawSoftGlow(ctx, cx, tile, 8, 92, `rgba(136, 232, 255, ${mistPulse})`, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
    drawSoftGlow(ctx, cx, h - tile, 8, 92, `rgba(136, 232, 255, ${mistPulse})`, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
    ctx.restore();
  }

  function drawEarthAmbient(ctx, w, h, t) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.1);

    ctx.save();
    // 1. Мягкое пульсирующее свечение гео-глифа и кристаллов в расщелинах
    drawSoftGlow(
      ctx,
      cx,
      cy,
      14,
      155,
      `rgba(236, 192, 92, ${0.06 + pulse * 0.07})`,
      `rgba(74, 212, 148, ${0.04 + pulse * 0.05})`,
      'rgba(0,0,0,0)'
    );

    const crystalGlows = [
      { x: w * 0.22, y: h * 0.28 },
      { x: w * 0.78, y: h * 0.28 },
      { x: w * 0.22, y: h * 0.72 },
      { x: w * 0.78, y: h * 0.72 }
    ];
    for (let i = 0; i < crystalGlows.length; i++) {
      const p = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.5);
      const col = i % 2 === 0 ? `rgba(84, 232, 162, ${0.07 + p * 0.09})` : `rgba(244, 196, 86, ${0.07 + p * 0.09})`;
      drawSoftGlow(ctx, crystalGlows[i].x, crystalGlows[i].y, 2, 42, col, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
    }

    // 2. Медленно парящие в воздухе мелкие каменные осколки
    for (let i = 0; i < 10; i++) {
      const rx = seededRand(i * 41 + 5);
      const ry = seededRand(i * 53 + 9);
      const px = 64 + rx * (w - 128) + Math.sin(t * 0.7 + i * 1.8) * 10;
      const py = 64 + ry * (h - 128) + Math.cos(t * 1.1 + i * 1.3) * 12;
      const rot = t * 0.6 + i;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.58;
      ctx.fillStyle = i % 2 === 0 ? '#786e5e' : '#585044';
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.lineTo(2, -4);
      ctx.lineTo(5, 1);
      ctx.lineTo(-1, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. Золотисто-изумрудная кристаллическая пыль
    for (let i = 0; i < 16; i++) {
      const rx = seededRand(i * 23 + 17);
      const ry = seededRand(i * 37 + 13);
      const px = 58 + rx * (w - 116) + Math.cos(t * 0.9 + i) * 14;
      const py = 58 + ry * (h - 116) + Math.sin(t * 1.2 + i * 1.4) * 12;
      const a = 0.3 + 0.5 * Math.sin(t * 2.8 + i * 1.9);
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillStyle = i % 2 === 0 ? '#9ef8ca' : '#ffe394';
      ctx.beginPath();
      ctx.arc(px, py, 1.8 + (i % 2) * 0.8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWindAmbient(ctx, w, h, t) {
    const cx = w * 0.5;
    const cy = h * 0.5;

    ctx.save();
    // 1. Медленно плывущие облачные пряди вдоль верхнего и нижнего обрыва
    for (let i = 0; i < 6; i++) {
      const speed = 16 + (i % 3) * 8;
      const ox = ((t * speed + i * 210) % (w + 160)) - 80;
      const oy = i % 2 === 0 ? 22 + (i * 5) : h - 22 - (i * 4);
      drawCloudBank(ctx, ox, oy, 20 + (i % 3) * 6, 0.14);
    }

    // 2. Быстрые спиральные потоки ветра (многослойные полупрозрачные дуги-вихри)
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const prog = (t * (0.48 + (i % 3) * 0.12) + i * 0.17) % 1;
      const startX = -80 + prog * (w + 180);
      const baseY = 96 + seededRand(i * 47 + 11) * (h - 192);
      const wave = Math.sin(t * 2.4 + i * 1.7) * 28;
      const alpha = Math.sin(prog * Math.PI) * 0.34;

      ctx.strokeStyle = `rgba(196, 252, 240, ${alpha})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(startX - 90, baseY + wave * 0.4);
      ctx.bezierCurveTo(
        startX - 30,
        baseY - 26 + wave,
        startX + 30,
        baseY + 26 + wave,
        startX + 85,
        baseY + wave * 0.5
      );
      ctx.stroke();

      // Вторая тонкая нить потока
      ctx.strokeStyle = `rgba(148, 236, 224, ${alpha * 0.65})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(startX - 74, baseY + 8 + wave * 0.4);
      ctx.quadraticCurveTo(startX, baseY - 14 + wave, startX + 70, baseY + 10 + wave * 0.5);
      ctx.stroke();
    }

    // Центральный мягкий вихрь над Розой Ветров
    const swirlA = t * 1.4;
    ctx.strokeStyle = 'rgba(198, 255, 244, 0.22)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy, 82 + k * 42, swirlA + k * Math.PI, swirlA + k * Math.PI + 1.4);
      ctx.stroke();
    }

    // 3. Пролетающие по дуге мятно-зелёные листья
    for (let i = 0; i < 18; i++) {
      const speed = 95 + (i % 4) * 26;
      const lx = ((t * speed + i * 112) % (w - 64)) + 32;
      const ly = 64 + seededRand(i * 31 + 5) * (h - 128) + Math.sin(t * 3.2 + i * 1.5) * 26;
      const rot = t * 3.8 + i * 1.1;
      drawLeafShape(ctx, lx, ly, 4.5 + (i % 2) * 1.5, rot, 'rgba(176, 248, 224, 0.68)', null);
    }
    ctx.restore();
  }

  function drawWorldTreeAmbient(ctx, w, h, t) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const tile = 48;
    const unison = 0.5 + 0.5 * Math.sin(t * 1.6);

    ctx.save();
    // 1. Мягкое дыхание света из расколотого ствола Мирового Древа сверху
    drawSoftGlow(
      ctx,
      cx,
      36,
      10,
      205,
      `rgba(255, 244, 174, ${0.14 + unison * 0.14})`,
      `rgba(112, 240, 162, ${0.06 + unison * 0.06})`,
      'rgba(0,0,0,0)'
    );

    // 2. Живая пульсация 4 стихийных секторов и энергетических каналов (по очереди + в унисон)
    const altarM = getWorldTreeAltarMetrics(w, h);
    for (let i = 0; i < WT_SECTORS.length; i++) {
      const sec = WT_SECTORS[i];
      const wave = 0.5 + 0.5 * Math.sin(t * 2.2 - i * (Math.PI * 0.5));
      const power = 0.35 * unison + 0.65 * wave;

      // Пульсация сектора в центральном алтаре
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 0.12 + power * 0.24;
      ctx.fillStyle = sec.vein;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, altarM.midR - 2, sec.a0 + 0.05, sec.a1 - 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Бегущий импульс энергии по каналу от угла к центру
      const corner = getWorldTreeCorner(sec, w, h, tile);
      const tx = corner.x;
      const ty = corner.y;
      const ang = Math.atan2(ty - cy, tx - cx);
      const sx = cx + Math.cos(ang) * (altarM.outerR - 8);
      const sy = cy + Math.sin(ang) * (altarM.outerR - 8);
      const prog = (t * 0.45 + i * 0.25) % 1;
      const px = lerp(tx, sx, prog);
      const py = lerp(ty, sy, prog);

      drawSoftGlow(ctx, px, py, 2, 26, sec.bright, sec.glow, 'rgba(0,0,0,0)');
    }

    // Пульсация Золотого Ядра Мирового Древа в центре
    drawSoftGlow(
      ctx,
      cx,
      cy,
      8,
      92,
      `rgba(255, 246, 186, ${0.16 + unison * 0.16})`,
      `rgba(246, 206, 98, ${0.06 + unison * 0.08})`,
      'rgba(0,0,0,0)'
    );

    // 3. 42 парящих золотых листьев и светлячков Мирового Древа
    for (let i = 0; i < 42; i++) {
      const rx = seededRand(i * 29 + 13);
      const ry = seededRand(i * 43 + 7);
      const px = 56 + rx * (w - 112) + Math.sin(t * (0.8 + (i % 3) * 0.25) + i * 1.4) * 26;
      const py = 56 + ry * (h - 112) + Math.cos(t * (0.7 + (i % 4) * 0.2) + i * 1.7) * 20;
      const blink = 0.4 + 0.6 * Math.sin(t * 2.6 + i * 1.9);

      if (i % 3 === 0) {
        // Парящий золотой лист
        ctx.globalAlpha = clamp(0.45 + blink * 0.4, 0, 1);
        drawLeafShape(ctx, px, py, 4.8 + (i % 2) * 1.4, t * 1.2 + i, '#f8d264', 'rgba(255, 250, 210, 0.5)');
      } else {
        // Светлячок Мирового Древа (золотой или изумрудный)
        const r = 1.8 + (i % 2) * 0.9;
        ctx.globalAlpha = clamp(blink * 0.85, 0, 1);
        ctx.fillStyle = i % 2 === 0 ? '#fff2a6' : '#a8ffd0';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawAmbient(ctx, map, gameTime) {
    if (!ctx || !map) return;
    const t = typeof gameTime === 'number' && Number.isFinite(gameTime) ? gameTime : 0;
    const w = map.worldW || (map.cols || 21) * (map.tile || 48);
    const h = map.worldH || (map.rows || 14) * (map.tile || 48);
    const id = map.id || '';
    const el = map.element || 'world_tree';

    if (id === 'forest_spirit_fire' || el === 'fire') {
      drawFireAmbient(ctx, w, h, t);
    } else if (id === 'forest_spirit_water' || el === 'water') {
      drawWaterAmbient(ctx, w, h, t);
    } else if (id === 'forest_spirit_earth' || el === 'earth') {
      drawEarthAmbient(ctx, w, h, t);
    } else if (id === 'forest_spirit_wind' || el === 'wind') {
      drawWindAmbient(ctx, w, h, t);
    } else {
      drawWorldTreeAmbient(ctx, w, h, t);
    }
  }

  window.Ch2BossMapsRenderer = {
    renderMap,
    drawAmbient
  };
})();
