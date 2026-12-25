(() => {
  'use strict';

  // ============================================================================
  // РЕНДЕРЕР 6 ОБЫЧНЫХ ЛЕСНЫХ АРЕН ГЛАВЫ II («ДРЕВНИЙ ЛЕС СТИХИЙ»)
  // Файл выделен для Визуалиста 1.
  //
  // КОНТРАКТ ДЛЯ ВИЗУАЛИСТА 1:
  // Экспортирует window.Ch2ForestRenderer с методами:
  //   1. renderMap(ctx, map)
  //      - Рисует статический слой арены в оффскрин-буфер arenaBuffer (размер map.worldW × map.worldH).
  //      - Вызывается из MapCatalog.renderMapToCanvas(ctx, mapId) для всех 6 обычных карт Главы II:
  //        'forest_glade' (20×14), 'forest_goblin_camp' (18×12), 'forest_druid_ruins' (22×15),
  //        'forest_swamp' (21×14), 'forest_wolf_gorge' (23×13), 'forest_sacred_meadow' (24×16).
  //      - Доступные поля map: id, name, cols, rows, worldW, worldH, tile (48), surfaceKind,
  //        decorPreset, theme, blocks / pillars (каждый: { c, r, w, h, kind: 'pillar', visualKind, style }),
  //        braziers (каждый: { x, y, kind }).
  //      - СТРОГО без ctx.shadowBlur!
  //   2. drawAmbient(ctx, map, gameTime)
  //      - Рисует живой атмосферный слой (светлячки, падающие листья, болотный туман и т.п.)
  //        в мировых координатах поверх арены. Вызывается каждый кадр из render_world.js.
  //      - СТРОГО без ctx.shadowBlur!
  //   3. drawHazards(ctx, springs, barrels, gameTime)
  //      - Рисует интерактивные ловушки-пружины (springs) и катящиеся взрывные бочки (barrels)
  //        в мировых координатах. Вызывается из arena_hazards.js -> render_world.js.
  //      - Формат spring: { id, x, y, radius (22), triggered (bool), triggerAnim (0..1), angle, seed }
  //      - Формат barrel: { id, state ('warn'|'rolling'), side ('left'|'right'), x, y, dirX,
  //        radius (18), warnTimer, warnMax (1.2), rot, speed }
  //      - СТРОГО без ctx.shadowBlur!
  // ============================================================================

  const TAU = Math.PI * 2;

  function seededRand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function drawForestPillar(ctx, b, tile, map) {
    const x = b.c * tile;
    const y = b.r * tile;
    const w = (b.w || 1) * tile;
    const h = (b.h || 1) * tile;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const vk = b.visualKind || b.style || 'tree';

    // Контактная тень под препятствием
    ctx.fillStyle = 'rgba(6, 10, 8, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, cy + h * 0.28, w * 0.48, h * 0.34, 0, 0, TAU);
    ctx.fill();

    if (vk === 'tree') {
      // Древнее дерево: ствол + многослойная крона
      ctx.fillStyle = '#3d2a1c';
      ctx.beginPath();
      ctx.arc(cx, cy + 4, Math.min(w, h) * 0.24, 0, TAU);
      ctx.fill();

      ctx.fillStyle = map.id === 'forest_swamp' ? '#1e3528' : '#1f3f26';
      ctx.beginPath();
      ctx.arc(cx, cy - 2, Math.min(w, h) * 0.44, 0, TAU);
      ctx.fill();

      ctx.fillStyle = map.id === 'forest_sacred_meadow' ? '#3a6c40' : '#2d5732';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 6, Math.min(w, h) * 0.3, 0, TAU);
      ctx.fill();
    } else if (vk === 'boulder') {
      // Лесной валун со мхом
      ctx.fillStyle = '#474c4a';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.44, h * 0.4, 0.2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#1b1f1e';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = 'rgba(72, 114, 66, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.12, cy - h * 0.1, w * 0.22, h * 0.15, -0.3, 0, TAU);
      ctx.fill();
    } else if (vk === 'menhir' || vk === 'obelisk') {
      // Друидский менгир / рунный камень
      ctx.fillStyle = '#4f5552';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = '#1d2220';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = 'rgba(116, 224, 178, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, y + 12);
      ctx.lineTo(cx + 7, cy);
      ctx.lineTo(cx, y + h - 12);
      ctx.lineTo(cx - 7, cy);
      ctx.closePath();
      ctx.stroke();
    } else if (vk === 'totem') {
      // Гоблинский деревянный тотем / частокол
      ctx.fillStyle = '#4c3220';
      ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
      ctx.strokeStyle = '#21140c';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
      ctx.fillStyle = '#a83c2a';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.18, 0, TAU);
      ctx.fill();
    } else {
      // Старый пень (stump)
      ctx.fillStyle = '#533925';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.38, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#7c5c3e';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.26, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#2b1b10';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function renderMap(ctx, map) {
    const tile = map.tile || 48;
    const cols = map.cols || 20;
    const rows = map.rows || 14;
    const w = map.worldW || cols * tile;
    const h = map.worldH || rows * tile;
    const th = map.theme || {};
    const fr = typeof th.floorR === 'number' ? th.floorR : 34;
    const fg = typeof th.floorG === 'number' ? th.floorG : 48;
    const fb = typeof th.floorB === 'number' ? th.floorB : 34;

    // 1. Базовая земля / трава / болото по тайлам
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const seed = r * 47 + col * 19 + map.id.length * 11;
        const v = seededRand(seed);
        const shade = Math.floor(v * 11) - 4;
        ctx.fillStyle = `rgb(${Math.max(8, fr + shade)}, ${Math.max(8, fg + shade)}, ${Math.max(8, fb + shade)})`;
        ctx.fillRect(col * tile, r * tile, tile, tile);

        // Тонкая сетка/текстура почвы
        ctx.strokeStyle = th.groutColor || 'rgba(12, 18, 12, 0.24)';
        ctx.lineWidth = 1;
        ctx.strokeRect(col * tile + 0.5, r * tile + 0.5, tile - 1, tile - 1);

        if (v > 0.68) {
          ctx.fillStyle = th.mossColor || 'rgba(54, 92, 46, 0.28)';
          ctx.beginPath();
          ctx.arc(col * tile + 14 + v * 20, r * tile + 14 + seededRand(seed + 3) * 20, 4 + v * 5, 0, TAU);
          ctx.fill();
        }
      }
    }

    // 2. Центральная поляна / круг
    ctx.save();
    ctx.strokeStyle = th.centerRing || 'rgba(124, 178, 114, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.24, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // 3. Границы-стены (лесная чаща / каменный уступ)
    const wallColor = th.wallColor || '#172619';
    const wallBorder = th.wallBorder || '#0c140e';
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

    // 4. Препятствия (деревья, валуны, менгиры, тотемы, пни)
    const blocks = map.blocks || map.pillars || [];
    for (const b of blocks) {
      drawForestPillar(ctx, b, tile, map);
    }
  }

  function drawAmbient(ctx, map, gameTime) {
    if (!map) return;
    const w = map.worldW || 960;
    const h = map.worldH || 672;
    const count = map.id === 'forest_swamp' ? 14 : 10;
    const color =
      map.id === 'forest_swamp'
        ? 'rgba(132, 226, 152, 0.34)'
        : map.id === 'forest_goblin_camp'
          ? 'rgba(255, 168, 76, 0.35)'
          : 'rgba(198, 242, 152, 0.38)';

    ctx.save();
    for (let i = 0; i < count; i++) {
      const rx = seededRand(i * 17 + map.id.length * 3);
      const ry = seededRand(i * 31 + map.id.length * 7);
      const x = 60 + rx * (w - 120) + Math.sin(gameTime * (0.7 + (i % 3) * 0.25) + i * 2.1) * 18;
      const y = 60 + ry * (h - 120) + Math.cos(gameTime * (0.6 + (i % 4) * 0.2) + i * 1.7) * 14;
      const pulse = 0.45 + 0.55 * Math.sin(gameTime * 2.6 + i * 1.9);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + (i % 2), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHazards(ctx, springs, barrels, gameTime) {
    // 1. Ловушки-пружины (одноразовые)
    if (Array.isArray(springs)) {
      for (const s of springs) {
        ctx.save();
        ctx.translate(s.x, s.y);
        const r = s.radius || 22;

        if (!s.triggered) {
          // Взведённая пружинная плита (заметна, но гармонично вписана в лесную почву)
          ctx.fillStyle = 'rgba(20, 24, 18, 0.72)';
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.fill();

          ctx.strokeStyle = '#7e8678';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.82, 0, TAU);
          ctx.stroke();

          // Спираль пружины внутри
          ctx.strokeStyle = '#c89e52';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.48, 0, TAU);
          ctx.stroke();

          // Нажимная пластина
          ctx.fillStyle = '#5a4e3c';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.3, 0, TAU);
          ctx.fill();
        } else {
          // Выстрелившая сломанная пружина (больше никогда не сработает)
          const pop = Math.max(0, s.triggerAnim || 0);
          ctx.fillStyle = 'rgba(18, 16, 14, 0.55)';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.9, 0, TAU);
          ctx.fill();

          ctx.strokeStyle = '#68635a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-r * 0.55, 4);
          ctx.lineTo(-r * 0.2, -6 - pop * 14);
          ctx.lineTo(r * 0.25, 2 - pop * 10);
          ctx.lineTo(r * 0.55, -8 - pop * 16);
          ctx.stroke();

          // Кольцо-вспышка при срабатывании
          if (pop > 0.02) {
            ctx.strokeStyle = `rgba(240, 206, 118, ${(pop * 0.75).toFixed(3)})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, r + (1 - pop) * 26, 0, TAU);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 2. Катящиеся взрывные бочки (предупреждение + качение)
    if (Array.isArray(barrels)) {
      for (const b of barrels) {
        ctx.save();
        if (b.state === 'warn') {
          const pulse = 0.5 + 0.5 * Math.sin(gameTime * 16);
          const dir = b.dirX >= 0 ? 1 : -1;
          // Предупреждающая полоса-коридор от края арены
          ctx.fillStyle = `rgba(232, 74, 38, ${(0.12 + pulse * 0.14).toFixed(3)})`;
          const stripX = dir > 0 ? b.x : b.x - 160;
          ctx.fillRect(stripX, b.y - 20, 160, 40);

          // Восклицательный маркер у края
          ctx.fillStyle = `rgba(255, 198, 86, ${(0.75 + pulse * 0.25).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(b.x + dir * 24, b.y, 14, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#240c08';
          ctx.font = 'bold 16px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', b.x + dir * 24, b.y + 1);
        } else {
          // Катящаяся пороховая бочка
          const r = b.radius || 18;
          ctx.translate(b.x, b.y);
          // Тень
          ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
          ctx.beginPath();
          ctx.ellipse(0, r * 0.55, r * 0.95, r * 0.5, 0, 0, TAU);
          ctx.fill();

          ctx.rotate(b.rot || 0);
          // Деревянный корпус
          ctx.fillStyle = '#6e3b1f';
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = '#2a160b';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          // Железные обручи и красная метка пороха
          ctx.strokeStyle = '#8b9298';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-r * 0.72, -r * 0.45);
          ctx.lineTo(r * 0.72, -r * 0.45);
          ctx.moveTo(-r * 0.72, r * 0.45);
          ctx.lineTo(r * 0.72, r * 0.45);
          ctx.stroke();

          ctx.fillStyle = '#e84828';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.34, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  window.Ch2ForestRenderer = {
    renderMap,
    drawAmbient,
    drawHazards
  };
})();
