(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  // 1. Объёмные жаровни с живым многослойным пламенем и взлетающими искрами
  function drawBraziers(ctx, braziers, theme, gameTime) {
    for (let i = 0; i < braziers.length; i++) {
      const b = braziers[i];
      const flicker =
        Math.sin(gameTime * 11.4 + i * 2.1) * 0.08 +
        Math.sin(gameTime * 23.7 + i * 1.3) * 0.045;

      // Широкий тёплый свет на каменном полу
      const radius = 175 + flicker * 85;
      const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, radius);
      g.addColorStop(0, `rgba(${theme.brazierGlowInner}, ${0.32 + flicker * 0.25})`);
      g.addColorStop(0.38, `rgba(${theme.brazierGlowMid}, ${0.13 + flicker * 0.12})`);
      g.addColorStop(0.75, `rgba(${theme.brazierGlowMid}, ${0.03 + flicker * 0.03})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, radius, 0, TAU);
      ctx.fill();

      // Контактная тень чаши
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.ellipse(b.x + 2, b.y + 4, 15, 13, 0, 0, TAU);
      ctx.fill();

      // Кованая железная чаша с заклёпками
      const bowlG = ctx.createRadialGradient(b.x - 3, b.y - 3, 2, b.x, b.y, 14);
      bowlG.addColorStop(0, '#3a3432');
      bowlG.addColorStop(0.65, '#1d1a1c');
      bowlG.addColorStop(1, '#0e0c0f');
      ctx.fillStyle = bowlG;
      ctx.strokeStyle = '#5c4f44';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 13, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Заклёпки на ободе чаши
      ctx.fillStyle = '#7c6b5a';
      for (let k = 0; k < 6; k++) {
        const a = (TAU / 6) * k;
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * 11.2, b.y + Math.sin(a) * 11.2, 1.3, 0, TAU);
        ctx.fill();
      }

      // Угли внутри
      ctx.fillStyle = 'rgba(130, 32, 14, 0.85)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 8.5, 0, TAU);
      ctx.fill();

      // Живое многослойное пламя
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const swX = Math.sin(gameTime * 16 + i * 3.1) * 1.8;
      const swY = Math.cos(gameTime * 19 + i * 1.7) * 1.2;

      ctx.fillStyle = theme.flameOuter;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.arc(b.x + swX * 0.4, b.y + swY * 0.4, 7.6 + flicker * 6, 0, TAU);
      ctx.fill();

      ctx.fillStyle = theme.flameInner;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(b.x + swX * 0.9, b.y - 1.2 + swY * 0.6, 4.4 + flicker * 3.5, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#fff9e6';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(b.x + swX * 0.5, b.y - 0.8, 2.2 + flicker * 1.5, 0, TAU);
      ctx.fill();

      // Взлетающие мелкие искры из жаровни
      for (let s = 0; s < 3; s++) {
        const sp = (gameTime * (0.9 + s * 0.27) + i * 0.41 + s * 0.33) % 1;
        const sx = b.x + Math.sin(gameTime * 5 + i + s * 2.4) * (4 + sp * 10);
        const sy = b.y - sp * 28;
        ctx.globalAlpha = Math.sin(sp * PI) * 0.8;
        ctx.fillStyle = theme.flameInner;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4 * (1 - sp * 0.4), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 2. Переработанные снаряды со шлейфами, ядрами и свечением
  function drawProjectiles(ctx, projectiles, gameTime) {
    for (const pr of projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.angle);

      if (window.JjkRenderer && window.JjkRenderer.drawProjectile && window.JjkRenderer.drawProjectile(ctx, pr, gameTime)) {
        ctx.restore();
        continue;
      }
      if (window.WaxiddRenderer && window.WaxiddRenderer.drawProjectile && window.WaxiddRenderer.drawProjectile(ctx, pr, gameTime)) {
        ctx.restore();
        continue;
      }
      if (window.StylenismoRenderer && window.StylenismoRenderer.drawProjectile && window.StylenismoRenderer.drawProjectile(ctx, pr, gameTime)) {
        ctx.restore();
        continue;
      }

      if (pr.kind === 'jjk_blue' || pr.kind === 'jjk_red' || pr.kind === 'jjk_purple') {
        const colMain = pr.kind === 'jjk_purple' ? '#a855f7' : pr.kind === 'jjk_red' ? '#ff2e4c' : '#4cc9ff';
        const colCore = pr.kind === 'jjk_purple' ? '#f3d9ff' : pr.kind === 'jjk_red' ? '#ffd6de' : '#d6f7ff';
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius * 1.9);
        g.addColorStop(0, colCore);
        g.addColorStop(0.5, colMain);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 1.9, 0, TAU);
        ctx.fill();
        ctx.fillStyle = colCore;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 0.55, 0, TAU);
        ctx.fill();
      } else if (pr.kind === 'jjk_dismantle') {
        ctx.strokeStyle = '#ff2442';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-10, 0, pr.radius * 1.15, -1.05, 1.05);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(-10, 0, pr.radius * 1.15, -0.85, 0.85);
        ctx.stroke();
      } else if (pr.kind === 'jjk_blood_spear') {
        const tailG = ctx.createLinearGradient(-28, 0, 12, 0);
        tailG.addColorStop(0, 'rgba(138, 12, 28, 0)');
        tailG.addColorStop(0.65, 'rgba(210, 22, 48, 0.85)');
        tailG.addColorStop(1, '#ff6b82');
        ctx.strokeStyle = tailG;
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-26, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.fillStyle = '#ff3858';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(5, -4.5);
        ctx.lineTo(8, 0);
        ctx.lineTo(5, 4.5);
        ctx.closePath();
        ctx.fill();
      } else if (pr.kind === 'skull') {
        // Дымчатый фиолетовый хвост проклятого черепа
        const tailG = ctx.createLinearGradient(-38, 0, 4, 0);
        tailG.addColorStop(0, 'rgba(92, 18, 168, 0)');
        tailG.addColorStop(0.55, 'rgba(164, 62, 255, 0.42)');
        tailG.addColorStop(1, 'rgba(232, 168, 255, 0.78)');
        ctx.fillStyle = tailG;
        ctx.beginPath();
        ctx.moveTo(4, -pr.radius * 0.9);
        ctx.quadraticCurveTo(-18, -pr.radius * 0.45 + Math.sin(gameTime * 22) * 3, -38, 0);
        ctx.quadraticCurveTo(-18, pr.radius * 0.45 - Math.sin(gameTime * 22) * 3, 4, pr.radius * 0.9);
        ctx.closePath();
        ctx.fill();

        // Ореол свечения
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius * 2.8);
        g.addColorStop(0, 'rgba(248, 224, 255, 0.95)');
        g.addColorStop(0.42, 'rgba(168, 62, 255, 0.8)');
        g.addColorStop(1, 'rgba(84, 16, 150, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 2.8, 0, TAU);
        ctx.fill();

        // Детализированный череп
        ctx.fillStyle = '#f4ebff';
        ctx.strokeStyle = '#3b0e63';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(1.5, 0, pr.radius * 0.82, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(-pr.radius * 0.72, -3.8, 6, 7.6);
        // Пылающие глазницы
        ctx.fillStyle = '#2d064d';
        ctx.beginPath();
        ctx.arc(4, -2.7, 2.1, 0, TAU);
        ctx.arc(4, 2.7, 2.1, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#e89aff';
        ctx.beginPath();
        ctx.arc(4.4, -2.7, 0.9, 0, TAU);
        ctx.arc(4.4, 2.7, 0.9, 0, TAU);
        ctx.fill();
      } else if (pr.kind === 'fireball') {
        // Огненный хвост кометы
        const tailLen = pr.radius * 4.4;
        const tailG = ctx.createLinearGradient(-tailLen, 0, pr.radius, 0);
        tailG.addColorStop(0, 'rgba(180, 24, 10, 0)');
        tailG.addColorStop(0.45, 'rgba(255, 88, 24, 0.52)');
        tailG.addColorStop(1, 'rgba(255, 226, 138, 0.92)');
        ctx.fillStyle = tailG;
        ctx.beginPath();
        ctx.moveTo(2, -pr.radius * 0.95);
        ctx.quadraticCurveTo(-tailLen * 0.45, -pr.radius * 0.65, -tailLen, Math.sin(gameTime * 28 + pr.x) * 3);
        ctx.quadraticCurveTo(-tailLen * 0.45, pr.radius * 0.65, 2, pr.radius * 0.95);
        ctx.closePath();
        ctx.fill();

        // Внешний ореол
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius * 2.6);
        g.addColorStop(0, 'rgba(255, 250, 206, 0.98)');
        g.addColorStop(0.4, 'rgba(255, 104, 30, 0.88)');
        g.addColorStop(0.75, 'rgba(210, 32, 14, 0.32)');
        g.addColorStop(1, 'rgba(180, 22, 12, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 2.6, 0, TAU);
        ctx.fill();

        // Раскалённое белое ядро
        ctx.fillStyle = '#fff9df';
        ctx.beginPath();
        ctx.arc(1, 0, pr.radius * 0.56, 0, TAU);
        ctx.fill();
      } else if (pr.kind === 'demon_bolt') {
        // Багрово-огненный обсидиановый болт бокового арбалета Демона (без shadowBlur)
        const pulse = 0.8 + 0.2 * Math.sin(gameTime * 28 + pr.x);
        const tg = ctx.createLinearGradient(-42, 0, 14, 0);
        tg.addColorStop(0, 'rgba(180, 18, 62, 0)');
        tg.addColorStop(0.5, `rgba(217, 30, 72, ${(0.58 * pulse).toFixed(3)})`);
        tg.addColorStop(0.85, `rgba(255, 110, 43, ${(0.82 * pulse).toFixed(3)})`);
        tg.addColorStop(1, 'rgba(255, 240, 168, 0.95)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(14, -4.6);
        ctx.quadraticCurveTo(-12, -2.4, -42, 0);
        ctx.quadraticCurveTo(-12, 2.4, 14, 4.6);
        ctx.closePath();
        ctx.fill();

        // Мягкое свечение у наконечника
        const glow = ctx.createRadialGradient(12, 0, 1, 12, 0, 15);
        glow.addColorStop(0, 'rgba(255, 240, 168, 0.88)');
        glow.addColorStop(0.5, 'rgba(255, 110, 43, 0.48)');
        glow.addColorStop(1, 'rgba(180, 18, 62, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(12, 0, 15, 0, TAU);
        ctx.fill();

        // Обсидиановое древко с ink-контуром
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#120e10';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();
        ctx.strokeStyle = '#3a3d46';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Зазубренный демонический наконечник
        ctx.fillStyle = '#d91e48';
        ctx.strokeStyle = '#120e10';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(8, -5.6);
        ctx.lineTo(11.5, 0);
        ctx.lineTo(8, 5.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Раскалённое ядро наконечника
        ctx.fillStyle = '#fff0a8';
        ctx.beginPath();
        ctx.moveTo(19, 0);
        ctx.lineTo(11.5, -2.2);
        ctx.lineTo(12.8, 0);
        ctx.lineTo(11.5, 2.2);
        ctx.closePath();
        ctx.fill();
      } else if (pr.kind === 'bolt') {
        // Раскалённый тяжёлый арбалетный болт Красного Колосса (единый стиль с render_colossus.js)
        const tg = ctx.createLinearGradient(-38, 0, 12, 0);
        tg.addColorStop(0, 'rgba(140, 22, 12, 0)');
        tg.addColorStop(0.5, 'rgba(255, 74, 28, 0.58)');
        tg.addColorStop(0.85, 'rgba(255, 174, 48, 0.82)');
        tg.addColorStop(1, 'rgba(255, 247, 189, 0.96)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(12, -4.4);
        ctx.lineTo(-38, 0);
        ctx.lineTo(12, 4.4);
        ctx.closePath();
        ctx.fill();

        const glow = ctx.createRadialGradient(13, 0, 1, 13, 0, 14);
        glow.addColorStop(0, 'rgba(255, 247, 189, 0.88)');
        glow.addColorStop(0.5, 'rgba(255, 158, 44, 0.45)');
        glow.addColorStop(1, 'rgba(232, 58, 28, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(13, 0, 14, 0, TAU);
        ctx.fill();

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#120e10';
        ctx.lineWidth = 5.0;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();
        ctx.strokeStyle = '#4a4f59';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Тяжёлый стально-лавовый гранёный наконечник
        ctx.fillStyle = '#ffae30';
        ctx.strokeStyle = '#120e10';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(21, 0);
        ctx.lineTo(8.5, -5.2);
        ctx.lineTo(10.5, 0);
        ctx.lineTo(8.5, 5.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fff7bd';
        ctx.beginPath();
        ctx.moveTo(18.5, 0);
        ctx.lineTo(11, -2.0);
        ctx.lineTo(11, 2.0);
        ctx.closePath();
        ctx.fill();
      } else {
        // Стрела с воздушным шлейфом, стальным наконечником и оперением
        const tg = ctx.createLinearGradient(-30, 0, 12, 0);
        tg.addColorStop(0, 'rgba(220, 232, 245, 0)');
        tg.addColorStop(1, 'rgba(235, 244, 255, 0.42)');
        ctx.strokeStyle = tg;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-30, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();

        ctx.strokeStyle = '#a88256';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();

        ctx.fillStyle = '#edf3fa';
        ctx.beginPath();
        ctx.moveTo(17, 0);
        ctx.lineTo(9, -3.6);
        ctx.lineTo(10.5, 0);
        ctx.lineTo(9, 3.6);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#d14343';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-13, 0);
        ctx.lineTo(-18, -3.5);
        ctx.moveTo(-13, 0);
        ctx.lineTo(-18, 3.5);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // 3. Кинематографичные многослойные следы ударов оружия (Slash Trails)
  function drawSlashTrails(ctx, slashTrails) {
    for (const s of slashTrails) {
      const alpha = clamp(s.life / Math.max(0.01, s.maxLife), 0, 1);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);

      if (s.arc <= 1.0) {
        // Колющий выпад (Копейщик): световой клин + ослепительное острие
        ctx.globalAlpha = alpha * 0.26;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, s.reach, -s.arc * 0.5, s.arc * 0.5);
        ctx.closePath();
        ctx.fill();

        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(2, 5.5 * alpha);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, s.reach, -s.arc * 0.48, s.arc * 0.48);
        ctx.stroke();

        // Яркий острый луч прокола по центру
        const thrustG = ctx.createLinearGradient(14, 0, s.reach + 6, 0);
        thrustG.addColorStop(0, 'rgba(255, 255, 255, 0)');
        thrustG.addColorStop(0.5, s.color);
        thrustG.addColorStop(1, '#ffffff');
        ctx.fillStyle = thrustG;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(s.reach * 0.72, -5.5 * alpha);
        ctx.lineTo(s.reach + 6, 0);
        ctx.lineTo(s.reach * 0.72, 5.5 * alpha);
        ctx.closePath();
        ctx.fill();
      } else {
        // Рубящий полумесяц: внешнее свечение + цветной клинок + яркая белая кромка
        const rOuter = s.reach * 0.92;
        const rInner = s.reach * (0.64 + (1 - alpha) * 0.14);
        const startA = -s.arc * 0.5;
        const endA = s.arc * 0.5;

        ctx.globalCompositeOperation = 'lighter';

        // Внешняя мягкая вуаль
        ctx.globalAlpha = alpha * 0.34;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(0, 0, rOuter + 4, startA, endA);
        ctx.arc(0, 0, Math.max(8, rInner - 6), endA, startA, true);
        ctx.closePath();
        ctx.fill();

        // Основной серп следа
        ctx.globalAlpha = alpha * 0.78;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(0, 0, rOuter, startA, endA);
        ctx.arc(0, 0, Math.max(10, rInner), endA, startA, true);
        ctx.closePath();
        ctx.fill();

        // Ослепительная кромка лезвия
        ctx.globalAlpha = alpha * 0.95;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.4, 3.6 * alpha);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, rOuter - 1, startA + 0.08, endA - 0.08);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // 4. Улучшенные частицы (объёмные каменные осколки под палитру арены с тенью, светящиеся искры-штрихи и мягкие угли)
  function drawParticles(ctx, particles) {
    ctx.save();
    const floorPal = typeof getArenaFloorPalette === 'function' ? getArenaFloorPalette() : null;
    const arenaStoneColor = floorPal && floorPal.baseRgb
      ? `rgb(${floorPal.baseRgb[0]}, ${floorPal.baseRgb[1]}, ${floorPal.baseRgb[2]})`
      : '#6e645b';
    const arenaLightColor = floorPal && floorPal.lightRgb
      ? `rgba(${floorPal.lightRgb[0]}, ${floorPal.lightRgb[1]}, ${floorPal.lightRgb[2]}, 0.44)`
      : 'rgba(255, 246, 232, 0.3)';
    const arenaDarkColor = floorPal && floorPal.darkRgb
      ? `rgba(${floorPal.darkRgb[0]}, ${floorPal.darkRgb[1]}, ${floorPal.darkRgb[2]}, 0.9)`
      : 'rgba(8, 7, 9, 0.9)';

    for (const p of particles) {
      const alpha = clamp(p.life / Math.max(0.01, p.maxLife), 0, 1);
      if (p.isDebris) {
        const z = Math.max(0, p.z || 0);
        const fade = alpha < 0.28 ? alpha / 0.28 : 1;
        const sz = p.size || 4;
        // Физичная контактная тень на земле под летящим камнем (смещается и сужается с высотой z)
        const shScale = clamp(1 - z / 96, 0.32, 1);
        const shAlpha = fade * (0.48 * shScale);
        ctx.globalAlpha = shAlpha;
        ctx.fillStyle = '#060507';
        ctx.beginPath();
        ctx.ellipse(p.x + 1.5 + z * 0.08, p.y + 2.2, sz * 0.84 * shScale, sz * 0.46 * shScale, 0, 0, TAU);
        ctx.fill();

        // Определяем цвет камня: стандартные каменные цвета адаптируются под палитру текущей арены
        const isGenericStone =
          !p.color ||
          p.color === '#6e645b' ||
          p.color === '#7a726a' ||
          p.color === '#5c524a' ||
          p.color === '#6b645c';
        let bodyColor = p.color || arenaStoneColor;
        if (isGenericStone && floorPal && floorPal.baseRgb) {
          const vShift = Math.round(((Math.floor((p.maxLife || 0.5) * 97) % 5) - 2) * 8);
          const r = clamp(floorPal.baseRgb[0] + vShift, 0, 255);
          const g = clamp(floorPal.baseRgb[1] + vShift, 0, 255);
          const b = clamp(floorPal.baseRgb[2] + vShift, 0, 255);
          bodyColor = `rgb(${r}, ${g}, ${b})`;
        }

        // 4 варианта угловатой 4-5-угольной геометрии осколка (детерминированно от maxLife)
        const shapeVariant = Math.abs(Math.floor((p.maxLife || 0.5) * 137)) % 4;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y - z);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = bodyColor;
        ctx.strokeStyle = arenaDarkColor;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        if (shapeVariant === 0) {
          // 5-угольная глыба
          ctx.moveTo(-sz * 0.72, -sz * 0.34);
          ctx.lineTo(-sz * 0.12, -sz * 0.72);
          ctx.lineTo(sz * 0.66, -sz * 0.42);
          ctx.lineTo(sz * 0.74, sz * 0.38);
          ctx.lineTo(-sz * 0.38, sz * 0.64);
        } else if (shapeVariant === 1) {
          // Угловатый острый клин-четырёхугольник
          ctx.moveTo(-sz * 0.78, -sz * 0.16);
          ctx.lineTo(sz * 0.18, -sz * 0.68);
          ctx.lineTo(sz * 0.76, sz * 0.14);
          ctx.lineTo(-sz * 0.22, sz * 0.62);
        } else if (shapeVariant === 2) {
          // Плоский скол плитки
          ctx.moveTo(-sz * 0.64, -sz * 0.52);
          ctx.lineTo(sz * 0.54, -sz * 0.46);
          ctx.lineTo(sz * 0.72, sz * 0.28);
          ctx.lineTo(sz * 0.08, sz * 0.58);
          ctx.lineTo(-sz * 0.68, sz * 0.32);
        } else {
          // Асимметричный обломок
          ctx.moveTo(-sz * 0.58, -sz * 0.58);
          ctx.lineTo(sz * 0.42, -sz * 0.38);
          ctx.lineTo(sz * 0.66, sz * 0.46);
          ctx.lineTo(-sz * 0.52, sz * 0.52);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светлая грань скола в тонах арены (сверху-слева)
        ctx.fillStyle = isGenericStone ? arenaLightColor : 'rgba(255, 246, 232, 0.3)';
        ctx.beginPath();
        ctx.moveTo(-sz * 0.56, -sz * 0.32);
        ctx.lineTo(-sz * 0.08, -sz * 0.56);
        ctx.lineTo(sz * 0.44, -sz * 0.32);
        ctx.lineTo(0, 0.04 * sz);
        ctx.closePath();
        ctx.fill();

        // Тёмная теневая грань (снизу-справа)
        ctx.fillStyle = 'rgba(10, 8, 12, 0.36)';
        ctx.beginPath();
        ctx.moveTo(0, 0.04 * sz);
        ctx.lineTo(sz * 0.58, sz * 0.32);
        ctx.lineTo(-sz * 0.34, sz * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        continue;
      }

      const speedSq = p.vx * p.vx + p.vy * p.vy;
      ctx.globalAlpha = alpha;

      if (speedSq > 2600 && p.size <= 5) {
        // Быстрые искры — вытянутые световые штрихи по вектору движения
        const len = clamp(Math.sqrt(speedSq) * 0.036, 3.5, 14);
        const inv = 1 / Math.sqrt(speedSq);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, p.size * 0.62);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * inv * len, p.y - p.vy * inv * len);
        ctx.stroke();
      } else {
        // Круглые мягкие частицы / дым / магия
        const r = p.size * 0.58;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.fill();
        if (r >= 2.6) {
          ctx.globalAlpha = alpha * 0.26;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 2.1, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // 5. Атмосферные парящие частицы арены (пепел, золотая пыльца, огоньки душ)
  function drawAmbientEmbers(ctx, cam, canvasW, canvasH, room, gameTime) {
    const preset = room && room.decorPreset ? room.decorPreset : '';
    const isCrypt = room && room.chapterId === 'crypt';
    let colorRgb = '238, 162, 86';
    if (preset === 'paladin_chapel') colorRgb = '255, 232, 142';
    else if (preset === 'necro_dungeon') colorRgb = '178, 108, 255';
    else if (isCrypt) colorRgb = '136, 212, 235';

    ctx.save();
    const count = 26;
    for (let i = 0; i < count; i++) {
      const seed = i * 137.5;
      const speed = 14 + (i % 5) * 6;
      const wx = ((seed * 19.3 + gameTime * (8 + (i % 3) * 4) + Math.sin(gameTime * 0.9 + i) * 26) % (canvasW + 80)) - 40;
      const wy =
        canvasH -
        (((seed * 11.7 + gameTime * speed) % (canvasH + 60)) - 30);
      const sx = cam.x + wx;
      const sy = cam.y + wy;
      const pulse = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(gameTime * 2.8 + i * 1.7));
      const r = 1.1 + (i % 3) * 0.65;

      ctx.fillStyle = `rgba(${colorRgb}, ${(pulse * 0.58).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  let _vignetteCache = { w: 0, h: 0, tint: '', grad: null };
  let _bloodVignetteCache = { w: 0, h: 0, grad: null };

  // 6. Атмосферная виньетка + кровавый край при низком ОЗ
  function drawAtmosphereVignette(ctx, canvasW, canvasH, me, gameTime, room) {
    const preset = room && room.decorPreset ? room.decorPreset : '';
    const edgeTint =
      preset === 'necro_dungeon'
        ? 'rgba(10, 4, 18, 0.72)'
        : preset === 'paladin_chapel'
          ? 'rgba(12, 10, 6, 0.58)'
          : 'rgba(4, 4, 7, 0.7)';

    if (
      !_vignetteCache.grad ||
      _vignetteCache.w !== canvasW ||
      _vignetteCache.h !== canvasH ||
      _vignetteCache.tint !== edgeTint
    ) {
      const vg = ctx.createRadialGradient(
        canvasW * 0.5,
        canvasH * 0.5,
        canvasH * 0.26,
        canvasW * 0.5,
        canvasH * 0.5,
        canvasW * 0.66
      );
      vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vg.addColorStop(0.72, 'rgba(4, 4, 8, 0.18)');
      vg.addColorStop(1, edgeTint);
      _vignetteCache = { w: canvasW, h: canvasH, tint: edgeTint, grad: vg };
    }
    ctx.fillStyle = _vignetteCache.grad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    if (me && me.hp > 0 && me.hp <= 40) {
      const lowRatio = 1 - me.hp / 40;
      const pulse = 0.65 + 0.35 * Math.sin(gameTime * 5.8);
      if (
        !_bloodVignetteCache.grad ||
        _bloodVignetteCache.w !== canvasW ||
        _bloodVignetteCache.h !== canvasH
      ) {
        const bloodVg = ctx.createRadialGradient(
          canvasW * 0.5,
          canvasH * 0.5,
          canvasH * 0.3,
          canvasW * 0.5,
          canvasH * 0.5,
          canvasW * 0.62
        );
        bloodVg.addColorStop(0, 'rgba(130, 12, 16, 0)');
        bloodVg.addColorStop(1, 'rgba(148, 14, 20, 1)');
        _bloodVignetteCache = { w: canvasW, h: canvasH, grad: bloodVg };
      }
      ctx.save();
      ctx.globalAlpha = 0.38 * lowRatio * pulse;
      ctx.fillStyle = _bloodVignetteCache.grad;
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.restore();
    }
  }

  window.VfxRenderer = {
    drawBraziers,
    drawProjectiles,
    drawSlashTrails,
    drawParticles,
    drawAmbientEmbers,
    drawAtmosphereVignette
  };
})();
