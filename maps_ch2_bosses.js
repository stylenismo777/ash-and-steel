(() => {
  'use strict';

  // ============================================================================
  // РЕНДЕРЕР 4 СТИХИЙНЫХ АРЕН МИНИ-БОССОВ И ФИНАЛЬНОЙ АРЕНЫ ГЛАВЫ II
  // Файл выделен для Визуалиста 2.
  //
  // КОНТРАКТ ДЛЯ ВИЗУАЛИСТА 2:
  // Экспортирует window.Ch2BossMapsRenderer с методами:
  //   1. renderMap(ctx, map)
  //      - Рисует статический слой арены в оффскрин-буфер arenaBuffer (размер map.worldW × map.worldH).
  //      - Вызывается из MapCatalog.renderMapToCanvas(ctx, mapId) для 5 карт:
  //        * 'forest_spirit_fire'  (21×14, element: 'fire',  kind: 'miniboss') — Горнило Лесного Огня
  //        * 'forest_spirit_water' (21×14, element: 'water', kind: 'miniboss') — Озеро Тихих Вод
  //        * 'forest_spirit_earth' (20×14, element: 'earth', kind: 'miniboss') — Каменный Кряж
  //        * 'forest_spirit_wind'  (22×15, element: 'wind',  kind: 'miniboss') — Вершина Ветров
  //        * 'forest_world_tree'   (24×16, element: 'world_tree', kind: 'boss') — Сердце Мирового Древа
  //      - Доступные поля map: id, name, kind, element, cols, rows, worldW, worldH, tile (48),
  //        surfaceKind, decorPreset, theme, blocks / pillars ({ c, r, w, h, kind: 'pillar', visualKind, style }),
  //        braziers ({ x, y, kind }).
  //      - СТРОГО без ctx.shadowBlur!
  //   2. drawAmbient(ctx, map, gameTime)
  //      - Рисует живой атмосферный слой (угольки огня, водные блики, каменная пыль,
  //        потоки ветра, золотые споры Мирового Древа) в мировых координатах.
  //      - Вызывается каждый кадр из render_world.js.
  //      - СТРОГО без ctx.shadowBlur!
  // ============================================================================

  const TAU = Math.PI * 2;

  function seededRand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function drawBossPillar(ctx, b, tile, map) {
    const x = b.c * tile;
    const y = b.r * tile;
    const w = (b.w || 1) * tile;
    const h = (b.h || 1) * tile;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const el = map.element || 'earth';

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, cy + h * 0.28, w * 0.46, h * 0.34, 0, 0, TAU);
    ctx.fill();

    const bodyColor =
      el === 'fire'
        ? '#3f2420'
        : el === 'water'
          ? '#4a6875'
          : el === 'wind'
            ? '#525d66'
            : el === 'world_tree'
              ? '#3f3020'
              : '#4d473e';
    const runeColor =
      el === 'fire'
        ? 'rgba(255, 118, 48, 0.72)'
        : el === 'water'
          ? 'rgba(128, 224, 255, 0.72)'
          : el === 'wind'
            ? 'rgba(186, 245, 228, 0.7)'
            : el === 'world_tree'
              ? 'rgba(244, 214, 118, 0.76)'
              : 'rgba(218, 174, 96, 0.65)';

    ctx.fillStyle = bodyColor;
    ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
    ctx.strokeStyle = '#141518';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);

    // Стихийный рунный символ на обелиске/колонне
    ctx.strokeStyle = runeColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.22, 0, TAU);
    ctx.stroke();
  }

  function renderMap(ctx, map) {
    const tile = map.tile || 48;
    const cols = map.cols || 21;
    const rows = map.rows || 14;
    const w = map.worldW || cols * tile;
    const h = map.worldH || rows * tile;
    const th = map.theme || {};
    const fr = typeof th.floorR === 'number' ? th.floorR : 42;
    const fg = typeof th.floorG === 'number' ? th.floorG : 42;
    const fb = typeof th.floorB === 'number' ? th.floorB : 42;

    // 1. Покрытие арены
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const seed = r * 53 + col * 23 + map.id.length * 13;
        const v = seededRand(seed);
        const shade = Math.floor(v * 10) - 4;
        ctx.fillStyle = `rgb(${Math.max(8, fr + shade)}, ${Math.max(8, fg + shade)}, ${Math.max(8, fb + shade)})`;
        ctx.fillRect(col * tile, r * tile, tile, tile);

        ctx.strokeStyle = th.groutColor || 'rgba(10, 12, 14, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(col * tile + 0.6, r * tile + 0.6, tile - 1.2, tile - 1.2);
      }
    }

    // 2. Центральный ритуальный круг стихии / Мирового Древа
    const outerR = map.kind === 'boss' ? 210 : 156;
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.strokeStyle = th.centerRing || 'rgba(224, 198, 128, 0.36)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.62, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // 3. Периметр стен
    const wallColor = th.wallColor || '#202226';
    const wallBorder = th.wallBorder || '#0d0e11';
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (r !== 0 && r !== rows - 1 && col !== 0 && col !== cols - 1) continue;
        const x = col * tile;
        const y = r * tile;
        ctx.fillStyle = wallColor;
        ctx.fillRect(x, y, tile, tile);
        ctx.strokeStyle = wallBorder;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.75, y + 0.75, tile - 1.5, tile - 1.5);
      }
    }

    // 4. Препятствия (обелиски, валуны, корни Мирового Древа)
    const blocks = map.blocks || map.pillars || [];
    for (const b of blocks) {
      drawBossPillar(ctx, b, tile, map);
    }
  }

  function drawAmbient(ctx, map, gameTime) {
    if (!map) return;
    const w = map.worldW || 1008;
    const h = map.worldH || 672;
    const el = map.element || 'world_tree';
    const color =
      el === 'fire'
        ? 'rgba(255, 134, 52, 0.42)'
        : el === 'water'
          ? 'rgba(136, 224, 255, 0.36)'
          : el === 'earth'
            ? 'rgba(208, 178, 118, 0.3)'
            : el === 'wind'
              ? 'rgba(196, 248, 232, 0.36)'
              : 'rgba(248, 226, 138, 0.44)';

    ctx.save();
    for (let i = 0; i < 14; i++) {
      const rx = seededRand(i * 29 + map.id.length * 5);
      const ry = seededRand(i * 43 + map.id.length * 9);
      const driftX = el === 'wind' ? ((gameTime * 75 + i * 70) % (w - 96)) + 48 : 56 + rx * (w - 112) + Math.sin(gameTime + i) * 16;
      const driftY = 56 + ry * (h - 112) + Math.cos(gameTime * 0.9 + i * 1.6) * 12;
      const alpha = 0.35 + 0.55 * Math.sin(gameTime * 2.4 + i * 1.4);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      if (el === 'wind') {
        ctx.ellipse(driftX, driftY, 10, 1.8, -0.15, 0, TAU);
      } else {
        ctx.arc(driftX, driftY, 2.4 + (i % 2), 0, TAU);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  window.Ch2BossMapsRenderer = {
    renderMap,
    drawAmbient
  };
})();
