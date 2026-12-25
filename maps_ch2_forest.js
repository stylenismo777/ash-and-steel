(() => {
  'use strict';

  // ============================================================================
  // РЕНДЕРЕР 6 ОБЫЧНЫХ ЛЕСНЫХ АРЕН ГЛАВЫ II («ДРЕВНИЙ ЛЕС СТИХИЙ»)
  // Чистый HTML5 Canvas, 60 FPS, без размытия теней.
  //
  // Экспортирует window.Ch2ForestRenderer:
  //   1. renderMap(ctx, map)                      — богатая статика арены в буфер
  //   2. drawAmbient(ctx, map, gameTime)          — птицы, ветер, листья, светлячки, туман
  //   3. drawHazards(ctx, springs, barrels, time) — замаскированные пружины и бочки
  // ============================================================================

  const TAU = Math.PI * 2;

  function seededRand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function hash2(a, b, s = 0) {
    return seededRand(a * 127.1 + b * 311.7 + s * 74.7);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function mapSeed(map) {
    const id = (map && map.id) || 'forest';
    let h = 17;
    for (let i = 0; i < id.length; i++) {
      h = (h * 31 + id.charCodeAt(i)) % 9973;
    }
    return h;
  }

  // Мягкое радиальное свечение без размытия теней
  function drawSoftGlow(ctx, x, y, r, innerRgba, midRgba, outerRgba) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
    g.addColorStop(0, innerRgba);
    if (midRgba) g.addColorStop(0.5, midRgba);
    g.addColorStop(1, outerRgba || 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // Органический замкнутый контур (пятна мха, лужи, кроны, кочки)
  function traceOrganicBlob(ctx, cx, cy, rx, ry, seed, lobes = 10, jitter = 0.22) {
    ctx.beginPath();
    for (let i = 0; i <= lobes; i++) {
      const idx = i % lobes;
      const a = (idx / lobes) * TAU;
      const n = 1 + (seededRand(seed + idx * 13.7) - 0.5) * 2 * jitter;
      const px = cx + Math.cos(a) * rx * n;
      const py = cy + Math.sin(a) * ry * n;
      if (i === 0) ctx.moveTo(px, py);
      else {
        const pa = ((idx - 0.5) / lobes) * TAU;
        const pn = 1 + (seededRand(seed + idx * 19.3 + 5) - 0.5) * 2 * jitter;
        const cpx = cx + Math.cos(pa) * rx * pn * 1.06;
        const cpy = cy + Math.sin(pa) * ry * pn * 1.06;
        ctx.quadraticCurveTo(cpx, cpy, px, py);
      }
    }
    ctx.closePath();
  }

  // Пучок травы / осоки
  function drawGrassTuft(ctx, x, y, seed, colDark, colLight, scale = 1) {
    const blades = 4 + Math.floor(seededRand(seed) * 3);
    ctx.lineCap = 'round';
    for (let i = 0; i < blades; i++) {
      const t = blades > 1 ? i / (blades - 1) - 0.5 : 0;
      const ang = -Math.PI * 0.5 + t * 1.05 + (seededRand(seed + i * 7) - 0.5) * 0.25;
      const len = (6 + seededRand(seed + i * 11) * 6) * scale;
      const bend = (seededRand(seed + i * 17) - 0.5) * 5 * scale;
      ctx.strokeStyle = i % 2 === 0 ? colDark : colLight;
      ctx.lineWidth = (1.1 + seededRand(seed + i * 3) * 0.7) * scale;
      ctx.beginPath();
      ctx.moveTo(x + t * 3 * scale, y);
      ctx.quadraticCurveTo(
        x + Math.cos(ang) * len * 0.55 + bend,
        y + Math.sin(ang) * len * 0.55,
        x + Math.cos(ang) * len + bend * 1.4,
        y + Math.sin(ang) * len
      );
      ctx.stroke();
    }
  }

  // Куст папоротника (вид сверху)
  function drawFern(ctx, x, y, seed, scale = 1, colDark = '#1d4022', colLight = '#3c6e38') {
    const fronds = 5 + Math.floor(seededRand(seed) * 3);
    ctx.save();
    ctx.translate(x, y);
    // Лёгкая тень под кустом
    ctx.fillStyle = 'rgba(6, 12, 8, 0.28)';
    ctx.beginPath();
    ctx.arc(1.5, 2, 10 * scale, 0, TAU);
    ctx.fill();

    for (let f = 0; f < fronds; f++) {
      const ang = (f / fronds) * TAU + (seededRand(seed + f * 9) - 0.5) * 0.45;
      const len = (11 + seededRand(seed + f * 13) * 7) * scale;
      ctx.save();
      ctx.rotate(ang);
      ctx.strokeStyle = colDark;
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -2.5 * scale, len, 0);
      ctx.stroke();

      // Листочки по бокам стебля
      ctx.fillStyle = f % 2 === 0 ? colLight : colDark;
      for (let s = 1; s <= 4; s++) {
        const px = (s / 4.6) * len;
        const lw = (4.2 - s * 0.7) * scale;
        ctx.beginPath();
        ctx.ellipse(px, -lw * 0.55, lw * 0.45, lw * 0.9, -0.35, 0, TAU);
        ctx.ellipse(px, lw * 0.55, lw * 0.45, lw * 0.9, 0.35, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Поваленное мшистое бревно
  function drawFallenLog(ctx, x, y, angle, len, rad, seed, hasMoss = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Тень
    ctx.fillStyle = 'rgba(6, 10, 7, 0.38)';
    ctx.beginPath();
    ctx.roundRect(-len * 0.5 + 2, -rad + 3, len, rad * 2, rad);
    ctx.fill();

    // Кора
    const g = ctx.createLinearGradient(0, -rad, 0, rad);
    g.addColorStop(0, '#4f3825');
    g.addColorStop(0.45, '#3b2819');
    g.addColorStop(1, '#20140c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-len * 0.5, -rad, len, rad * 2, rad * 0.6);
    ctx.fill();

    ctx.strokeStyle = '#19100a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Продольные волокна коры
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.45)';
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.44, i * rad * 0.45);
      ctx.lineTo(len * 0.44, i * rad * 0.45 + (seededRand(seed + i * 5) - 0.5) * 3);
      ctx.stroke();
    }

    // Срез на одном конце
    ctx.fillStyle = '#7b5b3c';
    ctx.beginPath();
    ctx.ellipse(len * 0.47, 0, rad * 0.42, rad * 0.82, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3b2717';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Пятна мха
    if (hasMoss) {
      ctx.fillStyle = 'rgba(56, 104, 46, 0.72)';
      traceOrganicBlob(ctx, -len * 0.12, -rad * 0.35, len * 0.22, rad * 0.65, seed + 21, 7, 0.25);
      ctx.fill();
      ctx.fillStyle = 'rgba(84, 138, 62, 0.55)';
      traceOrganicBlob(ctx, len * 0.16, -rad * 0.15, len * 0.14, rad * 0.48, seed + 33, 6, 0.25);
      ctx.fill();
    }
    ctx.restore();
  }

  // Кластер грибов (обычных или биолюминесцентных)
  function drawMushroomCluster(ctx, x, y, seed, capColor, glowRgba, count = 4) {
    ctx.save();
    ctx.translate(x, y);
    if (glowRgba) {
      drawSoftGlow(ctx, 0, 0, 18 + seededRand(seed) * 10, glowRgba, null, 'rgba(0,0,0,0)');
    }
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + seededRand(seed + i * 7) * 0.9;
      const dist = i === 0 ? 0 : 4 + seededRand(seed + i * 11) * 7;
      const mx = Math.cos(a) * dist;
      const my = Math.sin(a) * dist;
      const mr = (i === 0 ? 4.2 : 2.3 + seededRand(seed + i * 13) * 2.1);

      ctx.fillStyle = 'rgba(5, 10, 8, 0.4)';
      ctx.beginPath();
      ctx.arc(mx + 1, my + 1.5, mr, 0, TAU);
      ctx.fill();

      ctx.fillStyle = capColor;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, TAU);
      ctx.fill();

      ctx.fillStyle = 'rgba(235, 255, 240, 0.55)';
      ctx.beginPath();
      ctx.arc(mx - mr * 0.28, my - mr * 0.28, mr * 0.35, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ветвящаяся трещина в камне / породе
  function drawCrack(ctx, x, y, angle, len, seed, color = 'rgba(10, 12, 14, 0.55)', width = 1.4) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    let cx = x;
    let cy = y;
    let a = angle;
    ctx.moveTo(cx, cy);
    const segs = 4;
    for (let i = 0; i < segs; i++) {
      a += (seededRand(seed + i * 13) - 0.5) * 0.7;
      const sl = (len / segs) * (0.75 + seededRand(seed + i * 7) * 0.5);
      const nx = cx + Math.cos(a) * sl;
      const ny = cy + Math.sin(a) * sl;
      ctx.lineTo(nx, ny);
      if (i === 1 || i === 2) {
        const ba = a + (seededRand(seed + i * 29) > 0.5 ? 0.75 : -0.75);
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + Math.cos(ba) * sl * 0.65, ny + Math.sin(ba) * sl * 0.65);
        ctx.moveTo(nx, ny);
      }
      cx = nx;
      cy = ny;
    }
    ctx.stroke();
    ctx.restore();
  }

  // Узловатый корень
  function drawRootTendril(ctx, x, y, angle, len, thick, seed, color = '#322316') {
    ctx.save();
    ctx.lineCap = 'round';
    let cx = x;
    let cy = y;
    let a = angle;
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const frac = 1 - i / steps;
      const sl = (len / steps) * (0.8 + seededRand(seed + i * 17) * 0.4);
      a += (seededRand(seed + i * 23) - 0.5) * 0.55;
      const nx = cx + Math.cos(a) * sl;
      const ny = cy + Math.sin(a) * sl;

      ctx.strokeStyle = 'rgba(8, 10, 7, 0.35)';
      ctx.lineWidth = thick * frac + 2;
      ctx.beginPath();
      ctx.moveTo(cx + 1.5, cy + 2);
      ctx.lineTo(nx + 1.5, ny + 2);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.2, thick * frac);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(115, 86, 56, 0.32)';
      ctx.lineWidth = Math.max(0.7, thick * frac * 0.35);
      ctx.beginPath();
      ctx.moveTo(cx - 0.6, cy - 0.6);
      ctx.lineTo(nx - 0.6, ny - 0.6);
      ctx.stroke();

      cx = nx;
      cy = ny;
    }
    ctx.restore();
  }

  // Россыпь мелких камушков
  function drawPebbles(ctx, x, y, seed, count, baseColor, hiColor) {
    for (let i = 0; i < count; i++) {
      const px = x + (seededRand(seed + i * 11) - 0.5) * 34;
      const py = y + (seededRand(seed + i * 19) - 0.5) * 34;
      const pr = 1.6 + seededRand(seed + i * 29) * 2.8;
      ctx.fillStyle = 'rgba(8, 10, 10, 0.32)';
      ctx.beginPath();
      ctx.ellipse(px + 1, py + 1.2, pr, pr * 0.75, 0.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? baseColor : hiColor;
      ctx.beginPath();
      ctx.ellipse(px, py, pr, pr * 0.75, seededRand(seed + i * 5) * Math.PI, 0, TAU);
      ctx.fill();
    }
  }

  // Деревянные сколоченные мостки через топь
  function drawWoodBoardwalk(ctx, x1, y1, x2, y2, width, seed) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 4) return;
    const ang = Math.atan2(dy, dx);
    const plankStep = 13;
    const count = Math.floor(len / plankStep);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(ang);

    // Тень под мостками в болотной воде
    ctx.fillStyle = 'rgba(5, 11, 8, 0.52)';
    ctx.fillRect(-2, -width * 0.52 + 4, len + 4, width * 1.04);

    // Продольные несущие балки
    ctx.fillStyle = '#251a12';
    ctx.fillRect(0, -width * 0.36, len, 5);
    ctx.fillRect(0, width * 0.36 - 5, len, 5);

    // Поперечные доски
    for (let i = 0; i < count; i++) {
      const px = i * plankStep + 1;
      const rnd = seededRand(seed + i * 17.3);
      const pw = plankStep - 2.2;
      const jitterH = (rnd - 0.5) * 4;
      const tilt = (seededRand(seed + i * 31.1) - 0.5) * 0.06;
      const shade = Math.floor(rnd * 18) - 8;

      ctx.save();
      ctx.translate(px + pw * 0.5, jitterH * 0.3);
      ctx.rotate(tilt);

      ctx.fillStyle = `rgb(${68 + shade}, ${51 + Math.floor(shade * 0.7)}, ${34 + Math.floor(shade * 0.5)})`;
      ctx.fillRect(-pw * 0.5, -width * 0.5, pw, width + jitterH * 0.3);

      // Светлый край и тёмная щель
      ctx.fillStyle = 'rgba(130, 102, 68, 0.25)';
      ctx.fillRect(-pw * 0.5 + 1, -width * 0.48, 2.5, width * 0.94);
      ctx.strokeStyle = 'rgba(16, 11, 7, 0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-pw * 0.5, -width * 0.5, pw, width + jitterH * 0.3);

      // Зелёная плесень на редких досках
      if (rnd > 0.72) {
        ctx.fillStyle = 'rgba(46, 94, 52, 0.38)';
        ctx.fillRect(-pw * 0.4, -width * 0.42 + (rnd - 0.7) * width, pw * 0.8, width * 0.35);
      }

      // Гвозди
      ctx.fillStyle = '#1b1613';
      ctx.fillRect(-1, -width * 0.36, 2, 2);
      ctx.fillRect(-1, width * 0.34, 2, 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // ============================================================================
  // 1. БАЗОВЫЕ ЛАНДШАФТЫ ДЛЯ КАЖДОЙ ИЗ 6 КАРТ
  // ============================================================================

  function renderBaseGround(ctx, w, h, fr, fg, fb, seed) {
    // Плавный базовый фон без жёсткой сетки
    ctx.fillStyle = `rgb(${fr}, ${fg}, ${fb})`;
    ctx.fillRect(0, 0, w, h);

    // Крупные природные цветовые переливы почвы (масштабируются под размер арены)
    const patchCount = clamp(Math.round((w * h) / 22000), 32, 76);
    for (let i = 0; i < patchCount; i++) {
      const px = seededRand(seed + i * 13.1) * w;
      const py = seededRand(seed + i * 29.7) * h;
      const rad = 60 + seededRand(seed + i * 41.3) * 110;
      const d = seededRand(seed + i * 53.9) > 0.5 ? 10 : -9;
      const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, `rgba(${clamp(fr + d, 6, 255)}, ${clamp(fg + d, 6, 255)}, ${clamp(fb + d, 6, 255)}, 0.42)`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, TAU);
      ctx.fill();
    }

    // Мелкая природная зернистость почвы
    const specks = Math.floor((w * h) / 2800);
    for (let i = 0; i < specks; i++) {
      const sx = seededRand(seed + i * 7.3 + 500) * w;
      const sy = seededRand(seed + i * 19.1 + 500) * h;
      const bright = seededRand(seed + i * 3.7 + 500) > 0.5;
      ctx.fillStyle = bright ? 'rgba(255, 255, 240, 0.045)' : 'rgba(5, 8, 6, 0.14)';
      ctx.fillRect(sx, sy, 2 + (i % 2), 2);
    }
  }

  // Карта 1: Сумеречная Опушка
  function renderGladeLandscape(ctx, map, w, h, tile, seed) {
    // Бархатные мшистые пятна
    const mossCount = clamp(Math.round((w * h) / 28000), 26, 56);
    for (let i = 0; i < mossCount; i++) {
      const mx = tile + seededRand(seed + i * 17) * (w - tile * 2);
      const my = tile + seededRand(seed + i * 23) * (h - tile * 2);
      const rx = 24 + seededRand(seed + i * 31) * 42;
      const ry = 18 + seededRand(seed + i * 37) * 32;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(42, 76, 36, 0.36)' : 'rgba(62, 102, 44, 0.25)';
      traceOrganicBlob(ctx, mx, my, rx, ry, seed + i * 11, 9, 0.25);
      ctx.fill();
    }

    // Извилистая утоптанная земляная тропа (снизу к центру и в стороны)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const traceMainPath = () => {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h - tile * 0.7);
      ctx.bezierCurveTo(w * 0.44, h * 0.72, w * 0.58, h * 0.58, w * 0.5, h * 0.48);
      ctx.bezierCurveTo(w * 0.42, h * 0.36, w * 0.48, h * 0.22, w * 0.52, tile * 0.8);
      ctx.moveTo(w * 0.5, h * 0.48);
      ctx.quadraticCurveTo(w * 0.32, h * 0.54, tile * 0.9, h * 0.46);
      ctx.moveTo(w * 0.5, h * 0.48);
      ctx.quadraticCurveTo(w * 0.7, h * 0.44, w - tile * 0.9, h * 0.54);
    };
    ctx.strokeStyle = 'rgba(46, 38, 26, 0.55)';
    ctx.lineWidth = 54;
    traceMainPath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(72, 57, 38, 0.58)';
    ctx.lineWidth = 34;
    traceMainPath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(94, 76, 50, 0.32)';
    ctx.lineWidth = 16;
    traceMainPath();
    ctx.stroke();
    ctx.restore();

    // Центральная мягкая полянка
    drawSoftGlow(ctx, w * 0.5, h * 0.52, Math.min(w, h) * 0.24, 'rgba(130, 178, 92, 0.14)', 'rgba(84, 126, 60, 0.06)', 'rgba(0,0,0,0)');

    // Тёплые солнечные просветы сквозь кроны
    const sunScale = clamp(Math.min(w, h) / 672, 1, 1.6);
    const sunSpots = [
      { x: w * 0.34, y: h * 0.36, r: 95 * sunScale },
      { x: w * 0.64, y: h * 0.44, r: 110 * sunScale },
      { x: w * 0.48, y: h * 0.68, r: 85 * sunScale },
      { x: w * 0.74, y: h * 0.72, r: 72 * sunScale }
    ];
    for (const sp of sunSpots) {
      drawSoftGlow(ctx, sp.x, sp.y, sp.r, 'rgba(248, 224, 138, 0.12)', 'rgba(202, 194, 108, 0.05)', 'rgba(0,0,0,0)');
    }

    // Поваленные мшистые брёвна у краёв (декор)
    drawFallenLog(ctx, tile * 2.7, h * 0.58, 0.32, 62, 7.5, seed + 101, true);
    drawFallenLog(ctx, w - tile * 2.8, h * 0.34, -0.45, 56, 7, seed + 102, true);
    drawFallenLog(ctx, w * 0.28, tile * 1.9, -0.18, 48, 6.5, seed + 103, true);

    // Папоротники, пучки травы, лесные цветочки и опавшие листья
    const fernCount = clamp(Math.round((w * h) / 42000), 18, 36);
    for (let i = 0; i < fernCount; i++) {
      const fx = tile * 1.3 + seededRand(seed + i * 41) * (w - tile * 2.6);
      const fy = tile * 1.3 + seededRand(seed + i * 47) * (h - tile * 2.6);
      if (Math.hypot(fx - w * 0.5, fy - h * 0.5) < 95) continue;
      drawFern(ctx, fx, fy, seed + i * 5, 0.75 + seededRand(seed + i * 9) * 0.45);
    }

    const grassCount = clamp(Math.round((w * h) / 18000), 42, 82);
    for (let i = 0; i < grassCount; i++) {
      const gx = tile * 1.15 + seededRand(seed + i * 61) * (w - tile * 2.3);
      const gy = tile * 1.15 + seededRand(seed + i * 67) * (h - tile * 2.3);
      drawGrassTuft(ctx, gx, gy, seed + i * 3, '#1e3a1f', '#3c6b36', 0.85);
    }

    // Маленькие лесные цветы и опавшие листья
    const flowerCols = ['#e8eed6', '#a8d4f2', '#f2da7e'];
    for (let i = 0; i < 24; i++) {
      const fx = tile * 1.3 + seededRand(seed + i * 73) * (w - tile * 2.6);
      const fy = tile * 1.3 + seededRand(seed + i * 79) * (h - tile * 2.6);
      ctx.fillStyle = flowerCols[i % flowerCols.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 1.9, 0, TAU);
      ctx.arc(fx + 3.5, fy + 2, 1.6, 0, TAU);
      ctx.arc(fx - 2.5, fy + 3, 1.5, 0, TAU);
      ctx.fill();
    }

    const leafCols = ['#6a4a24', '#8a5c28', '#485e2a', '#9c6c30'];
    for (let i = 0; i < 48; i++) {
      const lx = tile * 1.1 + seededRand(seed + i * 83) * (w - tile * 2.2);
      const ly = tile * 1.1 + seededRand(seed + i * 89) * (h - tile * 2.2);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(seededRand(seed + i * 97) * TAU);
      ctx.fillStyle = leafCols[i % leafCols.length];
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.6, 1.9, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  // Карта 2: Гоблинская Застава
  function renderGoblinCampLandscape(ctx, map, w, h, tile, seed) {
    // Грязно-рыжие и сажные пятна лагеря
    for (let i = 0; i < 22; i++) {
      const mx = tile + seededRand(seed + i * 19) * (w - tile * 2);
      const my = tile + seededRand(seed + i * 29) * (h - tile * 2);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(32, 22, 14, 0.42)' : 'rgba(84, 58, 34, 0.28)';
      traceOrganicBlob(ctx, mx, my, 28 + seededRand(seed + i * 37) * 44, 22 + seededRand(seed + i * 43) * 32, seed + i * 7, 8, 0.28);
      ctx.fill();
    }

    // Следы колёс телег через заставу
    ctx.save();
    ctx.strokeStyle = 'rgba(26, 18, 11, 0.48)';
    ctx.lineWidth = 6;
    for (const offset of [-14, 14]) {
      ctx.beginPath();
      ctx.moveTo(tile * 0.8, h * 0.56 + offset);
      ctx.bezierCurveTo(w * 0.33, h * 0.62 + offset, w * 0.65, h * 0.42 + offset, w - tile * 0.8, h * 0.48 + offset);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(98, 72, 44, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(26, 18, 11, 0.48)';
      ctx.lineWidth = 6;
    }
    ctx.restore();

    // Центральный вытоптанный круг и следы сажи вокруг центрального костра
    const campRingR = Math.round(Math.min(w, h) * 0.16);
    drawSoftGlow(ctx, w * 0.5, h * 0.5, campRingR * 1.3, 'rgba(24, 16, 10, 0.45)', 'rgba(54, 38, 22, 0.2)', 'rgba(0,0,0,0)');
    ctx.strokeStyle = 'rgba(182, 110, 52, 0.24)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, campRingR, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // Разбитые деревянные ящики и мешки у краёв
    const crates = [
      { x: tile * 2.6, y: tile * 4.5, a: 0.25 },
      { x: w - tile * 2.5, y: tile * 4.2, a: -0.4 },
      { x: tile * 3.1, y: h - tile * 2.4, a: 0.6 },
      { x: w - tile * 3.0, y: h - tile * 2.6, a: -0.2 }
    ];
    for (let i = 0; i < crates.length; i++) {
      const cr = crates[i];
      ctx.save();
      ctx.translate(cr.x, cr.y);
      ctx.rotate(cr.a);
      // Тень
      ctx.fillStyle = 'rgba(10, 6, 4, 0.42)';
      ctx.fillRect(-10, -8, 24, 20);
      // Разбитый ящик
      ctx.fillStyle = '#5c3c22';
      ctx.fillRect(-12, -10, 22, 18);
      ctx.strokeStyle = '#24150a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-12, -10, 22, 18);
      ctx.beginPath();
      ctx.moveTo(-12, -2);
      ctx.lineTo(10, -2);
      ctx.moveTo(-12, 4);
      ctx.lineTo(10, 4);
      ctx.stroke();
      // Мешок рядом
      ctx.fillStyle = '#7e6a4e';
      ctx.beginPath();
      ctx.ellipse(15, 4, 8, 6, 0.3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#382c1e';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Разбросанные кости, обломки и мелкие черепа
    for (let i = 0; i < 16; i++) {
      const bx = tile * 1.4 + seededRand(seed + i * 53) * (w - tile * 2.8);
      const by = tile * 1.4 + seededRand(seed + i * 59) * (h - tile * 2.8);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(seededRand(seed + i * 67) * TAU);
      ctx.strokeStyle = '#c8beaa';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.fillStyle = '#d8ceba';
      ctx.beginPath();
      ctx.arc(-5.5, -1.2, 1.5, 0, TAU);
      ctx.arc(-5.5, 1.2, 1.5, 0, TAU);
      ctx.arc(5.5, -1.2, 1.5, 0, TAU);
      ctx.arc(5.5, 1.2, 1.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Сухие пучки травы у стен
    for (let i = 0; i < 20; i++) {
      const gx = tile * 1.2 + seededRand(seed + i * 71) * (w - tile * 2.4);
      const gy = tile * 1.2 + seededRand(seed + i * 77) * (h - tile * 2.4);
      drawGrassTuft(ctx, gx, gy, seed + i * 5, '#3b4222', '#646b34', 0.78);
    }
  }

  // Карта 3: Руины Друидов
  function renderDruidRuinsLandscape(ctx, map, w, h, tile, seed) {
    const cols = map.cols || 22;
    const rows = map.rows || 15;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // Древние каменные плиты с замшелыми швами и сколами
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        const s = hash2(c, r, seed);
        if (s < 0.14) continue; // часть плит полностью поглощена землёй и мхом
        const x = c * tile + 2;
        const y = r * tile + 2;
        const pw = tile - 4;
        const ph = tile - 4;
        const shade = Math.floor(s * 16) - 8;

        ctx.fillStyle = `rgb(${48 + shade}, ${55 + shade}, ${51 + shade})`;
        ctx.beginPath();
        ctx.roundRect(x, y, pw, ph, 4);
        ctx.fill();

        // Светлая верхняя фаска и тёмная нижняя
        ctx.strokeStyle = 'rgba(130, 152, 142, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 3, y + ph - 3);
        ctx.lineTo(x + 3, y + 3);
        ctx.lineTo(x + pw - 3, y + 3);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(10, 16, 14, 0.52)';
        ctx.strokeRect(x, y, pw, ph);

        // Трещины в отдельных плитах
        if (s > 0.74) {
          drawCrack(ctx, x + pw * 0.3, y + ph * 0.3, s * TAU, 22, c * 31 + r * 17, 'rgba(12, 18, 16, 0.55)', 1.2);
        }
        // Мох в швах и углах плит
        if (s > 0.56) {
          ctx.fillStyle = 'rgba(46, 98, 62, 0.48)';
          traceOrganicBlob(ctx, x + (s * 27 % pw), y + ((s * 53) % ph), 10 + s * 8, 8 + s * 6, c * 19 + r * 37, 7, 0.3);
          ctx.fill();
        }
      }
    }

    // 4 каменные рунные дорожки к центру
    ctx.save();
    ctx.strokeStyle = 'rgba(104, 218, 174, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, tile * 1.4);
    ctx.lineTo(cx, h - tile * 1.4);
    ctx.moveTo(tile * 1.4, cy);
    ctx.lineTo(w - tile * 1.4, cy);
    ctx.stroke();
    ctx.restore();

    // Центральный алтарный круг друидов с вырезанными светящимися рунами
    const ringR = Math.min(w, h) * 0.23;
    drawSoftGlow(ctx, cx, cy, ringR * 1.35, 'rgba(84, 218, 168, 0.16)', 'rgba(38, 128, 96, 0.08)', 'rgba(0,0,0,0)');

    // Каменное основание круга
    ctx.fillStyle = '#313b37';
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#141c19';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Внутренние резные кольца и руны
    ctx.strokeStyle = 'rgba(110, 232, 184, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 0.86, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(110, 232, 184, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 0.62, 0, TAU);
    ctx.stroke();

    // 8 светящихся рунных символов по окружности
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const rx = cx + Math.cos(a) * ringR * 0.74;
      const ry = cy + Math.sin(a) * ringR * 0.74;
      drawSoftGlow(ctx, rx, ry, 14, 'rgba(118, 244, 194, 0.28)', null, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.strokeStyle = 'rgba(156, 255, 216, 0.82)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(0, 7);
      ctx.moveTo(-4, -3);
      ctx.lineTo(0, -7);
      ctx.lineTo(4, -3);
      ctx.moveTo(-4, 2);
      ctx.lineTo(4, -1);
      ctx.stroke();
      ctx.restore();
    }

    // Толстые узловатые корни, выползающие из-под периметра на плиты
    const roots = [
      { x: tile, y: h * 0.25, a: 0.25 },
      { x: tile, y: h * 0.76, a: -0.3 },
      { x: w - tile, y: h * 0.3, a: Math.PI - 0.25 },
      { x: w - tile, y: h * 0.72, a: Math.PI + 0.35 },
      { x: w * 0.32, y: tile, a: Math.PI * 0.5 + 0.2 },
      { x: w * 0.68, y: h - tile, a: -Math.PI * 0.5 - 0.15 }
    ];
    for (let i = 0; i < roots.length; i++) {
      drawRootTendril(ctx, roots[i].x, roots[i].y, roots[i].a, 88, 7.5, seed + i * 19, '#2e2218');
    }
  }

  // Карта 4: Туманная Топь
  function renderSwampLandscape(ctx, map, w, h, tile, seed) {
    // Крупные тёмные болотные водоёмы с отражением и тиной (масштабируются под размер карты)
    const pools = [
      { x: w * 0.25, y: h * 0.34, rx: w * 0.145, ry: h * 0.14 },
      { x: w * 0.74, y: h * 0.32, rx: w * 0.15, ry: h * 0.135 },
      { x: w * 0.28, y: h * 0.72, rx: w * 0.14, ry: h * 0.132 },
      { x: w * 0.72, y: h * 0.74, rx: w * 0.155, ry: h * 0.142 },
      { x: w * 0.5, y: h * 0.5, rx: w * 0.175, ry: h * 0.165 }
    ];

    for (let i = 0; i < pools.length; i++) {
      const p = pools[i];
      // Грязный берег
      ctx.fillStyle = 'rgba(26, 36, 26, 0.72)';
      traceOrganicBlob(ctx, p.x, p.y, p.rx + 14, p.ry + 12, seed + i * 29, 12, 0.22);
      ctx.fill();

      // Стоячая тёмная вода
      const wg = ctx.createRadialGradient(p.x - p.rx * 0.2, p.y - p.ry * 0.2, 8, p.x, p.y, Math.max(p.rx, p.ry));
      wg.addColorStop(0, '#17322a');
      wg.addColorStop(0.65, '#10241e');
      wg.addColorStop(1, '#0b1814');
      ctx.fillStyle = wg;
      traceOrganicBlob(ctx, p.x, p.y, p.rx, p.ry, seed + i * 29, 12, 0.22);
      ctx.fill();

      // Тусклые блики воды и зелёная тина
      ctx.fillStyle = 'rgba(92, 164, 134, 0.14)';
      traceOrganicBlob(ctx, p.x - p.rx * 0.22, p.y - p.ry * 0.18, p.rx * 0.42, p.ry * 0.24, seed + i * 43, 8, 0.2);
      ctx.fill();

      ctx.fillStyle = 'rgba(54, 118, 56, 0.26)';
      traceOrganicBlob(ctx, p.x + p.rx * 0.28, p.y + p.ry * 0.2, p.rx * 0.34, p.ry * 0.28, seed + i * 57, 9, 0.3);
      ctx.fill();
    }

    // Деревянные сколоченные мостки через топь (крест + обходная тропа)
    drawWoodBoardwalk(ctx, tile * 0.9, h * 0.52, w - tile * 0.9, h * 0.52, 46, seed + 201);
    drawWoodBoardwalk(ctx, w * 0.5, h - tile * 0.8, w * 0.5, tile * 0.9, 44, seed + 202);
    drawWoodBoardwalk(ctx, w * 0.24, h * 0.52, w * 0.5, h * 0.24, 34, seed + 203);
    drawWoodBoardwalk(ctx, w * 0.76, h * 0.52, w * 0.5, h * 0.78, 34, seed + 204);

    // Болотные кочки с камышами
    for (let i = 0; i < 18; i++) {
      const kx = tile * 1.4 + seededRand(seed + i * 31) * (w - tile * 2.8);
      const ky = tile * 1.4 + seededRand(seed + i * 37) * (h - tile * 2.8);
      if (Math.abs(kx - w * 0.5) < 42 || Math.abs(ky - h * 0.52) < 42) continue;
      ctx.fillStyle = '#253b28';
      traceOrganicBlob(ctx, kx, ky, 15, 11, seed + i * 11, 7, 0.22);
      ctx.fill();
      drawGrassTuft(ctx, kx, ky - 2, seed + i * 19, '#1c3b24', '#4e7d44', 1.15);
      // Камышовая шишка
      if (i % 2 === 0) {
        ctx.strokeStyle = '#314f2d';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(kx + 4, ky);
        ctx.lineTo(kx + 6, ky - 14);
        ctx.stroke();
        ctx.fillStyle = '#4e2f1c';
        ctx.beginPath();
        ctx.ellipse(kx + 6, ky - 11, 2.2, 4.5, 0.1, 0, TAU);
        ctx.fill();
      }
    }

    // Кластеры биолюминесцентных грибов (бирюзовые и ядовито-зелёные)
    const shrooms = [
      { x: tile * 2.4, y: h * 0.26, c: '#48f0c8', g: 'rgba(62, 240, 198, 0.26)' },
      { x: w - tile * 2.5, y: h * 0.28, c: '#8cf052', g: 'rgba(132, 242, 76, 0.25)' },
      { x: tile * 2.7, y: h * 0.78, c: '#8cf052', g: 'rgba(132, 242, 76, 0.25)' },
      { x: w - tile * 2.6, y: h * 0.76, c: '#48f0c8', g: 'rgba(62, 240, 198, 0.26)' },
      { x: w * 0.36, y: h * 0.34, c: '#54f0b8', g: 'rgba(84, 240, 184, 0.24)' },
      { x: w * 0.65, y: h * 0.66, c: '#96f25e', g: 'rgba(148, 242, 92, 0.24)' }
    ];
    for (let i = 0; i < shrooms.length; i++) {
      drawMushroomCluster(ctx, shrooms[i].x, shrooms[i].y, seed + i * 41, shrooms[i].c, shrooms[i].g, 5);
    }
  }

  // Карта 5: Волчье Ущелье
  function renderWolfGorgeLandscape(ctx, map, w, h, tile, seed) {
    // Скальные слои у верхнего и нижнего края ущелья
    const rockCount = Math.max(14, Math.round((w - tile * 2) / 76));
    for (const side of [0, 1]) {
      const baseY = side === 0 ? tile : h - tile;
      const dir = side === 0 ? 1 : -1;
      for (let i = 0; i < rockCount; i++) {
        const sx = tile + (i / Math.max(1, rockCount - 1)) * (w - tile * 2);
        const sy = baseY + dir * (10 + seededRand(seed + i * 17 + side * 99) * 34);
        ctx.fillStyle = side === 0 ? 'rgba(30, 33, 38, 0.62)' : 'rgba(26, 29, 34, 0.62)';
        traceOrganicBlob(ctx, sx, sy, 48 + seededRand(seed + i * 23) * 28, 22 + seededRand(seed + i * 31) * 18, seed + i * 7 + side * 50, 7, 0.28);
        ctx.fill();
      }
    }

    // Каменистая лесная дорога по горизонтальному центру
    ctx.save();
    ctx.lineCap = 'round';
    const traceRoad = () => {
      ctx.beginPath();
      ctx.moveTo(tile * 0.7, h * 0.52);
      ctx.bezierCurveTo(w * 0.3, h * 0.44, w * 0.7, h * 0.58, w - tile * 0.7, h * 0.5);
    };
    ctx.strokeStyle = 'rgba(34, 34, 36, 0.6)';
    ctx.lineWidth = 96;
    traceRoad();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(66, 65, 62, 0.46)';
    ctx.lineWidth = 64;
    traceRoad();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(86, 82, 74, 0.24)';
    ctx.lineWidth = 28;
    traceRoad();
    ctx.stroke();
    ctx.restore();

    // Глубокие трещины в скальной породе
    for (let i = 0; i < 18; i++) {
      const cx = tile * 1.4 + seededRand(seed + i * 41) * (w - tile * 2.8);
      const cy = tile * 1.3 + seededRand(seed + i * 47) * (h - tile * 2.6);
      drawCrack(ctx, cx, cy, seededRand(seed + i * 53) * TAU, 34 + seededRand(seed + i * 59) * 38, seed + i * 13, 'rgba(10, 12, 16, 0.62)', 1.7);
    }

    // Россыпь гальки вдоль дороги и у скал
    for (let i = 0; i < 24; i++) {
      const px = tile * 1.4 + seededRand(seed + i * 67) * (w - tile * 2.8);
      const py = tile * 1.4 + seededRand(seed + i * 71) * (h - tile * 2.8);
      drawPebbles(ctx, px, py, seed + i * 19, 5, '#595d62', '#7d8288');
    }

    // Сухие корни и сосновые иголки
    for (let i = 0; i < 6; i++) {
      const top = i % 2 === 0;
      const rx = tile * 2.5 + i * ((w - tile * 5) / 5);
      drawRootTendril(ctx, rx, top ? tile : h - tile, top ? Math.PI * 0.5 : -Math.PI * 0.5, 58, 5.5, seed + i * 31, '#3b2e23');
    }

    // Сосновые иглы
    ctx.strokeStyle = 'rgba(112, 78, 44, 0.48)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 55; i++) {
      const nx = tile * 1.2 + seededRand(seed + i * 83) * (w - tile * 2.4);
      const ny = tile * 1.2 + seededRand(seed + i * 89) * (h - tile * 2.4);
      const a = seededRand(seed + i * 97) * TAU;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx + Math.cos(a) * 6, ny + Math.sin(a) * 6);
      ctx.stroke();
    }
  }

  // Карта 6: Священная Поляна
  function renderSacredMeadowLandscape(ctx, map, w, h, tile, seed) {
    const cx = w * 0.5;
    const cy = h * 0.5;

    // Богатые изумрудные поляны и мягкий золотой свет
    for (let i = 0; i < 28; i++) {
      const mx = tile + seededRand(seed + i * 19) * (w - tile * 2);
      const my = tile + seededRand(seed + i * 29) * (h - tile * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 102, 48, 0.32)' : 'rgba(84, 134, 62, 0.22)';
      traceOrganicBlob(ctx, mx, my, 34 + seededRand(seed + i * 37) * 48, 26 + seededRand(seed + i * 41) * 36, seed + i * 13, 9, 0.24);
      ctx.fill();
    }

    // 4 выложенные камнем тропинки к центру
    const drawStonePath = (x1, y1, x2, y2, sBase) => {
      const steps = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 26);
      for (let i = 0; i <= steps; i++) {
        const t = i / Math.max(1, steps);
        const px = x1 + (x2 - x1) * t + (seededRand(sBase + i * 11) - 0.5) * 6;
        const py = y1 + (y2 - y1) * t + (seededRand(sBase + i * 17) - 0.5) * 6;
        const rx = 11 + seededRand(sBase + i * 23) * 7;
        const ry = 9 + seededRand(sBase + i * 29) * 6;
        ctx.fillStyle = 'rgba(14, 24, 14, 0.35)';
        ctx.beginPath();
        ctx.ellipse(px + 1.5, py + 2, rx, ry, 0.2, 0, TAU);
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? '#5c665d' : '#6a7468';
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, seededRand(sBase + i * 31) * Math.PI, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(22, 34, 22, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };
    const calR = Math.round(Math.min(w, h) * 0.175);
    drawStonePath(cx, h - tile * 1.1, cx, cy + calR - 6, seed + 301);
    drawStonePath(cx, tile * 1.1, cx, cy - calR + 6, seed + 302);
    drawStonePath(tile * 1.2, cy, cx - calR + 6, cy, seed + 303);
    drawStonePath(w - tile * 1.2, cy, cx + calR - 6, cy, seed + 304);

    // Древний каменный круг-календарь в центре
    drawSoftGlow(ctx, cx, cy, calR * 1.45, 'rgba(248, 224, 128, 0.16)', 'rgba(182, 206, 114, 0.06)', 'rgba(0,0,0,0)');

    // Внешнее каменное кольцо
    ctx.fillStyle = '#4e594f';
    ctx.beginPath();
    ctx.arc(cx, cy, calR, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#1b261c';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Внутренний изумрудный газон с золотым солнцем
    ctx.fillStyle = '#2d482e';
    ctx.beginPath();
    ctx.arc(cx, cy, calR * 0.78, 0, TAU);
    ctx.fill();

    // 12 делений календаря и золотые руны
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.strokeStyle = 'rgba(22, 34, 24, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * calR * 0.78, cy + Math.sin(a) * calR * 0.78);
      ctx.lineTo(cx + Math.cos(a) * calR, cy + Math.sin(a) * calR);
      ctx.stroke();

      const midA = a + TAU / 24;
      const rx = cx + Math.cos(midA) * calR * 0.89;
      const ry = cy + Math.sin(midA) * calR * 0.89;
      ctx.fillStyle = 'rgba(248, 222, 122, 0.62)';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.4, 0, TAU);
      ctx.fill();
    }

    // Внутренний золотой рунный обод и солнечный знак
    ctx.strokeStyle = 'rgba(242, 214, 116, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, calR * 0.52, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(246, 224, 136, 0.34)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
      ctx.lineTo(cx + Math.cos(a) * calR * 0.48, cy + Math.sin(a) * calR * 0.48);
      ctx.stroke();
    }
    drawSoftGlow(ctx, cx, cy, 32, 'rgba(255, 240, 168, 0.32)', null, 'rgba(0,0,0,0)');

    // Папоротники, трава, белые и золотые лепестки
    for (let i = 0; i < 16; i++) {
      const fx = tile * 1.4 + seededRand(seed + i * 43) * (w - tile * 2.8);
      const fy = tile * 1.4 + seededRand(seed + i * 53) * (h - tile * 2.8);
      if (Math.hypot(fx - cx, fy - cy) < calR + 24) continue;
      drawFern(ctx, fx, fy, seed + i * 9, 0.85, '#224c28', '#488242');
    }

    for (let i = 0; i < 70; i++) {
      const px = tile * 1.2 + seededRand(seed + i * 71) * (w - tile * 2.4);
      const py = tile * 1.2 + seededRand(seed + i * 79) * (h - tile * 2.4);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(seededRand(seed + i * 83) * TAU);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 232, 132, 0.78)' : 'rgba(245, 250, 238, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2, 1.8, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  // ============================================================================
  // 2. КОСТРЫ / КРИСТАЛЛЫ / АЛТАРИ (map.braziers)
  // ============================================================================

  function drawBrazierBase(ctx, br, map) {
    const x = br.x;
    const y = br.y;
    const kind = br.kind || 'campfire';
    const th = map.theme || {};
    const glowInner = th.brazierGlowInner || '246, 174, 78';

    ctx.save();
    ctx.translate(x, y);

    if (kind === 'campfire') {
      // Тёплое пятно света и сажи на земле
      drawSoftGlow(ctx, 0, 0, 44, `rgba(${glowInner}, 0.22)`, `rgba(${glowInner}, 0.07)`, 'rgba(0,0,0,0)');
      ctx.fillStyle = 'rgba(14, 10, 8, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, TAU);
      ctx.fill();

      // Каменная обкладка кострища (8 камней)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const sx = Math.cos(a) * 14.5;
        const sy = Math.sin(a) * 14.5;
        ctx.fillStyle = i % 2 === 0 ? '#5a5854' : '#464542';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 4.8, 3.6, a, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#1b1a18';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Перекрещённые поленья
      ctx.strokeStyle = '#3d2414';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, -6);
      ctx.lineTo(9, 6);
      ctx.moveTo(9, -6);
      ctx.lineTo(-9, 6);
      ctx.stroke();

      // Тлеющие угли в центре
      drawSoftGlow(ctx, 0, 0, 10, 'rgba(255, 130, 38, 0.85)', 'rgba(204, 48, 16, 0.45)', 'rgba(0,0,0,0)');
    } else if (kind === 'crystal') {
      // Кристаллическое основание с рунами
      drawSoftGlow(ctx, 0, 0, 48, `rgba(${glowInner}, 0.26)`, `rgba(${glowInner}, 0.08)`, 'rgba(0,0,0,0)');

      ctx.fillStyle = 'rgba(8, 14, 12, 0.5)';
      ctx.beginPath();
      ctx.arc(1.5, 2, 16, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#323d3a';
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#151d1b';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Рунное кольцо
      ctx.strokeStyle = `rgba(${glowInner}, 0.55)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, TAU);
      ctx.stroke();

      // Грани кристалла
      ctx.fillStyle = `rgba(${glowInner}, 0.88)`;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, -1);
      ctx.lineTo(4, 8);
      ctx.lineTo(-5, 7);
      ctx.lineTo(-7, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(3, -1);
      ctx.lineTo(-3, 2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Алтарный постамент ('altar')
      drawSoftGlow(ctx, 0, 0, 52, `rgba(${glowInner}, 0.25)`, `rgba(${glowInner}, 0.08)`, 'rgba(0,0,0,0)');
      ctx.fillStyle = 'rgba(8, 12, 10, 0.52)';
      ctx.beginPath();
      ctx.arc(2, 3, 18, 0, TAU);
      ctx.fill();

      // Восьмиугольный каменный постамент
      ctx.fillStyle = '#48524c';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + Math.PI / 8;
        const px = Math.cos(a) * 16;
        const py = Math.sin(a) * 16;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#19201c';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Сияющая чаша в центре
      ctx.fillStyle = `rgba(${glowInner}, 0.72)`;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 240, 0.8)';
      ctx.beginPath();
      ctx.arc(-1.5, -1.5, 3, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // ============================================================================
  // 3. ЖИВОЙ ПЕРИМЕТР-ГРАНИЦА (ЧАЩА / ЧАСТОКОЛ / УТЁСЫ / РУИНЫ / БОЛОТО)
  // ============================================================================

  function drawPerimeterShadow(ctx, w, h, tile) {
    const depth = 32;
    const drawEdge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(4, 8, 6, 0.52)');
      g.addColorStop(1, 'rgba(4, 8, 6, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx, ry, rw, rh);
    };
    drawEdge(0, tile, 0, tile + depth, tile, tile, w - tile * 2, depth);
    drawEdge(0, h - tile, 0, h - tile - depth, tile, h - tile - depth, w - tile * 2, depth);
    drawEdge(tile, 0, tile + depth, 0, tile, tile, depth, h - tile * 2);
    drawEdge(w - tile, 0, w - tile - depth, 0, w - tile - depth, tile, depth, h - tile * 2);
  }

  function drawPerimeterWall(ctx, map, w, h, tile, seed) {
    const id = map.id;
    const th = map.theme || {};

    // Базовая тёмная подложка под периметром (4 полосы шириной TILE)
    ctx.fillStyle = th.wallBorder || '#0a120c';
    ctx.fillRect(0, 0, w, tile);
    ctx.fillRect(0, h - tile, w, tile);
    ctx.fillRect(0, tile, tile, h - tile * 2);
    ctx.fillRect(w - tile, tile, tile, h - tile * 2);

    // Глубокая падающая тень на край поляны
    drawPerimeterShadow(ctx, w, h, tile);

    // Собираем опорные точки по всему периметру
    const step = id === 'forest_goblin_camp' ? 18 : 30;
    const edgePoints = [];
    for (let x = 10; x < w; x += step) {
      edgePoints.push({ x, y: tile * 0.45, side: 'top' });
      edgePoints.push({ x, y: h - tile * 0.45, side: 'bottom' });
    }
    for (let y = tile + 12; y < h - tile; y += step) {
      edgePoints.push({ x: tile * 0.45, y, side: 'left' });
      edgePoints.push({ x: w - tile * 0.45, y, side: 'right' });
    }

    if (id === 'forest_goblin_camp') {
      // ДЕРЕВЯННЫЙ ЧАСТОКОЛ ИЗ ЗАОСТРЁННЫХ КОЛЬЕВ + ЧЕРЕПА
      // Связующие горизонтальные/вертикальные балки
      ctx.fillStyle = '#3b2515';
      ctx.fillRect(0, tile * 0.68, w, 7);
      ctx.fillRect(0, h - tile * 0.82, w, 7);
      ctx.fillRect(tile * 0.68, 0, 7, h);
      ctx.fillRect(w - tile * 0.82, 0, 7, h);

      for (let i = 0; i < edgePoints.length; i++) {
        const p = edgePoints[i];
        const r = 8 + seededRand(seed + i * 13) * 3.5;
        const jx = (seededRand(seed + i * 17) - 0.5) * 4;
        const jy = (seededRand(seed + i * 23) - 0.5) * 4;
        const px = p.x + jx;
        const py = p.y + jy;

        // Тень кола
        ctx.fillStyle = 'rgba(8, 5, 3, 0.55)';
        ctx.beginPath();
        ctx.arc(px + 2, py + 3, r + 1, 0, TAU);
        ctx.fill();

        // Бревно-кол (вид сверху)
        ctx.fillStyle = i % 2 === 0 ? '#573922' : '#4a2f1b';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#1b1008';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Заострённый светлый срез сверху
        ctx.fillStyle = '#8b6642';
        ctx.beginPath();
        ctx.arc(px - 1, py - 1, r * 0.56, 0, TAU);
        ctx.fill();

        // Редкий череп на коле
        if (i % 9 === 3) {
          ctx.fillStyle = '#dfd5be';
          ctx.beginPath();
          ctx.arc(px, py, 5.2, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#1d1410';
          ctx.fillRect(px - 2.6, py - 1, 1.8, 1.8);
          ctx.fillRect(px + 0.8, py - 1, 1.8, 1.8);
        }
      }
      return;
    }

    if (id === 'forest_wolf_gorge') {
      // СКАЛИСТЫЕ УТЁСЫ И ВАЛУНЫ ПО ПЕРИМЕТРУ
      for (let i = 0; i < edgePoints.length; i++) {
        const p = edgePoints[i];
        const rx = 22 + seededRand(seed + i * 19) * 12;
        const ry = 18 + seededRand(seed + i * 29) * 10;
        const px = p.x + (seededRand(seed + i * 11) - 0.5) * 8;
        const py = p.y + (seededRand(seed + i * 13) - 0.5) * 8;

        ctx.fillStyle = '#25292e';
        traceOrganicBlob(ctx, px, py, rx, ry, seed + i * 31, 7, 0.24);
        ctx.fill();
        ctx.strokeStyle = '#101216';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Светлая верхняя грань скалы
        ctx.fillStyle = '#3b4047';
        traceOrganicBlob(ctx, px - 4, py - 4, rx * 0.62, ry * 0.58, seed + i * 37, 6, 0.22);
        ctx.fill();

        // Редкая тёмная сосна на утёсе
        if (i % 5 === 1) {
          ctx.fillStyle = '#15291d';
          traceOrganicBlob(ctx, px + 3, py - 2, 14, 14, seed + i * 43, 8, 0.28);
          ctx.fill();
          ctx.fillStyle = '#213f2b';
          traceOrganicBlob(ctx, px + 1, py - 4, 9, 9, seed + i * 47, 7, 0.25);
          ctx.fill();
        }
      }
      return;
    }

    // ЖИВАЯ ЛЕСНАЯ ЧАЩА (Опушка, Руины, Топь, Священная Поляна)
    const palette =
      id === 'forest_swamp'
        ? { c1: '#0e1f18', c2: '#183327', c3: '#244a35', hi: '#376847' }
        : id === 'forest_sacred_meadow'
          ? { c1: '#122916', c2: '#1f4725', c3: '#316a36', hi: '#54964c' }
          : id === 'forest_druid_ruins'
            ? { c1: '#12201b', c2: '#1d362c', c3: '#2a503f', hi: '#41765d' }
            : { c1: '#0f2114', c2: '#1a3820', c3: '#28522d', hi: '#3f7640' };

    // В руинах сначала кладём разрушенную каменную ограду под кроны
    if (id === 'forest_druid_ruins') {
      ctx.fillStyle = '#2c3531';
      ctx.fillRect(0, tile * 0.55, w, 14);
      ctx.fillRect(0, h - tile * 0.85, w, 14);
      ctx.fillRect(tile * 0.55, 0, 14, h);
      ctx.fillRect(w - tile * 0.85, 0, 14, h);
    }

    // 1-й слой: глубокие тёмные кроны
    for (let i = 0; i < edgePoints.length; i++) {
      const p = edgePoints[i];
      const rad = 24 + seededRand(seed + i * 13) * 12;
      const px = p.x + (seededRand(seed + i * 17) - 0.5) * 10;
      const py = p.y + (seededRand(seed + i * 19) - 0.5) * 10;
      ctx.fillStyle = palette.c1;
      traceOrganicBlob(ctx, px, py, rad, rad * 0.92, seed + i * 7, 8, 0.25);
      ctx.fill();
    }

    // 2-й слой: средний ярус листвы
    for (let i = 0; i < edgePoints.length; i++) {
      const p = edgePoints[i];
      const rad = 18 + seededRand(seed + i * 23) * 10;
      const px = p.x + (seededRand(seed + i * 29) - 0.5) * 12;
      const py = p.y + (seededRand(seed + i * 31) - 0.5) * 12;
      ctx.fillStyle = i % 2 === 0 ? palette.c2 : palette.c3;
      traceOrganicBlob(ctx, px - 2, py - 2, rad, rad * 0.88, seed + i * 11, 8, 0.24);
      ctx.fill();
    }

    // 3-й слой: освещённые верхушки и лесные акценты
    for (let i = 0; i < edgePoints.length; i += 2) {
      const p = edgePoints[i];
      const rad = 10 + seededRand(seed + i * 37) * 7;
      const px = p.x - 4 + (seededRand(seed + i * 41) - 0.5) * 8;
      const py = p.y - 4 + (seededRand(seed + i * 43) - 0.5) * 8;
      ctx.fillStyle = palette.hi;
      ctx.globalAlpha = 0.65;
      traceOrganicBlob(ctx, px, py, rad, rad * 0.85, seed + i * 19, 7, 0.22);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Золотые блики на Священной Поляне или грибы на Топи
      if (id === 'forest_sacred_meadow' && i % 6 === 0) {
        ctx.fillStyle = 'rgba(255, 228, 128, 0.45)';
        ctx.beginPath();
        ctx.arc(px + 2, py + 1, 2.2, 0, TAU);
        ctx.fill();
      } else if (id === 'forest_swamp' && i % 8 === 0) {
        drawMushroomCluster(ctx, px, py + 8, seed + i * 51, '#54f0c2', 'rgba(72, 238, 192, 0.22)', 3);
      }
    }
  }

  // ============================================================================
  // 4. ДЕТАЛИЗИРОВАННЫЕ ПРЕПЯТСТВИЯ (tree, boulder, menhir, totem, stump, obelisk)
  // ============================================================================

  function drawSingleTree(ctx, cx, cy, rad, seed, mapId) {
    // Падающая тень
    ctx.fillStyle = 'rgba(5, 10, 7, 0.44)';
    ctx.beginPath();
    ctx.ellipse(cx + 6, cy + rad * 0.34, rad * 1.12, rad * 0.82, 0.15, 0, TAU);
    ctx.fill();

    // Выступающие корни-лапы у подножия
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + seededRand(seed + i * 7) * 0.5;
      drawRootTendril(ctx, cx + Math.cos(a) * rad * 0.25, cy + Math.sin(a) * rad * 0.25, a, rad * 0.72, 4.2, seed + i * 13, '#3b2818');
    }

    // Мощный ствол
    ctx.fillStyle = '#3a2617';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, rad * 0.36, 0, TAU);
    ctx.fill();

    const cols =
      mapId === 'forest_swamp'
        ? ['#10241b', '#1b3b2c', '#29563d', '#3e7552']
        : mapId === 'forest_sacred_meadow'
          ? ['#16341a', '#245429', '#397a3c', '#63a858']
          : mapId === 'forest_wolf_gorge'
            ? ['#12261c', '#1c3b2a', '#28523a', '#3d7050']
            : ['#122918', '#1f4526', '#2f6435', '#4c8a4a'];

    // 4 яруса объёмной топ-даун кроны
    const layers = [
      { ox: 1, oy: 0, s: 1.04, col: cols[0], l: 10 },
      { ox: -1, oy: -3, s: 0.88, col: cols[1], l: 9 },
      { ox: -3, oy: -6, s: 0.68, col: cols[2], l: 8 },
      { ox: -5, oy: -9, s: 0.44, col: cols[3], l: 7 }
    ];
    for (let i = 0; i < layers.length; i++) {
      const L = layers[i];
      ctx.fillStyle = L.col;
      traceOrganicBlob(ctx, cx + L.ox, cy + L.oy, rad * L.s, rad * L.s * 0.94, seed + i * 29, L.l, 0.2);
      ctx.fill();
      if (i === 0) {
        ctx.strokeStyle = 'rgba(6, 12, 8, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // Мелкие светлые листовые блики на верхушке
    ctx.fillStyle = mapId === 'forest_sacred_meadow' ? 'rgba(248, 232, 138, 0.45)' : 'rgba(154, 212, 132, 0.35)';
    for (let i = 0; i < 6; i++) {
      const a = seededRand(seed + i * 19) * TAU;
      const d = seededRand(seed + i * 23) * rad * 0.45;
      ctx.beginPath();
      ctx.arc(cx - 4 + Math.cos(a) * d, cy - 6 + Math.sin(a) * d, 2.2 + (i % 2), 0, TAU);
      ctx.fill();
    }
  }

  function drawForestPillar(ctx, b, tile, map, seedBase) {
    const x = b.c * tile;
    const y = b.r * tile;
    const w = (b.w || 1) * tile;
    const h = (b.h || 1) * tile;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const vk = b.visualKind || b.style || 'tree';
    const seed = seedBase + b.c * 97 + b.r * 53;

    if (vk === 'tree') {
      // Если дерево вытянуто (1×2 или 2×1), рисуем сдвоенное вековое дерево
      if (b.h > 1) {
        drawSingleTree(ctx, cx, y + tile * 0.52, tile * 0.52, seed + 1, map.id);
        drawSingleTree(ctx, cx, y + h - tile * 0.52, tile * 0.5, seed + 9, map.id);
      } else if (b.w > 1) {
        drawSingleTree(ctx, x + tile * 0.52, cy, tile * 0.52, seed + 1, map.id);
        drawSingleTree(ctx, x + w - tile * 0.52, cy, tile * 0.5, seed + 9, map.id);
      } else {
        drawSingleTree(ctx, cx, cy, tile * 0.54, seed, map.id);
      }
      return;
    }

    // Общая контактная тень для каменных/деревянных препятствий
    ctx.fillStyle = 'rgba(5, 9, 7, 0.46)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + h * 0.24, w * 0.5, h * 0.36, 0, 0, TAU);
    ctx.fill();

    if (vk === 'boulder') {
      // Гранёный мшистый валун
      const pts = [];
      const sides = 8;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * TAU + 0.18;
        const j = 0.84 + seededRand(seed + i * 13) * 0.24;
        pts.push({
          x: cx + Math.cos(a) * w * 0.46 * j,
          y: cy + Math.sin(a) * h * 0.44 * j
        });
      }

      // Основное тело
      ctx.fillStyle = '#474d4d';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fill();

      // Теневая нижняя грань
      ctx.fillStyle = 'rgba(18, 22, 24, 0.45)';
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.35, cy + h * 0.05);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.lineTo(cx, cy + h * 0.02);
      ctx.closePath();
      ctx.fill();

      // Светлая верхняя грань
      ctx.fillStyle = '#687070';
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.12, cy - h * 0.08);
      ctx.lineTo(pts[5].x, pts[5].y);
      ctx.lineTo(pts[6].x, pts[6].y);
      ctx.lineTo(pts[7].x, pts[7].y);
      ctx.closePath();
      ctx.fill();

      // Обводка
      ctx.strokeStyle = '#181c1d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.stroke();

      // Трещина и мох
      drawCrack(ctx, cx - 2, cy - 2, 0.5, Math.min(w, h) * 0.36, seed + 55, 'rgba(18, 22, 22, 0.65)', 1.3);
      ctx.fillStyle = 'rgba(58, 108, 52, 0.62)';
      traceOrganicBlob(ctx, cx - w * 0.16, cy - h * 0.12, w * 0.22, h * 0.17, seed + 77, 7, 0.25);
      ctx.fill();
      return;
    }

    if (vk === 'menhir') {
      // Древний каменный менгир со светящейся руной и корнями
      const isGold = map.id === 'forest_sacred_meadow';
      const runeRgb = isGold ? '248, 222, 118' : '116, 238, 188';
      drawSoftGlow(ctx, cx, cy, Math.max(w, h) * 0.72, `rgba(${runeRgb}, 0.18)`, null, 'rgba(0,0,0,0)');

      // Корни у подножия
      drawRootTendril(ctx, cx - 8, cy + 12, 2.3, 20, 3.2, seed + 3, '#322417');
      drawRootTendril(ctx, cx + 10, cy + 10, 0.7, 18, 3.0, seed + 7, '#322417');

      // Каменный монолит (чуть сужающийся многоугольник)
      ctx.fillStyle = '#4a5350';
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 7);
      ctx.lineTo(x + w - 9, y + 6);
      ctx.lineTo(x + w - 5, y + h - 8);
      ctx.lineTo(x + 6, y + h - 6);
      ctx.closePath();
      ctx.fill();

      // Верхняя светлая фаска
      ctx.fillStyle = '#66726e';
      ctx.beginPath();
      ctx.moveTo(x + 11, y + 9);
      ctx.lineTo(x + w - 11, y + 8);
      ctx.lineTo(x + w - 13, y + h * 0.42);
      ctx.lineTo(x + 12, y + h * 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#19201e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 7);
      ctx.lineTo(x + w - 9, y + 6);
      ctx.lineTo(x + w - 5, y + h - 8);
      ctx.lineTo(x + 6, y + h - 6);
      ctx.closePath();
      ctx.stroke();

      // Мох на боку
      ctx.fillStyle = 'rgba(54, 106, 62, 0.56)';
      traceOrganicBlob(ctx, x + 12, y + h - 13, 9, 6, seed + 19, 6, 0.24);
      ctx.fill();

      // Вырезанная светящаяся руна друидов
      ctx.strokeStyle = `rgba(${runeRgb}, 0.92)`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, y + 12);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx, y + h - 12);
      ctx.lineTo(cx - 8, cy);
      ctx.closePath();
      ctx.moveTo(cx, y + 15);
      ctx.lineTo(cx, y + h - 15);
      ctx.stroke();
      return;
    }

    if (vk === 'obelisk') {
      // Резной лесной обелиск (поддерживает 1×1 и 2×1)
      const runeRgb = '120, 240, 192';
      drawSoftGlow(ctx, cx, cy, Math.max(w, h) * 0.62, `rgba(${runeRgb}, 0.2)`, null, 'rgba(0,0,0,0)');

      // Ступенчатый постамент
      ctx.fillStyle = '#38403d';
      ctx.fillRect(x + 4, y + 5, w - 8, h - 10);
      ctx.strokeStyle = '#151a18';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 5, w - 8, h - 10);

      // Верхняя грань обелиска
      ctx.fillStyle = '#535f5b';
      ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
      ctx.strokeStyle = '#202825';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);

      // Рунные линии и кристалл-навершие
      ctx.strokeStyle = `rgba(${runeRgb}, 0.85)`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + 15, cy);
      ctx.lineTo(x + w - 15, cy);
      ctx.stroke();

      ctx.fillStyle = `rgba(${runeRgb}, 0.9)`;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9);
      ctx.lineTo(cx + 9, cy);
      ctx.lineTo(cx, cy + 9);
      ctx.lineTo(cx - 9, cy);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (vk === 'totem') {
      // Гоблинский деревянный тотем с черепом, перьями и боевой раскраской
      // Каменная обкладка у подножия
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        ctx.fillStyle = '#4f4a44';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 16, cy + Math.sin(a) * 14, 5, 0, TAU);
        ctx.fill();
      }

      // Перекладина с перьями
      ctx.strokeStyle = '#4e311d';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 19, cy - 2);
      ctx.lineTo(cx + 19, cy + 2);
      ctx.stroke();

      // Перья на концах перекладины
      ctx.fillStyle = '#c44628';
      ctx.beginPath();
      ctx.ellipse(cx - 19, cy + 5, 3, 7, 0.3, 0, TAU);
      ctx.ellipse(cx + 19, cy + 8, 3, 7, -0.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#e8b648';
      ctx.beginPath();
      ctx.ellipse(cx - 15, cy + 6, 2.4, 5.5, 0.15, 0, TAU);
      ctx.ellipse(cx + 15, cy + 8, 2.4, 5.5, -0.15, 0, TAU);
      ctx.fill();

      // Резной деревянный столб
      ctx.fillStyle = '#5a3820';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#1e1108';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Боевая красная раскраска
      ctx.strokeStyle = '#b83422';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 10.5, -0.8, 0.8);
      ctx.stroke();

      // Белый череп на вершине тотема
      ctx.fillStyle = '#e5dcc5';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, 8.5, 7.5, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#261b14';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Глазницы
      ctx.fillStyle = '#1e120e';
      ctx.beginPath();
      ctx.arc(cx - 3, cy - 1, 2.1, 0, TAU);
      ctx.arc(cx + 3, cy - 1, 2.1, 0, TAU);
      ctx.fill();
      return;
    }

    // Старый спиленный пень ('stump') с корнями, годичными кольцами, мхом и грибами
    const rad = Math.min(w, h) * 0.4;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      drawRootTendril(ctx, cx + Math.cos(a) * rad * 0.5, cy + Math.sin(a) * rad * 0.5, a, rad * 0.72, 4.5, seed + i * 11, '#3d2817');
    }

    // Ребристая кора
    ctx.fillStyle = '#47301d';
    traceOrganicBlob(ctx, cx, cy, rad, rad * 0.96, seed + 5, 10, 0.12);
    ctx.fill();
    ctx.strokeStyle = '#1d120a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Светлый спил
    ctx.fillStyle = '#8b6844';
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.74, 0, TAU);
    ctx.fill();

    // Годичные кольца
    ctx.strokeStyle = 'rgba(66, 42, 22, 0.55)';
    ctx.lineWidth = 1.1;
    for (const frac of [0.56, 0.38, 0.2]) {
      ctx.beginPath();
      ctx.arc(cx, cy, rad * frac, 0, TAU);
      ctx.stroke();
    }

    // Радиальная трещина в древесине
    ctx.strokeStyle = '#2d1c0f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + rad * 0.65, cy + rad * 0.24);
    ctx.stroke();

    // Мох и маленькие грибы сбоку
    ctx.fillStyle = 'rgba(64, 114, 48, 0.72)';
    traceOrganicBlob(ctx, cx - rad * 0.55, cy - rad * 0.42, rad * 0.38, rad * 0.28, seed + 21, 6, 0.22);
    ctx.fill();
    drawMushroomCluster(ctx, cx - rad * 0.65, cy + rad * 0.45, seed + 33, '#d9b57c', null, 3);
  }

  // ============================================================================
  // ГЛАВНЫЙ МЕТОД 1: renderMap(ctx, map)
  // ============================================================================

  function renderMap(ctx, map) {
    if (!ctx || !map) return;
    const tile = map.tile || 48;
    const cols = map.cols || 20;
    const rows = map.rows || 14;
    const w = map.worldW || cols * tile;
    const h = map.worldH || rows * tile;
    const th = map.theme || {};
    const fr = typeof th.floorR === 'number' ? th.floorR : 34;
    const fg = typeof th.floorG === 'number' ? th.floorG : 48;
    const fb = typeof th.floorB === 'number' ? th.floorB : 34;
    const seed = mapSeed(map);

    ctx.save();

    // 1. Базовая органическая почва
    renderBaseGround(ctx, w, h, fr, fg, fb, seed);

    // 2. Уникальный ландшафт для каждой из 6 карт
    if (map.id === 'forest_glade') {
      renderGladeLandscape(ctx, map, w, h, tile, seed);
    } else if (map.id === 'forest_goblin_camp') {
      renderGoblinCampLandscape(ctx, map, w, h, tile, seed);
    } else if (map.id === 'forest_druid_ruins') {
      renderDruidRuinsLandscape(ctx, map, w, h, tile, seed);
    } else if (map.id === 'forest_swamp') {
      renderSwampLandscape(ctx, map, w, h, tile, seed);
    } else if (map.id === 'forest_wolf_gorge') {
      renderWolfGorgeLandscape(ctx, map, w, h, tile, seed);
    } else if (map.id === 'forest_sacred_meadow') {
      renderSacredMeadowLandscape(ctx, map, w, h, tile, seed);
    } else {
      renderGladeLandscape(ctx, map, w, h, tile, seed);
    }

    // 3. Основания костров / кристаллов / алтарей
    const braziers = map.braziers || [];
    for (const br of braziers) {
      drawBrazierBase(ctx, br, map);
    }

    // 4. Живой периметр-граница и падающая тень
    drawPerimeterWall(ctx, map, w, h, tile, seed + 700);

    // 5. Препятствия (деревья, валуны, менгиры, тотемы, пни, обелиски)
    const blocks = map.blocks || map.pillars || [];
    for (const b of blocks) {
      drawForestPillar(ctx, b, tile, map, seed + 1200);
    }

    ctx.restore();
  }

  // ============================================================================
  // ГЛАВНЫЙ МЕТОД 2: drawAmbient(ctx, map, gameTime)
  // Живая природа: покачивание веток, ветер, листья, светлячки/туман/искры, птицы
  // ============================================================================

  function drawAmbient(ctx, map, gameTime) {
    if (!ctx || !map) return;
    const t = Number.isFinite(gameTime) ? gameTime : 0;
    const tile = map.tile || 48;
    const w = map.worldW || (map.cols || 20) * tile;
    const h = map.worldH || (map.rows || 14) * tile;
    const id = map.id || 'forest_glade';
    const seed = mapSeed(map);

    ctx.save();

    // 1. Медленно плывущие облака болотного тумана (Туманная Топь) или горная дымка (Ущелье)
    if (id === 'forest_swamp') {
      for (let i = 0; i < 9; i++) {
        const speed = 10 + (i % 3) * 5;
        const fx = ((seededRand(seed + i * 17) * (w + 320) + t * speed) % (w + 320)) - 160;
        const fy = tile + seededRand(seed + i * 29) * (h - tile * 2) + Math.sin(t * 0.4 + i) * 16;
        const rad = 115 + (i % 3) * 38;
        drawSoftGlow(ctx, fx, fy, rad, 'rgba(130, 198, 162, 0.085)', 'rgba(84, 148, 118, 0.04)', 'rgba(0,0,0,0)');
      }
    } else if (id === 'forest_wolf_gorge') {
      for (let i = 0; i < 6; i++) {
        const fx = ((seededRand(seed + i * 23) * (w + 280) + t * (16 + i * 3)) % (w + 280)) - 140;
        const fy = (i % 2 === 0 ? tile * 1.6 : h - tile * 1.6) + Math.sin(t * 0.6 + i) * 10;
        drawSoftGlow(ctx, fx, fy, 105, 'rgba(166, 186, 204, 0.065)', null, 'rgba(0,0,0,0)');
      }
    }

    // 2. Лёгкое покачивание крайних декоративных веток по периметру от ветра
    if (id !== 'forest_goblin_camp' && id !== 'forest_wolf_gorge') {
      const branchCol = id === 'forest_swamp' ? '#1c3b2b' : id === 'forest_sacred_meadow' ? '#366f39' : '#26502b';
      const leafCol = id === 'forest_swamp' ? '#2c583e' : id === 'forest_sacred_meadow' ? '#5ea052' : '#3d7640';
      const branchCount = Math.max(12, Math.round((w + h) / 140));
      for (let i = 0; i < branchCount; i++) {
        const side = i % 4;
        const frac = 0.14 + seededRand(seed + i * 31) * 0.72;
        let bx = tile;
        let by = tile;
        let baseAng = 0;
        if (side === 0) {
          bx = frac * w;
          by = tile * 0.92;
          baseAng = Math.PI * 0.5;
        } else if (side === 1) {
          bx = frac * w;
          by = h - tile * 0.92;
          baseAng = -Math.PI * 0.5;
        } else if (side === 2) {
          bx = tile * 0.92;
          by = frac * h;
          baseAng = 0;
        } else {
          bx = w - tile * 0.92;
          by = frac * h;
          baseAng = Math.PI;
        }
        const sway = Math.sin(t * 1.9 + i * 1.3 + bx * 0.005) * 0.16;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(baseAng + sway);
        ctx.strokeStyle = branchCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(10, 3, 20, 0);
        ctx.stroke();

        ctx.fillStyle = leafCol;
        ctx.beginPath();
        ctx.ellipse(11, -4, 5.5, 2.7, -0.4, 0, TAU);
        ctx.ellipse(15, 4, 5, 2.5, 0.4, 0, TAU);
        ctx.ellipse(21, 0, 5.2, 2.6, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. Полупрозрачные порывы ветра (плавные кривые Безье)
    const windCount = id === 'forest_wolf_gorge' ? 4 : 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < windCount; i++) {
      const cycle = 6.5 + i * 1.8;
      const phase = ((t + i * 2.3) % cycle) / cycle;
      const alpha = Math.sin(phase * Math.PI) * (id === 'forest_wolf_gorge' ? 0.22 : 0.14);
      if (alpha <= 0.01) continue;
      const wx = -80 + phase * (w + 160);
      const wy = tile * 1.5 + seededRand(seed + i * 47 + Math.floor((t + i * 2.3) / cycle) * 7) * (h - tile * 3);
      const len = 85 + i * 22;
      ctx.strokeStyle = id === 'forest_sacred_meadow'
        ? `rgba(246, 238, 198, ${alpha.toFixed(3)})`
        : `rgba(205, 232, 218, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wx - len, wy + 12);
      ctx.bezierCurveTo(wx - len * 0.55, wy - 14, wx - len * 0.2, wy + 16, wx, wy - 4);
      ctx.stroke();
    }

    // 4. Опадающие кружащиеся листья / лепестки (15 штук)
    const leafColors =
      id === 'forest_sacred_meadow'
        ? ['#fff4b8', '#f6d668', '#f2f7ea']
        : id === 'forest_goblin_camp'
          ? ['#8a5832', '#b26834', '#584434']
          : id === 'forest_swamp'
            ? ['#3e6844', '#567a48', '#78683a']
            : id === 'forest_wolf_gorge'
              ? ['#7a684a', '#586258', '#987c52']
              : ['#568c48', '#b88234', '#7ca854', '#c99842'];

    const leafCount = 22;
    for (let i = 0; i < leafCount; i++) {
      const spdX = 22 + (i % 4) * 8;
      const spdY = 12 + (i % 3) * 6;
      const lx = ((seededRand(seed + i * 13) * w + t * spdX + Math.sin(t * 1.7 + i) * 22) % (w + 40)) - 20;
      const ly = ((seededRand(seed + i * 29) * h + t * spdY + Math.cos(t * 1.4 + i * 2) * 14) % (h + 40)) - 20;
      const rot = t * (1.8 + (i % 3) * 0.6) + i * 2.1;
      const flutter = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.4 + i));

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.52 + 0.25 * flutter;
      ctx.fillStyle = leafColors[i % leafColors.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 2.0 * flutter + 0.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // 5. Светлячки / болотные споры / искры костров
    if (id === 'forest_goblin_camp') {
      // Восходящие искры над кострами заставы
      const braziers = map.braziers || [];
      for (let b = 0; b < braziers.length; b++) {
        const br = braziers[b];
        for (let k = 0; k < 4; k++) {
          const cyc = (t * 0.9 + b * 0.7 + k * 0.25) % 1;
          const sx = br.x + Math.sin(t * 4.5 + k * 2.3 + b) * (6 + cyc * 14);
          const sy = br.y - cyc * 42;
          const a = (1 - cyc) * 0.85;
          ctx.fillStyle = k % 2 === 0 ? `rgba(255, 178, 66, ${a.toFixed(3)})` : `rgba(255, 234, 142, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.5 + (1 - cyc) * 1.3, 0, TAU);
          ctx.fill();
        }
      }
    } else {
      const fireflyCount = id === 'forest_swamp' ? 22 : 17;
      const glowRgba =
        id === 'forest_swamp'
          ? 'rgba(84, 244, 186, 0.26)'
          : id === 'forest_druid_ruins'
            ? 'rgba(110, 246, 198, 0.26)'
            : id === 'forest_sacred_meadow'
              ? 'rgba(255, 232, 128, 0.3)'
              : 'rgba(222, 248, 138, 0.26)';
      const coreColor =
        id === 'forest_swamp'
          ? '#a8ffe0'
          : id === 'forest_druid_ruins'
            ? '#c6ffea'
            : '#fff6b8';

      for (let i = 0; i < fireflyCount; i++) {
        const rx = seededRand(seed + i * 19 + 400);
        const ry = seededRand(seed + i * 37 + 400);
        const fx = tile + rx * (w - tile * 2) + Math.sin(t * (0.75 + (i % 3) * 0.22) + i * 2.1) * 22;
        const fy = tile + ry * (h - tile * 2) + Math.cos(t * (0.62 + (i % 4) * 0.18) + i * 1.7) * 16;
        const pulse = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.9));

        ctx.globalAlpha = pulse;
        drawSoftGlow(ctx, fx, fy, 9 + (i % 3) * 2, glowRgba, null, 'rgba(0,0,0,0)');
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8 + (i % 2) * 0.6, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 6. Пролетающие высоко над лесом птицы (2-3 силуэта с мягкой тенью и машущими крыльями)
    const birdCount = id === 'forest_goblin_camp' ? 2 : 3;
    for (let i = 0; i < birdCount; i++) {
      const period = 15 + i * 4.5;
      const localT = (t + i * 5.7) % period;
      const flyDur = 7.5;
      if (localT > flyDur) continue;

      const p = localT / flyDur;
      const fromLeft = i % 2 === 0;
      const startX = fromLeft ? -70 : w + 70;
      const endX = fromLeft ? w + 70 : -70;
      const startY = h * (0.18 + i * 0.28);
      const endY = h * (0.68 - i * 0.22);

      const bx = startX + (endX - startX) * p;
      const by = startY + (endY - startY) * p + Math.sin(p * Math.PI * 2 + i) * 18;
      const ang = Math.atan2(endY - startY, endX - startX);
      const flap = Math.sin(t * 7.8 + i * 2.4);
      const wingSpan = 13 + (i % 2) * 3;
      const wingSwept = flap * 6.5;

      // Мягкая тень на земле
      ctx.save();
      ctx.translate(bx + 26, by + 34);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(4, 8, 6, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, wingSpan * (0.65 + 0.2 * Math.abs(flap)), 0, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Силуэт птицы высоко над кронами
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(12, 16, 18, 0.56)';
      ctx.strokeStyle = 'rgba(12, 16, 18, 0.62)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      // Тело
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 2.2, 0, 0, TAU);
      ctx.fill();
      // Крылья
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.quadraticCurveTo(-3, -wingSpan * 0.55, -2 - wingSwept * 0.5, -wingSpan);
      ctx.moveTo(1, 0);
      ctx.quadraticCurveTo(-3, wingSpan * 0.55, -2 - wingSwept * 0.5, wingSpan);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // ============================================================================
  // ГЛАВНЫЙ МЕТОД 3: drawHazards(ctx, springs, barrels, gameTime)
  // Ловушки-пружины (замаскированы -> выстрелившая сломанная пружина) и бочки
  // ============================================================================

  function drawSpringTrap(ctx, s, gameTime) {
    const r = s.radius || 22;
    const ang = s.angle || 0;
    const seed = s.seed || 17;

    ctx.save();
    ctx.translate(s.x, s.y);

    if (!s.triggered) {
      // --- ЗАМАСКИРОВАНА ПОД ЛЕСНОЙ ДЕКОР ---
      ctx.rotate(ang);

      // Едва заметное тёмное углубление, сливающееся с почвой
      ctx.fillStyle = 'rgba(14, 18, 12, 0.42)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, TAU);
      ctx.fill();

      // Потемневшая металлическая пластина с патиной
      ctx.fillStyle = 'rgba(46, 48, 38, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, TAU);
      ctx.fill();

      // Едва заметный зубчатый шов-щель поперёк пластины
      ctx.strokeStyle = 'rgba(18, 20, 16, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, 0);
      ctx.lineTo(-r * 0.36, -2.2);
      ctx.lineTo(0, 2.2);
      ctx.lineTo(r * 0.36, -2.2);
      ctx.lineTo(r * 0.72, 0);
      ctx.stroke();

      // Тонкий металлический ободок и 4 крошечные заклёпки (подсказка для внимательных)
      ctx.strokeStyle = 'rgba(116, 120, 98, 0.44)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0, TAU);
      ctx.stroke();

      ctx.fillStyle = 'rgba(148, 140, 108, 0.58)';
      for (let i = 0; i < 4; i++) {
        const ra = (i / 4) * TAU + Math.PI * 0.25;
        ctx.beginPath();
        ctx.arc(Math.cos(ra) * r * 0.62, Math.sin(ra) * r * 0.62, 1.45, 0, TAU);
        ctx.fill();
      }

      // Маскировка: клочки мха и 3 пожухлых листа поверх пластины
      ctx.fillStyle = 'rgba(48, 80, 40, 0.56)';
      traceOrganicBlob(ctx, -r * 0.26, -r * 0.22, r * 0.42, r * 0.3, seed + 5, 6, 0.25);
      ctx.fill();

      const leafCols = ['#5c4726', '#72552b', '#435428'];
      for (let i = 0; i < 3; i++) {
        const la = seededRand(seed + i * 19) * TAU;
        const ld = r * (0.2 + seededRand(seed + i * 29) * 0.38);
        ctx.save();
        ctx.translate(Math.cos(la) * ld, Math.sin(la) * ld);
        ctx.rotate(la + 0.6);
        ctx.fillStyle = leafCols[i];
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2, 2.5, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // --- ВЫСТРЕЛИВШАЯ РАСКРЫТАЯ ПРУЖИНА (БЕЗОПАСНА) ---
      const pop = clamp(s.triggerAnim || 0, 0, 1);

      // Разрытая тёмная ямка-гнездо механизма
      ctx.fillStyle = 'rgba(12, 10, 8, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#3c3830';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Вывернутая набок металлическая крышка с шарниром
      ctx.save();
      ctx.translate(r * 0.85, -r * 0.25);
      ctx.rotate(ang + 0.75 - pop * 0.8);
      ctx.fillStyle = 'rgba(8, 8, 6, 0.42)';
      ctx.beginPath();
      ctx.ellipse(2, 3, r * 0.68, r * 0.46, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#4e4c42';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.66, r * 0.44, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#24221d';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Выстрелившая перекошенная стальная спиральная пружина
      const jitter = pop > 0.02 ? Math.sin(gameTime * 55) * pop * 3.5 : 0;
      const stretch = 1 + pop * 0.75;
      ctx.save();
      ctx.rotate(ang * 0.3 - 0.35);

      // Тень пружины
      ctx.strokeStyle = 'rgba(6, 6, 6, 0.45)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const traceCoil = (ox, oy) => {
        ctx.beginPath();
        ctx.moveTo(ox - 6, oy + 4);
        const coils = 5;
        for (let i = 0; i < coils; i++) {
          const cx1 = ox - 10 - i * 2.4 * stretch + jitter;
          const cy1 = oy + 2 - (i + 0.5) * 4.8 * stretch;
          const cx2 = ox + 10 - i * 1.4 * stretch - jitter;
          const cy2 = oy - (i + 1) * 4.8 * stretch;
          ctx.lineTo(cx1, cy1);
          ctx.lineTo(cx2, cy2);
        }
      };
      traceCoil(2.5, 3);
      ctx.stroke();

      // Стальной виток
      ctx.strokeStyle = '#8b9294';
      ctx.lineWidth = 2.6;
      traceCoil(0, 0);
      ctx.stroke();

      // Светлый металлический блик
      ctx.strokeStyle = '#cfd6d8';
      ctx.lineWidth = 1.0;
      traceCoil(-0.6, -0.6);
      ctx.stroke();

      // Оторванная нажимная шляпка на конце пружины
      ctx.fillStyle = '#686254';
      ctx.beginPath();
      ctx.ellipse(-7 * stretch + jitter, -24 * stretch, 7.5, 3.8, -0.3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#26221c';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      // Вспышка, пыль и разлёт листьев в первые мгновения срабатывания
      if (pop > 0.02) {
        const exp = 1 - pop;
        // Пылевое кольцо
        ctx.strokeStyle = `rgba(222, 198, 134, ${(pop * 0.7).toFixed(3)})`;
        ctx.lineWidth = 2.6 * pop + 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.8 + exp * 30, 0, TAU);
        ctx.stroke();

        // Облачко пыли
        drawSoftGlow(ctx, 0, -4 * exp, r * (0.9 + exp * 0.9), `rgba(196, 178, 134, ${(pop * 0.42).toFixed(3)})`, null, 'rgba(0,0,0,0)');

        // Разлетающиеся листья маскировки
        ctx.fillStyle = '#886634';
        ctx.globalAlpha = pop;
        for (let i = 0; i < 6; i++) {
          const la = (i / 6) * TAU + seededRand(seed + i * 7);
          const dist = 10 + exp * (26 + (i % 3) * 8);
          ctx.save();
          ctx.translate(Math.cos(la) * dist, Math.sin(la) * dist - exp * 10);
          ctx.rotate(la + exp * 4);
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();
  }

  function drawRollingBarrel(ctx, b, gameTime) {
    const dir = (b.dirX || 1) >= 0 ? 1 : -1;
    const r = b.radius || 18;

    ctx.save();
    if (b.state === 'warn') {
      // --- ПРЕДУПРЕЖДЕНИЕ У КРАЯ АРЕНЫ (1.2с) ---
      const pulse = 0.5 + 0.5 * Math.sin(gameTime * 18);
      const warnFrac = b.warnMax > 0 ? clamp(1 - (b.warnTimer || 0) / b.warnMax, 0, 1) : 0.5;
      const lineLen = 155 + warnFrac * 45;

      // Мягкая красная полоса-коридор у края
      const grad = ctx.createLinearGradient(b.x, b.y, b.x + dir * lineLen, b.y);
      grad.addColorStop(0, `rgba(238, 68, 32, ${(0.22 + pulse * 0.14).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(238, 68, 32, 0)');
      ctx.fillStyle = grad;
      const rx = dir > 0 ? b.x - 10 : b.x - lineLen + 10;
      ctx.fillRect(rx, b.y - r * 1.1, lineLen, r * 2.2);

      // Лёгкая пунктирная линия траектории
      ctx.strokeStyle = `rgba(255, 164, 72, ${(0.45 + pulse * 0.35).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 7]);
      ctx.lineDashOffset = -dir * gameTime * 55;
      ctx.beginPath();
      ctx.moveTo(b.x + dir * 24, b.y);
      ctx.lineTo(b.x + dir * lineLen, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Пульсирующий оранжево-красный треугольник/стрелка предупреждения
      const tx = b.x + dir * (16 + pulse * 6);
      const ty = b.y;
      const scale = 0.94 + pulse * 0.14;

      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(dir * scale, scale);

      // Ореол
      drawSoftGlow(ctx, 0, 0, 28, `rgba(255, 110, 42, ${(0.34 + pulse * 0.22).toFixed(3)})`, null, 'rgba(0,0,0,0)');

      // Стрелка-треугольник
      ctx.fillStyle = '#e84320';
      ctx.strokeStyle = '#ffd878';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, -14);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-12, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Тлеющая искра на кончике стрелки
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.arc(19, 0, 3.2 + pulse * 1.6, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else {
      // --- КАТЯЩАЯСЯ ВЗРЫВНАЯ ПОРОХОВАЯ БОЧКА ---
      ctx.translate(b.x, b.y);

      // След пыли позади бочки
      for (let i = 1; i <= 3; i++) {
        const wob = Math.sin(gameTime * 16 + i * 2.1) * 3;
        const alpha = (0.28 - i * 0.07);
        ctx.fillStyle = `rgba(176, 158, 126, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(-dir * (r * 0.8 + i * 9), r * 0.35 + wob, 5 + i * 2.2, 0, TAU);
        ctx.fill();
      }

      // Контактная тень под бочкой
      ctx.fillStyle = 'rgba(6, 6, 4, 0.46)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.62, r * 1.05, r * 0.48, 0, 0, TAU);
      ctx.fill();

      // Бочкообразный корпус (катится вдоль X -> ось вертикальна, клёпки перекатываются по b.rot)
      const bw = r * 0.96;
      const bh = r * 1.05;
      const traceBarrelBody = () => {
        ctx.beginPath();
        ctx.moveTo(-bw * 0.78, -bh);
        ctx.quadraticCurveTo(-bw * 1.12, 0, -bw * 0.78, bh);
        ctx.lineTo(bw * 0.78, bh);
        ctx.quadraticCurveTo(bw * 1.12, 0, bw * 0.78, -bh);
        ctx.closePath();
      };

      // Объёмный градиент дерева (слева направо)
      const woodGrad = ctx.createLinearGradient(-bw, 0, bw, 0);
      woodGrad.addColorStop(0, '#3e2010');
      woodGrad.addColorStop(0.32, '#7d4423');
      woodGrad.addColorStop(0.65, '#68361a');
      woodGrad.addColorStop(1, '#2f160a');

      ctx.save();
      traceBarrelBody();
      ctx.fillStyle = woodGrad;
      ctx.fill();
      ctx.clip();

      // Красная полоса опасности по центру корпуса
      ctx.fillStyle = 'rgba(218, 46, 26, 0.84)';
      ctx.fillRect(-bw * 1.2, -bh * 0.28, bw * 2.4, bh * 0.56);

      // Реально перекатывающиеся доски-клёпки по b.rot
      const rot = b.rot || 0;
      const staves = 6;
      ctx.strokeStyle = 'rgba(26, 12, 6, 0.68)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < staves; i++) {
        const a = rot + (i / staves) * TAU;
        if (Math.cos(a) <= 0) continue; // задняя сторона цилиндра скрыта
        const sx = Math.sin(a) * bw * 0.98;
        ctx.beginPath();
        ctx.moveTo(sx * 0.84, -bh);
        ctx.quadraticCurveTo(sx * 1.06, 0, sx * 0.84, bh);
        ctx.stroke();

        // Перекатывающийся светлый ромб опасности на красной полосе
        if (i % 3 === 0) {
          ctx.fillStyle = '#ffe082';
          ctx.beginPath();
          ctx.moveTo(sx, -4.5);
          ctx.lineTo(sx + 4 * Math.cos(a), 0);
          ctx.lineTo(sx, 4.5);
          ctx.lineTo(sx - 4 * Math.cos(a), 0);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 2 железных обруча (верхний и нижний)
      for (const hy of [-bh * 0.62, bh * 0.62]) {
        ctx.fillStyle = '#383d42';
        ctx.fillRect(-bw * 1.15, hy - 2.6, bw * 2.3, 5.2);
        ctx.fillStyle = 'rgba(182, 192, 200, 0.38)';
        ctx.fillRect(-bw * 1.15, hy - 2.2, bw * 2.3, 1.5);
        // Перекатывающиеся заклёпки на обручах
        ctx.fillStyle = '#9aa4ac';
        for (let k = 0; k < 4; k++) {
          const ra = rot + (k / 4) * TAU;
          if (Math.cos(ra) <= 0.1) continue;
          ctx.beginPath();
          ctx.arc(Math.sin(ra) * bw * 0.92, hy, 1.3, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();

      // Чёткая тёмная обводка корпуса бочки
      traceBarrelBody();
      ctx.strokeStyle = '#1d0d06';
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Горящий шипящий фитиль с искрами (сбоку/сверху)
      const fx = -dir * bw * 0.65;
      const fy = -bh * 0.95;
      ctx.strokeStyle = '#c8b48e';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx * 0.6, -bh * 0.82);
      ctx.quadraticCurveTo(fx, fy - 4, fx - dir * 5, fy - 2);
      ctx.stroke();

      const sparkX = fx - dir * 5;
      const sparkY = fy - 2;
      const flicker = 0.75 + 0.25 * Math.sin(gameTime * 38);
      drawSoftGlow(ctx, sparkX, sparkY, 12 * flicker, 'rgba(255, 164, 46, 0.72)', null, 'rgba(0,0,0,0)');

      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, 3.1 * flicker, 0, TAU);
      ctx.fill();

      // Разлетающиеся оранжевые искры от фитиля
      for (let i = 0; i < 4; i++) {
        const sp = (gameTime * 5.2 + i * 0.25) % 1;
        const sa = -Math.PI * 0.5 - dir * (0.4 + i * 0.35) + Math.sin(gameTime * 11 + i) * 0.4;
        const sd = 4 + sp * 15;
        ctx.fillStyle = i % 2 === 0 ? '#ff8a2a' : '#ffe478';
        ctx.globalAlpha = 1 - sp;
        ctx.beginPath();
        ctx.arc(sparkX + Math.cos(sa) * sd, sparkY + Math.sin(sa) * sd, 1.8 * (1 - sp * 0.5), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function drawHazards(ctx, springs, barrels, gameTime) {
    if (!ctx) return;
    const t = Number.isFinite(gameTime) ? gameTime : 0;

    if (Array.isArray(springs)) {
      for (const s of springs) {
        if (!s) continue;
        drawSpringTrap(ctx, s, t);
      }
    }

    if (Array.isArray(barrels)) {
      for (const b of barrels) {
        if (!b) continue;
        drawRollingBarrel(ctx, b, t);
      }
    }
  }

  function drawBarrelExplosions(ctx, explosions, gameTime) {
    if (!ctx || !Array.isArray(explosions) || explosions.length === 0) return;

    for (const ex of explosions) {
      if (!ex || ex.life <= 0) continue;
      const maxLife = Math.max(0.01, ex.maxLife || 0.88);
      const prog = clamp(1 - ex.life / maxLife, 0, 1);
      const rad = ex.radius || 108;
      const seed = ex.seed || 77;
      const rand = (n) => hash2(seed + n * 13.7, n * 5.3 + 1.9);

      ctx.save();
      ctx.translate(ex.x, ex.y);

      // 1. Стремительная горячая ударная волна (0.00 -> 0.45)
      if (prog < 0.48) {
        const wp = prog / 0.48;
        const ease = 1 - Math.pow(1 - wp, 2.6);
        const waveR = lerp(18, rad * 1.12, ease);
        const wa = (1 - wp) * 0.85;

        ctx.strokeStyle = `rgba(255, 198, 92, ${(wa * 0.9).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, 9 * (1 - wp));
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 86, 28, ${(wa * 0.65).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, 16 * (1 - wp));
        ctx.beginPath();
        ctx.arc(0, 0, waveR * 0.92, 0, TAU);
        ctx.stroke();
      }

      // 2. Густой многослойный огненный шар (0.00 -> 0.68)
      if (prog < 0.68) {
        const fp = prog / 0.68;
        const fireFade = Math.pow(1 - fp, 1.35);
        const coreR = rad * (0.34 + 0.56 * Math.sin(Math.min(1, fp * 1.45) * Math.PI * 0.5));

        // Внешнее красное зарево
        const outerG = ctx.createRadialGradient(0, 0, coreR * 0.1, 0, 0, coreR * 1.25);
        outerG.addColorStop(0, `rgba(255, 246, 190, ${(0.95 * fireFade).toFixed(3)})`);
        outerG.addColorStop(0.32, `rgba(255, 152, 38, ${(0.88 * fireFade).toFixed(3)})`);
        outerG.addColorStop(0.68, `rgba(218, 52, 18, ${(0.56 * fireFade).toFixed(3)})`);
        outerG.addColorStop(1, 'rgba(140, 20, 10, 0)');
        ctx.fillStyle = outerG;
        ctx.beginPath();
        ctx.arc(0, 0, coreR * 1.25, 0, TAU);
        ctx.fill();

        // 7 клубов пламени по кругу, вылетающих наружу
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU + (rand(i + 1) - 0.5) * 0.42;
          const distFrac = (0.22 + 0.55 * (1 - Math.pow(1 - fp, 2))) * (0.78 + rand(i + 20) * 0.35);
          const fx = Math.cos(a) * rad * distFrac;
          const fy = Math.sin(a) * rad * distFrac - fp * 12;
          const puffR = (20 + rand(i + 40) * 16) * (0.7 + fp * 0.55) * (1 - fp * 0.35);
          const pg = ctx.createRadialGradient(fx, fy, puffR * 0.12, fx, fy, puffR);
          pg.addColorStop(0, `rgba(255, 236, 148, ${(0.85 * fireFade).toFixed(3)})`);
          pg.addColorStop(0.45, `rgba(255, 118, 28, ${(0.72 * fireFade).toFixed(3)})`);
          pg.addColorStop(1, 'rgba(180, 32, 12, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(fx, fy, puffR, 0, TAU);
          ctx.fill();
        }
      }

      // 3. Ослепительная вспышка в центре на старте (0.00 -> 0.22)
      if (prog < 0.22) {
        const sp = prog / 0.22;
        const sa = Math.pow(1 - sp, 1.4);
        const sr = rad * (0.28 + sp * 0.36);
        const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, sr);
        sg.addColorStop(0, `rgba(255, 255, 250, ${(0.98 * sa).toFixed(3)})`);
        sg.addColorStop(0.5, `rgba(255, 240, 160, ${(0.75 * sa).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(255, 180, 60, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, sr, 0, TAU);
        ctx.fill();
      }

      // 4. Клубы густого тёмного дыма (поднимаются и рассеиваются до 1.0)
      if (prog > 0.08) {
        const dp = clamp((prog - 0.08) / 0.92, 0, 1);
        const smokeAlpha = Math.sin(Math.min(1, dp * 2.2) * Math.PI * 0.5) * Math.pow(1 - dp, 1.15);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + rand(i + 80) * 0.6;
          const distR = rad * (0.18 + dp * 0.62) * (0.65 + rand(i + 95) * 0.5);
          const sx = Math.cos(a) * distR;
          const sy = Math.sin(a) * distR - dp * 24;
          const sr = (16 + rand(i + 110) * 14) * (0.65 + dp * 0.75);
          const dg = ctx.createRadialGradient(sx, sy, sr * 0.15, sx, sy, sr);
          dg.addColorStop(0, `rgba(28, 22, 20, ${(0.62 * smokeAlpha).toFixed(3)})`);
          dg.addColorStop(0.6, `rgba(42, 32, 28, ${(0.34 * smokeAlpha).toFixed(3)})`);
          dg.addColorStop(1, 'rgba(20, 16, 16, 0)');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, TAU);
          ctx.fill();
        }
      }

      // 5. Разлетающиеся деревянные доски-клёпки и гнутые железные обручи бочки!
      const debAlpha = clamp(1 - Math.max(0, prog - 0.55) / 0.45, 0, 1);
      if (debAlpha > 0.02) {
        ctx.globalAlpha = debAlpha;
        // 8 деревянных щепок/досок
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + (rand(i + 150) - 0.5) * 0.45;
          const spd = 0.65 + rand(i + 170) * 0.6;
          const travel = rad * 1.08 * spd * (1 - Math.pow(1 - prog, 1.9));
          const arcZ = Math.sin(Math.min(1, prog * 1.25) * Math.PI) * (22 + rand(i + 190) * 24);
          const dx = Math.cos(a) * travel;
          const dy = Math.sin(a) * travel;
          const spin = a + prog * (6 + rand(i + 210) * 8) * (i % 2 === 0 ? 1 : -1);

          // Тень на земле
          ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
          ctx.beginPath();
          ctx.ellipse(dx, dy + 4, 6, 2.6, 0, 0, TAU);
          ctx.fill();

          // Сама доска в полёте
          ctx.save();
          ctx.translate(dx, dy - arcZ);
          ctx.rotate(spin);
          ctx.fillStyle = i % 3 === 0 ? '#9c361e' : '#734525';
          ctx.strokeStyle = '#1e1008';
          ctx.lineWidth = 1.2;
          ctx.fillRect(-7, -2.4, 14, 4.8);
          ctx.strokeRect(-7, -2.4, 14, 4.8);
          ctx.restore();
        }

        // 4 обломка железных обручей
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + 0.4 + rand(i + 240) * 0.5;
          const travel = rad * (0.72 + rand(i + 260) * 0.45) * (1 - Math.pow(1 - prog, 2.1));
          const arcZ = Math.sin(Math.min(1, prog * 1.15) * Math.PI) * (18 + rand(i + 280) * 18);
          const rx = Math.cos(a) * travel;
          const ry = Math.sin(a) * travel - arcZ;
          const spin = a + prog * 9 * (i % 2 === 0 ? 1 : -1);

          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(spin);
          ctx.strokeStyle = '#4a525a';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, 9, -0.7, 0.7);
          ctx.stroke();
          ctx.strokeStyle = '#aeb8c2';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(0, 0, 9, -0.5, 0.5);
          ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }
  }

  window.Ch2ForestRenderer = {
    renderMap,
    drawAmbient,
    drawHazards,
    drawBarrelExplosions
  };
})();
