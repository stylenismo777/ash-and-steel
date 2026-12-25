(() => {
  'use strict';
  // ДЕТАЛИЗИРОВАННЫЙ TOP-DOWN РЕНДЕР «ПАДШЕГО ПАЛАДИНА» (0 ctx.shadowBlur)
  // Контракт:
  //   e.heroClass === 'fallen_paladin'
  //   e.fpShards (0..6), e.fpAscendTimer (>0 в ульте), e.fpShieldHp (>0 временный щит),
  //   e.fpSlamCharge (>0 при state === 'fp_slam_hold'), e.fpSlamCd
  //   Мировые эффекты в jjkSuperEffects:
  //     kind: 'fp_earth_shatter' (phase: 'normal' | 'ascend', x, y, radius, timer, maxTimer)
  //     kind: 'fp_dark_wave'     (x, y, angle, r1, r2, timer, maxTimer)
  //     kind: 'fp_ascend_burst'  (x, y, radius, timer, maxTimer)

  const PI = Math.PI;
  const TAU = Math.PI * 2;

  function handles(e) {
    return !!(e && e.heroClass === 'fallen_paladin');
  }

  function hash1(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function drawSoftGlow(ctx, x, y, r, c0, c1, c2) {
    if (r <= 0.5) return;
    const g = ctx.createRadialGradient(x, y, r * 0.05, x, y, r);
    g.addColorStop(0, c0);
    g.addColorStop(0.52, c1);
    g.addColorStop(1, c2 || 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // ============================================================================
  // ПОВЕРЖЕННЫЙ ПАДШИЙ ПАЛАДИН
  // ============================================================================
  function drawDead(ctx, e) {
    ctx.save();
    ctx.rotate((e.angle || 0) + 0.5);

    // Растекающаяся тёмно-фиолетовая аура угасания
    drawSoftGlow(ctx, 0, 2, 34, 'rgba(88, 28, 135, 0.55)', 'rgba(30, 10, 48, 0.32)', 'rgba(0, 0, 0, 0)');

    // Разбросанные чёрные перья вокруг тела
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25 + 0.4;
      const fx = Math.cos(a) * (18 + (i % 2) * 8);
      const fy = Math.sin(a) * (12 + (i % 3) * 4);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(a + 0.7);
      ctx.fillStyle = '#181221';
      ctx.strokeStyle = 'rgba(147, 51, 234, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(0, -2.5, 7, 0);
      ctx.quadraticCurveTo(0, 2.2, -6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Рваный плащ
    ctx.fillStyle = '#120d19';
    ctx.beginPath();
    ctx.moveTo(-26, -7);
    ctx.lineTo(-14, -14);
    ctx.lineTo(10, -10);
    ctx.lineTo(14, 6);
    ctx.lineTo(-8, 15);
    ctx.lineTo(-24, 11);
    ctx.lineTo(-19, 3);
    ctx.closePath();
    ctx.fill();

    // Тяжёлая тёмная кираса
    ctx.fillStyle = '#221c2e';
    ctx.strokeStyle = '#6b21a8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 11, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Наплечники
    for (const sy of [-9, 9]) {
      ctx.fillStyle = '#1b1626';
      ctx.strokeStyle = '#7e22ce';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-2, sy, 7.5, 4.8, sy > 0 ? 0.3 : -0.3, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Рогатый шлем с потухшими глазами
    ctx.fillStyle = '#15101e';
    ctx.strokeStyle = '#6b21a8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(10, -1, 7.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
    ctx.fillRect(13, -4, 3, 1.4);
    ctx.fillRect(13, 0.8, 3, 1.4);

    // Упавший рядом Тёмный Молот
    ctx.save();
    ctx.translate(14, 13);
    ctx.rotate(0.42);
    ctx.fillStyle = '#241c30';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-18, -2.2, 30, 4.4);
    ctx.strokeRect(-18, -2.2, 30, 4.4);
    ctx.fillStyle = '#1d1629';
    ctx.strokeStyle = '#7e22ce';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(9, -9);
    ctx.lineTo(22, -7);
    ctx.lineTo(22, 7);
    ctx.lineTo(9, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  // ============================================================================
  // ПУЛЬСИРУЮЩАЯ АНИМИРОВАННАЯ АУРА ВОЗНЕСЕНИЯ
  // ============================================================================
  function drawAscendAura(ctx, e, gameTime, pulse) {
    const pulse2 = 0.5 + 0.5 * Math.sin(gameTime * 7.2 + 1.4);
    const outerR = 44 + pulse * 8;

    // Многослойный живой ореол
    drawSoftGlow(
      ctx,
      0,
      0,
      outerR,
      `rgba(192, 132, 252, ${(0.34 + pulse * 0.14).toFixed(3)})`,
      `rgba(107, 33, 168, ${(0.24 + pulse2 * 0.1).toFixed(3)})`,
      'rgba(18, 4, 34, 0)'
    );
    drawSoftGlow(
      ctx,
      0,
      0,
      28 + pulse2 * 5,
      `rgba(240, 171, 252, ${(0.28 + pulse * 0.12).toFixed(3)})`,
      'rgba(147, 51, 234, 0.14)',
      'rgba(0, 0, 0, 0)'
    );

    // Внешнее вращающееся руническое кольцо (по часовой)
    ctx.save();
    ctx.rotate(gameTime * 1.45);
    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.42 + pulse * 0.25).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 32 + pulse * 2.5, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // 8 рунических ромбов на внешнем кольце
    const runeR = 32 + pulse * 2.5;
    ctx.fillStyle = `rgba(240, 171, 252, ${(0.55 + pulse * 0.35).toFixed(3)})`;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const rx = Math.cos(a) * runeR;
      const ry = Math.sin(a) * runeR;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(3.2, 0);
      ctx.lineTo(0, -1.8);
      ctx.lineTo(-3.2, 0);
      ctx.lineTo(0, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Внутреннее встречно вращающееся энергетическое кольцо (против часовой)
    ctx.save();
    ctx.rotate(-gameTime * 2.35);
    const innerR = 24 + pulse2 * 2.2;
    for (let i = 0; i < 4; i++) {
      const a0 = (i / 4) * TAU;
      ctx.strokeStyle = `rgba(232, 121, 249, ${(0.48 + pulse2 * 0.32).toFixed(3)})`;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, innerR, a0, a0 + 0.85);
      ctx.stroke();
    }
    ctx.restore();

    // Живые пульсирующие всполохи и искры, разлетающиеся от тела
    for (let i = 0; i < 8; i++) {
      const ph = (gameTime * (1.35 + (i % 3) * 0.25) + i * 0.37) % 1;
      const ang = i * (TAU / 8) + Math.sin(gameTime * 2.4 + i) * 0.35;
      const dist = 16 + ph * 26;
      const fx = Math.cos(ang) * dist;
      const fy = Math.sin(ang) * dist;
      const a = Math.sin(ph * PI) * 0.82;
      const sz = (1 - ph * 0.55) * (2.6 + (i % 2) * 1.1);
      ctx.fillStyle = i % 2 === 0 ? `rgba(240, 171, 252, ${a.toFixed(3)})` : `rgba(168, 85, 247, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, sz, 0, TAU);
      ctx.fill();
    }
  }

  // ============================================================================
  // ЧЁРНО-ПЕПЕЛЬНЫЕ КРЫЛЬЯ ПАДШЕГО АНГЕЛА (В УЛЬТЕ)
  // ============================================================================
  function drawFallenWings(ctx, e, gameTime, pulse) {
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const flapSpeed = 6.2 + Math.min(4.5, speed * 0.015);
    let flap = Math.sin(gameTime * flapSpeed) * 0.16;
    let spread = 1.0;

    if (e.state === 'active') {
      flap = 0.28;
      spread = 1.16;
    } else if (e.state === 'windup') {
      flap = -0.22;
      spread = 0.92;
    } else if (e.state === 'fp_slam_hold') {
      const prog = Math.min(1, (e.fpSlamCharge || 0) / 0.5);
      flap = -0.32 + Math.sin(gameTime * 36) * 0.04 * prog;
      spread = 0.88 + prog * 0.25;
    }

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      ctx.translate(-5, 7);
      ctx.rotate(-0.34 + flap);
      ctx.scale(spread, spread);

      // Мягкая фиолетовая подсветка под крылом
      drawSoftGlow(ctx, -18, 22, 22, 'rgba(147, 51, 234, 0.24)', 'rgba(88, 28, 135, 0.10)', 'rgba(0, 0, 0, 0)');

      // 6 длинных заострённых основных перьев веером
      const featherSpecs = [
        { ang: -0.05, len: 39, w: 6.4, ox: -2, oy: 2 },
        { ang: 0.16, len: 43, w: 6.8, ox: -4, oy: 5 },
        { ang: 0.37, len: 40, w: 6.2, ox: -6, oy: 7 },
        { ang: 0.58, len: 34, w: 5.6, ox: -7, oy: 8 },
        { ang: 0.79, len: 27, w: 4.9, ox: -7, oy: 8 },
        { ang: 1.00, len: 20, w: 4.2, ox: -6, oy: 7 }
      ];

      for (let i = 0; i < featherSpecs.length; i++) {
        const f = featherSpecs[i];
        const micro = Math.sin(gameTime * flapSpeed - i * 0.35) * 0.04;
        ctx.save();
        ctx.translate(f.ox, f.oy);
        ctx.rotate(f.ang + micro);

        const fg = ctx.createLinearGradient(0, 0, -f.len * 0.72, f.len * 0.72);
        fg.addColorStop(0, '#0c0912');
        fg.addColorStop(0.55, '#1d1629');
        fg.addColorStop(0.88, '#36224f');
        fg.addColorStop(1, '#c084fc');

        const tipX = -f.len * 0.72;
        const tipY = f.len * 0.72;
        const nx = f.w * 0.7;
        const ny = f.w * 0.7;

        ctx.fillStyle = fg;
        ctx.strokeStyle = i < 3 ? `rgba(216, 180, 254, ${(0.72 + pulse * 0.25).toFixed(3)})` : 'rgba(168, 85, 247, 0.58)';
        ctx.lineWidth = i < 2 ? 1.25 : 0.95;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(tipX * 0.48 - nx, tipY * 0.48 - ny, tipX, tipY);
        ctx.quadraticCurveTo(tipX * 0.55 + nx * 0.75, tipY * 0.55 + ny * 0.75, 0, 2.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Центральный стержень пера
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.34)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.lineTo(tipX * 0.85, tipY * 0.85);
        ctx.stroke();
        ctx.restore();
      }

      // Костяная бронированная верхняя кромка крыла
      ctx.strokeStyle = '#15101f';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(-12, 8, -22, 18);
      ctx.stroke();

      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(-12, 8, -22, 18);
      ctx.stroke();

      ctx.restore();
    }
  }

  // ============================================================================
  // ОГРОМНЫЙ ДВУРУЧНЫЙ ТЁМНЫЙ МОЛОТ
  // ============================================================================
  function drawDarkHammer(ctx, e, gameTime, ascended, pulse) {
    const dir = e.swingDir || 1;
    let swingAngle = 0.52 * dir + Math.sin(gameTime * 2.8) * 0.04;
    let thrustX = 0;
    let slamProg = 0;
    let isSwingingActive = false;

    if (e.state === 'fp_slam_hold') {
      const need = ascended ? 0.5 : 0.75;
      slamProg = Math.min(1, (e.fpSlamCharge || 0) / need);
      // Молот поднят высоко над головой/назад, дрожит от накопленной тьмы
      const jitter = Math.sin(gameTime * 48) * 0.055 * slamProg;
      swingAngle = (-1.35 - slamProg * 0.58) * dir + jitter;
      thrustX = -4 * slamProg;
    } else if (e.state === 'windup') {
      const p = Math.min(1, (e.stateTimer || 0) / Math.max(0.01, e.stateDuration || 0.25));
      const ease = p * p;
      swingAngle = (-0.95 - ease * 0.72) * dir;
      thrustX = -3 * ease;
    } else if (e.state === 'active') {
      isSwingingActive = true;
      const p = Math.min(1, (e.stateTimer || 0) / Math.max(0.01, e.stateDuration || 0.11));
      const ease = 1 - Math.pow(1 - p, 2);
      swingAngle = (-1.65 + ease * 3.15) * dir;
      thrustX = 6 * Math.sin(p * PI);
    } else if (e.state === 'recovery') {
      const p = Math.min(1, (e.stateTimer || 0) / Math.max(0.01, e.stateDuration || 0.34));
      const ease = 1 - Math.pow(1 - p, 3);
      swingAngle = (1.5 - ease * 0.98) * dir;
    }

    // Короткий динамический шлейф молота при активном ударе
    if (isSwingingActive) {
      ctx.save();
      const a0 = swingAngle - 0.85 * dir;
      const a1 = swingAngle + 0.08 * dir;
      const startA = Math.min(a0, a1);
      const endA = Math.max(a0, a1);
      ctx.strokeStyle = ascended ? 'rgba(232, 121, 249, 0.55)' : 'rgba(147, 51, 234, 0.42)';
      ctx.lineWidth = ascended ? 16 : 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 42, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = ascended ? 'rgba(245, 208, 254, 0.78)' : 'rgba(192, 132, 252, 0.58)';
      ctx.lineWidth = ascended ? 5 : 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 45, startA, endA);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.rotate(swingAngle);
    ctx.translate(thrustX, 0);

    // Вихрь тьмы вокруг навершия при зарядке Раскола Земли
    if (slamProg > 0.08) {
      ctx.save();
      ctx.translate(41, 0);
      drawSoftGlow(
        ctx,
        0,
        0,
        18 + slamProg * 16,
        `rgba(240, 171, 252, ${(0.35 + slamProg * 0.45).toFixed(3)})`,
        `rgba(126, 34, 206, ${(0.28 + slamProg * 0.32).toFixed(3)})`,
        'rgba(0, 0, 0, 0)'
      );
      ctx.rotate(gameTime * (6 + slamProg * 9));
      for (let i = 0; i < 3; i++) {
        const a0 = (i / 3) * TAU;
        ctx.strokeStyle = i === 0 ? '#f5d0fe' : '#a855f7';
        ctx.lineWidth = 1.8 + slamProg * 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 12 + slamProg * 9, a0, a0 + 1.15);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Длинное усиленное древко из вороной стали
    const shaftGrad = ctx.createLinearGradient(0, -3, 0, 3);
    shaftGrad.addColorStop(0, '#130e1c');
    shaftGrad.addColorStop(0.5, '#352a47');
    shaftGrad.addColorStop(1, '#100c18');
    ctx.fillStyle = shaftGrad;
    ctx.strokeStyle = '#09070d';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-4, -2.8, 44, 5.6);
    ctx.strokeRect(-4, -2.8, 44, 5.6);

    // Шип на пятке древка
    ctx.fillStyle = '#2d243d';
    ctx.beginPath();
    ctx.moveTo(-4, -3.2);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-4, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Кольца усиления на древке
    ctx.fillStyle = ascended ? '#d8b4fe' : '#6b21a8';
    ctx.fillRect(26, -3.4, 3, 6.8);
    ctx.fillRect(6, -3.2, 2.4, 6.4);

    // Бронированные латные перчатки на древке (двуручный хват)
    for (const gx of [10, 21]) {
      ctx.fillStyle = '#1f192b';
      ctx.strokeStyle = ascended ? '#e879f9' : '#7e22ce';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(gx, 0, 4.0, 4.4, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Ореол вокруг боевой части в ульте
    if (ascended) {
      drawSoftGlow(ctx, 41, 0, 22 + pulse * 4, 'rgba(216, 180, 254, 0.36)', 'rgba(147, 51, 234, 0.16)', 'rgba(0, 0, 0, 0)');
    }

    // Массивное угловатое навершие Тёмного Молота
    const headGrad = ctx.createLinearGradient(31, -15, 50, 15);
    headGrad.addColorStop(0, '#14101f');
    headGrad.addColorStop(0.45, ascended ? '#3b1c5e' : '#2a2138');
    headGrad.addColorStop(0.8, '#1b1429');
    headGrad.addColorStop(1, '#0d0914');

    ctx.fillStyle = headGrad;
    ctx.strokeStyle = ascended ? '#f0abfc' : '#9333ea';
    ctx.lineWidth = ascended ? 1.9 : 1.5;
    ctx.beginPath();
    // Передняя ударная грань со скошенными фасками + задний шип на обухе
    ctx.moveTo(31, -11);
    ctx.lineTo(35, -15);
    ctx.lineTo(47, -15);
    ctx.lineTo(50, -10);
    ctx.lineTo(50, 10);
    ctx.lineTo(47, 15);
    ctx.lineTo(35, 15);
    ctx.lineTo(31, 11);
    ctx.lineTo(31, 4.5);
    // Острый шип на обухе (со стороны древка чуть назад-вверх/назад)
    ctx.lineTo(27.5, 0);
    ctx.lineTo(31, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Зубастые рёбра на ударных торцах молота
    ctx.fillStyle = '#3f3454';
    ctx.fillRect(36, -16.5, 10, 2.2);
    ctx.fillRect(36, 14.3, 10, 2.2);

    // Острый передний бронебойный шип на лбу молота
    ctx.fillStyle = ascended ? '#e879f9' : '#4c1d95';
    ctx.strokeStyle = '#0d0914';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(50, -4.2);
    ctx.lineTo(57, 0);
    ctx.lineTo(50, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Трещины тёмно-фиолетовой энергии по корпусу молота
    ctx.strokeStyle = ascended ? '#f5d0fe' : '#c084fc';
    ctx.lineWidth = ascended ? 1.5 : 1.15;
    ctx.beginPath();
    ctx.moveTo(41, 0);
    ctx.lineTo(35, -7);
    ctx.lineTo(38, -12);
    ctx.moveTo(41, 0);
    ctx.lineTo(46, 6);
    ctx.lineTo(44, 12);
    ctx.moveTo(41, 0);
    ctx.lineTo(47, -5);
    ctx.moveTo(41, 0);
    ctx.lineTo(35, 6);
    ctx.stroke();

    // Центральная пылающая руна тьмы
    const coreR = ascended ? 4.3 + pulse * 0.8 : 3.1 + pulse * 0.4;
    drawSoftGlow(ctx, 41, 0, coreR * 2.4, 'rgba(240, 171, 252, 0.72)', 'rgba(168, 85, 247, 0.25)', 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ascended ? '#fdf4ff' : '#d8b4fe';
    ctx.beginPath();
    ctx.moveTo(41 + coreR, 0);
    ctx.lineTo(41, -coreR * 0.72);
    ctx.lineTo(41 - coreR, 0);
    ctx.lineTo(41, coreR * 0.72);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ============================================================================
  // ПАССИВКА «ЖАТВА ДУШ» — ОРБИТАЛЬНЫЕ ОСКОЛКИ ТЬМЫ (0..6)
  // ============================================================================
  function drawSoulShards(ctx, e, gameTime, pulse) {
    const shards = Math.max(0, Math.min(6, e.fpShards || 0));
    if (shards <= 0) return;

    const full = shards >= 6;
    const orbitR = full ? 29 + pulse * 2.2 : 27;
    const rotSpeed = full ? 2.6 : 1.45;

    ctx.save();
    // При 6/6 — тонкое пылающее кольцо готовности Вознесения
    if (full) {
      ctx.strokeStyle = `rgba(232, 121, 249, ${(0.32 + pulse * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, orbitR, 0, TAU);
      ctx.stroke();
    }

    for (let i = 0; i < shards; i++) {
      const a = gameTime * rotSpeed + (i / shards) * TAU;
      const bob = Math.sin(gameTime * 4.5 + i * 1.1) * 1.8;
      const sx = Math.cos(a) * (orbitR + bob);
      const sy = Math.sin(a) * (orbitR + bob);

      drawSoftGlow(
        ctx,
        sx,
        sy,
        full ? 11 + pulse * 3 : 7.5,
        full ? 'rgba(240, 171, 252, 0.78)' : 'rgba(168, 85, 247, 0.52)',
        full ? 'rgba(192, 132, 252, 0.28)' : 'rgba(107, 33, 168, 0.16)',
        'rgba(0, 0, 0, 0)'
      );

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + PI * 0.5);

      // Огранённый ромбовидный кристалл-осколок
      const cLen = full ? 5.6 : 4.4;
      const cWid = full ? 3.2 : 2.5;
      ctx.fillStyle = full ? '#f0abfc' : '#a855f7';
      ctx.strokeStyle = '#1b0b2e';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cLen, 0);
      ctx.lineTo(0, -cWid);
      ctx.lineTo(-cLen * 0.75, 0);
      ctx.lineTo(0, cWid);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Яркое белое-сиреневое ядро кристалла
      ctx.fillStyle = full ? '#ffffff' : '#f3e8ff';
      ctx.beginPath();
      ctx.moveTo(cLen * 0.45, 0);
      ctx.lineTo(0, -cWid * 0.42);
      ctx.lineTo(-cLen * 0.35, 0);
      ctx.lineTo(0, cWid * 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  // ============================================================================
  // ОСНОВНАЯ TOP-DOWN МОДЕЛЬ ПАДШЕГО ПАЛАДИНА
  // ============================================================================
  function drawModel(ctx, e, opts) {
    const gameTime = (opts && opts.gameTime) || 0;
    const hurt = (e.hurtFlash || 0) > 0;
    const ascended = (e.fpAscendTimer || 0) > 0;
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * (ascended ? 10.5 : 4.5));
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const capeWave = Math.sin(gameTime * (5.2 + speed * 0.02)) * (2.2 + Math.min(4, speed * 0.018));

    // 1. Контактная тень под ногами
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-1, 2, 20, 17, 0, 0, TAU);
    ctx.fill();

    // 2. Аура: в ульте — полная пульсирующая аура Вознесения, иначе — сдержанная дымка
    if (ascended) {
      drawAscendAura(ctx, e, gameTime, pulse);
    } else {
      const baseAuraR = 26 + pulse * 3;
      drawSoftGlow(
        ctx,
        0,
        0,
        baseAuraR,
        'rgba(126, 34, 206, 0.22)',
        'rgba(59, 7, 100, 0.09)',
        'rgba(0, 0, 0, 0)'
      );
    }

    // 3. Чёрно-пепельные крылья падшего ангела (в ульте)
    if (ascended) {
      drawFallenWings(ctx, e, gameTime, pulse);
    }

    // 4. Рваный пепельно-чёрный плащ за спиной
    ctx.save();
    const capeGrad = ctx.createLinearGradient(-28, 0, 4, 0);
    capeGrad.addColorStop(0, '#09070d');
    capeGrad.addColorStop(0.55, hurt ? '#4a1738' : '#16111f');
    capeGrad.addColorStop(1, '#231b30');
    ctx.fillStyle = capeGrad;
    ctx.strokeStyle = ascended ? 'rgba(192, 132, 252, 0.55)' : 'rgba(88, 28, 135, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.quadraticCurveTo(-14, -17, -24, -12 + capeWave * 0.45);
    ctx.lineTo(-19, -6 + capeWave * 0.65);
    ctx.lineTo(-28, -1 + capeWave);
    ctx.lineTo(-20, 5 + capeWave * 0.7);
    ctx.lineTo(-25, 12 + capeWave * 0.4);
    ctx.quadraticCurveTo(-14, 17, -2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Складки плаща
    ctx.strokeStyle = 'rgba(126, 34, 206, 0.28)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-6, -7);
    ctx.lineTo(-20, -4 + capeWave * 0.6);
    ctx.moveTo(-6, 7);
    ctx.lineTo(-19, 5 + capeWave * 0.6);
    ctx.stroke();
    ctx.restore();

    // 5. Тёмный Молот (с руками и анимацией)
    drawDarkHammer(ctx, e, gameTime, ascended, pulse);

    // 6. Массивный широкоплечий торс (вороная сталь #1b1824 / #2d283b / #0d0a0c)
    const torsoGrad = ctx.createRadialGradient(4, -3, 2, 0, 0, 19);
    torsoGrad.addColorStop(0, hurt ? '#8c3b74' : '#352e47');
    torsoGrad.addColorStop(0.55, hurt ? '#5c214a' : '#1f1a2b');
    torsoGrad.addColorStop(1, '#0d0a0c');
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = ascended ? '#e879f9' : '#6b21a8';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14.5, 18.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Пластины груди и стальной воротник-горжет
    ctx.strokeStyle = 'rgba(200, 190, 220, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(2, 0, 11.5, -1.15, 1.15);
    ctx.stroke();

    // Тусклая руна тьмы на груди
    ctx.strokeStyle = ascended ? '#f0abfc' : '#9333ea';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(8.5, -4);
    ctx.lineTo(12, 0);
    ctx.lineTo(8.5, 4);
    ctx.stroke();

    // 7. Острые зубчатые тёмные наплечники с фиолетовыми рунами
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);

      const pGrad = ctx.createLinearGradient(-10, 8, 9, 21);
      pGrad.addColorStop(0, '#0d0a0c');
      pGrad.addColorStop(0.5, hurt ? '#7a3366' : '#2d283b');
      pGrad.addColorStop(1, '#1b1824');

      // Внешняя зубчатая пластина наплечника
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = ascended ? '#e879f9' : '#7e22ce';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(8, 10);
      ctx.lineTo(10, 17);
      ctx.lineTo(3, 19.5);
      ctx.lineTo(1, 23.5); // острый боковой шип
      ctx.lineTo(-4, 19.5);
      ctx.lineTo(-10, 21); // задний зубец
      ctx.lineTo(-11, 13.5);
      ctx.lineTo(-7, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Вторая накладная пластина
      ctx.fillStyle = '#1b1824';
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(-1, 13.5, 6.2, 4.0, 0.12, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Фиолетовая руна на наплечнике
      ctx.strokeStyle = ascended ? '#f5d0fe' : `rgba(168, 85, 247, ${(0.65 + pulse * 0.3).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-4, 14.5);
      ctx.lineTo(0, 12.2);
      ctx.lineTo(4, 14.5);
      ctx.stroke();

      ctx.restore();
    }

    // 8. Тёмный рогатый шлем-корона с 2 светящимися фиолетовыми прорезями глаз
    ctx.save();
    // 2 изогнутых назад рога короны
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#140f1d';
      ctx.strokeStyle = ascended ? '#e879f9' : '#7e22ce';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(3, side * 7.2);
      ctx.quadraticCurveTo(-5, side * 12.5, -13, side * 11.5);
      ctx.quadraticCurveTo(-5, side * 8.5, -1, side * 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Купол шлема
    const helmGrad = ctx.createRadialGradient(5, -2, 1.5, 2.5, 0, 10.5);
    helmGrad.addColorStop(0, '#362e4a');
    helmGrad.addColorStop(0.6, '#1b1626');
    helmGrad.addColorStop(1, '#0b0810');
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = ascended ? '#f0abfc' : '#9333ea';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(3, 0, 9.4, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Центральный острый гребень шлема и зубцы короны на лбу
    ctx.fillStyle = '#2d253d';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, -2.2);
    ctx.lineTo(13, 0); // центральный зубец короны
    ctx.lineTo(6, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2 светящиеся фиолетовые прорези глаз + мягкий мини-ореол
    drawSoftGlow(
      ctx,
      8.8,
      -3.2,
      ascended ? 5.5 : 4.0,
      ascended ? 'rgba(245, 208, 254, 0.85)' : 'rgba(192, 132, 252, 0.65)',
      'rgba(147, 51, 234, 0.2)',
      'rgba(0, 0, 0, 0)'
    );
    drawSoftGlow(
      ctx,
      8.8,
      3.2,
      ascended ? 5.5 : 4.0,
      ascended ? 'rgba(245, 208, 254, 0.85)' : 'rgba(192, 132, 252, 0.65)',
      'rgba(147, 51, 234, 0.2)',
      'rgba(0, 0, 0, 0)'
    );

    ctx.fillStyle = ascended ? '#ffffff' : '#e879f9';
    // Левая прорезь глаза (суровый наклон)
    ctx.beginPath();
    ctx.moveTo(7.4, -4.6);
    ctx.lineTo(10.5, -2.2);
    ctx.lineTo(9.4, -1.3);
    ctx.lineTo(6.8, -3.4);
    ctx.closePath();
    ctx.fill();
    // Правая прорезь глаза
    ctx.beginPath();
    ctx.moveTo(7.4, 4.6);
    ctx.lineTo(10.5, 2.2);
    ctx.lineTo(9.4, 1.3);
    ctx.lineTo(6.8, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 9. Парящие Осколки Тьмы (0..6) вокруг героя
    drawSoulShards(ctx, e, gameTime, pulse);

    // 10. Оплот Тьмы (мощный дуговой рунический барьер при удержании ПКМ)
    if (e.blocking) {
      ctx.save();
      const bR = 25;
      // Энергетический ореол щита
      const bg = ctx.createRadialGradient(8, 0, 8, 8, 0, bR + 6);
      bg.addColorStop(0, 'rgba(88, 28, 135, 0.08)');
      bg.addColorStop(0.65, 'rgba(147, 51, 234, 0.36)');
      bg.addColorStop(1, 'rgba(216, 180, 254, 0.02)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(5, 0, bR, -1.12, 1.12);
      ctx.lineTo(9, 0);
      ctx.closePath();
      ctx.fill();

      // Внешняя тёмно-фиолетовая дуга
      ctx.strokeStyle = 'rgba(147, 51, 234, 0.85)';
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(5, 0, bR, -1.12, 1.12);
      ctx.stroke();

      // Яркая сиреневая режущая кромка барьера
      ctx.strokeStyle = `rgba(240, 171, 252, ${(0.78 + pulse * 0.22).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(5, 0, bR + 1.2, -1.06, 1.06);
      ctx.stroke();

      // Внутренняя пунктирная руническая дуга
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(5, 0, bR - 5.5, -0.95, 0.95);
      ctx.stroke();
      ctx.setLineDash([]);

      // 5 анимированных рунических ромбов вдоль дуги Оплота Тьмы
      for (let i = 0; i < 5; i++) {
        const a = -0.82 + (i / 4) * 1.64 + Math.sin(gameTime * 6 + i) * 0.05;
        const rx = 5 + Math.cos(a) * (bR - 1);
        const ry = Math.sin(a) * (bR - 1);
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(a);
        ctx.fillStyle = '#fdf4ff';
        ctx.beginPath();
        ctx.moveTo(2.8, 0);
        ctx.lineTo(0, -2.1);
        ctx.lineTo(-2.8, 0);
        ctx.lineTo(0, 2.1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 11. Тёмный Щит (гексагональный рунический купол от жертвоприношения скелетов)
    if ((e.fpShieldHp || 0) > 0) {
      const strength = Math.min(1, 0.35 + (e.fpShieldHp || 0) / 55);
      const sR = (e.radius || 19) + 12;
      ctx.save();
      ctx.rotate(gameTime * 0.85);

      // Полупрозрачная заливка купола
      const sg = ctx.createRadialGradient(0, 0, sR * 0.4, 0, 0, sR);
      sg.addColorStop(0, 'rgba(147, 51, 234, 0)');
      sg.addColorStop(0.75, `rgba(168, 85, 247, ${(0.14 * strength).toFixed(3)})`);
      sg.addColorStop(1, `rgba(232, 121, 249, ${(0.34 * strength).toFixed(3)})`);
      ctx.fillStyle = sg;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const hx = Math.cos(a) * sR;
        const hy = Math.sin(a) * sR;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();

      // Внешний гексагональный контур
      ctx.strokeStyle = `rgba(232, 121, 249, ${((0.55 + pulse * 0.35) * strength).toFixed(3)})`;
      ctx.lineWidth = 1.6 + strength * 1.6;
      ctx.stroke();

      // Угловые вершины-руны купола
      ctx.fillStyle = `rgba(245, 208, 254, ${(0.75 * strength).toFixed(3)})`;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * sR, Math.sin(a) * sR, 2.2 + strength * 1.0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ============================================================================
  // МИРОВЫЕ ЭФФЕКТЫ (ТЕЛЕГРАФИЯ, РАСКОЛ ЗЕМЛИ, ВОЛНА ТЬМЫ, ВСПЫШКА ВОЗНЕСЕНИЯ)
  // ============================================================================
  function drawWorldEffects(ctx, gameTime) {
    const gt = gameTime || 0;

    // 1. Телеграфия радиуса Раскола Земли при удержании ЛКМ
    const all = [...(typeof players !== 'undefined' ? players : []), ...(typeof enemies !== 'undefined' ? enemies : [])];
    for (const e of all) {
      if (!e || e.state !== 'fp_slam_hold' || !handles(e)) continue;
      const charge = e.fpSlamCharge || 0;
      if (charge < 0.16) continue;
      const ascended = (e.fpAscendTimer || 0) > 0;
      const need = ascended ? 0.5 : 0.75;
      const rad = ascended ? 225 : 165;
      const prog = Math.min(1, (charge - 0.16) / Math.max(0.05, need - 0.16));

      ctx.save();
      ctx.translate(e.x, e.y);

      // Градиентная зона поражения
      const zg = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad);
      zg.addColorStop(0, `rgba(192, 132, 252, ${(0.12 + prog * 0.22).toFixed(3)})`);
      zg.addColorStop(0.7, `rgba(107, 33, 168, ${(0.08 + prog * 0.14).toFixed(3)})`);
      zg.addColorStop(1, `rgba(88, 28, 135, ${(0.18 + prog * 0.24).toFixed(3)})`);
      ctx.fillStyle = zg;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, TAU);
      ctx.fill();

      // Трескающаяся земля, расползающаяся по мере зарядки
      ctx.strokeStyle = `rgba(216, 180, 254, ${(0.3 + prog * 0.55).toFixed(3)})`;
      ctx.lineWidth = 1.4 + prog * 1.1;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const len = rad * (0.2 + prog * 0.72);
        const midX = Math.cos(a + 0.08) * len * 0.55;
        const midY = Math.sin(a + 0.08) * len * 0.55;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.lineTo(midX, midY);
        ctx.lineTo(Math.cos(a - 0.05) * len, Math.sin(a - 0.05) * len);
        ctx.stroke();
      }

      // Расширяющееся кольцо заряда
      ctx.strokeStyle = ascended ? `rgba(245, 208, 254, ${(0.55 + prog * 0.45).toFixed(3)})` : `rgba(216, 180, 254, ${(0.5 + prog * 0.45).toFixed(3)})`;
      ctx.lineWidth = 2.6 + prog * 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, rad * prog, 0, TAU);
      ctx.stroke();

      // Внешний пунктирный рунический обод + сходящиеся к центру руны
      ctx.save();
      ctx.rotate(gt * 1.2);
      ctx.setLineDash([10, 7]);
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.55 + prog * 0.4).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      const runeDist = rad * (1 - prog * 0.35);
      ctx.fillStyle = `rgba(240, 171, 252, ${(0.45 + prog * 0.55).toFixed(3)})`;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const rx = Math.cos(a) * runeDist;
        const ry = Math.sin(a) * runeDist;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(0, -3.5);
        ctx.lineTo(-6, 0);
        ctx.lineTo(0, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      ctx.restore();
    }

    // 2. Мировые эффекты из jjkSuperEffects
    if (typeof jjkSuperEffects === 'undefined' || !Array.isArray(jjkSuperEffects)) return;
    for (const fx of jjkSuperEffects) {
      if (!fx) continue;
      const t = Math.max(0, fx.timer || 0);
      const mt = Math.max(0.01, fx.maxTimer || 1);
      const p = 1 - t / mt;
      const alpha = Math.max(0, 1 - p);
      const seedBase = (fx.x || 0) * 0.13 + (fx.y || 0) * 0.29;

      if (fx.kind === 'fp_earth_shatter') {
        const rad = fx.radius || 165;
        const isAsc = fx.phase === 'ascend';
        const waveP = Math.min(1, p * 2.1);
        const curR = rad * (0.22 + 0.78 * (1 - Math.pow(1 - waveP, 2)));

        ctx.save();
        ctx.translate(fx.x, fx.y);

        // Глубокий тёмно-фиолетовый кратер в центре
        const cr = rad * 0.42;
        const cg = ctx.createRadialGradient(0, 0, cr * 0.1, 0, 0, cr);
        cg.addColorStop(0, `rgba(12, 4, 24, ${(0.88 * alpha).toFixed(3)})`);
        cg.addColorStop(0.55, `rgba(88, 28, 135, ${(0.58 * alpha).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, cr, 0, TAU);
        ctx.fill();

        // Свечение из недр кратера
        drawSoftGlow(
          ctx,
          0,
          0,
          rad * 0.78,
          `rgba(216, 180, 254, ${(0.38 * alpha).toFixed(3)})`,
          `rgba(126, 34, 206, ${(0.24 * alpha).toFixed(3)})`,
          'rgba(0, 0, 0, 0)'
        );

        // 12 ветвящихся трещин по полу с фиолетовым свечением
        const crackCount = isAsc ? 12 : 10;
        for (let i = 0; i < crackCount; i++) {
          const h1 = hash1(seedBase + i * 3.1);
          const h2 = hash1(seedBase + i * 7.7);
          const a = (i / crackCount) * TAU + (h1 - 0.5) * 0.34;
          const maxLen = rad * (0.68 + h2 * 0.32) * Math.min(1, p * 4.5);

          const x1 = Math.cos(a) * 14;
          const y1 = Math.sin(a) * 14;
          const x2 = Math.cos(a + (h1 - 0.5) * 0.24) * (maxLen * 0.48);
          const y2 = Math.sin(a + (h1 - 0.5) * 0.24) * (maxLen * 0.48);
          const x3 = Math.cos(a - (h2 - 0.5) * 0.2) * maxLen;
          const y3 = Math.sin(a - (h2 - 0.5) * 0.2) * maxLen;

          // Тёмный разлом
          ctx.strokeStyle = `rgba(14, 6, 26, ${(0.88 * alpha).toFixed(3)})`;
          ctx.lineWidth = (isAsc ? 5.2 : 4.0) * alpha + 1.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.stroke();

          // Фиолетовая светящаяся жила внутри разлома
          ctx.strokeStyle = isAsc
            ? `rgba(240, 171, 252, ${(0.92 * alpha).toFixed(3)})`
            : `rgba(192, 132, 252, ${(0.85 * alpha).toFixed(3)})`;
          ctx.lineWidth = (isAsc ? 2.4 : 1.8) * alpha + 0.6;
          ctx.stroke();

          // Боковое ответвление трещины
          const bAng = a + (i % 2 === 0 ? 0.48 : -0.48);
          const bx = x2 + Math.cos(bAng) * (maxLen * 0.34);
          const by = y2 + Math.sin(bAng) * (maxLen * 0.34);
          ctx.strokeStyle = `rgba(168, 85, 247, ${(0.72 * alpha).toFixed(3)})`;
          ctx.lineWidth = 1.4 * alpha + 0.5;
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }

        // Двойная ударная волна: чёрно-фиолетовая + ярко-сиреневая
        ctx.strokeStyle = `rgba(26, 8, 46, ${(0.85 * alpha).toFixed(3)})`;
        ctx.lineWidth = 10 * alpha + 2;
        ctx.beginPath();
        ctx.arc(0, 0, curR * 0.94, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = isAsc
          ? `rgba(245, 208, 254, ${(0.95 * alpha).toFixed(3)})`
          : `rgba(216, 180, 254, ${(0.9 * alpha).toFixed(3)})`;
        ctx.lineWidth = 4.2 * alpha + 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, curR, 0, TAU);
        ctx.stroke();

        // Разлетающиеся угловатые каменные осколки
        const rockCount = isAsc ? 16 : 12;
        for (let i = 0; i < rockCount; i++) {
          const h1 = hash1(seedBase + 50 + i * 2.3);
          const h2 = hash1(seedBase + 90 + i * 4.1);
          const a = (i / rockCount) * TAU + h1 * 0.4;
          const flyDist = rad * (0.25 + p * (0.55 + h2 * 0.45));
          const rx = Math.cos(a) * flyDist;
          const ry = Math.sin(a) * flyDist - Math.sin(p * PI) * (16 + h1 * 18);
          const rSz = (4.0 + h2 * 4.5) * (0.55 + 0.45 * alpha);

          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(a + p * (4 + h1 * 5));
          ctx.fillStyle = `rgba(38, 30, 52, ${(0.95 * alpha).toFixed(3)})`;
          ctx.strokeStyle = `rgba(192, 132, 252, ${(0.75 * alpha).toFixed(3)})`;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(rSz, 0);
          ctx.lineTo(rSz * 0.2, -rSz * 0.78);
          ctx.lineTo(-rSz * 0.85, -rSz * 0.3);
          ctx.lineTo(-rSz * 0.45, rSz * 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      } else if (fx.kind === 'fp_dark_wave') {
        const r1 = fx.r1 || 88;
        const r2 = fx.r2 || 153;
        const ease = 1 - Math.pow(1 - Math.min(1, p * 1.45), 2);
        const curR = r1 + (r2 - r1) * ease;
        const ang = fx.angle || 0;
        const halfArc = 0.96;
        const thick = 20 * alpha + 5;

        ctx.save();
        ctx.translate(fx.x, fx.y);

        // Острый серп чёрно-фиолетовой энергии (полумесяц: внешняя дуга шире, концы сходятся в иглу)
        ctx.fillStyle = `rgba(24, 8, 44, ${(0.82 * alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, curR + thick * 0.45, ang - halfArc, ang + halfArc);
        ctx.arc(0, 0, Math.max(10, curR - thick * 0.65), ang + halfArc, ang - halfArc, true);
        ctx.closePath();
        ctx.fill();

        // Основное фиолетовое лезвие серпа
        ctx.fillStyle = `rgba(147, 51, 234, ${(0.86 * alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, curR + thick * 0.35, ang - halfArc * 0.96, ang + halfArc * 0.96);
        ctx.arc(0, 0, Math.max(10, curR - thick * 0.22), ang + halfArc * 0.96, ang - halfArc * 0.96, true);
        ctx.closePath();
        ctx.fill();

        // Ослепительная сиреневая режущая кромка
        ctx.strokeStyle = `rgba(245, 208, 254, ${(0.95 * alpha).toFixed(3)})`;
        ctx.lineWidth = 3.6 * alpha + 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, curR + thick * 0.32, ang - halfArc * 0.88, ang + halfArc * 0.88);
        ctx.stroke();

        // Летящие за серпом искры
        for (let i = 0; i < 9; i++) {
          const sa = ang - halfArc * 0.85 + (i / 8) * (halfArc * 1.7);
          const sr = curR - (6 + hash1(seedBase + i * 5.3) * 26);
          const sx = Math.cos(sa) * sr;
          const sy = Math.sin(sa) * sr;
          ctx.fillStyle = i % 2 === 0 ? `rgba(240, 171, 252, ${(0.85 * alpha).toFixed(3)})` : `rgba(168, 85, 247, ${(0.75 * alpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, (2.2 + (i % 3) * 0.8) * alpha, 0, TAU);
          ctx.fill();
        }

        ctx.restore();
      } else if (fx.kind === 'fp_ascend_burst') {
        const maxR = fx.radius || 145;
        const ease = 1 - Math.pow(1 - p, 2);
        const rad = maxR * (0.22 + 0.78 * ease);

        ctx.save();
        ctx.translate(fx.x, fx.y);

        // Центральная вспышка Вознесения
        drawSoftGlow(
          ctx,
          0,
          0,
          rad * 0.9,
          `rgba(245, 208, 254, ${(0.55 * alpha).toFixed(3)})`,
          `rgba(147, 51, 234, ${(0.32 * alpha).toFixed(3)})`,
          'rgba(0, 0, 0, 0)'
        );

        // 10 расходящихся фиолетовых лучей
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU + p * 0.25;
          const len = rad * (0.7 + hash1(seedBase + i * 4.7) * 0.35);
          ctx.fillStyle = `rgba(216, 180, 254, ${(0.42 * alpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a - 0.06) * len, Math.sin(a - 0.06) * len);
          ctx.lineTo(Math.cos(a + 0.06) * len, Math.sin(a + 0.06) * len);
          ctx.closePath();
          ctx.fill();
        }

        // Двойное ударное кольцо
        ctx.strokeStyle = `rgba(126, 34, 206, ${(0.82 * alpha).toFixed(3)})`;
        ctx.lineWidth = 9 * alpha + 2;
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.88, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = `rgba(245, 208, 254, ${(0.95 * alpha).toFixed(3)})`;
        ctx.lineWidth = 4.5 * alpha + 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, TAU);
        ctx.stroke();

        // 14 разлетающихся чёрно-пепельных перьев с фиолетовой кромкой
        for (let i = 0; i < 14; i++) {
          const h1 = hash1(seedBase + 30 + i * 3.7);
          const a = (i / 14) * TAU + h1 * 0.35;
          const dist = rad * (0.35 + h1 * 0.72);
          const px = Math.cos(a) * dist;
          const py = Math.sin(a) * dist;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(a + p * 3.5);
          ctx.fillStyle = `rgba(20, 14, 30, ${(0.95 * alpha).toFixed(3)})`;
          ctx.strokeStyle = `rgba(216, 180, 254, ${(0.85 * alpha).toFixed(3)})`;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(-7, 0);
          ctx.quadraticCurveTo(0, -3.2, 8.5, 0);
          ctx.quadraticCurveTo(0, 2.8, -7, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }
    }
  }

  // ============================================================================
  // ОВЕРЛЕЙ-ЭФФЕКТЫ (МЕТКА СОЮЗНЫХ СКЕЛЕТОВ + ШКАЛА ЗАРЯДА РАСКОЛА ЗЕМЛИ)
  // ============================================================================
  function drawOverlayEffects(ctx, gameTime) {
    const gt = gameTime || 0;

    // 1. Аккуратная фиолетовая руническая метка/ореол под ногами союзных скелетов Падшего Паладина
    if (typeof enemies !== 'undefined' && Array.isArray(enemies)) {
      const pulse = 0.5 + 0.5 * Math.sin(gt * 6.2);
      for (const e of enemies) {
        if (!e || !e.isFpSkeleton || e.state === 'dead') continue;
        const r = (e.radius || 15) + 5;
        ctx.save();
        ctx.translate(e.x, e.y);

        // Мягкий фиолетовый ореол
        drawSoftGlow(
          ctx,
          0,
          0,
          r + 5,
          `rgba(168, 85, 247, ${(0.22 + pulse * 0.1).toFixed(3)})`,
          'rgba(107, 33, 168, 0.10)',
          'rgba(0, 0, 0, 0)'
        );

        // Вращающееся пунктирное кольцо союзника
        ctx.rotate(gt * 1.4);
        ctx.strokeStyle = `rgba(216, 180, 254, ${(0.55 + pulse * 0.3).toFixed(3)})`;
        ctx.lineWidth = 1.7;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // 4 крошечных фиолетовых рунических точки по сторонам
        ctx.fillStyle = '#f0abfc';
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.9, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 2. Шкала заряда Раскола Земли над головой
    const all = [...(typeof players !== 'undefined' ? players : []), ...(typeof enemies !== 'undefined' ? enemies : [])];
    for (const e of all) {
      if (!e || e.state !== 'fp_slam_hold' || !handles(e)) continue;
      const charge = e.fpSlamCharge || 0;
      if (charge < 0.16) continue;
      const ascended = (e.fpAscendTimer || 0) > 0;
      const need = ascended ? 0.5 : 0.75;
      const prog = Math.min(1, charge / need);
      const bw = 58;
      const bh = 7;
      const bx = e.x - bw * 0.5;
      const by = e.y - (e.radius || 19) - 36;

      ctx.save();
      ctx.fillStyle = 'rgba(12, 7, 22, 0.88)';
      ctx.strokeStyle = ascended ? '#e879f9' : '#7e22ce';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, bh + 3, 3);
      ctx.fill();
      ctx.stroke();

      const fg = ctx.createLinearGradient(bx, by, bx + bw, by);
      fg.addColorStop(0, '#7e22ce');
      fg.addColorStop(0.65, '#c084fc');
      fg.addColorStop(1, '#fdf4ff');
      ctx.fillStyle = fg;
      ctx.fillRect(bx, by, bw * prog, bh);

      // Яркая искра на переднем крае заряда
      if (prog > 0.05) {
        drawSoftGlow(ctx, bx + bw * prog, by + bh * 0.5, 7, 'rgba(255, 255, 255, 0.9)', 'rgba(232, 121, 249, 0.4)', 'rgba(0, 0, 0, 0)');
      }
      ctx.restore();
    }
  }

  window.FallenPaladinRenderer = {
    handles,
    drawModel,
    drawDead,
    drawWorldEffects,
    drawOverlayEffects
  };
})();
