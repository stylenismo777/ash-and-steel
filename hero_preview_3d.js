(() => {
  'use strict';

  // Предзагрузка фото лица для 360°-модели Падшего Паладина (секретный герой «Свои герои»)
  const fpFaceImg = new Image();
  fpFaceImg.src = 'assets/fallen_paladin_face.jpg';

  // Предзагрузка фото лица для 360°-модели Waxidd (секретный герой «Свои герои»)
  const waxiddFaceImg = new Image();
  waxiddFaceImg.src = 'assets/waxidd_face.jpg';

  // Предзагрузка фото лица для 360°-модели Stylenismo (секретный герой «Свои герои»)
  const stylenismoFaceImg = new Image();
  stylenismoFaceImg.src = 'assets/stylenismo_face.jpg';

  // ============================================================================
  // ДЕТАЛИЗИРОВАННЫЙ 2.5D-РЕНДЕР СТОЯЧЕЙ МОДЕЛЬКИ ГЕРОЯ (ЧЕСТНАЯ 3D-ПРОЕКЦИЯ 360°)
  // ============================================================================
  function drawHeroFullBody(ctx, w, h, heroId, yaw, time) {
    const hero = window.HeroCatalog.getHero(heroId);
    const col = hero.colors;
    const cx = w * 0.5;
    const baseY = h * 0.855;

    ctx.clearRect(0, 0, w, h);

    // Классовые цвета атмосферы и частиц
    const auraMap = {
      knight: { bg: 'rgba(92, 104, 120, 0.26)', glow: 'rgba(154, 167, 184, 0.44)', spark: '188, 200, 214' },
      assassin: { bg: 'rgba(28, 56, 94, 0.34)', glow: 'rgba(56, 189, 248, 0.58)', spark: '125, 211, 252' },
      spearman: { bg: 'rgba(143, 38, 38, 0.24)', glow: 'rgba(214, 152, 82, 0.45)', spark: '226, 142, 82' },
      berserker: { bg: 'rgba(154, 34, 28, 0.30)', glow: 'rgba(220, 58, 42, 0.52)', spark: '238, 72, 54' },
      archer: { bg: 'rgba(30, 62, 46, 0.30)', glow: 'rgba(104, 188, 134, 0.42)', spark: '124, 206, 148' },
      mage: { bg: 'rgba(158, 42, 27, 0.36)', glow: 'rgba(217, 83, 30, 0.62)', spark: '229, 168, 35' },
      samurai: { bg: 'rgba(30, 107, 123, 0.32)', glow: 'rgba(72, 218, 224, 0.52)', spark: '88, 228, 232' },
      gojo: { bg: 'rgba(26, 78, 138, 0.34)', glow: 'rgba(90, 200, 255, 0.58)', spark: '122, 230, 255' },
      sukuna: { bg: 'rgba(138, 16, 36, 0.34)', glow: 'rgba(255, 42, 74, 0.58)', spark: '255, 74, 98' },
      mahoraga: { bg: 'rgba(128, 98, 28, 0.32)', glow: 'rgba(238, 192, 68, 0.56)', spark: '255, 224, 118' },
      itadori: { bg: 'rgba(136, 26, 48, 0.34)', glow: 'rgba(255, 86, 112, 0.56)', spark: '255, 134, 152' },
      toji: { bg: 'rgba(66, 36, 98, 0.34)', glow: 'rgba(134, 212, 255, 0.54)', spark: '164, 146, 255' },
      mahito: { bg: 'rgba(84, 34, 132, 0.36)', glow: 'rgba(192, 132, 252, 0.56)', spark: '216, 180, 254' },
      kashimo: { bg: 'rgba(22, 92, 124, 0.36)', glow: 'rgba(96, 239, 255, 0.60)', spark: '125, 245, 255' },
      hakari: { bg: 'rgba(20, 96, 56, 0.36)', glow: 'rgba(74, 222, 128, 0.60)', spark: '250, 204, 21' },
      yuta: { bg: 'rgba(116, 46, 112, 0.34)', glow: 'rgba(244, 114, 182, 0.58)', spark: '249, 168, 212' },
      geto: { bg: 'rgba(66, 24, 108, 0.38)', glow: 'rgba(168, 85, 247, 0.60)', spark: '216, 180, 254' },
      fallen_paladin: { bg: 'rgba(72, 18, 116, 0.40)', glow: 'rgba(168, 85, 247, 0.64)', spark: '232, 121, 249' },
      waxidd: { bg: 'rgba(138, 34, 18, 0.38)', glow: 'rgba(255, 102, 42, 0.62)', spark: '255, 148, 72' },
      stylenismo: { bg: 'rgba(84, 24, 146, 0.42)', glow: 'rgba(192, 132, 252, 0.68)', spark: '216, 180, 254' }
    };
    const aura = auraMap[hero.id] || auraMap.knight;

    // Глубокий атмосферный фон с верхним лучом света
    const bgGrad = ctx.createRadialGradient(cx, h * 0.42, 8, cx, h * 0.48, w * 0.72);
    bgGrad.addColorStop(0, aura.bg);
    bgGrad.addColorStop(0.55, 'rgba(14, 13, 17, 0.88)');
    bgGrad.addColorStop(1, 'rgba(6, 6, 9, 0.99)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Мягкий объёмный луч света сверху
    ctx.save();
    const beamGrad = ctx.createLinearGradient(cx, 0, cx, baseY);
    beamGrad.addColorStop(0, aura.bg);
    beamGrad.addColorStop(0.7, 'rgba(255, 238, 210, 0.03)');
    beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 42, 0);
    ctx.lineTo(cx + 42, 0);
    ctx.lineTo(cx + 96, baseY + 12);
    ctx.lineTo(cx - 96, baseY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Честная 3D-проекция локальных координат:
    // lx: вправо (+), влево (-); ly: вверх (-); lz: вперёд к взгляду (+), назад к спине (-)
    const isAssassinHero = hero.id === 'assassin';
    const isMageHero = hero.id === 'mage';
    const isKnightHero = hero.id === 'knight';
    const isSpearmanHero = hero.id === 'spearman';
    const isBerserkerHero = hero.id === 'berserker';
    const isArcherHero = hero.id === 'archer';
    const isSamuraiHero = hero.id === 'samurai';
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const scale =
      hero.id === 'mahoraga'
        ? 1.1
        : hero.id === 'toji'
          ? 1.04
          : hero.id === 'sukuna'
            ? 1.03
            : hero.id === 'gojo'
              ? 1.02
              : hero.id === 'itadori' || hero.id === 'mahito' || hero.id === 'kashimo' || hero.id === 'yuta'
                ? 1.01
                : hero.id === 'hakari' || hero.id === 'geto'
                  ? 1.04
                  : hero.id === 'fallen_paladin'
                    ? 1.08
                    : hero.id === 'waxidd'
                      ? 1.03
                      : hero.id === 'stylenismo'
                        ? 1.04
                        : isBerserkerHero
                  ? 1.09
                  : isAssassinHero
                    ? 0.94
                    : isArcherHero
                      ? 0.97
                      : 1.0;
    const breath = isAssassinHero
      ? Math.sin(time * 3.1) * 3.0
      : isMageHero
        ? Math.sin(time * 2.2) * 2.8
        : isBerserkerHero
          ? Math.sin(time * 2.05) * 3.5
          : isKnightHero
            ? Math.sin(time * 1.85) * 1.9
            : isSpearmanHero
              ? Math.sin(time * 2.45) * 2.1
              : isArcherHero
                ? Math.sin(time * 2.85) * 2.3
                : isSamuraiHero
                  ? Math.sin(time * 1.75) * 1.7
                  : Math.sin(time * 2.5) * 2.1;
    const sway = isAssassinHero
      ? Math.sin(time * 2.1) * 2.6 + Math.sin(time * 4.2) * 0.65
      : isMageHero
        ? Math.sin(time * 1.55) * 2.4 + Math.sin(time * 3.1) * 0.55
        : isKnightHero
          ? Math.sin(time * 1.45) * 2.1
          : isSpearmanHero
            ? Math.sin(time * 2.25) * 2.8 + Math.sin(time * 4.5) * 0.7
            : isBerserkerHero
              ? Math.sin(time * 1.7) * 2.6
              : isArcherHero
                ? Math.sin(time * 2.1) * 2.3
                : Math.sin(time * 1.4) * 1.6;
    const bodySwayX = isAssassinHero
      ? Math.sin(time * 1.85) * 2.2
      : isMageHero
        ? Math.sin(time * 1.4) * 2.0
        : isBerserkerHero
          ? Math.sin(time * 1.65) * 2.6
          : isArcherHero
            ? Math.sin(time * 1.9) * 1.9
            : isKnightHero
              ? Math.sin(time * 1.2) * 0.9
              : isSpearmanHero
                ? Math.sin(time * 1.55) * 1.2
                : isSamuraiHero
                  ? Math.sin(time * 1.15) * 0.85
                  : 0;
    const assassinBounce = isAssassinHero ? Math.sin(time * 3.1) * 1.9 : 0;
    const assassinRoll = isAssassinHero ? Math.sin(time * 1.85 + 0.5) * 2.1 : 0;
    const archerBounce = isArcherHero ? Math.sin(time * 2.85) * 1.4 : 0;
    const berserkerRoll = isBerserkerHero ? Math.sin(time * 1.65 + 0.4) * 2.5 : 0;

    const proj = (lx, ly, lz) => {
      const rx = (lx * cosY + lz * sinY) * scale;
      const rz = -lx * sinY + lz * cosY;
      const sy = baseY + ly * scale + rz * 0.095;
      return { x: cx + rx, y: sy, z: rz };
    };

    // Резной каменный пьедестал с руническим ободом и мягким свечением
    ctx.save();
    // Внешняя тень пьедестала
    const shadowG = ctx.createRadialGradient(cx, baseY + 13, 12, cx, baseY + 13, 98);
    shadowG.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
    shadowG.addColorStop(0.7, 'rgba(0, 0, 0, 0.45)');
    shadowG.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowG;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 14, 96, 26, 0, 0, TAU);
    ctx.fill();

    // Объёмная боковая грань пьедестала
    const rimGrad = ctx.createLinearGradient(cx - 76, baseY, cx + 76, baseY);
    rimGrad.addColorStop(0, '#141216');
    rimGrad.addColorStop(0.35, '#2c272e');
    rimGrad.addColorStop(0.65, '#3b3438');
    rimGrad.addColorStop(1, '#121014');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 12, 76, 18, 0, 0, PI);
    ctx.lineTo(cx - 76, baseY + 5);
    ctx.ellipse(cx, baseY + 5, 76, 18, 0, PI, 0, true);
    ctx.closePath();
    ctx.fill();

    // Верхняя плита пьедестала
    const topGrad = ctx.createRadialGradient(cx - 12, baseY + 1, 6, cx, baseY + 5, 78);
    topGrad.addColorStop(0, '#342f36');
    topGrad.addColorStop(0.6, '#211e24');
    topGrad.addColorStop(1, '#151318');
    ctx.fillStyle = topGrad;
    ctx.strokeStyle = '#6c5c4c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 5, 76, 18, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Внутреннее руническое кольцо с классовым свечением
    const ringPulse = 0.55 + 0.35 * Math.sin(time * 3.1);
    ctx.strokeStyle = aura.glow;
    ctx.globalAlpha = ringPulse;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 5, 58, 13.5, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Контактная тень героя на пьедестале
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, 34 * scale, 9 * scale, 0, 0, TAU);
    ctx.fill();

    // Золотая стрелка направления взгляда
    const arrowTip = proj(0, 5 / scale, 66 / scale);
    const arrowL = proj(-8 / scale, 5 / scale, 50 / scale);
    const arrowR = proj(8 / scale, 5 / scale, 50 / scale);
    ctx.fillStyle = col.trim || '#e8ba6c';
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(arrowTip.x, arrowTip.y);
    ctx.lineTo(arrowL.x, arrowL.y);
    ctx.lineTo(arrowR.x, arrowR.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Парящие классовые искры / пепел
    for (let i = 0; i < 14; i++) {
      const phase = (time * (0.38 + (i % 3) * 0.14) + i * 0.27) % 1;
      const px = cx + Math.sin(time * (1.1 + (i % 4) * 0.2) + i * 1.9) * (62 + (i % 3) * 16);
      const py = baseY - phase * 245;
      const alpha = Math.sin(phase * PI) * 0.68;
      const sz = 1.6 + (i % 3) * 0.8;
      ctx.fillStyle = `rgba(${aura.spark}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, TAU);
      ctx.fill();
    }

    // 360°-модели секретных героев «Магической битвы» (Пакеты 1–4)
    if (
      hero.id === 'gojo' ||
      hero.id === 'sukuna' ||
      hero.id === 'mahoraga' ||
      hero.id === 'itadori' ||
      hero.id === 'toji' ||
      hero.id === 'mahito' ||
      hero.id === 'kashimo' ||
      hero.id === 'hakari' ||
      hero.id === 'yuta' ||
      hero.id === 'geto'
    ) {
      drawJjkHeroFullBody(ctx, hero.id, cx, baseY, scale, yaw, sinY, cosY, time, proj);
      return;
    }

    // 360°-модель Падшего Паладина (секретная группа «Свои герои») с реальным фото лица
    if (hero.id === 'fallen_paladin') {
      drawFallenPaladinFullBody(ctx, cx, baseY, scale, yaw, sinY, cosY, time, proj);
      return;
    }

    // 360°-модель Waxidd (секретная группа «Свои герои») с реальным фото лица и пороховой бочкой
    if (hero.id === 'waxidd') {
      drawWaxiddFullBody(ctx, cx, baseY, scale, yaw, sinY, cosY, time, proj);
      return;
    }

    // 360°-модель Stylenismo (секретная группа «Свои герои») — Повелитель Гравитации с левитацией и реальным фото лица
    if (hero.id === 'stylenismo') {
      drawStylenismoFullBody(ctx, cx, baseY, scale, yaw, sinY, cosY, time, proj);
      return;
    }

    // Ключевые точки скелета
    const hipY = (isAssassinHero ? -64 + assassinBounce * 0.65 : isArcherHero ? -65 + archerBounce * 0.6 : -66) + breath * 0.25;
    const chestY = (isAssassinHero ? -121 + assassinBounce * 0.85 : isArcherHero ? -123 + archerBounce * 0.8 : -124) + breath;
    const headY = (isAssassinHero ? -161 + assassinBounce * 0.9 : isArcherHero ? -163 + archerBounce * 0.85 : -164) + breath * 1.1;

    // Колчан со стрелами за спиной у Лучника Тени (чётко виден сбоку, со спины и оперение над плечом спереди)
    const drawQuiver = () => {
      if (hero.id !== 'archer') return;
      const qTop = proj(14 + bodySwayX * 0.55, chestY - 12, -17);
      const qBot = proj(-10 + bodySwayX * 0.35, hipY + 2, -17);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Диагональный кожаный ремень колчана на спине
      if (cosY < 0.25) {
        const strapTop = proj(-16 + bodySwayX * 0.5, chestY - 2, -14);
        const strapBot = proj(12 + bodySwayX * 0.35, hipY + 4, -14);
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 6.2 * scale;
        ctx.beginPath();
        ctx.moveTo(strapTop.x, strapTop.y);
        ctx.lineTo(strapBot.x, strapBot.y);
        ctx.stroke();
        ctx.strokeStyle = '#3A3530';
        ctx.lineWidth = 3.4 * scale;
        ctx.beginPath();
        ctx.moveTo(strapTop.x, strapTop.y);
        ctx.lineTo(strapBot.x, strapBot.y);
        ctx.stroke();
      }

      // Оперения стрел (торчат веером из горловины колчана)
      const arrowOffsets = [
        { ox: -5.5, oy: -23, oz: -18, lean: -5 },
        { ox: -2.0, oy: -27, oz: -19, lean: -2 },
        { ox: 1.8, oy: -28, oz: -18, lean: 2 },
        { ox: 5.2, oy: -24, oz: -17, lean: 5 },
        { ox: 8.2, oy: -20, oz: -18, lean: 8 }
      ];
      for (let i = 0; i < arrowOffsets.length; i++) {
        const a = arrowOffsets[i];
        const fTip = proj(16 + a.ox + bodySwayX * 0.55, chestY + a.oy, a.oz);
        const fBase = proj(14 + a.ox * 0.35 + bodySwayX * 0.55, chestY - 10, -17);
        // Древко стрелы
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 2.8 * scale;
        ctx.beginPath();
        ctx.moveTo(fBase.x, fBase.y);
        ctx.lineTo(fTip.x, fTip.y);
        ctx.stroke();
        ctx.strokeStyle = '#9E8566';
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        ctx.moveTo(fBase.x, fBase.y);
        ctx.lineTo(fTip.x, fTip.y);
        ctx.stroke();

        // Тёмно-зелёное охотничье оперение (#1E2D24 / #3B5C47)
        const dx = fTip.x - fBase.x;
        const dy = fTip.y - fBase.y;
        const ang = Math.atan2(dy, dx);
        ctx.save();
        ctx.translate(fTip.x, fTip.y);
        ctx.rotate(ang);
        ctx.fillStyle = i % 2 === 0 ? '#2D4738' : '#1E2D24';
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(1.5, 0);
        ctx.lineTo(-7.5 * scale, -3.4 * scale);
        ctx.lineTo(-10.5 * scale, -1.6 * scale);
        ctx.lineTo(-4.5 * scale, 0);
        ctx.lineTo(-10.5 * scale, 1.6 * scale);
        ctx.lineTo(-7.5 * scale, 3.4 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Корпус кожаного колчана (#3A3530) с чётким контуром
      ctx.strokeStyle = '#0E1110';
      ctx.lineWidth = 15.5 * scale;
      ctx.beginPath();
      ctx.moveTo(qTop.x, qTop.y);
      ctx.lineTo(qBot.x, qBot.y);
      ctx.stroke();

      ctx.strokeStyle = '#3A3530';
      ctx.lineWidth = 11.2 * scale;
      ctx.beginPath();
      ctx.moveTo(qTop.x, qTop.y);
      ctx.lineTo(qBot.x, qBot.y);
      ctx.stroke();

      // Светлый блик и фактура кожи по краю колчана
      ctx.strokeStyle = '#574D45';
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.moveTo(qTop.x - 1.8, qTop.y + 1);
      ctx.lineTo(qBot.x - 1.8, qBot.y - 1);
      ctx.stroke();

      // Кожаные обручи-ремешки и горловина колчана
      for (const t of [0.12, 0.45, 0.78]) {
        const rx = qTop.x + (qBot.x - qTop.x) * t;
        const ry = qTop.y + (qBot.y - qTop.y) * t;
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 3.2 * scale;
        ctx.beginPath();
        ctx.moveTo(rx - 5.2 * scale, ry - 2.6 * scale);
        ctx.lineTo(rx + 5.2 * scale, ry + 2.6 * scale);
        ctx.stroke();
        ctx.strokeStyle = t === 0.12 ? '#6B5E52' : '#26221F';
        ctx.lineWidth = 1.6 * scale;
        ctx.beginPath();
        ctx.moveTo(rx - 4.8 * scale, ry - 2.4 * scale);
        ctx.lineTo(rx + 4.8 * scale, ry + 2.4 * scale);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Многослойный плащ со складками и каймой
    const drawCloak = () => {
      const topL = proj(-21 + bodySwayX * 0.65, chestY - 4, -12);
      const topR = proj(21 + bodySwayX * 0.65, chestY - 4, -12);
      const mageWaveL = isMageHero ? Math.sin(time * 2.2 + 0.4) * 2.8 : 0;
      const mageWaveR = isMageHero ? Math.sin(time * 2.2 + 1.9) * 2.8 : 0;
      const mageWaveC = isMageHero ? Math.sin(time * 2.5 + 1.1) * 2.6 : 0;
      const botL = proj(-29 + sway * 0.85 + mageWaveL, -10 + (isMageHero ? Math.cos(time * 2.2) * 1.4 : 0), -24);
      const botR = proj(29 + sway * 0.85 + mageWaveR, -10 + (isMageHero ? Math.cos(time * 2.2 + 1.5) * 1.4 : 0), -24);
      const midL = proj(-26 + sway * 0.45 + mageWaveL * 0.45, hipY + 12, -19);
      const midR = proj(26 + sway * 0.45 + mageWaveR * 0.45, hipY + 12, -19);
      const botC = proj(sway * 0.9 + mageWaveC, -6 + (isMageHero ? Math.sin(time * 2.6) * 1.2 : 0), -26);

      ctx.save();
      const isMage = hero.id === 'mage';
      const isAssassin = hero.id === 'assassin';

      if (isAssassin) {
        // Многослойный рваный плащ Ассасина Сумерек (#191F2C / #2A3548 / #12151C) с живым колыханием
        const cloakG = ctx.createLinearGradient(cx, chestY + baseY, cx, baseY - 6);
        cloakG.addColorStop(0, '#2A3548');
        cloakG.addColorStop(0.28, '#191F2C');
        cloakG.addColorStop(0.76, '#141923');
        cloakG.addColorStop(1, '#12151C');

        const wL = Math.sin(time * 2.7) * 3.1;
        const w1 = Math.sin(time * 2.9 + 0.9) * 2.8;
        const w2 = Math.sin(time * 2.6 + 1.8) * 3.2;
        const w3 = Math.sin(time * 3.0 + 2.7) * 2.7;
        const w4 = Math.sin(time * 2.8 + 3.5) * 3.0;
        const wR = Math.sin(time * 2.7 + 4.2) * 3.1;

        const botL2 = proj(-31 + sway * 0.95 + wL, -7 + Math.cos(time * 2.7) * 1.5, -25);
        const botR2 = proj(31 + sway * 0.95 + wR, -7 + Math.cos(time * 2.7 + 2.0) * 1.5, -25);
        const tear1 = proj(-18 + sway * 0.9 + w1, -18 + Math.sin(time * 3.1 + 0.6) * 1.4, -24);
        const tear2 = proj(-8 + sway * 0.95 + w2, -4 + Math.cos(time * 2.8 + 1.2) * 1.7, -26);
        const tear3 = proj(4 + sway * 0.92 + w3, -15 + Math.sin(time * 3.2 + 2.1) * 1.4, -25);
        const tear4 = proj(16 + sway * 0.92 + w4, -5 + Math.cos(time * 2.9 + 2.9) * 1.6, -25);

        // Внутренний тёмный слой подкладки для объёма с боков и со спины
        ctx.fillStyle = '#12151C';
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(topL.x, topL.y + 2);
        ctx.lineTo(topR.x, topR.y + 2);
        ctx.quadraticCurveTo(midR.x + 2, midR.y + 3, botR2.x + 2, botR2.y + 4);
        ctx.lineTo(tear4.x, tear4.y + 4);
        ctx.lineTo(tear3.x, tear3.y + 3);
        ctx.lineTo(tear2.x, tear2.y + 5);
        ctx.lineTo(tear1.x, tear1.y + 3);
        ctx.lineTo(botL2.x - 2, botL2.y + 4);
        ctx.quadraticCurveTo(midL.x - 2, midL.y + 3, topL.x, topL.y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Основное полотно плаща с рваным силуэтом
        ctx.fillStyle = cloakG;
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(topL.x, topL.y);
        ctx.lineTo(topR.x, topR.y);
        ctx.quadraticCurveTo(midR.x, midR.y, botR2.x, botR2.y);
        ctx.lineTo(tear4.x, tear4.y);
        ctx.lineTo(tear3.x, tear3.y);
        ctx.lineTo(tear2.x, tear2.y);
        ctx.lineTo(tear1.x, tear1.y);
        ctx.lineTo(botL2.x, botL2.y);
        ctx.quadraticCurveTo(midL.x, midL.y, topL.x, topL.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Фактурные складки и мягкий холодный рефлекс по граням ткани
        for (const f of [0.22, 0.44, 0.64, 0.82]) {
          const sx = topL.x + (topR.x - topL.x) * f;
          const sy = topL.y + (topR.y - topL.y) * f + 5;
          const ex = botL2.x + (botR2.x - botL2.x) * f;
          const ey = botL2.y + (botR2.y - botL2.y) * f - 8;
          ctx.strokeStyle = 'rgba(13, 17, 23, 0.56)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(42, 53, 72, 0.45)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(sx + 1.6, sy + 2);
          ctx.lineTo(ex + 1.6, ey - 3);
          ctx.stroke();
        }

        // Верхняя наплечная накидка-пелерина со складками (отлично читается со спины и сбоку)
        const capeWave = Math.sin(time * 2.4 + 0.5) * 1.9;
        const capeL = proj(-25 + sway * 0.25 + capeWave * 0.6, chestY + 24 + assassinRoll * 0.35, -15);
        const capeC = proj(sway * 0.38 + capeWave, chestY + 34, -18);
        const capeR = proj(25 + sway * 0.25 + capeWave * 0.6, chestY + 22 - assassinRoll * 0.35, -15);
        const capeG = ctx.createLinearGradient(cx, chestY + baseY - 6, cx, chestY + baseY + 36);
        capeG.addColorStop(0, '#2A3548');
        capeG.addColorStop(0.65, '#191F2C');
        capeG.addColorStop(1, '#12151C');
        ctx.fillStyle = capeG;
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(topL.x - 1, topL.y - 1);
        ctx.lineTo(topR.x + 1, topR.y - 1);
        ctx.quadraticCurveTo(capeR.x + 3, (topR.y + capeR.y) * 0.5, capeR.x, capeR.y);
        ctx.lineTo(capeC.x + 6, capeC.y - 6);
        ctx.lineTo(capeC.x, capeC.y + 3);
        ctx.lineTo(capeC.x - 7, capeC.y - 5);
        ctx.lineTo(capeL.x, capeL.y);
        ctx.quadraticCurveTo(capeL.x - 3, (topL.y + capeL.y) * 0.5, topL.x - 1, topL.y - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки на пелерине
        ctx.strokeStyle = 'rgba(13, 17, 23, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(topL.x + (topR.x - topL.x) * 0.35, topL.y + 3);
        ctx.lineTo(capeC.x - 5, capeC.y - 6);
        ctx.moveTo(topL.x + (topR.x - topL.x) * 0.68, topL.y + 3);
        ctx.lineTo(capeC.x + 5, capeC.y - 7);
        ctx.stroke();

        ctx.restore();
        return;
      }

      if (hero.id === 'knight') {
        // Угольно-чёрный тяжёлый рваный плащ Рыцаря Пепла (#2A2C32 -> #14161A) с плавным колыханием
        const wL = Math.sin(time * 1.6) * 2.2;
        const wM = Math.sin(time * 1.8 + 1.1) * 2.0;
        const wR = Math.sin(time * 1.6 + 2.3) * 2.2;
        const kBotL = proj(-32 + sway * 0.8 + wL, -9 + Math.cos(time * 1.6) * 1.0, -25);
        const kBotR = proj(32 + sway * 0.8 + wR, -9 + Math.cos(time * 1.6 + 2.1) * 1.0, -25);
        const kTear1 = proj(-17 + sway * 0.75 + wM * 0.7, -18, -24);
        const kTear2 = proj(-4 + sway * 0.85 + wM, -5, -26);
        const kTear3 = proj(10 + sway * 0.8 + wM * 0.8, -16, -25);
        const kTear4 = proj(21 + sway * 0.82 + wR * 0.7, -6, -25);

        const kCloakG = ctx.createLinearGradient(cx, chestY + baseY, cx, baseY - 6);
        kCloakG.addColorStop(0, '#2A2C32');
        kCloakG.addColorStop(0.55, '#1D1F24');
        kCloakG.addColorStop(1, '#121418');
        ctx.fillStyle = kCloakG;
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(topL.x, topL.y);
        ctx.lineTo(topR.x, topR.y);
        ctx.quadraticCurveTo(midR.x + 2, midR.y, kBotR.x, kBotR.y);
        ctx.lineTo(kTear4.x, kTear4.y);
        ctx.lineTo(kTear3.x, kTear3.y);
        ctx.lineTo(kTear2.x, kTear2.y);
        ctx.lineTo(kTear1.x, kTear1.y);
        ctx.lineTo(kBotL.x, kBotL.y);
        ctx.quadraticCurveTo(midL.x - 2, midL.y, topL.x, topL.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Глубокие вертикальные складки тяжёлой ткани
        for (const f of [0.22, 0.45, 0.68, 0.84]) {
          const sx = topL.x + (topR.x - topL.x) * f;
          const sy = topL.y + (topR.y - topL.y) * f + 5;
          const ex = kBotL.x + (kBotR.x - kBotL.x) * f;
          const ey = kBotL.y + (kBotR.y - kBotL.y) * f - 8;
          ctx.strokeStyle = 'rgba(10, 12, 16, 0.58)';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(92, 102, 116, 0.32)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(sx + 1.8, sy + 2);
          ctx.lineTo(ex + 1.8, ey - 3);
          ctx.stroke();
        }

        // Тонкий пепельно-стальной кант у плеч плаща
        ctx.strokeStyle = 'rgba(154, 167, 184, 0.56)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(topL.x + 2, topL.y + 3);
        ctx.quadraticCurveTo((topL.x + topR.x) * 0.5, topL.y + 9, topR.x - 2, topR.y + 3);
        ctx.stroke();

        ctx.restore();
        return;
      }

      if (hero.id === 'spearman') {
        // Алый плащ-шарф Копейщика Пепла (#8F2626), перекинутый через плечо и живо развевающийся
        const w1 = Math.sin(time * 2.8) * 3.8;
        const w2 = Math.sin(time * 3.1 + 1.2) * 3.2;
        const w3 = Math.sin(time * 2.6 + 2.4) * 3.6;
        const sTopL = proj(-20 + bodySwayX * 0.6, chestY - 5, -12);
        const sTopR = proj(18 + bodySwayX * 0.6, chestY - 2, -12);
        const sMidL = proj(-27 + sway * 0.75 + w1 * 0.5, hipY + 8, -20);
        const sMidR = proj(16 + sway * 0.6 + w2 * 0.5, hipY + 2, -18);
        const sBotL = proj(-34 + sway * 1.1 + w1, -18 + Math.cos(time * 2.8) * 1.8, -26);
        const sBotC = proj(-8 + sway * 1.0 + w2, -12 + Math.sin(time * 3.0) * 1.6, -25);
        const sBotR = proj(18 + sway * 0.9 + w3, -24 + Math.cos(time * 2.6 + 1.4) * 1.5, -23);

        const spCloakG = ctx.createLinearGradient(cx, chestY + baseY, cx, baseY - 12);
        spCloakG.addColorStop(0, '#A32D2D');
        spCloakG.addColorStop(0.55, '#8F2626');
        spCloakG.addColorStop(1, '#521515');
        ctx.fillStyle = spCloakG;
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sTopL.x, sTopL.y);
        ctx.lineTo(sTopR.x, sTopR.y);
        ctx.quadraticCurveTo(sMidR.x, sMidR.y, sBotR.x, sBotR.y);
        ctx.lineTo((sBotR.x + sBotC.x) * 0.5, sBotC.y - 7);
        ctx.lineTo(sBotC.x, sBotC.y);
        ctx.lineTo((sBotC.x + sBotL.x) * 0.5, sBotL.y - 5);
        ctx.lineTo(sBotL.x, sBotL.y);
        ctx.quadraticCurveTo(sMidL.x, sMidL.y, sTopL.x, sTopL.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки ткани алого плаща
        ctx.strokeStyle = 'rgba(28, 8, 8, 0.48)';
        ctx.lineWidth = 1.5;
        for (const f of [0.25, 0.52, 0.78]) {
          ctx.beginPath();
          ctx.moveTo(sTopL.x + (sTopR.x - sTopL.x) * f, sTopL.y + (sTopR.y - sTopL.y) * f + 4);
          ctx.lineTo(sBotL.x + (sBotR.x - sBotL.x) * f, sBotL.y + (sBotR.y - sBotL.y) * f - 6);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (hero.id === 'berserker') {
        // Короткая меховая шкура на верхней части спины и плечах (открытая мускулистая спина снизу)
        const furTopL = proj(-26 + bodySwayX * 0.65, chestY - 9, -11);
        const furTopR = proj(22 + bodySwayX * 0.65, chestY - 7, -11);
        const furBotR = proj(18 + sway * 0.35, chestY + 26, -15);
        const furBotC = proj(-3 + sway * 0.4, chestY + 34, -16);
        const furBotL = proj(-28 + sway * 0.45, chestY + 28, -15);

        const furG = ctx.createLinearGradient(cx, chestY + baseY - 12, cx, chestY + baseY + 36);
        furG.addColorStop(0, '#7A5B44');
        furG.addColorStop(0.55, '#5C4332');
        furG.addColorStop(1, '#3A291E');
        ctx.fillStyle = furG;
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(furTopL.x, furTopL.y);
        ctx.lineTo(furTopR.x, furTopR.y);
        ctx.lineTo(furBotR.x, furBotR.y);
        ctx.lineTo((furBotR.x + furBotC.x) * 0.5, furBotC.y - 6);
        ctx.lineTo(furBotC.x, furBotC.y);
        ctx.lineTo((furBotC.x + furBotL.x) * 0.5, furBotL.y - 7);
        ctx.lineTo(furBotL.x, furBotL.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Фактура меха
        ctx.strokeStyle = 'rgba(145, 114, 86, 0.42)';
        ctx.lineWidth = 1.3;
        for (const f of [0.2, 0.4, 0.6, 0.8]) {
          const fx = furTopL.x + (furTopR.x - furTopL.x) * f;
          const fy = furTopL.y + 6;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (f - 0.5) * 6, fy + 16 * scale);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (hero.id === 'archer') {
        // Глубокий лесной зелёный плащ Лучника Тени (#1E2D24) с рваным охотничьим подолом
        const wL = Math.sin(time * 2.2) * 2.6;
        const wC = Math.sin(time * 2.4 + 1.2) * 2.4;
        const wR = Math.sin(time * 2.2 + 2.5) * 2.6;
        const aBotL = proj(-29 + sway * 0.85 + wL, -11 + Math.cos(time * 2.2) * 1.2, -24);
        const aBotR = proj(29 + sway * 0.85 + wR, -11 + Math.cos(time * 2.2 + 2.1) * 1.2, -24);
        const aT1 = proj(-15 + sway * 0.82 + wC * 0.7, -18, -24);
        const aT2 = proj(-2 + sway * 0.88 + wC, -6, -25);
        const aT3 = proj(13 + sway * 0.84 + wC * 0.8, -16, -24);

        const aCloakG = ctx.createLinearGradient(cx, chestY + baseY, cx, baseY - 8);
        aCloakG.addColorStop(0, '#293D31');
        aCloakG.addColorStop(0.45, '#1E2D24');
        aCloakG.addColorStop(1, '#101813');
        ctx.fillStyle = aCloakG;
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(topL.x, topL.y);
        ctx.lineTo(topR.x, topR.y);
        ctx.quadraticCurveTo(midR.x, midR.y, aBotR.x, aBotR.y);
        ctx.lineTo(aT3.x, aT3.y);
        ctx.lineTo(aT2.x, aT2.y);
        ctx.lineTo(aT1.x, aT1.y);
        ctx.lineTo(aBotL.x, aBotL.y);
        ctx.quadraticCurveTo(midL.x, midL.y, topL.x, topL.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки ткани
        for (const f of [0.24, 0.48, 0.72]) {
          const sx = topL.x + (topR.x - topL.x) * f;
          const sy = topL.y + (topR.y - topL.y) * f + 5;
          const ex = aBotL.x + (aBotR.x - aBotL.x) * f;
          const ey = aBotL.y + (aBotR.y - aBotL.y) * f - 7;
          ctx.strokeStyle = 'rgba(10, 15, 12, 0.52)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(54, 82, 65, 0.35)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(sx + 1.5, sy + 2);
          ctx.lineTo(ex + 1.5, ey - 3);
          ctx.stroke();
        }

        // Наплечная охотничья пелерина со складками
        const pWave = Math.sin(time * 2.0 + 0.5) * 1.5;
        const pL = proj(-24 + sway * 0.25 + pWave * 0.5, chestY + 22, -15);
        const pC = proj(sway * 0.35 + pWave, chestY + 30, -17);
        const pR = proj(24 + sway * 0.25 + pWave * 0.5, chestY + 22, -15);
        ctx.fillStyle = '#24362B';
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(topL.x - 1, topL.y - 1);
        ctx.lineTo(topR.x + 1, topR.y - 1);
        ctx.quadraticCurveTo(pR.x + 2, (topR.y + pR.y) * 0.5, pR.x, pR.y);
        ctx.quadraticCurveTo(pC.x, pC.y + 4, pL.x, pL.y);
        ctx.quadraticCurveTo(pL.x - 2, (topL.y + pL.y) * 0.5, topL.x - 1, topL.y - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
        return;
      }

      if (hero.id === 'samurai') {
        // У Самурая Пепла нет длинного плаща — за спиной только бирюзовый узел оби и короткие ленты (доспех виден на 360°)
        const knot = proj(bodySwayX * 0.4, hipY - 2, -15);
        const ribL = proj(-10 + sway * 0.65, hipY + 30 + Math.sin(time * 2.1) * 1.4, -19);
        const ribR = proj(10 + sway * 0.75, hipY + 34 + Math.cos(time * 2.1) * 1.4, -20);
        ctx.fillStyle = '#1E6B7B';
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 1.7;
        // Две развевающиеся бирюзовые ленты оби
        ctx.beginPath();
        ctx.moveTo(knot.x - 4 * scale, knot.y);
        ctx.quadraticCurveTo(knot.x - 9 * scale, (knot.y + ribL.y) * 0.5, ribL.x - 3 * scale, ribL.y);
        ctx.lineTo(ribL.x + 3 * scale, ribL.y - 2);
        ctx.quadraticCurveTo(knot.x - 2 * scale, (knot.y + ribL.y) * 0.5, knot.x + 1, knot.y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(knot.x + 4 * scale, knot.y);
        ctx.quadraticCurveTo(knot.x + 9 * scale, (knot.y + ribR.y) * 0.5, ribR.x + 3 * scale, ribR.y);
        ctx.lineTo(ribR.x - 3 * scale, ribR.y - 2);
        ctx.quadraticCurveTo(knot.x + 2 * scale, (knot.y + ribR.y) * 0.5, knot.x - 1, knot.y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Узел пояса оби
        ctx.fillStyle = '#258296';
        ctx.beginPath();
        ctx.ellipse(knot.x, knot.y, 7.5 * scale, 4.5 * scale, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        return;
      }

      const cloakG = ctx.createLinearGradient(cx, chestY + baseY, cx, baseY - 8);
      if (isMage) {
        cloakG.addColorStop(0, '#9E2A1B');
        cloakG.addColorStop(0.68, '#7A1E13');
        cloakG.addColorStop(0.9, '#3A1512');
        cloakG.addColorStop(1, '#221E1E');
      } else {
        cloakG.addColorStop(0, col.cloak);
        cloakG.addColorStop(0.7, col.cloak);
        cloakG.addColorStop(1, '#0b0a0d');
      }

      ctx.fillStyle = cloakG;
      ctx.strokeStyle = isMage ? '#161212' : '#0a090d';
      ctx.lineWidth = isMage ? 2.1 : 1.8;
      ctx.beginPath();
      ctx.moveTo(topL.x, topL.y);
      ctx.lineTo(topR.x, topR.y);
      ctx.quadraticCurveTo(midR.x, midR.y, botR.x, botR.y);
      if (hero.id === 'berserker' || hero.id === 'assassin') {
        // Рваный подол
        ctx.lineTo((botR.x + botC.x) * 0.5, botC.y - 7);
        ctx.lineTo(botC.x, botC.y + 2);
        ctx.lineTo((botL.x + botC.x) * 0.5, botC.y - 8);
        ctx.lineTo(botL.x, botL.y);
      } else if (isMage) {
        // Слегка обгорелый фигурный подол плаща Мага Огня
        ctx.lineTo((botR.x + botC.x) * 0.5, botC.y - 4);
        ctx.lineTo(botC.x, botC.y + 4);
        ctx.lineTo((botL.x + botC.x) * 0.5, botC.y - 4);
        ctx.lineTo(botL.x, botL.y);
      } else {
        ctx.quadraticCurveTo(botC.x, botC.y + 4, botL.x, botL.y);
      }
      ctx.quadraticCurveTo(midL.x, midL.y, topL.x, topL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Складки ткани
      ctx.strokeStyle = isMage ? 'rgba(22, 18, 18, 0.42)' : 'rgba(0, 0, 0, 0.36)';
      ctx.lineWidth = 1.4;
      for (const f of [0.3, 0.5, 0.7]) {
        ctx.beginPath();
        ctx.moveTo(topL.x + (topR.x - topL.x) * f, topL.y + (topR.y - topL.y) * f + 4);
        ctx.lineTo(botL.x + (botR.x - botL.x) * f, botL.y + (botR.y - botL.y) * f - 4);
        ctx.stroke();
      }

      // Классовая вышивка / кайма по низу плаща
      if (isMage) {
        // Пламенно-оранжевые языки узора по низу плаща (#D9531E)
        ctx.strokeStyle = '#D9531E';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(botL.x + 4, botL.y - 7);
        ctx.quadraticCurveTo((botL.x + botC.x) * 0.5, botC.y - 16, botC.x, botC.y - 4);
        ctx.quadraticCurveTo((botR.x + botC.x) * 0.5, botC.y - 16, botR.x - 4, botR.y - 7);
        ctx.stroke();

        // Золотая вышивка и V-образный рунический узор на спине (#E5A823)
        ctx.strokeStyle = '#E5A823';
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(botL.x + 5, botL.y - 11);
        ctx.quadraticCurveTo(botC.x, botC.y - 6, botR.x - 5, botR.y - 11);
        ctx.stroke();

        // Треугольная накидка на спине (при виде сзади)
        const capeMid = proj(sway * 0.25, chestY + 32, -16);
        ctx.beginPath();
        ctx.moveTo(topL.x + 2, topL.y + 5);
        ctx.lineTo(capeMid.x, capeMid.y);
        ctx.lineTo(topR.x - 2, topR.y + 5);
        ctx.stroke();
      } else if (hero.id === 'knight' || hero.id === 'samurai' || hero.id === 'spearman') {
        ctx.strokeStyle = col.trim;
        ctx.globalAlpha = 0.58;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(botL.x + 3, botL.y - 4);
        ctx.quadraticCurveTo(botC.x, botC.y, botR.x - 3, botR.y - 4);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Нога (бедро -> латный наколенник -> поножа -> сапог)
    const drawLeg = (side) => {
      const stanceWide = isAssassinHero ? 14 : isBerserkerHero ? 14.5 : isArcherHero ? 13 : 12;
      const kneeForward = isAssassinHero ? 7.5 + assassinBounce * 0.55 : isArcherHero ? 5.5 + archerBounce * 0.45 : 4;
      const hip = proj(side * stanceWide + bodySwayX * 0.35, hipY + 4, isAssassinHero ? -1 : 0);
      const knee = proj(side * (stanceWide + 1.5) + bodySwayX * 0.2, hipY + 30 + (isAssassinHero ? assassinBounce * 0.35 : isArcherHero ? archerBounce * 0.3 : 0), kneeForward);
      const ankle = proj(side * (stanceWide + (isAssassinHero ? 1 : 0)), -8, isAssassinHero ? -2 : -1);
      const toe = proj(side * (stanceWide + (isAssassinHero ? 1 : 0)), -3, 14);

      ctx.save();
      if (hero.id === 'mage') {
        // Тёмно-угольные штаны и кожаные сапоги Мага Огня (#221E1E)
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 13.5 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        ctx.strokeStyle = '#221E1E';
        ctx.lineWidth = 9.5 * scale;
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.stroke();

        ctx.strokeStyle = '#33241F';
        ctx.lineWidth = 9.0 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Сапог
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 10.5 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 3);
        ctx.lineTo(toe.x, toe.y);
        ctx.stroke();

        ctx.strokeStyle = '#3B2822';
        ctx.lineWidth = 6.5 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 2);
        ctx.lineTo(toe.x, toe.y - 0.5);
        ctx.stroke();

        ctx.fillStyle = '#E5A823';
        ctx.beginPath();
        ctx.arc(ankle.x, ankle.y - 4 * scale, 1.8 * scale, 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }

      if (hero.id === 'assassin') {
        // Тёмные облегающие штаны, угловатые наколенники и высокие кожаные сапоги Ассасина Сумерек
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 13.5 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Тёмно-угольные облегающие штаны (#12151C -> #191F2C)
        ctx.strokeStyle = '#191F2C';
        ctx.lineWidth = 9.4 * scale;
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.stroke();

        // Тонкий ремешок на бедре
        const thighMidX = (hip.x + knee.x) * 0.5;
        const thighMidY = (hip.y + knee.y) * 0.5;
        ctx.strokeStyle = '#2A3548';
        ctx.lineWidth = 2.0 * scale;
        ctx.beginPath();
        ctx.moveTo(thighMidX - 4.2 * scale, thighMidY - 1);
        ctx.lineTo(thighMidX + 4.2 * scale, thighMidY + 1);
        ctx.stroke();

        // Высокое голенище кожаного сапога с отворотом и ремешками
        ctx.strokeStyle = '#141822';
        ctx.lineWidth = 9.6 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y + 2 * scale);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Блик и ремешки голенища (#2A3548)
        ctx.strokeStyle = '#2A3548';
        ctx.lineWidth = 2.1 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x - 1.4, knee.y + 4 * scale);
        ctx.lineTo(ankle.x - 1.2, ankle.y - 3 * scale);
        ctx.stroke();

        for (const t of [0.35, 0.68]) {
          const bx = knee.x + (ankle.x - knee.x) * t;
          const by = knee.y + (ankle.y - knee.y) * t;
          ctx.strokeStyle = '#0D1117';
          ctx.lineWidth = 1.8 * scale;
          ctx.beginPath();
          ctx.moveTo(bx - 4.5 * scale, by - 0.8);
          ctx.lineTo(bx + 4.5 * scale, by + 0.8);
          ctx.stroke();
          ctx.strokeStyle = '#2A3548';
          ctx.lineWidth = 1.1 * scale;
          ctx.beginPath();
          ctx.moveTo(bx - 4.0 * scale, by - 1.2);
          ctx.lineTo(bx + 4.0 * scale, by + 0.4);
          ctx.stroke();
        }

        // Угловатый тёмный наколенник с ребром (#2A3548 / #191F2C)
        const kneeG = ctx.createRadialGradient(knee.x - 1.5, knee.y - 2, 1, knee.x, knee.y, 7.5 * scale);
        kneeG.addColorStop(0, '#36445C');
        kneeG.addColorStop(0.5, '#2A3548');
        kneeG.addColorStop(1, '#12151C');
        ctx.fillStyle = kneeG;
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y - 7.2 * scale);
        ctx.lineTo(knee.x + 6.4 * scale, knee.y - 1.5 * scale);
        ctx.lineTo(knee.x + 4.6 * scale, knee.y + 6.4 * scale);
        ctx.lineTo(knee.x, knee.y + 8.0 * scale);
        ctx.lineTo(knee.x - 4.6 * scale, knee.y + 6.4 * scale);
        ctx.lineTo(knee.x - 6.4 * scale, knee.y - 1.5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ступня сапога с тёмной окантовкой
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 10.2 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 3);
        ctx.lineTo(toe.x, toe.y);
        ctx.stroke();

        ctx.strokeStyle = '#191F2C';
        ctx.lineWidth = 6.2 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 2);
        ctx.lineTo(toe.x, toe.y - 0.5);
        ctx.stroke();

        // Тёмно-стальной мысок сапога
        ctx.fillStyle = '#2A3548';
        ctx.beginPath();
        ctx.arc(toe.x, toe.y - 0.5, 2.3 * scale, 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }

      if (hero.id === 'knight') {
        // Тёмные пластинчатые латы ног Рыцаря Пепла из воронёной стали (#2C323B / #1F2329) с холодным стальным кантом
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 15.2 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Стальные набедренники (#1F2329)
        ctx.strokeStyle = '#1F2329';
        ctx.lineWidth = 10.6 * scale;
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.stroke();

        // Стальные поножи (#2C323B) с холодным металлическим ребром
        ctx.strokeStyle = '#2C323B';
        ctx.lineWidth = 10.0 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(186, 200, 218, 0.42)';
        ctx.lineWidth = 2.0 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x - 1.4, knee.y + 3);
        ctx.lineTo(ankle.x - 1.4, ankle.y - 3);
        ctx.stroke();

        // Холодно-стальная окантовка по краю поножи
        ctx.strokeStyle = '#8F9BA9';
        ctx.lineWidth = 1.6 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x - 4.5 * scale, ankle.y - 2);
        ctx.lineTo(ankle.x + 4.5 * scale, ankle.y - 2);
        ctx.stroke();

        // Заострённый рыцарский наколенник из воронёной стали с холодным кантом
        const kG = ctx.createRadialGradient(knee.x - 1.8, knee.y - 2, 1, knee.x, knee.y, 8 * scale);
        kG.addColorStop(0, '#5E6877');
        kG.addColorStop(0.5, '#2C323B');
        kG.addColorStop(1, '#181C22');
        ctx.fillStyle = kG;
        ctx.strokeStyle = '#9AA7B8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y - 7.8 * scale);
        ctx.lineTo(knee.x + 6.8 * scale, knee.y - 1.2 * scale);
        ctx.lineTo(knee.x + 4.8 * scale, knee.y + 6.5 * scale);
        ctx.lineTo(knee.x, knee.y + 8.5 * scale);
        ctx.lineTo(knee.x - 4.8 * scale, knee.y + 6.5 * scale);
        ctx.lineTo(knee.x - 6.8 * scale, knee.y - 1.2 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Латный сабатон
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 11.0 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 3);
        ctx.lineTo(toe.x, toe.y);
        ctx.stroke();
        ctx.strokeStyle = '#2C323B';
        ctx.lineWidth = 6.8 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 2);
        ctx.lineTo(toe.x, toe.y - 0.5);
        ctx.stroke();
        ctx.fillStyle = '#A7B2C0';
        ctx.beginPath();
        ctx.arc(toe.x, toe.y - 0.5, 2.3 * scale, 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }

      if (hero.id === 'spearman') {
        // Тёмные плотные штаны и высокие коричневые кожаные сапоги Копейщика Пепла
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 14.0 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Штаны (#2B2523)
        ctx.strokeStyle = '#2B2523';
        ctx.lineWidth = 9.8 * scale;
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.stroke();

        // Высокие коричневые сапоги (#5A3D2B)
        ctx.strokeStyle = '#5A3D2B';
        ctx.lineWidth = 9.5 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y + 2 * scale);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Кожаный отворот и ремешки на голени
        ctx.fillStyle = '#6E4B32';
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 1.4;
        ctx.fillRect(knee.x - 5.2 * scale, knee.y - 2 * scale, 10.4 * scale, 6.2 * scale);
        ctx.strokeRect(knee.x - 5.2 * scale, knee.y - 2 * scale, 10.4 * scale, 6.2 * scale);

        for (const t of [0.45, 0.74]) {
          const bx = knee.x + (ankle.x - knee.x) * t;
          const by = knee.y + (ankle.y - knee.y) * t;
          ctx.strokeStyle = '#2E1E14';
          ctx.lineWidth = 2.0 * scale;
          ctx.beginPath();
          ctx.moveTo(bx - 4.4 * scale, by);
          ctx.lineTo(bx + 4.4 * scale, by + 0.8);
          ctx.stroke();
        }

        // Ступня сапога
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 10.4 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 3);
        ctx.lineTo(toe.x, toe.y);
        ctx.stroke();
        ctx.strokeStyle = '#4B3222';
        ctx.lineWidth = 6.5 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 2);
        ctx.lineTo(toe.x, toe.y - 0.5);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (hero.id === 'berserker') {
        // Мощные обнажённые бёдра, меховые отвороты и кожаные сапоги Берсерка Крови
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 16.5 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Обнажённые мускулистые бёдра и колени (#C79374)
        ctx.strokeStyle = '#C79374';
        ctx.lineWidth = 12.2 * scale;
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y + 2 * scale);
        ctx.stroke();

        // Мышечная тень бедра
        ctx.strokeStyle = 'rgba(130, 82, 58, 0.52)';
        ctx.lineWidth = 3.2 * scale;
        ctx.beginPath();
        ctx.moveTo(hip.x + side * 2.5, hip.y + 4);
        ctx.lineTo(knee.x + side * 2.0, knee.y - 2);
        ctx.stroke();

        // Тяжёлый кожаный сапог (#4B3628) с перекрёстными обмотками
        ctx.strokeStyle = '#4B3628';
        ctx.lineWidth = 11.4 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y + 5 * scale);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Кожаные обмотки на голенище
        ctx.strokeStyle = '#2B1E16';
        ctx.lineWidth = 1.9 * scale;
        for (const t of [0.35, 0.58, 0.8]) {
          const bx = knee.x + (ankle.x - knee.x) * t;
          const by = knee.y + (ankle.y - knee.y) * t;
          ctx.beginPath();
          ctx.moveTo(bx - 5.4 * scale, by - 1.5);
          ctx.lineTo(bx + 5.4 * scale, by + 2.0);
          ctx.stroke();
        }

        // Пышный меховой отворот сапога под коленом (#7A5B44 / #5C4332)
        ctx.fillStyle = '#6E503A';
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(knee.x, knee.y + 5.5 * scale, 8.8 * scale, 5.2 * scale, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#927157';
        ctx.lineWidth = 1.2;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(knee.x + k * 3 * scale, knee.y + 2.5 * scale);
          ctx.lineTo(knee.x + k * 3.3 * scale, knee.y + 8.5 * scale);
          ctx.stroke();
        }

        // Массивная ступня сапога
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 11.8 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 3);
        ctx.lineTo(toe.x, toe.y);
        ctx.stroke();
        ctx.strokeStyle = '#4B3628';
        ctx.lineWidth = 7.4 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 2);
        ctx.lineTo(toe.x, toe.y - 0.5);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (hero.id === 'archer') {
        // Тёмные штаны (#191B1F) и высокие кожаные сапоги (#3A3530) Лучника Тени
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 13.6 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        ctx.strokeStyle = '#1D2220';
        ctx.lineWidth = 9.4 * scale;
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.stroke();

        // Высокий коричневый кожаный сапог (#3A3530)
        ctx.strokeStyle = '#3A3530';
        ctx.lineWidth = 9.4 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y + 2 * scale);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Отворот сапога
        ctx.fillStyle = '#4A433C';
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(knee.x - 5.2 * scale, knee.y - 2 * scale);
        ctx.lineTo(knee.x + 5.2 * scale, knee.y - 2 * scale);
        ctx.lineTo(knee.x + 4.4 * scale, knee.y + 5.5 * scale);
        ctx.lineTo(knee.x - 4.4 * scale, knee.y + 5.5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ступня сапога
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 10.2 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 3);
        ctx.lineTo(toe.x, toe.y);
        ctx.stroke();
        ctx.strokeStyle = '#3A3530';
        ctx.lineWidth = 6.2 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 2);
        ctx.lineTo(toe.x, toe.y - 0.5);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (hero.id === 'samurai') {
        // Широкие штаны хакама (#1F2429) и поножи сунэатэ (#24292E) с бирюзовой шнуровкой (#1E6B7B) и золотом (#D4AF37)
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 15.0 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Широкое бедро хакама
        ctx.strokeStyle = '#1E2328';
        ctx.lineWidth = 12.2 * scale;
        ctx.beginPath();
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.stroke();

        // Поножи сунэатэ (#24292E)
        ctx.strokeStyle = '#24292E';
        ctx.lineWidth = 9.6 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y);
        ctx.lineTo(ankle.x, ankle.y);
        ctx.stroke();

        // Вертикальная стальная грань сунэатэ
        ctx.strokeStyle = '#5A5D64';
        ctx.lineWidth = 1.8 * scale;
        ctx.beginPath();
        ctx.moveTo(knee.x - 1.2, knee.y + 3);
        ctx.lineTo(ankle.x - 1.2, ankle.y - 3);
        ctx.stroke();

        // Бирюзовые перевязи сунэатэ (#1E6B7B)
        for (const t of [0.35, 0.72]) {
          const bx = knee.x + (ankle.x - knee.x) * t;
          const by = knee.y + (ankle.y - knee.y) * t;
          ctx.strokeStyle = '#1E6B7B';
          ctx.lineWidth = 2.4 * scale;
          ctx.beginPath();
          ctx.moveTo(bx - 4.8 * scale, by);
          ctx.lineTo(bx + 4.8 * scale, by);
          ctx.stroke();
        }

        // Угловатый наколенник с золотой окантовкой (#D4AF37)
        ctx.fillStyle = '#24292E';
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y - 7.0 * scale);
        ctx.lineTo(knee.x + 6.4 * scale, knee.y - 1.0 * scale);
        ctx.lineTo(knee.x + 4.5 * scale, knee.y + 6.2 * scale);
        ctx.lineTo(knee.x - 4.5 * scale, knee.y + 6.2 * scale);
        ctx.lineTo(knee.x - 6.4 * scale, knee.y - 1.0 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Сапоги-таби с золотой окантовкой
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 10.4 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 3);
        ctx.lineTo(toe.x, toe.y);
        ctx.stroke();
        ctx.strokeStyle = '#2A3036';
        ctx.lineWidth = 6.2 * scale;
        ctx.beginPath();
        ctx.moveTo(ankle.x, ankle.y + 2);
        ctx.lineTo(toe.x, toe.y - 0.5);
        ctx.stroke();
        ctx.fillStyle = '#D4AF37';
        ctx.beginPath();
        ctx.arc(toe.x, toe.y - 0.5, 2.0 * scale, 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Контур
      ctx.strokeStyle = '#0c0b0f';
      ctx.lineWidth = 14.5 * scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hip.x, hip.y);
      ctx.lineTo(knee.x, knee.y);
      ctx.lineTo(ankle.x, ankle.y);
      ctx.stroke();

      // Бедро
      ctx.strokeStyle = '#26232b';
      ctx.lineWidth = 10.5 * scale;
      ctx.beginPath();
      ctx.moveTo(hip.x, hip.y);
      ctx.lineTo(knee.x, knee.y);
      ctx.stroke();

      // Поножа с градиентом брони
      ctx.strokeStyle = col.armor;
      ctx.lineWidth = 9.5 * scale;
      ctx.beginPath();
      ctx.moveTo(knee.x, knee.y);
      ctx.lineTo(ankle.x, ankle.y);
      ctx.stroke();

      // Металлический блик на голени
      ctx.strokeStyle = 'rgba(255, 245, 230, 0.16)';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.moveTo(knee.x - 1.5, knee.y + 2);
      ctx.lineTo(ankle.x - 1.5, ankle.y - 2);
      ctx.stroke();

      // Наколенник с заклёпкой
      const kneeG = ctx.createRadialGradient(knee.x - 2, knee.y - 2, 1, knee.x, knee.y, 7 * scale);
      kneeG.addColorStop(0, col.blade || '#c8d0dc');
      kneeG.addColorStop(0.45, col.pauldron);
      kneeG.addColorStop(1, '#121015');
      ctx.fillStyle = kneeG;
      ctx.strokeStyle = '#0d0c10';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(knee.x, knee.y, 6.8 * scale, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Сапог
      ctx.strokeStyle = '#0c0b0e';
      ctx.lineWidth = 10.5 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ankle.x, ankle.y + 3);
      ctx.lineTo(toe.x, toe.y);
      ctx.stroke();

      ctx.strokeStyle = '#3a322e';
      ctx.lineWidth = 6.5 * scale;
      ctx.beginPath();
      ctx.moveTo(ankle.x, ankle.y + 2);
      ctx.lineTo(toe.x, toe.y - 0.5);
      ctx.stroke();

      // Стальной носок сапога
      ctx.fillStyle = col.trim;
      ctx.beginPath();
      ctx.arc(toe.x, toe.y - 0.5, 2.4 * scale, 0, TAU);
      ctx.fill();
      ctx.restore();
    };

    // Оружие в правой руке (детализированное, с градиентами, долами, рунами)
    const drawMainWeapon = (hand) => {
      ctx.save();
      ctx.translate(hand.x, hand.y);
      const bobRot = Math.sin(time * 2.5 + 0.4) * 0.04;
      const aimLean = sinY * 0.32;
      ctx.rotate(bobRot + aimLean);

      if (hero.weaponKind === 'katana') {
        ctx.rotate(-0.34 + Math.sin(time * 1.75) * 0.025);
        // Рукоять (цука) с бирюзовой оплёткой цука-ито (#1E6B7B) и тёмным контуром
        ctx.fillStyle = '#14191D';
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-3.4, -4, 6.8, 30);
        ctx.strokeRect(-3.4, -4, 6.8, 30);
        ctx.strokeStyle = '#1E6B7B';
        ctx.lineWidth = 1.7;
        for (let k = 0; k < 6; k++) {
          ctx.beginPath();
          ctx.moveTo(-3.1, -1 + k * 4.5);
          ctx.lineTo(3.1, 1.3 + k * 4.5);
          ctx.moveTo(3.1, -1 + k * 4.5);
          ctx.lineTo(-3.1, 1.3 + k * 4.5);
          ctx.stroke();
        }
        // Золотое навершие касира и резная золотая цуба (#D4AF37)
        ctx.fillStyle = '#D4AF37';
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-3.9, 25, 7.8, 4);
        ctx.strokeRect(-3.9, 25, 7.8, 4);

        ctx.beginPath();
        ctx.ellipse(0, -6.5, 11.5, 3.8, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1E6B7B';
        ctx.beginPath();
        ctx.arc(0, -6.5, 1.8, 0, TAU);
        ctx.fill();

        // Изогнутый клинок катаны со стальным градиентом и бирюзовой линией закалки (хамон, 0 shadowBlur)
        ctx.save();
        ctx.strokeStyle = 'rgba(47, 184, 198, 0.28)';
        ctx.lineWidth = 6.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-1.0, -9);
        ctx.quadraticCurveTo(-5.8, -62, -10.5, -121);
        ctx.stroke();
        const katG = ctx.createLinearGradient(-13, -126, 4, -7);
        katG.addColorStop(0, '#EDF9FA');
        katG.addColorStop(0.35, '#B8D4DA');
        katG.addColorStop(0.7, '#758A94');
        katG.addColorStop(1, '#4A555E');
        ctx.fillStyle = katG;
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-3.0, -7.5);
        ctx.quadraticCurveTo(-8.8, -62, -13.5, -121);
        ctx.lineTo(-7.8, -128);
        ctx.quadraticCurveTo(-2.0, -62, 3.2, -7.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Режущая кромка с холодным бирюзовым отливом
        ctx.strokeStyle = 'rgba(130, 238, 245, 0.85)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-3.0, -9);
        ctx.quadraticCurveTo(-8.8, -62, -13.3, -120);
        ctx.stroke();
        ctx.restore();

        // Бегущий холодный стально-бирюзовый блик по лезвию катаны
        const glintP = (time * 0.48) % 1;
        const gT = glintP;
        const gx = -3.0 * (1 - gT) * (1 - gT) + 2 * (1 - gT) * gT * (-8.5) + gT * gT * (-12.5);
        const gy = -10 - gT * 110;
        const gAlpha = Math.sin(glintP * PI) * 0.92;
        ctx.save();
        ctx.strokeStyle = `rgba(214, 252, 255, ${gAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(gx - 2.2, gy + 7);
        ctx.lineTo(gx + 3.2, gy - 7);
        ctx.stroke();
        ctx.fillStyle = `rgba(120, 238, 246, ${(gAlpha * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(gx + 0.5, gy, 2.4, 0, TAU);
        ctx.fill();
        ctx.restore();

        // Лёгкие бирюзовые искорки духа вдоль клинка
        for (let i = 0; i < 4; i++) {
          const sp = (time * (0.42 + i * 0.11) + i * 0.27) % 1;
          const sx = -6 - sp * 6 + Math.sin(time * 2.6 + i * 2.1) * 6;
          const sy = -20 - sp * 96;
          const sa = Math.sin(sp * PI) * 0.72;
          ctx.fillStyle = i % 2 === 0 ? `rgba(110, 234, 242, ${sa.toFixed(3)})` : `rgba(218, 252, 255, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.15 + (i % 2) * 0.45, 0, TAU);
          ctx.fill();
        }
      } else if (hero.weaponKind === 'sword') {
        ctx.rotate(-0.30 + Math.sin(time * 1.85) * 0.02);
        // Кованое стальное навершие и тёмная кожаная рукоять рыцарского меча
        ctx.fillStyle = '#4A5360';
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 17, 5.0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1F1D1E';
        ctx.fillRect(-3.2, -6, 6.4, 21);
        ctx.strokeRect(-3.2, -6, 6.4, 21);
        // Кованая гарда-крестовина из тёмной стали с холодным бликом
        const gGrad = ctx.createLinearGradient(-17, -10, 17, -6);
        gGrad.addColorStop(0, '#262B33');
        gGrad.addColorStop(0.5, '#9AA7B8');
        gGrad.addColorStop(1, '#262B33');
        ctx.fillStyle = gGrad;
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-17, -8.5);
        ctx.quadraticCurveTo(0, -13.5, 17, -8.5);
        ctx.lineTo(14.5, -4);
        ctx.quadraticCurveTo(0, -7, -14.5, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Двухгранный стальной клинок
        const swG = ctx.createLinearGradient(-5.5, -10, 5.5, -10);
        swG.addColorStop(0, '#5E6876');
        swG.addColorStop(0.47, '#E6EDF5');
        swG.addColorStop(0.53, '#8A95A5');
        swG.addColorStop(1, '#3D444F');
        ctx.fillStyle = swG;
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-5.4, -10);
        ctx.lineTo(-3.4, -92);
        ctx.lineTo(0, -110);
        ctx.lineTo(3.4, -92);
        ctx.lineTo(5.4, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Центральный дол на клинке
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(0, -90);
        ctx.stroke();

        // Бегущий холодно-стальной блик по клинку меча
        const glintP = (time * 0.42) % 1;
        const glintY = -16 - glintP * 86;
        const glintA = Math.sin(glintP * PI) * 0.88;
        ctx.strokeStyle = `rgba(218, 232, 248, ${glintA.toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-3.6, glintY + 5);
        ctx.lineTo(3.6, glintY - 5);
        ctx.stroke();

        // Редкие пепельно-серебристые искры вокруг клинка
        for (let i = 0; i < 3; i++) {
          const sp = (time * (0.32 + i * 0.09) + i * 0.37) % 1;
          const sx = Math.sin(time * 2.1 + i * 2.4) * (6 + i * 2);
          const sy = -22 - sp * 80;
          const sa = Math.sin(sp * PI) * 0.65;
          ctx.fillStyle = `rgba(182, 196, 212, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.15 + (i % 2) * 0.4, 0, TAU);
          ctx.fill();
        }
      } else if (hero.weaponKind === 'spear') {
        ctx.rotate(-0.15 + Math.sin(time * 2.45) * 0.02);
        // Длинное деревянное древко с чётким контуром и металлическими кольцами
        ctx.fillStyle = '#17110E';
        ctx.fillRect(-4.4, -110, 8.8, 182);
        ctx.fillStyle = '#5E422C';
        ctx.fillRect(-3.0, -108, 6.0, 178);
        ctx.fillStyle = '#7A583D';
        ctx.fillRect(-2.2, -108, 1.6, 178);
        // Стальные кольца и крестовина у наконечника
        ctx.fillStyle = '#6E7580';
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 1.1;
        ctx.fillRect(-4.5, -111, 9, 5.5);
        ctx.strokeRect(-4.5, -111, 9, 5.5);
        ctx.fillRect(-4.0, -52, 8, 3.6);
        ctx.fillRect(-4.0, 12, 8, 3.6);

        // Живой развевающийся алый вымпел (#8F2626) на копье
        const pWave1 = Math.sin(time * 4.4) * 3.8;
        const pWave2 = Math.sin(time * 4.4 - 1.2) * 5.2;
        const pWave3 = Math.cos(time * 4.4 - 0.6) * 2.2;
        ctx.fillStyle = '#8F2626';
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(3.4, -107);
        ctx.quadraticCurveTo(15 + pWave1 * 0.6, -103 + pWave3 * 0.5, 29 + pWave2, -97 + pWave3);
        ctx.lineTo(20 + pWave1 * 0.9, -91 + pWave3 * 0.6);
        ctx.lineTo(28 + pWave2 * 0.95, -83 + pWave3);
        ctx.quadraticCurveTo(14 + pWave1 * 0.5, -86, 3.4, -88);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Золотая окантовка и знак пламени на вымпеле
        ctx.strokeStyle = 'rgba(218, 176, 98, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(5, -104);
        ctx.quadraticCurveTo(14 + pWave1 * 0.5, -100, 23 + pWave2 * 0.7, -96 + pWave3 * 0.7);
        ctx.stroke();
        ctx.fillStyle = '#D99E4E';
        ctx.beginPath();
        ctx.arc(11.5 + pWave1 * 0.25, -96 + pWave3 * 0.2, 2.0, 0, TAU);
        ctx.fill();

        // Крылатый стальной наконечник копья с чётким ребром
        const spG = ctx.createLinearGradient(-9, -110, 9, -110);
        spG.addColorStop(0, '#5E6570');
        spG.addColorStop(0.48, '#EEF2F7');
        spG.addColorStop(0.54, '#8A929E');
        spG.addColorStop(1, '#4C525C');
        ctx.fillStyle = spG;
        ctx.strokeStyle = '#141518';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-10.5, -109);
        ctx.lineTo(-4.8, -124);
        ctx.lineTo(0, -152);
        ctx.lineTo(4.8, -124);
        ctx.lineTo(10.5, -109);
        ctx.lineTo(3.8, -112);
        ctx.lineTo(-3.8, -112);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Мягкий бегущий металлический блик на наконечнике
        const spGlint = (time * 0.52) % 1;
        const spY = -114 - spGlint * 32;
        const spA = Math.sin(spGlint * PI) * 0.85;
        ctx.strokeStyle = `rgba(255, 255, 255, ${spA.toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-3.2, spY + 3);
        ctx.lineTo(3.2, spY - 3);
        ctx.stroke();
      } else if (hero.weaponKind === 'axe') {
        ctx.rotate(-0.32 + Math.sin(time * 1.65) * 0.065);
        // Массивное изогнутое древко двуручной секиры с кожаной обмоткой
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 11.4;
        ctx.beginPath();
        ctx.moveTo(0, 44);
        ctx.quadraticCurveTo(-3, -24, 0, -96);
        ctx.stroke();

        ctx.strokeStyle = '#4E3423';
        ctx.lineWidth = 7.4;
        ctx.beginPath();
        ctx.moveTo(0, 44);
        ctx.quadraticCurveTo(-3, -24, 0, -96);
        ctx.stroke();

        // Кожаная обмотка рукояти
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 1.6;
        for (let k = -2; k < 5; k++) {
          ctx.beginPath();
          ctx.moveTo(-4, k * 7);
          ctx.lineTo(4, k * 7 + 3);
          ctx.stroke();
        }
        // Железные обручи
        ctx.fillStyle = '#535A63';
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-5.5, -98, 11, 6);
        ctx.strokeRect(-5.5, -98, 11, 6);
        ctx.fillRect(-5.0, -48, 10, 4.5);
        ctx.strokeRect(-5.0, -48, 10, 4.5);

        // Тяжёлое рубящее лезвие секиры с зазубринами
        const axG = ctx.createLinearGradient(3, -98, 44, -46);
        axG.addColorStop(0, '#494E56');
        axG.addColorStop(0.55, '#8A929C');
        axG.addColorStop(1, '#DCE4ED');
        ctx.fillStyle = axG;
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(3, -92);
        ctx.quadraticCurveTo(38, -108, 44, -68);
        ctx.quadraticCurveTo(39, -32, 3, -46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Следы и потёки крови на режущей кромке секиры (#9E1B1B / #C82323)
        ctx.fillStyle = 'rgba(158, 27, 27, 0.82)';
        ctx.beginPath();
        ctx.moveTo(30, -92);
        ctx.quadraticCurveTo(42, -76, 38, -50);
        ctx.quadraticCurveTo(32, -56, 26, -54);
        ctx.quadraticCurveTo(30, -72, 22, -84);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(205, 36, 36, 0.86)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(36, -84);
        ctx.quadraticCurveTo(42, -68, 36, -48);
        ctx.stroke();

        // Обратный железный обух-шип
        ctx.fillStyle = '#5C636E';
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-3.8, -84);
        ctx.lineTo(-19, -76);
        ctx.lineTo(-15, -60);
        ctx.lineTo(-3.8, -56);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Слабые багровые искры ярости, поднимающиеся вокруг лезвия секиры
        for (let i = 0; i < 5; i++) {
          const sp = (time * (0.48 + i * 0.11) + i * 0.23) % 1;
          const sx = 18 + Math.sin(time * 3.1 + i * 2.0) * 14;
          const sy = -44 - sp * 68;
          const sa = Math.sin(sp * PI) * 0.72;
          ctx.fillStyle = i % 2 === 0 ? `rgba(220, 48, 38, ${sa.toFixed(3)})` : `rgba(255, 110, 72, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.2 + (i % 2) * 0.55, 0, TAU);
          ctx.fill();
        }
      } else if (hero.weaponKind === 'daggers') {
        // Изогнутый кристаллический ледяной кинжал Ассасина Сумерек (правая рука) с живым перехватом и искрами
        const daggerTwirl = Math.sin(time * 2.55) * 0.14 + Math.sin(time * 5.1 + 0.6) * 0.045;
        const daggerLean = 0.44 + sinY * 0.34 + daggerTwirl;
        ctx.rotate(daggerLean);
        const bladeFlip = cosY < -0.15 ? -1 : 1;
        ctx.scale(bladeFlip * scale, scale);

        // Тонкая теневая-ледяная дымка и поднимающиеся искры вокруг клинка
        const auraPulse = 0.6 + 0.4 * Math.sin(time * 4.4);
        const mistG = ctx.createRadialGradient(-2, -32, 2, -2, -32, 24);
        mistG.addColorStop(0, `rgba(125, 211, 252, ${(0.22 * auraPulse).toFixed(3)})`);
        mistG.addColorStop(0.55, `rgba(25, 31, 44, ${(0.26 * auraPulse).toFixed(3)})`);
        mistG.addColorStop(1, 'rgba(18, 21, 28, 0)');
        ctx.fillStyle = mistG;
        ctx.beginPath();
        ctx.arc(-2, -32, 24, 0, TAU);
        ctx.fill();

        // Изогнутая рукоять с тёмной обмоткой и навершием
        ctx.fillStyle = '#12151C';
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-2.6, -4);
        ctx.quadraticCurveTo(-3.4, 5, -2.0, 14);
        ctx.lineTo(2.4, 14);
        ctx.quadraticCurveTo(3.2, 5, 2.6, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Обмотка рукояти и навершие
        ctx.strokeStyle = '#2A3548';
        ctx.lineWidth = 1.2;
        for (const gy of [0, 4.2, 8.4]) {
          ctx.beginPath();
          ctx.moveTo(-2.5, gy);
          ctx.lineTo(2.4, gy + 1.6);
          ctx.stroke();
        }
        ctx.fillStyle = '#2A3548';
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0.2, 15.2, 3.1, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Тёмная крылатая гарда с ледяным кристаллом в центре
        ctx.fillStyle = '#2A3548';
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-10.5, -5.5);
        ctx.quadraticCurveTo(-4, -9.5, 0, -8.2);
        ctx.quadraticCurveTo(4, -9.5, 10.5, -5.5);
        ctx.lineTo(8.5, -2.5);
        ctx.quadraticCurveTo(0, -4.6, -8.5, -2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Кристаллический изогнутый ледяно-голубой клинок (#38BDF8 / #7DD3FC / #E0F2FE, 0 shadowBlur)
        ctx.save();
        const dgAura = ctx.createRadialGradient(-2, -32, 2, -2, -32, 28 + 4 * auraPulse);
        dgAura.addColorStop(0, 'rgba(125, 211, 252, 0.36)');
        dgAura.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
        dgAura.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = dgAura;
        ctx.beginPath();
        ctx.arc(-2, -32, 28 + 4 * auraPulse, 0, TAU);
        ctx.fill();
        const dgG = ctx.createLinearGradient(-7, -58, 7, -7);
        dgG.addColorStop(0, '#E0F2FE');
        dgG.addColorStop(0.35, '#7DD3FC');
        dgG.addColorStop(0.75, '#38BDF8');
        dgG.addColorStop(1, '#1E6FA8');
        ctx.fillStyle = dgG;
        ctx.beginPath();
        ctx.moveTo(-3.6, -7.5);
        ctx.quadraticCurveTo(-8.8, -28, -2.4, -57);
        ctx.quadraticCurveTo(6.8, -36, 4.4, -7.5);
        ctx.closePath();
        ctx.fill();

        // Светящаяся внешняя режущая кромка
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-3.6, -8);
        ctx.quadraticCurveTo(-8.8, -28, -2.4, -57);
        ctx.stroke();
        ctx.restore();

        // Чёткий тёмный контур обуха и центральная кристаллическая грань
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(4.4, -7.5);
        ctx.quadraticCurveTo(6.8, -36, -2.4, -57);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.86)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0.2, -10);
        ctx.quadraticCurveTo(-1.8, -29, -1.8, -49);
        ctx.stroke();

        // Бегущий ледяной блик по лезвию
        const glintP = (time * 0.72) % 1;
        const glintY = -12 - glintP * 40;
        const glintA = Math.sin(glintP * PI) * 0.85;
        ctx.fillStyle = `rgba(224, 242, 254, ${glintA.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(-1.8, glintY, 2.2, 0, TAU);
        ctx.fill();

        // Ледяной самоцвет в гарде
        ctx.fillStyle = '#7DD3FC';
        ctx.beginPath();
        ctx.arc(0, -5.8, 1.8, 0, TAU);
        ctx.fill();

        // Тонкие поднимающиеся ледяно-теневые искры вокруг клинка
        for (let i = 0; i < 4; i++) {
          const sp = (time * (0.62 + i * 0.14) + i * 0.29) % 1;
          const sx = -2 + Math.sin(time * 3.4 + i * 2.1) * (5 + i * 1.4);
          const sy = -14 - sp * 48;
          const sa = Math.sin(sp * PI) * 0.78;
          ctx.fillStyle = i % 2 === 0 ? `rgba(125, 211, 252, ${sa.toFixed(3)})` : `rgba(224, 242, 254, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.2 + (i % 2) * 0.5, 0, TAU);
          ctx.fill();
        }
      } else if (hero.weaponKind === 'bow') {
        ctx.rotate(-0.14 + Math.sin(time * 2.1) * 0.045);
        // Изогнутый составной охотничий лук Лучника Тени с чётким контуром
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-18, -48);
        ctx.quadraticCurveTo(4, -36, 1, -12);
        ctx.lineTo(1, 12);
        ctx.quadraticCurveTo(4, 36, -18, 48);
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 8.4;
        ctx.stroke();

        ctx.strokeStyle = '#5A4636';
        ctx.lineWidth = 4.8;
        ctx.stroke();

        // Светлая костяная накладка по внешней дуге плеч
        ctx.strokeStyle = '#8C745B';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-15, -45);
        ctx.quadraticCurveTo(4, -35, 2, -13);
        ctx.moveTo(2, 13);
        ctx.quadraticCurveTo(4, 35, -15, 45);
        ctx.stroke();

        // Тёмная кожаная обмотка рукояти и роговые законцовки
        ctx.strokeStyle = '#26221F';
        ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.moveTo(1, -10);
        ctx.lineTo(1, 10);
        ctx.stroke();
        ctx.fillStyle = '#2D4738';
        ctx.beginPath();
        ctx.arc(-18, -48, 2.5, 0, TAU);
        ctx.arc(-18, 48, 2.5, 0, TAU);
        ctx.fill();

        // Натянутая тетива
        ctx.strokeStyle = '#D9D2C5';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-18, -48);
        ctx.lineTo(-18, 48);
        ctx.stroke();

        // Тонкие зелёно-теневые пылинки вокруг лука
        for (let i = 0; i < 4; i++) {
          const sp = (time * (0.38 + i * 0.1) + i * 0.29) % 1;
          const sx = -8 + Math.sin(time * 2.4 + i * 2.2) * 14;
          const sy = 34 - sp * 78;
          const sa = Math.sin(sp * PI) * 0.62;
          ctx.fillStyle = i % 2 === 0 ? `rgba(116, 204, 146, ${sa.toFixed(3)})` : `rgba(54, 102, 74, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.15 + (i % 2) * 0.4, 0, TAU);
          ctx.fill();
        }
      } else if (hero.weaponKind === 'staff') {
        ctx.rotate(-0.14);
        // Витой рунический посох Мага Огня с чётким лайн-артом (по концепт-арту)
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 68);
        ctx.bezierCurveTo(-5, 22, 5, -24, -3, -64);
        ctx.bezierCurveTo(-6, -84, 4, -98, 0, -110);
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 10.0;
        ctx.stroke();

        ctx.strokeStyle = '#3E2C23';
        ctx.lineWidth = 6.4;
        ctx.stroke();

        // Светлая текстура витого дерева
        ctx.strokeStyle = '#6A4E3E';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-1, 64);
        ctx.bezierCurveTo(-5, 20, 4, -24, -3.5, -64);
        ctx.bezierCurveTo(-6, -84, 3, -98, -0.5, -108);
        ctx.stroke();

        // Золотые рунические кольца и перевязи на древке (#E5A823)
        ctx.strokeStyle = '#E5A823';
        ctx.lineWidth = 2.0;
        for (const [ry, rx] of [[-94, 0.5], [-66, -2.5], [-34, 1.5], [4, -1.5], [38, -2]]) {
          ctx.beginPath();
          ctx.moveTo(rx - 4.2, ry - 1.5);
          ctx.lineTo(rx + 4.2, ry + 1.5);
          ctx.stroke();
        }

        // Витая золотисто-бронзовая корона-оголовье
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 6.4;
        ctx.beginPath();
        ctx.moveTo(0, -106);
        ctx.bezierCurveTo(-16, -112, -19, -128, -9, -138);
        ctx.moveTo(0, -106);
        ctx.bezierCurveTo(16, -112, 19, -128, 9, -138);
        ctx.stroke();

        ctx.strokeStyle = '#E5A823';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, -106);
        ctx.bezierCurveTo(-16, -112, -19, -128, -9, -138);
        ctx.moveTo(0, -106);
        ctx.bezierCurveTo(16, -112, 19, -128, 9, -138);
        ctx.stroke();

        // Живое пульсирующее многослойное пламя-сфера на навершии
        const pulse = 0.76 + 0.24 * Math.sin(time * 5.8) + 0.08 * Math.sin(time * 11.7);
        const orbY = -124 + Math.sin(time * 3.8) * 1.4;
        const orbR = 31 + 5.5 * Math.sin(time * 5.2);
        const orbG = ctx.createRadialGradient(0, orbY, 2, 0, orbY, orbR);
        orbG.addColorStop(0, `rgba(255, 248, 206, ${Math.min(1, pulse).toFixed(3)})`);
        orbG.addColorStop(0.34, `rgba(229, 168, 35, ${(pulse * 0.92).toFixed(3)})`);
        orbG.addColorStop(0.66, `rgba(217, 83, 30, ${(pulse * 0.74).toFixed(3)})`);
        orbG.addColorStop(1, 'rgba(158, 42, 27, 0)');
        ctx.fillStyle = orbG;
        ctx.beginPath();
        ctx.arc(0, orbY, orbR, 0, TAU);
        ctx.fill();

        // Танцующие боковые язычки пламени
        const swayF = Math.sin(time * 8.4) * 3.1;
        const swayL = Math.sin(time * 9.8 + 1.3) * 2.2;
        const swayR = Math.sin(time * 9.2 + 2.6) * 2.2;
        const flameH = 23 + Math.sin(time * 7.4) * 3.4;

        ctx.fillStyle = '#B83319';
        ctx.beginPath();
        ctx.moveTo(-10, orbY + 4);
        ctx.quadraticCurveTo(-15, orbY - 7, -8 + swayL, orbY - 17);
        ctx.quadraticCurveTo(-3, orbY - 5, -2, orbY + 6);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(10, orbY + 4);
        ctx.quadraticCurveTo(15, orbY - 7, 8 + swayR, orbY - 16);
        ctx.quadraticCurveTo(3, orbY - 5, 2, orbY + 6);
        ctx.closePath();
        ctx.fill();

        // Главный язык пламени внутри короны
        ctx.fillStyle = '#D9531E';
        ctx.strokeStyle = '#9E2A1B';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-9.5, orbY + 6);
        ctx.quadraticCurveTo(-12.5, orbY - 8, swayF, orbY - flameH);
        ctx.quadraticCurveTo(12.5, orbY - 8, 9.5, orbY + 6);
        ctx.quadraticCurveTo(0, orbY + 12.5, -9.5, orbY + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E5A823';
        ctx.beginPath();
        ctx.moveTo(-5.8, orbY + 4);
        ctx.quadraticCurveTo(-7.5, orbY - 6, swayF * 0.72, orbY - flameH * 0.72);
        ctx.quadraticCurveTo(7.5, orbY - 6, 5.8, orbY + 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fff6d4';
        ctx.beginPath();
        ctx.arc(swayF * 0.18, orbY + 1, 4.4 + Math.sin(time * 8.2) * 0.6, 0, TAU);
        ctx.fill();

        // Вращающиеся и поднимающиеся искры/угольки от сферы посоха
        for (let i = 0; i < 6; i++) {
          const sp = (time * (0.58 + (i % 3) * 0.16) + i * 0.19) % 1;
          const sx = Math.sin(time * 3.6 + i * 1.9) * (7 + sp * 10);
          const sy = orbY - 6 - sp * 42;
          const sa = Math.sin(sp * PI) * 0.92;
          const sr = (1.1 + (i % 3) * 0.5) * (1 - sp * 0.45);
          ctx.fillStyle = i % 2 === 0 ? `rgba(255, 224, 120, ${sa.toFixed(3)})` : `rgba(217, 83, 30, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    // Снаряжение в левой руке
    const drawOffhand = (hand) => {
      ctx.save();
      ctx.translate(hand.x, hand.y);
      if (hero.weaponKind === 'katana') {
        // Лакированные ножны сайя (#191E23) с бирюзовым шнуром сагэо (#1E6B7B) и золотой оковкой (#D4AF37)
        ctx.rotate(0.46 + Math.sin(time * 1.75 + 0.8) * 0.02);
        ctx.fillStyle = '#191E23';
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(-4.0, -12);
        ctx.quadraticCurveTo(-7.2, 36, -10.2, 86);
        ctx.lineTo(-3.2, 88);
        ctx.quadraticCurveTo(0, 36, 3.8, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Бирюзовый шнур сагэо (#1E6B7B)
        ctx.strokeStyle = '#1E6B7B';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-4.2, 6);
        ctx.lineTo(3.2, 10);
        ctx.moveTo(-4.6, 13);
        ctx.lineTo(2.8, 17);
        ctx.moveTo(-5.0, 20);
        ctx.lineTo(2.4, 24);
        ctx.stroke();
        // Золотая оковка кодзири и устья
        ctx.fillStyle = '#D4AF37';
        ctx.fillRect(-4.0, -12, 7.8, 4.2);
        ctx.fillRect(-10.2, 82, 7.2, 5.5);
      } else if (hero.weaponKind === 'sword') {
        // Ростовой рыцарский щит из тёмной воронёной стали с клёпаной стальной оковкой, царапинами и пепельно-стальной эмблемой
        const shieldW = 34 * (0.48 + 0.52 * Math.abs(cosY));
        const shG = ctx.createLinearGradient(-shieldW * 0.5, -34, shieldW * 0.5, 36);
        shG.addColorStop(0, '#444D5A');
        shG.addColorStop(0.5, '#272C34');
        shG.addColorStop(1, '#15181D');
        ctx.fillStyle = shG;
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-shieldW * 0.5, -32);
        ctx.lineTo(0, -37);
        ctx.lineTo(shieldW * 0.5, -32);
        ctx.lineTo(shieldW * 0.48, 12);
        ctx.quadraticCurveTo(0, 40, -shieldW * 0.48, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Клёпаная холодно-стальная оковка щита
        ctx.strokeStyle = '#8F9BA9';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Боевые царапины на тёмной броне щита
        ctx.strokeStyle = 'rgba(197, 208, 222, 0.42)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-shieldW * 0.28, -22);
        ctx.lineTo(-shieldW * 0.08, -14);
        ctx.moveTo(shieldW * 0.12, 8);
        ctx.lineTo(shieldW * 0.3, 18);
        ctx.stroke();

        // Кованая пепельно-стальная эмблема с рёбрами и умбоном в центре щита
        if (Math.abs(cosY) > 0.16) {
          const sunScaleX = Math.max(0.28, Math.abs(cosY));
          ctx.save();
          ctx.scale(sunScaleX, 1);
          ctx.strokeStyle = '#8F9BA9';
          ctx.lineWidth = 1.7;
          // 8 стальных рёбер-накладок
          for (let r = 0; r < 8; r++) {
            const ang = (r * PI) / 4;
            const len = r % 2 === 0 ? (r === 2 || r === 6 ? 21 : 12) : 11;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * 5, -3 + Math.sin(ang) * 5);
            ctx.lineTo(Math.cos(ang) * len, -3 + Math.sin(ang) * len);
            ctx.stroke();
          }
          // Центральный стальной умбон
          const sunG = ctx.createRadialGradient(-1, -4, 1, 0, -3, 6.2);
          sunG.addColorStop(0, '#E2ECF7');
          sunG.addColorStop(0.55, '#7C8796');
          sunG.addColorStop(1, '#262B33');
          ctx.fillStyle = sunG;
          ctx.strokeStyle = '#121418';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(0, -3, 5.8, 0, TAU);
          ctx.fill();
          ctx.stroke();

          // Бегущий холодно-стальной блик по умбону щита
          const shGlint = (time * 0.42 + 0.5) % 1;
          const shAlpha = Math.sin(shGlint * PI) * 0.78;
          ctx.fillStyle = `rgba(220, 232, 246, ${shAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(-4 + shGlint * 8, -7 + shGlint * 8, 2.4, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      } else if (hero.weaponKind === 'bow') {
        // Охотничья стрела с зелёным оперением наготове в левой руке Лучника Тени
        ctx.rotate(0.52 + Math.sin(time * 2.1 + 1.2) * 0.04);
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.lineTo(0, -34);
        ctx.stroke();
        ctx.strokeStyle = '#9E8566';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(0, -33);
        ctx.stroke();
        // Стальной наконечник
        ctx.fillStyle = '#B8C2CC';
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.lineTo(3.2, -31);
        ctx.lineTo(-3.2, -31);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Тёмно-зелёное оперение
        ctx.fillStyle = '#2D4738';
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.lineTo(-3.8, 10);
        ctx.lineTo(-3.2, 2);
        ctx.lineTo(0, 7);
        ctx.lineTo(3.2, 2);
        ctx.lineTo(3.8, 10);
        ctx.closePath();
        ctx.fill();
      } else if (hero.weaponKind === 'daggers') {
        // Второй парный изогнутый ледяной кинжал Ассасина Сумерек (левая рука) в противофазе
        const bobRotL = Math.sin(time * 2.55 + 2.3) * 0.14 + Math.sin(time * 5.1 + 2.8) * 0.045;
        ctx.rotate(-0.56 - sinY * 0.34 + bobRotL);
        const bladeFlipL = cosY < -0.15 ? 1 : -1;
        ctx.scale(bladeFlipL * scale, scale);

        // Тонкая теневая-ледяная дымка вокруг левого клинка
        const auraPulseL = 0.6 + 0.4 * Math.sin(time * 4.4 + 1.7);
        const mistGL = ctx.createRadialGradient(-2, -32, 2, -2, -32, 24);
        mistGL.addColorStop(0, `rgba(125, 211, 252, ${(0.22 * auraPulseL).toFixed(3)})`);
        mistGL.addColorStop(0.55, `rgba(25, 31, 44, ${(0.26 * auraPulseL).toFixed(3)})`);
        mistGL.addColorStop(1, 'rgba(18, 21, 28, 0)');
        ctx.fillStyle = mistGL;
        ctx.beginPath();
        ctx.arc(-2, -32, 24, 0, TAU);
        ctx.fill();

        // Изогнутая рукоять с тёмной обмоткой и навершием
        ctx.fillStyle = '#12151C';
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-2.6, -4);
        ctx.quadraticCurveTo(-3.4, 5, -2.0, 14);
        ctx.lineTo(2.4, 14);
        ctx.quadraticCurveTo(3.2, 5, 2.6, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#2A3548';
        ctx.lineWidth = 1.2;
        for (const gy of [0, 4.2, 8.4]) {
          ctx.beginPath();
          ctx.moveTo(-2.5, gy);
          ctx.lineTo(2.4, gy + 1.6);
          ctx.stroke();
        }
        ctx.fillStyle = '#2A3548';
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0.2, 15.2, 3.1, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Тёмная крылатая гарда
        ctx.fillStyle = '#2A3548';
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-10.5, -5.5);
        ctx.quadraticCurveTo(-4, -9.5, 0, -8.2);
        ctx.quadraticCurveTo(4, -9.5, 10.5, -5.5);
        ctx.lineTo(8.5, -2.5);
        ctx.quadraticCurveTo(0, -4.6, -8.5, -2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Кристаллический ледяно-голубой клинок (0 shadowBlur)
        ctx.save();
        const dgAuraL = ctx.createRadialGradient(-2, -32, 2, -2, -32, 28 + 4 * auraPulseL);
        dgAuraL.addColorStop(0, 'rgba(125, 211, 252, 0.36)');
        dgAuraL.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
        dgAuraL.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = dgAuraL;
        ctx.beginPath();
        ctx.arc(-2, -32, 28 + 4 * auraPulseL, 0, TAU);
        ctx.fill();
        const dgG = ctx.createLinearGradient(-7, -58, 7, -7);
        dgG.addColorStop(0, '#E0F2FE');
        dgG.addColorStop(0.35, '#7DD3FC');
        dgG.addColorStop(0.75, '#38BDF8');
        dgG.addColorStop(1, '#1E6FA8');
        ctx.fillStyle = dgG;
        ctx.beginPath();
        ctx.moveTo(-3.6, -7.5);
        ctx.quadraticCurveTo(-8.8, -28, -2.4, -57);
        ctx.quadraticCurveTo(6.8, -36, 4.4, -7.5);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-3.6, -8);
        ctx.quadraticCurveTo(-8.8, -28, -2.4, -57);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(4.4, -7.5);
        ctx.quadraticCurveTo(6.8, -36, -2.4, -57);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.86)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0.2, -10);
        ctx.quadraticCurveTo(-1.8, -29, -1.8, -49);
        ctx.stroke();

        // Бегущий ледяной блик по лезвию
        const glintPL = (time * 0.72 + 0.5) % 1;
        const glintYL = -12 - glintPL * 40;
        const glintAL = Math.sin(glintPL * PI) * 0.85;
        ctx.fillStyle = `rgba(224, 242, 254, ${glintAL.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(-1.8, glintYL, 2.2, 0, TAU);
        ctx.fill();

        ctx.fillStyle = '#7DD3FC';
        ctx.beginPath();
        ctx.arc(0, -5.8, 1.8, 0, TAU);
        ctx.fill();

        // Поднимающиеся ледяно-теневые искры вокруг левого клинка
        for (let i = 0; i < 4; i++) {
          const sp = (time * (0.62 + i * 0.14) + i * 0.31 + 0.45) % 1;
          const sx = -2 + Math.sin(time * 3.4 + i * 2.3 + 1.1) * (5 + i * 1.4);
          const sy = -14 - sp * 48;
          const sa = Math.sin(sp * PI) * 0.78;
          ctx.fillStyle = i % 2 === 0 ? `rgba(125, 211, 252, ${sa.toFixed(3)})` : `rgba(224, 242, 254, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.2 + (i % 2) * 0.5, 0, TAU);
          ctx.fill();
        }
      } else if (hero.weaponKind === 'staff') {
        // Живой «танцующий» многослойный огонёк над открытой левой ладонью Мага Огня
        const hoverY = -10 + Math.sin(time * 4.4) * 2.4;
        const pulse = 0.72 + 0.28 * Math.sin(time * 6.4) + 0.08 * Math.sin(time * 12.1);
        const fSway = Math.sin(time * 9.4) * 2.8;
        const fSway2 = Math.sin(time * 11.2 + 1.6) * 2.1;
        const fTop = hoverY - 17 - Math.sin(time * 8.1) * 2.8;
        const fg = ctx.createRadialGradient(0, hoverY, 1.5, 0, hoverY, 26);
        fg.addColorStop(0, `rgba(255, 248, 204, ${Math.min(1, pulse).toFixed(3)})`);
        fg.addColorStop(0.4, `rgba(229, 168, 35, ${(pulse * 0.88).toFixed(3)})`);
        fg.addColorStop(0.72, `rgba(217, 83, 30, ${(pulse * 0.68).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(158, 42, 27, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, hoverY, 26, 0, TAU);
        ctx.fill();

        // Тонкое вращающееся огненное кольцо вокруг парящего огонька
        ctx.strokeStyle = `rgba(229, 168, 35, ${(0.45 * pulse).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, hoverY + 2, 10.5, 4.2, Math.sin(time * 2.6) * 0.28, 0, TAU);
        ctx.stroke();

        // Боковой танцующий язычок
        ctx.fillStyle = '#B83319';
        ctx.beginPath();
        ctx.moveTo(-7, hoverY + 5);
        ctx.quadraticCurveTo(-11, hoverY - 4, -5 + fSway2, hoverY - 13);
        ctx.quadraticCurveTo(0, hoverY - 2, 0, hoverY + 5);
        ctx.closePath();
        ctx.fill();

        // Основной язык пламени
        ctx.fillStyle = '#D9531E';
        ctx.beginPath();
        ctx.moveTo(-6.8, hoverY + 6);
        ctx.quadraticCurveTo(-9, hoverY - 5, fSway, fTop);
        ctx.quadraticCurveTo(9, hoverY - 5, 6.8, hoverY + 6);
        ctx.quadraticCurveTo(0, hoverY + 9, -6.8, hoverY + 6);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#E5A823';
        ctx.beginPath();
        ctx.moveTo(-4.0, hoverY + 4.5);
        ctx.quadraticCurveTo(-5.2, hoverY - 3.5, fSway * 0.65, fTop + 5.5);
        ctx.quadraticCurveTo(5.2, hoverY - 3.5, 4.0, hoverY + 4.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fff6d4';
        ctx.beginPath();
        ctx.arc(fSway * 0.16, hoverY + 1.5, 3.3 + Math.sin(time * 9.0) * 0.45, 0, TAU);
        ctx.fill();

        // Искры и тлеющие угольки, поднимающиеся вверх от левой ладони
        for (let i = 0; i < 5; i++) {
          const sp = (time * (0.64 + (i % 3) * 0.17) + i * 0.23) % 1;
          const sx = Math.sin(time * 4.1 + i * 2.0) * (5 + sp * 9);
          const sy = hoverY - 4 - sp * 38;
          const sa = Math.sin(sp * PI) * 0.9;
          const sr = (1.05 + (i % 2) * 0.55) * (1 - sp * 0.45);
          ctx.fillStyle = i % 2 === 0 ? `rgba(255, 224, 120, ${sa.toFixed(3)})` : `rgba(217, 83, 30, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    // Детализированная рука с сегментным наплечником и наручем
    const drawArm = (isRight) => {
      const side = isRight ? 1 : -1;
      let shX = side * 25 + bodySwayX * 0.7;
      let shY = chestY + 2;
      let elX = side * 31 + bodySwayX * 0.65;
      let elY = chestY + 24;
      let elZ = isRight ? 6 : 8;
      let haX = side * (isRight ? 26 : 22) + bodySwayX * 0.6;
      let haY = chestY + 41;
      let haZ = isRight ? 20 : 22;

      if (isAssassinHero) {
        const armPhase = isRight ? time * 2.55 : time * 2.55 + 2.3;
        shY += side * assassinRoll * 0.55;
        elX += side * (1.8 + Math.sin(armPhase) * 2.2);
        elY += Math.cos(armPhase) * 2.4;
        elZ += 2 + Math.sin(armPhase) * 2.5;
        haX += side * (2.6 + Math.sin(armPhase + 0.4) * 3.1);
        haY += -3.5 + Math.cos(armPhase + 0.3) * 3.8;
        haZ += 4 + Math.sin(armPhase) * 3.8;
      } else if (isMageHero) {
        const mageArmPhase = isRight ? time * 1.9 : time * 2.35 + 1.4;
        shY += Math.sin(time * 2.2 + side * 0.4) * 1.4;
        elX += side * (1.6 + Math.sin(mageArmPhase) * 2.0);
        elY += Math.cos(mageArmPhase) * 2.1;
        haX += side * (isRight ? 1.5 + Math.sin(mageArmPhase) * 1.8 : 2.8 + Math.sin(mageArmPhase) * 2.6);
        haY += (isRight ? Math.sin(time * 2.2) * 2.2 : -4.2 + Math.sin(time * 2.8) * 3.2);
        haZ += isRight ? Math.cos(mageArmPhase) * 2.0 : 3.5 + Math.cos(mageArmPhase) * 2.8;
      } else if (isKnightHero) {
        shX += side * 1.8;
        shY += Math.sin(time * 1.85) * 0.9;
        haY += Math.sin(time * 1.85 + (isRight ? 0 : 0.6)) * 1.4;
        if (!isRight) {
          haX -= 2.0;
          haZ += 4;
        }
      } else if (isSpearmanHero) {
        shY += Math.sin(time * 2.45 + side * 0.3) * 1.1;
        haY += Math.sin(time * 2.45 + (isRight ? 0.2 : 1.0)) * 1.6;
        if (isRight) {
          haY -= 3.5;
          haZ += 3;
        }
      } else if (isBerserkerHero) {
        const bPhase = isRight ? time * 1.65 : time * 1.65 + 1.5;
        shX += side * 3.2;
        shY += side * berserkerRoll * 0.65;
        elX += side * (2.6 + Math.sin(bPhase) * 2.1);
        elY += Math.cos(bPhase) * 2.2;
        haX += side * (2.5 + Math.sin(bPhase + 0.3) * 2.6);
        haY += Math.cos(bPhase) * 2.8;
        haZ += 2 + Math.sin(bPhase) * 2.2;
      } else if (isArcherHero) {
        const aPhase = isRight ? time * 2.1 : time * 2.1 + 1.4;
        shY += Math.sin(time * 2.85 + side * 0.4) * 1.1;
        elX += side * (1.2 + Math.sin(aPhase) * 1.5);
        haX += side * (1.8 + Math.sin(aPhase) * 2.0);
        haY += -2.0 + Math.cos(aPhase) * 2.2;
        haZ += 3.0;
      } else if (isSamuraiHero) {
        shY += Math.sin(time * 1.75) * 0.85;
        haY += Math.sin(time * 1.75 + (isRight ? 0 : 0.8)) * 1.2;
      }

      const sh = proj(shX, shY, 0);
      const elbow = proj(elX, elY, elZ);
      const hand = proj(haX, haY, haZ);

      ctx.save();
      if (hero.id === 'mage') {
        // Широкие багровые рукава Мага Огня с колышущимся раструбом, золотой каймой и пылающими манжетами
        const sleeveSway = Math.sin(time * 2.5 + side * 1.2) * 2.8;
        const cuffX = elbow.x + (hand.x - elbow.x) * 0.68;
        const cuffY = elbow.y + (hand.y - elbow.y) * 0.68;

        // Колышущаяся широкая нижняя драпировка багрового рукава
        ctx.fillStyle = '#7A1E13';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(elbow.x, elbow.y + 2);
        ctx.quadraticCurveTo(
          (elbow.x + hand.x) * 0.5 + sleeveSway * 0.6,
          (elbow.y + hand.y) * 0.5 + 13 * scale,
          hand.x + sleeveSway,
          hand.y + 11 * scale
        );
        ctx.lineTo(hand.x, hand.y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 15.5 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        ctx.strokeStyle = '#9E2A1B';
        ctx.lineWidth = 11.2 * scale;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        // Огненная вышивка на манжете (#D9531E + #E5A823)
        ctx.strokeStyle = '#D9531E';
        ctx.lineWidth = 10.5 * scale;
        ctx.beginPath();
        ctx.moveTo(cuffX, cuffY);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        ctx.strokeStyle = '#E5A823';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cuffX - 4.5, cuffY - 2);
        ctx.lineTo(cuffX + 4.5, cuffY + 2);
        ctx.stroke();

        // Языки живого пламени и поднимающиеся искорки на пылающей манжете
        const wispPulse = 0.65 + 0.35 * Math.sin(time * 7.5 + side);
        const wispG = ctx.createRadialGradient(hand.x, hand.y - 3, 1, hand.x, hand.y - 3, 14 * scale);
        wispG.addColorStop(0, `rgba(255, 244, 194, ${(wispPulse * 0.78).toFixed(3)})`);
        wispG.addColorStop(0.5, `rgba(217, 83, 30, ${(wispPulse * 0.58).toFixed(3)})`);
        wispG.addColorStop(1, 'rgba(158, 42, 27, 0)');
        ctx.fillStyle = wispG;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y - 3, 14 * scale, 0, TAU);
        ctx.fill();

        for (let i = 0; i < 3; i++) {
          const sp = (time * (0.7 + i * 0.19) + i * 0.33 + (isRight ? 0 : 0.5)) % 1;
          const sx = cuffX + (hand.x - cuffX) * 0.6 + Math.sin(time * 4.5 + i * 2.2 + side) * (4 + sp * 4);
          const sy = hand.y - 3 - sp * 24 * scale;
          const sa = Math.sin(sp * PI) * 0.85;
          ctx.fillStyle = i % 2 === 0 ? `rgba(255, 224, 120, ${sa.toFixed(3)})` : `rgba(217, 83, 30, ${sa.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, (1.1 + (i % 2) * 0.45) * scale, 0, TAU);
          ctx.fill();
        }

        // Кисть руки
        ctx.fillStyle = '#c89a7a';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 4.8 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Заострённая багровая плечевая накладка мантии с золотой каймой
        ctx.fillStyle = '#9E2A1B';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(sh.x - side * 9 * scale, sh.y - 10 * scale);
        ctx.quadraticCurveTo(sh.x + side * 12 * scale, sh.y - 6 * scale, sh.x + side * 13 * scale, sh.y + 10 * scale);
        ctx.quadraticCurveTo(sh.x, sh.y + 13 * scale, sh.x - side * 8 * scale, sh.y + 6 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#E5A823';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sh.x - side * 7 * scale, sh.y + 5 * scale);
        ctx.quadraticCurveTo(sh.x + side * 2 * scale, sh.y + 11 * scale, sh.x + side * 11 * scale, sh.y + 8 * scale);
        ctx.stroke();

        if (isRight) drawMainWeapon(hand);
        else drawOffhand(hand);
        ctx.restore();
        return;
      }


      if (hero.id === 'assassin') {
        // Тёмно-синие рукава, кожаные наручи с ремешками и многослойный наплечник Ассасина Сумерек
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 13.8 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        // Плечевая часть рукава (#191F2C)
        ctx.strokeStyle = '#191F2C';
        ctx.lineWidth = 9.4 * scale;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.stroke();

        // Сегментный кожаный наруч (#2A3548)
        ctx.strokeStyle = '#2A3548';
        ctx.lineWidth = 8.6 * scale;
        ctx.beginPath();
        ctx.moveTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        // Ремешки и стальные пряжки на наруче
        for (const t of [0.32, 0.65]) {
          const rx = elbow.x + (hand.x - elbow.x) * t;
          const ry = elbow.y + (hand.y - elbow.y) * t;
          ctx.strokeStyle = '#0D1117';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(rx - 4.0 * scale, ry - 1.4);
          ctx.lineTo(rx + 4.0 * scale, ry + 1.4);
          ctx.stroke();
          ctx.fillStyle = '#64748B';
          ctx.fillRect(rx - 1.2, ry - 1.2, 2.4, 2.4);
        }

        // Перчатка ассасина
        ctx.fillStyle = '#12151C';
        ctx.strokeStyle = '#2A3548';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.2 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Многослойный тёмно-синий наплечник под накидкой
        const pauldG = ctx.createRadialGradient(sh.x - 2, sh.y - 3, 1, sh.x, sh.y, 12.5 * scale);
        pauldG.addColorStop(0, '#36445C');
        pauldG.addColorStop(0.55, '#2A3548');
        pauldG.addColorStop(1, '#12151C');
        ctx.fillStyle = pauldG;
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sh.x - side * 8 * scale, sh.y - 9 * scale);
        ctx.quadraticCurveTo(sh.x + side * 10 * scale, sh.y - 7 * scale, sh.x + side * 12 * scale, sh.y + 7 * scale);
        ctx.quadraticCurveTo(sh.x, sh.y + 11 * scale, sh.x - side * 8 * scale, sh.y + 5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Декоративная складка накидки поверх плеча
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sh.x - side * 6 * scale, sh.y + 1 * scale);
        ctx.quadraticCurveTo(sh.x + side * 2 * scale, sh.y + 5 * scale, sh.x + side * 10 * scale, sh.y + 2 * scale);
        ctx.stroke();

        if (isRight) drawMainWeapon(hand);
        else drawOffhand(hand);
        ctx.restore();
        return;
      }

      if (hero.id === 'knight') {
        // Латные руки Рыцаря Пепла из воронёной стали (#2C323B / #1F2329) с холодной стальной окантовкой и кованым наплечником
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 15.4 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        ctx.strokeStyle = '#1F2329';
        ctx.lineWidth = 10.6 * scale;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.stroke();

        // Стальной наруч с холодно-стальной окантовкой
        ctx.strokeStyle = '#2C323B';
        ctx.lineWidth = 9.8 * scale;
        ctx.beginPath();
        ctx.moveTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        const midX = (elbow.x + hand.x) * 0.5;
        const midY = (elbow.y + hand.y) * 0.5;
        ctx.strokeStyle = '#8F9BA9';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(midX - 4.2 * scale, midY - 1.5);
        ctx.lineTo(midX + 4.2 * scale, midY + 1.5);
        ctx.stroke();

        // Латная перчатка
        ctx.fillStyle = '#1F2329';
        ctx.strokeStyle = '#8F9BA9';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.8 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Массивный латный наплечник из воронёной стали с холодным кантом и кованым стальным рельефом
        const pG = ctx.createRadialGradient(sh.x - 3, sh.y - 4, 1, sh.x, sh.y, 14.5 * scale);
        pG.addColorStop(0, '#5E6877');
        pG.addColorStop(0.5, '#2C323B');
        pG.addColorStop(1, '#181C22');
        ctx.fillStyle = pG;
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 13.5 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Холодно-стальной обод наплечника
        ctx.strokeStyle = '#9AA7B8';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 11.8 * scale, 0.15, PI - 0.15);
        ctx.stroke();

        // Кованый стальной медальон-рельеф на наплечнике
        ctx.fillStyle = '#6E7987';
        ctx.strokeStyle = '#262B33';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(sh.x + side * 1.2 * scale, sh.y - 0.5 * scale, 5.2 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();
        // Кованые лучи стальной оправы
        ctx.strokeStyle = '#B8C4D4';
        ctx.lineWidth = 1.2;
        for (let a = 0; a < 6; a++) {
          const ang = (a * TAU) / 6;
          ctx.beginPath();
          ctx.moveTo(sh.x + side * 1.2 * scale + Math.cos(ang) * 4.2 * scale, sh.y - 0.5 * scale + Math.sin(ang) * 4.2 * scale);
          ctx.lineTo(sh.x + side * 1.2 * scale + Math.cos(ang) * 7.2 * scale, sh.y - 0.5 * scale + Math.sin(ang) * 7.2 * scale);
          ctx.stroke();
        }
        // Тёмные прорези рельефа
        ctx.fillStyle = '#181C22';
        ctx.fillRect(sh.x + side * 1.2 * scale - 2.2, sh.y - 1.6 * scale, 1.5, 1.4);
        ctx.fillRect(sh.x + side * 1.2 * scale + 0.8, sh.y - 1.6 * scale, 1.5, 1.4);

        if (isRight) drawMainWeapon(hand);
        else drawOffhand(hand);
        ctx.restore();
        return;
      }

      if (hero.id === 'spearman') {
        // Коричневые ламеллярные наплечники (#6E4B32) и кожаные наручи Копейщика Пепла
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 14.2 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        ctx.strokeStyle = '#543928';
        ctx.lineWidth = 9.8 * scale;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.stroke();

        ctx.strokeStyle = '#6E4B32';
        ctx.lineWidth = 9.0 * scale;
        ctx.beginPath();
        ctx.moveTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        // Кожаные ремешки наруча
        for (const t of [0.35, 0.7]) {
          const rx = elbow.x + (hand.x - elbow.x) * t;
          const ry = elbow.y + (hand.y - elbow.y) * t;
          ctx.strokeStyle = '#2B1B12';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(rx - 4.0 * scale, ry - 1.2);
          ctx.lineTo(rx + 4.0 * scale, ry + 1.2);
          ctx.stroke();
        }

        // Кожаная перчатка
        ctx.fillStyle = '#3D281D';
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.4 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Сегментный коричневый наплечник (#6E4B32) с заклёпками
        const spPG = ctx.createRadialGradient(sh.x - 2, sh.y - 3, 1, sh.x, sh.y, 13 * scale);
        spPG.addColorStop(0, '#8E6446');
        spPG.addColorStop(0.55, '#6E4B32');
        spPG.addColorStop(1, '#3D281A');
        ctx.fillStyle = spPG;
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y + 1 * scale, 12.2 * scale, 11.2 * scale, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        // Линии сегментов ламеллярного наплечника
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sh.x - 10 * scale, sh.y + 1 * scale);
        ctx.quadraticCurveTo(sh.x, sh.y + 4 * scale, sh.x + 10 * scale, sh.y + 1 * scale);
        ctx.moveTo(sh.x - 9 * scale, sh.y + 6 * scale);
        ctx.quadraticCurveTo(sh.x, sh.y + 9 * scale, sh.x + 9 * scale, sh.y + 6 * scale);
        ctx.stroke();

        if (isRight) drawMainWeapon(hand);
        else drawOffhand(hand);
        ctx.restore();
        return;
      }

      if (hero.id === 'berserker') {
        // Мощные обнажённые мускулистые руки (#C79374), шипастые железные наручи и асимметричные плечи
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 16.2 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        // Обнажённый мускулистый бицепс (#C79374)
        ctx.strokeStyle = '#C79374';
        ctx.lineWidth = 11.8 * scale;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.stroke();

        // Кожаная повязка на бицепсе
        const biX = (sh.x + elbow.x) * 0.55;
        const biY = (sh.y + elbow.y) * 0.55;
        ctx.strokeStyle = '#523426';
        ctx.lineWidth = 3.2 * scale;
        ctx.beginPath();
        ctx.moveTo(biX - 5.2 * scale, biY - 1);
        ctx.lineTo(biX + 5.2 * scale, biY + 1);
        ctx.stroke();

        // Тяжёлый железно-кожаный наруч (#3D4148)
        ctx.strokeStyle = '#3D4148';
        ctx.lineWidth = 10.6 * scale;
        ctx.beginPath();
        ctx.moveTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        // Заклёпки и кожаные ремни на наруче
        for (const t of [0.32, 0.68]) {
          const rx = elbow.x + (hand.x - elbow.x) * t;
          const ry = elbow.y + (hand.y - elbow.y) * t;
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(rx - 4.8 * scale, ry - 1.5);
          ctx.lineTo(rx + 4.8 * scale, ry + 1.5);
          ctx.stroke();
          ctx.fillStyle = '#9BA3AE';
          ctx.beginPath();
          ctx.arc(rx, ry, 1.5 * scale, 0, TAU);
          ctx.fill();
        }

        // Кулак в кожаной обмотке
        ctx.fillStyle = '#C79374';
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 6.2 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        if (isRight) {
          // Шипастый железный наплечник (#4E545C) на правом плече
          const bpG = ctx.createRadialGradient(sh.x - 2, sh.y - 4, 1, sh.x, sh.y, 14.5 * scale);
          bpG.addColorStop(0, '#78808C');
          bpG.addColorStop(0.5, '#4E545C');
          bpG.addColorStop(1, '#22252A');
          ctx.fillStyle = bpG;
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, 13.8 * scale, 0, TAU);
          ctx.fill();
          ctx.stroke();

          // 3 острых боевых шипа на железном наплечнике
          ctx.fillStyle = '#B8BFC9';
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 1.4;
          const spikes = [
            { bx: 3, by: -10, tx: 10, ty: -23, ex: 9, ey: -6 },
            { bx: 9, by: -4, tx: 22, ty: -10, ex: 11, ey: 2 },
            { bx: -5, by: -11, tx: -3, ty: -22, ex: 1, ey: -10 }
          ];
          for (const sp of spikes) {
            ctx.beginPath();
            ctx.moveTo(sh.x + sp.bx * scale, sh.y + sp.by * scale);
            ctx.lineTo(sh.x + sp.tx * scale, sh.y + sp.ty * scale);
            ctx.lineTo(sh.x + sp.ex * scale, sh.y + sp.ey * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else {
          // Пышная меховая накидка на левом плече (#6E503A / #8C6A4E)
          const furPG = ctx.createRadialGradient(sh.x, sh.y - 3, 2, sh.x, sh.y, 16 * scale);
          furPG.addColorStop(0, '#8C6A4E');
          furPG.addColorStop(0.55, '#664935');
          furPG.addColorStop(1, '#3A281D');
          ctx.fillStyle = furPG;
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(sh.x - 14 * scale, sh.y - 4 * scale);
          ctx.quadraticCurveTo(sh.x - 4 * scale, sh.y - 16 * scale, sh.x + 12 * scale, sh.y - 8 * scale);
          ctx.lineTo(sh.x + 14 * scale, sh.y + 8 * scale);
          ctx.lineTo(sh.x + 4 * scale, sh.y + 14 * scale);
          ctx.lineTo(sh.x - 5 * scale, sh.y + 10 * scale);
          ctx.lineTo(sh.x - 13 * scale, sh.y + 13 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(165, 134, 102, 0.5)';
          ctx.lineWidth = 1.2;
          for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.moveTo(sh.x + k * 4.5 * scale, sh.y - 8 * scale);
            ctx.lineTo(sh.x + k * 5 * scale, sh.y + 7 * scale);
            ctx.stroke();
          }
        }

        if (isRight) drawMainWeapon(hand);
        else drawOffhand(hand);
        ctx.restore();
        return;
      }

      if (hero.id === 'archer') {
        // Лесной зелёный рукав (#1E2D24) и кожаный наруч (#3A3530) Лучника Тени
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 13.6 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        ctx.strokeStyle = '#1E2D24';
        ctx.lineWidth = 9.2 * scale;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.stroke();

        // Кожаный охотничий наруч (#3A3530)
        ctx.strokeStyle = '#3A3530';
        ctx.lineWidth = 8.4 * scale;
        ctx.beginPath();
        ctx.moveTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        for (const t of [0.35, 0.68]) {
          const rx = elbow.x + (hand.x - elbow.x) * t;
          const ry = elbow.y + (hand.y - elbow.y) * t;
          ctx.strokeStyle = '#0E1110';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(rx - 3.8 * scale, ry - 1.2);
          ctx.lineTo(rx + 3.8 * scale, ry + 1.2);
          ctx.stroke();
        }

        // Тёмная перчатка лучника
        ctx.fillStyle = '#191B1F';
        ctx.strokeStyle = '#3A3530';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.0 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Мягкая наплечная драпировка зелёного плаща (#24362B)
        ctx.fillStyle = '#24362B';
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sh.x - side * 8 * scale, sh.y - 9 * scale);
        ctx.quadraticCurveTo(sh.x + side * 11 * scale, sh.y - 7 * scale, sh.x + side * 12 * scale, sh.y + 8 * scale);
        ctx.quadraticCurveTo(sh.x, sh.y + 11 * scale, sh.x - side * 8 * scale, sh.y + 5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (isRight) drawMainWeapon(hand);
        else drawOffhand(hand);
        ctx.restore();
        return;
      }

      if (hero.id === 'samurai') {
        // Тёмно-угольные наручи котэ (#24292E) и многослойные наплечники содэ с бирюзовой шнуровкой (#1E6B7B) и золотом (#D4AF37)
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 14.4 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        ctx.strokeStyle = '#24292E';
        ctx.lineWidth = 9.8 * scale;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(hand.x, hand.y);
        ctx.stroke();

        // Бирюзовые перевязи и золотой рант на наруче котэ
        const midX = (elbow.x + hand.x) * 0.5;
        const midY = (elbow.y + hand.y) * 0.5;
        ctx.strokeStyle = '#1E6B7B';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(midX - 4.2 * scale, midY - 1.5);
        ctx.lineTo(midX + 4.2 * scale, midY + 1.5);
        ctx.stroke();
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(hand.x - 4.0 * scale, hand.y - 4.0 * scale);
        ctx.lineTo(hand.x + 4.0 * scale, hand.y - 2.0 * scale);
        ctx.stroke();

        // Перчатка самурая
        ctx.fillStyle = '#1A1E23';
        ctx.strokeStyle = '#5A5D64';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.4 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Многослойный прямоугольный наплечник содэ (4 яруса пластин)
        const sx = sh.x - 10.5 * scale;
        const sy = sh.y - 10 * scale;
        const sw = 21 * scale;
        const shH = 22 * scale;
        ctx.fillStyle = '#24292E';
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 1.9;
        ctx.fillRect(sx, sy, sw, shH);
        ctx.strokeRect(sx, sy, sw, shH);

        // Верхняя золотая накладка содэ (#D4AF37)
        ctx.fillStyle = '#D4AF37';
        ctx.fillRect(sx + 1, sy + 1, sw - 2, 4.2 * scale);

        // Бирюзовая шнуровка по ярусам пластин (#1E6B7B)
        for (let r = 1; r <= 3; r++) {
          const ry = sy + r * 5.2 * scale;
          ctx.strokeStyle = '#0E1013';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(sx + sw, ry);
          ctx.stroke();
          ctx.strokeStyle = '#1E6B7B';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sx + 2, ry + 1.6);
          ctx.lineTo(sx + sw - 2, ry + 1.6);
          ctx.stroke();
        }
        // Золотой кант снизу содэ
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sx + 1, sy + shH - 1.5);
        ctx.lineTo(sx + sw - 1, sy + shH - 1.5);
        ctx.stroke();

        if (isRight) drawMainWeapon(hand);
        else drawOffhand(hand);
        ctx.restore();
        return;
      }


      ctx.strokeStyle = '#0b0a0e';
      ctx.lineWidth = 14.5 * scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y);
      ctx.lineTo(elbow.x, elbow.y);
      ctx.lineTo(hand.x, hand.y);
      ctx.stroke();

      ctx.strokeStyle = col.armor;
      ctx.lineWidth = 10 * scale;
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y);
      ctx.lineTo(elbow.x, elbow.y);
      ctx.stroke();

      // Латный наруч
      ctx.strokeStyle = col.pauldron;
      ctx.lineWidth = 9 * scale;
      ctx.beginPath();
      ctx.moveTo(elbow.x, elbow.y);
      ctx.lineTo(hand.x, hand.y);
      ctx.stroke();

      // Золотая полоска на наруче
      ctx.strokeStyle = col.trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((elbow.x + hand.x) * 0.5 - 3, (elbow.y + hand.y) * 0.5 - 2);
      ctx.lineTo((elbow.x + hand.x) * 0.5 + 3, (elbow.y + hand.y) * 0.5 + 2);
      ctx.stroke();

      // Перчатка
      ctx.fillStyle = '#221d20';
      ctx.strokeStyle = col.trim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 5.8 * scale, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Объёмный наплечник (содэ у самурая, шипастый у берсерка, многослойный у остальных)
      const pG = ctx.createRadialGradient(sh.x - 3, sh.y - 4, 1, sh.x, sh.y, 13 * scale);
      pG.addColorStop(0, 'rgba(255, 245, 230, 0.25)');
      pG.addColorStop(0.45, col.pauldron);
      pG.addColorStop(1, '#121015');
      ctx.fillStyle = pG;
      ctx.strokeStyle = '#0d0c10';
      ctx.lineWidth = 1.8;
      if (hero.id === 'samurai') {
        // Пластинчатый прямоугольный наплечник содэ
        ctx.beginPath();
        ctx.rect(sh.x - 10 * scale, sh.y - 9 * scale, 20 * scale, 20 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = col.trim;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sh.x - 9 * scale, sh.y - 2 * scale);
        ctx.lineTo(sh.x + 9 * scale, sh.y - 2 * scale);
        ctx.moveTo(sh.x - 9 * scale, sh.y + 5 * scale);
        ctx.lineTo(sh.x + 9 * scale, sh.y + 5 * scale);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 12 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();
        // Обод наплечника
        ctx.strokeStyle = col.trim;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 10.5 * scale, 0.2, PI - 0.2);
        ctx.stroke();

        if (hero.id === 'berserker') {
          // Боевой шип на плече берсерка
          ctx.fillStyle = '#d4c6b2';
          ctx.beginPath();
          ctx.moveTo(sh.x + side * 4, sh.y - 9 * scale);
          ctx.lineTo(sh.x + side * 14, sh.y - 20 * scale);
          ctx.lineTo(sh.x + side * 10, sh.y - 5 * scale);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (isRight) drawMainWeapon(hand);
      else drawOffhand(hand);
      ctx.restore();
    };

    // Торс, доспехи и голова
    const drawTorsoAndHead = () => {
      const torsoW = (24 * Math.abs(cosY) + 15.5 * Math.abs(sinY)) * scale;
      const chestC = proj(bodySwayX * 0.75, chestY, 0);
      const hipC = proj(bodySwayX * 0.35, hipY, 0);
      const headC = proj(bodySwayX * 0.85, headY, isAssassinHero ? 4 : 2);

      ctx.save();
      const isMage = hero.id === 'mage';
      const isAssassin = hero.id === 'assassin';
      // Набедренные пластины / длинная разрезанная мантия Мага Огня / рваные полы плаща-сюртука Ассасина
      if (isMage) {
        const tunicWave = Math.sin(time * 2.1) * 2.2;
        // Внутренняя тёмно-угольная туника (#221E1E)
        ctx.fillStyle = '#221E1E';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(hipC.x - torsoW * 0.85, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 0.85, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 1.05 + tunicWave, hipC.y + 50 * scale);
        ctx.lineTo(hipC.x - torsoW * 1.05 + tunicWave, hipC.y + 50 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Две длинные багровые полы мантии с мягким живым колыханием, золотой каймой и огненным узором
        for (const s of [-1, 1]) {
          const robeWave = Math.sin(time * 2.15 + s * 0.95) * 3.2;
          const robeLift = Math.cos(time * 2.15 + s * 0.95) * 1.3;
          const robeG = ctx.createLinearGradient(hipC.x, hipC.y, hipC.x, hipC.y + 56 * scale);
          robeG.addColorStop(0, '#9E2A1B');
          robeG.addColorStop(0.75, '#822015');
          robeG.addColorStop(1, '#3A1512');
          ctx.fillStyle = robeG;
          ctx.strokeStyle = '#161212';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(hipC.x + s * torsoW * 0.14, hipC.y + 2);
          ctx.lineTo(hipC.x + s * torsoW * 0.92, hipC.y);
          ctx.lineTo(hipC.x + s * torsoW * 1.24 + robeWave, hipC.y + (54 + robeLift) * scale);
          ctx.lineTo(hipC.x + s * torsoW * 0.36 + robeWave * 0.65, hipC.y + (50 + robeLift * 0.6) * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Огненно-оранжевые узоры пламени на полах (#D9531E)
          ctx.strokeStyle = '#D9531E';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(hipC.x + s * torsoW * 0.52 + robeWave * 0.7, hipC.y + (46 + robeLift * 0.7) * scale);
          ctx.quadraticCurveTo(
            hipC.x + s * torsoW * 0.84 + robeWave * 0.55,
            hipC.y + 34 * scale,
            hipC.x + s * torsoW * 1.08 + robeWave * 0.95,
            hipC.y + (48 + robeLift) * scale
          );
          ctx.stroke();

          // Золотая вышивка вдоль разреза мантии (#E5A823)
          ctx.strokeStyle = '#E5A823';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(hipC.x + s * torsoW * 0.18, hipC.y + 3);
          ctx.lineTo(hipC.x + s * torsoW * 0.4 + robeWave * 0.6, hipC.y + (48 + robeLift * 0.6) * scale);
          ctx.stroke();
        }
      } else if (isAssassin) {
        // Внутренняя тёмная туника и две длинные рваные полы сюртука Ассасина Сумерек с колыханием
        ctx.fillStyle = '#12151C';
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(hipC.x - torsoW * 0.8, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 0.8, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 0.92, hipC.y + 26 * scale);
        ctx.lineTo(hipC.x, hipC.y + 18 * scale);
        ctx.lineTo(hipC.x - torsoW * 0.92, hipC.y + 26 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        for (const s of [-1, 1]) {
          const flapWave = Math.sin(time * 2.75 + s * 1.1) * 2.8;
          const flapLift = Math.cos(time * 2.75 + s * 1.1) * 1.2;
          const flapG = ctx.createLinearGradient(hipC.x, hipC.y, hipC.x, hipC.y + 44 * scale);
          flapG.addColorStop(0, '#2A3548');
          flapG.addColorStop(0.45, '#191F2C');
          flapG.addColorStop(1, '#12151C');
          ctx.fillStyle = flapG;
          ctx.strokeStyle = '#0D1117';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(hipC.x + s * torsoW * 0.16, hipC.y + 1);
          ctx.lineTo(hipC.x + s * torsoW * 0.92, hipC.y);
          ctx.lineTo(hipC.x + s * torsoW * 1.18 + flapWave, hipC.y + (42 + flapLift) * scale);
          ctx.lineTo(hipC.x + s * torsoW * 0.72 + flapWave * 0.75, hipC.y + (34 + flapLift * 0.6) * scale);
          ctx.lineTo(hipC.x + s * torsoW * 0.42 + flapWave * 0.55, hipC.y + (40 + flapLift * 0.7) * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (hero.id === 'knight') {
        // Тёмная кольчужная юбка по центру + латные набедренные тассеты из воронёной стали с холодным стальным кантом
        ctx.fillStyle = '#343A44';
        ctx.strokeStyle = '#121418';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(hipC.x - torsoW * 0.72, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 0.72, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 0.82, hipC.y + 34 * scale);
        ctx.lineTo(hipC.x, hipC.y + 30 * scale);
        ctx.lineTo(hipC.x - torsoW * 0.82, hipC.y + 34 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Фактура кольчуги
        ctx.strokeStyle = 'rgba(18, 20, 24, 0.58)';
        ctx.lineWidth = 1.0;
        for (let r = 0; r < 5; r++) {
          const ry = hipC.y + 6 + r * 5.2 * scale;
          ctx.beginPath();
          ctx.moveTo(hipC.x - torsoW * 0.65, ry);
          ctx.lineTo(hipC.x + torsoW * 0.65, ry);
          ctx.stroke();
        }

        // Боковые латные тассеты с холодной стальной каймой
        for (const s of [-1, 1]) {
          ctx.fillStyle = '#2C323B';
          ctx.strokeStyle = '#8F9BA9';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(hipC.x + s * torsoW * 0.22, hipC.y + 1);
          ctx.lineTo(hipC.x + s * torsoW * 0.94, hipC.y);
          ctx.lineTo(hipC.x + s * torsoW * 1.08, hipC.y + 31 * scale);
          ctx.lineTo(hipC.x + s * torsoW * 0.36, hipC.y + 27 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (hero.id === 'spearman') {
        // Потёртая рваная бордовая туника (#702424) и коричневые ламеллярные набедренники (#6E4B32)
        ctx.fillStyle = '#702424';
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(hipC.x - torsoW * 0.86, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 0.86, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 1.02, hipC.y + 36 * scale);
        ctx.lineTo(hipC.x + torsoW * 0.45, hipC.y + 30 * scale);
        ctx.lineTo(hipC.x, hipC.y + 35 * scale);
        ctx.lineTo(hipC.x - torsoW * 0.5, hipC.y + 29 * scale);
        ctx.lineTo(hipC.x - torsoW * 1.02, hipC.y + 36 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Коричневые ламеллярные набедренные пластины поверх туники
        for (const s of [-1, 1]) {
          ctx.fillStyle = '#6E4B32';
          ctx.strokeStyle = '#17110E';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(hipC.x + s * torsoW * 0.14, hipC.y + 2);
          ctx.lineTo(hipC.x + s * torsoW * 0.92, hipC.y);
          ctx.lineTo(hipC.x + s * torsoW * 1.0, hipC.y + 24 * scale);
          ctx.lineTo(hipC.x + s * torsoW * 0.22, hipC.y + 24 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(23, 17, 14, 0.55)';
          ctx.lineWidth = 1.1;
          for (let r = 1; r <= 2; r++) {
            ctx.beginPath();
            ctx.moveTo(hipC.x + s * torsoW * 0.18, hipC.y + r * 8 * scale);
            ctx.lineTo(hipC.x + s * torsoW * 0.94, hipC.y + r * 8 * scale);
            ctx.stroke();
          }
        }
      } else if (hero.id === 'berserker') {
        // Рваная бордовая юбка (#6E2121) и грубые кожаные полосы с заклёпками
        ctx.fillStyle = '#6E2121';
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(hipC.x - torsoW * 0.88, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 0.88, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 1.06, hipC.y + 34 * scale);
        ctx.lineTo(hipC.x + torsoW * 0.52, hipC.y + 24 * scale);
        ctx.lineTo(hipC.x + torsoW * 0.12, hipC.y + 37 * scale);
        ctx.lineTo(hipC.x - torsoW * 0.34, hipC.y + 25 * scale);
        ctx.lineTo(hipC.x - torsoW * 0.72, hipC.y + 35 * scale);
        ctx.lineTo(hipC.x - torsoW * 1.04, hipC.y + 28 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Кожаные боевые полосы поверх юбки
        for (const off of [-0.62, -0.22, 0.22, 0.62]) {
          const sx = hipC.x + off * torsoW;
          ctx.fillStyle = '#4B3628';
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 1.3;
          ctx.fillRect(sx - 4.2 * scale, hipC.y + 2, 8.4 * scale, 18 * scale);
          ctx.strokeRect(sx - 4.2 * scale, hipC.y + 2, 8.4 * scale, 18 * scale);
          ctx.fillStyle = '#8C949E';
          ctx.beginPath();
          ctx.arc(sx, hipC.y + 14 * scale, 1.5 * scale, 0, TAU);
          ctx.fill();
        }
      } else if (hero.id === 'archer') {
        // Лесные зелёные полы охотничьей туники (#1E2D24) с разрезом
        for (const s of [-1, 1]) {
          const aWave = Math.sin(time * 2.2 + s * 0.9) * 1.8;
          ctx.fillStyle = '#1E2D24';
          ctx.strokeStyle = '#0E1110';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(hipC.x + s * torsoW * 0.1, hipC.y + 1);
          ctx.lineTo(hipC.x + s * torsoW * 0.88, hipC.y);
          ctx.lineTo(hipC.x + s * torsoW * 1.05 + aWave, hipC.y + 34 * scale);
          ctx.lineTo(hipC.x + s * torsoW * 0.24 + aWave * 0.6, hipC.y + 29 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (hero.id === 'samurai') {
        // Многослойные набедренники кусадзури (#24292E) с бирюзовой шнуровкой (#1E6B7B) и золотом (#D4AF37)
        for (const s of [-1, 0, 1]) {
          const kw = s === 0 ? torsoW * 0.62 : torsoW * 0.56;
          const kx = hipC.x + s * torsoW * 0.52 - kw * 0.5;
          const kh = 32 * scale;
          ctx.fillStyle = '#24292E';
          ctx.strokeStyle = '#0E1013';
          ctx.lineWidth = 1.7;
          ctx.fillRect(kx, hipC.y + 1, kw, kh);
          ctx.strokeRect(kx, hipC.y + 1, kw, kh);
          // 3 яруса бирюзовой шнуровки
          for (let r = 1; r <= 3; r++) {
            const ry = hipC.y + 1 + r * 7.6 * scale;
            ctx.strokeStyle = '#1E6B7B';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(kx + 2, ry);
            ctx.lineTo(kx + kw - 2, ry);
            ctx.stroke();
          }
          // Золотая окантовка по низу кусадзури
          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(kx + 1, hipC.y + kh - 1.5);
          ctx.lineTo(kx + kw - 1, hipC.y + kh - 1.5);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = col.cloak;
        ctx.strokeStyle = '#0a090d';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(hipC.x - torsoW * 0.85, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 0.85, hipC.y);
        ctx.lineTo(hipC.x + torsoW * 1.0, hipC.y + 24 * scale);
        ctx.lineTo(hipC.x, hipC.y + 18 * scale);
        ctx.lineTo(hipC.x - torsoW * 1.0, hipC.y + 24 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Кираса / торс
      ctx.fillStyle = isMage
        ? '#9E2A1B'
        : isAssassin
          ? '#191F2C'
          : isKnightHero
            ? '#2C323B'
            : isSpearmanHero
              ? '#6E4B32'
              : isBerserkerHero
                ? '#C79374'
                : isArcherHero
                  ? '#3A3530'
                  : isSamuraiHero
                    ? '#24292E'
                    : col.armor;
      ctx.strokeStyle = isMage ? '#161212' : isAssassin ? '#0D1117' : isKnightHero ? '#121418' : isArcherHero ? '#0E1110' : isSamuraiHero ? '#0E1013' : '#141010';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(chestC.x - torsoW, chestC.y - 9);
      ctx.lineTo(chestC.x + torsoW, chestC.y - 9);
      ctx.lineTo(hipC.x + torsoW * 0.8, hipC.y + 6);
      ctx.lineTo(hipC.x - torsoW * 0.8, hipC.y + 6);
      ctx.closePath();
      ctx.fill();

      // Объёмный металлический градиент кирасы
      const torsoShade = ctx.createLinearGradient(chestC.x - torsoW, chestC.y, chestC.x + torsoW, hipC.y);
      torsoShade.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
      torsoShade.addColorStop(0.35, 'rgba(255, 248, 235, 0.12)');
      torsoShade.addColorStop(0.65, 'rgba(0, 0, 0, 0.14)');
      torsoShade.addColorStop(1, 'rgba(0, 0, 0, 0.54)');
      ctx.fillStyle = torsoShade;
      ctx.fill();
      ctx.stroke();

      // Классовые элементы нагрудника (и круговой рельеф доспеха на 360°)
      const chestFront = proj(bodySwayX * 0.7, chestY + 14, 13);
      if (isSpearmanHero) {
        // Коричневая ламеллярная решётка пластин (#6E4B32) по всему торсу (спереди, сбоку и со спины)
        ctx.strokeStyle = 'rgba(23, 17, 14, 0.56)';
        ctx.lineWidth = 1.25;
        for (let row = 0; row < 5; row++) {
          const ry = chestC.y + 1 + row * 9.5 * scale;
          const wRatio = 0.88 - row * 0.03;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * wRatio, ry);
          ctx.lineTo(chestC.x + torsoW * wRatio, ry);
          ctx.stroke();
        }
        for (const colF of [-0.5, -0.25, 0, 0.25, 0.5]) {
          ctx.beginPath();
          ctx.moveTo(chestC.x + torsoW * colF, chestC.y - 2);
          ctx.lineTo(hipC.x + torsoW * colF * 0.82, hipC.y - 4);
          ctx.stroke();
        }
      } else if (isSamuraiHero) {
        // Пластины кирасы до-мару (#24292E) с бирюзовой шнуровкой (#1E6B7B) и золотыми накладками (#D4AF37) на 360°
        for (let row = 0; row < 4; row++) {
          const ry = chestC.y + 4 + row * 10.5 * scale;
          const wR = 0.86 - row * 0.03;
          ctx.strokeStyle = '#0E1013';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * wR, ry);
          ctx.lineTo(chestC.x + torsoW * wR, ry);
          ctx.stroke();
          ctx.strokeStyle = '#1E6B7B';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * wR + 2, ry + 2.2);
          ctx.lineTo(chestC.x + torsoW * wR - 2, ry + 2.2);
          ctx.stroke();
        }
        // Золотая верхняя накладка кирасы (#D4AF37)
        ctx.fillStyle = '#D4AF37';
        ctx.strokeStyle = '#0E1013';
        ctx.lineWidth = 1.2;
        ctx.fillRect(chestC.x - torsoW * 0.72, chestC.y - 7, torsoW * 1.44, 5.2 * scale);
        ctx.strokeRect(chestC.x - torsoW * 0.72, chestC.y - 7, torsoW * 1.44, 5.2 * scale);
      } else if (isBerserkerHero) {
        // Мускульный рельеф торса + перекрёстные кожаные ремни на 360°
        ctx.strokeStyle = 'rgba(130, 82, 58, 0.55)';
        ctx.lineWidth = 1.8;
        if (cosY > -0.25) {
          // Грудные мышцы и пресс
          ctx.beginPath();
          ctx.moveTo(chestFront.x - torsoW * 0.5, chestC.y + 8);
          ctx.quadraticCurveTo(chestFront.x - torsoW * 0.2, chestC.y + 14, chestFront.x, chestC.y + 9);
          ctx.quadraticCurveTo(chestFront.x + torsoW * 0.2, chestC.y + 14, chestFront.x + torsoW * 0.5, chestC.y + 8);
          ctx.moveTo(chestFront.x, chestC.y + 10);
          ctx.lineTo(chestFront.x, hipC.y - 8);
          ctx.stroke();
        } else {
          // Мощные лопатки со спины
          ctx.beginPath();
          ctx.moveTo(chestC.x, chestC.y + 4);
          ctx.lineTo(hipC.x, hipC.y - 8);
          ctx.stroke();
        }
        // Перекрёстные кожаные ремни с чётким контуром
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 6.8;
        ctx.beginPath();
        ctx.moveTo(chestC.x - torsoW * 0.82, chestC.y - 6);
        ctx.lineTo(hipC.x + torsoW * 0.72, hipC.y - 2);
        ctx.moveTo(chestC.x + torsoW * 0.82, chestC.y - 6);
        ctx.lineTo(hipC.x - torsoW * 0.72, hipC.y - 2);
        ctx.stroke();
        ctx.strokeStyle = '#523727';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(chestC.x - torsoW * 0.82, chestC.y - 6);
        ctx.lineTo(hipC.x + torsoW * 0.72, hipC.y - 2);
        ctx.moveTo(chestC.x + torsoW * 0.82, chestC.y - 6);
        ctx.lineTo(hipC.x - torsoW * 0.72, hipC.y - 2);
        ctx.stroke();
        if (cosY > -0.25) {
          // Железное кольцо-пряжка в перекрестье ремней на груди
          ctx.fillStyle = '#5C636E';
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(chestFront.x, chestFront.y + 1, 5.4 * scale, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#C79374';
          ctx.beginPath();
          ctx.arc(chestFront.x, chestFront.y + 1, 2.2 * scale, 0, TAU);
          ctx.fill();
        }
      }

      if (cosY > -0.3) {
        if (hero.id === 'knight') {
          // Тёмная воронёная кираса с холодным стальным кантом и кованым стальным крестом
          ctx.strokeStyle = '#9AA7B8';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * 0.76, chestC.y - 6);
          ctx.quadraticCurveTo(chestFront.x, chestC.y + 6, chestC.x + torsoW * 0.76, chestC.y - 6);
          ctx.stroke();

          // Кованый стальной рыцарский крест на груди
          ctx.strokeStyle = '#121418';
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(chestFront.x, chestC.y + 2);
          ctx.lineTo(chestFront.x, hipC.y - 10);
          ctx.moveTo(chestFront.x - torsoW * 0.42, chestFront.y + 2);
          ctx.lineTo(chestFront.x + torsoW * 0.42, chestFront.y + 2);
          ctx.stroke();

          ctx.strokeStyle = '#8F9BA9';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(chestFront.x, chestC.y + 2);
          ctx.lineTo(chestFront.x, hipC.y - 10);
          ctx.moveTo(chestFront.x - torsoW * 0.42, chestFront.y + 2);
          ctx.lineTo(chestFront.x + torsoW * 0.42, chestFront.y + 2);
          ctx.stroke();

          ctx.fillStyle = '#CBD5E1';
          ctx.beginPath();
          ctx.arc(chestFront.x, chestFront.y + 2, 2.4 * scale, 0, TAU);
          ctx.fill();
        } else if (hero.id === 'archer') {
          // Кожаная куртка (#3A3530) с прострочкой и диагональным ремнём колчана
          ctx.strokeStyle = '#1E1A17';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(chestFront.x, chestC.y - 2);
          ctx.lineTo(chestFront.x, hipC.y - 4);
          ctx.stroke();
          // Кожаная шнуровка на груди
          ctx.strokeStyle = '#6B5E52';
          ctx.lineWidth = 1.2;
          for (let k = 0; k < 4; k++) {
            const ly = chestC.y + 6 + k * 7.5 * scale;
            ctx.beginPath();
            ctx.moveTo(chestFront.x - 4.5, ly);
            ctx.lineTo(chestFront.x + 4.5, ly + 2);
            ctx.stroke();
          }
          // Диагональный ремень колчана через грудь
          ctx.strokeStyle = '#0E1110';
          ctx.lineWidth = 5.4;
          ctx.beginPath();
          ctx.moveTo(chestC.x + torsoW * 0.72, chestC.y - 5);
          ctx.lineTo(hipC.x - torsoW * 0.68, hipC.y - 2);
          ctx.stroke();
          ctx.strokeStyle = '#52473E';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(chestC.x + torsoW * 0.72, chestC.y - 5);
          ctx.lineTo(hipC.x - torsoW * 0.68, hipC.y - 2);
          ctx.stroke();
        } else if (hero.id === 'samurai') {
          // Диагональная тёмно-серая перевязь на кирасе Самурая
          ctx.strokeStyle = '#0E1013';
          ctx.lineWidth = 6.2;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * 0.72, chestC.y - 4);
          ctx.lineTo(hipC.x + torsoW * 0.65, hipC.y - 2);
          ctx.stroke();
          ctx.strokeStyle = '#5A5D64';
          ctx.lineWidth = 3.6;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * 0.72, chestC.y - 4);
          ctx.lineTo(hipC.x + torsoW * 0.65, hipC.y - 2);
          ctx.stroke();
        } else if (hero.id === 'assassin') {
          // Тёмная кожаная броня с сегментами и перекрёстными ремнями + пряжка
          const vestW = torsoW * 0.76;
          ctx.fillStyle = '#2A3548';
          ctx.strokeStyle = '#0D1117';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(chestFront.x - vestW, chestC.y - 2);
          ctx.lineTo(chestFront.x + vestW, chestC.y - 2);
          ctx.lineTo(chestFront.x + vestW * 0.72, hipC.y - 8);
          ctx.lineTo(chestFront.x, hipC.y - 4);
          ctx.lineTo(chestFront.x - vestW * 0.72, hipC.y - 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Горизонтальная прострочка кожаной кирасы
          ctx.strokeStyle = 'rgba(13, 17, 23, 0.55)';
          ctx.lineWidth = 1.2;
          for (let row = 0; row < 3; row++) {
            const ry = chestC.y + 8 + row * 10 * scale;
            ctx.beginPath();
            ctx.moveTo(chestFront.x - vestW * 0.75, ry);
            ctx.lineTo(chestFront.x + vestW * 0.75, ry);
            ctx.stroke();
          }

          // Перекрёстные кожаные ремни с чётким контуром
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#0D1117';
          ctx.lineWidth = 5.4;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * 0.82, chestC.y - 5);
          ctx.lineTo(hipC.x + torsoW * 0.68, hipC.y - 2);
          ctx.moveTo(chestC.x + torsoW * 0.82, chestC.y - 5);
          ctx.lineTo(hipC.x - torsoW * 0.68, hipC.y - 2);
          ctx.stroke();

          ctx.strokeStyle = '#36445C';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * 0.82, chestC.y - 5);
          ctx.lineTo(hipC.x + torsoW * 0.68, hipC.y - 2);
          ctx.moveTo(chestC.x + torsoW * 0.82, chestC.y - 5);
          ctx.lineTo(hipC.x - torsoW * 0.68, hipC.y - 2);
          ctx.stroke();

          // Металлическая пряжка в перекрестье ремней
          ctx.fillStyle = '#64748B';
          ctx.strokeStyle = '#0D1117';
          ctx.lineWidth = 1.2;
          ctx.fillRect(chestFront.x - 3.8, chestFront.y - 3.2, 7.6, 6.4);
          ctx.strokeRect(chestFront.x - 3.8, chestFront.y - 3.2, 7.6, 6.4);
          ctx.fillStyle = '#12151C';
          ctx.fillRect(chestFront.x - 1.6, chestFront.y - 1.3, 3.2, 2.6);
        } else if (hero.id === 'mage') {
          // Тёмно-стальной нагрудник (#383335 -> #221E1E) поверх багровой мантии
          const plateW = torsoW * 0.72;
          const plateG = ctx.createLinearGradient(chestFront.x - plateW, chestC.y, chestFront.x + plateW, hipC.y);
          plateG.addColorStop(0, '#443E40');
          plateG.addColorStop(0.5, '#2A2527');
          plateG.addColorStop(1, '#1A1617');
          ctx.fillStyle = plateG;
          ctx.strokeStyle = '#161212';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(chestFront.x - plateW, chestC.y - 2);
          ctx.lineTo(chestFront.x + plateW, chestC.y - 2);
          ctx.lineTo(chestFront.x + plateW * 0.65, hipC.y - 12);
          ctx.lineTo(chestFront.x, hipC.y - 4);
          ctx.lineTo(chestFront.x - plateW * 0.65, hipC.y - 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Багровый воротник-накидка с золотой каймой и парными золотыми застёжками
          ctx.fillStyle = '#9E2A1B';
          ctx.strokeStyle = '#E5A823';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(chestC.x - torsoW * 0.96, chestC.y - 9);
          ctx.lineTo(chestC.x + torsoW * 0.96, chestC.y - 9);
          ctx.lineTo(chestFront.x + plateW * 0.55, chestC.y + 5);
          ctx.lineTo(chestFront.x, chestC.y + 1);
          ctx.lineTo(chestFront.x - plateW * 0.55, chestC.y + 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          for (const s of [-1, 1]) {
            ctx.fillStyle = '#E5A823';
            ctx.strokeStyle = '#161212';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(chestFront.x + s * plateW * 0.48, chestC.y + 1, 2.7 * scale, 0, TAU);
            ctx.fill();
            ctx.stroke();
          }

          // Нагрудный медальон-кристалл с мерцающим живым огнём в центре
          const medY = chestFront.y + 2;
          const mPulse = 0.68 + 0.26 * Math.sin(time * 4.8) + 0.08 * Math.sin(time * 11.4);
          const mRad = 12 + 3.2 * Math.sin(time * 4.8);
          const mg = ctx.createRadialGradient(chestFront.x, medY, 1, chestFront.x, medY, mRad);
          mg.addColorStop(0, `rgba(255, 248, 204, ${Math.min(1, mPulse).toFixed(3)})`);
          mg.addColorStop(0.42, `rgba(229, 168, 35, ${(mPulse * 0.9).toFixed(3)})`);
          mg.addColorStop(0.72, `rgba(217, 83, 30, ${(mPulse * 0.75).toFixed(3)})`);
          mg.addColorStop(1, 'rgba(158, 42, 27, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(chestFront.x, medY, mRad, 0, TAU);
          ctx.fill();

          ctx.fillStyle = '#D9531E';
          ctx.strokeStyle = '#E5A823';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(chestFront.x, medY - 7.8);
          ctx.quadraticCurveTo(chestFront.x + 5.6, medY + 1, chestFront.x, medY + 5.8);
          ctx.quadraticCurveTo(chestFront.x - 5.6, medY + 1, chestFront.x, medY - 7.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fff6d4';
          ctx.globalAlpha = 0.78 + 0.22 * Math.sin(time * 7.2);
          ctx.beginPath();
          ctx.arc(chestFront.x, medY + 0.4, 2.2 + Math.sin(time * 6.0) * 0.35, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      if (isAssassin) {
        // Драпированный ворот-накидка плаща вокруг плеч и шеи (виден на 360°)
        const collarG = ctx.createLinearGradient(chestC.x, chestC.y - 14, chestC.x, chestC.y + 10);
        collarG.addColorStop(0, '#2A3548');
        collarG.addColorStop(0.55, '#191F2C');
        collarG.addColorStop(1, '#12151C');
        ctx.fillStyle = collarG;
        ctx.strokeStyle = '#0D1117';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(chestC.x - torsoW * 1.06, chestC.y - 9);
        ctx.quadraticCurveTo(chestC.x, chestC.y - 14, chestC.x + torsoW * 1.06, chestC.y - 9);
        ctx.quadraticCurveTo(chestC.x + torsoW * 0.72, chestC.y + 7, chestC.x, chestC.y + 4);
        ctx.quadraticCurveTo(chestC.x - torsoW * 0.72, chestC.y + 7, chestC.x - torsoW * 1.06, chestC.y - 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки на вороте
        ctx.strokeStyle = 'rgba(13, 17, 23, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(chestC.x - torsoW * 0.68, chestC.y - 5);
        ctx.quadraticCurveTo(chestC.x, chestC.y + 2, chestC.x + torsoW * 0.68, chestC.y - 5);
        ctx.stroke();
      }

      if (hero.id === 'spearman') {
        // Алый плащ-шарф (#8F2626) через плечо и шею с бронзовой застёжкой (виден на 360°)
        const scarfG = ctx.createLinearGradient(chestC.x, chestC.y - 14, chestC.x, chestC.y + 14);
        scarfG.addColorStop(0, '#A32D2D');
        scarfG.addColorStop(0.6, '#8F2626');
        scarfG.addColorStop(1, '#591616');
        ctx.fillStyle = scarfG;
        ctx.strokeStyle = '#17110E';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(chestC.x - torsoW * 1.05, chestC.y - 10);
        ctx.quadraticCurveTo(chestC.x, chestC.y - 14, chestC.x + torsoW * 1.02, chestC.y - 8);
        ctx.quadraticCurveTo(chestC.x + torsoW * 0.55, chestC.y + 10, chestC.x - torsoW * 0.15, chestC.y + 9);
        ctx.quadraticCurveTo(chestC.x - torsoW * 0.85, chestC.y + 12, chestC.x - torsoW * 1.05, chestC.y - 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Бронзовая застёжка плаща
        if (cosY > -0.25) {
          const clasp = proj(-10, chestY - 2, 14);
          ctx.fillStyle = '#C9A258';
          ctx.strokeStyle = '#17110E';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(clasp.x, clasp.y, 3.0 * scale, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
      }

      if (hero.id === 'archer') {
        // Драпированный лесной зелёный ворот-пелерина (#1E2D24) на плечах (виден на 360°)
        const aCollarG = ctx.createLinearGradient(chestC.x, chestC.y - 14, chestC.x, chestC.y + 10);
        aCollarG.addColorStop(0, '#293D31');
        aCollarG.addColorStop(0.6, '#1E2D24');
        aCollarG.addColorStop(1, '#121C16');
        ctx.fillStyle = aCollarG;
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(chestC.x - torsoW * 1.04, chestC.y - 9);
        ctx.quadraticCurveTo(chestC.x, chestC.y - 14, chestC.x + torsoW * 1.04, chestC.y - 9);
        ctx.quadraticCurveTo(chestC.x + torsoW * 0.72, chestC.y + 7, chestC.x, chestC.y + 4);
        ctx.quadraticCurveTo(chestC.x - torsoW * 0.72, chestC.y + 7, chestC.x - torsoW * 1.04, chestC.y - 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (hero.id === 'berserker') {
        // Асимметричная меховая накидка на левом плече и шее берсерка (#6E503A)
        const furCollarX = chestC.x - torsoW * 0.25 * cosY;
        ctx.fillStyle = '#664935';
        ctx.strokeStyle = '#141010';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(furCollarX, chestC.y - 7, torsoW * 0.85 + 4, 9.5 * scale, -0.12 * cosY, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#8C6A4E';
        ctx.lineWidth = 1.2;
        for (let k = -3; k <= 3; k++) {
          ctx.beginPath();
          ctx.moveTo(furCollarX + k * 5.2, chestC.y - 11);
          ctx.lineTo(furCollarX + k * 6.0, chestC.y + 1);
          ctx.stroke();
        }
      }

      // Пояс с резной пряжкой
      const beltH = isBerserkerHero ? 12.5 : isSamuraiHero ? 10.5 : 9;
      ctx.fillStyle = isMage
        ? '#2B201C'
        : isAssassin
          ? '#1C1B22'
          : isSamuraiHero
            ? '#1E6B7B'
            : isBerserkerHero
              ? '#3A271C'
              : '#251E19';
      ctx.fillRect(hipC.x - torsoW * 0.86, hipC.y - beltH * 0.72, torsoW * 1.72, beltH);
      ctx.strokeStyle = isMage ? '#161212' : isAssassin ? '#0D1117' : '#0E1013';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hipC.x - torsoW * 0.86, hipC.y - beltH * 0.72, torsoW * 1.72, beltH);
      if (cosY > -0.3) {
        const buckle = proj(0, hipY - 2.5, 15);
        if (isBerserkerHero) {
          // Массивная железная пряжка-щит Берсерка Крови
          ctx.fillStyle = '#6E7580';
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(buckle.x - 7.5, buckle.y - 6.5);
          ctx.lineTo(buckle.x + 7.5, buckle.y - 6.5);
          ctx.lineTo(buckle.x + 6.5, buckle.y + 3);
          ctx.lineTo(buckle.x, buckle.y + 7.5);
          ctx.lineTo(buckle.x - 6.5, buckle.y + 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#2B2F36';
          ctx.beginPath();
          ctx.arc(buckle.x, buckle.y - 0.5, 2.3, 0, TAU);
          ctx.fill();
        } else {
          ctx.fillStyle = isMage
            ? '#E5A823'
            : isAssassin
              ? '#64748B'
              : isKnightHero
                ? '#8F9BA9'
                : isSamuraiHero
                  ? '#D4AF37'
                  : isSpearmanHero
                    ? '#B88A44'
                    : '#6B5E52';
          ctx.fillRect(buckle.x - 5.5, buckle.y - 4.5, 11, 9);
          ctx.fillStyle = isAssassin ? '#12151C' : '#1b1410';
          ctx.fillRect(buckle.x - 2.5, buckle.y - 2, 5, 4);
        }
      }
      if (isArcherHero) {
        // Кожаный подсумок и поясной кинжал Лучника Тени (вращаются в 3D на 360°)
        const pouchA = proj(-16, hipY + 5, 6);
        ctx.fillStyle = '#3A3530';
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 1.4;
        ctx.fillRect(pouchA.x - 4.4 * scale, pouchA.y - 5.2 * scale, 8.8 * scale, 10.2 * scale);
        ctx.strokeRect(pouchA.x - 4.4 * scale, pouchA.y - 5.2 * scale, 8.8 * scale, 10.2 * scale);

        const dagTop = proj(15, hipY + 2, 7);
        const dagBot = proj(21, hipY + 26, 5);
        ctx.strokeStyle = '#0E1110';
        ctx.lineWidth = 5.4 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dagTop.x, dagTop.y);
        ctx.lineTo(dagBot.x, dagBot.y);
        ctx.stroke();
        ctx.strokeStyle = '#4A3F36';
        ctx.lineWidth = 3.0 * scale;
        ctx.beginPath();
        ctx.moveTo(dagTop.x, dagTop.y);
        ctx.lineTo(dagBot.x, dagBot.y);
        ctx.stroke();
        // Рукоять и гарда поясного кинжала
        ctx.strokeStyle = '#8C949E';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(dagTop.x - 3.5, dagTop.y + 1);
        ctx.lineTo(dagTop.x + 3.5, dagTop.y - 1);
        ctx.stroke();
      }
      if (isAssassin) {
        // Кожаные поясные подсумки по бокам (корректно вращаются в 3D на 360°)
        const pouches = [
          proj(-16, hipY + 5, 6),
          proj(16, hipY + 5, 4)
        ].sort((a, b) => a.z - b.z);
        for (const pPos of pouches) {
          ctx.fillStyle = '#332924';
          ctx.strokeStyle = '#0D1117';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.rect(pPos.x - 4.6 * scale, pPos.y - 5.5 * scale, 9.2 * scale, 10.5 * scale);
          ctx.fill();
          ctx.stroke();
          // Клапан подсумка и металлическая заклёпка
          ctx.fillStyle = '#42352E';
          ctx.fillRect(pPos.x - 4.2 * scale, pPos.y - 5.2 * scale, 8.4 * scale, 4.2 * scale);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(pPos.x - 1.1, pPos.y - 1.8, 2.2, 2.2);
        }
      }
      if (isMage) {
        // Фолиант заклинаний и кожаный подсумок на поясе Мага Огня
        const bookPos = proj(17, hipY + 9, 6);
        ctx.fillStyle = '#4A2C22';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.4;
        ctx.fillRect(bookPos.x - 5.5 * scale, bookPos.y - 7 * scale, 11 * scale, 14 * scale);
        ctx.strokeRect(bookPos.x - 5.5 * scale, bookPos.y - 7 * scale, 11 * scale, 14 * scale);
        ctx.strokeStyle = '#E5A823';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bookPos.x - 3.5 * scale, bookPos.y - 5 * scale, 7 * scale, 10 * scale);

        const pouchPos = proj(-17, hipY + 8, 5);
        ctx.fillStyle = '#523628';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pouchPos.x, pouchPos.y, 5.5 * scale, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E5A823';
        ctx.fillRect(pouchPos.x - 1.5, pouchPos.y - 2, 3, 2.5);
      }

      // Горжет / шея
      ctx.fillStyle = '#141216';
      ctx.fillRect(headC.x - 7 * scale, headC.y + 10 * scale, 14 * scale, 12 * scale);

      const isHooded = hero.id === 'archer' || hero.id === 'mage' || hero.id === 'assassin';
      const nosePt = proj(0, headY + 2, 17);
      const visorVis = cosY > -0.35;

      if (isHooded) {
        const hoodBackX = headC.x - sinY * (isAssassin ? 12 : isArcherHero ? 11 : 9) * scale;
        ctx.fillStyle = isMage ? '#9E2A1B' : isAssassin ? '#191F2C' : isArcherHero ? '#1E2D24' : col.cloak;
        ctx.strokeStyle = isMage ? '#161212' : isAssassin ? '#0D1117' : isArcherHero ? '#0E1110' : '#09080b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(headC.x - 20 * scale, headC.y + 18 * scale);
        ctx.quadraticCurveTo(
          headC.x - (isAssassin ? 24 : 23) * scale,
          headC.y - 7 * scale,
          hoodBackX,
          headC.y - (isMage ? 27 : isAssassin ? 28 : isArcherHero ? 26 : 24) * scale
        );
        ctx.quadraticCurveTo(
          headC.x + (isAssassin ? 24 : 23) * scale,
          headC.y - 7 * scale,
          headC.x + 20 * scale,
          headC.y + 18 * scale
        );
        ctx.quadraticCurveTo(headC.x, headC.y + 23 * scale, headC.x - 20 * scale, headC.y + 18 * scale);
        ctx.closePath();
        ctx.fill();

        const hoodShade = ctx.createLinearGradient(headC.x, headC.y - 27 * scale, headC.x, headC.y + 19 * scale);
        if (isAssassin) {
          hoodShade.addColorStop(0, 'rgba(42, 53, 72, 0.55)');
          hoodShade.addColorStop(0.5, 'rgba(25, 31, 44, 0.15)');
          hoodShade.addColorStop(1, 'rgba(13, 17, 23, 0.72)');
        } else if (isArcherHero) {
          hoodShade.addColorStop(0, 'rgba(56, 86, 68, 0.45)');
          hoodShade.addColorStop(0.5, 'rgba(22, 34, 27, 0.16)');
          hoodShade.addColorStop(1, 'rgba(10, 15, 12, 0.68)');
        } else {
          hoodShade.addColorStop(0, isMage ? 'rgba(255, 180, 120, 0.14)' : 'rgba(255, 240, 220, 0.1)');
          hoodShade.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
          hoodShade.addColorStop(1, 'rgba(0, 0, 0, 0.56)');
        }
        ctx.fillStyle = hoodShade;
        ctx.fill();
        ctx.stroke();

        // Складки ткани на капюшоне Ассасина и Лучника Тени
        if (isAssassin || isArcherHero) {
          ctx.strokeStyle = isArcherHero ? 'rgba(10, 15, 12, 0.55)' : 'rgba(13, 17, 23, 0.55)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(hoodBackX, headC.y - 24 * scale);
          ctx.quadraticCurveTo(headC.x - sinY * 4 * scale, headC.y - 4 * scale, headC.x - sinY * 2 * scale, headC.y + 15 * scale);
          ctx.stroke();
        }

        if (visorVis) {
          const faceX = headC.x + sinY * 8.5 * scale;
          const faceW = Math.max(8, 14 * Math.max(0.28, cosY)) * scale;
          const faceH = 14 * scale;

          if (isAssassin) {
            // Глубокая тень внутри заострённого капюшона
            ctx.fillStyle = '#080A0F';
            ctx.strokeStyle = '#2A3548';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(faceX, headC.y - 15.5 * scale);
            ctx.quadraticCurveTo(faceX + faceW * 1.08, headC.y - 4 * scale, faceX + faceW * 0.85, headC.y + 13 * scale);
            ctx.quadraticCurveTo(faceX, headC.y + 16.5 * scale, faceX - faceW * 0.85, headC.y + 13 * scale);
            ctx.quadraticCurveTo(faceX - faceW * 1.08, headC.y - 4 * scale, faceX, headC.y - 15.5 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Чёрная тканевая маска на нижней половине лица (#12151C)
            ctx.fillStyle = '#12151C';
            ctx.strokeStyle = '#2A3548';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(faceX - faceW * 0.9, headC.y + 1.5 * scale);
            ctx.quadraticCurveTo(faceX, headC.y - 1.0 * scale, faceX + faceW * 0.9, headC.y + 1.5 * scale);
            ctx.lineTo(faceX + faceW * 0.8, headC.y + 12.5 * scale);
            ctx.quadraticCurveTo(faceX, headC.y + 15.5 * scale, faceX - faceW * 0.8, headC.y + 12.5 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Два чётких светящихся ледяно-голубых глаза (#38BDF8 / #7DD3FC / #E0F2FE) с мягким мерцанием (0 shadowBlur)
            const eyePulse = 0.76 + 0.24 * Math.sin(time * 4.2) + 0.08 * Math.sin(time * 9.7);
            ctx.save();
            ctx.globalAlpha = Math.min(1, 0.84 + 0.16 * eyePulse);
            const drawIceEye = (ex, ey, dir) => {
              const eg = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, (6.2 + 2.5 * eyePulse) * scale);
              eg.addColorStop(0, 'rgba(125, 211, 252, 0.65)');
              eg.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
              eg.addColorStop(1, 'rgba(56, 189, 248, 0)');
              ctx.fillStyle = eg;
              ctx.beginPath();
              ctx.arc(ex, ey, (6.2 + 2.5 * eyePulse) * scale, 0, TAU);
              ctx.fill();

              ctx.fillStyle = '#38BDF8';
              ctx.beginPath();
              ctx.moveTo(ex - dir * 2.9 * scale, ey - 1.55 * scale);
              ctx.lineTo(ex + dir * 2.6 * scale, ey + 0.2 * scale);
              ctx.lineTo(ex - dir * 1.4 * scale, ey + 1.55 * scale);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = '#E0F2FE';
              ctx.beginPath();
              ctx.arc(ex - dir * 0.3 * scale, ey, (1.05 + 0.18 * eyePulse) * scale, 0, TAU);
              ctx.fill();
            };

            if (cosY > 0.22) {
              const eyeOff = 4.6 * cosY * scale;
              drawIceEye(faceX - eyeOff, headC.y - 2.4 * scale, 1);
              drawIceEye(faceX + eyeOff, headC.y - 2.4 * scale, -1);
            } else {
              drawIceEye(faceX + sinY * 2.2 * scale, headC.y - 2.4 * scale, sinY >= 0 ? -1 : 1);
            }
            ctx.restore();
          } else if (isArcherHero) {
            // Тень внутри лесного капюшона Лучника Тени, чёрная маска (#191B1F) и тихое мерцание глаз
            ctx.fillStyle = '#0A0D0B';
            ctx.strokeStyle = '#2B4235';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(faceX, headC.y - 14.5 * scale);
            ctx.quadraticCurveTo(faceX + faceW * 1.05, headC.y - 3 * scale, faceX + faceW * 0.84, headC.y + 12.5 * scale);
            ctx.quadraticCurveTo(faceX, headC.y + 15.5 * scale, faceX - faceW * 0.84, headC.y + 12.5 * scale);
            ctx.quadraticCurveTo(faceX - faceW * 1.05, headC.y - 3 * scale, faceX, headC.y - 14.5 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Узкая полоска лица в тени капюшона
            ctx.fillStyle = '#9C7E66';
            ctx.fillRect(faceX - faceW * 0.72, headC.y - 5.2 * scale, faceW * 1.44, 6.2 * scale);

            // Чёрная маска на нижней половине лица (#191B1F)
            ctx.fillStyle = '#191B1F';
            ctx.strokeStyle = '#0E1110';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(faceX - faceW * 0.86, headC.y + 0.8 * scale);
            ctx.quadraticCurveTo(faceX, headC.y - 1.5 * scale, faceX + faceW * 0.86, headC.y + 0.8 * scale);
            ctx.lineTo(faceX + faceW * 0.78, headC.y + 12.2 * scale);
            ctx.quadraticCurveTo(faceX, headC.y + 15.0 * scale, faceX - faceW * 0.78, headC.y + 12.2 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Тихое мерцание глаз под капюшоном (0 shadowBlur)
            const archEyeP = 0.62 + 0.38 * Math.sin(time * 2.8);
            ctx.save();
            const drawArchGlow = (ex, ey) => {
              const ag = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, (5.2 + 2 * archEyeP) * scale);
              ag.addColorStop(0, 'rgba(134, 232, 162, 0.52)');
              ag.addColorStop(1, 'rgba(134, 232, 162, 0)');
              ctx.fillStyle = ag;
              ctx.beginPath();
              ctx.arc(ex, ey, (5.2 + 2 * archEyeP) * scale, 0, TAU);
              ctx.fill();
            };
            if (cosY > 0.24) {
              const eyeOff = 4.3 * cosY * scale;
              drawArchGlow(faceX - eyeOff, headC.y - 1.5 * scale);
              drawArchGlow(faceX + eyeOff, headC.y - 1.5 * scale);
              ctx.fillStyle = `rgba(186, 248, 198, ${(0.72 + 0.28 * archEyeP).toFixed(3)})`;
              ctx.fillRect(faceX - eyeOff - 1.6, headC.y - 2.6 * scale, 3.2, 2.2);
              ctx.fillRect(faceX + eyeOff - 1.6, headC.y - 2.6 * scale, 3.2, 2.2);
            } else {
              drawArchGlow(faceX + sinY * 2, headC.y - 1.5 * scale);
              ctx.fillStyle = `rgba(186, 248, 198, ${(0.72 + 0.28 * archEyeP).toFixed(3)})`;
              ctx.fillRect(faceX + sinY * 2 - 1.5, headC.y - 2.6 * scale, 3.0, 2.2);
            }
            ctx.restore();
          } else {
            ctx.fillStyle = isMage ? '#161112' : '#07060a';
            ctx.strokeStyle = isMage ? '#E5A823' : col.trim;
            ctx.lineWidth = isMage ? 2.3 : 1.4;
            ctx.beginPath();
            ctx.ellipse(faceX, headC.y + 1 * scale, faceW, faceH, 0, 0, TAU);
            ctx.fill();
            ctx.stroke();

            // Светящиеся глаза в тени капюшона (0 shadowBlur)
            ctx.save();
            const drawHoodEyeGlow = (ex, ey) => {
              const hg = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, 6.2 * scale);
              hg.addColorStop(0, isMage ? 'rgba(255, 226, 138, 0.65)' : 'rgba(220, 230, 255, 0.55)');
              hg.addColorStop(0.5, isMage ? 'rgba(217, 83, 30, 0.28)' : 'rgba(140, 170, 220, 0.22)');
              hg.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = hg;
              ctx.beginPath();
              ctx.arc(ex, ey, 6.2 * scale, 0, TAU);
              ctx.fill();
            };
            if (cosY > 0.25) {
              const eyeOff = 4.2 * cosY * scale;
              drawHoodEyeGlow(faceX - eyeOff, headC.y - 0.6 * scale);
              drawHoodEyeGlow(faceX + eyeOff, headC.y - 0.6 * scale);
              ctx.fillStyle = isMage ? '#FFE28A' : col.eye;
              ctx.fillRect(faceX - eyeOff - 1.6, headC.y - 1.8 * scale, 3.2, 2.6);
              ctx.fillRect(faceX + eyeOff - 1.6, headC.y - 1.8 * scale, 3.2, 2.6);
            } else {
              drawHoodEyeGlow(faceX + sinY * 2, headC.y - 0.6 * scale);
              ctx.fillStyle = isMage ? '#FFE28A' : col.eye;
              ctx.fillRect(faceX + sinY * 2 - 1.6, headC.y - 1.8 * scale, 3.2, 2.6);
            }
            ctx.restore();
          }
        }
      } else {
        // Уникальные шлемы и лица героев с проработкой на 360°
        if (hero.id === 'knight') {
          // Закрытый рыцарский шлем из воронёной стали (#2C323B / #1F2329) со стальным гребнем и холодными щелями забрала
          const helmG = ctx.createRadialGradient(headC.x - 5 * scale, headC.y - 7 * scale, 2, headC.x, headC.y, 19 * scale);
          helmG.addColorStop(0, '#6A7686');
          helmG.addColorStop(0.38, '#2E343D');
          helmG.addColorStop(0.85, '#191D23');
          helmG.addColorStop(1, '#121418');
          ctx.fillStyle = helmG;
          ctx.strokeStyle = '#121418';
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(headC.x - 16 * scale, headC.y + 13 * scale);
          ctx.quadraticCurveTo(headC.x - 18.5 * scale, headC.y - 10 * scale, headC.x, headC.y - 20 * scale);
          ctx.quadraticCurveTo(headC.x + 18.5 * scale, headC.y - 10 * scale, headC.x + 16 * scale, headC.y + 13 * scale);
          ctx.quadraticCurveTo(headC.x, headC.y + 18 * scale, headC.x - 16 * scale, headC.y + 13 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Верхний гребень шлема с холодным стальным кантом
          const crestFront = proj(0, headY - 21, 10);
          const crestBack = proj(0, headY - 19, -15);
          ctx.strokeStyle = '#121418';
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(crestBack.x, crestBack.y);
          ctx.quadraticCurveTo(headC.x, headC.y - 26 * scale, crestFront.x, crestFront.y);
          ctx.stroke();
          ctx.strokeStyle = '#A7B2C0';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(crestBack.x, crestBack.y);
          ctx.quadraticCurveTo(headC.x, headC.y - 26 * scale, crestFront.x, crestFront.y);
          ctx.stroke();

          if (visorVis) {
            const visorW = Math.max(7, 17 * Math.max(0.24, cosY)) * scale;
            // Забрало со стальной окантовкой и вертикальными щелями
            ctx.fillStyle = '#15181E';
            ctx.strokeStyle = '#8F9BA9';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(nosePt.x - visorW * 0.56, headC.y - 5.2 * scale);
            ctx.lineTo(nosePt.x + visorW * 0.56, headC.y - 5.2 * scale);
            ctx.lineTo(nosePt.x + visorW * 0.44, headC.y + 11.5 * scale);
            ctx.lineTo(nosePt.x, headC.y + 14.5 * scale);
            ctx.lineTo(nosePt.x - visorW * 0.44, headC.y + 11.5 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Холодные пепельно-серебристые щели забрала (без shadowBlur)
            const emberP = 0.7 + 0.3 * Math.sin(time * 3.4);
            ctx.save();
            ctx.fillStyle = `rgba(182, 202, 224, ${(0.28 + 0.14 * emberP).toFixed(3)})`;
            ctx.fillRect(nosePt.x - visorW * 0.48, headC.y - 3.0 * scale, visorW * 0.96, 4.0 * scale);
            ctx.fillStyle = `rgba(220, 232, 246, ${(0.8 + 0.2 * emberP).toFixed(3)})`;
            ctx.fillRect(nosePt.x - visorW * 0.44, headC.y - 2.2 * scale, visorW * 0.88, 2.4 * scale);
            // Вертикальные прорези дыхания с холодным стальным отблеском
            ctx.fillStyle = `rgba(167, 178, 192, ${(0.52 * emberP).toFixed(3)})`;
            for (const dx of [-0.26, 0, 0.26]) {
              ctx.fillRect(nosePt.x + visorW * dx - 0.8, headC.y + 2.5 * scale, 1.6, 6.2 * scale);
            }
            ctx.restore();
          }
        } else if (hero.id === 'spearman') {
          // Видимое суровое лицо и стальной шлем-капеллина с широкими полями (360°)
          ctx.fillStyle = '#C89B7B';
          ctx.strokeStyle = '#17110E';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(headC.x, headC.y + 4 * scale, 12.5 * scale, 13.5 * scale, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();

          if (visorVis) {
            const fX = headC.x + sinY * 7.5 * scale;
            const fScale = Math.max(0.28, cosY);
            // Тень от полей шлема на лбу
            ctx.fillStyle = 'rgba(28, 18, 14, 0.35)';
            ctx.fillRect(fX - 10 * fScale * scale, headC.y - 4 * scale, 20 * fScale * scale, 4.5 * scale);
            // Суровые брови и глаза
            ctx.fillStyle = '#2B1F19';
            if (cosY > 0.24) {
              const eyeOff = 4.2 * cosY * scale;
              ctx.fillRect(fX - eyeOff - 2.0, headC.y - 1.5 * scale, 4.0, 1.5);
              ctx.fillRect(fX + eyeOff - 2.0, headC.y - 1.5 * scale, 4.0, 1.5);
              ctx.fillStyle = '#1A1614';
              ctx.fillRect(fX - eyeOff - 1.2, headC.y + 0.5 * scale, 2.4, 2.0);
              ctx.fillRect(fX + eyeOff - 1.2, headC.y + 0.5 * scale, 2.4, 2.0);
            } else {
              ctx.fillRect(fX + sinY * 2 - 1.5, headC.y + 0.2 * scale, 2.8, 2.0);
            }
            // Суровая щетина и линия рта
            ctx.fillStyle = 'rgba(72, 48, 36, 0.34)';
            ctx.beginPath();
            ctx.ellipse(fX, headC.y + 9.5 * scale, 7.5 * fScale * scale, 4.5 * scale, 0, 0, PI);
            ctx.fill();
            ctx.strokeStyle = '#4A2F24';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(fX - 3.6 * fScale * scale, headC.y + 8.5 * scale);
            ctx.lineTo(fX + 3.6 * fScale * scale, headC.y + 8.5 * scale);
            ctx.stroke();
          }

          // Купол стального шлема-капеллины (#6B727D / #4A5059)
          const ketG = ctx.createRadialGradient(headC.x - 4 * scale, headC.y - 11 * scale, 2, headC.x, headC.y - 5 * scale, 18 * scale);
          ketG.addColorStop(0, '#B0B8C4');
          ketG.addColorStop(0.45, '#6B727D');
          ketG.addColorStop(1, '#2D3138');
          ctx.fillStyle = ketG;
          ctx.strokeStyle = '#141518';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(headC.x, headC.y - 3 * scale, 15.2 * scale, PI, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Широкие изогнутые поля капеллины (видны на 360°)
          ctx.fillStyle = '#565D68';
          ctx.strokeStyle = '#141518';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.ellipse(headC.x, headC.y - 2.5 * scale, 23.5 * scale, 6.2 * scale, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
          // Верхнее ребро капеллины
          ctx.strokeStyle = '#9EA7B3';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(headC.x, headC.y - 18.5 * scale);
          ctx.lineTo(headC.x + sinY * 8 * scale, headC.y - 4 * scale);
          ctx.stroke();
        } else if (hero.id === 'berserker') {
          // Лицо и густая рыже-бурая борода Берсерка Крови (#7B3F24 / #592B18)
          ctx.fillStyle = '#C79374';
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(headC.x, headC.y + 1 * scale, 15.5 * scale, 0, TAU);
          ctx.fill();
          ctx.stroke();

          if (visorVis) {
            const bX = headC.x + sinY * 8.5 * scale;
            const bW = Math.max(6, 13 * Math.max(0.3, cosY)) * scale;
            // Густая рыже-бурая борода с клиновидными прядями
            ctx.fillStyle = '#7B3F24';
            ctx.strokeStyle = '#141010';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(bX - bW, headC.y + 3 * scale);
            ctx.lineTo(bX + bW, headC.y + 3 * scale);
            ctx.lineTo(bX + bW * 0.72, headC.y + 20 * scale);
            ctx.lineTo(bX, headC.y + 25 * scale);
            ctx.lineTo(bX - bW * 0.72, headC.y + 20 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Пряди бороды
            ctx.strokeStyle = '#522614';
            ctx.lineWidth = 1.2;
            for (const dx of [-0.4, 0, 0.4]) {
              ctx.beginPath();
              ctx.moveTo(bX + bW * dx, headC.y + 6 * scale);
              ctx.lineTo(bX + bW * dx * 0.7, headC.y + 21 * scale);
              ctx.stroke();
            }
          }

          // Железный рогатый шлем (#535A63) с ободом и заклёпками
          const bHelmG = ctx.createRadialGradient(headC.x - 4 * scale, headC.y - 8 * scale, 2, headC.x, headC.y - 2 * scale, 18 * scale);
          bHelmG.addColorStop(0, '#8E96A2');
          bHelmG.addColorStop(0.45, '#535A63');
          bHelmG.addColorStop(1, '#22252A');
          ctx.fillStyle = bHelmG;
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(headC.x, headC.y - 1 * scale, 17.2 * scale, PI - 0.15, 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Изогнутые костяные рога (#D8CCB8) с тёмными кончиками
          const hL = proj(-14, headY - 9, 0);
          const hLM = proj(-26, headY - 17, 4);
          const hLT = proj(-28, headY - 33, 8);
          const hR = proj(14, headY - 9, 0);
          const hRM = proj(26, headY - 17, 4);
          const hRT = proj(28, headY - 33, 8);
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#141010';
          ctx.lineWidth = 7.4;
          ctx.beginPath();
          ctx.moveTo(hL.x, hL.y);
          ctx.quadraticCurveTo(hLM.x, hLM.y, hLT.x, hLT.y);
          ctx.moveTo(hR.x, hR.y);
          ctx.quadraticCurveTo(hRM.x, hRM.y, hRT.x, hRT.y);
          ctx.stroke();
          ctx.strokeStyle = '#D8CCB8';
          ctx.lineWidth = 4.4;
          ctx.beginPath();
          ctx.moveTo(hL.x, hL.y);
          ctx.quadraticCurveTo(hLM.x, hLM.y, hLT.x, hLT.y);
          ctx.moveTo(hR.x, hR.y);
          ctx.quadraticCurveTo(hRM.x, hRM.y, hRT.x, hRT.y);
          ctx.stroke();

          // Выраженный железный наносник и суровые глаза
          if (visorVis) {
            ctx.fillStyle = '#6B727D';
            ctx.strokeStyle = '#141010';
            ctx.lineWidth = 1.4;
            ctx.fillRect(nosePt.x - 2.6 * scale, headC.y - 5 * scale, 5.2 * scale, 13.5 * scale);
            ctx.strokeRect(nosePt.x - 2.6 * scale, headC.y - 5 * scale, 5.2 * scale, 13.5 * scale);

            ctx.fillStyle = '#FF784E';
            if (cosY > 0.25) {
              const eyeOff = 5.2 * cosY * scale;
              ctx.fillRect(nosePt.x - eyeOff - 1.5, headC.y - 1.2 * scale, 3.0, 2.2);
              ctx.fillRect(nosePt.x + eyeOff - 1.5, headC.y - 1.2 * scale, 3.0, 2.2);
            } else {
              ctx.fillRect(nosePt.x + sinY * 2 - 1.4, headC.y - 1.2 * scale, 2.8, 2.2);
            }
          }
        } else if (hero.id === 'samurai') {
          // Шлем кабуто (#24292E) с защитой шеи сикоро, золотыми рогами-кувагата (#D4AF37) и маской мэнпо
          // Многослойная защита шеи сикоро (читается на 360°)
          ctx.fillStyle = '#24292E';
          ctx.strokeStyle = '#0E1013';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(headC.x - 20 * scale, headC.y + 4 * scale);
          ctx.lineTo(headC.x + 20 * scale, headC.y + 4 * scale);
          ctx.lineTo(headC.x + 24 * scale, headC.y + 16 * scale);
          ctx.quadraticCurveTo(headC.x, headC.y + 21 * scale, headC.x - 24 * scale, headC.y + 16 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Бирюзовая шнуровка на сикоро (#1E6B7B)
          ctx.strokeStyle = '#1E6B7B';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(headC.x - 21 * scale, headC.y + 10 * scale);
          ctx.quadraticCurveTo(headC.x, headC.y + 14 * scale, headC.x + 21 * scale, headC.y + 10 * scale);
          ctx.moveTo(headC.x - 22 * scale, headC.y + 14 * scale);
          ctx.quadraticCurveTo(headC.x, headC.y + 18 * scale, headC.x + 22 * scale, headC.y + 14 * scale);
          ctx.stroke();

          // Ребристый купол кабуто (#24292E)
          const kabG = ctx.createRadialGradient(headC.x - 4 * scale, headC.y - 8 * scale, 2, headC.x, headC.y - 1 * scale, 18 * scale);
          kabG.addColorStop(0, '#5A5D64');
          kabG.addColorStop(0.45, '#24292E');
          kabG.addColorStop(1, '#121518');
          ctx.fillStyle = kabG;
          ctx.strokeStyle = '#0E1013';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(headC.x, headC.y - 1 * scale, 17.5 * scale, 0, TAU);
          ctx.fill();
          ctx.stroke();

          // Золотой ободок-козырёк кабуто
          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(headC.x, headC.y + 3 * scale, 19.5 * scale, 5.2 * scale, 0, 0, PI);
          ctx.stroke();

          // Золотые рога-кувагата (#D4AF37) и центральный диск маэдатэ
          const cL = proj(-19, headY - 28, 12);
          const cML = proj(-9, headY - 17, 13);
          const cM = proj(0, headY - 12, 15);
          const cMR = proj(9, headY - 17, 13);
          const cR = proj(19, headY - 28, 12);
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#0E1013';
          ctx.lineWidth = 6.2;
          ctx.beginPath();
          ctx.moveTo(cL.x, cL.y);
          ctx.quadraticCurveTo(cML.x, cML.y + 5 * scale, cM.x, cM.y);
          ctx.quadraticCurveTo(cMR.x, cMR.y + 5 * scale, cR.x, cR.y);
          ctx.stroke();
          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.moveTo(cL.x, cL.y);
          ctx.quadraticCurveTo(cML.x, cML.y + 5 * scale, cM.x, cM.y);
          ctx.quadraticCurveTo(cMR.x, cMR.y + 5 * scale, cR.x, cR.y);
          ctx.stroke();

          ctx.fillStyle = '#F2D272';
          ctx.strokeStyle = '#0E1013';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cM.x, cM.y - 1.5 * scale, 4.2 * scale, 0, TAU);
          ctx.fill();
          ctx.stroke();

          // Тёмная маска мэнпо (#1C2024) и холодные глаза
          if (visorVis) {
            const mW = Math.max(7, 14 * Math.max(0.25, cosY)) * scale;
            ctx.fillStyle = '#181C20';
            ctx.strokeStyle = '#5A5D64';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(nosePt.x - mW * 0.55, headC.y + 1 * scale);
            ctx.lineTo(nosePt.x + mW * 0.55, headC.y + 1 * scale);
            ctx.lineTo(nosePt.x + mW * 0.42, headC.y + 13 * scale);
            ctx.lineTo(nosePt.x, headC.y + 15.5 * scale);
            ctx.lineTo(nosePt.x - mW * 0.42, headC.y + 13 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Суровый рельеф маски мэнпо
            ctx.strokeStyle = '#D4AF37';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(nosePt.x - mW * 0.28, headC.y + 9 * scale);
            ctx.lineTo(nosePt.x + mW * 0.28, headC.y + 9 * scale);
            ctx.stroke();

            // Глаза в тени кабуто (холодный бирюзовый отблеск, 0 shadowBlur)
            ctx.save();
            const drawSamEyeGlow = (ex, ey) => {
              const sg = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, 5.5 * scale);
              sg.addColorStop(0, 'rgba(140, 245, 250, 0.6)');
              sg.addColorStop(0.55, 'rgba(56, 217, 232, 0.22)');
              sg.addColorStop(1, 'rgba(56, 217, 232, 0)');
              ctx.fillStyle = sg;
              ctx.beginPath();
              ctx.arc(ex, ey, 5.5 * scale, 0, TAU);
              ctx.fill();
            };
            if (cosY > 0.25) {
              const eyeOff = 4.2 * cosY * scale;
              drawSamEyeGlow(nosePt.x - eyeOff, headC.y - 1.1 * scale);
              drawSamEyeGlow(nosePt.x + eyeOff, headC.y - 1.1 * scale);
              ctx.fillStyle = '#8CF5FA';
              ctx.fillRect(nosePt.x - eyeOff - 1.5, headC.y - 2.2 * scale, 3.0, 2.2);
              ctx.fillRect(nosePt.x + eyeOff - 1.5, headC.y - 2.2 * scale, 3.0, 2.2);
            } else {
              drawSamEyeGlow(nosePt.x, headC.y - 1.1 * scale);
              ctx.fillStyle = '#8CF5FA';
              ctx.fillRect(nosePt.x - 1.5, headC.y - 2.2 * scale, 3.0, 2.2);
            }
            ctx.restore();
          }
        }
      }
      ctx.restore();
    };

    // Сортируем элементы по реальной 3D-глубине Z
    const renderItems = [
      { z: proj(0, chestY, -16).z, fn: drawCloak },
      { z: proj(0, chestY, -18).z, fn: drawQuiver },
      { z: proj(-12, hipY, 0).z, fn: () => drawLeg(-1) },
      { z: proj(12, hipY, 0).z, fn: () => drawLeg(1) },
      { z: proj(-24, chestY + 20, 10).z, fn: () => drawArm(false) },
      { z: proj(24, chestY + 20, 10).z, fn: () => drawArm(true) },
      { z: 0, fn: drawTorsoAndHead }
    ].sort((a, b) => a.z - b.z);

    for (const item of renderItems) {
      item.fn();
    }
  }

  // ============================================================================
  // 360° СТОЯЧИЕ МОДЕЛЬКИ 3 СЕКРЕТНЫХ ГЕРОЕВ JJK (БЕЗ ctx.shadowBlur)
  // ============================================================================
  function drawJjkHeroFullBody(ctx, heroId, cx, baseY, scale, yaw, sinY, cosY, time, proj) {
    const _PI = Math.PI;
    const _TAU = _PI * 2;
    const INK = '#0d0c12';

    const drawGlow = (x, y, r, inner, mid, outer) => {
      if (r <= 0.5) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, inner);
      g.addColorStop(0.5, mid);
      g.addColorStop(1, outer);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, _TAU);
      ctx.fill();
    };

    const drawSeg = (a, b, w, fill, inkExtra = 3.2) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = (w + inkExtra) * scale;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = fill;
      ctx.lineWidth = w * scale;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    };

    const isGojo = heroId === 'gojo';
    const isSukuna = heroId === 'sukuna';
    const isMaho = heroId === 'mahoraga';

    // Выделенная монолитная 360°-сборка Божественного Генерала Махораги (0 shadowBlur, без разрывов)
    if (isMaho) {
      const mBreath = Math.sin(time * 1.9) * 2.3;
      const mSway = Math.sin(time * 1.4) * 1.6;
      const mHipY = -68 + mBreath * 0.22;
      const mWaistY = -83 + mBreath * 0.45;
      const mChestY = -126 + mBreath * 0.9;
      const mHeadY = -158 + mBreath * 1.05;

      // Объёмная видимая полуширина эллиптического сечения в 360° (не схлопывается в профиль)
      const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

      // 1. Мощные мускулистые ноги (уходят глубоко внутрь таза, чтобы стык всегда перекрывался повязкой)
      const drawMahoLeg = (side) => {
        const hip = proj(side * 12.5 + mSway * 0.1, mHipY - 6, 0);
        const knee = proj(side * 15.2 + mSway * 0.05, -34, 4);
        const ankle = proj(side * 15.8, -7, 4.5);
        const foot = proj(side * 15.8, -3.5, 5.5);
        const toe = proj(side * 16.5, -2, 17);

        drawSeg(hip, knee, 18.2, '#e5dfd3', 3.6);
        drawSeg(knee, ankle, 14.8, '#d6cfc2', 3.4);

        // Тёмные боевые поножи-обмотки на голенях с золотыми ободками
        const wrapTop = proj(side * 15.5, -23, 4.2);
        drawSeg(wrapTop, ankle, 15.6, '#18151d', 2.8);
        ctx.save();
        ctx.strokeStyle = '#e0b646';
        ctx.lineWidth = 2.1 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(wrapTop.x - 6.8 * scale, wrapTop.y);
        ctx.lineTo(wrapTop.x + 6.8 * scale, wrapTop.y);
        ctx.moveTo(ankle.x - 6.2 * scale, ankle.y - 1.5 * scale);
        ctx.lineTo(ankle.x + 6.2 * scale, ankle.y - 1.5 * scale);
        ctx.stroke();
        ctx.restore();

        // Мощная стопа
        drawSeg(foot, toe, 11.4, '#cfc7b8', 3.0);
      };

      // 2. Монолитный торс, шея/трапеции, таз и плотная чёрно-золотая набедренная повязка
      const drawMahoTorsoAndBelt = () => {
        ctx.save();
        const cNeckT = proj(mSway * 0.34, mHeadY + 7, 1);
        const cTrap = proj(mSway * 0.30, mChestY - 6, 0);
        const cChest = proj(mSway * 0.28, mChestY + 6, 0);
        const cWaist = proj(mSway * 0.20, mWaistY, 0);
        const cHip = proj(mSway * 0.14, mHipY, 0);
        const cPelvis = proj(mSway * 0.12, mHipY + 12, 0);

        const wNeckT = halfW(9.5, 8.5);
        const wTrap = halfW(21.5, 13.5);
        const wChest = halfW(30.5, 17.5);
        const wWaist = halfW(18.5, 13.0);
        const wHip = halfW(23.5, 15.5);
        const wPelvis = halfW(22.0, 15.0);

        // Единый рельефный бело-костяной торс от шеи до таза без единого разрыва
        const bodyG = ctx.createLinearGradient(
          cChest.x - wChest,
          cNeckT.y,
          cChest.x + wChest,
          cPelvis.y
        );
        bodyG.addColorStop(0, '#faf7f0');
        bodyG.addColorStop(0.5, '#e2dccf');
        bodyG.addColorStop(1, '#a39a89');
        ctx.fillStyle = bodyG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cNeckT.x - wNeckT, cNeckT.y);
        ctx.lineTo(cNeckT.x + wNeckT, cNeckT.y);
        ctx.lineTo(cTrap.x + wTrap, cTrap.y);
        ctx.quadraticCurveTo(cChest.x + wChest * 1.06, cChest.y - 2 * scale, cChest.x + wChest, cChest.y + 7 * scale);
        ctx.quadraticCurveTo(cWaist.x + wWaist * 1.05, cWaist.y - 6 * scale, cWaist.x + wWaist, cWaist.y + 3 * scale);
        ctx.lineTo(cHip.x + wHip, cHip.y);
        ctx.lineTo(cPelvis.x + wPelvis, cPelvis.y);
        ctx.lineTo(cPelvis.x - wPelvis, cPelvis.y);
        ctx.lineTo(cHip.x - wHip, cHip.y);
        ctx.lineTo(cWaist.x - wWaist, cWaist.y + 3 * scale);
        ctx.quadraticCurveTo(cWaist.x - wWaist * 1.05, cWaist.y - 6 * scale, cChest.x - wChest, cChest.y + 7 * scale);
        ctx.quadraticCurveTo(cChest.x - wChest * 1.06, cChest.y - 2 * scale, cTrap.x - wTrap, cTrap.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Рельеф мускулатуры груди и пресса спереди
        if (cosY > -0.2) {
          const vis = Math.min(1, (cosY + 0.2) * 1.4);
          const pL = proj(-13 + mSway * 0.26, mChestY + 13, 14);
          const pM = proj(mSway * 0.26, mChestY + 15, 15.5);
          const pR = proj(13 + mSway * 0.26, mChestY + 13, 14);
          const clavL = proj(-14 + mSway * 0.28, mChestY - 1, 12);
          const clavR = proj(14 + mSway * 0.28, mChestY - 1, 12);
          const abBot = proj(mSway * 0.18, mHipY - 6, 13.5);

          ctx.strokeStyle = `rgba(42, 36, 30, ${(0.52 * vis).toFixed(3)})`;
          ctx.lineWidth = 1.65 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          // Ключицы и грудные мышцы
          ctx.moveTo(clavL.x, clavL.y);
          ctx.quadraticCurveTo(pM.x, clavL.y + 4 * scale, clavR.x, clavR.y);
          ctx.moveTo(pL.x, pL.y);
          ctx.quadraticCurveTo((pL.x + pM.x) * 0.5, pM.y + 5 * scale, pM.x, pM.y + 1.5 * scale);
          ctx.quadraticCurveTo((pR.x + pM.x) * 0.5, pM.y + 5 * scale, pR.x, pR.y);
          // Центральная линия пресса
          ctx.moveTo(pM.x, pM.y + 1.5 * scale);
          ctx.lineTo(abBot.x, abBot.y);
          ctx.stroke();

          // Поперечные рельефы пресса
          ctx.lineWidth = 1.3 * scale;
          for (const ay of [mChestY + 26, mChestY + 35, mChestY + 44]) {
            const aL = proj(-7.5 + mSway * 0.22, ay, 14);
            const aR = proj(7.5 + mSway * 0.22, ay, 14);
            ctx.beginPath();
            ctx.moveTo(aL.x, aL.y);
            ctx.lineTo(aR.x, aR.y);
            ctx.stroke();
          }
        }

        // Рельеф лопаток и позвоночника при виде со спины
        if (cosY < 0.2) {
          const visB = Math.min(1, (0.2 - cosY) * 1.4);
          const spTop = proj(mSway * 0.28, mChestY - 2, -13.5);
          const spBot = proj(mSway * 0.16, mHipY - 6, -12.5);
          const scL = proj(-12 + mSway * 0.26, mChestY + 14, -13);
          const scR = proj(12 + mSway * 0.26, mChestY + 14, -13);
          ctx.strokeStyle = `rgba(42, 36, 30, ${(0.48 * visB).toFixed(3)})`;
          ctx.lineWidth = 1.6 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(spTop.x, spTop.y);
          ctx.lineTo(spBot.x, spBot.y);
          ctx.moveTo(scL.x, scL.y - 6 * scale);
          ctx.quadraticCurveTo(scL.x - 2 * scale, scL.y + 5 * scale, spTop.x - 4 * scale, scL.y + 9 * scale);
          ctx.moveTo(scR.x, scR.y - 6 * scale);
          ctx.quadraticCurveTo(scR.x + 2 * scale, scR.y + 5 * scale, spTop.x + 4 * scale, scR.y + 9 * scale);
          ctx.stroke();
        }

        // ПЛОТНАЯ ЧЁРНО-ЗОЛОТАЯ БОЕВАЯ НАБЕДРЕННАЯ ПОВЯЗКА (полностью перекрывает таз и верх бёдер в 360°)
        const cSkirtTop = proj(mSway * 0.16, mHipY - 7, 0);
        const cSkirtBot = proj(mSway * 0.14, mHipY + 32, 0);
        const wSkirtTop = halfW(24.5, 16.2);
        const wSkirtBot = halfW(27.0, 18.2);

        const skirtG = ctx.createLinearGradient(
          cSkirtTop.x - wSkirtBot,
          cSkirtTop.y,
          cSkirtTop.x + wSkirtBot,
          cSkirtBot.y
        );
        skirtG.addColorStop(0, '#26212e');
        skirtG.addColorStop(0.55, '#17141d');
        skirtG.addColorStop(1, '#0d0b11');
        ctx.fillStyle = skirtG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cSkirtTop.x - wSkirtTop, cSkirtTop.y);
        ctx.lineTo(cSkirtTop.x + wSkirtTop, cSkirtTop.y);
        ctx.quadraticCurveTo(
          cSkirtBot.x + wSkirtBot * 1.04,
          (cSkirtTop.y + cSkirtBot.y) * 0.5,
          cSkirtBot.x + wSkirtBot,
          cSkirtBot.y
        );
        ctx.quadraticCurveTo(cSkirtBot.x, cSkirtBot.y + 7 * scale, cSkirtBot.x - wSkirtBot, cSkirtBot.y);
        ctx.quadraticCurveTo(
          cSkirtBot.x - wSkirtBot * 1.04,
          (cSkirtTop.y + cSkirtBot.y) * 0.5,
          cSkirtTop.x - wSkirtTop,
          cSkirtTop.y
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки ткани и золотая кайма по низу боевой повязки
        ctx.strokeStyle = 'rgba(255, 220, 130, 0.16)';
        ctx.lineWidth = 1.2 * scale;
        for (const f of [-0.52, -0.18, 0.18, 0.52]) {
          ctx.beginPath();
          ctx.moveTo(cSkirtTop.x + wSkirtTop * f, cSkirtTop.y + 6 * scale);
          ctx.lineTo(cSkirtBot.x + wSkirtBot * f, cSkirtBot.y - 2 * scale);
          ctx.stroke();
        }
        ctx.strokeStyle = '#dfb542';
        ctx.lineWidth = 2.4 * scale;
        ctx.beginPath();
        ctx.moveTo(cSkirtBot.x - wSkirtBot + 1.5 * scale, cSkirtBot.y - 1.5 * scale);
        ctx.quadraticCurveTo(
          cSkirtBot.x,
          cSkirtBot.y + 5.5 * scale,
          cSkirtBot.x + wSkirtBot - 1.5 * scale,
          cSkirtBot.y - 1.5 * scale
        );
        ctx.stroke();

        // Центральный длинный боевой фартук-клин (спереди и сзади в зависимости от угла)
        const drawTabard = (zDir) => {
          const tTopL = proj(-10 + mSway * 0.16, mHipY - 1, zDir * 14);
          const tTopR = proj(10 + mSway * 0.16, mHipY - 1, zDir * 14);
          const tBotL = proj(-12.5 + mSway * 0.18, mHipY + 36, zDir * 16);
          const tBotR = proj(12.5 + mSway * 0.18, mHipY + 36, zDir * 16);
          const tTip = proj(mSway * 0.2, mHipY + 46, zDir * 17);

          ctx.fillStyle = '#1b1722';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(tTopL.x, tTopL.y);
          ctx.lineTo(tTopR.x, tTopR.y);
          ctx.lineTo(tBotR.x, tBotR.y);
          ctx.lineTo(tTip.x, tTip.y);
          ctx.lineTo(tBotL.x, tBotL.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Золотой контур клина и центральный ромб
          ctx.strokeStyle = '#e6be50';
          ctx.lineWidth = 2.0 * scale;
          ctx.beginPath();
          ctx.moveTo(tBotL.x + 1, tBotL.y - 1);
          ctx.lineTo(tTip.x, tTip.y - 2 * scale);
          ctx.lineTo(tBotR.x - 1, tBotR.y - 1);
          ctx.stroke();

          const dMid = proj(mSway * 0.18, mHipY + 21, zDir * 16.5);
          ctx.fillStyle = '#e6be50';
          ctx.beginPath();
          ctx.moveTo(dMid.x, dMid.y - 5.5 * scale);
          ctx.lineTo(dMid.x + 3.8 * scale * Math.max(0.35, Math.abs(cosY)), dMid.y);
          ctx.lineTo(dMid.x, dMid.y + 5.5 * scale);
          ctx.lineTo(dMid.x - 3.8 * scale * Math.max(0.35, Math.abs(cosY)), dMid.y);
          ctx.closePath();
          ctx.fill();
        };
        if (cosY > -0.3) drawTabard(1);
        if (cosY < 0.3) drawTabard(-1);

        // Массивный золотой боевой пояс-обруч поверх верхнего края повязки
        const beltTopY = cSkirtTop.y - 1.5 * scale;
        const beltH = 10.5 * scale;
        const wBelt = wSkirtTop + 2.2 * scale;
        const beltG = ctx.createLinearGradient(cSkirtTop.x - wBelt, beltTopY, cSkirtTop.x + wBelt, beltTopY + beltH);
        beltG.addColorStop(0, '#a87d22');
        beltG.addColorStop(0.35, '#f2cc59');
        beltG.addColorStop(0.65, '#ffe896');
        beltG.addColorStop(1, '#9c731c');
        ctx.fillStyle = '#1b1722';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.roundRect(cSkirtTop.x - wBelt, beltTopY, wBelt * 2, beltH, 4 * scale);
        ctx.fill();
        ctx.stroke();

        // Верхняя и нижняя золотые ленты пояса
        ctx.strokeStyle = beltG;
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        ctx.moveTo(cSkirtTop.x - wBelt + 2 * scale, beltTopY + 2.2 * scale);
        ctx.lineTo(cSkirtTop.x + wBelt - 2 * scale, beltTopY + 2.2 * scale);
        ctx.moveTo(cSkirtTop.x - wBelt + 2 * scale, beltTopY + beltH - 2.2 * scale);
        ctx.lineTo(cSkirtTop.x + wBelt - 2 * scale, beltTopY + beltH - 2.2 * scale);
        ctx.stroke();

        // Центральная золотая пряжка-медальон спереди
        if (cosY > -0.15) {
          const buckle = proj(mSway * 0.16, mHipY - 3, 16);
          ctx.fillStyle = '#f2cc59';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(buckle.x, buckle.y, 6.2 * Math.max(0.4, cosY) * scale, 6.2 * scale, 0, 0, _TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#1a1620';
          ctx.beginPath();
          ctx.arc(buckle.x, buckle.y, 2.2 * scale, 0, _TAU);
          ctx.fill();
        }
        ctx.restore();
      };

      // 3. Мощные мускулистые руки; на правой — аккуратно сросшийся золотой Меч Истребления
      const drawMahoArm = (isRight) => {
        const side = isRight ? 1 : -1;
        const bob = Math.sin(time * 2.1 + (isRight ? 0 : _PI)) * 2.6;
        const sh = proj(side * 27.5 + mSway * 0.25, mChestY + 6, 0);
        const elb = proj(side * 34 + mSway * 0.2, mChestY + 34 + bob * 0.45, 5);
        const hand = proj(side * 30.5 + mSway * 0.18, mChestY + 57 + bob * 0.85, 17);

        // Объёмный дельтовидный шар плеча (монолитно сращивает руку с грудью)
        ctx.save();
        const delG = ctx.createRadialGradient(sh.x - 2 * scale, sh.y - 3 * scale, 2, sh.x, sh.y, 12 * scale);
        delG.addColorStop(0, '#f7f4ec');
        delG.addColorStop(0.65, '#dfd8ca');
        delG.addColorStop(1, '#a69d8c');
        ctx.fillStyle = delG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 11.2 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Бицепс и предплечье
        drawSeg(sh, elb, 15.2, '#e6e0d4', 3.4);
        drawSeg(elb, hand, 13.0, '#dad3c5', 3.2);

        if (isRight) {
          // Золотой Меч Истребления, органично сросшийся с правым предплечьем
          const bladeTip = proj(34 + mSway * 0.18, mChestY + 104 + bob, 40);
          const braceX = elb.x + (hand.x - elb.x) * 0.58;
          const braceY = elb.y + (hand.y - elb.y) * 0.58;
          const ang = Math.atan2(bladeTip.y - braceY, bladeTip.x - braceX);
          const bLen = Math.max(46 * scale, Math.hypot(bladeTip.x - hand.x, bladeTip.y - hand.y));

          ctx.save();
          ctx.translate(hand.x, hand.y);
          ctx.rotate(ang);

          drawGlow(bLen * 0.45, 0, 26 * scale, 'rgba(134, 239, 172, 0.34)', 'rgba(230, 184, 58, 0.18)', 'rgba(180, 120, 20, 0)');

          // Плотный чёрно-золотой наруч-оковка, обхватывающий правое предплечье
          ctx.fillStyle = '#19161f';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(-17 * scale, -7.2 * scale, 22 * scale, 14.4 * scale, 4.5 * scale);
          ctx.fill();
          ctx.stroke();

          // Золотые стяжки наруча
          ctx.strokeStyle = '#e5bd4c';
          ctx.lineWidth = 2.1 * scale;
          ctx.beginPath();
          ctx.moveTo(-12 * scale, -6.5 * scale);
          ctx.lineTo(-12 * scale, 6.5 * scale);
          ctx.moveTo(-4 * scale, -6.8 * scale);
          ctx.lineTo(-4 * scale, 6.8 * scale);
          ctx.stroke();

          // Золотая гарда-переход в клинок
          ctx.fillStyle = '#e8c14f';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(2 * scale, -8.8 * scale);
          ctx.lineTo(10 * scale, -10.2 * scale);
          ctx.lineTo(12 * scale, 0);
          ctx.lineTo(10 * scale, 10.2 * scale);
          ctx.lineTo(2 * scale, 8.8 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Широкий золотой клинок Меча Истребления
          const bg = ctx.createLinearGradient(6 * scale, -8 * scale, bLen, 8 * scale);
          bg.addColorStop(0, '#a67b1c');
          bg.addColorStop(0.38, '#f2cc59');
          bg.addColorStop(0.75, '#fff0ad');
          bg.addColorStop(1, '#c9982a');
          ctx.fillStyle = bg;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(6 * scale, -6.4 * scale);
          ctx.lineTo(18 * scale, -8.5 * scale);
          ctx.lineTo(bLen * 0.78, -5.6 * scale);
          ctx.lineTo(bLen, 0);
          ctx.lineTo(bLen * 0.78, 5.6 * scale);
          ctx.lineTo(18 * scale, 8.5 * scale);
          ctx.lineTo(6 * scale, 6.4 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Изумрудно-золотой рунный дол
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 2.5 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(11 * scale, 0);
          ctx.lineTo(bLen * 0.82, 0);
          ctx.stroke();
          ctx.restore();
        } else {
          // Тёмно-золотой браслет на левом запястье и массивный кулак
          const wristX = elb.x + (hand.x - elb.x) * 0.8;
          const wristY = elb.y + (hand.y - elb.y) * 0.8;
          ctx.save();
          ctx.strokeStyle = '#19161f';
          ctx.lineWidth = 13.6 * scale;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(wristX, wristY);
          ctx.lineTo(hand.x, hand.y);
          ctx.stroke();
          ctx.strokeStyle = '#e5bd4c';
          ctx.lineWidth = 2.2 * scale;
          ctx.beginPath();
          ctx.moveTo(wristX - 5 * scale, wristY);
          ctx.lineTo(wristX + 5 * scale, wristY);
          ctx.stroke();

          ctx.fillStyle = '#e8e2d6';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(hand.x, hand.y, 7.2 * scale, 0, _TAU);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      };

      // 4. Выразительная голова Божественного Генерала с 4 белыми крыльями и затылочным гребнем
      const drawMahoHead = () => {
        const hc = proj(mSway * 0.34, mHeadY, 2);
        const hr = 15.8 * scale;
        const crest = proj(mSway * 0.34, mHeadY - 12, -28);
        const chin = proj(mSway * 0.34, mHeadY + 13, 12);

        const drawWingPair = (side) => {
          const wBase = proj(side * 11 + mSway * 0.34, mHeadY - 2, 2);
          const wTipTop = proj(side * 39 + mSway * 0.34, mHeadY - 21, -12);
          const wMidTop = proj(side * 26 + mSway * 0.34, mHeadY - 5, -6);

          // Верхнее крупное крыло
          const wg1 = ctx.createLinearGradient(wBase.x, wBase.y, wTipTop.x, wTipTop.y);
          wg1.addColorStop(0, '#e8e3d6');
          wg1.addColorStop(0.55, '#faf8f2');
          wg1.addColorStop(1, '#ffffff');
          ctx.fillStyle = wg1;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.7;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(wBase.x, wBase.y - 4 * scale);
          ctx.quadraticCurveTo(wMidTop.x, wTipTop.y - 6 * scale, wTipTop.x, wTipTop.y);
          ctx.quadraticCurveTo(wMidTop.x, wMidTop.y + 4 * scale, wBase.x, wBase.y + 4 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Линия перьев на верхнем крыле
          ctx.strokeStyle = 'rgba(70, 62, 54, 0.35)';
          ctx.lineWidth = 1.1 * scale;
          ctx.beginPath();
          ctx.moveTo(wBase.x, wBase.y);
          ctx.quadraticCurveTo(wMidTop.x, wTipTop.y + 3 * scale, wTipTop.x * 0.85 + wBase.x * 0.15, wTipTop.y * 0.85 + wBase.y * 0.15);
          ctx.stroke();

          // Нижнее крыло
          const wTipLow = proj(side * 33 + mSway * 0.34, mHeadY + 5, -16);
          const wMidLow = proj(side * 22 + mSway * 0.34, mHeadY + 4, -8);
          ctx.fillStyle = '#e2dcd0';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(wBase.x, wBase.y + 1 * scale);
          ctx.quadraticCurveTo(wMidLow.x, wTipLow.y - 4 * scale, wTipLow.x, wTipLow.y);
          ctx.quadraticCurveTo(wMidLow.x - side * 3 * scale, wTipLow.y + 7 * scale, wBase.x, wBase.y + 7 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        };

        ctx.save();
        const farSide = proj(-14, mHeadY, 0).z < proj(14, mHeadY, 0).z ? -1 : 1;
        const nearSide = -farSide;

        // Сначала дальняя пара крыльев
        drawWingPair(farSide);

        // Вытянутый бело-костяной череп и затылочный гребень
        const skullG = ctx.createRadialGradient(hc.x, hc.y - 4 * scale, 2, hc.x, hc.y, hr * 1.45);
        skullG.addColorStop(0, '#fcfaf5');
        skullG.addColorStop(0.62, '#e2dcd0');
        skullG.addColorStop(1, '#9d9484');
        ctx.fillStyle = skullG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(crest.x, crest.y);
        ctx.quadraticCurveTo(hc.x - hr * 0.92, hc.y - hr * 0.72, chin.x - hr * 0.46, chin.y);
        ctx.quadraticCurveTo(chin.x, chin.y + 5.5 * scale, chin.x + hr * 0.46, chin.y);
        ctx.quadraticCurveTo(hc.x + hr * 0.92, hc.y - hr * 0.72, crest.x, crest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Характерная оскаленная челюсть Махораги спереди (без глаз)
        if (cosY > 0.05) {
          const jawC = proj(mSway * 0.34, mHeadY + 7, 13);
          const jw = 6.2 * cosY * scale;
          ctx.fillStyle = '#18141c';
          ctx.beginPath();
          ctx.ellipse(jawC.x, jawC.y, jw, 2.4 * scale, 0, 0, _TAU);
          ctx.fill();
          ctx.strokeStyle = '#f5f2ea';
          ctx.lineWidth = 1.1 * scale;
          for (let ti = -2; ti <= 2; ti++) {
            const tx = jawC.x + ti * (jw * 0.34);
            ctx.beginPath();
            ctx.moveTo(tx, jawC.y - 1.9 * scale);
            ctx.lineTo(tx, jawC.y + 1.9 * scale);
            ctx.stroke();
          }
        }

        // Затем ближняя пара крыльев
        drawWingPair(nearSide);
        ctx.restore();
      };

      // 5. Парящее золотое 8-спицевое Колесо Дхармы за спиной/над головой (0 shadowBlur)
      const drawMahoWheel = () => {
        const wc = proj(mSway * 0.32, mHeadY - 28 + Math.sin(time * 2.2) * 2.4, -24);
        const R = 29 * scale;
        const rot = time * 0.72;
        const flatX = Math.max(0.28, Math.abs(cosY));

        ctx.save();
        ctx.translate(wc.x, wc.y);

        drawGlow(0, 0, R * 1.55, 'rgba(255, 240, 155, 0.38)', 'rgba(225, 175, 45, 0.16)', 'rgba(180, 120, 20, 0)');

        ctx.scale(flatX, 1);

        // 8 спиц с золотыми шарами
        for (let i = 0; i < 8; i++) {
          const a = rot + (_TAU / 8) * i;
          const cA = Math.cos(a);
          const sA = Math.sin(a);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 5.2 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cA * R * 0.24, sA * R * 0.24);
          ctx.lineTo(cA * R * 1.24, sA * R * 1.24);
          ctx.stroke();

          ctx.strokeStyle = '#e5bd4c';
          ctx.lineWidth = 2.7 * scale;
          ctx.beginPath();
          ctx.moveTo(cA * R * 0.24, sA * R * 0.24);
          ctx.lineTo(cA * R * 1.22, sA * R * 1.22);
          ctx.stroke();

          // Объёмный золотой шар-навершие спицы с бликом
          const ox = cA * R * 1.28;
          const oy = sA * R * 1.28;
          const orbG = ctx.createRadialGradient(ox - 1.2 * scale, oy - 1.2 * scale, 0.5, ox, oy, 4.2 * scale);
          orbG.addColorStop(0, '#fff7cc');
          orbG.addColorStop(0.55, '#f2cc59');
          orbG.addColorStop(1, '#9c731c');
          ctx.fillStyle = orbG;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(ox, oy, 4.0 * scale, 0, _TAU);
          ctx.fill();
          ctx.stroke();
        }

        // Внешний обод колеса с двойным золотым бликом
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6.8 * scale;
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, _TAU);
        ctx.stroke();

        ctx.strokeStyle = '#d4a635';
        ctx.lineWidth = 4.0 * scale;
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, _TAU);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 245, 190, 0.65)';
        ctx.lineWidth = 1.3 * scale;
        ctx.beginPath();
        ctx.arc(0, 0, R - 0.6 * scale, 0, _TAU);
        ctx.stroke();

        // Рельефная ступица
        const hubG = ctx.createRadialGradient(-2 * scale, -2 * scale, 1, 0, 0, R * 0.28);
        hubG.addColorStop(0, '#fff4bf');
        hubG.addColorStop(0.6, '#e5bd4c');
        hubG.addColorStop(1, '#8c6416');
        ctx.fillStyle = hubG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.27, 0, _TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      // Строгая 360° Z-сборка: торс и пояс ВСЕГДА перекрывают стык таза и бёдер без единого зазора
      const wheelZ = proj(0, mHeadY - 28, -24).z;
      const legLZ = proj(-12.5, mHipY, 0).z;
      const legRZ = proj(12.5, mHipY, 0).z;
      const armLZ = proj(-28, mChestY + 24, 10).z;
      const armRZ = proj(28, mChestY + 24, 10).z;

      if (wheelZ < 0) drawMahoWheel();
      drawMahoArm(armLZ > armRZ); // дальняя рука
      drawMahoLeg(legLZ < legRZ ? -1 : 1); // дальняя нога
      drawMahoLeg(legLZ < legRZ ? 1 : -1); // ближняя нога
      drawMahoTorsoAndBelt();
      drawMahoHead();
      drawMahoArm(armLZ <= armRZ); // ближняя рука
      if (wheelZ >= 0) drawMahoWheel();
      return;
    }

    // =========================================================================
    // МОНОЛИТНАЯ 360°-МОДЕЛЬ ЮДЗИ ИТАДОРИ (itadori, 0 shadowBlur, без разрывов)
    // =========================================================================
    if (heroId === 'itadori') {
      const iBreath = Math.sin(time * 2.5) * 2.2;
      const iSway = Math.sin(time * 1.6) * 1.7;
      const iHipY = -66 + iBreath * 0.25;
      const iWaistY = -80 + iBreath * 0.45;
      const iChestY = -124 + iBreath * 0.9;
      const iHeadY = -160 + iBreath * 1.05;
      const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

      // 1. Ноги в тёмно-синих брюках техникума + яркие красные кроссовки
      const drawItadoriLeg = (side) => {
        const hip = proj(side * 10.5 + iSway * 0.1, iHipY - 7, 0);
        const knee = proj(side * 12.0 + iSway * 0.05, -34, 4);
        const ankle = proj(side * 12.8, -7, 4.5);
        const foot = proj(side * 13.0, -3.5, 5.5);
        const toe = proj(side * 13.5, -2.5, 16.5);

        drawSeg(hip, knee, 14.0, '#162038', 3.4);
        drawSeg(knee, ankle, 12.2, '#121a2e', 3.2);

        // Красные кроссовки с белой подошвой
        drawSeg(foot, toe, 9.8, '#c91f34', 2.8);
        ctx.save();
        ctx.strokeStyle = '#f2edf0';
        ctx.lineWidth = 2.4 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(foot.x - 2 * scale, foot.y + 3.2 * scale);
        ctx.lineTo(toe.x, toe.y + 3.0 * scale);
        ctx.stroke();
        ctx.restore();
      };

      // 2. Красная складка капюшона на спине (честно проецируется в 360°)
      const drawItadoriHoodBack = () => {
        const hTop = proj(iSway * 0.3, iChestY - 12, -8);
        const hMid = proj(iSway * 0.28, iChestY + 10, -17);
        const hBot = proj(iSway * 0.24, iChestY + 24, -15);
        const hw = halfW(16.5, 10.5);

        ctx.save();
        const hg = ctx.createLinearGradient(hTop.x - hw, hTop.y, hTop.x + hw, hBot.y);
        hg.addColorStop(0, '#e63246');
        hg.addColorStop(0.55, '#b81a2c');
        hg.addColorStop(1, '#750e1c');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hTop.x - hw * 0.72, hTop.y);
        ctx.lineTo(hTop.x + hw * 0.72, hTop.y);
        ctx.quadraticCurveTo(hMid.x + hw * 1.08, hMid.y, hBot.x + hw * 0.55, hBot.y);
        ctx.quadraticCurveTo(hBot.x, hBot.y + 6 * scale, hBot.x - hw * 0.55, hBot.y);
        ctx.quadraticCurveTo(hMid.x - hw * 1.08, hMid.y, hTop.x - hw * 0.72, hTop.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки на ткани капюшона
        ctx.strokeStyle = 'rgba(46, 6, 12, 0.5)';
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        ctx.moveTo(hTop.x - hw * 0.35, hTop.y + 4 * scale);
        ctx.quadraticCurveTo(hMid.x - hw * 0.22, hMid.y, hBot.x - hw * 0.12, hBot.y - 2 * scale);
        ctx.moveTo(hTop.x + hw * 0.35, hTop.y + 4 * scale);
        ctx.quadraticCurveTo(hMid.x + hw * 0.22, hMid.y, hBot.x + hw * 0.12, hBot.y - 2 * scale);
        ctx.stroke();
        ctx.restore();
      };

      // 3. Монолитный торс в тёмно-синей куртке техникума + красный воротник капюшона
      const drawItadoriTorso = () => {
        ctx.save();
        const cNeck = proj(iSway * 0.34, iHeadY + 12, 0);
        const cChest = proj(iSway * 0.28, iChestY + 4, 0);
        const cWaist = proj(iSway * 0.20, iWaistY, 0);
        const cHip = proj(iSway * 0.14, iHipY + 8, 0);

        const wNeck = halfW(11.5, 10.0);
        const wChest = halfW(21.5, 13.5);
        const wWaist = halfW(16.8, 11.5);
        const wHip = halfW(18.8, 12.5);

        const jg = ctx.createLinearGradient(cChest.x - wChest, cNeck.y, cChest.x + wChest, cHip.y);
        jg.addColorStop(0, '#26375e');
        jg.addColorStop(0.55, '#162038');
        jg.addColorStop(1, '#0b101e');
        ctx.fillStyle = jg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck, cNeck.y);
        ctx.lineTo(cNeck.x + wNeck, cNeck.y);
        ctx.lineTo(cChest.x + wChest, cChest.y);
        ctx.lineTo(cWaist.x + wWaist, cWaist.y);
        ctx.lineTo(cHip.x + wHip, cHip.y);
        ctx.lineTo(cHip.x - wHip, cHip.y);
        ctx.lineTo(cWaist.x - wWaist, cWaist.y);
        ctx.lineTo(cChest.x - wChest, cChest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки ткани куртки техникума
        ctx.strokeStyle = 'rgba(8, 12, 24, 0.45)';
        ctx.lineWidth = 1.3 * scale;
        for (const f of [-0.46, 0.46]) {
          ctx.beginPath();
          ctx.moveTo(cChest.x + wChest * f, cChest.y + 6 * scale);
          ctx.lineTo(cHip.x + wHip * f * 0.85, cHip.y - 4 * scale);
          ctx.stroke();
        }

        // Центральная планка и золотые пуговицы куртки техникума спереди
        if (cosY > -0.15) {
          const seamTop = proj(iSway * 0.26, iChestY + 2, 12);
          const seamBot = proj(iSway * 0.16, iHipY + 6, 11);
          ctx.strokeStyle = 'rgba(130, 168, 224, 0.36)';
          ctx.lineWidth = 1.4 * scale;
          ctx.beginPath();
          ctx.moveTo(seamTop.x, seamTop.y);
          ctx.lineTo(seamBot.x, seamBot.y);
          ctx.stroke();

          for (const py of [iChestY + 10, iChestY + 24, iChestY + 38]) {
            const btn = proj(3.2 * cosY + iSway * 0.24, py, 12.2);
            ctx.fillStyle = '#e2be6e';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.arc(btn.x, btn.y, 2.0 * scale, 0, _TAU);
            ctx.fill();
            ctx.stroke();
          }
        }

        // Объёмный красный воротник-капюшон вокруг шеи
        const collarG = ctx.createLinearGradient(cNeck.x - wNeck * 1.2, cNeck.y - 4 * scale, cNeck.x + wNeck * 1.2, cNeck.y + 12 * scale);
        collarG.addColorStop(0, '#eb364a');
        collarG.addColorStop(0.55, '#c41d30');
        collarG.addColorStop(1, '#7a0f1d');
        ctx.fillStyle = collarG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(cNeck.x, cNeck.y + 4 * scale, halfW(15.5, 12.5), 8.2 * scale, 0, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Шнурки красного капюшона спереди
        if (cosY > -0.1) {
          const sL = proj(-4.2 + iSway * 0.28, iChestY - 4, 12.5);
          const sR = proj(4.2 + iSway * 0.28, iChestY - 4, 12.5);
          ctx.strokeStyle = '#f5e4e6';
          ctx.lineWidth = 1.5 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sL.x, sL.y);
          ctx.lineTo(sL.x - 1.5 * scale, sL.y + 12 * scale);
          ctx.moveTo(sR.x, sR.y);
          ctx.lineTo(sR.x + 1.5 * scale, sR.y + 12 * scale);
          ctx.stroke();
        }
        ctx.restore();
      };

      // 4. Руки в боевой стойке + лазурная аура проклятой энергии на кулаках!
      const drawItadoriArm = (isRight) => {
        const side = isRight ? 1 : -1;
        const bob = Math.sin(time * 2.8 + (isRight ? 0 : _PI)) * 2.6;
        const sh = proj(side * 20.5 + iSway * 0.28, iChestY + 5, 0);
        const elb = proj(side * 25.5 + iSway * 0.22, iChestY + 29 + bob * 0.5, 8);
        const hand = proj(
          side * (isRight ? 19.5 : 22.5) + iSway * 0.2,
          iChestY + (isRight ? 16 : 24) + bob,
          isRight ? 26 : 20
        );

        drawSeg(sh, elb, 10.2, '#182440', 3.0);
        drawSeg(elb, hand, 9.2, '#151f36', 2.8);

        // Красная кромка манжеты
        const wrist = { x: elb.x + (hand.x - elb.x) * 0.82, y: elb.y + (hand.y - elb.y) * 0.82 };
        ctx.save();
        ctx.fillStyle = '#c91f34';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(wrist.x, wrist.y, 4.9 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Лазурный ореол проклятой энергии вокруг кулака
        const pulse = 0.88 + 0.12 * Math.sin(time * 7.5 + side * 1.6);
        drawGlow(
          hand.x,
          hand.y,
          21 * scale * pulse,
          'rgba(185, 250, 255, 0.88)',
          'rgba(52, 206, 255, 0.48)',
          'rgba(20, 92, 210, 0)'
        );

        // Сжатый кулак
        ctx.fillStyle = '#f4dacb';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.6 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Вращающиеся лазурные дуги Дивергентного кулака + ало-чёрные искры Чёрной Молнии!
        ctx.translate(hand.x, hand.y);
        ctx.rotate(time * 4.8 * side);
        ctx.strokeStyle = 'rgba(138, 240, 255, 0.90)';
        ctx.lineWidth = 1.7 * scale;
        ctx.beginPath();
        ctx.arc(0, 0, 9.6 * scale, 0, 2.1);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(42, 178, 255, 0.78)';
        ctx.beginPath();
        ctx.arc(0, 0, 12.4 * scale, _PI, _PI + 1.9);
        ctx.stroke();

        // Трескучие зигзаги Чёрной Молнии вокруг правого кулака
        if (isRight) {
          for (let b = 0; b < 3; b++) {
            const ba = time * 6.5 + b * (_TAU / 3);
            const bx1 = Math.cos(ba) * 7 * scale;
            const by1 = Math.sin(ba) * 7 * scale;
            const bx2 = Math.cos(ba + 0.35) * 14 * scale;
            const by2 = Math.sin(ba + 0.35) * 14 * scale;
            const bx3 = Math.cos(ba + 0.1) * 19 * scale;
            const by3 = Math.sin(ba + 0.1) * 19 * scale;
            ctx.strokeStyle = '#0c050a';
            ctx.lineWidth = 3.0 * scale;
            ctx.beginPath();
            ctx.moveTo(bx1, by1);
            ctx.lineTo(bx2, by2);
            ctx.lineTo(bx3, by3);
            ctx.stroke();
            ctx.strokeStyle = '#ff2a4a';
            ctx.lineWidth = 1.3 * scale;
            ctx.stroke();
          }
        }
        ctx.restore();
      };

      // 5. Голова с подбритым тёмным затылком и колючими розовыми волосами
      const drawItadoriHead = () => {
        const hc = proj(iSway * 0.34, iHeadY, 1.5);
        const hr = 14.2 * scale;
        ctx.save();

        // Лицо/голова
        ctx.fillStyle = '#f5dfd1';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Тёмные подбритые виски и затылок (видны сбоку и со спины!)
        ctx.fillStyle = '#18131d';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        if (cosY < 0.35) {
          ctx.beginPath();
          ctx.arc(hc.x, hc.y + hr * 0.08, hr * 0.98, 0.12, _PI - 0.12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Подбритые тёмные виски по бокам лица спереди
          for (const sgn of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(hc.x + sgn * hr * 0.88, hc.y + hr * 0.06, hr * 0.18, hr * 0.34, sgn * 0.12, 0, _TAU);
            ctx.fill();
          }
        }

        // Глаза и маленькие отметины под глазами (спереди)
        if (cosY > -0.05) {
          const fx = proj(iSway * 0.34, iHeadY, 14).x;
          const es = Math.max(0.25, cosY);
          for (const sgn of [-1, 1]) {
            const ex = fx + sgn * 4.6 * es * scale;
            const ey = hc.y - 0.8 * scale;
            ctx.fillStyle = '#241816';
            ctx.fillRect(ex - 1.7 * scale, ey - 1.1 * scale, 3.4 * scale, 2.2 * scale);
            ctx.fillStyle = '#d49a6a';
            ctx.fillRect(ex - 0.9 * scale, ey - 0.5 * scale, 1.8 * scale, 1.1 * scale);
            // Фирменные короткие штрихи под глазами Юдзи
            ctx.strokeStyle = '#382224';
            ctx.lineWidth = 1.1 * scale;
            ctx.beginPath();
            ctx.moveTo(ex - 1.6 * scale, ey + 3.2 * scale);
            ctx.lineTo(ex + 1.6 * scale, ey + 3.2 * scale);
            ctx.stroke();
          }
        }

        // Колючие розово-коралловые волосы Юдзи на 360°
        const hg = ctx.createRadialGradient(hc.x, hc.y - hr * 0.75, 2, hc.x, hc.y - hr * 0.25, hr * 1.65);
        hg.addColorStop(0, '#ffafb8');
        hg.addColorStop(0.55, '#eb7488');
        hg.addColorStop(1, '#a63b50');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.04, hc.y - hr * 0.12);
        ctx.lineTo(hc.x - hr * 1.38, hc.y - hr * 0.78);
        ctx.lineTo(hc.x - hr * 0.76, hc.y - hr * 0.88);
        ctx.lineTo(hc.x - hr * 0.84, hc.y - hr * 1.54);
        ctx.lineTo(hc.x - hr * 0.24, hc.y - hr * 1.16);
        ctx.lineTo(hc.x + hr * 0.08, hc.y - hr * 1.68);
        ctx.lineTo(hc.x + hr * 0.42, hc.y - hr * 1.16);
        ctx.lineTo(hc.x + hr * 0.94, hc.y - hr * 1.48);
        ctx.lineTo(hc.x + hr * 0.80, hc.y - hr * 0.82);
        ctx.lineTo(hc.x + hr * 1.36, hc.y - hr * 0.72);
        ctx.lineTo(hc.x + hr * 1.04, hc.y - hr * 0.12);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.56, hc.x - hr * 1.04, hc.y - hr * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      const hoodZ = proj(0, iChestY + 12, -16).z;
      const legLZ = proj(-10.5, iHipY, 0).z;
      const legRZ = proj(10.5, iHipY, 0).z;
      const armLZ = proj(-22, iChestY + 22, 16).z;
      const armRZ = proj(22, iChestY + 20, 20).z;

      if (hoodZ < 0) drawItadoriHoodBack();
      drawItadoriArm(armLZ > armRZ);
      drawItadoriLeg(legLZ < legRZ ? -1 : 1);
      drawItadoriLeg(legLZ < legRZ ? 1 : -1);
      drawItadoriTorso();
      drawItadoriHead();
      drawItadoriArm(armLZ <= armRZ);
      if (hoodZ >= 0) drawItadoriHoodBack();
      return;
    }

    // =========================================================================
    // МОНОЛИТНАЯ 360°-МОДЕЛЬ ТОДЗИ ФУСИГУРО (toji, 0 shadowBlur, без разрывов)
    // =========================================================================
    if (heroId === 'toji') {
      const tBreath = Math.sin(time * 2.1) * 2.0;
      const tSway = Math.sin(time * 1.35) * 1.5;
      const tHipY = -67 + tBreath * 0.22;
      const tWaistY = -82 + tBreath * 0.42;
      const tChestY = -126 + tBreath * 0.85;
      const tHeadY = -161 + tBreath * 1.0;
      const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

      // 1. Светлые свободные шаровары + чёрные боевые таби
      const drawTojiLeg = (side) => {
        const hip = proj(side * 11.2 + tSway * 0.1, tHipY - 7, 0);
        const knee = proj(side * 13.5 + tSway * 0.05, -35, 3.5);
        const ankle = proj(side * 13.8, -8, 4.5);
        const foot = proj(side * 13.8, -3.5, 5.5);
        const toe = proj(side * 14.2, -2.5, 16.5);

        drawSeg(hip, knee, 16.8, '#dcd4c6', 3.4);
        drawSeg(knee, ankle, 13.4, '#cfc6b6', 3.2);
        // Чёрные таби-обмотки на щиколотках и ступнях
        const cuff = proj(side * 13.8, -14, 4.4);
        drawSeg(cuff, ankle, 10.6, '#14161e', 2.6);
        drawSeg(foot, toe, 9.2, '#101218', 2.8);
      };

      // 2. Проклятый Червь-инвентарь (разделён на заднюю и переднюю дугу для честной 360°-глубины)
      const drawWormSegment = (p, r, isHead) => {
        ctx.save();
        const wg = ctx.createRadialGradient(p.x - 1.5 * scale, p.y - 1.5 * scale, 1, p.x, p.y, r * scale);
        wg.addColorStop(0, '#c49ee2');
        wg.addColorStop(0.58, '#835ca6');
        wg.addColorStop(1, '#462a61');
        ctx.fillStyle = wg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        if (isHead && cosY > -0.35) {
          const exOff = 2.8 * scale * Math.max(0.35, Math.abs(cosY));
          for (const sgn of [-1, 1]) {
            ctx.fillStyle = '#f5effa';
            ctx.beginPath();
            ctx.arc(p.x + sgn * exOff, p.y - 1.2 * scale, 1.55 * scale, 0, _TAU);
            ctx.fill();
            ctx.fillStyle = '#0d0912';
            ctx.beginPath();
            ctx.arc(p.x + sgn * exOff, p.y - 1.2 * scale, 0.72 * scale, 0, _TAU);
            ctx.fill();
          }
        }
        ctx.restore();
      };

      const wormPts = [
        { x: 16, y: tHipY + 2, z: -11, r: 5.4 },
        { x: 11, y: tWaistY + 4, z: -14, r: 6.2 },
        { x: 2, y: tWaistY - 8, z: -15, r: 6.8 },
        { x: -8, y: tChestY + 18, z: -14, r: 7.2 },
        { x: -16, y: tChestY + 6, z: -10, r: 7.4 },
        { x: -20, y: tChestY - 4, z: -1, r: 7.6 },
        { x: -17, y: tChestY - 6, z: 10, r: 7.8 },
        { x: -9, y: tChestY + 4, z: 14, r: 7.4 },
        { x: 2, y: tChestY + 18, z: 14, r: 6.8 },
        { x: 11, y: tWaistY - 2, z: 12, r: 6.0 },
        { x: -16, y: tChestY - 12, z: 12, r: 7.5, head: true }
      ];
      const wormProj = wormPts.map((pt, idx) => {
        const wig = Math.sin(time * 3.4 + idx * 0.7) * 1.1;
        const p = proj(pt.x + tSway * 0.22, pt.y + wig, pt.z);
        return { p, r: pt.r, head: !!pt.head, z: p.z };
      });

      const drawWormHalf = (front) => {
        const list = wormProj.filter((w) => (front ? w.z >= 0 : w.z < 0));
        list.sort((a, b) => a.z - b.z);
        for (const w of list) drawWormSegment(w.p, w.r, w.head);
      };

      // 3. Монолитный атлетичный торс в облегающей чёрной футболке + чёрный пояс шаровар
      const drawTojiTorso = () => {
        ctx.save();
        const cNeck = proj(tSway * 0.3, tHeadY + 12, 0);
        const cChest = proj(tSway * 0.26, tChestY + 5, 0);
        const cWaist = proj(tSway * 0.18, tWaistY, 0);
        const cHip = proj(tSway * 0.14, tHipY + 8, 0);

        const wNeck = halfW(9.5, 8.8);
        const wChest = halfW(24.5, 14.5);
        const wWaist = halfW(16.2, 11.2);
        const wHip = halfW(20.5, 13.5);

        // Шея
        ctx.fillStyle = '#e8c4b0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.ellipse(cNeck.x, cNeck.y - 2 * scale, wNeck * 0.85, 7 * scale, 0, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Облегающая чёрная футболка (V-силуэт)
        const sg = ctx.createLinearGradient(cChest.x - wChest, cNeck.y, cChest.x + wChest, cWaist.y);
        sg.addColorStop(0, '#2a2f3b');
        sg.addColorStop(0.55, '#151820');
        sg.addColorStop(1, '#090b0f');
        ctx.fillStyle = sg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck, cNeck.y + 2 * scale);
        ctx.lineTo(cNeck.x + wNeck, cNeck.y + 2 * scale);
        ctx.lineTo(cChest.x + wChest, cChest.y);
        ctx.lineTo(cWaist.x + wWaist, cWaist.y + 6 * scale);
        ctx.lineTo(cWaist.x - wWaist, cWaist.y + 6 * scale);
        ctx.lineTo(cChest.x - wChest, cChest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Рельеф грудных мышц на облегающей футболке спереди
        if (cosY > -0.15) {
          const pL = proj(-9 + tSway * 0.24, tChestY + 14, 13);
          const pM = proj(tSway * 0.24, tChestY + 16, 14);
          const pR = proj(9 + tSway * 0.24, tChestY + 14, 13);
          ctx.strokeStyle = 'rgba(130, 148, 178, 0.28)';
          ctx.lineWidth = 1.5 * scale;
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.quadraticCurveTo(pM.x, pM.y + 3.5 * scale, pR.x, pR.y);
          ctx.stroke();
        }

        // Верхняя часть светлых шаровар и чёрный пояс (перекрывают стык таза на 100%)
        ctx.fillStyle = '#dcd4c6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cWaist.x - wWaist * 1.04, cWaist.y + 4 * scale);
        ctx.lineTo(cWaist.x + wWaist * 1.04, cWaist.y + 4 * scale);
        ctx.lineTo(cHip.x + wHip, cHip.y);
        ctx.lineTo(cHip.x - wHip, cHip.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#11131a';
        ctx.beginPath();
        ctx.roundRect(cWaist.x - wWaist * 1.06, cWaist.y + 1 * scale, wWaist * 2.12, 6.8 * scale, 2.5 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      // 4. Мускулистые руки + Проклятое копьё небес в правой руке!
      const drawTojiArm = (isRight) => {
        const side = isRight ? 1 : -1;
        const bob = Math.sin(time * 2.3 + (isRight ? 0 : _PI)) * 2.4;
        const sh = proj(side * 23.5 + tSway * 0.26, tChestY + 6, 0);
        const sleeveEnd = proj(side * 26.5 + tSway * 0.24, tChestY + 18 + bob * 0.3, 3);
        const elb = proj(side * 28.0 + tSway * 0.22, tChestY + 32 + bob * 0.5, 7);
        const hand = proj(
          side * (isRight ? 26.0 : 25.0) + tSway * 0.18,
          tChestY + (isRight ? 44 : 48) + bob,
          isRight ? 22 : 12
        );

        drawSeg(sh, sleeveEnd, 11.4, '#171a22', 3.0);
        drawSeg(sleeveEnd, elb, 9.6, '#e8c4b0', 2.8);
        drawSeg(elb, hand, 8.2, '#e2bca6', 2.6);

        ctx.save();
        ctx.fillStyle = '#f0d0be';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 4.9 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        if (isRight) {
          // ПРОКЛЯТОЕ КОПЬЁ НЕБЕС (Inverted Spear of Heaven) в правой руке
          const tip = proj(32 + tSway * 0.18, tChestY + 14 + bob, 56);
          const ang = Math.atan2(tip.y - hand.y, tip.x - hand.x);
          const bLen = Math.max(44 * scale, Math.hypot(tip.x - hand.x, tip.y - hand.y));

          ctx.translate(hand.x, hand.y);
          ctx.rotate(ang);

          drawGlow(
            bLen * 0.52,
            0,
            26 * scale,
            'rgba(220, 250, 255, 0.52)',
            'rgba(92, 214, 255, 0.26)',
            'rgba(30, 110, 210, 0)'
          );

          // Цепь Тысячи Миль, свисающая с кольца рукояти Перевёрнутого Копья Небес!
          ctx.strokeStyle = '#0d0c12';
          ctx.lineWidth = 3.2 * scale;
          ctx.beginPath();
          ctx.moveTo(-18 * scale, 0);
          ctx.quadraticCurveTo(-28 * scale, 10 * scale, -34 * scale, 22 * scale);
          ctx.stroke();
          for (let ci = 0; ci < 5; ci++) {
            const ct = ci / 4;
            const cxL = -18 * scale - ct * 16 * scale;
            const cyL = ct * ct * 22 * scale + Math.sin(time * 4 + ci) * 1.4 * scale;
            ctx.strokeStyle = '#9fb0c7';
            ctx.lineWidth = 1.5 * scale;
            ctx.beginPath();
            ctx.ellipse(cxL, cyL, 3.2 * scale, 1.8 * scale, 0.5, 0, _TAU);
            ctx.stroke();
          }

          // Кольцо-навершие + обмотанная белая рукоять
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.2 * scale;
          ctx.beginPath();
          ctx.arc(-15 * scale, 0, 3.6 * scale, 0, _TAU);
          ctx.stroke();
          ctx.strokeStyle = '#a4b2c4';
          ctx.lineWidth = 1.6 * scale;
          ctx.beginPath();
          ctx.arc(-15 * scale, 0, 3.6 * scale, 0, _TAU);
          ctx.stroke();

          ctx.fillStyle = '#e8ecf2';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(-12 * scale, -3.0 * scale, 15 * scale, 6.0 * scale, 1.8 * scale);
          ctx.fill();
          ctx.stroke();

          // Гарда с отверстием
          ctx.fillStyle = '#aebcd0';
          ctx.beginPath();
          ctx.moveTo(2 * scale, -4.2 * scale);
          ctx.lineTo(8 * scale, -7.8 * scale);
          ctx.lineTo(14 * scale, -6.0 * scale);
          ctx.lineTo(14 * scale, 6.0 * scale);
          ctx.lineTo(8 * scale, 7.8 * scale);
          ctx.lineTo(2 * scale, 4.2 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Культовый зубчатый клинок
          const bg = ctx.createLinearGradient(10 * scale, -8 * scale, bLen, 8 * scale);
          bg.addColorStop(0, '#90a8c0');
          bg.addColorStop(0.45, '#e8f7ff');
          bg.addColorStop(0.8, '#b0e4ff');
          bg.addColorStop(1, '#ffffff');
          ctx.fillStyle = bg;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(12 * scale, -5.5 * scale);
          ctx.lineTo(21 * scale, -8.8 * scale);
          ctx.lineTo(19.5 * scale, -4.8 * scale);
          ctx.lineTo(bLen * 0.72, -6.2 * scale);
          ctx.lineTo(bLen, 0);
          ctx.lineTo(bLen * 0.74, 5.2 * scale);
          ctx.lineTo(23 * scale, 7.4 * scale);
          ctx.lineTo(24.5 * scale, 4.0 * scale);
          ctx.lineTo(12 * scale, 5.5 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Круглое сквозное отверстие у гарды
          ctx.fillStyle = '#0d0a0c';
          ctx.strokeStyle = '#9be8ff';
          ctx.lineWidth = 1.1 * scale;
          ctx.beginPath();
          ctx.arc(9.2 * scale, 0, 2.5 * scale, 0, _TAU);
          ctx.fill();
          ctx.stroke();

          // Серебристо-голубой блик обнуления техник
          ctx.strokeStyle = '#dbf9ff';
          ctx.lineWidth = 2.0 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(15 * scale, 0);
          ctx.lineTo(bLen * 0.88, 0);
          ctx.stroke();
        }
        ctx.restore();
      };

      // 5. Голова Тодзи с растрёпанными чёрными волосами и шрамом у губ
      const drawTojiHead = () => {
        const hc = proj(tSway * 0.3, tHeadY, 1.5);
        const hr = 14.0 * scale;
        ctx.save();

        ctx.fillStyle = '#f0d2c0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Глаза и фирменный шрам в уголке губ спереди
        if (cosY > -0.05) {
          const fx = proj(tSway * 0.3, tHeadY, 14).x;
          const es = Math.max(0.25, cosY);
          for (const sgn of [-1, 1]) {
            const ex = fx + sgn * 4.6 * es * scale;
            const ey = hc.y - 1.0 * scale;
            ctx.fillStyle = '#181a22';
            ctx.fillRect(ex - 1.8 * scale, ey - 0.9 * scale, 3.6 * scale, 1.8 * scale);
            ctx.fillStyle = '#4e7c68';
            ctx.fillRect(ex - 0.8 * scale, ey - 0.5 * scale, 1.6 * scale, 1.0 * scale);
          }
          // Маленький шрам у правого уголка губ
          ctx.strokeStyle = '#7a4846';
          ctx.lineWidth = 1.2 * scale;
          ctx.beginPath();
          ctx.moveTo(fx + 3.2 * es * scale, hc.y + 4.8 * scale);
          ctx.lineTo(fx + 4.6 * es * scale, hc.y + 6.4 * scale);
          ctx.stroke();
        }

        // Растрёпанные угольно-чёрные волосы Тодзи на 360°
        const hg = ctx.createRadialGradient(hc.x, hc.y - hr * 0.65, 2, hc.x, hc.y - hr * 0.2, hr * 1.55);
        hg.addColorStop(0, '#323848');
        hg.addColorStop(0.55, '#141720');
        hg.addColorStop(1, '#08090d');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.08, hc.y + hr * 0.08);
        ctx.lineTo(hc.x - hr * 1.32, hc.y - hr * 0.55);
        ctx.lineTo(hc.x - hr * 0.92, hc.y - hr * 0.78);
        ctx.lineTo(hc.x - hr * 0.96, hc.y - hr * 1.38);
        ctx.lineTo(hc.x - hr * 0.34, hc.y - hr * 1.12);
        ctx.lineTo(hc.x + hr * 0.05, hc.y - hr * 1.48);
        ctx.lineTo(hc.x + hr * 0.44, hc.y - hr * 1.10);
        ctx.lineTo(hc.x + hr * 0.98, hc.y - hr * 1.34);
        ctx.lineTo(hc.x + hr * 0.88, hc.y - hr * 0.76);
        ctx.lineTo(hc.x + hr * 1.30, hc.y - hr * 0.48);
        ctx.lineTo(hc.x + hr * 1.06, hc.y + hr * 0.08);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.52, hc.x - hr * 1.08, hc.y + hr * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Растрёпанные пряди чёлки спереди
        if (cosY > 0.1) {
          const fx = proj(tSway * 0.3, tHeadY - 4, 13.5).x;
          ctx.fillStyle = '#12151e';
          ctx.beginPath();
          ctx.moveTo(fx - 6 * cosY * scale, hc.y - hr * 0.55);
          ctx.lineTo(fx - 2 * cosY * scale, hc.y - hr * 0.02);
          ctx.lineTo(fx + 1 * cosY * scale, hc.y - hr * 0.48);
          ctx.lineTo(fx + 5 * cosY * scale, hc.y - hr * 0.04);
          ctx.lineTo(fx + 7 * cosY * scale, hc.y - hr * 0.55);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };

      const legLZ = proj(-11.2, tHipY, 0).z;
      const legRZ = proj(11.2, tHipY, 0).z;
      const armLZ = proj(-26, tChestY + 28, 8).z;
      const armRZ = proj(26, tChestY + 28, 16).z;

      drawWormHalf(false);
      drawTojiArm(armLZ > armRZ);
      drawTojiLeg(legLZ < legRZ ? -1 : 1);
      drawTojiLeg(legLZ < legRZ ? 1 : -1);
      drawTojiTorso();
      drawWormHalf(true);
      drawTojiHead();
      drawTojiArm(armLZ <= armRZ);
      return;
    }

    // =========================================================================
    // МОНОЛИТНАЯ 360°-МОДЕЛЬ МАХИТО (mahito, 0 shadowBlur, без разрывов)
    // =========================================================================
    if (heroId === 'mahito') {
      const mBreath = Math.sin(time * 2.2) * 2.1;
      const mSway = Math.sin(time * 1.45) * 1.8;
      const mHipY = -66 + mBreath * 0.25;
      const mWaistY = -81 + mBreath * 0.45;
      const mChestY = -124 + mBreath * 0.9;
      const mHeadY = -160 + mBreath * 1.05;
      const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

      const drawMahitoLeg = (side) => {
        const hip = proj(side * 10.2 + mSway * 0.1, mHipY - 6, 0);
        const knee = proj(side * 11.6 + mSway * 0.05, -34, 3);
        const ankle = proj(side * 12.2, -7, 3.5);
        const foot = proj(side * 12.4, -3.5, 4.5);
        const toe = proj(side * 12.8, -2.5, 14.5);

        drawSeg(hip, knee, 14.8, '#171b29', 3.4);
        drawSeg(knee, ankle, 13.0, '#121521', 3.2);
        // Бледная ступня / тёмные бинты
        drawSeg(foot, toe, 8.6, '#23202d', 2.6);
      };

      const drawMahitoTorso = () => {
        ctx.save();
        const cNeck = proj(mSway * 0.34, mHeadY + 12, 0);
        const cChest = proj(mSway * 0.28, mChestY + 4, 0);
        const cWaist = proj(mSway * 0.20, mWaistY, 0);
        const cHip = proj(mSway * 0.14, mHipY + 12, 0);

        const wNeck = halfW(11.0, 9.8);
        const wChest = halfW(21.2, 13.2);
        const wWaist = halfW(18.5, 12.2);
        const wHip = halfW(21.5, 13.8);

        const tg = ctx.createLinearGradient(cChest.x - wChest, cNeck.y, cChest.x + wChest, cHip.y);
        tg.addColorStop(0, '#2a3146');
        tg.addColorStop(0.55, '#191e2e');
        tg.addColorStop(1, '#0e111b');
        ctx.fillStyle = tg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck, cNeck.y);
        ctx.lineTo(cNeck.x + wNeck, cNeck.y);
        ctx.lineTo(cChest.x + wChest, cChest.y);
        ctx.lineTo(cWaist.x + wWaist, cWaist.y);
        ctx.lineTo(cHip.x + wHip, cHip.y);
        ctx.lineTo(cHip.x - wHip, cHip.y);
        ctx.lineTo(cWaist.x - wWaist, cWaist.y);
        ctx.lineTo(cChest.x - wChest, cChest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки рваной тёмной туники-лоскутов и рваный подол Махито
        ctx.strokeStyle = 'rgba(8, 10, 18, 0.56)';
        ctx.lineWidth = 1.5 * scale;
        for (const f of [-0.52, -0.18, 0.22, 0.54]) {
          ctx.beginPath();
          ctx.moveTo(cChest.x + wChest * f, cChest.y + 8 * scale);
          ctx.lineTo(cHip.x + wHip * f * 0.95, cHip.y - 2 * scale);
          ctx.stroke();
        }
        // Рваные тёмные лоскуты по нижнему краю туники
        ctx.fillStyle = '#121522';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cHip.x - wHip, cHip.y - 2 * scale);
        ctx.lineTo(cHip.x - wHip * 0.55, cHip.y + 11 * scale);
        ctx.lineTo(cHip.x - wHip * 0.2, cHip.y + 3 * scale);
        ctx.lineTo(cHip.x + wHip * 0.15, cHip.y + 13 * scale);
        ctx.lineTo(cHip.x + wHip * 0.55, cHip.y + 4 * scale);
        ctx.lineTo(cHip.x + wHip, cHip.y + 9 * scale);
        ctx.lineTo(cHip.x + wHip, cHip.y - 2 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Просторный вырез горловины и бледная шея со швом
        if (cosY > -0.15) {
          const neckTop = proj(mSway * 0.32, mHeadY + 13, 8);
          const neckBot = proj(mSway * 0.28, mChestY + 12, 11);
          ctx.fillStyle = '#ece6f2';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(neckTop.x - 7 * scale * Math.max(0.3, cosY), neckTop.y);
          ctx.lineTo(neckTop.x + 7 * scale * Math.max(0.3, cosY), neckTop.y);
          ctx.lineTo(neckBot.x, neckBot.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Шов-стежок поперёк шеи
          ctx.strokeStyle = '#1d1428';
          ctx.lineWidth = 1.3 * scale;
          const nMidY = (neckTop.y + neckBot.y) * 0.5;
          ctx.beginPath();
          ctx.moveTo(neckTop.x - 4.5 * scale * Math.max(0.3, cosY), nMidY);
          ctx.lineTo(neckTop.x + 4.5 * scale * Math.max(0.3, cosY), nMidY);
          ctx.stroke();
        }
        ctx.restore();
      };

      const drawMahitoArm = (isRight) => {
        const side = isRight ? 1 : -1;
        const bob = Math.sin(time * 2.5 + (isRight ? 0 : _PI)) * 2.4;
        const sh = proj(side * 20.0 + mSway * 0.28, mChestY + 5, 0);
        const elb = proj(side * 25.0 + mSway * 0.22, mChestY + 30 + bob * 0.5, 6);
        const hand = proj(side * (isRight ? 18.5 : 22.0) + mSway * 0.2, mChestY + (isRight ? 20 : 32) + bob, isRight ? 24 : 14);

        drawSeg(sh, elb, 11.4, '#1d2234', 3.0);
        drawSeg(elb, hand, 9.8, '#171b2a', 2.8);

        ctx.save();
        const pulse = 0.86 + 0.14 * Math.sin(time * 6.5 + side * 1.8);
        drawGlow(
          hand.x,
          hand.y,
          20 * scale * pulse,
          'rgba(238, 224, 255, 0.85)',
          'rgba(168, 85, 247, 0.45)',
          'rgba(88, 28, 135, 0)'
        );
        ctx.fillStyle = '#eee8f4';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.4 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Искажённая фиолетово-серая проклятая энергия душ вокруг ладоней
        ctx.save();
        ctx.translate(hand.x, hand.y);
        ctx.rotate(time * 3.4 * side);
        ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        ctx.arc(0, 0, 9.8 * scale, 0.2, 2.5);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.58)';
        ctx.beginPath();
        ctx.arc(0, 0, 12.6 * scale, _PI + 0.3, _PI + 2.4);
        ctx.stroke();
        ctx.restore();

        // Шов-стежок на запястье
        ctx.strokeStyle = '#181222';
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        ctx.moveTo(hand.x - 4.5 * scale, hand.y - 3.0 * scale);
        ctx.lineTo(hand.x + 4.5 * scale, hand.y - 3.0 * scale);
        ctx.stroke();
        ctx.restore();
      };

      const drawMahitoHead = () => {
        const hc = proj(mSway * 0.34, mHeadY, 1.5);
        const hr = 14.2 * scale;
        ctx.save();

        // Длинные растрёпанные светло-пепельные / голубовато-серые пряди сзади
        const backHair = proj(mSway * 0.26, mChestY + 12, -13);
        const bhG = ctx.createLinearGradient(hc.x, hc.y - hr, backHair.x, backHair.y + 18 * scale);
        bhG.addColorStop(0, '#c8d6e6');
        bhG.addColorStop(0.55, '#8fa4bc');
        bhG.addColorStop(1, '#55677e');
        ctx.fillStyle = bhG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.15, hc.y - hr * 0.2);
        ctx.lineTo(backHair.x - 20 * scale, backHair.y + 8 * scale);
        ctx.lineTo(backHair.x - 10 * scale, backHair.y + 16 * scale);
        ctx.lineTo(backHair.x, backHair.y + 6 * scale);
        ctx.lineTo(backHair.x + 10 * scale, backHair.y + 16 * scale);
        ctx.lineTo(backHair.x + 20 * scale, backHair.y + 8 * scale);
        ctx.lineTo(hc.x + hr * 1.15, hc.y - hr * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Бледное лицо
        ctx.fillStyle = '#f2edf8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Лицо, глаза и фирменные тёмные стежки-швы (спереди)
        if (cosY > -0.05) {
          const fx = proj(mSway * 0.34, mHeadY, 14).x;
          const es = Math.max(0.25, cosY);
          // Вертикально-диагональный шов через лицо
          ctx.strokeStyle = '#1d1428';
          ctx.lineWidth = 1.45 * scale;
          ctx.beginPath();
          ctx.moveTo(fx - 3.5 * es * scale, hc.y - 8.5 * scale);
          ctx.quadraticCurveTo(fx + 1.5 * es * scale, hc.y, fx + 5.2 * es * scale, hc.y + 9.2 * scale);
          ctx.stroke();
          for (const sy of [-5.2, -1.5, 2.2, 5.8]) {
            const sx = fx + (sy * 0.4) * es * scale;
            ctx.beginPath();
            ctx.moveTo(sx - 2.2 * scale, hc.y + sy * scale);
            ctx.lineTo(sx + 2.2 * scale, hc.y + sy * scale);
            ctx.stroke();
          }
          // Глаза (гетерохромия / серо-жёлтый и сине-серый)
          for (const sgn of [-1, 1]) {
            const ex = fx + sgn * 4.7 * es * scale;
            const ey = hc.y - 0.8 * scale;
            ctx.fillStyle = '#1b1424';
            ctx.fillRect(ex - 1.7 * scale, ey - 1.1 * scale, 3.4 * scale, 2.2 * scale);
            ctx.fillStyle = sgn < 0 ? '#9ab6d4' : '#d8c48a';
            ctx.fillRect(ex - 0.9 * scale, ey - 0.5 * scale, 1.8 * scale, 1.1 * scale);
          }
        }

        // Верхняя шапка растрёпанных пепельно-голубых волос
        const hg = ctx.createRadialGradient(hc.x, hc.y - hr * 0.7, 2, hc.x, hc.y - hr * 0.2, hr * 1.7);
        hg.addColorStop(0, '#dce8f4');
        hg.addColorStop(0.55, '#9cb2ca');
        hg.addColorStop(1, '#5d7088');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.12, hc.y + hr * 0.05);
        ctx.lineTo(hc.x - hr * 1.38, hc.y - hr * 0.72);
        ctx.lineTo(hc.x - hr * 0.78, hc.y - hr * 0.92);
        ctx.lineTo(hc.x - hr * 0.72, hc.y - hr * 1.48);
        ctx.lineTo(hc.x - hr * 0.16, hc.y - hr * 1.12);
        ctx.lineTo(hc.x + hr * 0.16, hc.y - hr * 1.56);
        ctx.lineTo(hc.x + hr * 0.48, hc.y - hr * 1.08);
        ctx.lineTo(hc.x + hr * 0.98, hc.y - hr * 1.38);
        ctx.lineTo(hc.x + hr * 1.36, hc.y - hr * 0.65);
        ctx.lineTo(hc.x + hr * 1.12, hc.y + hr * 0.05);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.48, hc.x - hr * 1.12, hc.y + hr * 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      const legLZ = proj(-10.2, mHipY, 0).z;
      const legRZ = proj(10.2, mHipY, 0).z;
      const armLZ = proj(-22, mChestY + 26, 12).z;
      const armRZ = proj(22, mChestY + 20, 20).z;

      drawMahitoArm(armLZ > armRZ);
      drawMahitoLeg(legLZ < legRZ ? -1 : 1);
      drawMahitoLeg(legLZ < legRZ ? 1 : -1);
      drawMahitoTorso();
      drawMahitoHead();
      drawMahitoArm(armLZ <= armRZ);
      return;
    }

    // =========================================================================
    // МОНОЛИТНАЯ 360°-МОДЕЛЬ ХАДЗИМЭ КАСИМО (kashimo, 0 shadowBlur, без разрывов)
    // =========================================================================
    if (heroId === 'kashimo') {
      const kBreath = Math.sin(time * 2.4) * 2.0;
      const kSway = Math.sin(time * 1.5) * 1.6;
      const kHipY = -66 + kBreath * 0.25;
      const kWaistY = -82 + kBreath * 0.45;
      const kChestY = -124 + kBreath * 0.9;
      const kHeadY = -160 + kBreath * 1.05;
      const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

      const drawKashimoLeg = (side) => {
        const hip = proj(side * 10.5 + kSway * 0.1, kHipY - 6, 0);
        const knee = proj(side * 12.0 + kSway * 0.05, -34, 3.5);
        const ankle = proj(side * 12.6, -7, 4.0);
        const foot = proj(side * 12.8, -3.5, 5.0);
        const toe = proj(side * 13.2, -2.5, 15.5);

        // Тёмные традиционные штаны + светлые сандалии/обмотки
        drawSeg(hip, knee, 14.6, '#1a1c28', 3.4);
        drawSeg(knee, ankle, 12.4, '#141620', 3.2);
        drawSeg(foot, toe, 8.8, '#3b3342', 2.6);
      };

      const drawKashimoTorso = () => {
        ctx.save();
        const cNeck = proj(kSway * 0.34, kHeadY + 12, 0);
        const cChest = proj(kSway * 0.28, kChestY + 4, 0);
        const cWaist = proj(kSway * 0.20, kWaistY, 0);
        const cHip = proj(kSway * 0.14, kHipY + 14, 0);

        const wNeck = halfW(11.5, 10.0);
        const wChest = halfW(21.6, 13.6);
        const wWaist = halfW(17.5, 11.8);
        const wHip = halfW(21.0, 13.6);

        // Белое хаори
        const hg = ctx.createLinearGradient(cChest.x - wChest, cNeck.y, cChest.x + wChest, cHip.y);
        hg.addColorStop(0, '#f4f7fc');
        hg.addColorStop(0.55, '#d8e1ec');
        hg.addColorStop(1, '#98a7ba');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck, cNeck.y);
        ctx.lineTo(cNeck.x + wNeck, cNeck.y);
        ctx.lineTo(cChest.x + wChest, cChest.y);
        ctx.lineTo(cWaist.x + wWaist, cWaist.y);
        ctx.lineTo(cHip.x + wHip, cHip.y);
        ctx.lineTo(cHip.x - wHip, cHip.y);
        ctx.lineTo(cWaist.x - wWaist, cWaist.y);
        ctx.lineTo(cChest.x - wChest, cChest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Фиолетовые отвороты хаори спереди
        if (cosY > -0.15) {
          const lapTopL = proj(-8 * cosY + kSway * 0.3, kChestY - 6, 11);
          const lapTopR = proj(8 * cosY + kSway * 0.3, kChestY - 6, 11);
          const lapMid = proj(kSway * 0.22, kWaistY + 2, 12);
          ctx.strokeStyle = '#5e348a';
          ctx.lineWidth = 4.6 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(lapTopL.x, lapTopL.y);
          ctx.lineTo(lapMid.x, lapMid.y);
          ctx.lineTo(lapTopR.x, lapTopR.y);
          ctx.stroke();
        }

        // Тёмные вертикальные полосы на белом хаори и обмотки
        ctx.strokeStyle = 'rgba(30, 34, 52, 0.42)';
        ctx.lineWidth = 1.8 * scale;
        for (const f of [-0.55, 0.55]) {
          ctx.beginPath();
          ctx.moveTo(cChest.x + wChest * f, cChest.y + 4 * scale);
          ctx.lineTo(cHip.x + wHip * f * 0.9, cHip.y - 2 * scale);
          ctx.stroke();
        }

        // Тёмный пояс-оби на талии с бирюзовой обмоткой
        ctx.fillStyle = '#1b1826';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(cWaist.x - wWaist * 1.03, cWaist.y - 6.5 * scale, wWaist * 2.06, 13.0 * scale, 3 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.moveTo(cWaist.x - wWaist * 0.95, cWaist.y);
        ctx.lineTo(cWaist.x + wWaist * 0.95, cWaist.y);
        ctx.stroke();
        ctx.restore();
      };

      const drawKashimoArm = (isRight) => {
        const side = isRight ? 1 : -1;
        const bob = Math.sin(time * 2.7 + (isRight ? 0 : _PI)) * 2.2;
        const sh = proj(side * 20.5 + kSway * 0.28, kChestY + 5, 0);
        const elb = proj(side * 25.5 + kSway * 0.22, kChestY + 28 + bob * 0.5, 7);
        const hand = proj(
          side * (isRight ? 23.0 : 20.5) + kSway * 0.2,
          kChestY + (isRight ? 26 : 32) + bob,
          isRight ? 20 : 12
        );

        drawSeg(sh, elb, 11.4, '#e6edf5', 3.0);
        drawSeg(elb, hand, 10.2, '#d5dfe9', 2.8);

        ctx.save();
        // Металлический Боевой посох Нёи в правой руке с голубыми искрами!
        if (isRight) {
          const stTop = proj(27 + kSway * 0.25, kHeadY - 30 + bob, 24);
          const stBot = proj(19 + kSway * 0.15, -4 + bob * 0.4, 14);

          drawGlow(stTop.x, stTop.y, 24 * scale, 'rgba(200, 252, 255, 0.85)', 'rgba(96, 239, 255, 0.42)', 'rgba(20, 80, 160, 0)');
          drawSeg(stBot, stTop, 5.2, '#8fa8be', 2.2);

          // Кольца на посохе
          ctx.fillStyle = '#c8e6f5';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.2;
          for (const p of [stTop, stBot]) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4.2 * scale, 0, _TAU);
            ctx.fill();
            ctx.stroke();
          }

          // Трескучая бирюзовая дуга молнии вдоль посоха
          ctx.strokeStyle = '#60efff';
          ctx.lineWidth = 2.0 * scale;
          ctx.beginPath();
          ctx.moveTo(stTop.x, stTop.y);
          for (let i = 1; i < 6; i++) {
            const f = i / 6;
            const jag = Math.sin(time * 18 + i * 7.3) * 8.5 * scale * Math.sin(f * _PI);
            ctx.lineTo(stTop.x + (stBot.x - stTop.x) * f + jag, stTop.y + (stBot.y - stTop.y) * f);
          }
          ctx.lineTo(stBot.x, stBot.y);
          ctx.stroke();
        }

        // Кисть
        ctx.fillStyle = '#f4ded0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.2 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      const drawKashimoHead = () => {
        const hc = proj(kSway * 0.34, kHeadY, 1.5);
        const hr = 14.0 * scale;
        ctx.save();

        // Два культовых бирюзовых пучка по бокам (в 3D-проекции!)
        const hairG = ctx.createRadialGradient(hc.x, hc.y - hr * 0.7, 2, hc.x, hc.y - hr * 0.2, hr * 1.7);
        hairG.addColorStop(0, '#a6f6ff');
        hairG.addColorStop(0.55, '#4ad0e8');
        hairG.addColorStop(1, '#1e7894');

        const drawBun = (side) => {
          const bp = proj(side * 16.5 + kSway * 0.34, kHeadY - 12, -1);
          ctx.fillStyle = hairG;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          ctx.ellipse(bp.x, bp.y, 7.2 * scale, 8.6 * scale, side * 0.28, 0, _TAU);
          ctx.fill();
          ctx.stroke();
          // Тёмная лента
          ctx.strokeStyle = '#1b1824';
          ctx.lineWidth = 2.0 * scale;
          ctx.beginPath();
          ctx.moveTo(bp.x - 5 * scale, bp.y + 4 * scale);
          ctx.lineTo(bp.x + 5 * scale, bp.y + 4 * scale);
          ctx.stroke();
        };

        const bunLZ = proj(-16.5, kHeadY - 12, -1).z;
        const bunRZ = proj(16.5, kHeadY - 12, -1).z;
        if (bunLZ < 0) drawBun(-1);
        if (bunRZ < 0) drawBun(1);

        // Лицо
        ctx.fillStyle = '#f6dfd2';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Глаза спереди
        if (cosY > -0.05) {
          const fx = proj(kSway * 0.34, kHeadY, 14).x;
          const es = Math.max(0.25, cosY);
          for (const sgn of [-1, 1]) {
            const ex = fx + sgn * 4.6 * es * scale;
            const ey = hc.y - 0.8 * scale;
            ctx.fillStyle = '#16202c';
            ctx.fillRect(ex - 1.7 * scale, ey - 1.1 * scale, 3.4 * scale, 2.2 * scale);
            ctx.fillStyle = '#60efff';
            ctx.fillRect(ex - 0.9 * scale, ey - 0.5 * scale, 1.8 * scale, 1.1 * scale);
          }
        }

        // Шапка бирюзовых волос
        ctx.fillStyle = hairG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.06, hc.y - hr * 0.08);
        ctx.lineTo(hc.x - hr * 1.24, hc.y - hr * 0.82);
        ctx.lineTo(hc.x - hr * 0.55, hc.y - hr * 1.38);
        ctx.lineTo(hc.x, hc.y - hr * 1.18);
        ctx.lineTo(hc.x + hr * 0.55, hc.y - hr * 1.38);
        ctx.lineTo(hc.x + hr * 1.24, hc.y - hr * 0.82);
        ctx.lineTo(hc.x + hr * 1.06, hc.y - hr * 0.08);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.52, hc.x - hr * 1.06, hc.y - hr * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (bunLZ >= 0) drawBun(-1);
        if (bunRZ >= 0) drawBun(1);
        ctx.restore();
      };

      const legLZ = proj(-10.5, kHipY, 0).z;
      const legRZ = proj(10.5, kHipY, 0).z;
      const armLZ = proj(-22, kChestY + 26, 10).z;
      const armRZ = proj(24, kChestY + 24, 18).z;

      drawKashimoArm(armLZ > armRZ);
      drawKashimoLeg(legLZ < legRZ ? -1 : 1);
      drawKashimoLeg(legLZ < legRZ ? 1 : -1);
      drawKashimoTorso();
      drawKashimoHead();
      drawKashimoArm(armLZ <= armRZ);

      // Переливающиеся бирюзово-белые дуги электричества вокруг тела Касимо (0 shadowBlur)
      ctx.save();
      for (let eIdx = 0; eIdx < 3; eIdx++) {
        const a0 = time * 4.2 + eIdx * (_TAU / 3);
        const y0 = baseY + (kChestY + 12 + eIdx * 16) * scale;
        ctx.strokeStyle = eIdx === 0 ? 'rgba(224, 252, 255, 0.85)' : 'rgba(96, 239, 255, 0.72)';
        ctx.lineWidth = (eIdx === 0 ? 1.8 : 1.3) * scale;
        ctx.beginPath();
        for (let s = 0; s <= 4; s++) {
          const ang = a0 + s * 0.42;
          const rad = (26 + Math.sin(time * 16 + s * 4 + eIdx) * 5) * scale;
          const lx = cx + Math.cos(ang) * rad;
          const ly = y0 + Math.sin(ang) * 8 * scale + Math.cos(time * 14 + s * 5) * 4 * scale;
          if (s === 0) ctx.moveTo(lx, ly);
          else ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // МОНОЛИТНАЯ 360°-МОДЕЛЬ КИНДЗИ ХАКАРИ (hakari, 0 shadowBlur, без разрывов)
    // =========================================================================
    if (heroId === 'hakari') {
      const hBreath = Math.sin(time * 2.5) * 2.1;
      const hSway = Math.sin(time * 1.6) * 1.6;
      const hHipY = -66 + hBreath * 0.25;
      const hWaistY = -82 + hBreath * 0.45;
      const hChestY = -125 + hBreath * 0.9;
      const hHeadY = -161 + hBreath * 1.05;
      const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

      const drawHakariLeg = (side) => {
        const hip = proj(side * 11.0 + hSway * 0.1, hHipY - 6, 0);
        const knee = proj(side * 12.6 + hSway * 0.05, -34, 4);
        const ankle = proj(side * 13.2, -7, 4.5);
        const foot = proj(side * 13.4, -3.5, 5.5);
        const toe = proj(side * 13.8, -2.5, 16.5);

        drawSeg(hip, knee, 14.8, '#1b1f2c', 3.4);
        drawSeg(knee, ankle, 13.0, '#141722', 3.2);
        drawSeg(foot, toe, 9.6, '#26242a', 2.8);
      };

      const drawHakariTorso = () => {
        ctx.save();
        const cNeck = proj(hSway * 0.34, hHeadY + 12, 0);
        const cChest = proj(hSway * 0.28, hChestY + 4, 0);
        const cWaist = proj(hSway * 0.20, hWaistY, 0);
        const cHip = proj(hSway * 0.14, hHipY + 10, 0);

        const wNeck = halfW(12.0, 10.2);
        const wChest = halfW(23.0, 14.4);
        const wWaist = halfW(18.0, 12.0);
        const wHip = halfW(20.4, 13.2);

        // Тёмный пиджак/куртка нараспашку
        const jg = ctx.createLinearGradient(cChest.x - wChest, cNeck.y, cChest.x + wChest, cHip.y);
        jg.addColorStop(0, '#303648');
        jg.addColorStop(0.55, '#1d212e');
        jg.addColorStop(1, '#10131c');
        ctx.fillStyle = jg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck, cNeck.y);
        ctx.lineTo(cNeck.x + wNeck, cNeck.y);
        ctx.lineTo(cChest.x + wChest, cChest.y);
        ctx.lineTo(cWaist.x + wWaist, cWaist.y);
        ctx.lineTo(cHip.x + wHip, cHip.y);
        ctx.lineTo(cHip.x - wHip, cHip.y);
        ctx.lineTo(cWaist.x - wWaist, cWaist.y);
        ctx.lineTo(cChest.x - wChest, cChest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Стильный меховой/светлый воротник плаща Хакари поверх тёмной водолазки
        const collarG = ctx.createLinearGradient(cNeck.x - wNeck * 1.2, cNeck.y - 4 * scale, cNeck.x + wNeck * 1.2, cNeck.y + 12 * scale);
        collarG.addColorStop(0, '#f3efe6');
        collarG.addColorStop(0.55, '#d6cfc2');
        collarG.addColorStop(1, '#9a9080');
        ctx.fillStyle = collarG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cNeck.x, cNeck.y + 4 * scale, halfW(16.2, 12.6), 7.8 * scale, 0, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Тёмная водолазка, золотая цепь и пряжка ремня (спереди)
        if (cosY > -0.15) {
          const shTop = proj(hSway * 0.3, hChestY - 4, 12);
          const shBot = proj(hSway * 0.18, hHipY + 8, 12);
          const sw = 8.2 * Math.max(0.25, cosY) * scale;
          ctx.fillStyle = '#14131c';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.rect(shTop.x - sw, shTop.y, sw * 2, shBot.y - shTop.y);
          ctx.fill();
          ctx.stroke();

          // Золотая цепь на груди
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.8 * scale;
          ctx.beginPath();
          ctx.moveTo(shTop.x - sw * 0.65, shTop.y + 2 * scale);
          ctx.quadraticCurveTo(shTop.x, shTop.y + 18 * scale, shTop.x + sw * 0.65, shTop.y + 2 * scale);
          ctx.stroke();

          // Золотая пряжка на поясе
          const buckle = proj(hSway * 0.2, hWaistY + 2, 13);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.roundRect(buckle.x - 4.8 * scale, buckle.y - 3.6 * scale, 9.6 * scale, 7.2 * scale, 1.5 * scale);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      };

      const drawHakariArm = (isRight) => {
        const side = isRight ? 1 : -1;
        const bob = Math.sin(time * 2.9 + (isRight ? 0 : _PI)) * 2.5;
        const sh = proj(side * 22.0 + hSway * 0.28, hChestY + 5, 0);
        const elb = proj(side * 27.0 + hSway * 0.22, hChestY + 29 + bob * 0.5, 8);
        const hand = proj(
          side * (isRight ? 20.5 : 23.0) + hSway * 0.2,
          hChestY + (isRight ? 16 : 24) + bob,
          isRight ? 26 : 20
        );

        drawSeg(sh, elb, 11.2, '#222634', 3.0);
        drawSeg(elb, hand, 10.0, '#1b1f2c', 2.8);

        // Изумрудно-золотая аура Джекпота вокруг кулаков!
        ctx.save();
        const pulse = 0.88 + 0.12 * Math.sin(time * 8.0 + side * 1.7);
        drawGlow(
          hand.x,
          hand.y,
          24 * scale * pulse,
          'rgba(220, 255, 232, 0.90)',
          'rgba(74, 222, 128, 0.52)',
          'rgba(20, 100, 50, 0)'
        );
        drawGlow(
          hand.x,
          hand.y,
          14 * scale * pulse,
          'rgba(254, 240, 138, 0.72)',
          'rgba(250, 204, 21, 0.34)',
          'rgba(120, 80, 10, 0)'
        );

        ctx.fillStyle = '#f5ddd0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 5.8 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Вращающееся изумрудно-золотое кольцо вокруг кулака
        ctx.translate(hand.x, hand.y);
        ctx.rotate(time * 5.0 * side);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1.7 * scale;
        ctx.beginPath();
        ctx.arc(0, 0, 10.2 * scale, 0, 2.2);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 0, 12.6 * scale, _PI, _PI + 1.9);
        ctx.stroke();
        ctx.restore();
      };

      const drawHakariHead = () => {
        const hc = proj(hSway * 0.34, hHeadY, 1.5);
        const hr = 14.3 * scale;
        ctx.save();

        ctx.fillStyle = '#f5ddd0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Глаза и дерзкая ухмылка (спереди)
        if (cosY > -0.05) {
          const fx = proj(hSway * 0.34, hHeadY, 14).x;
          const es = Math.max(0.25, cosY);
          for (const sgn of [-1, 1]) {
            const ex = fx + sgn * 4.6 * es * scale;
            const ey = hc.y - 0.8 * scale;
            ctx.fillStyle = '#1f181c';
            ctx.fillRect(ex - 1.7 * scale, ey - 1.1 * scale, 3.4 * scale, 2.2 * scale);
            ctx.fillStyle = '#8a68a8';
            ctx.fillRect(ex - 0.9 * scale, ey - 0.5 * scale, 1.8 * scale, 1.1 * scale);
          }
        }

        // Короткие светлые / золотисто-пепельные волосы с начёсом
        const hg = ctx.createRadialGradient(hc.x, hc.y - hr * 0.7, 2, hc.x, hc.y - hr * 0.2, hr * 1.5);
        hg.addColorStop(0, '#f6e7c2');
        hg.addColorStop(0.55, '#d6be86');
        hg.addColorStop(1, '#8c7446');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.02, hc.y - hr * 0.14);
        ctx.lineTo(hc.x - hr * 1.14, hc.y - hr * 0.78);
        ctx.lineTo(hc.x - hr * 0.62, hc.y - hr * 1.32);
        ctx.lineTo(hc.x, hc.y - hr * 1.44);
        ctx.lineTo(hc.x + hr * 0.62, hc.y - hr * 1.32);
        ctx.lineTo(hc.x + hr * 1.14, hc.y - hr * 0.78);
        ctx.lineTo(hc.x + hr * 1.02, hc.y - hr * 0.14);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.56, hc.x - hr * 1.02, hc.y - hr * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      const legLZ = proj(-11.0, hHipY, 0).z;
      const legRZ = proj(11.0, hHipY, 0).z;
      const armLZ = proj(-23, hChestY + 22, 16).z;
      const armRZ = proj(23, hChestY + 18, 22).z;

      drawHakariArm(armLZ > armRZ);
      drawHakariLeg(legLZ < legRZ ? -1 : 1);
      drawHakariLeg(legLZ < legRZ ? 1 : -1);
      drawHakariTorso();
      drawHakariHead();
      drawHakariArm(armLZ <= armRZ);

      // Переливающаяся изумрудно-золотая аура Джекпота с парящими фишками-искрами
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const ang = time * 2.1 + i * (_TAU / 6);
        const fx = cx + Math.cos(ang) * (36 + (i % 2) * 10) * scale;
        const fy = baseY - (54 + ((time * 28 + i * 26) % 135)) * scale;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(74, 222, 128, 0.85)' : 'rgba(250, 204, 21, 0.88)';
        ctx.strokeStyle = '#0d1a12';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 3.6 * scale, 2.2 * scale, ang, 0, _TAU);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // МОНОЛИТНАЯ 360°-МОДЕЛЬ ЮТЫ ОККОЦУ (yuta, 0 shadowBlur, без разрывов)
    // =========================================================================
    if (heroId === 'yuta') {
      const yBreath = Math.sin(time * 2.4) * 2.0;
      const ySway = Math.sin(time * 1.5) * 1.5;
      const yHipY = -66 + yBreath * 0.25;
      const yWaistY = -82 + yBreath * 0.45;
      const yChestY = -124 + yBreath * 0.9;
      const yHeadY = -160 + yBreath * 1.05;
      const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

      const drawYutaLeg = (side) => {
        const hip = proj(side * 10.5 + ySway * 0.1, yHipY - 6, 0);
        const knee = proj(side * 11.8 + ySway * 0.05, -34, 4);
        const ankle = proj(side * 12.2, -7, 4.5);
        const foot = proj(side * 12.4, -3.5, 5.5);
        const toe = proj(side * 12.8, -2.5, 16.0);

        drawSeg(hip, knee, 13.6, '#15141c', 3.2);
        drawSeg(knee, ankle, 11.8, '#101016', 3.0);
        drawSeg(foot, toe, 8.8, '#1e1c24', 2.6);
      };

      const drawYutaTorso = () => {
        ctx.save();
        const cNeck = proj(ySway * 0.34, yHeadY + 11, 0);
        const cChest = proj(ySway * 0.28, yChestY + 4, 0);
        const cWaist = proj(ySway * 0.20, yWaistY, 0);
        const cHip = proj(ySway * 0.14, yHipY + 14, 0);

        const wNeck = halfW(11.8, 10.0);
        const wChest = halfW(21.4, 13.6);
        const wWaist = halfW(17.6, 11.8);
        const wHip = halfW(20.6, 13.4);

        // Белая расстёгнутая куртка Магического техникума
        const jg = ctx.createLinearGradient(cChest.x - wChest, cNeck.y, cChest.x + wChest, cHip.y);
        jg.addColorStop(0, '#ffffff');
        jg.addColorStop(0.58, '#e2e8f0');
        jg.addColorStop(1, '#94a3b8');
        ctx.fillStyle = jg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.05;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck, cNeck.y);
        ctx.lineTo(cNeck.x + wNeck, cNeck.y);
        ctx.lineTo(cChest.x + wChest, cChest.y);
        ctx.lineTo(cWaist.x + wWaist, cWaist.y);
        ctx.lineTo(cHip.x + wHip, cHip.y);
        ctx.lineTo(cHip.x - wHip, cHip.y);
        ctx.lineTo(cWaist.x - wWaist, cWaist.y);
        ctx.lineTo(cChest.x - wChest, cChest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки белой свободной формы Токийского техникума и чёрные подвороты
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
        ctx.lineWidth = 1.3 * scale;
        for (const f of [-0.45, 0.45]) {
          ctx.beginPath();
          ctx.moveTo(cChest.x + wChest * f, cChest.y + 8 * scale);
          ctx.lineTo(cHip.x + wHip * f * 0.9, cHip.y - 3 * scale);
          ctx.stroke();
        }
        ctx.strokeStyle = '#14121d';
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        ctx.moveTo(cHip.x - wHip + 1 * scale, cHip.y - 1 * scale);
        ctx.lineTo(cHip.x + wHip - 1 * scale, cHip.y - 1 * scale);
        ctx.stroke();

        // Высокий белый воротник-стойка
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cNeck.x, cNeck.y + 1 * scale, wNeck * 1.05, 7.2 * scale, 0, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Тёмная нижняя рубашка в прорезе куртки и золотая пуговица (спереди)
        if (cosY > -0.15) {
          const shTop = proj(ySway * 0.3, yChestY - 6, 11.5);
          const shBot = proj(ySway * 0.16, yHipY + 12, 11.5);
          const sw = 5.4 * Math.max(0.22, cosY) * scale;
          ctx.fillStyle = '#181522';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.rect(shTop.x - sw, shTop.y, sw * 2, shBot.y - shTop.y);
          ctx.fill();
          ctx.stroke();

          const btn = proj(4.5, yChestY - 12, 11.5);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(btn.x, btn.y, 2.2 * scale, 0, _TAU);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      };

      const drawYutaArm = (isRight) => {
        const side = isRight ? 1 : -1;
        const bob = Math.sin(time * 2.4 + (isRight ? 0 : _PI)) * 2.4;
        const sh = proj(side * 20.5 + ySway * 0.28, yChestY + 5, 0);
        const elb = proj(side * 24.5 + ySway * 0.22, yChestY + 28 + bob * 0.5, 6);
        const hand = proj(
          side * (isRight ? 22.0 : 21.0) + ySway * 0.18,
          yChestY + (isRight ? 40 : 44) + bob,
          isRight ? 20 : 12
        );

        drawSeg(sh, elb, 10.6, '#f1f5f9', 3.0);
        drawSeg(elb, hand, 9.4, '#e2e8f0', 2.8);

        ctx.fillStyle = '#f6e1d5';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 4.8 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Проклятая катана в правой руке с бело-голубым / розово-сиреневым свечением
        if (isRight) {
          const tip = proj(34 + ySway * 0.2, yChestY - 46 + bob, 42);
          const ang = Math.atan2(tip.y - hand.y, tip.x - hand.x);
          const bLen = Math.max(66 * scale, Math.hypot(tip.x - hand.x, tip.y - hand.y));

          ctx.save();
          ctx.translate(hand.x, hand.y);
          ctx.rotate(ang);

          drawGlow(
            bLen * 0.52,
            0,
            28 * scale,
            'rgba(240, 249, 255, 0.52)',
            'rgba(244, 114, 182, 0.28)',
            'rgba(168, 85, 247, 0)'
          );

          // Рукоять-цука
          ctx.fillStyle = '#181520';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(-20 * scale, -3.0 * scale, 20 * scale, 6.0 * scale, 1.4 * scale);
          ctx.fill();
          ctx.stroke();

          // Гарда-цуба
          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(1 * scale, 0, 3.0 * scale, 7.6 * scale, 0, 0, _TAU);
          ctx.fill();
          ctx.stroke();

          // Клинок катаны
          const katG = ctx.createLinearGradient(0, 0, bLen, 0);
          katG.addColorStop(0, '#94a3b8');
          katG.addColorStop(0.4, '#e0f2fe');
          katG.addColorStop(0.8, '#ffffff');
          katG.addColorStop(1, '#fbcfe8');
          ctx.fillStyle = katG;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(2.5 * scale, -3.0 * scale);
          ctx.quadraticCurveTo(bLen * 0.55, -4.4 * scale, bLen - 6 * scale, -2.5 * scale);
          ctx.lineTo(bLen, -0.2 * scale);
          ctx.lineTo(bLen - 5 * scale, 2.4 * scale);
          ctx.quadraticCurveTo(bLen * 0.55, 1.8 * scale, 2.5 * scale, 2.6 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#f9a8d4';
          ctx.lineWidth = 1.4 * scale;
          ctx.beginPath();
          ctx.moveTo(5 * scale, -2.2 * scale);
          ctx.quadraticCurveTo(bLen * 0.56, -3.4 * scale, bLen - 2 * scale, -0.5 * scale);
          ctx.stroke();

          ctx.restore();
        }
      };

      const drawYutaHead = () => {
        const hc = proj(ySway * 0.34, yHeadY, 1.5);
        const hr = 14.0 * scale;
        ctx.save();

        ctx.fillStyle = '#f6e1d5';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Усталые тёмно-синие глаза Юты и характерные тёмные круги под глазами (спереди)
        if (cosY > -0.05) {
          const fx = proj(ySway * 0.34, yHeadY, 14).x;
          const es = Math.max(0.25, cosY);
          for (const sgn of [-1, 1]) {
            const ex = fx + sgn * 4.5 * es * scale;
            const ey = hc.y - 0.6 * scale;
            ctx.fillStyle = '#181826';
            ctx.fillRect(ex - 1.7 * scale, ey - 1.1 * scale, 3.4 * scale, 2.2 * scale);
            ctx.fillStyle = '#60a5fa';
            ctx.fillRect(ex - 0.8 * scale, ey - 0.4 * scale, 1.6 * scale, 1.0 * scale);
            // Тёмные круги под глазами
            ctx.strokeStyle = 'rgba(72, 62, 92, 0.52)';
            ctx.lineWidth = 1.1 * scale;
            ctx.beginPath();
            ctx.arc(ex, ey + 1.2 * scale, 2.2 * scale, 0.15, _PI - 0.15);
            ctx.stroke();
          }
        }

        // Растрёпанные чёрные волосы Юты
        const hg = ctx.createRadialGradient(hc.x, hc.y - hr * 0.65, 2, hc.x, hc.y - hr * 0.15, hr * 1.55);
        hg.addColorStop(0, '#2a2736');
        hg.addColorStop(0.55, '#14121c');
        hg.addColorStop(1, '#08070c');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.06, hc.y + hr * 0.08);
        ctx.lineTo(hc.x - hr * 1.24, hc.y - hr * 0.62);
        ctx.lineTo(hc.x - hr * 0.80, hc.y - hr * 1.26);
        ctx.lineTo(hc.x - hr * 0.20, hc.y - hr * 1.48);
        ctx.lineTo(hc.x + hr * 0.35, hc.y - hr * 1.38);
        ctx.lineTo(hc.x + hr * 0.92, hc.y - hr * 1.18);
        ctx.lineTo(hc.x + hr * 1.24, hc.y - hr * 0.56);
        ctx.lineTo(hc.x + hr * 1.04, hc.y + hr * 0.06);
        ctx.quadraticCurveTo(hc.x + hr * 0.25, hc.y - hr * 0.52, hc.x - hr * 0.18, hc.y - hr * 0.18);
        ctx.quadraticCurveTo(hc.x - hr * 0.62, hc.y - hr * 0.52, hc.x - hr * 1.06, hc.y + hr * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      };

      // Маленькая парящая Рика за левым плечом Юты!
      const rikaPos = proj(-34 + ySway * 0.4, yHeadY - 14 + Math.sin(time * 3.1) * 5.0, -18);
      const drawMiniRika3d = () => {
        ctx.save();
        ctx.translate(rikaPos.x, rikaPos.y);
        drawGlow(0, 0, 28 * scale, 'rgba(255, 240, 250, 0.72)', 'rgba(244, 114, 182, 0.38)', 'rgba(126, 34, 206, 0)');

        // Призрачный шлейф-тело Рики вниз
        const rTail = ctx.createLinearGradient(0, -8 * scale, 0, 32 * scale);
        rTail.addColorStop(0, 'rgba(233, 213, 255, 0.78)');
        rTail.addColorStop(0.6, 'rgba(168, 85, 247, 0.42)');
        rTail.addColorStop(1, 'rgba(88, 28, 135, 0)');
        ctx.fillStyle = rTail;
        ctx.beginPath();
        ctx.moveTo(-11 * scale, 2 * scale);
        ctx.quadraticCurveTo(-14 * scale, 18 * scale, -4 * scale + Math.sin(time * 4.5) * 4, 34 * scale);
        ctx.quadraticCurveTo(10 * scale, 20 * scale, 11 * scale, 2 * scale);
        ctx.closePath();
        ctx.fill();

        // Когтистые ручки по бокам
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.78)';
        ctx.lineWidth = 2.6 * scale;
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 9 * scale, 4 * scale);
          ctx.quadraticCurveTo(side * 17 * scale, 10 * scale, side * 14 * scale, 18 * scale);
          ctx.stroke();
        }

        // Фарфоровая белая маска-голова с одним светящимся глазом
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11.5 * scale, 13.0 * scale, 0, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Один светящийся розово-белый глаз
        drawGlow(0, -1 * scale, 7 * scale, 'rgba(255, 255, 255, 0.92)', 'rgba(244, 114, 182, 0.62)', 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = '#180a22';
        ctx.beginPath();
        ctx.ellipse(0, -1 * scale, 3.6 * scale, 2.8 * scale, 0, 0, _TAU);
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.arc(0, -1 * scale, 1.7 * scale, 0, _TAU);
        ctx.fill();

        ctx.restore();
      };

      const legLZ = proj(-10.5, yHipY, 0).z;
      const legRZ = proj(10.5, yHipY, 0).z;
      const armLZ = proj(-22, yChestY + 24, 12).z;
      const armRZ = proj(22, yChestY + 24, 20).z;

      if (rikaPos.z < 0) drawMiniRika3d();
      drawYutaArm(armLZ > armRZ);
      drawYutaLeg(legLZ < legRZ ? -1 : 1);
      drawYutaLeg(legLZ < legRZ ? 1 : -1);
      drawYutaTorso();
      drawYutaHead();
      drawYutaArm(armLZ <= armRZ);
      if (rikaPos.z >= 0) drawMiniRika3d();
      return;
    }

    // =========================================================================
    // МОНОЛИТНАЯ 360°-МОДЕЛЬ СУГУРУ ГЕТО (geto, 0 shadowBlur, без разрывов)
    // =========================================================================
    if (heroId === 'geto') {
      const gBreath = Math.sin(time * 2.2) * 2.0;
      const gSway = Math.sin(time * 1.4) * 1.5;
      const gHipY = -66 + gBreath * 0.25;
      const gWaistY = -82 + gBreath * 0.45;
      const gChestY = -126 + gBreath * 0.9;
      const gHeadY = -163 + gBreath * 1.05;
      const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

      const drawGetoLeg = (side) => {
        const hip = proj(side * 11.2 + gSway * 0.1, gHipY - 6, 0);
        const knee = proj(side * 12.8 + gSway * 0.05, -34, 3);
        const ankle = proj(side * 13.4, -7, 4);
        const foot = proj(side * 13.6, -3.5, 5);
        const toe = proj(side * 14.0, -2.5, 16.0);

        // Широкие тёмные буддийские шаровары и таби
        drawSeg(hip, knee, 16.5, '#191424', 3.4);
        drawSeg(knee, ankle, 13.5, '#130f1c', 3.2);
        drawSeg(foot, toe, 8.6, '#ece8e0', 2.6);
      };

      const drawGetoTorso = () => {
        ctx.save();
        const cNeck = proj(gSway * 0.34, gHeadY + 12, 0);
        const cChest = proj(gSway * 0.28, gChestY + 4, 0);
        const cWaist = proj(gSway * 0.20, gWaistY, 0);
        const cHip = proj(gSway * 0.14, gHipY + 26, 0);

        const wNeck = halfW(12.2, 10.4);
        const wChest = halfW(23.2, 14.4);
        const wWaist = halfW(19.5, 12.6);
        const wHip = halfW(25.0, 15.8);

        // Тёмная роба монаха
        const rg = ctx.createLinearGradient(cChest.x - wChest, cNeck.y, cChest.x + wChest, cHip.y);
        rg.addColorStop(0, '#2c243d');
        rg.addColorStop(0.55, '#1b1526');
        rg.addColorStop(1, '#0e0a16');
        ctx.fillStyle = rg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck, cNeck.y);
        ctx.lineTo(cNeck.x + wNeck, cNeck.y);
        ctx.lineTo(cChest.x + wChest, cChest.y);
        ctx.lineTo(cWaist.x + wWaist, cWaist.y);
        ctx.lineTo(cHip.x + wHip, cHip.y);
        ctx.lineTo(cHip.x - wHip, cHip.y);
        ctx.lineTo(cWaist.x - wWaist, cWaist.y);
        ctx.lineTo(cChest.x - wChest, cChest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Тёмно-золотой буддийский халат-кэса поверх робы (диагональная драпировка)
        const kg = ctx.createLinearGradient(cChest.x - wChest, cNeck.y, cChest.x + wChest, cHip.y);
        kg.addColorStop(0, '#e5b94c');
        kg.addColorStop(0.52, '#b88424');
        kg.addColorStop(1, '#6b470c');
        ctx.fillStyle = kg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck * 0.9, cNeck.y + 2 * scale);
        ctx.lineTo(cChest.x + wChest * 0.55, cChest.y + 18 * scale);
        ctx.lineTo(cWaist.x + wWaist * 0.92, cWaist.y + 8 * scale);
        ctx.lineTo(cHip.x + wHip * 0.82, cHip.y - 4 * scale);
        ctx.lineTo(cHip.x - wHip * 0.85, cHip.y - 8 * scale);
        ctx.lineTo(cWaist.x - wWaist * 0.95, cWaist.y);
        ctx.lineTo(cChest.x - wChest * 0.92, cChest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Золотая окантовка, складки ткани и пояс кэсы
        ctx.strokeStyle = 'rgba(82, 48, 8, 0.42)';
        ctx.lineWidth = 1.3 * scale;
        for (const f of [-0.45, -0.05, 0.38]) {
          ctx.beginPath();
          ctx.moveTo(cChest.x + wChest * f, cChest.y + 10 * scale);
          ctx.lineTo(cHip.x + wHip * f * 0.85, cHip.y - 8 * scale);
          ctx.stroke();
        }
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.0 * scale;
        ctx.beginPath();
        ctx.moveTo(cNeck.x - wNeck * 0.7, cNeck.y + 5 * scale);
        ctx.lineTo(cWaist.x + wWaist * 0.85, cWaist.y + 6 * scale);
        ctx.stroke();

        ctx.restore();
      };

      const drawGetoArm = (isRight) => {
        const side = isRight ? 1 : -1;
        const bob = Math.sin(time * 2.2 + (isRight ? 0 : _PI)) * 2.5;
        const sh = proj(side * 22.0 + gSway * 0.28, gChestY + 5, 0);
        const elb = proj(side * 27.5 + gSway * 0.22, gChestY + 30 + bob * 0.5, 6);
        const hand = proj(
          side * (isRight ? 25.0 : 26.0) + gSway * 0.2,
          gChestY + (isRight ? 40 : 20) + bob,
          isRight ? 18 : 22
        );

        // Широкий тёмный рукав
        drawSeg(sh, elb, 14.5, '#1e182c', 3.2);
        drawSeg(elb, hand, 11.8, '#171222', 2.8);

        ctx.fillStyle = '#f4ded2';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 4.9 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        if (!isRight) {
          // Парящая фиолетовая сфера проклятия над левой ладонью!
          const orbX = hand.x - 2 * scale;
          const orbY = hand.y - 18 * scale + Math.sin(time * 3.6) * 3.2;
          drawGlow(orbX, orbY, 22 * scale, 'rgba(233, 213, 255, 0.85)', 'rgba(147, 51, 234, 0.52)', 'rgba(40, 10, 72, 0)');
          ctx.save();
          ctx.translate(orbX, orbY);
          ctx.rotate(time * 3.8);
          ctx.strokeStyle = 'rgba(216, 180, 254, 0.78)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, 9.8 * scale, 0, 2.4);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#2e1065';
          ctx.strokeStyle = '#d8b4fe';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(orbX, orbY, 6.2 * scale, 0, _TAU);
          ctx.fill();
          ctx.stroke();
        } else {
          // Трёхсекционное облако (красно-деревянный трёхзвенный посох с золотыми кольцами) в правой руке!
          const pTop = proj(30 + gSway * 0.2, gChestY - 12 + bob, 24);
          const pBot = proj(22 + gSway * 0.2, gChestY + 86 + bob, 14);
          const ang = Math.atan2(pBot.y - pTop.y, pBot.x - pTop.x);
          const totalLen = Math.max(82 * scale, Math.hypot(pBot.x - pTop.x, pBot.y - pTop.y));
          const seg = totalLen / 3;

          ctx.save();
          ctx.translate(hand.x, hand.y);
          ctx.rotate(ang);

          drawGlow(0, 0, 26 * scale, 'rgba(216, 180, 254, 0.42)', 'rgba(147, 51, 234, 0.20)', 'rgba(30, 8, 52, 0)');

          const drawCloudSeg = (x0, y0, x1, y1) => {
            ctx.lineCap = 'round';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 8.4 * scale;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
            ctx.strokeStyle = '#9e262e';
            ctx.lineWidth = 5.0 * scale;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          };
          const drawRing = (rx, ry) => {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(rx, ry, 3.4 * scale, 0, _TAU);
            ctx.fill();
            ctx.stroke();
          };

          // Среднее, верхнее и нижнее звенья под лёгким углом
          drawCloudSeg(-seg * 0.5, 0, seg * 0.5, 0);
          drawCloudSeg(-seg * 0.5 - 2 * scale, 0, -seg * 1.45, 7 * scale);
          drawCloudSeg(seg * 0.5 + 2 * scale, 0, seg * 1.45, -7 * scale);
          drawRing(-seg * 0.5, 0);
          drawRing(seg * 0.5, 0);
          drawRing(-seg * 1.45, 7 * scale);
          drawRing(seg * 1.45, -7 * scale);
          ctx.restore();
        }
      };

      const drawGetoHead = () => {
        const hc = proj(gSway * 0.34, gHeadY, 1.5);
        const hr = 14.2 * scale;
        const bunPos = proj(gSway * 0.34, gHeadY - 4, -18);
        const drawBun = () => {
          ctx.fillStyle = '#0e0c14';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.ellipse(bunPos.x, bunPos.y, 7.6 * scale, 9.2 * scale, 0, 0, _TAU);
          ctx.fill();
          ctx.stroke();
        };

        ctx.save();
        if (bunPos.z < hc.z) drawBun();

        ctx.fillStyle = '#f4ded2';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Узкие прищуренные глаза, спокойная улыбка и серьги-тоннели Гето (спереди)
        if (cosY > -0.05) {
          const fx = proj(gSway * 0.34, gHeadY, 14).x;
          const es = Math.max(0.25, cosY);
          ctx.strokeStyle = '#181420';
          ctx.lineWidth = 1.8 * scale;
          for (const sgn of [-1, 1]) {
            const ex = fx + sgn * 4.8 * es * scale;
            const ey = hc.y - 0.6 * scale;
            ctx.beginPath();
            ctx.moveTo(ex - 2.4 * scale, ey);
            ctx.lineTo(ex + 2.4 * scale, ey - 0.5 * scale);
            ctx.stroke();
          }
          // Фирменные чёрные серьги-тоннели на мочках ушей
          for (const sgn of [-1, 1]) {
            const earPt = proj(sgn * 13.5 + gSway * 0.34, gHeadY + 5, 1);
            ctx.fillStyle = '#0c0a12';
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(earPt.x, earPt.y, 2.7 * scale, 0, _TAU);
            ctx.fill();
            ctx.stroke();
          }
        }

        // Гладкие чёрные волосы + длинная прядь чёлки спереди
        const hg = ctx.createRadialGradient(hc.x, hc.y - hr * 0.7, 2, hc.x, hc.y - hr * 0.2, hr * 1.45);
        hg.addColorStop(0, '#2c2838');
        hg.addColorStop(0.6, '#13111a');
        hg.addColorStop(1, '#08070c');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y - 1 * scale, hr * 1.04, _PI * 1.02, _TAU - 0.02);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.45, hc.x - hr * 1.04, hc.y - 1 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (cosY > -0.1) {
          const fx = proj(gSway * 0.34, gHeadY - 4, 14.5).x;
          ctx.strokeStyle = '#0c0a12';
          ctx.lineWidth = 3.2 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(fx - 1 * scale, hc.y - hr * 0.85);
          ctx.quadraticCurveTo(fx + 3 * scale, hc.y - hr * 0.1, fx + 1 * scale, hc.y + hr * 0.35);
          ctx.stroke();
        }

        if (bunPos.z >= hc.z) drawBun();
        ctx.restore();
      };

      const legLZ = proj(-11.2, gHipY, 0).z;
      const legRZ = proj(11.2, gHipY, 0).z;
      const armLZ = proj(-26, gChestY + 20, 22).z;
      const armRZ = proj(25, gChestY + 40, 18).z;

      drawGetoArm(armLZ > armRZ);
      drawGetoLeg(legLZ < legRZ ? -1 : 1);
      drawGetoLeg(legLZ < legRZ ? 1 : -1);
      drawGetoTorso();
      drawGetoHead();
      drawGetoArm(armLZ <= armRZ);
      return;
    }

    const breath = Math.sin(time * (isMaho ? 1.9 : 2.3)) * (isMaho ? 2.6 : 2.1);
    const sway = Math.sin(time * 1.45) * 1.9;
    const hipY = (isMaho ? -68 : -66) + breath * 0.25;
    const chestY = (isMaho ? -128 : -125) + breath;
    const headY = (isMaho ? -168 : -164) + breath * 1.1;

    // 1. Ноги
    const drawJjkLeg = (side) => {
      const hip = proj(side * (isMaho ? 14 : 11), hipY, 0);
      const knee = proj(side * (isMaho ? 16 : 12), -34, 4);
      const foot = proj(side * (isMaho ? 17 : 13), -4, 6);
      const toe = proj(side * (isMaho ? 17 : 13), -2, 16);

      if (isGojo) {
        drawSeg(hip, knee, 12, '#151c2e', 3.4);
        drawSeg(knee, foot, 10.5, '#111626', 3.2);
        drawSeg(foot, toe, 8.5, '#0b0e16', 2.8);
      } else if (isSukuna) {
        // Широкие тёмные хакама
        drawSeg(hip, knee, 15.5, '#19141d', 3.4);
        drawSeg(knee, foot, 13.0, '#141018', 3.2);
        drawSeg(foot, toe, 7.5, '#2b242c', 2.6);
      } else {
        // Массивные костяно-белые ноги Махораги с тёмно-золотыми обмотками на голенях
        drawSeg(hip, knee, 16.5, '#e2dcd0', 3.6);
        drawSeg(knee, foot, 13.8, '#d4cdc0', 3.4);
        const wrapA = proj(side * 16.5, -22, 5);
        const wrapB = proj(side * 17, -7, 6);
        drawSeg(wrapA, wrapB, 14.2, '#1b1820', 2.6);
        ctx.strokeStyle = '#d9ae3c';
        ctx.lineWidth = 2.0 * scale;
        ctx.beginPath();
        ctx.moveTo(wrapA.x - 6 * scale, wrapA.y);
        ctx.lineTo(wrapA.x + 6 * scale, wrapA.y);
        ctx.stroke();
        drawSeg(foot, toe, 10.5, '#cfc7b8', 2.8);
      }
    };

    // 2. Торс и одежда
    const drawJjkTorso = () => {
      ctx.save();
      const sL = proj(-20 * (isMaho ? 1.24 : 1.0) + sway * 0.3, chestY, 0);
      const sR = proj(20 * (isMaho ? 1.24 : 1.0) + sway * 0.3, chestY, 0);
      const wL = proj(-14 * (isMaho ? 1.15 : 1.0) + sway * 0.2, hipY, 0);
      const wR = proj(14 * (isMaho ? 1.15 : 1.0) + sway * 0.2, hipY, 0);
      const neck = proj(sway * 0.35, chestY - 12, 0);

      if (isGojo) {
        // Тёмно-синий китель с высоким воротником и фалдами
        const g = ctx.createLinearGradient(cx - 24 * scale, baseY + chestY * scale, cx + 24 * scale, baseY + hipY * scale);
        g.addColorStop(0, '#232f4d');
        g.addColorStop(0.55, '#141b2e');
        g.addColorStop(1, '#0b0e18');
        ctx.fillStyle = g;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sL.x, sL.y);
        ctx.lineTo(sR.x, sR.y);
        ctx.lineTo(wR.x + 3 * scale, wR.y + 10 * scale);
        ctx.lineTo(wL.x - 3 * scale, wL.y + 10 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Высокий воротник-стойка
        ctx.fillStyle = '#101524';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(neck.x, neck.y + 2 * scale, 12.5 * scale, 7.5 * scale, 0, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Золотая пуговица, складки формы и застёжка на груди Годжо (при виде спереди)
        ctx.strokeStyle = 'rgba(8, 12, 26, 0.45)';
        ctx.lineWidth = 1.3 * scale;
        ctx.beginPath();
        ctx.moveTo(sL.x + 6 * scale, sL.y + 8 * scale);
        ctx.lineTo(wL.x + 4 * scale, wL.y + 4 * scale);
        ctx.moveTo(sR.x - 6 * scale, sR.y + 8 * scale);
        ctx.lineTo(wR.x - 4 * scale, wR.y + 4 * scale);
        ctx.stroke();

        if (cosY > -0.15) {
          const btn = proj(3, chestY + 2, 12);
          const seamBot = proj(2, hipY + 4, 11);
          ctx.strokeStyle = 'rgba(130, 165, 220, 0.38)';
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.moveTo(btn.x, btn.y);
          ctx.lineTo(seamBot.x, seamBot.y);
          ctx.stroke();

          ctx.fillStyle = '#e8c468';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(btn.x, btn.y, 2.4 * scale, 0, _TAU);
          ctx.fill();
          ctx.stroke();
        }
      } else if (isSukuna) {
        // Детализированное белое кимоно Сукуны с багровой подкладкой, складками ткани и чёрным поясом-оби
        const hemL = proj(-21 + sway * 0.4, hipY + 34, -4);
        const hemR = proj(21 + sway * 0.4, hipY + 34, -4);
        const kg = ctx.createLinearGradient(cx - 26 * scale, baseY + chestY * scale, cx + 26 * scale, baseY + (hipY + 34) * scale);
        kg.addColorStop(0, '#faf5ea');
        kg.addColorStop(0.6, '#e2d8c5');
        kg.addColorStop(1, '#b8ab95');
        ctx.fillStyle = kg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sL.x, sL.y);
        ctx.lineTo(sR.x, sR.y);
        ctx.lineTo(wR.x, wR.y);
        ctx.lineTo(hemR.x, hemR.y);
        ctx.lineTo(hemL.x, hemL.y);
        ctx.lineTo(wL.x, wL.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Складки ткани кимоно
        ctx.strokeStyle = 'rgba(62, 50, 40, 0.34)';
        ctx.lineWidth = 1.35 * scale;
        for (const f of [0.25, 0.5, 0.75]) {
          ctx.beginPath();
          ctx.moveTo(wL.x + (wR.x - wL.x) * f, wL.y + 4 * scale);
          ctx.lineTo(hemL.x + (hemR.x - hemL.x) * f, hemL.y - 3 * scale);
          ctx.stroke();
        }

        // Багровая подкладка по нижнему краю кимоно
        ctx.strokeStyle = '#9e162a';
        ctx.lineWidth = 3.2 * scale;
        ctx.beginPath();
        ctx.moveTo(hemL.x + 2, hemL.y);
        ctx.lineTo(hemR.x - 2, hemR.y);
        ctx.stroke();

        // Багровый V-воротник, запах кимоно и чёрные татуировки на груди/шее спереди
        if (cosY > -0.2) {
          const vTopL = proj(-9, chestY - 6, 11);
          const vTopR = proj(9, chestY - 6, 11);
          const vMid = proj(0, chestY + 20, 12);
          ctx.fillStyle = '#ebd0c2';
          ctx.beginPath();
          ctx.moveTo(vTopL.x, vTopL.y);
          ctx.lineTo(vTopR.x, vTopR.y);
          ctx.lineTo(vMid.x, vMid.y);
          ctx.closePath();
          ctx.fill();

          // Симметричные проклятые татуировки на шее и груди Сукуны
          ctx.strokeStyle = '#120d14';
          ctx.lineWidth = 1.6 * scale;
          const es = Math.max(0.25, cosY);
          ctx.beginPath();
          ctx.moveTo(vMid.x - 5.5 * es * scale, vTopL.y + 5 * scale);
          ctx.lineTo(vMid.x + 5.5 * es * scale, vTopL.y + 5 * scale);
          ctx.moveTo(vMid.x - 3.8 * es * scale, vTopL.y + 10 * scale);
          ctx.lineTo(vMid.x + 3.8 * es * scale, vTopL.y + 10 * scale);
          ctx.stroke();

          ctx.strokeStyle = '#9e162a';
          ctx.lineWidth = 4.2 * scale;
          ctx.beginPath();
          ctx.moveTo(vTopL.x, vTopL.y);
          ctx.lineTo(vMid.x, vMid.y);
          ctx.lineTo(vTopR.x, vTopR.y);
          ctx.stroke();
        }

        // Чёрный пояс-оби на талии
        const obiL = proj(-16, hipY + 2, 0);
        const obiR = proj(16, hipY + 2, 0);
        ctx.strokeStyle = '#120e16';
        ctx.lineWidth = 11.5 * scale;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(obiL.x, obiL.y);
        ctx.lineTo(obiR.x, obiR.y);
        ctx.stroke();
        ctx.strokeStyle = '#9e162a';
        ctx.lineWidth = 2.0 * scale;
        ctx.beginPath();
        ctx.moveTo(obiL.x, obiL.y);
        ctx.lineTo(obiR.x, obiR.y);
        ctx.stroke();
      } else {
        // Массивный бело-костяной мускулистый торс Махораги + чёрно-золотая боевая юбка-повязка
        const mg = ctx.createLinearGradient(cx - 28 * scale, baseY + chestY * scale, cx + 28 * scale, baseY + hipY * scale);
        mg.addColorStop(0, '#f5f2ea');
        mg.addColorStop(0.55, '#ddd6c8');
        mg.addColorStop(1, '#a49b8a');
        ctx.fillStyle = mg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sL.x, sL.y);
        ctx.lineTo(sR.x, sR.y);
        ctx.lineTo(wR.x, wR.y);
        ctx.lineTo(wL.x, wL.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Рельеф грудных мышц и пресса спереди
        if (cosY > -0.15) {
          const pL = proj(-10, chestY + 14, 13);
          const pM = proj(0, chestY + 16, 14);
          const pR = proj(10, chestY + 14, 13);
          const abB = proj(0, hipY - 4, 12);
          ctx.strokeStyle = 'rgba(42, 36, 32, 0.5)';
          ctx.lineWidth = 1.6 * scale;
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.quadraticCurveTo(pM.x, pM.y + 4 * scale, pR.x, pR.y);
          ctx.moveTo(pM.x, pM.y);
          ctx.lineTo(abB.x, abB.y);
          ctx.stroke();
        }

        // Чёрно-золотая боевая повязка на поясе
        const clothL = proj(-18 + sway * 0.35, hipY + 38, 2);
        const clothR = proj(18 + sway * 0.35, hipY + 38, 2);
        const clothM = proj(sway * 0.4, hipY + 46, 4);
        ctx.fillStyle = '#18151d';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(wL.x - 2 * scale, wL.y - 4 * scale);
        ctx.lineTo(wR.x + 2 * scale, wR.y - 4 * scale);
        ctx.lineTo(clothR.x, clothR.y);
        ctx.lineTo(clothM.x, clothM.y);
        ctx.lineTo(clothL.x, clothL.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Золотой пояс и кайма
        ctx.strokeStyle = '#d9ae3c';
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        ctx.moveTo(wL.x - 2 * scale, wL.y - 2 * scale);
        ctx.lineTo(wR.x + 2 * scale, wR.y - 2 * scale);
        ctx.moveTo(clothL.x + 2, clothL.y - 1);
        ctx.lineTo(clothM.x, clothM.y - 2);
        ctx.lineTo(clothR.x - 2, clothR.y - 1);
        ctx.stroke();
      }
      ctx.restore();
    };

    // 3. Руки + оружие / парящие сферы
    const drawJjkArm = (isRight) => {
      const side = isRight ? 1 : -1;
      const bob = Math.sin(time * 2.4 + (isRight ? 0 : _PI)) * 3.0;
      const sh = proj(side * (isMaho ? 26 : 21) + sway * 0.3, chestY + 4, 0);
      const elb = proj(side * (isMaho ? 31 : 25) + sway * 0.25, chestY + 28 + bob * 0.5, isGojo ? 8 : 6);
      const hand = proj(
        side * (isMaho ? 30 : isGojo ? 28 : 24) + sway * 0.2,
        isGojo ? chestY + 14 + bob : chestY + 46 + bob,
        isGojo ? 22 : isSukuna ? 16 : 18
      );

      if (isGojo) {
        drawSeg(sh, elb, 9.6, '#182138', 3.0);
        drawSeg(elb, hand, 8.6, '#141b2e', 2.8);
        ctx.fillStyle = '#f2ded4';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 4.8 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Парящий Синий (над левой ладонью) и Красный (над правой ладонью)!
        const orbY = hand.y - 17 * scale + Math.sin(time * 3.8 + (isRight ? 1.8 : 0)) * 3.2;
        const orbX = hand.x + side * 2 * scale;
        if (!isRight) {
          drawGlow(orbX, orbY, 22 * scale, 'rgba(215, 250, 255, 0.92)', 'rgba(60, 195, 255, 0.56)', 'rgba(20, 90, 220, 0)');
          ctx.save();
          ctx.translate(orbX, orbY);
          ctx.rotate(time * 4.5);
          ctx.strokeStyle = 'rgba(180, 244, 255, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, 9.5 * scale, 0, 2.2);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#e8fcff';
          ctx.beginPath();
          ctx.arc(orbX, orbY, 5.2 * scale, 0, _TAU);
          ctx.fill();
        } else {
          drawGlow(orbX, orbY, 22 * scale, 'rgba(255, 228, 234, 0.92)', 'rgba(255, 42, 74, 0.56)', 'rgba(160, 12, 34, 0)');
          ctx.strokeStyle = 'rgba(255, 160, 180, 0.8)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(orbX, orbY, (8.5 + Math.sin(time * 7) * 1.2) * scale, 0, _TAU);
          ctx.stroke();
          ctx.fillStyle = '#fff0f3';
          ctx.beginPath();
          ctx.arc(orbX, orbY, 5.2 * scale, 0, _TAU);
          ctx.fill();
        }
      } else if (isSukuna) {
        // Широкий белый рукав кимоно + обнажённое предплечье с чёрными тату-полосами
        drawSeg(sh, elb, 13.5, '#ede6d8', 3.2);
        drawSeg(elb, hand, 7.6, '#ebd0c2', 2.6);

        // Две чёрные проклятые тату-полосы на предплечье
        const ang = Math.atan2(hand.y - elb.y, hand.x - elb.x);
        const nx = -Math.sin(ang);
        const ny = Math.cos(ang);
        ctx.strokeStyle = '#120d14';
        ctx.lineWidth = 2.4 * scale;
        for (const f of [0.36, 0.68]) {
          const tx = elb.x + (hand.x - elb.x) * f;
          const ty = elb.y + (hand.y - elb.y) * f;
          ctx.beginPath();
          ctx.moveTo(tx - nx * 4.0 * scale, ty - ny * 4.0 * scale);
          ctx.lineTo(tx + nx * 4.0 * scale, ty + ny * 4.0 * scale);
          ctx.stroke();
        }

        // Кисть + багровые проклятые искры
        ctx.fillStyle = '#ebd0c2';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(hand.x, hand.y, 4.6 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        drawGlow(hand.x, hand.y, 16 * scale, 'rgba(255, 58, 86, 0.45)', 'rgba(180, 14, 38, 0.18)', 'rgba(60, 4, 14, 0)');
      } else {
        // Массивные костяно-белые руки Махораги; на правой — Меч Истребления!
        drawSeg(sh, elb, 13.8, '#e6e0d4', 3.4);
        drawSeg(elb, hand, 11.8, '#dbd4c6', 3.2);

        if (isRight) {
          // Сросшийся с правым предплечьем золотой Меч Истребления
          const bladeTip = proj(35 + sway * 0.2, chestY + 96 + bob, 42);
          const ang = Math.atan2(bladeTip.y - hand.y, bladeTip.x - hand.x);
          const bLen = Math.max(38 * scale, Math.hypot(bladeTip.x - hand.x, bladeTip.y - hand.y));

          ctx.save();
          ctx.translate(hand.x, hand.y);
          ctx.rotate(ang);

          drawGlow(bLen * 0.5, 0, 24 * scale, 'rgba(134, 239, 172, 0.34)', 'rgba(230, 184, 58, 0.18)', 'rgba(180, 120, 20, 0)');

          // Наруч-крепление
          ctx.fillStyle = '#1a171f';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(-8 * scale, -6 * scale, 13 * scale, 12 * scale, 3 * scale);
          ctx.fill();
          ctx.stroke();

          // Золотой клинок
          const bg = ctx.createLinearGradient(0, -7 * scale, bLen, 7 * scale);
          bg.addColorStop(0, '#a67b1c');
          bg.addColorStop(0.4, '#f2cc59');
          bg.addColorStop(0.75, '#fff0ad');
          bg.addColorStop(1, '#c9982a');
          ctx.fillStyle = bg;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(3 * scale, -5.5 * scale);
          ctx.lineTo(14 * scale, -7.8 * scale);
          ctx.lineTo(bLen * 0.78, -5.2 * scale);
          ctx.lineTo(bLen, 0);
          ctx.lineTo(bLen * 0.78, 5.2 * scale);
          ctx.lineTo(14 * scale, 7.8 * scale);
          ctx.lineTo(3 * scale, 5.5 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Изумрудно-золотой рунный дол
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 2.4 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(8 * scale, 0);
          ctx.lineTo(bLen * 0.82, 0);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = '#e8e2d6';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(hand.x, hand.y, 6.4 * scale, 0, _TAU);
          ctx.fill();
          ctx.stroke();
        }
      }
    };

    // 4. Голова, волосы, повязка / 4 глаза / 4 крыла
    const drawJjkHead = () => {
      const hc = proj(sway * 0.35, headY, 2);
      const hr = (isMaho ? 15.5 : 14.5) * scale;

      ctx.save();
      if (isGojo) {
        // Лицо
        ctx.fillStyle = '#f4e2d8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Чёрная повязка на глазах (оборачивается вокруг головы в 360°)
        ctx.fillStyle = '#090b10';
        ctx.strokeStyle = '#252c40';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(hc.x - hr * 1.03, hc.y - hr * 0.42, hr * 2.06, hr * 0.62, 3 * scale);
        ctx.fill();
        ctx.stroke();

        // Лёгкий голубой отблеск Шести Глаз спереди
        if (cosY > 0.15) {
          const faceX = proj(sway * 0.35, headY - 2, 14).x;
          const eyeSpread = 5.2 * cosY * scale;
          for (const sgn of [-1, 1]) {
            drawGlow(faceX + sgn * eyeSpread, hc.y - 1.5 * scale, 6.5 * scale, 'rgba(180, 245, 255, 0.7)', 'rgba(76, 201, 255, 0.25)', 'rgba(76, 201, 255, 0)');
          }
        }

        // Многослойные объёмные взъерошенные белоснежные пряди волос Годжо
        const hg = ctx.createRadialGradient(hc.x, hc.y - hr * 0.9, 2, hc.x, hc.y - hr * 0.4, hr * 1.75);
        hg.addColorStop(0, '#ffffff');
        hg.addColorStop(0.55, '#eef6ff');
        hg.addColorStop(1, '#9ab8d8');
        ctx.fillStyle = hg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.05, hc.y - hr * 0.25);
        ctx.lineTo(hc.x - hr * 1.42, hc.y - hr * 0.88);
        ctx.lineTo(hc.x - hr * 0.84, hc.y - hr * 0.94);
        ctx.lineTo(hc.x - hr * 0.96, hc.y - hr * 1.60);
        ctx.lineTo(hc.x - hr * 0.34, hc.y - hr * 1.24);
        ctx.lineTo(hc.x + hr * 0.05, hc.y - hr * 1.78);
        ctx.lineTo(hc.x + hr * 0.44, hc.y - hr * 1.24);
        ctx.lineTo(hc.x + hr * 1.00, hc.y - hr * 1.56);
        ctx.lineTo(hc.x + hr * 0.86, hc.y - hr * 0.90);
        ctx.lineTo(hc.x + hr * 1.40, hc.y - hr * 0.80);
        ctx.lineTo(hc.x + hr * 1.04, hc.y - hr * 0.25);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.58, hc.x - hr * 1.05, hc.y - hr * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Внутренние линии объёмных локонов волос
        ctx.strokeStyle = 'rgba(130, 165, 208, 0.55)';
        ctx.lineWidth = 1.15 * scale;
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 0.55, hc.y - hr * 0.55);
        ctx.quadraticCurveTo(hc.x - hr * 0.65, hc.y - hr * 1.05, hc.x - hr * 0.82, hc.y - hr * 1.38);
        ctx.moveTo(hc.x + hr * 0.05, hc.y - hr * 0.62);
        ctx.quadraticCurveTo(hc.x + hr * 0.14, hc.y - hr * 1.15, hc.x + hr * 0.05, hc.y - hr * 1.58);
        ctx.moveTo(hc.x + hr * 0.55, hc.y - hr * 0.55);
        ctx.quadraticCurveTo(hc.x + hr * 0.68, hc.y - hr * 1.05, hc.x + hr * 0.85, hc.y - hr * 1.36);
        ctx.stroke();
      } else if (isSukuna) {
        // Лицо Сукуны
        ctx.fillStyle = '#f2dcd0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, hr, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // 4 алых глаза и чёрные татуировки на лице (видны спереди)
        if (cosY > -0.05) {
          const fx = proj(sway * 0.35, headY, 14).x;
          const es = Math.max(0.25, cosY);
          // Чёрные тату-полосы на лбу и переносице
          ctx.strokeStyle = '#120d14';
          ctx.lineWidth = 1.8 * scale;
          ctx.beginPath();
          ctx.moveTo(fx - 7 * es * scale, hc.y - 6.5 * scale);
          ctx.lineTo(fx - 3 * es * scale, hc.y - 5.2 * scale);
          ctx.moveTo(fx + 7 * es * scale, hc.y - 6.5 * scale);
          ctx.lineTo(fx + 3 * es * scale, hc.y - 5.2 * scale);
          ctx.moveTo(fx - 2.6 * es * scale, hc.y + 0.8 * scale);
          ctx.lineTo(fx + 2.6 * es * scale, hc.y + 0.8 * scale);
          ctx.stroke();

          // 4 горящих алых глаза
          for (const sgn of [-1, 1]) {
            const ex1 = fx + sgn * 4.8 * es * scale;
            const ey1 = hc.y - 1.8 * scale;
            drawGlow(ex1, ey1, 5.2 * scale, 'rgba(255, 58, 86, 0.72)', 'rgba(200, 14, 40, 0.22)', 'rgba(120, 8, 24, 0)');
            ctx.fillStyle = '#ff2442';
            ctx.fillRect(ex1 - 1.8 * scale, ey1 - 1.1 * scale, 3.6 * scale, 2.1 * scale);

            const ex2 = fx + sgn * 6.4 * es * scale;
            const ey2 = hc.y + 2.4 * scale;
            ctx.fillStyle = '#ff3856';
            ctx.fillRect(ex2 - 1.3 * scale, ey2 - 0.9 * scale, 2.6 * scale, 1.6 * scale);
          }
        }

        // Розово-малиновые шипастые волосы Сукуны
        const sg = ctx.createRadialGradient(hc.x, hc.y - hr * 0.7, 2, hc.x, hc.y - hr * 0.3, hr * 1.65);
        sg.addColorStop(0, '#f499aa');
        sg.addColorStop(0.55, '#e87d92');
        sg.addColorStop(1, '#983148');
        ctx.fillStyle = sg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hc.x - hr * 1.02, hc.y - hr * 0.18);
        ctx.lineTo(hc.x - hr * 1.32, hc.y - hr * 0.95);
        ctx.lineTo(hc.x - hr * 0.65, hc.y - hr * 0.98);
        ctx.lineTo(hc.x - hr * 0.58, hc.y - hr * 1.62);
        ctx.lineTo(hc.x, hc.y - hr * 1.18);
        ctx.lineTo(hc.x + hr * 0.58, hc.y - hr * 1.62);
        ctx.lineTo(hc.x + hr * 0.65, hc.y - hr * 0.98);
        ctx.lineTo(hc.x + hr * 1.32, hc.y - hr * 0.95);
        ctx.lineTo(hc.x + hr * 1.02, hc.y - hr * 0.18);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.65, hc.x - hr * 1.02, hc.y - hr * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Вытянутая бело-костяная голова Махораги с 4 белыми крыльями по бокам!
        const crest = proj(sway * 0.35, headY - 12, -24);
        const chin = proj(sway * 0.35, headY + 12, 10);

        // 4 крыла (2 верхних крупных + 2 нижних) в честных 3D-координатах
        for (const side of [-1, 1]) {
          const wBase = proj(side * 11 + sway * 0.35, headY - 2, 2);
          const wTipTop = proj(side * 34 + sway * 0.35, headY - 18, -10);
          const wMidTop = proj(side * 24 + sway * 0.35, headY - 2, -6);
          ctx.fillStyle = '#f2efe6';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(wBase.x, wBase.y - 3 * scale);
          ctx.quadraticCurveTo(wMidTop.x, wTipTop.y - 4 * scale, wTipTop.x, wTipTop.y);
          ctx.quadraticCurveTo(wMidTop.x, wMidTop.y + 2 * scale, wBase.x, wBase.y + 4 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          const wTipLow = proj(side * 29 + sway * 0.35, headY + 4, -14);
          ctx.fillStyle = '#ded8ca';
          ctx.beginPath();
          ctx.moveTo(wBase.x, wBase.y + 1 * scale);
          ctx.quadraticCurveTo(wMidTop.x, wTipLow.y - 2 * scale, wTipLow.x, wTipLow.y);
          ctx.quadraticCurveTo(wMidTop.x - side * 4 * scale, wTipLow.y + 6 * scale, wBase.x, wBase.y + 6 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Вытянутый череп и затылочный гребень
        const skullG = ctx.createRadialGradient(hc.x, hc.y - 4 * scale, 2, hc.x, hc.y, hr * 1.4);
        skullG.addColorStop(0, '#faf8f2');
        skullG.addColorStop(0.65, '#dfd9cb');
        skullG.addColorStop(1, '#9c9384');
        ctx.fillStyle = skullG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(crest.x, crest.y);
        ctx.quadraticCurveTo(hc.x - hr * 0.95, hc.y - hr * 0.65, chin.x - hr * 0.45, chin.y);
        ctx.quadraticCurveTo(chin.x, chin.y + 5 * scale, chin.x + hr * 0.45, chin.y);
        ctx.quadraticCurveTo(hc.x + hr * 0.95, hc.y - hr * 0.65, crest.x, crest.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    // 5. Парящее золотое Колесо Дхармы за спиной/над головой Махораги (360° + вращение!)
    const drawMahoWheel3d = () => {
      if (!isMaho) return;
      const wc = proj(sway * 0.35, headY - 26 + Math.sin(time * 2.2) * 2.5, -22);
      const R = 28 * scale;
      const rot = time * 0.72;
      const flatX = Math.max(0.26, Math.abs(cosY));

      ctx.save();
      ctx.translate(wc.x, wc.y);

      drawGlow(0, 0, R * 1.55, 'rgba(255, 240, 155, 0.38)', 'rgba(225, 175, 45, 0.16)', 'rgba(180, 120, 20, 0)');

      ctx.scale(flatX, 1);

      // 8 спиц с золотыми шарами
      for (let i = 0; i < 8; i++) {
        const a = rot + (_TAU / 8) * i;
        const cA = Math.cos(a);
        const sA = Math.sin(a);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5.0 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cA * R * 0.24, sA * R * 0.24);
        ctx.lineTo(cA * R * 1.24, sA * R * 1.24);
        ctx.stroke();

        ctx.strokeStyle = '#e5bd4c';
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        ctx.moveTo(cA * R * 0.24, sA * R * 0.24);
        ctx.lineTo(cA * R * 1.22, sA * R * 1.22);
        ctx.stroke();

        const ox = cA * R * 1.28;
        const oy = sA * R * 1.28;
        ctx.fillStyle = '#f5d469';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ox, oy, 3.6 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();
      }

      // Внешний обод колеса
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.2 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, _TAU);
      ctx.stroke();

      ctx.strokeStyle = '#e5bd4c';
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, _TAU);
      ctx.stroke();

      // Ступица
      ctx.fillStyle = '#f2cc59';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.26, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    // Z-сортировка всех элементов модели в 3D
    const items = [
      { z: proj(-12, hipY, 0).z, fn: () => drawJjkLeg(-1) },
      { z: proj(12, hipY, 0).z, fn: () => drawJjkLeg(1) },
      { z: proj(-24, chestY + 20, 12).z, fn: () => drawJjkArm(false) },
      { z: proj(24, chestY + 20, 12).z, fn: () => drawJjkArm(true) },
      { z: proj(0, chestY, 0).z, fn: drawJjkTorso },
      { z: proj(0, headY, 2).z + 0.5, fn: drawJjkHead }
    ];
    if (isMaho) {
      items.push({ z: proj(0, headY - 26, -22).z, fn: drawMahoWheel3d });
    }
    items.sort((a, b) => a.z - b.z);
    for (const it of items) it.fn();

    // Переливающаяся сине-белая аура Бесконечности у Годжо (0 shadowBlur)
    if (isGojo) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 224, 255, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 108 * scale, 53 * scale, 84 * scale, Math.sin(time * 0.9) * 0.06, 0, _TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(224, 248, 255, 0.26)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 9]);
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 108 * scale, 45 * scale, 74 * scale, -Math.sin(time * 1.2) * 0.08, 0, _TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Зловещая багровая аура Сукуны с мелькающими алыми разрезами (0 shadowBlur)
    if (isSukuna) {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const ph = (time * 1.35 + i * 0.27) % 1;
        const sa = Math.sin(ph * _PI) * 0.72;
        const sx = cx + Math.sin(i * 2.4 + Math.floor(time * 1.35 + i * 0.27)) * 38 * scale;
        const sy = baseY - (58 + i * 32) * scale;
        const len = (18 + (i % 2) * 10) * scale;
        const ang = (i % 2 === 0 ? -0.45 : 0.45) + (i - 1.5) * 0.12;
        ctx.strokeStyle = `rgba(255, 42, 74, ${sa.toFixed(3)})`;
        ctx.lineWidth = 1.8 * scale;
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(ang) * len, sy - Math.sin(ang) * len);
        ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ============================================================================
  // ============================================================================
  // 360°-МОДЕЛЬ «ПАДШЕГО ПАЛАДИНА» (0 ctx.shadowBlur) + ЕСТЕСТВЕННОЕ ФОТО ЛИЦА
  // ============================================================================
  function drawFallenPaladinFullBody(ctx, cx, baseY, scale, yaw, sinY, cosY, time, proj) {
    const _PI = Math.PI;
    const _TAU = _PI * 2;
    const INK = '#09070f';
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.8);
    const pulse2 = 0.5 + 0.5 * Math.sin(time * 3.1 + 1.4);
    const breath = Math.sin(time * 1.95) * 2.0;
    const sway = Math.sin(time * 1.3) * 1.25;

    const hipY = -66 + breath * 0.25;
    const chestY = -126 + breath;
    const headY = -168 + breath * 1.1;
    const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

    const drawGlow = (x, y, r, c0, c1, c2) => {
      if (r <= 0.5) return;
      const g = ctx.createRadialGradient(x, y, r * 0.05, x, y, r);
      g.addColorStop(0, c0);
      g.addColorStop(0.55, c1);
      g.addColorStop(1, c2 || 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, _TAU);
      ctx.fill();
    };

    const drawSegment = (p1, p2, w1, w2, fill, stroke, lw = 1.6) => {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x + nx * w1, p1.y + ny * w1);
      ctx.lineTo(p2.x + nx * w2, p2.y + ny * w2);
      ctx.lineTo(p2.x - nx * w2, p2.y - ny * w2);
      ctx.lineTo(p1.x - nx * w1, p1.y - ny * w1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    // 0. Мягкая пульсирующая тёмно-фиолетовая аура у ног и за силуэтом
    ctx.save();
    drawGlow(
      cx,
      baseY - 108 * scale,
      102 * scale + pulse * 10,
      `rgba(168, 85, 247, ${(0.20 + pulse * 0.10).toFixed(3)})`,
      `rgba(88, 28, 135, ${(0.14 + pulse2 * 0.08).toFixed(3)})`,
      'rgba(0, 0, 0, 0)'
    );
    drawGlow(
      cx,
      baseY + 2,
      68 * scale + pulse * 6,
      `rgba(192, 132, 252, ${(0.22 + pulse * 0.12).toFixed(3)})`,
      `rgba(107, 33, 168, ${(0.12 + pulse2 * 0.06).toFixed(3)})`,
      'rgba(0, 0, 0, 0)'
    );
    // Рунические кольца ауры на пьедестале вокруг ног
    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.48 + pulse * 0.32).toFixed(3)})`;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 3, (46 + pulse * 4.5) * scale, (11.5 + pulse * 1.2) * scale, 0, 0, _TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(232, 121, 249, ${(0.34 + pulse2 * 0.28).toFixed(3)})`;
    ctx.lineWidth = 1.35;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 3, (61 + pulse2 * 4) * scale, (14.8 + pulse2 * 1.1) * scale, 0, 0, _TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 1. Выразительные плавные чёрно-пепельные крылья готического ангела (2 яруса перьев)
    const drawWing = (side) => {
      const flap = Math.sin(time * 2.5 + side * 0.22) * 6.0;
      const root = proj(side * 11 + sway * 0.25, chestY + 5, -14);
      const mid = proj(side * 44 + sway * 0.2, chestY - 24 - flap * 0.58, -24);
      const tip = proj(side * 80 + sway * 0.14, chestY - 50 - flap, -31);

      ctx.save();
      drawGlow(
        (root.x + mid.x) * 0.5,
        (root.y + mid.y) * 0.5,
        36 * scale,
        'rgba(147, 51, 234, 0.22)',
        'rgba(76, 29, 149, 0.10)',
        'rgba(0, 0, 0, 0)'
      );

      // Задний ярус: 7 длинных изогнутых маховых перьев
      const primaryFeathers = [
        { tx: 82, ty: -48 - flap, tz: -32, bx: 26, by: -10, w: 6.8 },
        { tx: 77, ty: -30 - flap * 0.88, tz: -30, bx: 24, by: -4, w: 6.8 },
        { tx: 70, ty: -11 - flap * 0.75, tz: -28, bx: 22, by: 2, w: 6.5 },
        { tx: 60, ty: 8 - flap * 0.6, tz: -26, bx: 20, by: 9, w: 6.1 },
        { tx: 49, ty: 26 - flap * 0.44, tz: -24, bx: 18, by: 16, w: 5.5 },
        { tx: 37, ty: 41 - flap * 0.3, tz: -22, bx: 15, by: 22, w: 4.9 },
        { tx: 26, ty: 52 - flap * 0.18, tz: -20, bx: 13, by: 27, w: 4.2 }
      ];
      for (let i = 0; i < primaryFeathers.length; i++) {
        const f = primaryFeathers[i];
        const pBase = proj(side * f.bx + sway * 0.2, chestY + f.by, -16);
        const pTip = proj(side * f.tx + sway * 0.12, chestY + f.ty, f.tz);
        const pCtrl = {
          x: (pBase.x + pTip.x) * 0.5 + side * 2 * scale,
          y: (pBase.y + pTip.y) * 0.5 - (7 - i) * 1.45 * scale
        };
        const dx = pTip.x - pBase.x;
        const dy = pTip.y - pBase.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * f.w * scale;
        const ny = (dx / len) * f.w * scale;

        const fg = ctx.createLinearGradient(pBase.x, pBase.y, pTip.x, pTip.y);
        fg.addColorStop(0, '#0a0810');
        fg.addColorStop(0.45, '#191426');
        fg.addColorStop(0.82, '#34244d');
        fg.addColorStop(1, i < 3 ? '#d8b4fe' : '#a855f7');

        ctx.fillStyle = fg;
        ctx.strokeStyle = i < 3 ? `rgba(216, 180, 254, ${(0.58 + pulse * 0.24).toFixed(3)})` : 'rgba(126, 34, 206, 0.45)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(pBase.x, pBase.y);
        ctx.quadraticCurveTo(pCtrl.x + nx, pCtrl.y + ny, pTip.x, pTip.y);
        ctx.quadraticCurveTo(pCtrl.x - nx * 0.55, pCtrl.y - ny * 0.55, pBase.x, pBase.y + 3.2 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Центральный стержень пера
        ctx.strokeStyle = 'rgba(200, 175, 235, 0.22)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(pBase.x, pBase.y + 1 * scale);
        ctx.quadraticCurveTo(pCtrl.x, pCtrl.y, pTip.x, pTip.y);
        ctx.stroke();
      }

      // Верхний ярус кроющих перьев у основания крыла (добавляет объём и мягкость)
      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        const cBase = proj(side * (16 + t * 22) + sway * 0.22, chestY + (2 - t * 14) - flap * t * 0.35, -17 - t * 4);
        const cTip = proj(side * (34 + t * 20) + sway * 0.16, chestY + (18 - t * 18) - flap * (0.2 + t * 0.35), -22 - t * 4);
        ctx.fillStyle = '#151020';
        ctx.strokeStyle = 'rgba(147, 51, 234, 0.48)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(cBase.x, cBase.y - 3 * scale);
        ctx.quadraticCurveTo((cBase.x + cTip.x) * 0.5, (cBase.y + cTip.y) * 0.5 - 4 * scale, cTip.x, cTip.y);
        ctx.quadraticCurveTo((cBase.x + cTip.x) * 0.5, (cBase.y + cTip.y) * 0.5 + 4 * scale, cBase.x, cBase.y + 4 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Готическая костяная дуга верхнего края крыла с острым шипом на сгибе
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.4 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(root.x, root.y);
      ctx.quadraticCurveTo(mid.x, mid.y - 6 * scale, tip.x, tip.y);
      ctx.stroke();

      ctx.strokeStyle = '#9333ea';
      ctx.lineWidth = 2.1 * scale;
      ctx.beginPath();
      ctx.moveTo(root.x, root.y);
      ctx.quadraticCurveTo(mid.x, mid.y - 6 * scale, tip.x, tip.y);
      ctx.stroke();

      // Шип на верхнем сгибе крыла
      ctx.fillStyle = '#251a38';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(mid.x - side * 4 * scale, mid.y - 2 * scale);
      ctx.lineTo(mid.x + side * 2 * scale, mid.y - 14 * scale);
      ctx.lineTo(mid.x + side * 6 * scale, mid.y - 2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // 2. Рваный тяжёлый плащ с фиолетовой изнанкой и глубокими складками
    const drawCape = () => {
      const wave = Math.sin(time * 2.2) * 4.2;
      const shL = proj(-22 + sway * 0.3, chestY - 3, -12);
      const shR = proj(22 + sway * 0.3, chestY - 3, -12);
      const midL = proj(-27 + wave * 0.3, hipY + 8, -19);
      const midR = proj(27 + wave * 0.3, hipY + 8, -19);
      const hemL = proj(-33 + wave * 0.55, -13, -24);
      const hemML = proj(-14 + wave * 0.75, -6, -26);
      const hemM = proj(0 + wave * 0.9, -17, -27);
      const hemMR = proj(15 + wave * 0.7, -7, -26);
      const hemR = proj(32 + wave * 0.5, -14, -23);

      ctx.save();
      // Внутренняя тёмно-фиолетовая подкладка (видна по краям и в прорезях)
      const liningG = ctx.createLinearGradient(cx, shL.y, cx, hemML.y);
      liningG.addColorStop(0, '#3b1566');
      liningG.addColorStop(0.55, '#250c42');
      liningG.addColorStop(1, '#120624');
      ctx.fillStyle = liningG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(shL.x - 1.5 * scale, shL.y + 2 * scale);
      ctx.lineTo(shR.x + 1.5 * scale, shR.y + 2 * scale);
      ctx.quadraticCurveTo(midR.x + 2 * scale, midR.y + 3 * scale, hemR.x + 2 * scale, hemR.y + 3 * scale);
      ctx.lineTo(hemMR.x, hemMR.y + 3 * scale);
      ctx.lineTo(hemM.x, hemM.y + 3 * scale);
      ctx.lineTo(hemML.x, hemML.y + 3 * scale);
      ctx.lineTo(hemL.x - 2 * scale, hemL.y + 3 * scale);
      ctx.quadraticCurveTo(midL.x - 2 * scale, midL.y + 3 * scale, shL.x - 1.5 * scale, shL.y + 2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Основное пепельно-угольное полотно плаща
      const cg = ctx.createLinearGradient(cx, shL.y, cx, hemML.y);
      cg.addColorStop(0, '#211930');
      cg.addColorStop(0.52, '#130e1c');
      cg.addColorStop(1, '#08060d');
      ctx.fillStyle = cg;
      ctx.strokeStyle = 'rgba(147, 51, 234, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(shL.x, shL.y);
      ctx.lineTo(shR.x, shR.y);
      ctx.quadraticCurveTo(midR.x, midR.y, hemR.x, hemR.y);
      ctx.lineTo(hemMR.x, hemMR.y);
      ctx.lineTo(hemM.x, hemM.y);
      ctx.lineTo(hemML.x, hemML.y);
      ctx.lineTo(hemL.x, hemL.y);
      ctx.quadraticCurveTo(midL.x, midL.y, shL.x, shL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Глубокие вертикальные складки ткани и тонкий фиолетовый отблеск
      for (const f of [0.22, 0.44, 0.66, 0.84]) {
        const sx = shL.x + (shR.x - shL.x) * f;
        const sy = shL.y + (shR.y - shL.y) * f + 6 * scale;
        const ex = hemL.x + (hemR.x - hemL.x) * f;
        const ey = hemL.y + (hemR.y - hemL.y) * f - 8 * scale;
        ctx.strokeStyle = 'rgba(6, 4, 10, 0.68)';
        ctx.lineWidth = 1.9 * scale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(168, 85, 247, 0.24)';
        ctx.lineWidth = 1.0 * scale;
        ctx.beginPath();
        ctx.moveTo(sx + 1.8 * scale, sy + 2 * scale);
        ctx.lineTo(ex + 1.8 * scale, ey - 2 * scale);
        ctx.stroke();
      }
      ctx.restore();
    };

    // 3. Массивные готические бронированные ноги из воронёной стали
    const drawLeg = (side) => {
      const hip = proj(side * 12, hipY, 0);
      const knee = proj(side * 13.5, hipY + 32, 3);
      const foot = proj(side * 14, -4, 4);
      const toe = proj(side * 15, -2, 16);

      ctx.save();
      drawSegment(hip, knee, 9.8 * scale, 8.4 * scale, '#1b1627', INK, 1.8);
      drawSegment(knee, foot, 8.2 * scale, 7.2 * scale, '#251f36', INK, 1.8);

      // Металлический блик по голени
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.28)';
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.moveTo(knee.x - side * 1.5 * scale, knee.y + 4 * scale);
      ctx.lineTo(foot.x - side * 1.5 * scale, foot.y - 4 * scale);
      ctx.stroke();

      // Готический ромбовидный наколенник с ребром и фиолетовой руной
      const knG = ctx.createRadialGradient(knee.x - 2 * scale, knee.y - 2 * scale, 1, knee.x, knee.y, 8.5 * scale);
      knG.addColorStop(0, '#4c3e6b');
      knG.addColorStop(0.55, '#251d36');
      knG.addColorStop(1, '#0e0a16');
      ctx.fillStyle = knG;
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(knee.x, knee.y - 8.2 * scale);
      ctx.lineTo(knee.x + 6.8 * scale, knee.y - 1 * scale);
      ctx.lineTo(knee.x + 4.8 * scale, knee.y + 6.5 * scale);
      ctx.lineTo(knee.x, knee.y + 8.5 * scale);
      ctx.lineTo(knee.x - 4.8 * scale, knee.y + 6.5 * scale);
      ctx.lineTo(knee.x - 6.8 * scale, knee.y - 1 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Тяжёлый бронированный сабатон с окантовкой
      drawSegment(foot, toe, 7.6 * scale, 5.0 * scale, '#161221', '#7e22ce', 1.5);
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(toe.x, toe.y, 1.8 * scale, 0, _TAU);
      ctx.fill();
      ctx.restore();
    };

    // 4. Многослойная тёмная готическая кираса с руническими прожилками и слоистыми наплечниками
    const drawTorso = () => {
      const shL = proj(-25 + sway * 0.3, chestY - 2, 0);
      const shR = proj(25 + sway * 0.3, chestY - 2, 0);
      const wL = proj(-16.5 + sway * 0.15, hipY + 4, 0);
      const wR = proj(16.5 + sway * 0.15, hipY + 4, 0);
      const chestC = proj(sway * 0.25, chestY + 14, 11.5);

      ctx.save();
      const tg = ctx.createLinearGradient(shL.x, shL.y, shR.x, wR.y);
      tg.addColorStop(0, '#120e1c');
      tg.addColorStop(0.38, '#2d2542');
      tg.addColorStop(0.62, '#3d3157');
      tg.addColorStop(1, '#0e0a16');
      ctx.fillStyle = tg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(shL.x, shL.y);
      ctx.lineTo(shR.x, shR.y);
      ctx.lineTo(wR.x, wR.y);
      ctx.lineTo(wL.x, wL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Готическая накладная грудная пластина, руническая гравировка и фиолетовые щели-прожилки
      if (cosY > -0.2) {
        const vis = Math.max(0.25, cosY);
        const plateTopL = proj(-18 + sway * 0.28, chestY + 1, 9);
        const plateTopR = proj(18 + sway * 0.28, chestY + 1, 9);
        const plateBot = proj(sway * 0.22, hipY - 12, 11);

        // Рельефная центральная пластина кирасы
        ctx.fillStyle = 'rgba(46, 36, 68, 0.72)';
        ctx.strokeStyle = '#6b21a8';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(plateTopL.x, plateTopL.y);
        ctx.lineTo(plateTopR.x, plateTopR.y);
        ctx.lineTo(chestC.x + 12 * scale * vis, chestC.y + 14 * scale);
        ctx.lineTo(plateBot.x, plateBot.y);
        ctx.lineTo(chestC.x - 12 * scale * vis, chestC.y + 14 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Фиолетовые светящиеся прожилки-трещины по кирасе
        ctx.strokeStyle = `rgba(216, 180, 254, ${(0.58 + pulse * 0.34).toFixed(3)})`;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(chestC.x, chestC.y - 13 * scale);
        ctx.lineTo(chestC.x + 9 * scale * vis, chestC.y - 1 * scale);
        ctx.lineTo(chestC.x, chestC.y + 14 * scale);
        ctx.lineTo(chestC.x - 9 * scale * vis, chestC.y - 1 * scale);
        ctx.closePath();
        ctx.stroke();

        // Боковые готические ребра-прожилки
        ctx.strokeStyle = `rgba(168, 85, 247, ${(0.48 + pulse * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(chestC.x + sgn * 8 * scale * vis, chestC.y - 4 * scale);
          ctx.lineTo(chestC.x + sgn * 15 * scale * vis, chestC.y - 9 * scale);
          ctx.moveTo(chestC.x + sgn * 6 * scale * vis, chestC.y + 7 * scale);
          ctx.lineTo(chestC.x + sgn * 12 * scale * vis, chestC.y + 13 * scale);
          ctx.stroke();
        }

        // Светящееся ядро руны на груди
        drawGlow(chestC.x, chestC.y, 11 * scale, 'rgba(240, 171, 252, 0.55)', 'rgba(147, 51, 234, 0.22)', 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = '#fdf4ff';
        ctx.beginPath();
        ctx.moveTo(chestC.x, chestC.y - 4.5 * scale);
        ctx.lineTo(chestC.x + 2.8 * scale * vis, chestC.y);
        ctx.lineTo(chestC.x, chestC.y + 4.5 * scale);
        ctx.lineTo(chestC.x - 2.8 * scale * vis, chestC.y);
        ctx.closePath();
        ctx.fill();

        // Массивный пояс с готической пряжкой и фиолетовым самоцветом
        const beltL = proj(-17, hipY + 2, 7.5);
        const beltR = proj(17, hipY + 2, 7.5);
        const beltC = proj(0, hipY + 2, 11);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8.4 * scale;
        ctx.beginPath();
        ctx.moveTo(beltL.x, beltL.y);
        ctx.lineTo(beltR.x, beltR.y);
        ctx.stroke();
        ctx.strokeStyle = '#382a52';
        ctx.lineWidth = 5.4 * scale;
        ctx.beginPath();
        ctx.moveTo(beltL.x, beltL.y);
        ctx.lineTo(beltR.x, beltR.y);
        ctx.stroke();

        ctx.fillStyle = '#251c38';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(beltC.x, beltC.y - 5.5 * scale);
        ctx.lineTo(beltC.x + 5.8 * scale * vis, beltC.y);
        ctx.lineTo(beltC.x, beltC.y + 5.5 * scale);
        ctx.lineTo(beltC.x - 5.8 * scale * vis, beltC.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f0abfc';
        ctx.beginPath();
        ctx.arc(beltC.x, beltC.y, 2.5 * scale, 0, _TAU);
        ctx.fill();
      }

      // Набедренные латные щитки-тассеты + центральный готический клин-фартук
      for (const side of [-1, 1]) {
        const tTop = proj(side * 14.5, hipY + 5, 4);
        const tBot = proj(side * 18.5, hipY + 30, 6);
        drawSegment(tTop, tBot, 7.6 * scale, 5.2 * scale, '#1f182e', '#7e22ce', 1.4);
      }
      if (cosY > -0.15) {
        const tabTop = proj(0, hipY + 6, 10);
        const tabBot = proj(sway * 0.2, hipY + 38, 11);
        ctx.fillStyle = '#191226';
        ctx.strokeStyle = '#9333ea';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(tabTop.x - 6.5 * scale * Math.max(0.3, cosY), tabTop.y);
        ctx.lineTo(tabTop.x + 6.5 * scale * Math.max(0.3, cosY), tabTop.y);
        ctx.lineTo(tabBot.x + 4.2 * scale * Math.max(0.3, cosY), tabBot.y - 6 * scale);
        ctx.lineTo(tabBot.x, tabBot.y);
        ctx.lineTo(tabBot.x - 4.2 * scale * Math.max(0.3, cosY), tabBot.y - 6 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Слоистые готические наплечники с шипами, металлическими бликами и рунами
      for (const side of [-1, 1]) {
        const p = proj(side * 26.5 + sway * 0.3, chestY + 2, 0);
        const sp1 = proj(side * 41 + sway * 0.3, chestY - 14, -2);
        const sp2 = proj(side * 36 + sway * 0.3, chestY + 2, -3);

        // Нижняя накладная пластина наплечника
        ctx.fillStyle = '#151020';
        ctx.strokeStyle = '#6b21a8';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(p.x - side * 7 * scale, p.y + 4 * scale);
        ctx.lineTo(p.x + side * 12 * scale, p.y + 7 * scale);
        ctx.lineTo(p.x + side * 8 * scale, p.y + 15 * scale);
        ctx.lineTo(p.x - side * 6 * scale, p.y + 12 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Верхняя основная шипастая пластина
        const pg = ctx.createRadialGradient(p.x - side * 2 * scale, p.y - 4 * scale, 2, p.x, p.y, 18 * scale);
        pg.addColorStop(0, '#4c3e6b');
        pg.addColorStop(0.55, '#201930');
        pg.addColorStop(1, '#0c0913');
        ctx.fillStyle = pg;
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x - side * 9 * scale, p.y - 8 * scale);
        ctx.lineTo(sp1.x, sp1.y);
        ctx.lineTo(sp2.x, sp2.y);
        ctx.lineTo(p.x + side * 11 * scale, p.y + 7 * scale);
        ctx.lineTo(p.x + side * 4 * scale, p.y + 11 * scale);
        ctx.lineTo(p.x - side * 9 * scale, p.y + 6 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Фиолетовая руна на наплечнике
        ctx.strokeStyle = `rgba(232, 121, 249, ${(0.68 + pulse * 0.3).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x - 3.2 * scale, p.y + 2.5 * scale);
        ctx.lineTo(p.x, p.y - 4.5 * scale);
        ctx.lineTo(p.x + 3.2 * scale, p.y + 2.5 * scale);
        ctx.stroke();
      }
      ctx.restore();
    };

    // 5. Бронированные руки и детализированный двуручный Тёмный Молот с рунами
    const drawArm = (isRight) => {
      const side = isRight ? 1 : -1;
      const sh = proj(side * 25.5 + sway * 0.3, chestY + 4, 0);
      const elb = proj(side * 31.5 + sway * 0.25, chestY + 34, isRight ? 8 : 2);
      const hand = proj(side * 28.5 + sway * 0.2, chestY + 58, isRight ? 16 : 6);

      ctx.save();
      drawSegment(sh, elb, 7.4 * scale, 6.5 * scale, '#1c1729', INK, 1.7);
      drawSegment(elb, hand, 6.6 * scale, 5.8 * scale, '#2a213d', '#7e22ce', 1.5);

      // Латный налокотник
      ctx.fillStyle = '#33284a';
      ctx.strokeStyle = '#9333ea';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(elb.x, elb.y, 5.2 * scale, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      // Латная перчатка
      ctx.fillStyle = '#191426';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 6.5 * scale, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      // Огромный двуручный Тёмный Молот в правой руке
      if (isRight) {
        const pommel = proj(side * 22 + sway * 0.18, chestY + 116, 10);
        const headCenter = proj(side * 36 + sway * 0.22, chestY - 14, 24);
        const ang = Math.atan2(headCenter.y - pommel.y, headCenter.x - pommel.x);

        // Древко молота с кожаной обмоткой и стальными кольцами
        drawSegment(pommel, headCenter, 3.6 * scale, 4.2 * scale, '#241b36', INK, 1.6);

        // Шип-противовес на пятке древка
        ctx.fillStyle = '#3a2b54';
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pommel.x, pommel.y, 4.4 * scale, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Ореол и массивное готическое навершие Тёмного Молота
        drawGlow(
          headCenter.x,
          headCenter.y,
          33 * scale + pulse * 5,
          `rgba(216, 180, 254, ${(0.36 + pulse * 0.16).toFixed(3)})`,
          'rgba(107, 33, 168, 0.16)',
          'rgba(0, 0, 0, 0)'
        );

        ctx.save();
        ctx.translate(headCenter.x, headCenter.y);
        ctx.rotate(ang);

        const hg = ctx.createLinearGradient(-13 * scale, -24 * scale, 15 * scale, 24 * scale);
        hg.addColorStop(0, '#120e1d');
        hg.addColorStop(0.45, '#3b2c59');
        hg.addColorStop(0.75, '#201733');
        hg.addColorStop(1, '#0c0814');

        ctx.fillStyle = hg;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-12 * scale, -18 * scale);
        ctx.lineTo(-6 * scale, -24 * scale);
        ctx.lineTo(10 * scale, -24 * scale);
        ctx.lineTo(15 * scale, -17 * scale);
        ctx.lineTo(15 * scale, 17 * scale);
        ctx.lineTo(10 * scale, 24 * scale);
        ctx.lineTo(-6 * scale, 24 * scale);
        ctx.lineTo(-12 * scale, 18 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Стальные ударные фаски по бокам навершия
        ctx.fillStyle = '#4c3b6e';
        ctx.fillRect(-5 * scale, -25.5 * scale, 14 * scale, 3 * scale);
        ctx.fillRect(-5 * scale, 22.5 * scale, 14 * scale, 3 * scale);

        // Острый бронебойный шип на верхушке навершия
        ctx.fillStyle = '#581c87';
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(15 * scale, -6.5 * scale);
        ctx.lineTo(27 * scale, 0);
        ctx.lineTo(15 * scale, 6.5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светящиеся фиолетовые рунические трещины по телу молота
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(2 * scale, 0);
        ctx.lineTo(-7 * scale, -12 * scale);
        ctx.lineTo(-4 * scale, -19 * scale);
        ctx.moveTo(2 * scale, 0);
        ctx.lineTo(10 * scale, 12 * scale);
        ctx.lineTo(7 * scale, 19 * scale);
        ctx.moveTo(2 * scale, 0);
        ctx.lineTo(10 * scale, -10 * scale);
        ctx.moveTo(2 * scale, 0);
        ctx.lineTo(-7 * scale, 11 * scale);
        ctx.stroke();

        // Пылающий рунический сердечник в центре молота
        drawGlow(2 * scale, 0, 10 * scale, 'rgba(253, 244, 255, 0.85)', 'rgba(192, 132, 252, 0.35)', 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = '#fdf4ff';
        ctx.beginPath();
        ctx.moveTo(8.5 * scale, 0);
        ctx.lineTo(2 * scale, -5 * scale);
        ctx.lineTo(-4.5 * scale, 0);
        ctx.lineTo(2 * scale, 5 * scale);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }
      ctx.restore();
    };

    // 6. Голова Падшего Паладина: анатомически вписанное реальное фото лица друга внутри готического шлема-короны
    const drawHead = () => {
      const hc = proj(sway * 0.34, headY, 2);
      const hr = 19.0 * scale;

      ctx.save();

      // Бронированная шея и высокий готический горжет
      const neckBot = proj(sway * 0.32, chestY - 2, 1);
      drawSegment(neckBot, hc, 11.0 * scale, 9.0 * scale, '#171222', INK, 1.6);

      // Задний слой: 2 изогнутых готических рога короны (видны со всех 360° ракурсов)
      for (const side of [-1, 1]) {
        const hBase = proj(side * 12 + sway * 0.34, headY - 12, 0);
        const hMid = proj(side * 25 + sway * 0.34, headY - 25, -6);
        const hTip = proj(side * 21 + sway * 0.34, headY - 40, -13);
        const hornG = ctx.createLinearGradient(hBase.x, hBase.y, hTip.x, hTip.y);
        hornG.addColorStop(0, '#140f1e');
        hornG.addColorStop(0.65, '#2b1c42');
        hornG.addColorStop(1, '#c084fc');
        ctx.fillStyle = hornG;
        ctx.strokeStyle = '#9333ea';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(hBase.x - side * 3.2 * scale, hBase.y + 3 * scale);
        ctx.quadraticCurveTo(hMid.x + side * 4.5 * scale, hMid.y, hTip.x, hTip.y);
        ctx.quadraticCurveTo(hMid.x - side * 5.2 * scale, hMid.y - 2 * scale, hBase.x + side * 2.2 * scale, hBase.y - 4.2 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Базовый тёмный шлем-основа (объёмный купол с металлическим бликом)
      const helmW = halfW(18.5, 17.5);
      const helmG = ctx.createRadialGradient(hc.x - 4 * scale, hc.y - 6 * scale, 2, hc.x, hc.y, hr * 1.18);
      helmG.addColorStop(0, '#3e3357');
      helmG.addColorStop(0.55, '#1d172b');
      helmG.addColorStop(1, '#0b0812');
      ctx.fillStyle = helmG;
      ctx.strokeStyle = '#7e22ce';
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.ellipse(hc.x, hc.y, helmW, hr * 1.09, 0, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      // Реалистичная 360°-перспектива лица: faceCos > 0.12 -> вписано внутри шлема; <= 0.12 -> скрыто за затылком
      const faceCos = cosY;
      if (faceCos > 0.12) {
        const faceScaleX = faceCos;
        const facePt = proj(sway * 0.34, headY + 1.8, 8.8);
        const fw = 15.2 * scale * faceScaleX;
        const fh = 18.4 * scale;

        // Анатомический контур лица (чуть шире в скулах, плавно сужается к подбородку — НЕ круг!)
        const traceFaceMask = () => {
          ctx.beginPath();
          ctx.moveTo(facePt.x, facePt.y - fh * 0.92); // центр лба под короной
          ctx.bezierCurveTo(
            facePt.x + fw * 0.94, facePt.y - fh * 0.88,
            facePt.x + fw * 1.04, facePt.y - fh * 0.18,
            facePt.x + fw * 0.84, facePt.y + fh * 0.34
          );
          ctx.bezierCurveTo(
            facePt.x + fw * 0.64, facePt.y + fh * 0.78,
            facePt.x + fw * 0.28, facePt.y + fh * 0.98,
            facePt.x, facePt.y + fh * 1.00
          ); // подбородок
          ctx.bezierCurveTo(
            facePt.x - fw * 0.28, facePt.y + fh * 0.98,
            facePt.x - fw * 0.64, facePt.y + fh * 0.78,
            facePt.x - fw * 0.84, facePt.y + fh * 0.34
          );
          ctx.bezierCurveTo(
            facePt.x - fw * 1.04, facePt.y - fh * 0.18,
            facePt.x - fw * 0.94, facePt.y - fh * 0.88,
            facePt.x, facePt.y - fh * 0.92
          );
          ctx.closePath();
        };

        // Глубокая тень проёма шлема под лицом
        ctx.save();
        traceFaceMask();
        ctx.fillStyle = '#0c0814';
        ctx.fill();
        ctx.clip();

        if (fpFaceImg.complete && fpFaceImg.naturalWidth > 0) {
          // Рисуем фото с лёгким 3D-смещением по sinY и пропорциональным сжатием
          const imgShiftX = -sinY * fw * 0.14;
          ctx.drawImage(
            fpFaceImg,
            facePt.x - fw * 1.14 + imgShiftX,
            facePt.y - fh * 1.04,
            fw * 2.28,
            fh * 2.08
          );
        } else {
          ctx.fillStyle = '#2d2238';
          ctx.fillRect(facePt.x - fw, facePt.y - fh, fw * 2, fh * 2);
        }

        // 1) Мягкая краевая тень от нащёчников и скул по периметру клипа (центр лица остаётся чистым!)
        const edgeShadow = ctx.createRadialGradient(
          facePt.x,
          facePt.y + fh * 0.04,
          Math.min(fw, fh) * 0.56,
          facePt.x,
          facePt.y,
          Math.max(fw, fh) * 1.05
        );
        edgeShadow.addColorStop(0, 'rgba(14, 7, 26, 0)');
        edgeShadow.addColorStop(0.68, 'rgba(16, 8, 30, 0.14)');
        edgeShadow.addColorStop(0.88, 'rgba(14, 6, 28, 0.48)');
        edgeShadow.addColorStop(1, 'rgba(9, 4, 18, 0.82)');
        ctx.fillStyle = edgeShadow;
        ctx.fillRect(facePt.x - fw - 4, facePt.y - fh - 4, fw * 2 + 8, fh * 2 + 8);

        // 2) Цветовая интеграция: полупрозрачная тёмно-фиолетовая тень сверху от короны + деликатный фиолетовый рефлекс снизу по подбородку
        const lightTint = ctx.createLinearGradient(facePt.x, facePt.y - fh, facePt.x, facePt.y + fh);
        lightTint.addColorStop(0, 'rgba(26, 10, 48, 0.52)');
        lightTint.addColorStop(0.24, 'rgba(26, 10, 48, 0.14)');
        lightTint.addColorStop(0.55, 'rgba(26, 10, 48, 0.0)');
        lightTint.addColorStop(0.84, 'rgba(168, 85, 247, 0.10)');
        lightTint.addColorStop(1, 'rgba(192, 132, 252, 0.28)');
        ctx.fillStyle = lightTint;
        ctx.fillRect(facePt.x - fw - 4, facePt.y - fh - 4, fw * 2 + 8, fh * 2 + 8);
        ctx.restore();

        // Боковые защитные пластины-нащёчники шлема, ПЕРЕКРЫВАЮЩИЕ края лица!
        for (const side of [-1, 1]) {
          // Усиливаем видимость нащёчника на ближней стороне при повороте
          const sideEdgeX = facePt.x + side * fw * 0.92;
          const cheekOutX = hc.x + side * (helmW * 1.02);
          const cheekG = ctx.createLinearGradient(cheekOutX, facePt.y - fh * 0.5, sideEdgeX, facePt.y + fh * 0.7);
          cheekG.addColorStop(0, '#2c2340');
          cheekG.addColorStop(0.55, '#191326');
          cheekG.addColorStop(1, '#0b0812');
          ctx.fillStyle = cheekG;
          ctx.strokeStyle = '#7e22ce';
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.moveTo(cheekOutX, facePt.y - fh * 0.55);
          ctx.lineTo(sideEdgeX - side * fw * 0.06, facePt.y - fh * 0.44);
          ctx.quadraticCurveTo(
            sideEdgeX - side * fw * 0.16,
            facePt.y + fh * 0.24,
            facePt.x + side * fw * 0.42,
            facePt.y + fh * 0.92
          );
          ctx.lineTo(facePt.x + side * fw * 0.68, facePt.y + fh * 0.98);
          ctx.quadraticCurveTo(cheekOutX + side * 1.5 * scale, facePt.y + fh * 0.36, cheekOutX, facePt.y - fh * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Тёмная готическая корона-налобник поверх верхней кромки лица (перекрывает верх лба, не закрывая глаза!)
        const crownY = facePt.y - fh * 0.68;
        const crownW = Math.max(fw * 1.12, helmW * 0.96);
        const crownG = ctx.createLinearGradient(facePt.x - crownW, crownY - 14 * scale, facePt.x + crownW, crownY + 4 * scale);
        crownG.addColorStop(0, '#140f20');
        crownG.addColorStop(0.5, '#34264f');
        crownG.addColorStop(1, '#120d1c');
        ctx.fillStyle = crownG;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(facePt.x - crownW, crownY + 3.5 * scale);
        ctx.lineTo(facePt.x - crownW * 0.74, crownY - 11.5 * scale);
        ctx.lineTo(facePt.x - crownW * 0.36, crownY - 3.5 * scale);
        ctx.lineTo(facePt.x, crownY - 16.5 * scale);
        ctx.lineTo(facePt.x + crownW * 0.36, crownY - 3.5 * scale);
        ctx.lineTo(facePt.x + crownW * 0.74, crownY - 11.5 * scale);
        ctx.lineTo(facePt.x + crownW, crownY + 3.5 * scale);
        ctx.quadraticCurveTo(facePt.x, crownY - 1.5 * scale, facePt.x - crownW, crownY + 3.5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светящийся фиолетовый кристалл в центре короны
        ctx.fillStyle = '#f5d0fe';
        ctx.beginPath();
        ctx.moveTo(facePt.x, crownY - 10.5 * scale);
        ctx.lineTo(facePt.x + 2.8 * scale * faceScaleX, crownY - 5.5 * scale);
        ctx.lineTo(facePt.x, crownY - 1.5 * scale);
        ctx.lineTo(facePt.x - 2.8 * scale * faceScaleX, crownY - 5.5 * scale);
        ctx.closePath();
        ctx.fill();
      } else {
        // Повёрнут боком/спиной (faceCos <= 0.12): лицо полностью скрыто за затылком шлема и короной
        ctx.strokeStyle = '#33284a';
        ctx.lineWidth = 3.6 * scale;
        ctx.beginPath();
        ctx.moveTo(hc.x, hc.y - hr * 1.06);
        ctx.lineTo(hc.x, hc.y + hr * 0.96);
        ctx.stroke();

        // Затылочные пластины и обод короны сзади
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.62)';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y + 4 * scale, hr * 0.74, 0.32, _PI - 0.32);
        ctx.stroke();

        // Зубчатый обод короны на затылке
        ctx.fillStyle = '#1b142a';
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(hc.x - helmW * 0.96, hc.y - hr * 0.36);
        ctx.lineTo(hc.x - helmW * 0.5, hc.y - hr * 0.72);
        ctx.lineTo(hc.x, hc.y - hr * 0.56);
        ctx.lineTo(hc.x + helmW * 0.5, hc.y - hr * 0.72);
        ctx.lineTo(hc.x + helmW * 0.96, hc.y - hr * 0.36);
        ctx.lineTo(hc.x + helmW * 0.92, hc.y - hr * 0.18);
        ctx.lineTo(hc.x - helmW * 0.92, hc.y - hr * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Фиолетовая руна на затылке шлема
        ctx.fillStyle = '#d8b4fe';
        ctx.beginPath();
        ctx.moveTo(hc.x, hc.y - 5.5 * scale);
        ctx.lineTo(hc.x + 4.2 * scale, hc.y + 1 * scale);
        ctx.lineTo(hc.x, hc.y + 7.5 * scale);
        ctx.lineTo(hc.x - 4.2 * scale, hc.y + 1 * scale);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    };

    // Z-сортировка всех 3D-элементов модели Падшего Паладина
    const items = [
      { z: proj(-36, chestY - 8, -22).z, fn: () => drawWing(-1) },
      { z: proj(36, chestY - 8, -22).z, fn: () => drawWing(1) },
      { z: proj(0, chestY + 26, -20).z, fn: drawCape },
      { z: proj(-13, hipY, 0).z, fn: () => drawLeg(-1) },
      { z: proj(13, hipY, 0).z, fn: () => drawLeg(1) },
      { z: proj(-28, chestY + 28, 6).z, fn: () => drawArm(false) },
      { z: proj(30, chestY + 24, 16).z, fn: () => drawArm(true) },
      { z: proj(0, chestY, 0).z, fn: drawTorso },
      { z: proj(0, headY, 4).z + 1.0, fn: drawHead }
    ];
    items.sort((a, b) => a.z - b.z);
    for (const it of items) it.fn();

    // Финальный передний слой: поднимающиеся фиолетовые искры ауры вокруг модели
    ctx.save();
    for (let i = 0; i < 10; i++) {
      const ph = (time * (0.52 + (i % 3) * 0.15) + i * 0.29) % 1;
      const sx = cx + Math.sin(time * 1.85 + i * 2.1) * (44 + (i % 3) * 14) * scale;
      const sy = baseY - ph * 215 * scale;
      const a = Math.sin(ph * _PI) * 0.78;
      ctx.fillStyle = i % 2 === 0 ? `rgba(240, 171, 252, ${a.toFixed(3)})` : `rgba(168, 85, 247, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (1.7 + (i % 2) * 1.0) * scale, 0, _TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // ============================================================================
  // 360°-МОДЕЛЬ «WAXIDD» (СЕКРЕТНАЯ ГРУППА «СВОИ ГЕРОИ», 0 ctx.shadowBlur)
  // Реальное фото лица (assets/waxidd_face.jpg), поднятые медные гогглы,
  // пороховая бочка с живым фитилём за спиной, патронташ с 4 гранатами,
  // ручная чугунная мортира и красная шипастая бомба в руках.
  // ============================================================================
  function drawWaxiddFullBody(ctx, cx, baseY, scale, yaw, sinY, cosY, time, proj) {
    const _PI = Math.PI;
    const _TAU = _PI * 2;
    const INK = '#120a08';
    const breath = Math.sin(time * 2.6) * 2.4;
    const sway = Math.sin(time * 1.6) * 2.2;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
    const pulse2 = 0.5 + 0.5 * Math.sin(time * 7.4 + 1.3);
    const hipY = -66 + breath * 0.25;
    const chestY = -124 + breath;
    const headY = -164 + breath * 1.1;
    const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

    const drawGlow = (x, y, r, c0, c1, c2) => {
      if (r <= 0.5) return;
      const g = ctx.createRadialGradient(x, y, r * 0.05, x, y, r);
      g.addColorStop(0, c0);
      g.addColorStop(0.55, c1);
      g.addColorStop(1, c2 || 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, _TAU);
      ctx.fill();
    };

    const drawSegment = (p1, p2, w1, w2, fill, stroke, lw = 1.6) => {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x + nx * w1, p1.y + ny * w1);
      ctx.lineTo(p2.x + nx * w2, p2.y + ny * w2);
      ctx.lineTo(p2.x - nx * w2, p2.y - ny * w2);
      ctx.lineTo(p1.x - nx * w1, p1.y - ny * w1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    // 0. Тлеющая багрово-оранжевая аура углей у ног и тёплый жар за силуэтом
    ctx.save();
    drawGlow(
      cx,
      baseY - 104 * scale,
      98 * scale + pulse * 10,
      `rgba(255, 92, 34, ${(0.20 + pulse * 0.09).toFixed(3)})`,
      `rgba(154, 24, 16, ${(0.14 + pulse2 * 0.06).toFixed(3)})`,
      'rgba(0, 0, 0, 0)'
    );
    drawGlow(
      cx,
      baseY + 3,
      70 * scale + pulse * 7,
      `rgba(255, 118, 42, ${(0.28 + pulse * 0.12).toFixed(3)})`,
      `rgba(185, 28, 28, ${(0.16 + pulse2 * 0.07).toFixed(3)})`,
      'rgba(0, 0, 0, 0)'
    );
    // Внутреннее раскалённое кольцо углей на пьедестале
    ctx.strokeStyle = `rgba(255, 110, 40, ${(0.58 + pulse * 0.30).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, (45 + pulse * 4) * scale, (11.2 + pulse * 1.1) * scale, 0, 0, _TAU);
    ctx.stroke();

    // Внешнее прерывистое кольцо жара
    ctx.strokeStyle = `rgba(255, 190, 82, ${(0.36 + pulse2 * 0.28).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, (60 + pulse2 * 3.5) * scale, (14.6 + pulse2 * 1.0) * scale, 0, 0, _TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // Тлеющие угольки на пьедестале
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * _TAU + time * 0.25;
      const ux = cx + Math.cos(a) * (40 + (i % 3) * 8) * scale;
      const uy = baseY + 4 + Math.sin(a) * (9 + (i % 3) * 2) * scale;
      const uGlow = 0.45 + 0.55 * Math.sin(time * 5.2 + i * 1.7);
      ctx.fillStyle = `rgba(255, ${Math.round(90 + uGlow * 110)}, 36, ${(0.55 + uGlow * 0.4).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(ux, uy, 2.4 * scale, 1.3 * scale, 0, 0, _TAU);
      ctx.fill();
    }
    ctx.restore();

    // 1. Огромная пороховая бочка за спиной с железными обручами, черепом и живым шипящим фитилём
    const drawBarrel = () => {
      const bTop = proj(sway * 0.22 + 3, chestY - 26, -24);
      const bBot = proj(sway * 0.16 - 3, hipY + 4, -24);
      const bMid = { x: (bTop.x + bBot.x) * 0.5, y: (bTop.y + bBot.y) * 0.5 };
      const bRadX = halfW(21, 18.5);
      const bTilt = Math.atan2(bBot.y - bTop.y, bBot.x - bTop.x) - _PI * 0.5;
      const bLen = Math.hypot(bBot.x - bTop.x, bBot.y - bTop.y);

      ctx.save();
      ctx.translate(bMid.x, bMid.y);
      ctx.rotate(bTilt);

      const halfH = bLen * 0.5;
      const bulge = bRadX * 1.16;

      // Корпус деревянной прокопчённой бочки
      const woodG = ctx.createLinearGradient(-bulge, 0, bulge, 0);
      woodG.addColorStop(0, '#22100a');
      woodG.addColorStop(0.22, '#5c301c');
      woodG.addColorStop(0.5, '#7c4327');
      woodG.addColorStop(0.78, '#4d2616');
      woodG.addColorStop(1, '#1a0c08');
      ctx.fillStyle = woodG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-bRadX * 0.88, -halfH);
      ctx.quadraticCurveTo(-bulge, 0, -bRadX * 0.88, halfH);
      ctx.ellipse(0, halfH, bRadX * 0.88, 5.2 * scale, 0, _PI, 0, true);
      ctx.quadraticCurveTo(bulge, 0, bRadX * 0.88, -halfH);
      ctx.ellipse(0, -halfH, bRadX * 0.88, 5.2 * scale, 0, 0, _PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Вертикальные стыки деревянных клёпок
      ctx.strokeStyle = 'rgba(18, 8, 5, 0.55)';
      ctx.lineWidth = 1.1;
      for (const f of [-0.55, -0.18, 0.18, 0.55]) {
        ctx.beginPath();
        ctx.moveTo(bRadX * f * 0.85, -halfH + 2 * scale);
        ctx.quadraticCurveTo(bulge * f, 0, bRadX * f * 0.85, halfH - 2 * scale);
        ctx.stroke();
      }

      // Верхняя крышка бочки
      ctx.fillStyle = '#472415';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, -halfH, bRadX * 0.88, 5.2 * scale, 0, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      // 3 массивных железных обруча с заклёпками
      for (const ry of [-halfH * 0.68, 0, halfH * 0.68]) {
        const wAt = ry === 0 ? bulge * 0.99 : bRadX * 0.96;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6.0 * scale;
        ctx.beginPath();
        ctx.ellipse(0, ry, wAt, 4.2 * scale, 0, 0, _PI);
        ctx.stroke();

        const hoopG = ctx.createLinearGradient(-wAt, ry, wAt, ry);
        hoopG.addColorStop(0, '#2a2422');
        hoopG.addColorStop(0.35, '#8a7e76');
        hoopG.addColorStop(0.65, '#a89c92');
        hoopG.addColorStop(1, '#241f1e');
        ctx.strokeStyle = hoopG;
        ctx.lineWidth = 3.4 * scale;
        ctx.beginPath();
        ctx.ellipse(0, ry, wAt, 4.2 * scale, 0, 0, _PI);
        ctx.stroke();

        // Металлические заклёпки на обруче
        ctx.fillStyle = '#d6cbc2';
        for (const rx of [-wAt * 0.55, 0, wAt * 0.55]) {
          ctx.beginPath();
          ctx.arc(rx, ry + 3.2 * scale, 1.2 * scale, 0, _TAU);
          ctx.fill();
        }
      }

      // Знак опасности / череп-бомба на задней стенке бочки (виден со спины и в профиль)
      if (cosY < 0.42) {
        const signAlpha = Math.min(1, (0.42 - cosY) * 2.2);
        ctx.save();
        ctx.globalAlpha = signAlpha;
        // Красный треугольник/ромб опасности
        ctx.fillStyle = '#b91c1c';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -12 * scale);
        ctx.lineTo(11 * scale, 6 * scale);
        ctx.lineTo(-11 * scale, 6 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Стилизованный черепок внутри знака
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(0, -2.5 * scale, 4.2 * scale, 0, _TAU);
        ctx.fill();
        ctx.fillRect(-2.4 * scale, 0.5 * scale, 4.8 * scale, 3.0 * scale);
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.arc(-1.6 * scale, -3.0 * scale, 1.1 * scale, 0, _TAU);
        ctx.arc(1.6 * scale, -3.0 * scale, 1.1 * scale, 0, _TAU);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();

      // Живой шипящий фитиль сверху бочки (в мировых экранных координатах, чтобы пламя и дым всегда шли вверх!)
      const fuseBase = proj(sway * 0.22 + 5, chestY - 28, -24);
      const fuseWave = Math.sin(time * 7.5) * 3.2 * scale;
      const fuseMid = { x: fuseBase.x + 6 * scale + fuseWave * 0.4, y: fuseBase.y - 11 * scale };
      const fuseTip = { x: fuseBase.x + 12 * scale + fuseWave, y: fuseBase.y - 19 * scale };

      ctx.save();
      // Плетёный шнур фитиля
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fuseBase.x, fuseBase.y);
      ctx.quadraticCurveTo(fuseMid.x, fuseMid.y, fuseTip.x, fuseTip.y);
      ctx.stroke();
      ctx.strokeStyle = '#c2a684';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.moveTo(fuseBase.x, fuseBase.y);
      ctx.quadraticCurveTo(fuseMid.x, fuseMid.y, fuseTip.x, fuseTip.y);
      ctx.stroke();

      // Клубы дыма, поднимающиеся от фитиля
      for (let i = 0; i < 5; i++) {
        const ph = (time * 0.85 + i * 0.2) % 1;
        const smX = fuseTip.x + Math.sin(time * 2.4 + i * 1.9) * (6 + ph * 10) * scale;
        const smY = fuseTip.y - ph * 34 * scale;
        const smR = (3.2 + ph * 6.5) * scale;
        ctx.fillStyle = `rgba(92, 82, 78, ${((1 - ph) * 0.34).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(smX, smY, smR, 0, _TAU);
        ctx.fill();
      }

      // Огненный ореол и ядро пламени на кончике фитиля
      drawGlow(
        fuseTip.x,
        fuseTip.y,
        (16 + pulse2 * 6) * scale,
        'rgba(255, 248, 196, 0.92)',
        'rgba(255, 108, 32, 0.45)',
        'rgba(220, 38, 38, 0)'
      );
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(fuseTip.x, fuseTip.y, (3.2 + pulse2 * 1.2) * scale, 0, _TAU);
      ctx.fill();

      // Разлетающиеся оранжевые искры от фитиля
      for (let i = 0; i < 7; i++) {
        const sp = (time * 2.6 + i * 0.143) % 1;
        const ang = -_PI * 0.5 + Math.sin(i * 2.7 + Math.floor(time * 2.6 + i * 0.143)) * 1.45;
        const distSp = sp * (16 + (i % 3) * 7) * scale;
        const sx = fuseTip.x + Math.cos(ang) * distSp;
        const sy = fuseTip.y + Math.sin(ang) * distSp + sp * sp * 10 * scale;
        const alpha = (1 - sp) * 0.95;
        ctx.fillStyle = i % 2 === 0 ? `rgba(255, 224, 110, ${alpha.toFixed(3)})` : `rgba(255, 92, 34, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (1.8 - sp * 1.1) * scale, 0, _TAU);
        ctx.fill();
      }
      ctx.restore();
    };

    // 2. Прокопчённый тяжёлый кожаный плащ подрывника с багровой подкладкой
    const drawCoat = () => {
      const wave = Math.sin(time * 2.3) * 3.4;
      const shL = proj(-22 + sway * 0.3, chestY - 2, -11);
      const shR = proj(22 + sway * 0.3, chestY - 2, -11);
      const midL = proj(-25 + wave * 0.28, hipY + 10, -17);
      const midR = proj(25 + wave * 0.28, hipY + 10, -17);
      const hemL = proj(-30 + wave * 0.55, -14, -22);
      const hemML = proj(-12 + wave * 0.72, -8, -24);
      const hemM = proj(0 + wave * 0.85, -17, -25);
      const hemMR = proj(13 + wave * 0.7, -9, -24);
      const hemR = proj(29 + wave * 0.5, -15, -21);

      ctx.save();
      // Тёмно-багровая подкладка плаща
      ctx.fillStyle = '#471313';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(shL.x - 1.5 * scale, shL.y + 2 * scale);
      ctx.lineTo(shR.x + 1.5 * scale, shR.y + 2 * scale);
      ctx.quadraticCurveTo(midR.x + 2 * scale, midR.y + 3 * scale, hemR.x + 2 * scale, hemR.y + 3 * scale);
      ctx.lineTo(hemMR.x, hemMR.y + 3 * scale);
      ctx.lineTo(hemM.x, hemM.y + 3 * scale);
      ctx.lineTo(hemML.x, hemML.y + 3 * scale);
      ctx.lineTo(hemL.x - 2 * scale, hemL.y + 3 * scale);
      ctx.quadraticCurveTo(midL.x - 2 * scale, midL.y + 3 * scale, shL.x - 1.5 * scale, shL.y + 2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Основной прокопчённый кожаный плащ
      const cg = ctx.createLinearGradient(cx, shL.y, cx, hemML.y);
      cg.addColorStop(0, '#3a221c');
      cg.addColorStop(0.52, '#241410');
      cg.addColorStop(1, '#120a08');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#7c3a22';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(shL.x, shL.y);
      ctx.lineTo(shR.x, shR.y);
      ctx.quadraticCurveTo(midR.x, midR.y, hemR.x, hemR.y);
      ctx.lineTo(hemMR.x, hemMR.y);
      ctx.lineTo(hemM.x, hemM.y);
      ctx.lineTo(hemML.x, hemML.y);
      ctx.lineTo(hemL.x, hemL.y);
      ctx.quadraticCurveTo(midL.x, midL.y, shL.x, shL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Складки кожи и отблеск огня по подолу
      for (const f of [0.24, 0.5, 0.76]) {
        const sx = shL.x + (shR.x - shL.x) * f;
        const sy = shL.y + (shR.y - shL.y) * f + 6 * scale;
        const ex = hemL.x + (hemR.x - hemL.x) * f;
        const ey = hemL.y + (hemR.y - hemL.y) * f - 7 * scale;
        ctx.strokeStyle = 'rgba(10, 5, 4, 0.65)';
        ctx.lineWidth = 1.8 * scale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.restore();
    };

    // 3. Ноги и тяжёлые сапоги сапёра с металлическими носками
    const drawLeg = (side) => {
      const hip = proj(side * 11.5, hipY, 0);
      const knee = proj(side * 13, hipY + 32, 3);
      const foot = proj(side * 13.5, -4, 4);
      const toe = proj(side * 14.5, -2, 16);

      ctx.save();
      drawSegment(hip, knee, 9.4 * scale, 8.0 * scale, '#2b1c17', INK, 1.8);
      drawSegment(knee, foot, 8.2 * scale, 7.4 * scale, '#1e1310', INK, 1.8);

      // Кожаный наколенник с медной заклёпкой
      ctx.fillStyle = '#4a2b1e';
      ctx.strokeStyle = '#b46938';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.ellipse(knee.x, knee.y, 6.2 * scale, 6.8 * scale, 0, 0, _TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2a359';
      ctx.beginPath();
      ctx.arc(knee.x, knee.y, 1.7 * scale, 0, _TAU);
      ctx.fill();

      // Сапог с кованым металлическим носком
      drawSegment(foot, toe, 7.6 * scale, 5.4 * scale, '#211612', INK, 1.6);
      const capG = ctx.createRadialGradient(toe.x - 1 * scale, toe.y - 2 * scale, 1, toe.x, toe.y, 6.2 * scale);
      capG.addColorStop(0, '#a89f96');
      capG.addColorStop(0.6, '#574e48');
      capG.addColorStop(1, '#1e1917');
      ctx.fillStyle = capG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(toe.x, toe.y, 5.6 * scale, 4.2 * scale, 0, 0, _TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // 4. Торс: прокопчённый жилет подрывника, перевязь-патронташ с 4 красными гранатами и медные наплечники
    const drawTorso = () => {
      const shL = proj(-24 + sway * 0.3, chestY - 2, 0);
      const shR = proj(24 + sway * 0.3, chestY - 2, 0);
      const wL = proj(-16.5 + sway * 0.15, hipY + 4, 0);
      const wR = proj(16.5 + sway * 0.15, hipY + 4, 0);

      ctx.save();
      const tg = ctx.createLinearGradient(shL.x, shL.y, shR.x, wR.y);
      tg.addColorStop(0, '#1c100d');
      tg.addColorStop(0.35, '#42261d');
      tg.addColorStop(0.65, '#543225');
      tg.addColorStop(1, '#180e0b');
      ctx.fillStyle = tg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(shL.x, shL.y);
      ctx.lineTo(shR.x, shR.y);
      ctx.lineTo(wR.x, wR.y);
      ctx.lineTo(wL.x, wL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Плечевые ремни-лямки, держащие пороховую бочку
      for (const side of [-1, 1]) {
        const sTop = proj(side * 14 + sway * 0.28, chestY - 2, 7 * (cosY >= 0 ? 1 : -1));
        const sBot = proj(side * 12 + sway * 0.18, hipY - 2, 8 * (cosY >= 0 ? 1 : -1));
        ctx.strokeStyle = '#1c110d';
        ctx.lineWidth = 4.6 * scale;
        ctx.beginPath();
        ctx.moveTo(sTop.x, sTop.y);
        ctx.lineTo(sBot.x, sBot.y);
        ctx.stroke();
        ctx.strokeStyle = '#6e4028';
        ctx.lineWidth = 2.2 * scale;
        ctx.beginPath();
        ctx.moveTo(sTop.x, sTop.y);
        ctx.lineTo(sBot.x, sBot.y);
        ctx.stroke();
      }

      // Спереди: прокопчённый лацкан, перевязь-патронташ через грудь с 4 красными гранатами и пояс с латунной пряжкой
      if (cosY > -0.25) {
        const vis = Math.max(0.28, cosY);

        // Диагональная кожаная перевязь-патронташ (от левого плеча к правому бедру)
        const bStart = proj(-18 + sway * 0.28, chestY + 2, 10);
        const bEnd = proj(16 + sway * 0.16, hipY - 4, 10.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8.2 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bStart.x, bStart.y);
        ctx.lineTo(bEnd.x, bEnd.y);
        ctx.stroke();
        ctx.strokeStyle = '#5c341f';
        ctx.lineWidth = 5.0 * scale;
        ctx.beginPath();
        ctx.moveTo(bStart.x, bStart.y);
        ctx.lineTo(bEnd.x, bEnd.y);
        ctx.stroke();

        // 4 красные гранаты/бомбы на перевязи!
        for (let g = 0; g < 4; g++) {
          const f = 0.14 + g * 0.24;
          const gx = bStart.x + (bEnd.x - bStart.x) * f;
          const gy = bStart.y + (bEnd.y - bStart.y) * f;
          const gr = 4.6 * scale;
          const gg = ctx.createRadialGradient(gx - 1.4 * scale, gy - 1.6 * scale, 0.8, gx, gy, gr);
          gg.addColorStop(0, '#ff6b57');
          gg.addColorStop(0.55, '#dc2626');
          gg.addColorStop(1, '#5c0b0b');
          ctx.fillStyle = gg;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(gx, gy, gr, 0, _TAU);
          ctx.fill();
          ctx.stroke();

          // Латунный колпачок и чека гранаты
          ctx.fillStyle = '#d99b43';
          ctx.fillRect(gx - 1.6 * scale, gy - gr - 2.0 * scale, 3.2 * scale, 2.4 * scale);
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(gx - 1.3 * scale, gy - 1.3 * scale, 1.1 * scale, 0, _TAU);
          ctx.fill();
        }

        // Массивный пояс подрывника с латунной пряжкой
        const beltL = proj(-17, hipY + 2, 8);
        const beltR = proj(17, hipY + 2, 8);
        const beltC = proj(0, hipY + 2, 11.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8.4 * scale;
        ctx.beginPath();
        ctx.moveTo(beltL.x, beltL.y);
        ctx.lineTo(beltR.x, beltR.y);
        ctx.stroke();
        ctx.strokeStyle = '#3b2116';
        ctx.lineWidth = 5.2 * scale;
        ctx.beginPath();
        ctx.moveTo(beltL.x, beltL.y);
        ctx.lineTo(beltR.x, beltR.y);
        ctx.stroke();

        // Латунная пряжка
        ctx.fillStyle = '#c88738';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.rect(beltC.x - 5.2 * scale * vis, beltC.y - 4.4 * scale, 10.4 * scale * vis, 8.8 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4a1b12';
        ctx.fillRect(beltC.x - 2.4 * scale * vis, beltC.y - 2.0 * scale, 4.8 * scale * vis, 4.0 * scale);
      }

      // Медные наплечники сапёра с заклёпками и следами копоти
      for (const side of [-1, 1]) {
        const p = proj(side * 25.5 + sway * 0.3, chestY + 2, 0);
        const pg = ctx.createRadialGradient(p.x - side * 2 * scale, p.y - 4 * scale, 1.5, p.x, p.y, 15 * scale);
        pg.addColorStop(0, '#e39d52');
        pg.addColorStop(0.5, '#8c4b24');
        pg.addColorStop(1, '#26130b');
        ctx.fillStyle = pg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 1 * scale, 11.5 * scale, 9.2 * scale, side * 0.25, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Обод и медные заклёпки
        ctx.strokeStyle = '#f0b66c';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 1 * scale, 8.5 * scale, 6.4 * scale, side * 0.25, 0, _PI);
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(p.x - side * 4 * scale, p.y + 2 * scale, 1.3 * scale, 0, _TAU);
        ctx.arc(p.x + side * 4 * scale, p.y + 2 * scale, 1.3 * scale, 0, _TAU);
        ctx.fill();
      }
      ctx.restore();
    };

    // 5. Руки в толстых перчатках сапёра: справа — ручная чугунная мортира, слева — красная шипастая бомба!
    const drawArm = (isRight) => {
      const side = isRight ? 1 : -1;
      const sh = proj(side * 24.5 + sway * 0.3, chestY + 4, 0);
      const elb = proj(side * 30.5 + sway * 0.24, chestY + 32, isRight ? 9 : 6);
      const hand = proj(side * 27.5 + sway * 0.2, chestY + 52, isRight ? 18 : 14);

      ctx.save();
      drawSegment(sh, elb, 7.2 * scale, 6.2 * scale, '#361f18', INK, 1.7);
      drawSegment(elb, hand, 6.6 * scale, 5.8 * scale, '#2b1913', '#8c4b24', 1.5);

      // Толстая кожаная крага-перчатка сапёра с медной манжетой
      ctx.fillStyle = '#8c4b24';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(elb.x + (hand.x - elb.x) * 0.65, elb.y + (hand.y - elb.y) * 0.65, 5.5 * scale, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1f120e';
      ctx.strokeStyle = '#c88738';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 6.6 * scale, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      if (isRight) {
        // РУЧНАЯ ЧУГУННАЯ МОРТИРА / БОМБОМЁТ в правой руке
        const butt = proj(side * 20 + sway * 0.18, chestY + 66, 2);
        const muzzle = proj(side * 37 + sway * 0.24, chestY + 36, 40);
        const ang = Math.atan2(muzzle.y - butt.y, muzzle.x - butt.x);
        const len = Math.hypot(muzzle.x - butt.x, muzzle.y - butt.y);

        ctx.save();
        ctx.translate(butt.x, butt.y);
        ctx.rotate(ang);

        // Деревянная рукоять-приклад
        ctx.fillStyle = '#5c311b';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.rect(-6 * scale, -4.5 * scale, 16 * scale, 9 * scale);
        ctx.fill();
        ctx.stroke();

        // Массивный чугунный ствол мортиры с расширением к дулу
        const gunG = ctx.createLinearGradient(0, -11 * scale, 0, 11 * scale);
        gunG.addColorStop(0, '#1c1918');
        gunG.addColorStop(0.35, '#4b4441');
        gunG.addColorStop(0.65, '#332d2b');
        gunG.addColorStop(1, '#120f0e');
        ctx.fillStyle = gunG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.85;
        ctx.beginPath();
        ctx.moveTo(6 * scale, -7.2 * scale);
        ctx.lineTo(len - 5 * scale, -9.8 * scale);
        ctx.lineTo(len + 3 * scale, -12.0 * scale);
        ctx.lineTo(len + 3 * scale, 12.0 * scale);
        ctx.lineTo(len - 5 * scale, 9.8 * scale);
        ctx.lineTo(6 * scale, 7.2 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Медные стяжные кольца на стволе
        for (const f of [0.32, 0.66, 0.94]) {
          const rx = 6 * scale + (len - 6 * scale) * f;
          const rh = (7.6 + f * 3.0) * scale;
          ctx.fillStyle = '#b46938';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.1;
          ctx.fillRect(rx - 2.2 * scale, -rh, 4.4 * scale, rh * 2);
          ctx.strokeRect(rx - 2.2 * scale, -rh, 4.4 * scale, rh * 2);
        }

        // Светящиеся огненные руны на стволе
        ctx.strokeStyle = `rgba(255, 132, 46, ${(0.62 + pulse * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(len * 0.42, -3.5 * scale);
        ctx.lineTo(len * 0.52, 0);
        ctx.lineTo(len * 0.42, 3.5 * scale);
        ctx.moveTo(len * 0.56, -2.5 * scale);
        ctx.lineTo(len * 0.62, 2.5 * scale);
        ctx.stroke();

        // Тлеющее раскалённое дуло мортиры
        ctx.fillStyle = '#140908';
        ctx.beginPath();
        ctx.ellipse(len + 2.5 * scale, 0, 3.6 * scale, 9.2 * scale, 0, 0, _TAU);
        ctx.fill();
        drawGlow(
          len + 3.5 * scale,
          0,
          (13 + pulse * 4) * scale,
          `rgba(255, 196, 86, ${(0.72 + pulse * 0.22).toFixed(3)})`,
          'rgba(255, 76, 28, 0.34)',
          'rgba(0, 0, 0, 0)'
        );
        ctx.restore();
      } else {
        // КРАСНАЯ ШИПАСТАЯ БОМБА с горящим фитилём в левой руке!
        const bombPt = proj(side * 29 + sway * 0.2, chestY + 46, 20);
        const br = 9.5 * scale;

        // Острые стальные шипы вокруг красной бомбы
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#3b0a0a';
        ctx.lineWidth = 1.0;
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * _TAU + time * 0.8;
          const x0 = bombPt.x + Math.cos(a - 0.16) * (br * 0.82);
          const y0 = bombPt.y + Math.sin(a - 0.16) * (br * 0.82);
          const x1 = bombPt.x + Math.cos(a) * (br + 5.0 * scale);
          const y1 = bombPt.y + Math.sin(a) * (br + 5.0 * scale);
          const x2 = bombPt.x + Math.cos(a + 0.16) * (br * 0.82);
          const y2 = bombPt.y + Math.sin(a + 0.16) * (br * 0.82);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Багрово-красный металлический корпус бомбы
        const bg = ctx.createRadialGradient(bombPt.x - 3 * scale, bombPt.y - 3 * scale, 1.5, bombPt.x, bombPt.y, br);
        bg.addColorStop(0, '#ff6b6b');
        bg.addColorStop(0.5, '#dc2626');
        bg.addColorStop(1, '#450a0a');
        ctx.fillStyle = bg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bombPt.x, bombPt.y, br, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Металлический блик
        ctx.fillStyle = 'rgba(255, 224, 224, 0.72)';
        ctx.beginPath();
        ctx.arc(bombPt.x - 3.2 * scale, bombPt.y - 3.2 * scale, 2.4 * scale, 0, _TAU);
        ctx.fill();

        // Горящий фитиль бомбы в руке
        const bfTipX = bombPt.x - 4 * scale + Math.sin(time * 9) * 1.6 * scale;
        const bfTipY = bombPt.y - br - 8 * scale;
        ctx.strokeStyle = '#d6b88e';
        ctx.lineWidth = 2.0 * scale;
        ctx.beginPath();
        ctx.moveTo(bombPt.x, bombPt.y - br + 1 * scale);
        ctx.quadraticCurveTo(bombPt.x - 5 * scale, bombPt.y - br - 4 * scale, bfTipX, bfTipY);
        ctx.stroke();

        drawGlow(
          bfTipX,
          bfTipY,
          (11 + pulse2 * 4) * scale,
          'rgba(255, 250, 190, 0.92)',
          'rgba(255, 92, 32, 0.42)',
          'rgba(0, 0, 0, 0)'
        );
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(bfTipX, bfTipY, 2.5 * scale, 0, _TAU);
        ctx.fill();
      }

      ctx.restore();
    };

    // 6. Голова Waxidd: реальное фото лица (assets/waxidd_face.jpg), тёмный капюшон/шлем сапёра,
    // растрёпанные пряди волос и поднятые медные гогглы поверх лба!
    const drawHead = () => {
      const hc = proj(sway * 0.34, headY, 2);
      const hr = 18.8 * scale;
      const helmW = halfW(18.6, 17.8);

      ctx.save();

      // Прокопчённый высокий воротник и шея
      const neckBot = proj(sway * 0.32, chestY - 2, 1);
      drawSegment(neckBot, hc, 11.4 * scale, 9.2 * scale, '#241410', INK, 1.6);

      // Задний/внешний контур тёмного кожаного капюшона-шлема сапёра
      const helmG = ctx.createRadialGradient(hc.x - 4 * scale, hc.y - 6 * scale, 2, hc.x, hc.y, hr * 1.2);
      helmG.addColorStop(0, '#4f3327');
      helmG.addColorStop(0.55, '#2a1914');
      helmG.addColorStop(1, '#100907');
      ctx.fillStyle = helmG;
      ctx.strokeStyle = '#7c4327';
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.ellipse(hc.x, hc.y, helmW * 1.05, hr * 1.12, 0, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      // Честная 360°-перспектива лица: faceCos > 0.12 -> вписано внутри шлема; <= 0.12 -> скрыто за затылком
      const faceCos = cosY;
      if (faceCos > 0.12) {
        const faceScaleX = faceCos;
        const facePt = proj(sway * 0.34, headY + 2.0, 8.8);
        const fw = 15.2 * scale * faceScaleX;
        const fh = 18.0 * scale;

        // Анатомический овал лица
        const traceFaceMask = () => {
          ctx.beginPath();
          ctx.moveTo(facePt.x, facePt.y - fh * 0.90);
          ctx.bezierCurveTo(
            facePt.x + fw * 0.94, facePt.y - fh * 0.86,
            facePt.x + fw * 1.04, facePt.y - fh * 0.16,
            facePt.x + fw * 0.84, facePt.y + fh * 0.35
          );
          ctx.bezierCurveTo(
            facePt.x + fw * 0.64, facePt.y + fh * 0.78,
            facePt.x + fw * 0.28, facePt.y + fh * 0.98,
            facePt.x, facePt.y + fh * 1.00
          );
          ctx.bezierCurveTo(
            facePt.x - fw * 0.28, facePt.y + fh * 0.98,
            facePt.x - fw * 0.64, facePt.y + fh * 0.78,
            facePt.x - fw * 0.84, facePt.y + fh * 0.35
          );
          ctx.bezierCurveTo(
            facePt.x - fw * 1.04, facePt.y - fh * 0.16,
            facePt.x - fw * 0.94, facePt.y - fh * 0.86,
            facePt.x, facePt.y - fh * 0.90
          );
          ctx.closePath();
        };

        ctx.save();
        traceFaceMask();
        ctx.fillStyle = '#120a08';
        ctx.fill();
        ctx.clip();

        if (waxiddFaceImg.complete && waxiddFaceImg.naturalWidth > 0) {
          const imgShiftX = -sinY * fw * 0.14;
          ctx.drawImage(
            waxiddFaceImg,
            facePt.x - fw * 1.14 + imgShiftX,
            facePt.y - fh * 1.04,
            fw * 2.28,
            fh * 2.08
          );
        } else {
          ctx.fillStyle = '#3d2a22';
          ctx.fillRect(facePt.x - fw, facePt.y - fh, fw * 2, fh * 2);
        }

        // 1) Мягкая краевая тень от капюшона по периметру клипа (центр лица остаётся чистым!)
        const edgeShadow = ctx.createRadialGradient(
          facePt.x,
          facePt.y + fh * 0.04,
          Math.min(fw, fh) * 0.56,
          facePt.x,
          facePt.y,
          Math.max(fw, fh) * 1.05
        );
        edgeShadow.addColorStop(0, 'rgba(20, 9, 6, 0)');
        edgeShadow.addColorStop(0.68, 'rgba(22, 10, 6, 0.14)');
        edgeShadow.addColorStop(0.88, 'rgba(18, 8, 5, 0.46)');
        edgeShadow.addColorStop(1, 'rgba(12, 5, 3, 0.80)');
        ctx.fillStyle = edgeShadow;
        ctx.fillRect(facePt.x - fw - 4, facePt.y - fh - 4, fw * 2 + 8, fh * 2 + 8);

        // 2) Тёплый огненно-янтарный контровой рефлекс от фитиля и копоти по краю лица
        const fireTint = ctx.createLinearGradient(facePt.x - fw, facePt.y - fh, facePt.x + fw, facePt.y + fh);
        fireTint.addColorStop(0, 'rgba(36, 14, 8, 0.44)');
        fireTint.addColorStop(0.28, 'rgba(36, 14, 8, 0.08)');
        fireTint.addColorStop(0.62, 'rgba(255, 118, 36, 0.0)');
        fireTint.addColorStop(0.86, 'rgba(255, 128, 42, 0.16)');
        fireTint.addColorStop(1, 'rgba(255, 168, 64, 0.34)');
        ctx.fillStyle = fireTint;
        ctx.fillRect(facePt.x - fw - 4, facePt.y - fh - 4, fw * 2 + 8, fh * 2 + 8);
        ctx.restore();

        // Растрёпанные тёмные пряди волос по бокам и кожаные боковины шлема/капюшона
        for (const side of [-1, 1]) {
          const sideEdgeX = facePt.x + side * fw * 0.90;
          const outX = hc.x + side * (helmW * 1.06);

          // Боковые кожаные нащёчники-клапаны шлема
          ctx.fillStyle = '#291812';
          ctx.strokeStyle = '#6e3d24';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(outX, facePt.y - fh * 0.56);
          ctx.lineTo(sideEdgeX - side * fw * 0.04, facePt.y - fh * 0.46);
          ctx.quadraticCurveTo(
            sideEdgeX - side * fw * 0.10,
            facePt.y + fh * 0.25,
            facePt.x + side * fw * 0.52,
            facePt.y + fh * 0.94
          );
          ctx.lineTo(facePt.x + side * fw * 0.78, facePt.y + fh * 0.98);
          ctx.quadraticCurveTo(outX + side * 2 * scale, facePt.y + fh * 0.35, outX, facePt.y - fh * 0.56);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Растрёпанные пряди волос, выбивающиеся у висков
          ctx.fillStyle = '#1b1210';
          ctx.strokeStyle = '#0c0706';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(sideEdgeX, facePt.y - fh * 0.55);
          ctx.lineTo(sideEdgeX - side * 4.5 * scale * faceScaleX, facePt.y - fh * 0.18);
          ctx.lineTo(sideEdgeX + side * 1.2 * scale, facePt.y - fh * 0.05);
          ctx.lineTo(sideEdgeX - side * 3.0 * scale * faceScaleX, facePt.y + fh * 0.18);
          ctx.lineTo(sideEdgeX + side * 2.2 * scale, facePt.y + fh * 0.08);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // ПОДНЯТЫЕ МЕДНЫЕ ГОГГЛЫ (очки сапёра) ПОВЕРХ ЛБА (не закрывают лицо и глаза!)
        const gogY = facePt.y - fh * 0.78;
        const gogSpan = Math.max(fw * 0.56, 6.5 * scale * faceScaleX);
        const lensRx = Math.max(3.6 * scale, 6.2 * scale * faceScaleX);
        const lensRy = 5.4 * scale;

        // Кожаный ремешок гогглов по ободу шлема
        ctx.strokeStyle = '#3b2114';
        ctx.lineWidth = 4.4 * scale;
        ctx.beginPath();
        ctx.moveTo(hc.x - helmW * 1.02, gogY + 1.5 * scale);
        ctx.quadraticCurveTo(facePt.x, gogY - 2.5 * scale, hc.x + helmW * 1.02, gogY + 1.5 * scale);
        ctx.stroke();

        // Медная переносица
        ctx.strokeStyle = '#c88738';
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        ctx.moveTo(facePt.x - gogSpan * 0.36, gogY);
        ctx.lineTo(facePt.x + gogSpan * 0.36, gogY);
        ctx.stroke();

        // Две медные оправы с оранжево-красными линзами и заклёпками
        for (const side of [-1, 1]) {
          const lx = facePt.x + side * gogSpan * 0.82;
          // Медный обод
          const rimG = ctx.createRadialGradient(lx - 1.5 * scale, gogY - 2 * scale, 1, lx, gogY, lensRy * 1.3);
          rimG.addColorStop(0, '#f3b768');
          rimG.addColorStop(0.55, '#a85d28');
          rimG.addColorStop(1, '#3b1c0e');
          ctx.fillStyle = rimG;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(lx, gogY, lensRx + 2.0 * scale, lensRy + 1.8 * scale, 0, 0, _TAU);
          ctx.fill();
          ctx.stroke();

          // Оранжево-красная линза с огненным градиентом
          const lensG = ctx.createRadialGradient(lx - 1.2 * scale, gogY - 1.5 * scale, 0.8, lx, gogY, lensRy);
          lensG.addColorStop(0, '#fde047');
          lensG.addColorStop(0.42, '#ff6b2b');
          lensG.addColorStop(0.85, '#b91c1c');
          lensG.addColorStop(1, '#450a0a');
          ctx.fillStyle = lensG;
          ctx.beginPath();
          ctx.ellipse(lx, gogY, lensRx, lensRy, 0, 0, _TAU);
          ctx.fill();

          // Стеклянный блик на линзе
          ctx.fillStyle = 'rgba(255, 251, 235, 0.85)';
          ctx.beginPath();
          ctx.ellipse(lx - lensRx * 0.32, gogY - lensRy * 0.34, lensRx * 0.28, lensRy * 0.22, -0.35, 0, _TAU);
          ctx.fill();

          // Медная заклёпка на оправе
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(lx + side * (lensRx + 0.9 * scale), gogY, 1.1 * scale, 0, _TAU);
          ctx.fill();
        }
      } else {
        // Повёрнут боком/спиной (faceCos <= 0.12): лицо полностью скрыто за кожаным шлемом/капюшоном сапёра
        // Прошитый центральный шов кожаного шлема
        ctx.strokeStyle = '#5c3420';
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        ctx.moveTo(hc.x, hc.y - hr * 1.08);
        ctx.lineTo(hc.x, hc.y + hr * 0.98);
        ctx.stroke();

        // Ремешок от гогглов на затылке с латунной пряжкой
        ctx.strokeStyle = '#1c100c';
        ctx.lineWidth = 5.2 * scale;
        ctx.beginPath();
        ctx.moveTo(hc.x - helmW * 1.0, hc.y - hr * 0.38);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.24, hc.x + helmW * 1.0, hc.y - hr * 0.38);
        ctx.stroke();
        ctx.strokeStyle = '#633822';
        ctx.lineWidth = 2.8 * scale;
        ctx.beginPath();
        ctx.moveTo(hc.x - helmW * 1.0, hc.y - hr * 0.38);
        ctx.quadraticCurveTo(hc.x, hc.y - hr * 0.24, hc.x + helmW * 1.0, hc.y - hr * 0.38);
        ctx.stroke();

        // Латунная застёжка ремешка на затылке
        ctx.fillStyle = '#c88738';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.fillRect(hc.x - 4.2 * scale, hc.y - hr * 0.38 - 2.6 * scale, 8.4 * scale, 5.2 * scale);
        ctx.strokeRect(hc.x - 4.2 * scale, hc.y - hr * 0.38 - 2.6 * scale, 8.4 * scale, 5.2 * scale);

        // Выбивающиеся тёмные пряди волос сзади под краем шлема
        ctx.fillStyle = '#1a110e';
        for (const ox of [-8, -2, 4, 9]) {
          ctx.beginPath();
          ctx.moveTo(hc.x + ox * scale, hc.y + hr * 0.78);
          ctx.lineTo(hc.x + (ox + 1.8) * scale, hc.y + hr * 1.24);
          ctx.lineTo(hc.x + (ox - 2.2) * scale, hc.y + hr * 1.14);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    };

    // Z-сортировка всех 3D-элементов модели Waxidd
    const items = [
      { z: proj(0, chestY - 2, -24).z, fn: drawBarrel },
      { z: proj(0, chestY + 26, -18).z, fn: drawCoat },
      { z: proj(-12, hipY, 0).z, fn: () => drawLeg(-1) },
      { z: proj(12, hipY, 0).z, fn: () => drawLeg(1) },
      { z: proj(-28, chestY + 28, 12).z, fn: () => drawArm(false) },
      { z: proj(30, chestY + 24, 18).z, fn: () => drawArm(true) },
      { z: proj(0, chestY, 0).z, fn: drawTorso },
      { z: proj(0, headY, 4).z + 1.0, fn: drawHead }
    ];
    items.sort((a, b) => a.z - b.z);
    for (const it of items) it.fn();

    // Финальный передний слой: живые взлетающие багрово-оранжевые искры вокруг Waxidd
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const ph = (time * (0.58 + (i % 3) * 0.16) + i * 0.23) % 1;
      const sx = cx + Math.sin(time * 2.0 + i * 2.2) * (42 + (i % 3) * 14) * scale;
      const sy = baseY - ph * 220 * scale;
      const a = Math.sin(ph * _PI) * 0.82;
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(255, 224, 110, ${a.toFixed(3)})`
          : i % 3 === 1
            ? `rgba(255, 108, 36, ${a.toFixed(3)})`
            : `rgba(220, 38, 38, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (1.6 + (i % 2) * 1.1) * scale, 0, _TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // ============================================================================
  // 360°-МОДЕЛЬ «STYLENISMO» (ПОВЕЛИТЕЛЬ ГРАВИТАЦИИ, 0 ctx.shadowBlur)
  // Левитация над гравитационной воронкой искажения с парящими крошками,
  // реальное фото лица (assets/stylenismo_face.jpg) без шлема в обрамлении
  // растрёпанной русой причёски, рунический нимб сингулярности, длинный
  // обсидиановый плащ-пальто с серебряно-фиолетовой вышивкой и аметистовой
  // подкладкой, мини-чёрная дыра в правой ладони, поток грави-колец в левой
  // и 4 огранённых обсидиановых осколка-монолита на 3D-орбитах с Z-сортировкой.
  // ============================================================================
  function drawStylenismoFullBody(ctx, cx, baseY, scale, yaw, sinY, cosY, time, proj) {
    const _PI = Math.PI;
    const _TAU = _PI * 2;
    const INK = '#0c0514';

    // Плавная левитация всей фигуры над пьедесталом
    const hoverY = Math.sin(time * 2.2) * 6.5 - 12;
    const sway = Math.sin(time * 1.45) * 2.4;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.6);
    const pulse2 = 0.5 + 0.5 * Math.sin(time * 6.2 + 1.1);

    // Опорные высоты скелета с учётом левитации
    const footY = -6 + hoverY;
    const hipY = -66 + hoverY;
    const chestY = -124 + hoverY;
    const headY = -164 + hoverY;
    const halfW = (rx, rz) => Math.hypot(rx * cosY, rz * sinY) * scale;

    const drawGlow = (x, y, r, c0, c1, c2) => {
      if (r <= 0.5) return;
      const g = ctx.createRadialGradient(x, y, r * 0.05, x, y, r);
      g.addColorStop(0, c0);
      g.addColorStop(0.55, c1);
      g.addColorStop(1, c2 || 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, _TAU);
      ctx.fill();
    };

    const drawSegment = (p1, p2, w1, w2, fill, stroke, lw = 1.6) => {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x + nx * w1, p1.y + ny * w1);
      ctx.lineTo(p2.x + nx * w2, p2.y + ny * w2);
      ctx.lineTo(p2.x - nx * w2, p2.y - ny * w2);
      ctx.lineTo(p1.x - nx * w1, p1.y - ny * w1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    // 0. ГРАВИТАЦИОННАЯ ВОРОНКА ИСКАЖЕНИЯ ПОД НОГАМИ НА ПЬЕДЕСТАЛЕ + ПОДНИМАЮЩИЕСЯ КРОШКИ
    ctx.save();
    // Общее аметистовое сияние за парящим силуэтом
    drawGlow(
      cx,
      baseY - (112 - hoverY * 0.4) * scale,
      108 * scale + pulse * 10,
      `rgba(168, 85, 247, ${(0.20 + pulse * 0.08).toFixed(3)})`,
      `rgba(88, 28, 135, ${(0.15 + pulse2 * 0.06).toFixed(3)})`,
      'rgba(0, 0, 0, 0)'
    );

    // Тёмное гравитационное ядро воронки на пьедестале
    const vortexG = ctx.createRadialGradient(cx, baseY + 4, 3, cx, baseY + 4, 68 * scale);
    vortexG.addColorStop(0, 'rgba(10, 3, 22, 0.94)');
    vortexG.addColorStop(0.32, 'rgba(76, 29, 149, 0.56)');
    vortexG.addColorStop(0.68, 'rgba(147, 51, 234, 0.24)');
    vortexG.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = vortexG;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, 68 * scale, 17 * scale, 0, 0, _TAU);
    ctx.fill();

    // 3 концентрических фиолетово-аметистовых кольца, затягивающихся к центру воронки
    for (let k = 0; k < 3; k++) {
      const ph = (time * 0.85 + k / 3) % 1;
      const rx = (66 - ph * 54) * scale;
      const ry = (16.5 - ph * 13.5) * scale;
      const alpha = Math.sin(ph * _PI) * 0.78;
      ctx.strokeStyle =
        k === 0
          ? `rgba(232, 121, 249, ${alpha.toFixed(3)})`
          : `rgba(192, 132, 252, ${(alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = (2.1 - ph * 0.9) * scale;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 4, Math.max(2, rx), Math.max(1, ry), 0, 0, _TAU);
      ctx.stroke();
    }

    // Вращающиеся спиральные дуги искажения в воронке
    for (let s = 0; s < 4; s++) {
      const a0 = time * 1.9 + s * (_PI * 0.5);
      ctx.strokeStyle = `rgba(216, 180, 254, ${(0.34 + pulse * 0.24).toFixed(3)})`;
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      for (let st = 0; st <= 10; st++) {
        const u = st / 10;
        const ang = a0 + u * 1.45;
        const r = (58 - u * 44) * scale;
        const vx = cx + Math.cos(ang) * r;
        const vy = baseY + 4 + Math.sin(ang) * r * 0.25;
        if (st === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }

    // Поднимающиеся вверх мелкие каменные крошки из гравитационной воронки
    for (let i = 0; i < 10; i++) {
      const ph = (time * (0.42 + (i % 3) * 0.14) + i * 0.19) % 1;
      const ang = time * 1.35 + i * 1.7 + ph * 2.2;
      const rad = (44 - ph * 16 + (i % 3) * 7) * scale;
      const px = cx + Math.cos(ang) * rad;
      const py = baseY + 2 - ph * 96 * scale + Math.sin(ang) * 7 * scale;
      const alpha = Math.sin(ph * _PI) * 0.88;
      const sz = (1.9 + (i % 3) * 0.95) * scale;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time * 2.4 + i);
      ctx.fillStyle = i % 2 === 0 ? `rgba(54, 34, 82, ${alpha.toFixed(3)})` : `rgba(88, 52, 128, ${alpha.toFixed(3)})`;
      ctx.strokeStyle = `rgba(216, 180, 254, ${(alpha * 0.72).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.85, -sz * 0.15);
      ctx.lineTo(sz * 0.45, sz * 0.85);
      ctx.lineTo(-sz * 0.75, sz * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 1. ТОНКИЙ НАКЛОННЫЙ РУНИЧЕСКИЙ НИМБ-КОЛЬЦО СИНГУЛЯРНОСТИ ЗА ГОЛОВОЙ
    const drawSingularityHalo = () => {
      const hc = proj(sway * 0.34, headY - 6, -8);
      const rx = 31 * scale;
      const ry = 10.5 * scale;
      const tilt = -0.24 + Math.sin(time * 1.4) * 0.06;

      ctx.save();
      ctx.translate(hc.x, hc.y);
      ctx.rotate(tilt);

      // Мягкое фиолетовое свечение вокруг нимба
      drawGlow(0, 0, 34 * scale, 'rgba(192, 132, 252, 0.24)', 'rgba(126, 34, 206, 0.12)', 'rgba(0, 0, 0, 0)');

      // Внешнее тонкое аметистовое кольцо
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.62 + pulse * 0.28).toFixed(3)})`;
      ctx.lineWidth = 1.9 * scale;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, _TAU);
      ctx.stroke();

      // Внутреннее пунктирное руническое кольцо
      ctx.strokeStyle = `rgba(245, 208, 254, ${(0.72 + pulse2 * 0.22).toFixed(3)})`;
      ctx.lineWidth = 1.15 * scale;
      ctx.setLineDash([4 * scale, 5 * scale]);
      ctx.lineDashOffset = -time * 18;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.84, ry * 0.84, 0, 0, _TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 сияющие рунические точки-узлы, бегущие по кольцу
      for (let k = 0; k < 4; k++) {
        const a = time * 1.55 + k * (_PI * 0.5);
        const ux = Math.cos(a) * rx;
        const uy = Math.sin(a) * ry;
        ctx.fillStyle = '#fdf4ff';
        ctx.beginPath();
        ctx.arc(ux, uy, (1.9 + (k % 2) * 0.6) * scale, 0, _TAU);
        ctx.fill();
      }
      ctx.restore();
    };

    // 2. ДЛИННЫЙ ОБСИДИАНОВЫЙ ПЛАЩ-ПАЛЬТО ПОВЕЛИТЕЛЯ ГРАВИТАЦИИ (ПЛАВНАЯ ВОЛНА В НЕВЕСОМОСТИ)
    const drawGravityCoat = () => {
      const wave1 = Math.sin(time * 2.1) * 4.2;
      const wave2 = Math.cos(time * 1.7 + 0.8) * 3.2;
      const shL = proj(-23 + sway * 0.3, chestY - 4, -10);
      const shR = proj(23 + sway * 0.3, chestY - 4, -10);
      const midL = proj(-26 + wave1 * 0.3, hipY + 8, -16);
      const midR = proj(26 + wave1 * 0.3, hipY + 8, -16);
      const hemL = proj(-34 + wave1 * 0.65, footY - 2 + wave2 * 0.4, -22);
      const hemML = proj(-13 + wave1 * 0.82, footY + 6 + wave2 * 0.55, -25);
      const hemM = proj(0 + wave1 * 0.9, footY - 4 - wave2 * 0.35, -26);
      const hemMR = proj(14 + wave1 * 0.78, footY + 6 + wave2 * 0.5, -25);
      const hemR = proj(33 + wave1 * 0.6, footY - 2 - wave2 * 0.4, -21);

      ctx.save();
      // Сияющая аметистовая подкладка плаща
      const linG = ctx.createLinearGradient(cx, shL.y, cx, hemML.y);
      linG.addColorStop(0, '#3b0764');
      linG.addColorStop(0.55, '#6b21a8');
      linG.addColorStop(1, '#a855f7');
      ctx.fillStyle = linG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(shL.x - 1.5 * scale, shL.y + 2 * scale);
      ctx.lineTo(shR.x + 1.5 * scale, shR.y + 2 * scale);
      ctx.quadraticCurveTo(midR.x + 2.5 * scale, midR.y + 3 * scale, hemR.x + 2.5 * scale, hemR.y + 3.5 * scale);
      ctx.lineTo(hemMR.x, hemMR.y + 4 * scale);
      ctx.lineTo(hemM.x, hemM.y + 3.5 * scale);
      ctx.lineTo(hemML.x, hemML.y + 4 * scale);
      ctx.lineTo(hemL.x - 2.5 * scale, hemL.y + 3.5 * scale);
      ctx.quadraticCurveTo(midL.x - 2.5 * scale, midL.y + 3 * scale, shL.x - 1.5 * scale, shL.y + 2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Основное обсидиановое полотно плаща-пальто
      const coatG = ctx.createLinearGradient(cx, shL.y, cx, hemML.y);
      coatG.addColorStop(0, '#1e1033');
      coatG.addColorStop(0.45, '#120820');
      coatG.addColorStop(1, '#080310');
      ctx.fillStyle = coatG;
      ctx.strokeStyle = '#9333ea';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(shL.x, shL.y);
      ctx.lineTo(shR.x, shR.y);
      ctx.quadraticCurveTo(midR.x, midR.y, hemR.x, hemR.y);
      ctx.lineTo(hemMR.x, hemMR.y);
      ctx.lineTo(hemM.x, hemM.y);
      ctx.lineTo(hemML.x, hemML.y);
      ctx.lineTo(hemL.x, hemL.y);
      ctx.quadraticCurveTo(midL.x, midL.y, shL.x, shL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Геометрическая серебряно-фиолетовая вышивка по полотну и подолу
      ctx.strokeStyle = `rgba(216, 180, 254, ${(0.55 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 1.15 * scale;
      for (const f of [0.22, 0.5, 0.78]) {
        const sx = shL.x + (shR.x - shL.x) * f;
        const sy = shL.y + (shR.y - shL.y) * f + 10 * scale;
        const ex = hemL.x + (hemR.x - hemL.x) * f;
        const ey = hemL.y + (hemR.y - hemL.y) * f - 8 * scale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Ромб вышивки в нижней трети
        const rx = sx + (ex - sx) * 0.74;
        const ry = sy + (ey - sy) * 0.74;
        ctx.fillStyle = '#e9d5ff';
        ctx.beginPath();
        ctx.moveTo(rx, ry - 4.2 * scale);
        ctx.lineTo(rx + 3.0 * scale, ry);
        ctx.lineTo(rx, ry + 4.2 * scale);
        ctx.lineTo(rx - 3.0 * scale, ry);
        ctx.closePath();
        ctx.fill();
      }

      // Серебряно-фиолетовая окантовка по краю подола
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.moveTo(hemL.x, hemL.y);
      ctx.lineTo(hemML.x, hemML.y);
      ctx.lineTo(hemM.x, hemM.y);
      ctx.lineTo(hemMR.x, hemMR.y);
      ctx.lineTo(hemR.x, hemR.y);
      ctx.stroke();
      ctx.restore();
    };

    // 3. НОГИ В ПАРЯЩЕЙ ПОЗЕ (ЛЕВИТАЦИЯ) И ОБСИДИАНОВЫЕ САПОГИ
    const drawLeg = (side) => {
      const liftOffset = side === 1 ? -4 : 2;
      const hip = proj(side * 10.5 + sway * 0.14, hipY, 0);
      const knee = proj(side * 12 + sway * 0.1, hipY + 30 + liftOffset * 0.5, 4);
      const ankle = proj(side * 12.5 + sway * 0.08, footY + 1 + liftOffset, 1);
      const toe = proj(side * 13.5 + sway * 0.06, footY + 7 + liftOffset, 13);

      ctx.save();
      drawSegment(hip, knee, 8.6 * scale, 7.2 * scale, '#190c29', INK, 1.7);
      drawSegment(knee, ankle, 7.4 * scale, 6.2 * scale, '#12081e', '#581c87', 1.6);

      // Серебряно-фиолетовая грави-пряжка на колене
      ctx.fillStyle = '#2e1650';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(knee.x, knee.y - 5.2 * scale);
      ctx.lineTo(knee.x + 4.4 * scale, knee.y);
      ctx.lineTo(knee.x, knee.y + 5.2 * scale);
      ctx.lineTo(knee.x - 4.4 * scale, knee.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Вытянутый носок сапога (естественная поза парения)
      drawSegment(ankle, toe, 6.4 * scale, 4.4 * scale, '#0f071a', '#7e22ce', 1.5);
      // Лёгкий аметистовый отблеск под подошвой
      drawGlow(toe.x, toe.y + 3 * scale, 8 * scale, 'rgba(192, 132, 252, 0.35)', 'rgba(88, 28, 135, 0.12)', 'rgba(0, 0, 0, 0)');
      ctx.restore();
    };

    // 4. ТОРС: ОБСИДИАНОВЫЙ КАМЗОЛ-ПАЛЬТО С СЕРЕБРЯНО-ФИОЛЕТОВОЙ ВЫШИВКОЙ И ВЫСОКИМ ВОРОТНИКОМ
    const drawTorso = () => {
      const shL = proj(-22.5 + sway * 0.3, chestY - 2, 0);
      const shR = proj(22.5 + sway * 0.3, chestY - 2, 0);
      const wL = proj(-15 + sway * 0.15, hipY + 4, 0);
      const wR = proj(15 + sway * 0.15, hipY + 4, 0);

      ctx.save();
      const tg = ctx.createLinearGradient(shL.x, shL.y, shR.x, wR.y);
      tg.addColorStop(0, '#0e0619');
      tg.addColorStop(0.32, '#22103c');
      tg.addColorStop(0.68, '#2d154f');
      tg.addColorStop(1, '#0b0514');
      ctx.fillStyle = tg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(shL.x, shL.y);
      ctx.lineTo(shR.x, shR.y);
      ctx.lineTo(wR.x, wR.y);
      ctx.lineTo(wL.x, wL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Передние разлетающиеся полы длинного пальто (видны спереди и сбоку)
      const frontWave = Math.sin(time * 2.2 + 0.5) * 3.8;
      for (const side of [-1, 1]) {
        const fTopIn = proj(side * 5 + sway * 0.15, hipY + 2, 9);
        const fTopOut = proj(side * 16 + sway * 0.15, hipY + 2, 4);
        const fBotOut = proj(side * 27 + frontWave * 0.5, footY + 2, 2);
        const fBotIn = proj(side * 12 + frontWave * 0.4, footY - 4, 10);

        ctx.fillStyle = '#140924';
        ctx.strokeStyle = '#9333ea';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(fTopIn.x, fTopIn.y);
        ctx.lineTo(fTopOut.x, fTopOut.y);
        ctx.lineTo(fBotOut.x, fBotOut.y);
        ctx.lineTo(fBotIn.x, fBotIn.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Спереди: геометрическая серебряно-фиолетовая вышивка, V-образный лацкан и грави-пряжка пояса
      if (cosY > -0.25) {
        const vis = Math.max(0.28, cosY);
        const collarC = proj(sway * 0.3, chestY + 6, 10.5);
        const waistC = proj(sway * 0.16, hipY + 1, 11);

        // Лацканы с аметистовой отделкой
        for (const side of [-1, 1]) {
          const lapTop = proj(side * 13 + sway * 0.3, chestY - 2, 8.5);
          const lapMid = proj(side * 7.5 + sway * 0.22, chestY + 26, 10.2);
          ctx.strokeStyle = '#d8b4fe';
          ctx.lineWidth = 2.1 * scale;
          ctx.beginPath();
          ctx.moveTo(lapTop.x, lapTop.y);
          ctx.lineTo(lapMid.x, lapMid.y);
          ctx.lineTo(waistC.x, waistC.y);
          ctx.stroke();
        }

        // Вертикальный геометрический рунический орнамент по центру груди
        ctx.strokeStyle = `rgba(232, 121, 249, ${(0.72 + pulse * 0.24).toFixed(3)})`;
        ctx.lineWidth = 1.45 * scale;
        ctx.beginPath();
        ctx.moveTo(collarC.x, collarC.y);
        ctx.lineTo(waistC.x, waistC.y);
        ctx.stroke();

        // Геометрический ромб сингулярности на груди
        const chestMid = proj(sway * 0.24, chestY + 22, 11.2);
        ctx.fillStyle = '#090312';
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(chestMid.x, chestMid.y - 7.5 * scale);
        ctx.lineTo(chestMid.x + 6.2 * scale * vis, chestMid.y);
        ctx.lineTo(chestMid.x, chestMid.y + 7.5 * scale);
        ctx.lineTo(chestMid.x - 6.2 * scale * vis, chestMid.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        drawGlow(chestMid.x, chestMid.y, 9 * scale, 'rgba(232, 121, 249, 0.72)', 'rgba(126, 34, 206, 0.25)', 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = '#fdf4ff';
        ctx.beginPath();
        ctx.arc(chestMid.x, chestMid.y, 2.2 * scale, 0, _TAU);
        ctx.fill();

        // Пояс с серебряно-фиолетовой пряжкой
        const beltL = proj(-15.5 + sway * 0.15, hipY + 1, 8);
        const beltR = proj(15.5 + sway * 0.15, hipY + 1, 8);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7.4 * scale;
        ctx.beginPath();
        ctx.moveTo(beltL.x, beltL.y);
        ctx.lineTo(beltR.x, beltR.y);
        ctx.stroke();
        ctx.strokeStyle = '#4c1d95';
        ctx.lineWidth = 4.2 * scale;
        ctx.beginPath();
        ctx.moveTo(beltL.x, beltL.y);
        ctx.lineTo(beltR.x, beltR.y);
        ctx.stroke();

        ctx.fillStyle = '#e9d5ff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(waistC.x, waistC.y - 5.2 * scale);
        ctx.lineTo(waistC.x + 5.5 * scale * vis, waistC.y);
        ctx.lineTo(waistC.x, waistC.y + 5.2 * scale);
        ctx.lineTo(waistC.x - 5.5 * scale * vis, waistC.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Структурированные обсидиановые наплечники с серебряно-фиолетовыми рунами
      for (const side of [-1, 1]) {
        const p = proj(side * 24 + sway * 0.3, chestY + 1, 0);
        const pg = ctx.createRadialGradient(p.x - side * 2 * scale, p.y - 3 * scale, 1.5, p.x, p.y, 14 * scale);
        pg.addColorStop(0, '#4c1d95');
        pg.addColorStop(0.55, '#1e0f36');
        pg.addColorStop(1, '#0a0412');
        ctx.fillStyle = pg;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 1 * scale, 10.6 * scale, 7.8 * scale, side * 0.24, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Светящаяся руническая линия по наплечнику
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x - side * 5.2 * scale, p.y - 1.5 * scale);
        ctx.lineTo(p.x + side * 4.2 * scale, p.y + 2.5 * scale);
        ctx.stroke();
      }
      ctx.restore();
    };

    // 5. РУКИ В ТЁМНЫХ ГРАВИТАЦИОННЫХ НАРУЧАХ/ПЕРЧАТКАХ:
    //    СПРАВА — ВРАЩАЮЩАЯСЯ МИНИ-ЧЁРНАЯ ДЫРА (СИНГУЛЯРНОСТЬ)
    //    СЛЕВА — ЖИВОЙ ПОТОК ФИОЛЕТОВЫХ ГРАВИТАЦИОННЫХ КОЛЕЦ
    const drawArm = (isRight) => {
      const side = isRight ? 1 : -1;
      const sh = proj(side * 23 + sway * 0.3, chestY + 3, 0);
      const elb = proj(side * 32 + sway * 0.24, chestY + 26, isRight ? 10 : 6);
      const hand = proj(
        side * (isRight ? 31 : 34) + sway * 0.2,
        chestY + (isRight ? 36 : 42) + Math.sin(time * 2.5 + side) * 2.6,
        isRight ? 26 : 18
      );

      ctx.save();
      // Рукав пальто
      drawSegment(sh, elb, 6.8 * scale, 5.8 * scale, '#170a29', INK, 1.6);
      // Гравитационный наруч с фиолетовыми руническими каналами
      drawSegment(elb, hand, 6.2 * scale, 5.2 * scale, '#120720', '#9333ea', 1.45);

      // Светящийся рунический канал вдоль наруча
      ctx.strokeStyle = `rgba(232, 121, 249, ${(0.68 + pulse * 0.3).toFixed(3)})`;
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(elb.x + (hand.x - elb.x) * 0.22, elb.y + (hand.y - elb.y) * 0.22);
      ctx.lineTo(elb.x + (hand.x - elb.x) * 0.84, elb.y + (hand.y - elb.y) * 0.84);
      ctx.stroke();

      // Тёмная гравитационная перчатка
      ctx.fillStyle = '#0f061c';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 5.8 * scale, 0, _TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5d0fe';
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 1.9 * scale, 0, _TAU);
      ctx.fill();

      if (isRight) {
        // ПРАВАЯ ЛАДОНЬ: ВРАЩАЮЩАЯСЯ МИНИ-ЧЁРНАЯ ДЫРА (СИНГУЛЯРНОСТЬ) С АККРЕЦИОННЫМ ДИСКОМ!
        const bhX = hand.x + side * 2 * scale;
        const bhY = hand.y - 17 * scale + Math.sin(time * 3.8) * 1.8 * scale;
        const bhR = 9.2 * scale;

        // Внешнее фиолетово-сиреневое искажение света
        drawGlow(
          bhX,
          bhY,
          bhR * 3.1,
          'rgba(232, 121, 249, 0.65)',
          'rgba(126, 34, 206, 0.34)',
          'rgba(0, 0, 0, 0)'
        );

        // Задняя дуга ярко-сиреневого аккреционного диска
        ctx.save();
        ctx.translate(bhX, bhY);
        ctx.rotate(-0.34 + Math.sin(time * 1.6) * 0.1);
        ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
        ctx.lineWidth = 3.2 * scale;
        ctx.beginPath();
        ctx.ellipse(0, 0, bhR * 2.15, bhR * 0.62, 0, _PI, _TAU);
        ctx.stroke();

        ctx.strokeStyle = '#fdf4ff';
        ctx.lineWidth = 1.3 * scale;
        ctx.beginPath();
        ctx.ellipse(0, 0, bhR * 1.95, bhR * 0.52, 0, _PI, _TAU);
        ctx.stroke();
        ctx.restore();

        // Угольно-чёрное ядро сингулярности + ослепительный горизонт событий
        ctx.fillStyle = '#05010a';
        ctx.strokeStyle = '#f5d0fe';
        ctx.lineWidth = 2.0 * scale;
        ctx.beginPath();
        ctx.arc(bhX, bhY, bhR, 0, _TAU);
        ctx.fill();
        ctx.stroke();

        // Внутренняя фиолетовая корона горизонта
        ctx.strokeStyle = `rgba(192, 132, 252, ${(0.75 + pulse2 * 0.25).toFixed(3)})`;
        ctx.lineWidth = 1.15 * scale;
        ctx.beginPath();
        ctx.arc(bhX, bhY, bhR * 1.16, time * 4, time * 4 + _PI * 1.35);
        ctx.stroke();

        // Передняя яркая дуга аккреционного диска (перекрывает чёрное ядро!)
        ctx.save();
        ctx.translate(bhX, bhY);
        ctx.rotate(-0.34 + Math.sin(time * 1.6) * 0.1);
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 3.6 * scale;
        ctx.beginPath();
        ctx.ellipse(0, 0, bhR * 2.15, bhR * 0.62, 0, 0, _PI);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.ellipse(0, 0, bhR * 1.92, bhR * 0.5, 0, 0.15, _PI - 0.15);
        ctx.stroke();
        ctx.restore();

        // Затягивающиеся в чёрную дыру световые искры
        for (let i = 0; i < 6; i++) {
          const ph = (time * 1.65 + i / 6) % 1;
          const a = time * 4.5 + i * (_TAU / 6) + ph * 2.4;
          const distS = (1 - ph) * bhR * 2.55 + bhR * 0.9;
          const sx = bhX + Math.cos(a) * distS;
          const sy = bhY + Math.sin(a) * distS * 0.65;
          ctx.fillStyle = `rgba(245, 208, 254, ${(Math.sin(ph * _PI) * 0.95).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, (1.6 - ph * 0.7) * scale, 0, _TAU);
          ctx.fill();
        }
      } else {
        // ЛЕВАЯ РУКА: ЖИВОЙ ПОТОК ФИОЛЕТОВЫХ ГРАВИТАЦИОННЫХ КОЛЕЦ
        const gx = hand.x;
        const gy = hand.y - 4 * scale;
        drawGlow(gx, gy, 24 * scale, 'rgba(192, 132, 252, 0.52)', 'rgba(107, 33, 168, 0.24)', 'rgba(0, 0, 0, 0)');

        for (let k = 0; k < 3; k++) {
          const ph = (time * 1.35 + k / 3) % 1;
          const rx = (11 + k * 4.5 + Math.sin(time * 3 + k) * 1.8) * scale;
          const ry = (5.2 + k * 1.8) * scale;
          const rot = time * (2.2 - k * 0.55) * (k % 2 === 0 ? 1 : -1) + k * 0.9;
          const offY = (k - 1) * 7.5 * scale - ph * 5 * scale;

          ctx.save();
          ctx.translate(gx, gy + offY);
          ctx.rotate(rot);
          ctx.strokeStyle =
            k === 1
              ? `rgba(245, 208, 254, ${(0.78 + pulse * 0.2).toFixed(3)})`
              : `rgba(192, 132, 252, ${(0.64 + pulse2 * 0.25).toFixed(3)})`;
          ctx.lineWidth = (2.1 - k * 0.35) * scale;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, _TAU);
          ctx.stroke();

          // Искра на кольце
          const sa = time * 4.8 + k * 2.1;
          ctx.fillStyle = '#fdf4ff';
          ctx.beginPath();
          ctx.arc(Math.cos(sa) * rx, Math.sin(sa) * ry, 1.8 * scale, 0, _TAU);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();
    };

    // 6. ГОЛОВА STYLENISMO: ВЫСОКИЙ ВОРОТНИК МАНТИИ, РЕАЛЬНОЕ ФОТО ЛИЦА БЕЗ ШЛЕМА,
    //    ПЫШНАЯ РАСТРЁПАННАЯ РУСАЯ ПРИЧЁСКА И ДЕЛИКАТНЫЙ ФИОЛЕТОВЫЙ КОНТРОВОЙ СВЕТ!
    const drawHead = () => {
      const hc = proj(sway * 0.34, headY, 2);
      const hr = 18.4 * scale;
      const headW = halfW(17.6, 17.0);
      const hairWave = Math.sin(time * 2.4) * 1.4 * scale;

      ctx.save();

      // Шея и высокий стоячий обсидиановый воротник плаща
      const neckBot = proj(sway * 0.32, chestY - 2, 1);
      drawSegment(neckBot, hc, 10.6 * scale, 8.6 * scale, '#160a26', INK, 1.5);

      // Высокий воротник с аметистовой подкладкой
      const colL = proj(-16 + sway * 0.32, chestY - 12, -6);
      const colR = proj(16 + sway * 0.32, chestY - 12, -6);
      const colBL = proj(-13 + sway * 0.3, chestY + 2, -2);
      const colBR = proj(13 + sway * 0.3, chestY + 2, -2);
      ctx.fillStyle = '#150826';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(colL.x, colL.y);
      ctx.quadraticCurveTo(hc.x, colL.y - 6 * scale, colR.x, colR.y);
      ctx.lineTo(colBR.x, colBR.y);
      ctx.lineTo(colBL.x, colBL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Базовый объём головы / пышной русой причёски сзади
      const hairBaseG = ctx.createRadialGradient(hc.x - 3 * scale, hc.y - 7 * scale, 2, hc.x, hc.y, hr * 1.28);
      hairBaseG.addColorStop(0, '#9e8152');
      hairBaseG.addColorStop(0.55, '#6e5632');
      hairBaseG.addColorStop(1, '#332514');
      ctx.fillStyle = hairBaseG;
      ctx.strokeStyle = '#1c130a';
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.ellipse(hc.x, hc.y - 2.2 * scale, headW * 1.14, hr * 1.14, 0, 0, _TAU);
      ctx.fill();
      ctx.stroke();

      // Хелпер для рисования растрёпанной русой пряди волос
      const drawHairSpike = (x0, y0, tx, ty, w, fill, stroke) => {
        const dx = tx - x0;
        const dy = ty - y0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * w;
        const ny = (dx / len) * w;
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke || '#261b0e';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(x0 + nx, y0 + ny);
        ctx.quadraticCurveTo((x0 + tx) * 0.5 + nx * 0.55, (y0 + ty) * 0.5 + ny * 0.55, tx, ty);
        ctx.quadraticCurveTo((x0 + tx) * 0.5 - nx * 0.55, (y0 + ty) * 0.5 - ny * 0.55, x0 - nx, y0 - ny);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };

      // Внешние растрёпанные пряди шевелюры по бокам и на макушке (видны со всех 360°!)
      const topSpikes = [
        [-0.95, -0.35, -1.36, -0.62, 4.2, '#7d643c'],
        [-0.75, -0.78, -1.12, -1.24, 4.6, '#967a4b'],
        [-0.36, -0.96, -0.52, -1.46, 5.0, '#aa8d5c'],
        [0.05, -1.0, 0.08, -1.52, 5.0, '#9e8152'],
        [0.44, -0.94, 0.66, -1.42, 4.8, '#8b7045'],
        [0.80, -0.72, 1.18, -1.16, 4.5, '#735b36'],
        [0.98, -0.30, 1.38, -0.52, 4.2, '#644e2e'],
        [-0.98, 0.12, -1.32, 0.34, 3.8, '#5a4628'],
        [0.98, 0.14, 1.32, 0.38, 3.8, '#5a4628']
      ];
      for (let i = 0; i < topSpikes.length; i++) {
        const [bx, by, tx, ty, w, c] = topSpikes[i];
        const wv = hairWave * (i % 2 === 0 ? 1 : -0.75);
        drawHairSpike(
          hc.x + bx * headW * 0.92,
          hc.y + by * hr * 0.95,
          hc.x + tx * headW + wv,
          hc.y + ty * hr + Math.abs(wv) * 0.35,
          w * scale,
          c
        );
      }

      // Честная 360°-перспектива лица: faceCos > 0.12 -> реальное фото лица; <= 0.12 -> пышный русый затылок
      const faceCos = cosY;
      if (faceCos > 0.12) {
        const faceScaleX = faceCos;
        const facePt = proj(sway * 0.34, headY + 1.6, 8.2);
        const fw = 15.6 * scale * faceScaleX;
        const fh = 18.4 * scale;

        // Анатомическая овальная маска лица
        const traceFaceMask = () => {
          ctx.beginPath();
          ctx.moveTo(facePt.x, facePt.y - fh * 0.92);
          ctx.bezierCurveTo(
            facePt.x + fw * 0.94, facePt.y - fh * 0.88,
            facePt.x + fw * 1.04, facePt.y - fh * 0.14,
            facePt.x + fw * 0.84, facePt.y + fh * 0.38
          );
          ctx.bezierCurveTo(
            facePt.x + fw * 0.64, facePt.y + fh * 0.80,
            facePt.x + fw * 0.28, facePt.y + fh * 0.98,
            facePt.x, facePt.y + fh * 1.00
          );
          ctx.bezierCurveTo(
            facePt.x - fw * 0.28, facePt.y + fh * 0.98,
            facePt.x - fw * 0.64, facePt.y + fh * 0.80,
            facePt.x - fw * 0.84, facePt.y + fh * 0.38
          );
          ctx.bezierCurveTo(
            facePt.x - fw * 1.04, facePt.y - fh * 0.14,
            facePt.x - fw * 0.94, facePt.y - fh * 0.88,
            facePt.x, facePt.y - fh * 0.92
          );
          ctx.closePath();
        };

        ctx.save();
        traceFaceMask();
        ctx.fillStyle = '#180d24';
        ctx.fill();
        ctx.clip();

        if (stylenismoFaceImg.complete && stylenismoFaceImg.naturalWidth > 0) {
          const imgShiftX = -sinY * fw * 0.13;
          ctx.drawImage(
            stylenismoFaceImg,
            facePt.x - fw * 1.12 + imgShiftX,
            facePt.y - fh * 1.02,
            fw * 2.24,
            fh * 2.04
          );
        } else {
          ctx.fillStyle = '#d6b296';
          ctx.fillRect(facePt.x - fw, facePt.y - fh, fw * 2, fh * 2);
        }

        // 1) Мягкая краевая тень по самому периметру овала (центр лица на 100% чистый и узнаваемый!)
        const edgeShadow = ctx.createRadialGradient(
          facePt.x,
          facePt.y + fh * 0.02,
          Math.min(fw, fh) * 0.60,
          facePt.x,
          facePt.y,
          Math.max(fw, fh) * 1.06
        );
        edgeShadow.addColorStop(0, 'rgba(18, 8, 34, 0)');
        edgeShadow.addColorStop(0.72, 'rgba(22, 10, 42, 0.12)');
        edgeShadow.addColorStop(0.90, 'rgba(16, 7, 32, 0.42)');
        edgeShadow.addColorStop(1, 'rgba(10, 4, 22, 0.72)');
        ctx.fillStyle = edgeShadow;
        ctx.fillRect(facePt.x - fw - 4, facePt.y - fh - 4, fw * 2 + 8, fh * 2 + 8);

        // 2) Деликатный фиолетовый гравитационный контровой свет снизу и по бокам контура лица
        const rimBot = ctx.createLinearGradient(facePt.x, facePt.y + fh * 0.15, facePt.x, facePt.y + fh);
        rimBot.addColorStop(0, 'rgba(192, 132, 252, 0)');
        rimBot.addColorStop(0.65, 'rgba(192, 132, 252, 0.10)');
        rimBot.addColorStop(1, 'rgba(216, 180, 254, 0.34)');
        ctx.fillStyle = rimBot;
        ctx.fillRect(facePt.x - fw - 4, facePt.y - fh - 4, fw * 2 + 8, fh * 2 + 8);

        const rimSide = ctx.createLinearGradient(facePt.x - fw, facePt.y, facePt.x + fw, facePt.y);
        rimSide.addColorStop(0, 'rgba(192, 132, 252, 0.30)');
        rimSide.addColorStop(0.18, 'rgba(192, 132, 252, 0)');
        rimSide.addColorStop(0.82, 'rgba(192, 132, 252, 0)');
        rimSide.addColorStop(1, 'rgba(232, 121, 249, 0.30)');
        ctx.fillStyle = rimSide;
        ctx.fillRect(facePt.x - fw - 4, facePt.y - fh - 4, fw * 2 + 8, fh * 2 + 8);
        ctx.restore();

        // Тонкий фиолетовый контровой контур по нижней дуге подбородка/щёк
        ctx.strokeStyle = `rgba(216, 180, 254, ${(0.38 * faceScaleX).toFixed(3)})`;
        ctx.lineWidth = 1.25 * scale;
        traceFaceMask();
        ctx.stroke();

        // Пышные растрёпанные русые пряди чёлки поверх лба и у висков (не закрывают глаза!)
        const bangs = [
          [-0.86, -0.78, -0.96, -0.22, 3.2, '#7d643c'],
          [-0.58, -0.92, -0.52, -0.44, 3.6, '#9e8152'],
          [-0.22, -0.96, -0.14, -0.50, 3.8, '#b09362'],
          [0.16, -0.96, 0.24, -0.48, 3.6, '#967a4b'],
          [0.54, -0.90, 0.58, -0.42, 3.5, '#826840'],
          [0.86, -0.76, 0.96, -0.20, 3.1, '#6b5432']
        ];
        for (let i = 0; i < bangs.length; i++) {
          const [bx, by, tx, ty, w, c] = bangs[i];
          drawHairSpike(
            facePt.x + bx * fw * 1.04,
            facePt.y + by * fh,
            facePt.x + tx * fw + hairWave * 0.45 * faceScaleX,
            facePt.y + ty * fh,
            w * scale * Math.max(0.45, faceScaleX),
            c
          );
        }
      } else {
        // Повёрнут боком / спиной (faceCos <= 0.12): объёмная пышная растрёпанная русая причёска со спины!
        const backStrands = [
          [-0.70, -0.25, -0.88, 0.72, 5.2, '#695230'],
          [-0.36, -0.35, -0.46, 0.88, 5.6, '#876d43'],
          [0.02, -0.40, 0.04, 0.94, 5.8, '#9b7f50'],
          [0.38, -0.34, 0.48, 0.86, 5.5, '#7c633b'],
          [0.72, -0.22, 0.88, 0.70, 5.0, '#5e4829']
        ];
        for (let i = 0; i < backStrands.length; i++) {
          const [bx, by, tx, ty, w, c] = backStrands[i];
          drawHairSpike(
            hc.x + bx * headW,
            hc.y + by * hr,
            hc.x + tx * headW + hairWave * 0.65,
            hc.y + ty * hr,
            w * scale,
            c
          );
        }

        // Лёгкий фиолетовый контровой блик гравитации по краю причёски
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.36)';
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y - 2 * scale, hr * 1.08, _PI * 0.15, _PI * 0.85);
        ctx.stroke();
      }

      ctx.restore();
    };

    // 7. 4 ОГРАНЁННЫХ ОБСИДИАНОВЫХ ОСКОЛКА-МОНОЛИТА НА 3D-ОРБИТАХ С ЧЕСТНОЙ Z-СОРТИРОВКОЙ!
    const monolithConfigs = [
      { rad: 56, yBase: chestY - 12, yAmp: 12, speed: 0.95, phase: 0.0, size: 1.05 },
      { rad: 62, yBase: hipY - 10, yAmp: 14, speed: 0.88, phase: _PI * 0.52, size: 0.92 },
      { rad: 52, yBase: chestY + 8, yAmp: 10, speed: 1.06, phase: _PI * 1.04, size: 0.86 },
      { rad: 60, yBase: headY + 14, yAmp: 11, speed: 0.92, phase: _PI * 1.56, size: 0.96 }
    ];

    const makeMonolithItem = (cfg, idx) => {
      const a = time * cfg.speed + cfg.phase;
      const ox = Math.cos(a) * cfg.rad;
      const oz = Math.sin(a) * cfg.rad;
      const oy = cfg.yBase + Math.sin(a * 1.5 + idx) * cfg.yAmp;
      const p = proj(ox, oy, oz);

      // Хвост-шлейф вдоль орбиты
      const prevA = a - 0.32;
      const prevP = proj(
        Math.cos(prevA) * cfg.rad,
        cfg.yBase + Math.sin(prevA * 1.5 + idx) * cfg.yAmp,
        Math.sin(prevA) * cfg.rad
      );

      const fn = () => {
        const s = (9.5 * cfg.size) * scale * (1 + p.z * 0.0022);
        const rot = time * (1.2 + idx * 0.25) * (idx % 2 === 0 ? 1 : -1) + idx;

        ctx.save();
        // Световой шлейф орбиты
        const trG = ctx.createLinearGradient(p.x, p.y, prevP.x, prevP.y);
        trG.addColorStop(0, 'rgba(216, 180, 254, 0.58)');
        trG.addColorStop(0.55, 'rgba(147, 51, 234, 0.25)');
        trG.addColorStop(1, 'rgba(88, 28, 135, 0)');
        ctx.strokeStyle = trG;
        ctx.lineWidth = s * 0.42;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(prevP.x, prevP.y);
        ctx.stroke();

        // Мягкое фиолетовое свечение вокруг осколка
        drawGlow(p.x, p.y, s * 1.9, 'rgba(192, 132, 252, 0.38)', 'rgba(88, 28, 135, 0.16)', 'rgba(0, 0, 0, 0)');

        // Огранённый тёмный обсидиановый кристалл-монолит
        ctx.translate(p.x, p.y);
        ctx.rotate(rot);

        const cg = ctx.createLinearGradient(-s * 0.7, -s, s * 0.7, s);
        cg.addColorStop(0, '#3b1c63');
        cg.addColorStop(0.45, '#190b2e');
        cg.addColorStop(1, '#090312');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.35);
        ctx.lineTo(s * 0.68, -s * 0.32);
        ctx.lineTo(s * 0.52, s * 0.85);
        ctx.lineTo(0, s * 1.32);
        ctx.lineTo(-s * 0.62, s * 0.55);
        ctx.lineTo(-s * 0.68, -s * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светлая грань кристалла
        ctx.fillStyle = 'rgba(192, 132, 252, 0.24)';
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.35);
        ctx.lineTo(s * 0.68, -s * 0.32);
        ctx.lineTo(0, s * 0.1);
        ctx.closePath();
        ctx.fill();

        // Светящиеся фиолетовые рунические трещины внутри монолита
        ctx.strokeStyle = '#f5d0fe';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.82);
        ctx.lineTo(s * 0.22, -s * 0.08);
        ctx.lineTo(-s * 0.18, s * 0.36);
        ctx.lineTo(s * 0.06, s * 0.88);
        ctx.stroke();

        ctx.restore();
      };

      return { z: p.z, fn };
    };

    // Z-сортировка всех 3D-элементов Stylenismo (включая 4 орбитальных монолита!)
    const items = [
      { z: proj(0, headY - 6, -12).z, fn: drawSingularityHalo },
      { z: proj(0, chestY + 28, -18).z, fn: drawGravityCoat },
      { z: proj(-11, hipY, 0).z, fn: () => drawLeg(-1) },
      { z: proj(11, hipY, 0).z, fn: () => drawLeg(1) },
      { z: proj(-32, chestY + 34, 16).z, fn: () => drawArm(false) },
      { z: proj(31, chestY + 30, 24).z, fn: () => drawArm(true) },
      { z: proj(0, chestY, 0).z, fn: drawTorso },
      { z: proj(0, headY, 4).z + 1.0, fn: drawHead }
    ];
    for (let i = 0; i < monolithConfigs.length; i++) {
      items.push(makeMonolithItem(monolithConfigs[i], i));
    }
    items.sort((a, b) => a.z - b.z);
    for (const it of items) it.fn();

    // Финальный передний слой: плавно поднимающиеся вверх аметистовые частицы антигравитации
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const ph = (time * (0.45 + (i % 3) * 0.14) + i * 0.21) % 1;
      const sx = cx + Math.sin(time * 1.5 + i * 2.1) * (46 + (i % 3) * 16) * scale;
      const sy = baseY - ph * 235 * scale;
      const a = Math.sin(ph * _PI) * 0.84;
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(245, 208, 254, ${a.toFixed(3)})`
          : i % 3 === 1
            ? `rgba(192, 132, 252, ${a.toFixed(3)})`
            : `rgba(147, 51, 234, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (1.5 + (i % 2) * 1.0) * scale, 0, _TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  if (window.HeroCatalog) {
    window.HeroCatalog.drawHeroFullBody = drawHeroFullBody;
  }
  window.HeroPreview3D = { drawHeroFullBody, drawHero3D: drawHeroFullBody };
})();
