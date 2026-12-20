// РЕНДЕР 6 ОБЫЧНЫХ ВРАГОВ ЦИТАДЕЛИ ПЕПЛА
// (guard, spearman, archer, mage, assassin, berserker)
// Чистый Canvas (без PNG и без ctx.shadowBlur), вид сверху (+X — вперёд).
// Только визуал: читает уже синхронизируемые в коопе поля (state, stateTimer,
// stateDuration, attackType, swingDir, blocking, enraged, hurtFlash, stepPhase,
// angle, vx, vy, radius) с безопасными дефолтами.
(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const INK = '#141012';

  const MOB_ARCHES = {
    guard: true,
    spearman: true,
    archer: true,
    mage: true,
    assassin: true,
    berserker: true
  };

  // Единый визуальный код Цитадели Пепла: ржаво-угольная броня,
  // рваные багрово-пепельные плащи, горящие оранжево-красные глаза, тёмная зазубренная сталь.
  const IRON = {
    hi: '#6e625e',
    mid: '#473e3d',
    low: '#2d2628',
    deep: '#1a1517'
  };
  const RUST = {
    hi: '#a86c48',
    mid: '#7a482f',
    low: '#4d2a1c'
  };
  const CRIMSON = {
    hi: '#9e262b',
    mid: '#6e181e',
    low: '#450f14',
    deep: '#24080b'
  };
  const LEATHER = {
    hi: '#5c4234',
    mid: '#3d2a22',
    deep: '#211612'
  };
  const STEEL = {
    hi: '#9c928e',
    mid: '#686060',
    low: '#3f383a',
    deep: '#211d1f'
  };
  const SKIN = {
    hi: '#b58d79',
    mid: '#8f6958',
    low: '#634539'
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

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  // Мягкое радиальное свечение (без ctx.shadowBlur)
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

  // Общий расчёт фазы атаки и движения
  function getAnimState(e, opts) {
    const dur = Math.max(0.01, e.stateDuration || (opts && opts.dur) || 0.35);
    const t = clamp((e.stateTimer || 0) / dur, 0, 1);
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    const moveAmp = clamp(speed / 140, 0, 1);
    const step = e.stepPhase || 0;
    const time = (opts && opts.gameTime) || 0;
    const breathe = Math.sin(time * 3.1 + (e.x || 0) * 0.05) * 0.65;
    const swingDir = e.swingDir === -1 ? -1 : 1;
    const hurt = (e.hurtFlash || 0) > 0;
    const isBlocking = !!(e.blocking || e.state === 'guard');
    return {
      dur,
      t,
      speed,
      moveAmp,
      step,
      time,
      breathe,
      swingDir,
      hurt,
      isBlocking,
      state: e.state || 'idle',
      attackType: e.attackType || 'light'
    };
  }

  // =========================================================================
  // ОБЩИЕ ЭЛЕМЕНТЫ ВРАГОВ ЦИТАДЕЛИ
  // =========================================================================

  // Рваный багрово-пепельный плащ с обугленным зазубренным краем
  function drawTatteredCloak(ctx, s, anim, widthY, lenX, colorHi, colorMid, colorDeep) {
    const sway = Math.sin(anim.step * 1.15) * (2.2 + anim.moveAmp * 3.2) * s + Math.sin(anim.time * 4.2) * 1.1 * s;
    const flutter = Math.cos(anim.time * 5.6 + anim.step) * 1.5 * s;

    ctx.save();
    const g = ctx.createLinearGradient(0, -widthY * s, -lenX * s, widthY * s);
    g.addColorStop(0, colorHi || CRIMSON.hi);
    g.addColorStop(0.55, colorMid || CRIMSON.mid);
    g.addColorStop(1, colorDeep || CRIMSON.deep);

    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(2 * s, -widthY * 0.86 * s);
    ctx.quadraticCurveTo(-lenX * 0.45 * s, -widthY * 1.05 * s + sway * 0.45, -lenX * s, -widthY * 0.62 * s + sway);
    // Рваные зубцы подола
    ctx.lineTo(-lenX * 0.82 * s, -widthY * 0.34 * s + sway * 0.85 + flutter * 0.4);
    ctx.lineTo(-lenX * 1.08 * s, -widthY * 0.08 * s + sway * 0.95 - flutter * 0.3);
    ctx.lineTo(-lenX * 0.84 * s, widthY * 0.16 * s + sway * 0.8 + flutter * 0.5);
    ctx.lineTo(-lenX * 1.04 * s, widthY * 0.48 * s + sway * 0.9);
    ctx.lineTo(-lenX * 0.78 * s, widthY * 0.68 * s + sway * 0.65);
    ctx.quadraticCurveTo(-lenX * 0.42 * s, widthY * 1.04 * s + sway * 0.35, 2 * s, widthY * 0.86 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Обугленные складки пепла поверх плаща
    ctx.strokeStyle = 'rgba(20, 12, 14, 0.52)';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.moveTo(-2 * s, -widthY * 0.35 * s);
    ctx.quadraticCurveTo(-lenX * 0.48 * s, -widthY * 0.3 * s + sway * 0.5, -lenX * 0.84 * s, -widthY * 0.25 * s + sway * 0.8);
    ctx.moveTo(-2 * s, widthY * 0.32 * s);
    ctx.quadraticCurveTo(-lenX * 0.48 * s, widthY * 0.26 * s + sway * 0.45, -lenX * 0.82 * s, widthY * 0.35 * s + sway * 0.75);
    ctx.stroke();
    ctx.restore();
  }

  // Горящие оранжево-красные глаза / прорезь шлема (фирменный маркер врагов Цитадели)
  function drawEmberEyes(ctx, x, ySpread, s, intensity = 1, isSlit = false) {
    ctx.save();
    const glowR = (isSlit ? 6.2 : 5.2) * s * intensity;
    drawSoftGlow(ctx, x + 0.8 * s, 0, glowR, 'rgba(255, 96, 36, 0.52)', 'rgba(255, 52, 20, 0.2)', 'rgba(255, 40, 12, 0)');

    if (isSlit) {
      // Узкая раскалённая прорезь забрала
      ctx.fillStyle = '#0c080a';
      ctx.beginPath();
      ctx.roundRect(x - 1.2 * s, -ySpread * 1.35 * s, 3.2 * s, ySpread * 2.7 * s, 1 * s);
      ctx.fill();

      ctx.fillStyle = '#ff5a2a';
      ctx.fillRect(x - 0.2 * s, -ySpread * 1.08 * s, 1.9 * s, ySpread * 2.16 * s);
      ctx.fillStyle = '#ffcf6e';
      ctx.fillRect(x + 0.35 * s, -ySpread * 0.65 * s, 1.0 * s, ySpread * 1.3 * s);
    } else {
      // Два хищных горящих глаза
      for (const side of [-1, 1]) {
        const ey = side * ySpread * s;
        drawSoftGlow(ctx, x + 0.4 * s, ey, 3.4 * s * intensity, 'rgba(255, 118, 44, 0.68)', 'rgba(255, 58, 22, 0.22)', 'rgba(255, 40, 12, 0)');
        ctx.fillStyle = '#ff5a2a';
        ctx.beginPath();
        ctx.ellipse(x, ey, 1.55 * s, 1.05 * s, side * -0.22, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffe18c';
        ctx.beginPath();
        ctx.arc(x + 0.35 * s, ey, 0.62 * s, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Шипастый железный наплечник
  function drawSpikedPauldron(ctx, x, y, rx, ry, side, s, hurt, spikeCount = 2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(side * 0.16);

    // Шипы, торчащие наружу
    ctx.fillStyle = hurt ? '#ffccc0' : STEEL.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    for (let i = 0; i < spikeCount; i++) {
      const spX = (spikeCount === 1 ? 0 : (i - (spikeCount - 1) * 0.5) * 4.8) * s;
      const baseY = side * (ry * 0.68);
      const tipY = side * (ry + 5.2 * s);
      ctx.beginPath();
      ctx.moveTo(spX - 2.1 * s, baseY);
      ctx.lineTo(spX + 0.8 * s, tipY);
      ctx.lineTo(spX + 2.1 * s, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Пластина наплечника
    const g = ctx.createRadialGradient(-rx * 0.25, -side * ry * 0.2, 1, 0, 0, Math.max(rx, ry) * 1.25);
    if (hurt) {
      g.addColorStop(0, '#ffd8cc');
      g.addColorStop(1, '#c4685e');
    } else {
      g.addColorStop(0, IRON.hi);
      g.addColorStop(0.55, IRON.mid);
      g.addColorStop(1, IRON.deep);
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Ржаво-бронзовая кайма и царапина
    ctx.strokeStyle = hurt ? '#fff0e6' : RUST.hi;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(rx, ry) * 0.72, side > 0 ? 0.2 : -2.9, side > 0 ? 2.9 : -0.2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220, 200, 185, 0.35)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.4, -ry * 0.2);
    ctx.lineTo(rx * 0.35, ry * 0.25);
    ctx.stroke();
    ctx.restore();
  }

  // Фляга крови в руке при лечении (без shadowBlur)
  function drawMobBloodFlask(ctx, s) {
    ctx.save();
    const fx = 13.5 * s;
    const fy = 7 * s;
    drawSoftGlow(ctx, fx, fy, 9.5 * s, 'rgba(255, 58, 72, 0.55)', 'rgba(200, 24, 38, 0.22)', 'rgba(140, 12, 20, 0)');
    const g = ctx.createRadialGradient(fx - 1.5 * s, fy - 1.5 * s, 0.8 * s, fx, fy, 4.8 * s);
    g.addColorStop(0, '#ff9aa2');
    g.addColorStop(0.45, '#d92632');
    g.addColorStop(1, '#5c0a12');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(fx, fy, 4.6 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 1. ОПАЛЬНЫЙ СТРАЖ (guard)
  // =========================================================================

  // Зазубренный тяжёлый фальшион / тесак
  function drawGuardFalchion(ctx, s, hurt, isHeavy) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Навершие и обмотанная рукоять
    ctx.fillStyle = hurt ? '#ffcab8' : IRON.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-11 * s, 0, 2.7 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = LEATHER.mid;
    ctx.fillRect(-9.5 * s, -2.1 * s, 10 * s, 4.2 * s);
    ctx.strokeRect(-9.5 * s, -2.1 * s, 10 * s, 4.2 * s);

    // Зазубренный широкий клинок фальшиона
    const bladeLen = 46 * s;
    const g = ctx.createLinearGradient(0, -4 * s, bladeLen, 5 * s);
    if (hurt) {
      g.addColorStop(0, '#ffe0d4');
      g.addColorStop(1, '#fff4ee');
    } else {
      g.addColorStop(0, STEEL.low);
      g.addColorStop(0.55, STEEL.mid);
      g.addColorStop(1, STEEL.hi);
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(2 * s, -2.6 * s);
    // Обух с грубыми зазубринами
    ctx.lineTo(14 * s, -2.8 * s);
    ctx.lineTo(16.5 * s, -4.7 * s);
    ctx.lineTo(20 * s, -2.6 * s);
    ctx.lineTo(29 * s, -3.1 * s);
    ctx.lineTo(32.5 * s, -5.2 * s);
    ctx.lineTo(36 * s, -3.2 * s);
    // Скошенное остриё фальшиона
    ctx.lineTo(bladeLen, -0.8 * s);
    // Выпуклая тяжёлая режущая кромка
    ctx.quadraticCurveTo(bladeLen * 0.78, 5.8 * s, bladeLen * 0.42, 4.6 * s);
    ctx.lineTo(2 * s, 3.1 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Блик по кромке (алый жар при пробивающем ударе)
    ctx.strokeStyle = isHeavy ? '#ff8b42' : 'rgba(228, 220, 214, 0.55)';
    ctx.lineWidth = isHeavy ? 1.6 * s : 1.0 * s;
    ctx.beginPath();
    ctx.moveTo(5 * s, 2.6 * s);
    ctx.quadraticCurveTo(bladeLen * 0.72, 4.8 * s, bladeLen - 2 * s, -0.4 * s);
    ctx.stroke();

    // Шипастая гарда
    ctx.fillStyle = hurt ? '#ffd6c4' : RUST.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-0.5 * s, -7.2 * s);
    ctx.lineTo(4.2 * s, -5.2 * s);
    ctx.lineTo(3.4 * s, 5.6 * s);
    ctx.lineTo(-0.8 * s, 7.6 * s);
    ctx.lineTo(-2.2 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Тяжёлый шипастый щит Стража (вид сверху / под углом)
  function drawGuardShield(ctx, s, hurt, isBash) {
    ctx.save();
    if (isBash) {
      drawSoftGlow(ctx, 4 * s, 0, 14 * s, 'rgba(255, 110, 48, 0.45)', 'rgba(255, 62, 24, 0.16)', 'rgba(0,0,0,0)');
    }
    // 3 передних шипа на щите
    ctx.fillStyle = hurt ? '#ffd8cc' : STEEL.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    for (const sy of [-8.5, 0, 8.5]) {
      ctx.beginPath();
      ctx.moveTo(2.5 * s, (sy - 2.0) * s);
      ctx.lineTo(8.2 * s, sy * s);
      ctx.lineTo(2.5 * s, (sy + 2.0) * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Основной изогнутый корпус щита
    const g = ctx.createLinearGradient(-4 * s, -14 * s, 5 * s, 14 * s);
    if (hurt) {
      g.addColorStop(0, '#ffd4c8');
      g.addColorStop(1, '#b85c52');
    } else {
      g.addColorStop(0, IRON.hi);
      g.addColorStop(0.5, IRON.low);
      g.addColorStop(1, IRON.deep);
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2.5 * s, -14.5 * s);
    ctx.quadraticCurveTo(5.8 * s, -7 * s, 5.8 * s, 0);
    ctx.quadraticCurveTo(5.8 * s, 7 * s, -2.5 * s, 14.5 * s);
    ctx.quadraticCurveTo(-5.2 * s, 6 * s, -5.2 * s, 0);
    ctx.quadraticCurveTo(-5.2 * s, -6 * s, -2.5 * s, -14.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Багровая эмблема-полоса и ржавая оковка
    ctx.strokeStyle = CRIMSON.hi;
    ctx.lineWidth = 2.1 * s;
    ctx.beginPath();
    ctx.moveTo(0.4 * s, -10.5 * s);
    ctx.quadraticCurveTo(2.6 * s, 0, 0.4 * s, 10.5 * s);
    ctx.stroke();

    // Заклёпки
    ctx.fillStyle = RUST.hi;
    for (const ry of [-10, -4, 4, 10]) {
      ctx.beginPath();
      ctx.arc(2.4 * s, ry * s, 1.15 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGuard(ctx, e, opts) {
    const s = (opts && opts.bodyScale) || 1.0;
    const bob = (opts && opts.bob) || 0;
    const anim = getAnimState(e, opts);
    const hurt = anim.hurt;
    const isBash = anim.attackType === 'enemy_bash' && (anim.state === 'windup' || anim.state === 'active');
    const isHeavy = anim.attackType === 'heavy' || anim.attackType === 'sweep';

    // Кинематика фальшиона
    let swAngle = 0.55 * anim.swingDir;
    let swOffX = 8 * s;
    let swOffY = 13 * s;
    if (anim.state === 'windup' && !isBash) {
      swAngle = lerp(0.55, 1.85, easeOut(anim.t)) * anim.swingDir;
      swOffX = lerp(8, 3, anim.t) * s;
    } else if (anim.state === 'active' && !isBash) {
      swAngle = lerp(1.75, -1.45, easeOut(anim.t)) * anim.swingDir;
      swOffX = 14 * s;
    } else if (anim.state === 'recovery') {
      swAngle = lerp(-1.45, 0.5, anim.t) * anim.swingDir;
      swOffX = lerp(13, 8, anim.t) * s;
    } else if (anim.state === 'stagger') {
      swAngle = 1.95 * anim.swingDir;
      swOffX = 4 * s;
    } else if (anim.isBlocking) {
      swAngle = 0.95;
      swOffX = 5 * s;
    }

    // Кинематика щита
    let shX = 6 * s;
    let shY = -14.5 * s;
    let shRot = -0.58;
    if (anim.isBlocking) {
      shX = 15.5 * s;
      shY = -5.5 * s;
      shRot = -0.16;
    } else if (isBash && anim.state === 'windup') {
      shX = lerp(10, 4, anim.t) * s;
      shY = lerp(-12, -8, anim.t) * s;
      shRot = -0.28;
    } else if (isBash && anim.state === 'active') {
      shX = lerp(8, 22, easeOut(anim.t)) * s;
      shY = -3 * s;
      shRot = -0.05;
    }

    ctx.save();
    ctx.translate(bob * 0.45, 0);

    // 1. Рваная багровая накидка
    drawTatteredCloak(ctx, s, anim, 15.5, 24);

    // 2. Правая рука и фальшион
    ctx.save();
    ctx.translate(swOffX, swOffY);
    ctx.rotate(swAngle);
    drawGuardFalchion(ctx, s, hurt, isHeavy && (anim.state === 'windup' || anim.state === 'active'));
    // Латная перчатка
    ctx.fillStyle = hurt ? '#ffd4c8' : IRON.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-2 * s, 0, 4.1 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Торс — тяжёлая ржаво-угольная кираса
    const torsoG = ctx.createRadialGradient(-2 * s, -3 * s, 2 * s, 0, 0, 17 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#ffd4c8');
      torsoG.addColorStop(1, '#a84b44');
    } else {
      torsoG.addColorStop(0, IRON.hi);
      torsoG.addColorStop(0.55, IRON.mid);
      torsoG.addColorStop(1, IRON.deep);
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.ellipse(0, 0, (12.5 + anim.breathe * 0.4) * s, (16.5 + anim.breathe * 0.3) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Багровая перевязь и железные заклёпки на груди
    ctx.strokeStyle = CRIMSON.mid;
    ctx.lineWidth = 3.2 * s;
    ctx.beginPath();
    ctx.moveTo(-6 * s, -12 * s);
    ctx.lineTo(7 * s, 11 * s);
    ctx.stroke();

    // 4. Тяжёлые шипастые наплечники
    drawSpikedPauldron(ctx, -1 * s, -14.5 * s, 7.6 * s, 6.2 * s, -1, s, hurt, 2);
    drawSpikedPauldron(ctx, -1 * s, 14.5 * s, 7.6 * s, 6.2 * s, 1, s, hurt, 2);

    // 5. Левая рука и тяжёлый шипастый щит
    ctx.save();
    ctx.translate(shX, shY);
    ctx.rotate(shRot);
    drawGuardShield(ctx, s, hurt, isBash);
    ctx.restore();

    // 6. Помятый угловатый шлем с шипастым гребнем и горящей прорезью
    ctx.save();
    ctx.translate(2.5 * s, 0);
    const helmG = ctx.createRadialGradient(-2 * s, -2 * s, 1.5 * s, 0, 0, 10.5 * s);
    if (hurt) {
      helmG.addColorStop(0, '#ffe2d6');
      helmG.addColorStop(1, '#b85c52');
    } else {
      helmG.addColorStop(0, IRON.hi);
      helmG.addColorStop(0.55, IRON.low);
      helmG.addColorStop(1, IRON.deep);
    }
    ctx.fillStyle = helmG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(9.8 * s, -3.5 * s);
    ctx.lineTo(10.8 * s, 0);
    ctx.lineTo(9.8 * s, 3.5 * s);
    ctx.lineTo(4.2 * s, 8.6 * s);
    ctx.lineTo(-5.5 * s, 7.8 * s);
    ctx.lineTo(-9.5 * s, 3.2 * s);
    ctx.lineTo(-9.5 * s, -3.2 * s);
    ctx.lineTo(-5.5 * s, -7.8 * s);
    ctx.lineTo(4.2 * s, -8.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Шипастый гребень вдоль темени
    ctx.fillStyle = hurt ? '#fff0e6' : RUST.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-9.5 * s, -1.6 * s);
    ctx.lineTo(-4 * s, -2.2 * s);
    ctx.lineTo(4.5 * s, -1.5 * s);
    ctx.lineTo(7.5 * s, 0);
    ctx.lineTo(4.5 * s, 1.5 * s);
    ctx.lineTo(-4 * s, 2.2 * s);
    ctx.lineTo(-9.5 * s, 1.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Горящая красная прорезь забрала
    drawEmberEyes(ctx, 6.2 * s, 3.2, s, isBash || isHeavy ? 1.25 : 1.0, true);
    ctx.restore();

    if (anim.state === 'drinking') drawMobBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // 2. КОПЕЙЩИК ПЕПЛА (spearman)
  // =========================================================================

  // Тёмная шипастая алебарда / боевое копьё с обугленным вымпелом
  function drawAshHalberd(ctx, s, anim, hurt, isPierce) {
    ctx.save();
    const shaftBack = -26 * s;
    const shaftFront = 62 * s;

    // Древко из обугленного ясеня
    const shaftG = ctx.createLinearGradient(0, -2.5 * s, 0, 2.5 * s);
    shaftG.addColorStop(0, '#5a4334');
    shaftG.addColorStop(0.5, '#33231c');
    shaftG.addColorStop(1, '#1a110e');
    ctx.fillStyle = shaftG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(shaftBack, -2.1 * s, shaftFront - shaftBack, 4.2 * s, 1.5 * s);
    ctx.fill();
    ctx.stroke();

    // Задний противовес-шип
    ctx.fillStyle = STEEL.mid;
    ctx.beginPath();
    ctx.moveTo(shaftBack, -2.2 * s);
    ctx.lineTo(shaftBack - 7.5 * s, 0);
    ctx.lineTo(shaftBack, 2.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Обугленный багровый лоскут-вымпел у шейки
    const wave = Math.sin(anim.time * 9.5 + anim.step) * 3.2 * s;
    ctx.fillStyle = CRIMSON.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(shaftFront - 8 * s, 2.0 * s);
    ctx.quadraticCurveTo(shaftFront - 16 * s, 7.5 * s + wave * 0.5, shaftFront - 26 * s, 10.5 * s + wave);
    ctx.lineTo(shaftFront - 21 * s, 6.2 * s + wave * 0.7);
    ctx.lineTo(shaftFront - 28 * s, 4.2 * s + wave * 0.9);
    ctx.quadraticCurveTo(shaftFront - 17 * s, 3.2 * s, shaftFront - 12 * s, 1.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Железная оковка перед наконечником
    ctx.fillStyle = RUST.mid;
    ctx.fillRect(shaftFront - 6 * s, -3.1 * s, 6.5 * s, 6.2 * s);
    ctx.strokeRect(shaftFront - 6 * s, -3.1 * s, 6.5 * s, 6.2 * s);

    if (isPierce) {
      drawSoftGlow(ctx, shaftFront + 18 * s, 0, 18 * s, 'rgba(255, 112, 42, 0.55)', 'rgba(255, 58, 22, 0.2)', 'rgba(0,0,0,0)');
    }

    // Боевой наконечник алебарды (длинное гранёное остриё + крюк + боковой шип)
    const tipG = ctx.createLinearGradient(shaftFront, -9 * s, shaftFront + 32 * s, 9 * s);
    if (hurt) {
      tipG.addColorStop(0, '#ffe0d4');
      tipG.addColorStop(1, '#ffffff');
    } else {
      tipG.addColorStop(0, STEEL.low);
      tipG.addColorStop(0.5, STEEL.mid);
      tipG.addColorStop(1, isPierce ? '#ffb066' : STEEL.hi);
    }
    ctx.fillStyle = tipG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(shaftFront, -2.8 * s);
    // Боковой клюв-крюк (-Y)
    ctx.lineTo(shaftFront + 3 * s, -9.8 * s);
    ctx.lineTo(shaftFront + 8.5 * s, -6.2 * s);
    ctx.lineTo(shaftFront + 11 * s, -3.4 * s);
    // Центральное хищное остриё
    ctx.lineTo(shaftFront + 32 * s, 0);
    ctx.lineTo(shaftFront + 11 * s, 3.4 * s);
    // Секирный полумесяц (+Y)
    ctx.quadraticCurveTo(shaftFront + 12 * s, 10.5 * s, shaftFront + 2.5 * s, 11.2 * s);
    ctx.quadraticCurveTo(shaftFront + 4.5 * s, 5.5 * s, shaftFront, 2.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Центральное ребро жёсткости
    ctx.strokeStyle = isPierce ? '#ffe094' : 'rgba(235, 226, 218, 0.6)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(shaftFront + 2 * s, 0);
    ctx.lineTo(shaftFront + 29 * s, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawSpearman(ctx, e, opts) {
    const s = (opts && opts.bodyScale) || 1.0;
    const bob = (opts && opts.bob) || 0;
    const anim = getAnimState(e, opts);
    const hurt = anim.hurt;
    const isPierce = anim.attackType === 'enemy_spear_pierce' && (anim.state === 'windup' || anim.state === 'active');

    // Кинематика выпада алебардой
    let thrustX = 4 * s;
    let poleAngle = 0.08;
    if (anim.state === 'windup') {
      thrustX = lerp(4, isPierce ? -18 : -11, easeOut(anim.t)) * s;
      poleAngle = lerp(0.08, 0.03 * anim.swingDir, anim.t);
    } else if (anim.state === 'active') {
      const peak = isPierce ? 36 : 24;
      thrustX = lerp(-10, peak, easeOut(anim.t)) * s;
      poleAngle = anim.attackType === 'sweep' ? lerp(0.95, -0.95, anim.t) * anim.swingDir : 0;
    } else if (anim.state === 'recovery') {
      thrustX = lerp(22, 4, anim.t) * s;
      poleAngle = lerp(0, 0.08, anim.t);
    } else if (anim.state === 'stagger') {
      thrustX = -8 * s;
      poleAngle = 0.55 * anim.swingDir;
    } else if (anim.isBlocking) {
      thrustX = 2 * s;
      poleAngle = -0.68;
    }

    ctx.save();
    ctx.translate(bob * 0.5, 0);

    // 1. Рваный багрово-пепельный плащ
    drawTatteredCloak(ctx, s, anim, 13.5, 25);

    // 2. Тёмная шипастая алебарда
    ctx.save();
    ctx.translate(thrustX, 9.5 * s);
    ctx.rotate(poleAngle);
    drawAshHalberd(ctx, s, anim, hurt, isPierce);
    // Обе кисти на древке
    ctx.fillStyle = hurt ? '#ffd4c8' : IRON.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(-6 * s, 0, 3.6 * s, 0, TAU);
    ctx.arc(14 * s, -0.5 * s, 3.5 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Поджарый бронированный торс
    const torsoG = ctx.createRadialGradient(-2 * s, -2 * s, 2 * s, 0, 0, 15 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#ffd8cc');
      torsoG.addColorStop(1, '#a84b44');
    } else {
      torsoG.addColorStop(0, IRON.hi);
      torsoG.addColorStop(0.55, IRON.low);
      torsoG.addColorStop(1, IRON.deep);
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.ellipse(0, 0, (11 + anim.breathe * 0.35) * s, (14.5 + anim.breathe * 0.25) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Кожаная портупея
    ctx.strokeStyle = LEATHER.hi;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-5 * s, -11 * s);
    ctx.lineTo(6 * s, 10 * s);
    ctx.stroke();

    // 4. Асимметричный шипастый наплечник (крупный слева, компактный справа)
    drawSpikedPauldron(ctx, 1 * s, -13.2 * s, 8.2 * s, 6.0 * s, -1, s, hurt, 3);
    drawSpikedPauldron(ctx, -2 * s, 12.2 * s, 5.4 * s, 4.4 * s, 1, s, hurt, 1);

    // 5. Остроконечный тёмный шлем-бацинет с красными глазами
    ctx.save();
    ctx.translate(2.5 * s, 0);
    const helmG = ctx.createRadialGradient(-2 * s, -2 * s, 1.2 * s, 0, 0, 10 * s);
    if (hurt) {
      helmG.addColorStop(0, '#ffe2d6');
      helmG.addColorStop(1, '#b85c52');
    } else {
      helmG.addColorStop(0, IRON.hi);
      helmG.addColorStop(0.55, IRON.mid);
      helmG.addColorStop(1, IRON.deep);
    }
    ctx.fillStyle = helmG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    // Вытянутый хищный клюв бацинета вперёд (+X)
    ctx.moveTo(11.8 * s, 0);
    ctx.quadraticCurveTo(8.5 * s, 6.5 * s, 1 * s, 8.0 * s);
    ctx.quadraticCurveTo(-8.5 * s, 8.2 * s, -9.5 * s, 0);
    ctx.quadraticCurveTo(-8.5 * s, -8.2 * s, 1 * s, -8.0 * s);
    ctx.quadraticCurveTo(8.5 * s, -6.5 * s, 11.8 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Острый гребень бацинета
    ctx.strokeStyle = RUST.hi;
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(-8.5 * s, 0);
    ctx.lineTo(9.5 * s, 0);
    ctx.stroke();

    drawEmberEyes(ctx, 5.8 * s, 2.6, s, isPierce ? 1.3 : 1.0, false);
    ctx.restore();

    if (anim.state === 'drinking') drawMobBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // 3. ЛУЧНИК ТЕНИ (archer)
  // =========================================================================

  // Костяной / тёмно-шипастый рекурсивный лук с натяжением тетивы
  function drawShadowBow(ctx, s, drawT, isVolley, hurt) {
    ctx.save();
    const flex = drawT * 3.8 * s;
    const bowTipX = 8.5 * s - flex;
    const bowTipY = 21.5 * s - flex * 0.35;
    const stringPullX = 6 * s - drawT * 15.5 * s;

    // Тетива
    ctx.strokeStyle = drawT > 0.25 ? '#e6c9a8' : '#9c8a78';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bowTipX, -bowTipY);
    ctx.lineTo(stringPullX, 0);
    ctx.lineTo(bowTipX, bowTipY);
    ctx.stroke();

    // Стрела(ы) на тетиве во время натяжения
    if (drawT > 0.08) {
      const angles = isVolley ? [-0.2, 0, 0.2] : [0];
      for (const a of angles) {
        ctx.save();
        ctx.translate(stringPullX, 0);
        ctx.rotate(a);
        const arrowLen = 28 * s;
        // Древко
        ctx.strokeStyle = '#261e1c';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(arrowLen, 0);
        ctx.stroke();

        // Багровое оперение
        ctx.fillStyle = CRIMSON.hi;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(5 * s, -3.2 * s);
        ctx.lineTo(7 * s, 0);
        ctx.lineTo(5 * s, 3.2 * s);
        ctx.closePath();
        ctx.fill();

        // Горящий / тёмный наконечник
        if (drawT > 0.45) {
          drawSoftGlow(ctx, arrowLen + 2 * s, 0, 6.5 * s * drawT, 'rgba(255, 118, 42, 0.72)', 'rgba(255, 58, 22, 0.22)', 'rgba(0,0,0,0)');
        }
        ctx.fillStyle = drawT > 0.55 ? '#ff9442' : STEEL.hi;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(arrowLen + 5.5 * s, 0);
        ctx.lineTo(arrowLen - 1.5 * s, -2.5 * s);
        ctx.lineTo(arrowLen, 0);
        ctx.lineTo(arrowLen - 1.5 * s, 2.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Рекурсивные костяные / шипастые плечи лука
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bowTipX, -bowTipY);
    ctx.bezierCurveTo(16 * s, -15 * s, 19 * s, -6 * s, 16.5 * s, 0);
    ctx.bezierCurveTo(19 * s, 6 * s, 16 * s, 15 * s, bowTipX, bowTipY);
    ctx.stroke();

    ctx.strokeStyle = hurt ? '#ffe2d6' : '#a89782';
    ctx.lineWidth = 2.9 * s;
    ctx.beginPath();
    ctx.moveTo(bowTipX, -bowTipY);
    ctx.bezierCurveTo(16 * s, -15 * s, 19 * s, -6 * s, 16.5 * s, 0);
    ctx.bezierCurveTo(19 * s, 6 * s, 16 * s, 15 * s, bowTipX, bowTipY);
    ctx.stroke();

    // Тёмные железные шипы на рогах лука
    ctx.fillStyle = IRON.low;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(15.5 * s, side * 10 * s);
      ctx.lineTo(20.5 * s, side * 13 * s);
      ctx.lineTo(13.5 * s, side * 13.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Багровая обмотка рукояти лука
    ctx.fillStyle = CRIMSON.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.fillRect(14.5 * s, -3.5 * s, 3.8 * s, 7 * s);
    ctx.strokeRect(14.5 * s, -3.5 * s, 3.8 * s, 7 * s);
    ctx.restore();
  }

  function drawArcher(ctx, e, opts) {
    const s = (opts && opts.bodyScale) || 1.0;
    const bob = (opts && opts.bob) || 0;
    const anim = getAnimState(e, opts);
    const hurt = anim.hurt;
    const isVolley = anim.attackType === 'volley';

    let drawT = 0;
    if (anim.state === 'windup') {
      drawT = easeOut(anim.t);
    } else if (anim.state === 'active') {
      drawT = Math.max(0, 1 - anim.t * 3.5);
    }

    ctx.save();
    ctx.translate(bob * 0.4, 0);

    // 1. Рваный плащ-накидка
    drawTatteredCloak(ctx, s, anim, 12.5, 22, '#4a181e', '#301015', '#17080b');

    // 2. Колчан с красно-оперёнными стрелами за спиной
    ctx.save();
    ctx.translate(-9.5 * s, 7.5 * s);
    ctx.rotate(0.45);
    ctx.fillStyle = LEATHER.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-6.5 * s, -3.5 * s, 12 * s, 7 * s, 2.2 * s);
    ctx.fill();
    ctx.stroke();
    // Торчащее багровое оперение стрел
    ctx.fillStyle = CRIMSON.hi;
    for (const fy of [-2.2, 0, 2.2]) {
      ctx.beginPath();
      ctx.moveTo(-6 * s, fy * s);
      ctx.lineTo(-10.5 * s, (fy - 1.3) * s);
      ctx.lineTo(-9.5 * s, (fy + 1.1) * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Костяной шипастый рекурсивный лук
    ctx.save();
    ctx.translate(5 * s, -2 * s);
    drawShadowBow(ctx, s, drawT, isVolley, hurt);
    ctx.restore();

    // 4. Лёгкий кожаный торс с перекрестьем ремней
    const torsoG = ctx.createRadialGradient(-1 * s, -2 * s, 1.5 * s, 0, 0, 14 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#ffd8cc');
      torsoG.addColorStop(1, '#a84b44');
    } else {
      torsoG.addColorStop(0, '#4a3a36');
      torsoG.addColorStop(0.6, '#2b2223');
      torsoG.addColorStop(1, '#171214');
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.ellipse(0, 0, (10 + anim.breathe * 0.3) * s, (13.2 + anim.breathe * 0.25) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Кожаные ремни с бронзовой пряжкой
    ctx.strokeStyle = LEATHER.hi;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(-5 * s, -10 * s);
    ctx.lineTo(5 * s, 10 * s);
    ctx.moveTo(-5 * s, 10 * s);
    ctx.lineTo(5 * s, -10 * s);
    ctx.stroke();

    // Небольшие кожано-железные наплечники
    drawSpikedPauldron(ctx, -0.5 * s, -11.5 * s, 5.2 * s, 4.2 * s, -1, s, hurt, 1);
    drawSpikedPauldron(ctx, -0.5 * s, 11.5 * s, 5.2 * s, 4.2 * s, 1, s, hurt, 1);

    // 5. Остроконечный капюшон с тканевой маской и горящими красными глазами
    ctx.save();
    ctx.translate(2 * s, 0);
    const hoodG = ctx.createRadialGradient(-2 * s, 0, 1.5 * s, -1 * s, 0, 11 * s);
    if (hurt) {
      hoodG.addColorStop(0, '#ffd8cc');
      hoodG.addColorStop(1, '#9c423b');
    } else {
      hoodG.addColorStop(0, '#4f1b20');
      hoodG.addColorStop(0.6, '#2d1216');
      hoodG.addColorStop(1, '#140b0e');
    }
    ctx.fillStyle = hoodG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12.5 * s, 0);
    ctx.quadraticCurveTo(-4 * s, -9.8 * s, 7.2 * s, -6.8 * s);
    ctx.quadraticCurveTo(10.5 * s, 0, 7.2 * s, 6.8 * s);
    ctx.quadraticCurveTo(-4 * s, 9.8 * s, -12.5 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Тёмная глубина капюшона + тканевая полумаска
    ctx.fillStyle = '#0e0a0c';
    ctx.beginPath();
    ctx.ellipse(5.5 * s, 0, 3.6 * s, 5.2 * s, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#2d1a1c';
    ctx.beginPath();
    ctx.ellipse(7.2 * s, 0, 2.2 * s, 4.1 * s, 0, -1.2, 1.2);
    ctx.fill();

    // Горящие красные глаза
    drawEmberEyes(ctx, 5.6 * s, 2.3, s, 0.95 + drawT * 0.4, false);
    ctx.restore();

    if (anim.state === 'drinking') drawMobBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // 4. МАГ ОГНЯ — ПИРОМАНТ-КУЛЬТИСТ (mage)
  // =========================================================================

  // Обсидиановый посох с решётчатой железной жаровней и живым огнём
  function drawCultistBrazierStaff(ctx, s, anim, castPower, hurt) {
    ctx.save();
    // Обсидиановое древко
    const shaftG = ctx.createLinearGradient(0, -2.5 * s, 0, 2.5 * s);
    shaftG.addColorStop(0, '#463d42');
    shaftG.addColorStop(0.5, '#211b20');
    shaftG.addColorStop(1, '#0e0b0e');
    ctx.fillStyle = shaftG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-20 * s, -2.0 * s, 50 * s, 4.0 * s, 1.5 * s);
    ctx.fill();
    ctx.stroke();

    // Железные кольца-перехваты
    ctx.fillStyle = RUST.mid;
    for (const rx of [-12, 4, 22]) {
      ctx.fillRect(rx * s, -2.7 * s, 2.5 * s, 5.4 * s);
    }

    // Навершие: решётчатая железная жаровня
    const bx = 34 * s;
    const fireR = (7.2 + castPower * 4.5 + Math.sin(anim.time * 16) * 0.9) * s;

    // Свечение пламени (без shadowBlur)
    drawSoftGlow(
      ctx,
      bx,
      0,
      fireR * 2.1,
      `rgba(255, 168, 56, ${0.55 + castPower * 0.35})`,
      `rgba(255, 68, 22, ${0.26 + castPower * 0.2})`,
      'rgba(255, 40, 10, 0)'
    );

    // Чаша жаровни
    ctx.fillStyle = hurt ? '#ffd4c8' : IRON.low;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, 0, 7.6 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Живое многослойное пламя внутри жаровни
    const flick1 = Math.sin(anim.time * 18) * 1.4 * s;
    const flick2 = Math.cos(anim.time * 23) * 1.2 * s;
    ctx.fillStyle = '#e03616';
    ctx.beginPath();
    ctx.arc(bx + flick1 * 0.4, flick2 * 0.4, 5.8 * s * (0.9 + castPower * 0.28), 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#ff8b2b';
    ctx.beginPath();
    ctx.arc(bx + flick2 * 0.5, -flick1 * 0.4, 4.1 * s * (0.9 + castPower * 0.3), 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#fff0a6';
    ctx.beginPath();
    ctx.arc(bx, 0, 2.2 * s * (0.9 + castPower * 0.35), 0, TAU);
    ctx.fill();

    // Железные прутья клетки жаровни поверх огня + 3 шипа
    ctx.strokeStyle = IRON.hi;
    ctx.lineWidth = 1.35 * s;
    ctx.beginPath();
    ctx.moveTo(bx - 7.4 * s, 0);
    ctx.lineTo(bx + 7.4 * s, 0);
    ctx.moveTo(bx, -7.4 * s);
    ctx.lineTo(bx, 7.4 * s);
    ctx.stroke();

    ctx.fillStyle = IRON.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    for (const a of [-0.95, 0, 0.95]) {
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(bx + ca * 6.5 * s - sa * 1.8 * s, sa * 6.5 * s + ca * 1.8 * s);
      ctx.lineTo(bx + ca * 11.8 * s, sa * 11.8 * s);
      ctx.lineTo(bx + ca * 6.5 * s + sa * 1.8 * s, sa * 6.5 * s - ca * 1.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMage(ctx, e, opts) {
    const s = (opts && opts.bodyScale) || 1.0;
    const bob = (opts && opts.bob) || 0;
    const anim = getAnimState(e, opts);
    const hurt = anim.hurt;
    const isBurst = anim.attackType === 'fire_burst';

    let castPower = 0;
    let staffAngle = 0.24;
    let staffX = 4 * s;
    if (anim.state === 'windup') {
      castPower = easeOut(anim.t) * (isBurst ? 1.25 : 1.0);
      staffAngle = lerp(0.24, -0.08, anim.t);
      staffX = lerp(4, 11, anim.t) * s;
    } else if (anim.state === 'active') {
      castPower = Math.max(0.2, (1 - anim.t) * 1.25);
      staffAngle = -0.14;
      staffX = 14 * s;
    } else if (anim.state === 'recovery') {
      castPower = Math.max(0, (1 - anim.t) * 0.4);
      staffAngle = lerp(-0.14, 0.24, anim.t);
      staffX = lerp(12, 4, anim.t) * s;
    }

    ctx.save();
    ctx.translate(bob * 0.45, 0);

    // 1. Рваная угольно-багровая мантия культиста с тлеющей каймой
    drawTatteredCloak(ctx, s, anim, 15.2, 26, '#571618', '#331114', '#16090c');

    // Тлеющая оранжевая кайма на подоле
    ctx.strokeStyle = `rgba(255, 112, 42, ${0.42 + castPower * 0.45})`;
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.arc(-4 * s, 0, 14.5 * s, 2.05, 4.23);
    ctx.stroke();

    // 2. Обсидиановый посох с жаровней (правая рука)
    ctx.save();
    ctx.translate(staffX, 11 * s);
    ctx.rotate(staffAngle);
    drawCultistBrazierStaff(ctx, s, anim, castPower, hurt);
    ctx.restore();

    // 3. Левая рука (вспышка огня при чтении заклинания)
    if (castPower > 0.15) {
      const lx = (12 + castPower * 4) * s;
      const ly = -11 * s;
      drawSoftGlow(ctx, lx, ly, (8 + castPower * 5) * s, 'rgba(255, 174, 66, 0.72)', 'rgba(255, 68, 22, 0.28)', 'rgba(0,0,0,0)');
      ctx.fillStyle = '#ff9d3b';
      ctx.beginPath();
      ctx.arc(lx, ly, (2.6 + castPower * 1.4) * s, 0, TAU);
      ctx.fill();
    }

    // 4. Оплечье мантии и железные когтистые застёжки
    const robeG = ctx.createRadialGradient(-2 * s, -2 * s, 2 * s, 0, 0, 15 * s);
    if (hurt) {
      robeG.addColorStop(0, '#ffd8cc');
      robeG.addColorStop(1, '#a84b44');
    } else {
      robeG.addColorStop(0, '#6b1c1f');
      robeG.addColorStop(0.55, '#3b1317');
      robeG.addColorStop(1, '#1a0a0d');
    }
    ctx.fillStyle = robeG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, (11.2 + anim.breathe * 0.35) * s, (15 + anim.breathe * 0.3) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Железные шипастые накладки на плечах мантии
    drawSpikedPauldron(ctx, 0, -13 * s, 6.2 * s, 4.6 * s, -1, s, hurt, 2);
    drawSpikedPauldron(ctx, 0, 13 * s, 6.2 * s, 4.6 * s, 1, s, hurt, 2);

    // 5. Капюшон культиста + железная рогатая/зазубренная маска
    ctx.save();
    ctx.translate(2 * s, 0);
    // Капюшон
    ctx.fillStyle = hurt ? '#ffb8ad' : '#2e1014';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12 * s, 0);
    ctx.quadraticCurveTo(-3 * s, -10 * s, 7 * s, -7.2 * s);
    ctx.quadraticCurveTo(10.5 * s, 0, 7 * s, 7.2 * s);
    ctx.quadraticCurveTo(-3 * s, 10 * s, -12 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Изогнутые железные рога маски
    ctx.fillStyle = hurt ? '#ffe2d6' : IRON.hi;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(4 * s, side * 5.2 * s);
      ctx.quadraticCurveTo(9.5 * s, side * 9.5 * s, 1.5 * s, side * 12.8 * s);
      ctx.quadraticCurveTo(4.5 * s, side * 8.2 * s, 1.2 * s, side * 5.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Железная зазубренная маска спереди
    ctx.fillStyle = hurt ? '#ffe8dc' : IRON.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(9.8 * s, 0);
    ctx.lineTo(7.4 * s, -5.6 * s);
    ctx.lineTo(3.2 * s, -5.2 * s);
    ctx.lineTo(3.2 * s, 5.2 * s);
    ctx.lineTo(7.4 * s, 5.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Пылающие глаза из прорезей маски
    drawEmberEyes(ctx, 6.6 * s, 2.4, s, 1.05 + castPower * 0.55, false);
    ctx.restore();

    if (anim.state === 'drinking') drawMobBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // 5. АССАСИН СУМЕРЕК (assassin)
  // =========================================================================

  // Изогнутый зазубренный клинок-серп (тёмная сталь с багрово-кровавым отливом)
  function drawCrimsonSickleBlade(ctx, s, side, hurt, isPierce) {
    ctx.save();
    ctx.scale(1, side);

    // Рукоять и шипастая дужка
    ctx.fillStyle = LEATHER.deep;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.fillRect(-7.5 * s, -1.8 * s, 8.5 * s, 3.6 * s);
    ctx.strokeRect(-7.5 * s, -1.8 * s, 8.5 * s, 3.6 * s);

    if (isPierce) {
      drawSoftGlow(ctx, 18 * s, 2 * s, 11 * s, 'rgba(255, 64, 48, 0.5)', 'rgba(180, 18, 28, 0.2)', 'rgba(0,0,0,0)');
    }

    // Изогнутый серповидный зазубренный клинок
    const g = ctx.createLinearGradient(0, -3 * s, 34 * s, 7 * s);
    if (hurt) {
      g.addColorStop(0, '#ffd8cc');
      g.addColorStop(1, '#ffffff');
    } else {
      g.addColorStop(0, STEEL.deep);
      g.addColorStop(0.5, STEEL.low);
      g.addColorStop(1, '#8c3438');
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(1 * s, -2.0 * s);
    // Внешняя изогнутая дуга обуха
    ctx.quadraticCurveTo(18 * s, -4.5 * s, 33 * s, 4.8 * s);
    // Внутренняя вогнутая серповидная кромка с зазубринами
    ctx.quadraticCurveTo(23 * s, 4.5 * s, 18 * s, 2.2 * s);
    ctx.lineTo(15.5 * s, 4.2 * s);
    ctx.lineTo(12.5 * s, 1.8 * s);
    ctx.lineTo(9.5 * s, 3.8 * s);
    ctx.lineTo(1 * s, 2.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Багрово-кровавый отлив по режущей кромке (резкий контраст с ледяным ассасином-игроком!)
    ctx.strokeStyle = isPierce ? '#ff5842' : '#c92a32';
    ctx.lineWidth = 1.35 * s;
    ctx.beginPath();
    ctx.moveTo(4 * s, 2.2 * s);
    ctx.quadraticCurveTo(20 * s, 3.6 * s, 31.5 * s, 4.5 * s);
    ctx.stroke();

    // Шипастая гарда
    ctx.fillStyle = IRON.mid;
    ctx.beginPath();
    ctx.moveTo(0, -4.5 * s);
    ctx.lineTo(3.2 * s, 0);
    ctx.lineTo(0, 5.2 * s);
    ctx.lineTo(-1.8 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawAssassin(ctx, e, opts) {
    const s = (opts && opts.bodyScale) || 0.9;
    const bob = (opts && opts.bob) || 0;
    const anim = getAnimState(e, opts);
    const hurt = anim.hurt;
    const isPierce = anim.attackType === 'enemy_pierce' && (anim.state === 'windup' || anim.state === 'active');

    // Кинематика двух серповидных клинков (поочерёдный удар или парный рывок)
    let leftA = -0.68;
    let rightA = 0.68;
    let leftX = 8 * s;
    let rightX = 8 * s;

    if (isPierce) {
      if (anim.state === 'windup') {
        leftA = lerp(-0.68, -0.15, anim.t);
        rightA = lerp(0.68, 0.15, anim.t);
        leftX = rightX = lerp(8, 2, anim.t) * s;
      } else {
        leftA = -0.08;
        rightA = 0.08;
        leftX = rightX = lerp(4, 19, easeOut(anim.t)) * s;
      }
    } else if (anim.state === 'windup') {
      if (anim.swingDir > 0) {
        rightA = lerp(0.68, 1.85, easeOut(anim.t));
        leftA = lerp(-0.68, -1.05, anim.t);
      } else {
        leftA = lerp(-0.68, -1.85, easeOut(anim.t));
        rightA = lerp(0.68, 1.05, anim.t);
      }
    } else if (anim.state === 'active') {
      if (anim.swingDir > 0) {
        rightA = lerp(1.75, -1.35, easeOut(anim.t));
        rightX = 14 * s;
        leftA = -0.95;
      } else {
        leftA = lerp(-1.75, 1.35, easeOut(anim.t));
        leftX = 14 * s;
        rightA = 0.95;
      }
    } else if (anim.state === 'recovery') {
      rightA = lerp(anim.swingDir > 0 ? -1.3 : 0.9, 0.68, anim.t);
      leftA = lerp(anim.swingDir < 0 ? 1.3 : -0.9, -0.68, anim.t);
    } else if (anim.state === 'backstep') {
      leftA = -1.25;
      rightA = 1.25;
    }

    ctx.save();
    ctx.translate(bob * 0.6, 0);

    // 1. Тёмно-багровый плащ-шарф с двумя летящими хвостами
    drawTatteredCloak(ctx, s, anim, 10.5, 25, '#6e1720', '#420d14', '#1a0609');

    // 2. Два изогнутых зазубренных клинка-серпа
    ctx.save();
    ctx.translate(leftX, -11.5 * s);
    ctx.rotate(leftA);
    drawCrimsonSickleBlade(ctx, s, -1, hurt, isPierce);
    ctx.restore();

    ctx.save();
    ctx.translate(rightX, 11.5 * s);
    ctx.rotate(rightA);
    drawCrimsonSickleBlade(ctx, s, 1, hurt, isPierce);
    ctx.restore();

    // 3. Лёгкая шипастая кожаная броня
    const torsoG = ctx.createRadialGradient(-1 * s, -1 * s, 1.5 * s, 0, 0, 13 * s);
    if (hurt) {
      torsoG.addColorStop(0, '#ffd8cc');
      torsoG.addColorStop(1, '#a84b44');
    } else {
      torsoG.addColorStop(0, '#3e3034');
      torsoG.addColorStop(0.6, '#231b1f');
      torsoG.addColorStop(1, '#120d10');
    }
    ctx.fillStyle = torsoG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.ellipse(0, 0, (9.5 + anim.breathe * 0.25) * s, (12.8 + anim.breathe * 0.2) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Багровый воротник-шарф
    ctx.strokeStyle = CRIMSON.hi;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.arc(0.5 * s, 0, 8.8 * s, -2.2, 2.2);
    ctx.stroke();

    // Лёгкие шипастые наплечники
    drawSpikedPauldron(ctx, 0, -11.5 * s, 5.2 * s, 3.8 * s, -1, s, hurt, 2);
    drawSpikedPauldron(ctx, 0, 11.5 * s, 5.2 * s, 3.8 * s, 1, s, hurt, 2);

    // 4. Капюшон + железная полумаска-череп с алыми глазами
    ctx.save();
    ctx.translate(2 * s, 0);
    ctx.fillStyle = hurt ? '#ffc4b8' : '#21181c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(0, 0, 7.6 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Железная полумаска-череп (пепельно-костяной металл)
    ctx.fillStyle = hurt ? '#fff0e6' : '#8a7e78';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(8.4 * s, 0);
    ctx.lineTo(6.2 * s, -4.8 * s);
    ctx.lineTo(2.4 * s, -4.2 * s);
    ctx.lineTo(2.4 * s, 4.2 * s);
    ctx.lineTo(6.2 * s, 4.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Зубчатые прорези маски-черепа
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(6.8 * s, -2.2 * s);
    ctx.lineTo(6.8 * s, 2.2 * s);
    ctx.stroke();

    // Алые горящие глаза
    drawEmberEyes(ctx, 4.5 * s, 2.3, s, isPierce ? 1.35 : 1.05, false);
    ctx.restore();

    if (anim.state === 'drinking') drawMobBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // 6. БЕРСЕРК КРОВИ (berserker)
  // =========================================================================

  // Огромный грубый зазубренный тесак / шипастая секира
  function drawBloodGreataxe(ctx, s, hurt, heatLevel) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Тяжёлое железно-деревянное древко с шипом-противовесом
    ctx.fillStyle = LEATHER.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.roundRect(-18 * s, -2.6 * s, 66 * s, 5.2 * s, 1.8 * s);
    ctx.fill();
    ctx.stroke();

    // Железный шип на пятке древка
    ctx.fillStyle = IRON.mid;
    ctx.beginPath();
    ctx.moveTo(-18 * s, -2.6 * s);
    ctx.lineTo(-24 * s, 0);
    ctx.lineTo(-18 * s, 2.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Алый жар на кромке в ярости или замахе
    if (heatLevel > 0.1) {
      drawSoftGlow(
        ctx,
        36 * s,
        8 * s,
        (16 + heatLevel * 8) * s,
        `rgba(255, 92, 34, ${0.42 * heatLevel})`,
        `rgba(220, 32, 18, ${0.18 * heatLevel})`,
        'rgba(0,0,0,0)'
      );
    }

    // Обух-шип с обратной стороны (-Y)
    ctx.fillStyle = hurt ? '#ffd8cc' : IRON.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(26 * s, -2.4 * s);
    ctx.lineTo(35 * s, -12.5 * s);
    ctx.lineTo(40 * s, -2.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Огромное зазубренное полотно секиры (+Y)
    const bladeG = ctx.createLinearGradient(22 * s, 0, 54 * s, 22 * s);
    if (hurt) {
      bladeG.addColorStop(0, '#ffd8cc');
      bladeG.addColorStop(1, '#ffffff');
    } else if (heatLevel > 0.35) {
      bladeG.addColorStop(0, STEEL.low);
      bladeG.addColorStop(0.55, '#8c3228');
      bladeG.addColorStop(1, '#ff7832');
    } else {
      bladeG.addColorStop(0, STEEL.deep);
      bladeG.addColorStop(0.55, STEEL.mid);
      bladeG.addColorStop(1, STEEL.hi);
    }
    ctx.fillStyle = bladeG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22 * s, 2.4 * s);
    ctx.lineTo(48 * s, 2.2 * s);
    // Верхний шип навершия
    ctx.lineTo(56 * s, 0);
    ctx.lineTo(50 * s, 8.5 * s);
    // Зазубренная дуга рубящей кромки
    ctx.lineTo(47 * s, 12.2 * s);
    ctx.lineTo(49.5 * s, 15.5 * s);
    ctx.lineTo(42 * s, 19.5 * s);
    ctx.lineTo(38 * s, 17.2 * s);
    ctx.lineTo(34 * s, 20.5 * s);
    ctx.quadraticCurveTo(25 * s, 16.5 * s, 21 * s, 10.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Раскалённая / кровавая режущая кромка
    ctx.strokeStyle = heatLevel > 0.2 ? '#ffae4a' : '#b82a2a';
    ctx.lineWidth = (1.5 + heatLevel * 1.1) * s;
    ctx.beginPath();
    ctx.moveTo(51 * s, 6.5 * s);
    ctx.quadraticCurveTo(42 * s, 18.8 * s, 24 * s, 13.5 * s);
    ctx.stroke();
    ctx.restore();
  }

  function drawBerserker(ctx, e, opts) {
    const s = (opts && opts.bodyScale) || 1.12;
    const bob = (opts && opts.bob) || 0;
    const anim = getAnimState(e, opts);
    const hurt = anim.hurt;
    const enraged = !!e.enraged;
    const isSpin = anim.attackType === 'enemy_spin';
    const isHeavy = anim.attackType === 'heavy' || anim.attackType === 'sweep' || isSpin;

    const heatLevel = clamp(
      (enraged ? 0.8 : 0) + (anim.state === 'windup' || anim.state === 'active' ? (isHeavy ? 0.6 : 0.3) : 0),
      0,
      1.2
    );

    // Кинематика огромной секиры и вращения в «Кровавом вихре»
    let bodySpin = 0;
    let axeAngle = 0.62 * anim.swingDir;
    let axeX = 7 * s;
    let axeY = 14 * s;

    if (isSpin && anim.state === 'active') {
      bodySpin = anim.t * TAU * anim.swingDir;
      axeAngle = 0.25 * anim.swingDir;
      axeX = 11 * s;
    } else if (anim.state === 'windup') {
      axeAngle = lerp(0.62, 2.05, easeOut(anim.t)) * anim.swingDir;
      axeX = lerp(7, 2, anim.t) * s;
    } else if (anim.state === 'active') {
      axeAngle = lerp(1.95, -1.55, easeOut(anim.t)) * anim.swingDir;
      axeX = 14 * s;
    } else if (anim.state === 'recovery') {
      axeAngle = lerp(-1.55, 0.58, anim.t) * anim.swingDir;
      axeX = lerp(13, 7, anim.t) * s;
    } else if (anim.state === 'stagger') {
      axeAngle = 2.0 * anim.swingDir;
    }

    ctx.save();
    ctx.translate(bob * 0.55, 0);
    if (bodySpin !== 0) ctx.rotate(bodySpin);

    // Аура ярости при <= 45% ОЗ (без shadowBlur)
    if (enraged) {
      const pulse = 0.85 + 0.15 * Math.sin(anim.time * 10);
      drawSoftGlow(ctx, 0, 0, 29 * s * pulse, 'rgba(255, 52, 28, 0.24)', 'rgba(180, 18, 22, 0.12)', 'rgba(0,0,0,0)');
    }

    // 1. Рваная багровая накидка-шкура
    drawTatteredCloak(ctx, s, anim, 16.5, 23, '#7a191d', '#4d1014', '#22070a');

    // 2. Огромная зазубренная секира
    ctx.save();
    ctx.translate(axeX, axeY);
    ctx.rotate(axeAngle);
    drawBloodGreataxe(ctx, s, hurt, heatLevel);
    // Массивная кисть
    ctx.fillStyle = hurt ? '#ffd8cc' : SKIN.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 4.3 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Массивный торс с открытыми шрамированными плечами
    const skinG = ctx.createRadialGradient(-2 * s, -3 * s, 2 * s, 0, 0, 19 * s);
    if (hurt) {
      skinG.addColorStop(0, '#ffe2d6');
      skinG.addColorStop(1, '#b85c52');
    } else {
      skinG.addColorStop(0, SKIN.hi);
      skinG.addColorStop(0.55, SKIN.mid);
      skinG.addColorStop(1, SKIN.low);
    }
    ctx.fillStyle = skinG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.ellipse(0, 0, (13.2 + anim.breathe * 0.5) * s, (18.2 + anim.breathe * 0.4) * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Боевые багровые руны / татуировки на открытом правом плече и груди
    ctx.strokeStyle = enraged ? '#ff5830' : '#961e24';
    ctx.lineWidth = 1.65 * s;
    ctx.beginPath();
    ctx.moveTo(-4 * s, 10 * s);
    ctx.lineTo(3 * s, 14.5 * s);
    ctx.lineTo(6.5 * s, 10.5 * s);
    ctx.moveTo(0, 12.2 * s);
    ctx.lineTo(2 * s, 16.5 * s);
    ctx.stroke();

    // Грубая кожаная перевязь с железным кольцом
    ctx.strokeStyle = LEATHER.deep;
    ctx.lineWidth = 3.6 * s;
    ctx.beginPath();
    ctx.moveTo(-7 * s, -13 * s);
    ctx.lineTo(7 * s, 13 * s);
    ctx.stroke();

    // 4. Один массивный асимметричный шипастый наплечник слева (-Y)
    drawSpikedPauldron(ctx, 0.5 * s, -15.2 * s, 9.2 * s, 7.2 * s, -1, s, hurt, 3);

    // 5. Голова: железная полумаска / рогатый венец с горящими глазами
    ctx.save();
    ctx.translate(2.5 * s, 0);

    // Дикие тёмные волосы сзади
    ctx.fillStyle = '#1b1416';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-2.5 * s, 0, 8.2 * s, 8.6 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Массивные изогнутые железные рога венца
    ctx.fillStyle = hurt ? '#ffe2d6' : '#bfb09c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(2.5 * s, side * 6.5 * s);
      ctx.quadraticCurveTo(10.5 * s, side * 12 * s, 2 * s, side * 16.2 * s);
      ctx.quadraticCurveTo(4.2 * s, side * 11 * s, -1.5 * s, side * 7.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Железный венец-полумаска
    ctx.fillStyle = hurt ? '#ffd8cc' : IRON.mid;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0.5 * s, 0, 8.4 * s, -1.7, 1.7);
    ctx.lineTo(-2 * s, 7.5 * s);
    ctx.lineTo(-2 * s, -7.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Шип на лбу венца
    ctx.fillStyle = RUST.hi;
    ctx.beginPath();
    ctx.moveTo(7.5 * s, -2.2 * s);
    ctx.lineTo(12.2 * s, 0);
    ctx.lineTo(7.5 * s, 2.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Пылающие яростные глаза
    drawEmberEyes(ctx, 5.8 * s, 2.8, s, enraged ? 1.45 : 1.1, false);
    ctx.restore();

    if (anim.state === 'drinking') drawMobBloodFlask(ctx, s);
    ctx.restore();
  }

  // =========================================================================
  // ОТРИСОВКА ТРУПОВ (drawDead) — ВЫРАЗИТЕЛЬНАЯ ДЛЯ КАЖДОГО ИЗ 6 МОБОВ
  // =========================================================================

  function drawBloodPool(ctx, s) {
    const bg = ctx.createRadialGradient(0, 2 * s, 3 * s, 0, 2 * s, 26 * s);
    bg.addColorStop(0, 'rgba(72, 10, 14, 0.68)');
    bg.addColorStop(0.65, 'rgba(28, 6, 8, 0.36)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 27 * s, 17 * s, 0, 0, TAU);
    ctx.fill();
  }

  function drawDead(ctx, e) {
    if (!e) return;
    const arch = e.archetype;
    const s = arch === 'berserker' ? 1.12 : arch === 'assassin' ? 0.9 : 1.0;

    ctx.save();
    ctx.rotate((e.angle || 0) + 0.55);

    // 1. Лужа крови под павшим врагом
    drawBloodPool(ctx, s);

    // 2. Опавший рваный багрово-пепельный плащ
    ctx.fillStyle = CRIMSON.low;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-4 * s, 1 * s, 21 * s, 12.5 * s, 0.14, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // 3. Опавшее тело
    ctx.fillStyle = arch === 'berserker' ? SKIN.low : arch === 'mage' ? '#2c1014' : IRON.low;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(1 * s, 0, 16.5 * s, 9.8 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // 4. Уникальные детали трупа и отброшенное оружие каждого из 6 врагов
    const deadAnim = { time: 0, step: 0, moveAmp: 0 };
    if (arch === 'guard') {
      // Отброшенный щит и фальшион
      ctx.save();
      ctx.translate(-8 * s, -15 * s);
      ctx.rotate(-1.05);
      drawGuardShield(ctx, s * 0.85, false, false);
      ctx.restore();

      ctx.save();
      ctx.translate(4 * s, 14 * s);
      ctx.rotate(0.45);
      drawGuardFalchion(ctx, s * 0.82, false, false);
      ctx.restore();

      // Упавший шлем с гребнем
      ctx.fillStyle = IRON.mid;
      ctx.beginPath();
      ctx.arc(14 * s, 1 * s, 6.8 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (arch === 'spearman') {
      // Упавшая алебарда с вымпелом
      ctx.save();
      ctx.translate(-12 * s, 13 * s);
      ctx.rotate(-0.22);
      drawAshHalberd(ctx, s * 0.8, deadAnim, false, false);
      ctx.restore();

      // Остроконечный бацинет
      ctx.fillStyle = IRON.mid;
      ctx.beginPath();
      ctx.ellipse(14 * s, 0, 7.6 * s, 5.5 * s, 0.2, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (arch === 'archer') {
      // Брошенный костяной лук рядом
      ctx.save();
      ctx.translate(-2 * s, -15 * s);
      ctx.rotate(-0.9);
      drawShadowBow(ctx, s * 0.82, 0, false, false);
      ctx.restore();

      // Рассыпанные стрелы
      ctx.strokeStyle = '#2a201d';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(6 * s, 12 * s);
      ctx.lineTo(22 * s, 16 * s);
      ctx.moveTo(3 * s, 15 * s);
      ctx.lineTo(18 * s, 11 * s);
      ctx.stroke();

      // Опавший капюшон
      ctx.fillStyle = '#2d1216';
      ctx.beginPath();
      ctx.ellipse(13 * s, 0.5 * s, 6.8 * s, 5.4 * s, 0.15, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (arch === 'mage') {
      // Погасший посох с пустой жаровней рядом
      ctx.save();
      ctx.translate(-8 * s, 14 * s);
      ctx.rotate(-0.3);
      ctx.fillStyle = '#1c171b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.fillRect(-16 * s, -1.8 * s, 42 * s, 3.6 * s);
      ctx.strokeRect(-16 * s, -1.8 * s, 42 * s, 3.6 * s);
      ctx.fillStyle = IRON.low;
      ctx.beginPath();
      ctx.arc(28 * s, 0, 6.2 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Откатившаяся рогатая железная маска
      ctx.fillStyle = IRON.mid;
      ctx.beginPath();
      ctx.arc(14 * s, -1 * s, 6.2 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (arch === 'assassin') {
      // Два брошенных серпа-клинка по сторонам
      ctx.save();
      ctx.translate(4 * s, -14 * s);
      ctx.rotate(-0.85);
      drawCrimsonSickleBlade(ctx, s * 0.85, -1, false, false);
      ctx.restore();

      ctx.save();
      ctx.translate(2 * s, 14 * s);
      ctx.rotate(0.7);
      drawCrimsonSickleBlade(ctx, s * 0.85, 1, false, false);
      ctx.restore();

      // Маска-череп
      ctx.fillStyle = '#756a66';
      ctx.beginPath();
      ctx.arc(13 * s, 0, 5.8 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (arch === 'berserker') {
      // Огромная брошенная секира
      ctx.save();
      ctx.translate(-8 * s, 15 * s);
      ctx.rotate(0.28);
      drawBloodGreataxe(ctx, s * 0.82, false, 0);
      ctx.restore();

      // Опавший рогатый венец
      ctx.fillStyle = IRON.mid;
      ctx.beginPath();
      ctx.arc(15 * s, 0, 7.2 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#a89a88';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(15 * s, -6 * s);
      ctx.lineTo(10 * s, -13 * s);
      ctx.moveTo(15 * s, 6 * s);
      ctx.lineTo(10 * s, 13 * s);
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // ПУБЛИЧНЫЙ ФАСАД
  // =========================================================================

  function handles(eOrArch) {
    if (!eOrArch) return false;
    if (typeof eOrArch === 'string') {
      return !!MOB_ARCHES[eOrArch];
    }
    if (eOrArch.isPlayer) return false;
    if (eOrArch.isTrainingDummy || eOrArch.id === 'training_dummy') return false;
    return !!(eOrArch.archetype && MOB_ARCHES[eOrArch.archetype]);
  }

  function drawModel(ctx, e, opts) {
    if (!e) return;
    switch (e.archetype) {
      case 'guard':
        drawGuard(ctx, e, opts || {});
        break;
      case 'spearman':
        drawSpearman(ctx, e, opts || {});
        break;
      case 'archer':
        drawArcher(ctx, e, opts || {});
        break;
      case 'mage':
        drawMage(ctx, e, opts || {});
        break;
      case 'assassin':
        drawAssassin(ctx, e, opts || {});
        break;
      case 'berserker':
        drawBerserker(ctx, e, opts || {});
        break;
      default:
        break;
    }
  }

  window.MobsRenderer = {
    handles,
    drawModel,
    drawDead
  };
})();
