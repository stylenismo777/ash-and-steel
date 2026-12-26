(() => {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;

  function drawHeroBloodFlask(ctx, bodyScale) {
    ctx.save();
    const fx = 14 * bodyScale;
    const fy = 6.5 * bodyScale;
    const fr = 5.2 * bodyScale;
    const glow = ctx.createRadialGradient(fx, fy, fr * 0.4, fx, fy, fr * 2.1);
    glow.addColorStop(0, 'rgba(255, 59, 70, 0.55)');
    glow.addColorStop(1, 'rgba(255, 59, 70, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, fy, fr * 2.1, 0, TAU);
    ctx.fill();
    fillShadedCircle(ctx, fx, fy, fr, '#d92632', '#ff9ea6', '#5e0a12');
    ctx.strokeStyle = '#ffd2d6';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Гранёный ледяно-кристаллический кинжал Ассасина Сумерек (по референсу: обмотанная рукоять, изогнутая гарда с щитком, талия, выпуклое брюшко и фасетки льда)
  function drawAssassinDagger(ctx, dgLen, bodyScale, hurt, gameTime, isSkillDash, handPhase = 0) {
    ctx.save();
    const s = bodyScale;
    const L = dgLen;
    const outline = '#0B111A';

    // 1. Тёмно-стальное гранёное навершие и кожаная обмотанная рукоять
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Гранёное навершие (pommel)
    const pomG = ctx.createLinearGradient(-L * 0.33, -3.4 * s, -L * 0.23, 3.4 * s);
    pomG.addColorStop(0, hurt ? '#e0f2fe' : '#64748B');
    pomG.addColorStop(0.45, hurt ? '#bae6fd' : '#334155');
    pomG.addColorStop(1, '#141B26');
    ctx.fillStyle = pomG;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-L * 0.34, 0);
    ctx.lineTo(-L * 0.285, -3.15 * s);
    ctx.lineTo(-L * 0.23, -2.05 * s);
    ctx.lineTo(-L * 0.23, 2.05 * s);
    ctx.lineTo(-L * 0.285, 3.15 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Внутренняя грань навершия
    ctx.fillStyle = hurt ? '#ffffff' : '#475569';
    ctx.beginPath();
    ctx.moveTo(-L * 0.315, 0);
    ctx.lineTo(-L * 0.28, -1.65 * s);
    ctx.lineTo(-L * 0.245, 0);
    ctx.lineTo(-L * 0.28, 1.65 * s);
    ctx.closePath();
    ctx.fill();

    // Кожаная рукоять с перетяжками
    const gripG = ctx.createLinearGradient(0, -2.4 * s, 0, 2.4 * s);
    gripG.addColorStop(0, hurt ? '#cbd5e1' : '#3F4756');
    gripG.addColorStop(0.5, hurt ? '#94a3b8' : '#262D3B');
    gripG.addColorStop(1, '#121721');
    ctx.fillStyle = gripG;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-L * 0.235, -2.05 * s);
    ctx.quadraticCurveTo(-L * 0.13, -2.45 * s, -L * 0.02, -2.05 * s);
    ctx.lineTo(-L * 0.02, 2.05 * s);
    ctx.quadraticCurveTo(-L * 0.13, 2.45 * s, -L * 0.235, 2.05 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Металлические кольца по краям рукояти
    ctx.fillStyle = '#475569';
    ctx.fillRect(-L * 0.242, -2.35 * s, 1.6 * s, 4.7 * s);
    ctx.strokeRect(-L * 0.242, -2.35 * s, 1.6 * s, 4.7 * s);

    // Косые витки кожаной обмотки
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.05;
    for (let k = 0; k < 4; k++) {
      const gx = -L * (0.205 - k * 0.046);
      ctx.beginPath();
      ctx.moveTo(gx, -2.05 * s);
      ctx.lineTo(gx + 1.55 * s, 2.05 * s);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 0.7;
    for (let k = 0; k < 4; k++) {
      const gx = -L * (0.205 - k * 0.046) - 0.65 * s;
      ctx.beginPath();
      ctx.moveTo(gx, -1.75 * s);
      ctx.lineTo(gx + 1.4 * s, 1.75 * s);
      ctx.stroke();
    }

    // 2. Гранёный кристаллический клинок: выемка-талия, горбик на обухе, выпуклое брюшко (+Y наружу) и острое изогнутое остриё
    const bx = L * 0.04;
    const tipX = L * 1.02;
    const tipY = -2.35 * s;

    // Внешний контур клинка
    const traceBladePath = () => {
      ctx.beginPath();
      // Начало обуха (-Y)
      ctx.moveTo(bx, -2.45 * s);
      ctx.quadraticCurveTo(L * 0.14, -2.15 * s, L * 0.255, -3.75 * s); // характерный кристаллический выступ-горбик
      ctx.quadraticCurveTo(L * 0.48, -1.55 * s, L * 0.74, -1.25 * s);   // плавная вогнутая спинка
      ctx.quadraticCurveTo(L * 0.89, -1.25 * s, tipX, tipY);            // стремительный изгиб к бритвенному острию
      // Режущая выпуклая кромка (+Y, смотрит наружу благодаря scale(1, side))
      ctx.quadraticCurveTo(L * 0.90, 2.85 * s, L * 0.67, 4.65 * s);     // широкое выпуклое брюшко
      ctx.quadraticCurveTo(L * 0.56, 4.85 * s, L * 0.48, 4.45 * s);     // лёгкий кристаллический излом брюшка
      ctx.quadraticCurveTo(L * 0.34, 2.75 * s, L * 0.205, 3.65 * s);    // острая пятка лезвия
      ctx.quadraticCurveTo(L * 0.135, 2.25 * s, bx, 2.75 * s);          // выемка-талия (чойл) у гарды
      ctx.closePath();
    };

    if (isSkillDash) {
      ctx.save();
      traceBladePath();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.lineWidth = 6.4 * s;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
      ctx.lineWidth = 3.0 * s;
      ctx.stroke();
      ctx.restore();
    }

    // Базовая заливка клинка
    const baseG = ctx.createLinearGradient(bx, -3.5 * s, tipX, 4.5 * s);
    if (hurt) {
      baseG.addColorStop(0, '#ffffff');
      baseG.addColorStop(1, '#bae6fd');
    } else {
      baseG.addColorStop(0, '#0C4A6E');
      baseG.addColorStop(0.28, '#0284C7');
      baseG.addColorStop(0.64, '#38BDF8');
      baseG.addColorStop(1, '#E0F2FE');
    }
    ctx.fillStyle = baseG;
    traceBladePath();
    ctx.fill();

    // Кристаллические фасетки, обрезанные строго по силуэту клинка
    ctx.save();
    traceBladePath();
    ctx.clip();

    if (!hurt) {
      // Фасетка 1: глубокий тёмно-сапфировый обух и основание (#0C4A6E)
      ctx.fillStyle = '#0C4A6E';
      ctx.beginPath();
      ctx.moveTo(bx, -2.8 * s);
      ctx.lineTo(L * 0.26, -4.0 * s);
      ctx.lineTo(L * 0.44, -1.5 * s);
      ctx.lineTo(L * 0.29, 0.35 * s);
      ctx.lineTo(bx, 1.4 * s);
      ctx.closePath();
      ctx.fill();

      // Фасетка 2: насыщенная ледяная грань горбика (#38BDF8 → #7DD3FC)
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(L * 0.14, -2.5 * s);
      ctx.lineTo(L * 0.255, -3.8 * s);
      ctx.lineTo(L * 0.46, -1.65 * s);
      ctx.lineTo(L * 0.34, 0.05 * s);
      ctx.lineTo(L * 0.22, -0.8 * s);
      ctx.closePath();
      ctx.fill();

      // Фасетка 3: нижняя сапфировая теневая грань в области талии (#0369A1)
      ctx.fillStyle = '#0369A1';
      ctx.beginPath();
      ctx.moveTo(bx, 1.1 * s);
      ctx.lineTo(L * 0.30, 0.25 * s);
      ctx.lineTo(L * 0.51, 1.45 * s);
      ctx.lineTo(L * 0.48, 4.7 * s);
      ctx.lineTo(L * 0.19, 3.8 * s);
      ctx.lineTo(bx, 3.0 * s);
      ctx.closePath();
      ctx.fill();

      // Фасетка 4: яркая центрально-верхняя грань (переход к острию, #7DD3FC)
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(L * 0.34, 0.05 * s);
      ctx.lineTo(L * 0.46, -1.7 * s);
      ctx.lineTo(L * 0.78, -1.35 * s);
      ctx.lineTo(L * 0.67, 1.1 * s);
      ctx.lineTo(L * 0.50, 1.35 * s);
      ctx.closePath();
      ctx.fill();

      // Фасетка 5: средняя сине-голубая грань брюшка (#0EA5E9)
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.moveTo(L * 0.50, 1.35 * s);
      ctx.lineTo(L * 0.68, 0.95 * s);
      ctx.lineTo(L * 0.87, 0.05 * s);
      ctx.lineTo(L * 0.88, 3.1 * s);
      ctx.lineTo(L * 0.66, 4.9 * s);
      ctx.lineTo(L * 0.48, 4.6 * s);
      ctx.closePath();
      ctx.fill();

      // Фасетка 6: светло-ледяной кончик и передний скос (#BAE6FD → #F0F9FF)
      const tipG = ctx.createLinearGradient(L * 0.68, 1.2 * s, tipX, tipY);
      tipG.addColorStop(0, '#BAE6FD');
      tipG.addColorStop(0.55, '#E0F2FE');
      tipG.addColorStop(1, '#F0F9FF');
      ctx.fillStyle = tipG;
      ctx.beginPath();
      ctx.moveTo(L * 0.68, 0.95 * s);
      ctx.lineTo(L * 0.78, -1.35 * s);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(L * 0.90, 2.7 * s);
      ctx.lineTo(L * 0.80, 2.1 * s);
      ctx.closePath();
      ctx.fill();

      // Яркая режущая фаска (bevel) вдоль всего выпуклого брюшка к острию (#BAE6FD / #F0F9FF)
      const bevelG = ctx.createLinearGradient(L * 0.22, 3.4 * s, tipX, tipY);
      bevelG.addColorStop(0, '#7DD3FC');
      bevelG.addColorStop(0.45, '#BAE6FD');
      bevelG.addColorStop(1, '#F0F9FF');
      ctx.fillStyle = bevelG;
      ctx.beginPath();
      ctx.moveTo(L * 0.205, 3.65 * s);
      ctx.quadraticCurveTo(L * 0.35, 2.75 * s, L * 0.48, 4.45 * s);
      ctx.quadraticCurveTo(L * 0.69, 4.75 * s, L * 0.90, 2.85 * s);
      ctx.lineTo(tipX, tipY);
      ctx.quadraticCurveTo(L * 0.85, 1.65 * s, L * 0.66, 3.35 * s);
      ctx.quadraticCurveTo(L * 0.54, 3.55 * s, L * 0.47, 3.2 * s);
      ctx.quadraticCurveTo(L * 0.34, 1.85 * s, L * 0.21, 2.65 * s);
      ctx.closePath();
      ctx.fill();

      // Тонкий светлый блик вдоль верхнего горбика и вогнутой спинки
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.16, -2.35 * s);
      ctx.lineTo(L * 0.255, -3.45 * s);
      ctx.quadraticCurveTo(L * 0.50, -1.45 * s, L * 0.82, -1.3 * s);
      ctx.stroke();

      // Чёткие внутренние рёбра кристаллических граней (тёмные стыки + ледяные кромки)
      ctx.strokeStyle = 'rgba(12, 74, 110, 0.72)';
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      // Центральный ломаный хребет клинка
      ctx.moveTo(L * 0.12, 0.3 * s);
      ctx.lineTo(L * 0.30, 0.25 * s);
      ctx.lineTo(L * 0.50, 1.35 * s);
      ctx.lineTo(L * 0.68, 0.95 * s);
      ctx.lineTo(L * 0.86, -0.35 * s);
      ctx.lineTo(tipX - 2.2 * s, tipY + 0.3 * s);
      // Поперечные кристаллические разломы-фасетки
      ctx.moveTo(L * 0.255, -3.65 * s);
      ctx.lineTo(L * 0.22, -0.8 * s);
      ctx.lineTo(L * 0.30, 0.25 * s);
      ctx.moveTo(L * 0.46, -1.65 * s);
      ctx.lineTo(L * 0.34, 0.05 * s);
      ctx.moveTo(L * 0.50, 1.35 * s);
      ctx.lineTo(L * 0.48, 4.35 * s);
      ctx.moveTo(L * 0.76, -1.25 * s);
      ctx.lineTo(L * 0.68, 0.95 * s);
      ctx.lineTo(L * 0.73, 3.65 * s);
      ctx.stroke();

      // Светлые ледяные микро-рёбра поверх стыков для объёма
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
      ctx.lineWidth = 0.6 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.31, 0.05 * s);
      ctx.lineTo(L * 0.50, 1.15 * s);
      ctx.lineTo(L * 0.68, 0.75 * s);
      ctx.lineTo(L * 0.85, -0.5 * s);
      ctx.moveTo(L * 0.26, -3.35 * s);
      ctx.lineTo(L * 0.44, -1.65 * s);
      ctx.stroke();
    }

    // Деликатный бегущий блик вдоль граней (не тупит кончик, т.к. обрезан по силуэту и гаснет у острия)
    const t = gameTime || 0;
    const sweepCycle = ((t * 0.42 + handPhase * 0.17) % 1 + 1) % 1;
    if (sweepCycle < 0.48) {
      const p = sweepCycle / 0.48;
      const sx = lerp(L * 0.14, L * 0.88, p);
      const alpha = Math.sin(p * PI) * 0.36;
      const swG = ctx.createLinearGradient(sx - 5.5 * s, -4 * s, sx + 5.5 * s, 4 * s);
      swG.addColorStop(0, 'rgba(240, 249, 255, 0)');
      swG.addColorStop(0.5, `rgba(240, 249, 255, ${alpha.toFixed(2)})`);
      swG.addColorStop(1, 'rgba(240, 249, 255, 0)');
      ctx.fillStyle = swG;
      ctx.fillRect(sx - 6 * s, -5 * s, 12 * s, 10 * s);
    }

    ctx.restore();

    // Сочный тёмный лайн-арт клинка с бритвенно-острым miter-кончиком
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 6;
    traceBladePath();
    ctx.stroke();

    // 3. Изогнутая тёмно-стальная гарда с ромбовидным щитком поверх основания клинка
    const grdG = ctx.createLinearGradient(-L * 0.04, -7.6 * s, L * 0.14, 7.6 * s);
    grdG.addColorStop(0, hurt ? '#e0f2fe' : '#64748B');
    grdG.addColorStop(0.45, hurt ? '#bae6fd' : '#334155');
    grdG.addColorStop(1, '#141B26');
    ctx.fillStyle = grdG;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 5;
    ctx.beginPath();
    ctx.moveTo(L * 0.01, -3.1 * s);
    ctx.quadraticCurveTo(L * 0.02, -5.8 * s, L * 0.085, -7.6 * s); // верхний изогнутый рог гарды
    ctx.quadraticCurveTo(-L * 0.015, -6.2 * s, -L * 0.035, -3.0 * s);
    ctx.lineTo(-L * 0.048, 0);
    ctx.lineTo(-L * 0.035, 3.0 * s);
    ctx.quadraticCurveTo(-L * 0.015, 6.2 * s, L * 0.085, 7.6 * s); // нижний изогнутый рог гарды
    ctx.quadraticCurveTo(L * 0.02, 5.8 * s, L * 0.01, 3.1 * s);
    ctx.lineTo(L * 0.145, 0); // острый центральный щиток (langet), заходящий на клинок
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Гранёные плоскости на центральном щитке гарды
    ctx.fillStyle = hurt ? '#ffffff' : '#64748B';
    ctx.beginPath();
    ctx.moveTo(-L * 0.02, 0);
    ctx.lineTo(L * 0.025, -2.1 * s);
    ctx.lineTo(L * 0.125, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(-L * 0.02, 0);
    ctx.lineTo(L * 0.125, 0);
    ctx.lineTo(L * 0.025, 2.1 * s);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 0.75 * s;
    ctx.beginPath();
    ctx.moveTo(-L * 0.015, 0);
    ctx.lineTo(L * 0.12, 0);
    ctx.stroke();

    // 4. Пара крошечных мерцающих искорок вразнобой на теле клинка (далеко от кончика)
    const glints = [
      { x: L * 0.33, y: -1.45 * s, spd: 2.9, ph: 0.4 },
      { x: L * 0.64, y: 2.15 * s, spd: 3.4, ph: 3.1 }
    ];
    for (let i = 0; i < glints.length; i++) {
      const g = glints[i];
      const wave = Math.sin(t * g.spd + handPhase + g.ph);
      if (wave <= 0.42) continue;
      const alpha = Math.pow((wave - 0.42) / 0.58, 1.8) * 0.88;
      const rx = (1.05 + alpha * 0.7) * s;
      const ry = (0.36 + alpha * 0.35) * s;
      ctx.fillStyle = `rgba(240, 249, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(g.x - rx, g.y);
      ctx.lineTo(g.x, g.y - ry);
      ctx.lineTo(g.x + rx, g.y);
      ctx.lineTo(g.x, g.y + ry);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  // Отрисовка Ассасина Сумерек: процедурное тело + плавная кинематика парных ледяных кинжалов
  function drawAssassinModel(ctx, e, opts) {
    const { bodyScale, bob, swordAngle, dur, gameTime } = opts;
    const hurt = e.hurtFlash > 0;
    const r = e.radius || 15;
    const dgLen = r * 2.55 * bodyScale;

    const isDodge = e.state === 'dodge';
    const isSkillDash = e.state === 'skill_dash';
    const isAttack = e.state === 'windup' || e.state === 'active' || e.state === 'recovery';

    ctx.save();
    if (isDodge) {
      ctx.globalAlpha *= 0.56;
    } else if (isSkillDash) {
      ctx.globalAlpha *= 0.82;
    }

    // Динамический наклон и импульс корпуса при шаге, замахе и ударе
    let bodyTilt = Math.sin(e.stepPhase) * 0.055;
    let bodyShiftX = 0;
    if (e.state === 'windup') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = 0.2 * t * e.swingDir;
      bodyShiftX = -2.2 * t * bodyScale;
    } else if (e.state === 'active') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(0.2, -0.24, t) * e.swingDir;
      bodyShiftX = 3.2 * (1 - t * 0.4) * bodyScale;
    } else if (e.state === 'recovery') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(-0.24, 0, t) * e.swingDir;
    } else if (e.state === 'stagger') {
      bodyTilt = Math.sin(gameTime * 28) * 0.14;
      bodyShiftX = -2.5 * bodyScale;
    }

    // 1. Парные ледяные кинжалы (выходят из-под плеч/плаща вперёд)
    for (const side of [-1, 1]) {
      ctx.save();
      let handX = 8.5 * bodyScale + bodyShiftX * 0.6;
      let handY = side * 12.0 * bodyScale;
      let dgAngle = side * (0.34 + Math.sin(e.stepPhase) * 0.12);

      if (e.blocking) {
        // Скрещённый защитный блок перед грудью
        handX = 13.5 * bodyScale;
        handY = side * 6.5 * bodyScale;
        dgAngle = -side * 0.78;
      } else if (isSkillDash) {
        // Рывок «Теневой прокол» — клинки направлены вперёд
        handX = 14.0 * bodyScale;
        handY = side * 10.5 * bodyScale;
        dgAngle = side * 0.12;
      } else if (isDodge) {
        // Перекат — клинки прижаты вдоль боков
        handX = 5.0 * bodyScale;
        handY = side * 12.5 * bodyScale;
        dgAngle = side * 1.15;
      } else if (isAttack) {
        const isHeavy = e.attackType === 'heavy';
        const isSwingingHand = isHeavy || side === e.swingDir;
        if (isSwingingHand) {
          if (isHeavy) {
            const t = clamp(e.stateTimer / dur, 0, 1);
            if (e.state === 'windup') {
              dgAngle = lerp(0.35, 1.75, t) * side;
              handX = (7.0 - 3.0 * t) * bodyScale;
            } else if (e.state === 'active') {
              dgAngle = lerp(1.65, -1.15, t) * side;
              handX = (13.5 + 3.0 * (1 - t)) * bodyScale;
            } else {
              dgAngle = lerp(-1.15, 0.35, t) * side;
              handX = 9.0 * bodyScale;
            }
          } else {
            dgAngle = swordAngle;
            const fwd = e.state === 'active' ? 5.5 : e.state === 'windup' ? -2.5 : 1.0;
            handX = (9.5 + fwd) * bodyScale;
            handY = side * (e.state === 'active' ? 8.5 : 11.5) * bodyScale;
          }
        } else {
          // Свободная рука балансирует в противофазе
          dgAngle = -0.52 * side + (e.state === 'active' ? -0.25 * e.swingDir : 0);
          handX = 6.5 * bodyScale;
          handY = side * 13.0 * bodyScale;
        }
      }

      ctx.translate(handX, handY + bob * 0.45);
      ctx.rotate(dgAngle);
      ctx.scale(1, side);
      drawAssassinDagger(ctx, dgLen, bodyScale, hurt, gameTime, isSkillDash, side < 0 ? 0 : 2.35);
      ctx.restore();
    }

    // 2. Процедурное тело Ассасина Сумерек (в стиле Мага: лайн-арт #0D1117, рваный плащ, кожаная броня с ремнями, капюшон и ледяные глаза)
    ctx.save();
    const breath = 1 + Math.sin(gameTime * 4.0) * 0.018;
    const dashStretchX = isSkillDash ? 1.14 : isDodge ? 1.08 : 1.0;
    const dashStretchY = isSkillDash ? 0.88 : isDodge ? 0.92 : 1.0;
    const sway = Math.sin(e.stepPhase * 0.85 + gameTime * 2.4) * (isSkillDash ? 3.2 : 2.1);

    ctx.translate(bodyShiftX, bob * 0.55);
    ctx.rotate(bodyTilt);
    ctx.scale(breath * dashStretchX, (2 - breath) * dashStretchY);

    // 2.1. Многослойный рваный тёмно-синий плащ с зубчатым подолом
    ctx.save();
    const cloakLen = (isSkillDash ? 21.5 : 18.0) * bodyScale;
    const cloakW = 15.8 * bodyScale;
    const cloakG = ctx.createLinearGradient(-cloakLen - 6, 0, 2, 0);
    cloakG.addColorStop(0, hurt ? '#78a8d8' : '#12151C');
    cloakG.addColorStop(0.38, hurt ? '#8fc2f0' : '#191F2C');
    cloakG.addColorStop(0.8, hurt ? '#a8d5ff' : '#242F42');
    cloakG.addColorStop(1, hurt ? '#bce0ff' : '#2A3548');
    ctx.fillStyle = cloakG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.0 * bodyScale, -cloakW * 0.82);
    ctx.quadraticCurveTo(-cloakLen * 0.65, -cloakW * 1.06, -cloakLen - 2.0, -cloakW * 0.64 + sway * 0.55);
    // Рваные зубцы подола плаща
    ctx.lineTo(-cloakLen * 0.78, -cloakW * 0.36 + sway * 0.48);
    ctx.lineTo(-cloakLen - 5.8, -cloakW * 0.16 + sway * 0.85);
    ctx.lineTo(-cloakLen * 0.84, sway * 0.72);
    ctx.lineTo(-cloakLen - 5.2, cloakW * 0.22 + sway * 0.88);
    ctx.lineTo(-cloakLen * 0.78, cloakW * 0.42 + sway * 0.52);
    ctx.lineTo(-cloakLen - 1.8, cloakW * 0.66 + sway * 0.55);
    ctx.quadraticCurveTo(-cloakLen * 0.65, cloakW * 1.06, -1.0 * bodyScale, cloakW * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Глубокие складки и холодный блик на рваном плаще
    ctx.strokeStyle = 'rgba(13, 17, 23, 0.62)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-3.5 * bodyScale, -5.2 * bodyScale);
    ctx.lineTo(-cloakLen * 0.88, -6.2 * bodyScale + sway * 0.52);
    ctx.moveTo(-3.5 * bodyScale, 0);
    ctx.lineTo(-cloakLen * 0.94, sway * 0.74);
    ctx.moveTo(-3.5 * bodyScale, 5.2 * bodyScale);
    ctx.lineTo(-cloakLen * 0.88, 6.2 * bodyScale + sway * 0.52);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-4.5 * bodyScale, -8.5 * bodyScale);
    ctx.quadraticCurveTo(-cloakLen * 0.55, -cloakW * 0.72, -cloakLen * 0.92, -cloakW * 0.54 + sway * 0.48);
    ctx.moveTo(-4.5 * bodyScale, 8.5 * bodyScale);
    ctx.quadraticCurveTo(-cloakLen * 0.55, cloakW * 0.72, -cloakLen * 0.92, cloakW * 0.54 + sway * 0.48);
    ctx.stroke();
    ctx.restore();

    // 2.2. Тёмные кожаные рукава / наручи с перетяжками
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(6.8 * bodyScale, side * 12.2 * bodyScale);
      ctx.rotate(side * 0.22);
      ctx.fillStyle = hurt ? '#9ecbff' : '#1E2738';
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.6 * bodyScale, 3.2 * bodyScale, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Кожаные ремешки-обмотки на наручах
      ctx.strokeStyle = '#3B4A62';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-1.2 * bodyScale, -2.8 * bodyScale);
      ctx.lineTo(-1.2 * bodyScale, 2.8 * bodyScale);
      ctx.moveTo(2.0 * bodyScale, -2.5 * bodyScale);
      ctx.lineTo(2.0 * bodyScale, 2.5 * bodyScale);
      ctx.stroke();
      ctx.restore();
    }

    // 2.3. Торс: угольно-синяя кожаная броня с перекрёстными ремнями и пряжками
    const torsoRX = 11.4 * bodyScale;
    const torsoRY = 15.2 * bodyScale;
    const armorG = ctx.createRadialGradient(3.5 * bodyScale, -2 * bodyScale, 1.5, 0, 0, torsoRY);
    armorG.addColorStop(0, hurt ? '#b8deff' : '#313E54');
    armorG.addColorStop(0.55, hurt ? '#85baf0' : '#1E2636');
    armorG.addColorStop(1, '#12151C');
    ctx.fillStyle = armorG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0.6 * bodyScale, 0, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Перекрёстные кожаные ремни через грудь и плечи (как на концепте)
    ctx.save();
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 4.2 * bodyScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.5 * bodyScale, -10.5 * bodyScale);
    ctx.lineTo(7.2 * bodyScale, 9.5 * bodyScale);
    ctx.moveTo(-5.5 * bodyScale, 10.5 * bodyScale);
    ctx.lineTo(7.2 * bodyScale, -9.5 * bodyScale);
    ctx.stroke();

    ctx.strokeStyle = hurt ? '#b4d6ff' : '#383033';
    ctx.lineWidth = 2.2 * bodyScale;
    ctx.beginPath();
    ctx.moveTo(-5.5 * bodyScale, -10.5 * bodyScale);
    ctx.lineTo(7.2 * bodyScale, 9.5 * bodyScale);
    ctx.moveTo(-5.5 * bodyScale, 10.5 * bodyScale);
    ctx.lineTo(7.2 * bodyScale, -9.5 * bodyScale);
    ctx.stroke();

    // Металлическая пряжка в центре перекрестия ремней на груди
    ctx.fillStyle = '#8FA3BC';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.1;
    ctx.fillRect(5.6 * bodyScale, -2.3 * bodyScale, 3.2 * bodyScale, 4.6 * bodyScale);
    ctx.strokeRect(5.6 * bodyScale, -2.3 * bodyScale, 3.2 * bodyScale, 4.6 * bodyScale);
    ctx.restore();

    // Драпированный тёмно-синий шарф-накидка вокруг плеч и шеи
    const scarfG = ctx.createLinearGradient(-torsoRX, 0, 6 * bodyScale, 0);
    scarfG.addColorStop(0, '#141923');
    scarfG.addColorStop(0.58, hurt ? '#94c5f5' : '#1E2738');
    scarfG.addColorStop(1, hurt ? '#b0d8ff' : '#2C384E');
    ctx.fillStyle = scarfG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-8.5 * bodyScale, -11.5 * bodyScale);
    ctx.quadraticCurveTo(2.5 * bodyScale, -14.2 * bodyScale, 5.5 * bodyScale, -8.5 * bodyScale);
    ctx.quadraticCurveTo(7.5 * bodyScale, 0, 5.5 * bodyScale, 8.5 * bodyScale);
    ctx.quadraticCurveTo(2.5 * bodyScale, 14.2 * bodyScale, -8.5 * bodyScale, 11.5 * bodyScale);
    ctx.quadraticCurveTo(-11.2 * bodyScale, 0, -8.5 * bodyScale, -11.5 * bodyScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Складки шарфа у шеи
    ctx.strokeStyle = 'rgba(13, 17, 23, 0.55)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(0.5 * bodyScale, 0, 9.2 * bodyScale, -1.2, 1.2);
    ctx.stroke();

    // 2.4. Слоистые кожаные наплечники с ремнями и стальными пряжками
    for (const side of [-1, 1]) {
      ctx.save();
      const py = side * 11.8 * bodyScale;
      ctx.translate(0.5 * bodyScale, py);

      // Основная кожаная пластина наплечника
      const pG = ctx.createRadialGradient(1.5 * bodyScale, -side * 1.2 * bodyScale, 0.8, 0, 0, 7.2 * bodyScale);
      pG.addColorStop(0, hurt ? '#c4e4ff' : '#35445C');
      pG.addColorStop(0.6, hurt ? '#8fc2f0' : '#222C3E');
      pG.addColorStop(1, '#12151C');
      ctx.fillStyle = pG;
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.8 * bodyScale, 5.0 * bodyScale, side * 0.28, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Верхний накладной сегмент наплечника
      ctx.fillStyle = hurt ? '#a8d5ff' : '#191F2C';
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(-0.8 * bodyScale, -side * 0.5 * bodyScale, 4.3 * bodyScale, 3.0 * bodyScale, side * 0.25, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Поперечный ремешок и заклёпка на наплечнике
      ctx.strokeStyle = '#3B3234';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1.2 * bodyScale, -3.4 * bodyScale);
      ctx.lineTo(2.4 * bodyScale, 3.4 * bodyScale);
      ctx.stroke();

      ctx.fillStyle = '#94A8C0';
      ctx.beginPath();
      ctx.arc(1.8 * bodyScale, 0, 1.35 * bodyScale, 0, TAU);
      ctx.fill();

      // Холодный стальной блик по внешнему краю
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(0.4 * bodyScale, 0, 5.2 * bodyScale, side === -1 ? -2.35 : 0.65, side === -1 ? -0.65 : 2.35);
      ctx.stroke();
      ctx.restore();
    }

    // 2.5. Заострённый капюшон со складками и светящимися ледяно-голубыми глазами
    const headR = 8.6 * bodyScale;
    const hoodG = ctx.createRadialGradient(2.2 * bodyScale, -2.0 * bodyScale, 1.2, -1.2 * bodyScale, 0, headR * 1.6);
    hoodG.addColorStop(0, hurt ? '#cde8ff' : '#324057');
    hoodG.addColorStop(0.55, hurt ? '#94c5f5' : '#1E2738');
    hoodG.addColorStop(1, '#12151C');
    ctx.fillStyle = hoodG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-headR * 1.58, 0);
    ctx.quadraticCurveTo(-headR * 0.32, -headR * 1.18, headR * 0.96, -headR * 0.8);
    ctx.quadraticCurveTo(headR * 1.34, 0, headR * 0.96, headR * 0.8);
    ctx.quadraticCurveTo(-headR * 0.32, headR * 1.18, -headR * 1.58, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Объёмные складки и центральный шов капюшона
    ctx.strokeStyle = 'rgba(13, 17, 23, 0.58)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-headR * 1.32, 0);
    ctx.lineTo(headR * 0.28, 0);
    ctx.moveTo(-headR * 0.96, -headR * 0.34);
    ctx.quadraticCurveTo(-headR * 0.14, -headR * 0.6, headR * 0.58, -headR * 0.44);
    ctx.moveTo(-headR * 0.96, headR * 0.34);
    ctx.quadraticCurveTo(-headR * 0.14, headR * 0.6, headR * 0.58, headR * 0.44);
    ctx.stroke();

    // Тонкая холодная кромка по переднему краю капюшона
    ctx.strokeStyle = '#3B4E6B';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(2.3 * bodyScale, 0, headR * 0.8, -1.04, 1.04);
    ctx.stroke();

    // Глубокая тень лица под капюшоном
    ctx.fillStyle = '#090C11';
    ctx.beginPath();
    ctx.ellipse(headR * 0.72, 0, headR * 0.38, headR * 0.54, 0, 0, TAU);
    ctx.fill();

    // Светящиеся ледяно-голубые глаза (#38BDF8 / #7DD3FC)
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.beginPath();
    ctx.arc(7.2 * bodyScale, -2.1 * bodyScale, 3.3 * bodyScale, 0, TAU);
    ctx.arc(7.2 * bodyScale, 2.1 * bodyScale, 3.3 * bodyScale, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(6.3 * bodyScale, -3.1 * bodyScale);
    ctx.lineTo(8.5 * bodyScale, -2.2 * bodyScale);
    ctx.lineTo(6.5 * bodyScale, -1.1 * bodyScale);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(6.3 * bodyScale, 3.1 * bodyScale);
    ctx.lineTo(8.5 * bodyScale, 2.2 * bodyScale);
    ctx.lineTo(6.5 * bodyScale, 1.1 * bodyScale);
    ctx.closePath();
    ctx.fill();

    // Яркое ледяное ядро глаз
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(6.9 * bodyScale, -2.5 * bodyScale, 1.25 * bodyScale, 1.05 * bodyScale);
    ctx.fillRect(6.9 * bodyScale, 1.45 * bodyScale, 1.25 * bodyScale, 1.05 * bodyScale);
    ctx.restore();

    ctx.restore();

    // 3. Фляга крови в руке при лечении
    if (e.state === 'drinking') {
      drawHeroBloodFlask(ctx, bodyScale);
    }

    ctx.restore();
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Вспомогательная отрисовка металлического/объёмного круга с бликом
  function fillShadedCircle(ctx, x, y, r, baseColor, highlightColor, shadowColor) {
    const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.1, x, y, r);
    g.addColorStop(0, highlightColor);
    g.addColorStop(0.42, baseColor);
    g.addColorStop(1, shadowColor);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // =========================================================================
  // 1. РЫЦАРЬ ПЕПЛА (knight) — тёмная воронёная сталь #1F2329/#2C323B/#3E4652, пепел и холодные блики стали
  // =========================================================================
  function drawKnightSword(ctx, bodyScale, hurt) {
    ctx.save();
    const s = bodyScale;

    // 1. Кованое гранёное навершие из тёмной стали
    const pomG = ctx.createRadialGradient(-12.2 * s, -0.8 * s, 0.4 * s, -11.8 * s, 0, 3.4 * s);
    pomG.addColorStop(0, '#B8C4D4');
    pomG.addColorStop(0.55, '#4A5360');
    pomG.addColorStop(1, '#1E2329');
    ctx.fillStyle = pomG;
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-15.0 * s, 0);
    ctx.lineTo(-12.2 * s, -3.0 * s);
    ctx.lineTo(-9.4 * s, -2.0 * s);
    ctx.lineTo(-9.4 * s, 2.0 * s);
    ctx.lineTo(-12.2 * s, 3.0 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Рукоять с тёмной диагональной кожаной обмоткой
    ctx.fillStyle = '#1F1D1E';
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 1.35;
    ctx.fillRect(-9.5 * s, -2.2 * s, 9.0 * s, 4.4 * s);
    ctx.strokeRect(-9.5 * s, -2.2 * s, 9.0 * s, 4.4 * s);

    ctx.strokeStyle = '#3E3A3C';
    ctx.lineWidth = 1.05;
    for (let gx = -8.2; gx <= -2.0; gx += 2.2) {
      ctx.beginPath();
      ctx.moveTo(gx * s, -1.9 * s);
      ctx.lineTo((gx + 1.4) * s, 1.9 * s);
      ctx.stroke();
    }

    // 3. Кованая крестовина из чёрного железа с холодным стальным бликом
    const grdG = ctx.createLinearGradient(-1.5 * s, -10.5 * s, 3.2 * s, 10.5 * s);
    grdG.addColorStop(0, '#A7B2C0');
    grdG.addColorStop(0.32, '#4E5764');
    grdG.addColorStop(0.7, '#2E343D');
    grdG.addColorStop(1, '#1A1E24');
    ctx.fillStyle = hurt ? '#ffffff' : grdG;
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.8 * s, -3.2 * s);
    ctx.lineTo(-1.0 * s, -10.2 * s);
    ctx.quadraticCurveTo(2.4 * s, -10.6 * s, 3.8 * s, -8.4 * s);
    ctx.lineTo(2.5 * s, -3.6 * s);
    ctx.lineTo(3.4 * s, 0);
    ctx.lineTo(2.5 * s, 3.6 * s);
    ctx.lineTo(3.8 * s, 8.4 * s);
    ctx.quadraticCurveTo(2.4 * s, 10.6 * s, -1.0 * s, 10.2 * s);
    ctx.lineTo(-1.8 * s, 3.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Центральная стальная заклёпка гарды
    ctx.fillStyle = '#B8C4D4';
    ctx.beginPath();
    ctx.arc(0.8 * s, 0, 1.45 * s, 0, TAU);
    ctx.fill();

    // 4. Кованый полуторный клинок с двухгранной сталью и 2 боевыми зарубками
    const bladeLen = 49 * s;
    const halfW = 3.55 * s;
    const bx = 2.6 * s;

    // Внешний силуэт клинка с боевыми зарубками на кромках
    const drawBladePath = () => {
      ctx.beginPath();
      ctx.moveTo(bx, -halfW);
      // Верхняя кромка с первой боевой зарубкой
      ctx.lineTo(bx + bladeLen * 0.44, -halfW * 0.82);
      ctx.lineTo(bx + bladeLen * 0.47, -halfW * 0.56);
      ctx.lineTo(bx + bladeLen * 0.5, -halfW * 0.8);
      ctx.lineTo(bx + bladeLen * 0.83, -halfW * 0.62);
      // Остриё
      ctx.lineTo(bx + bladeLen, 0);
      // Нижняя кромка со второй боевой зарубкой
      ctx.lineTo(bx + bladeLen * 0.83, halfW * 0.62);
      ctx.lineTo(bx + bladeLen * 0.64, halfW * 0.72);
      ctx.lineTo(bx + bladeLen * 0.61, halfW * 0.48);
      ctx.lineTo(bx + bladeLen * 0.58, halfW * 0.75);
      ctx.lineTo(bx, halfW);
      ctx.closePath();
    };

    const blG = ctx.createLinearGradient(bx, -halfW, bx, halfW);
    if (hurt) {
      blG.addColorStop(0, '#ffffff');
      blG.addColorStop(1, '#e8eef5');
    } else {
      blG.addColorStop(0, '#F4F8FC');
      blG.addColorStop(0.46, '#C8D3DF');
      blG.addColorStop(0.51, '#6C7785');
      blG.addColorStop(1, '#363D46');
    }
    ctx.fillStyle = blG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.65;
    ctx.lineJoin = 'round';
    drawBladePath();
    ctx.fill();
    ctx.stroke();

    // Центральный дол и острый стальной блик
    ctx.strokeStyle = '#252B33';
    ctx.lineWidth = 1.5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 3.2 * s, 0);
    ctx.lineTo(bx + bladeLen * 0.66, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(bx + 3.6 * s, -0.55 * s);
    ctx.lineTo(bx + bladeLen * 0.9, -0.15 * s);
    ctx.stroke();

    ctx.restore();
  }

  // Рыцарский щит (вид сверху — изогнутая дуга из воронёной стали с клёпаной оковкой и боевыми царапинами)
  function drawKnightShield(ctx, bodyScale, hurt, isBlocking, isBash) {
    ctx.save();
    const s = bodyScale;
    const span = 15.8 * s; // Полуразмах защитной дуги (итого ~31.6 * s)
    const curve = 6.2 * s; // Изгиб дуги вперёд
    const thick = 5.4 * s; // Толщина стальной пластины

    // Лёгкий холодно-стальной ореол при блоке/таране (без shadowBlur)
    if (isBash || isBlocking) {
      ctx.strokeStyle = isBash ? 'rgba(218, 232, 248, 0.45)' : 'rgba(167, 178, 192, 0.34)';
      ctx.lineWidth = isBash ? 7.0 * s : 5.0 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2.2 * s, -span * 0.98);
      ctx.quadraticCurveTo(curve + 0.5 * s, -span * 0.48, curve + 2.1 * s, 0);
      ctx.quadraticCurveTo(curve + 0.5 * s, span * 0.48, -2.2 * s, span * 0.98);
      ctx.stroke();
    }

    // 1. Основная изогнутая пластина из тёмной воронёной стали
    const shG = ctx.createLinearGradient(-thick * 0.6, -span, curve + 2 * s, span);
    if (hurt) {
      shG.addColorStop(0, '#ffffff');
      shG.addColorStop(1, '#dce6f2');
    } else {
      shG.addColorStop(0, '#1B1F25');
      shG.addColorStop(0.32, '#343B45');
      shG.addColorStop(0.5, '#525C6A');
      shG.addColorStop(0.72, '#272C34');
      shG.addColorStop(1, '#15181D');
    }
    ctx.fillStyle = shG;
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Внешняя выпуклая броневая дуга (+X)
    ctx.moveTo(-2.4 * s, -span);
    ctx.quadraticCurveTo(curve, -span * 0.48, curve + 1.6 * s, 0);
    ctx.quadraticCurveTo(curve, span * 0.48, -2.4 * s, span);
    // Внутренняя сторона дуги (к предплечью)
    ctx.lineTo(-thick * 0.95, span * 0.86);
    ctx.quadraticCurveTo(curve - thick * 0.92, span * 0.4, curve - thick + 1.2 * s, 0);
    ctx.quadraticCurveTo(curve - thick * 0.92, -span * 0.4, -thick * 0.95, -span * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Контрастная клёпаная стальная оковка по внешнему краю дуги
    ctx.strokeStyle = isBash ? '#E6EFFA' : isBlocking ? '#B8C4D4' : '#8A96A6';
    ctx.lineWidth = 2.1 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2.1 * s, -span * 0.96);
    ctx.quadraticCurveTo(curve + 0.15 * s, -span * 0.46, curve + 1.75 * s, 0);
    ctx.quadraticCurveTo(curve + 0.15 * s, span * 0.46, -2.1 * s, span * 0.96);
    ctx.stroke();

    // Тонкий холодный блик стали вдоль ребра и пара боевых царапин
    ctx.strokeStyle = 'rgba(220, 232, 245, 0.56)';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-2.8 * s, -span * 0.72);
    ctx.quadraticCurveTo(curve - 1.5 * s, 0, -2.8 * s, span * 0.72);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(186, 198, 212, 0.48)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(1.2 * s, -span * 0.52);
    ctx.lineTo(3.8 * s, -span * 0.34);
    ctx.moveTo(0.8 * s, span * 0.42);
    ctx.lineTo(3.4 * s, span * 0.58);
    ctx.stroke();

    // 3. Стальные заклёпки вдоль изогнутой дуги
    ctx.fillStyle = '#A7B2C0';
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 0.85;
    for (const ry of [-0.68, -0.36, 0.36, 0.68]) {
      const y = span * ry;
      const x = (1 - ry * ry) * (curve - 1.2 * s) - 0.6 * s;
      ctx.beginPath();
      ctx.arc(x, y, 1.3 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 4. Выпуклый кованый умбон из воронёной и полированной стали по центру внешней дуги
    const umbX = curve + 1.9 * s;
    const umbG = ctx.createRadialGradient(umbX + 1.2 * s, -0.8 * s, 0.4 * s, umbX, 0, 4.4 * s);
    umbG.addColorStop(0, '#E6EFFA');
    umbG.addColorStop(0.55, isBash || isBlocking ? '#B8C4D4' : '#7C8796');
    umbG.addColorStop(1, '#262B33');
    ctx.fillStyle = umbG;
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(umbX, 0, 2.9 * s, 4.4 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Кованые пепельно-стальные рёбра-накладки вокруг умбона
    ctx.strokeStyle = isBash ? '#E6EFFA' : '#9AA7B8';
    ctx.lineWidth = 1.1;
    for (const ang of [-0.7, -0.35, 0, 0.35, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(umbX + Math.cos(ang) * 2.5 * s, Math.sin(ang) * 3.8 * s);
      ctx.lineTo(umbX + Math.cos(ang) * 4.4 * s, Math.sin(ang) * 6.0 * s);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawKnightModel(ctx, e, opts) {
    const { bodyScale, bob, swordAngle, dur, gameTime } = opts;
    const hurt = e.hurtFlash > 0;
    const isDodge = e.state === 'dodge';
    const isBash = e.state === 'skill_dash';
    const isAttack = e.state === 'windup' || e.state === 'active' || e.state === 'recovery';

    ctx.save();
    if (isDodge) ctx.globalAlpha *= 0.56;

    const stepSway = Math.sin(e.stepPhase);
    let bodyTilt = stepSway * 0.045;
    let bodyShiftX = 0;
    if (isBash) {
      bodyTilt = -0.06;
      bodyShiftX = 4.2 * bodyScale;
    } else if (e.state === 'windup') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = 0.24 * t * e.swingDir;
      bodyShiftX = -2.4 * t * bodyScale;
    } else if (e.state === 'active') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(0.24, -0.26, t) * e.swingDir;
      bodyShiftX = 3.8 * (1 - t * 0.35) * bodyScale;
    } else if (e.state === 'recovery') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(-0.26, 0, t) * e.swingDir;
    } else if (e.state === 'stagger') {
      bodyTilt = Math.sin(gameTime * 26) * 0.14;
      bodyShiftX = -2.5 * bodyScale;
    }

    // 1. Угольно-чёрный / пепельно-серый рваный плащ за спиной
    ctx.save();
    ctx.translate(bodyShiftX, bob * 0.45);
    ctx.rotate(bodyTilt);
    const sway = Math.sin(e.stepPhase * 0.85 + gameTime * 2.1) * (isBash ? 3.2 : 1.9);
    const cloakLen = (isBash ? 20.5 : 17.2) * bodyScale;
    const cloakW = 16.2 * bodyScale;
    const cG = ctx.createLinearGradient(-cloakLen - 5, 0, 2, 0);
    cG.addColorStop(0, hurt ? '#8c96a4' : '#18191D');
    cG.addColorStop(0.55, hurt ? '#a6b2c2' : '#26282E');
    cG.addColorStop(1, '#363941');
    ctx.fillStyle = cG;
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.5 * bodyScale, -cloakW * 0.82);
    ctx.quadraticCurveTo(-cloakLen * 0.72, -cloakW * 1.06, -cloakLen - 2.0, -cloakW * 0.6 + sway * 0.5);
    ctx.lineTo(-cloakLen * 0.82, -cloakW * 0.28 + sway * 0.45);
    ctx.lineTo(-cloakLen - 5.2, -cloakW * 0.06 + sway * 0.8);
    ctx.lineTo(-cloakLen * 0.86, cloakW * 0.14 + sway * 0.65);
    ctx.lineTo(-cloakLen - 4.5, cloakW * 0.36 + sway * 0.78);
    ctx.lineTo(-cloakLen - 1.5, cloakW * 0.64 + sway * 0.5);
    ctx.quadraticCurveTo(-cloakLen * 0.72, cloakW * 1.06, -1.5 * bodyScale, cloakW * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Складки плаща и тонкий пепельно-стальной кант
    ctx.strokeStyle = 'rgba(18, 20, 24, 0.62)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-4 * bodyScale, -5 * bodyScale);
    ctx.lineTo(-cloakLen * 0.88, -6 * bodyScale + sway * 0.48);
    ctx.moveTo(-4 * bodyScale, 5 * bodyScale);
    ctx.lineTo(-cloakLen * 0.88, 6 * bodyScale + sway * 0.48);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 160, 176, 0.34)';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-3 * bodyScale, -cloakW * 0.78);
    ctx.quadraticCurveTo(-cloakLen * 0.66, -cloakW * 0.96, -cloakLen - 1.0, -cloakW * 0.56 + sway * 0.48);
    ctx.moveTo(-3 * bodyScale, cloakW * 0.78);
    ctx.quadraticCurveTo(-cloakLen * 0.66, cloakW * 0.96, -cloakLen - 0.8, cloakW * 0.58 + sway * 0.48);
    ctx.stroke();
    ctx.restore();

    // 2. Полуторный рыцарский меч в правой руке
    ctx.save();
    let swX = 9.5 * bodyScale + bodyShiftX * 0.65;
    let swY = 12.2 * bodyScale;
    let swAng = 0.48 + stepSway * 0.1;

    if (isBash) {
      swX = 5.5 * bodyScale;
      swY = 14.5 * bodyScale;
      swAng = 1.08;
    } else if (e.blocking) {
      // Меч уводится в упор наготове за правым плечом
      swX = 6.5 * bodyScale;
      swY = 13.8 * bodyScale;
      swAng = 0.92;
    } else if (isDodge) {
      swX = 5.5 * bodyScale;
      swY = 13.5 * bodyScale;
      swAng = 1.25;
    } else if (isAttack) {
      swAng = swordAngle;
      const fwd = e.state === 'active' ? 6.2 : e.state === 'windup' ? -2.8 : 1.0;
      swX = (10.5 + fwd) * bodyScale;
      swY = (e.state === 'active' ? 7.5 : 11.8) * bodyScale * (e.swingDir >= 0 ? 1 : -0.6);
    } else if (e.state === 'stagger') {
      swAng = 1.75;
      swX = 5 * bodyScale;
    }

    ctx.translate(swX, swY + bob * 0.4);
    ctx.rotate(swAng);
    drawKnightSword(ctx, bodyScale, hurt);
    ctx.restore();

    // 3. Изогнутый стальной щит в левой руке (вдоль левого бока в покое, широкой дугой поперёк при блоке и таране)
    ctx.save();
    let shX = 4.5 * bodyScale + bodyShiftX * 0.6;
    let shY = -14.5 * bodyScale;
    let shAng = -1.28 - stepSway * 0.08;

    if (isBash) {
      // Таран щитом вперёд широкой защитной дугой по центру с золотым бликом!
      shX = 18.2 * bodyScale;
      shY = 0;
      shAng = 0;
    } else if (e.blocking) {
      // Щит разворачивается и выдвигается широкой дугой поперёк прямо перед рыцарем
      shX = 15.8 * bodyScale;
      shY = -0.5 * bodyScale;
      shAng = 0.04;
    } else if (isDodge) {
      shX = 4.0 * bodyScale;
      shY = -14.2 * bodyScale;
      shAng = -1.46;
    } else if (isAttack) {
      // Щит уходит влево-назад в противовес при замахе и ударе
      const t = clamp(e.stateTimer / dur, 0, 1);
      if (e.state === 'windup') {
        shX = lerp(4.5, 9.2, t) * bodyScale;
        shY = lerp(-14.5, -12.0, t) * bodyScale;
        shAng = lerp(-1.28, -0.78, t);
      } else if (e.state === 'active') {
        shX = lerp(9.2, 1.5, t) * bodyScale;
        shY = -15.6 * bodyScale;
        shAng = lerp(-0.78, -1.52, t);
      } else {
        shX = lerp(1.5, 4.5, t) * bodyScale;
        shY = -14.8 * bodyScale;
        shAng = lerp(-1.52, -1.28, t);
      }
    }

    ctx.translate(shX, shY + bob * 0.35);
    ctx.rotate(shAng);
    drawKnightShield(ctx, bodyScale, hurt, !!e.blocking, isBash);
    // Холодно-стальной ударный блик перед щитом во время тарана (E)
    if (isBash) {
      ctx.strokeStyle = 'rgba(210, 224, 240, 0.92)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(4.5 * bodyScale, 0, 17.5 * bodyScale, -0.95, 0.95);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Латы из воронёной стали, наплечники с кованым рельефом и рыцарский шлем
    ctx.save();
    const breath = 1 + Math.sin(gameTime * 3.4) * 0.016;
    ctx.translate(bodyShiftX, bob * 0.5);
    ctx.rotate(bodyTilt);
    ctx.scale(breath, 2 - breath);

    // Кираса: тёмная воронёная сталь #1F2329 / #2C323B / #3E4652 с холодным стальным кантом
    const torsoRX = 13.0 * bodyScale;
    const torsoRY = 16.8 * bodyScale;
    const armorG = ctx.createRadialGradient(3.5 * bodyScale, -2.5 * bodyScale, 1.8, 0, 0, torsoRY);
    armorG.addColorStop(0, hurt ? '#ffffff' : '#4E5866');
    armorG.addColorStop(0.5, hurt ? '#cfd8e3' : '#2C323B');
    armorG.addColorStop(1, '#1A1E24');
    ctx.fillStyle = armorG;
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0.5 * bodyScale, 0, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Стальной нагрудный киль и холодный блик по кайме кирасы
    ctx.strokeStyle = '#8F9BA9';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(0.5 * bodyScale, 0, torsoRX * 0.78, -1.05, 1.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.5 * bodyScale, 0);
    ctx.lineTo(12.2 * bodyScale, 0);
    ctx.stroke();

    // Массивные наплечники из воронёной стали с контрастным холодным ребром
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0.8 * bodyScale, side * 13.0 * bodyScale);

      const pG = ctx.createRadialGradient(1.8 * bodyScale, -side * 1.4 * bodyScale, 1.0, 0, 0, 8.2 * bodyScale);
      pG.addColorStop(0, hurt ? '#ffffff' : '#586270');
      pG.addColorStop(0.55, hurt ? '#cbd5e1' : '#2C323B');
      pG.addColorStop(1, '#1C2026');
      ctx.fillStyle = pG;
      ctx.strokeStyle = '#121418';
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.8 * bodyScale, 6.0 * bodyScale, side * 0.24, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Контрастная холодно-стальная окантовка наплечника
      ctx.strokeStyle = '#9AA7B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0.3 * bodyScale, 0, 6.2 * bodyScale, side === -1 ? -2.35 : 0.65, side === -1 ? -0.65 : 2.35);
      ctx.stroke();

      // Кованый стальной медальон-заклёпка (на левом плече — крупнее, на правом — щиток)
      ctx.fillStyle = '#6E7987';
      ctx.strokeStyle = '#121418';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0.6 * bodyScale, side * 0.5 * bodyScale, (side === -1 ? 2.8 : 2.0) * bodyScale, 0, TAU);
      ctx.fill();
      ctx.stroke();
      if (side === -1) {
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(1.2 * bodyScale, -0.2 * bodyScale, 1.0 * bodyScale, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Рыцарский шлем из воронёной стали с забралом и стальным гребнем
    const headR = 9.0 * bodyScale;
    const helmG = ctx.createRadialGradient(3.5 * bodyScale, -2.5 * bodyScale, 1.2, 1.5 * bodyScale, 0, headR * 1.15);
    helmG.addColorStop(0, hurt ? '#ffffff' : '#646F7E');
    helmG.addColorStop(0.5, hurt ? '#d8e0ea' : '#2E343D');
    helmG.addColorStop(1, '#1A1E24');
    ctx.fillStyle = helmG;
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(2.0 * bodyScale, 0, headR * 1.06, headR * 0.94, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Центральная стальная полоса-гребень на шлеме с холодным бликом
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 4.0 * bodyScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.2 * bodyScale, 0);
    ctx.lineTo(8.5 * bodyScale, 0);
    ctx.stroke();
    ctx.strokeStyle = '#A7B2C0';
    ctx.lineWidth = 2.2 * bodyScale;
    ctx.beginPath();
    ctx.moveTo(-5.8 * bodyScale, 0);
    ctx.lineTo(8.2 * bodyScale, 0);
    ctx.stroke();

    // Угловатое забрало с холодной пепельно-стальной прорезью (без shadowBlur)
    ctx.fillStyle = '#121418';
    ctx.beginPath();
    ctx.moveTo(6.6 * bodyScale, -5.2 * bodyScale);
    ctx.lineTo(10.2 * bodyScale, -3.6 * bodyScale);
    ctx.lineTo(10.8 * bodyScale, 0);
    ctx.lineTo(10.2 * bodyScale, 3.6 * bodyScale);
    ctx.lineTo(6.6 * bodyScale, 5.2 * bodyScale);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(192, 210, 232, 0.34)';
    ctx.fillRect(7.3 * bodyScale, -3.6 * bodyScale, 2.6 * bodyScale, 3.2 * bodyScale);
    ctx.fillRect(7.3 * bodyScale, 0.4 * bodyScale, 2.6 * bodyScale, 3.2 * bodyScale);
    ctx.fillStyle = '#DCE6F2';
    ctx.fillRect(7.8 * bodyScale, -3.1 * bodyScale, 1.7 * bodyScale, 2.2 * bodyScale);
    ctx.fillRect(7.8 * bodyScale, 0.9 * bodyScale, 1.7 * bodyScale, 2.2 * bodyScale);

    ctx.restore();

    if (e.state === 'drinking') drawHeroBloodFlask(ctx, bodyScale);
    ctx.restore();
  }

  // =========================================================================
  // 2. КОПЕЙЩИК ПЕПЛА (spearman) — салад, ламелляр #6E4B32, алый шарф #8F2626
  // =========================================================================
  // Откалиброванное боевое копьё (вперёд ~74 * bodyScale, чтобы при выпаде остриё ложилось ровно в зону атаки)
  function drawSpearmanSpear(ctx, bodyScale, hurt, gameTime, isPierce, isThrusting) {
    ctx.save();
    const s = bodyScale;

    // 1. Железный заострённый подток на заднем торце древка
    const buttG = ctx.createLinearGradient(-23 * s, 0, -16 * s, 0);
    buttG.addColorStop(0, '#9DA8B6');
    buttG.addColorStop(1, '#3D444E');
    ctx.fillStyle = buttG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-23.5 * s, 0);
    ctx.lineTo(-16.5 * s, -2.5 * s);
    ctx.lineTo(-16.5 * s, 2.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Фактурное тёмное деревянное древко (-17..+49 * s)
    const shaftG = ctx.createLinearGradient(0, -2.4 * s, 0, 2.4 * s);
    shaftG.addColorStop(0, '#78553B');
    shaftG.addColorStop(0.5, '#543926');
    shaftG.addColorStop(1, '#2E1E14');
    ctx.fillStyle = shaftG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-17 * s, -2.3 * s, 66 * s, 4.6 * s);
    ctx.strokeRect(-17 * s, -2.3 * s, 66 * s, 4.6 * s);

    // Продольная прожилка-блик по дереву
    ctx.strokeStyle = 'rgba(182, 140, 102, 0.35)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-14 * s, -0.8 * s);
    ctx.lineTo(46 * s, -0.8 * s);
    ctx.stroke();

    // 3. Две кожаные обмотки под обе ладони с перекрёстной штриховкой
    for (const [gx, gw] of [
      [-1.5, 8.5],
      [16.0, 9.5]
    ]) {
      ctx.fillStyle = '#2B1B14';
      ctx.strokeStyle = '#111418';
      ctx.lineWidth = 1.1;
      ctx.fillRect(gx * s, -2.65 * s, gw * s, 5.3 * s);
      ctx.strokeRect(gx * s, -2.65 * s, gw * s, 5.3 * s);

      ctx.strokeStyle = '#5B3E2E';
      ctx.lineWidth = 0.9;
      for (let x = gx + 1.5; x < gx + gw - 1.0; x += 2.4) {
        ctx.beginPath();
        ctx.moveTo(x * s, -2.3 * s);
        ctx.lineTo((x + 1.4) * s, 2.3 * s);
        ctx.stroke();
      }
    }

    // 4. Живой развевающийся алый вымпел (#991B1B / #DC2626) с золотой каймой и рваным хвостом
    const speedAmp = isPierce ? 1.85 : isThrusting ? 1.4 : 1.0;
    const w1 = Math.sin(gameTime * (10.5 * speedAmp)) * (2.6 * speedAmp);
    const w2 = Math.cos(gameTime * (14.2 * speedAmp) + 0.9) * (3.6 * speedAmp);
    const penG = ctx.createLinearGradient(47 * s, 2 * s, 24 * s, 14 * s);
    penG.addColorStop(0, '#DC2626');
    penG.addColorStop(0.55, '#991B1B');
    penG.addColorStop(1, '#631214');
    ctx.fillStyle = hurt ? '#ff9999' : penG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(47.5 * s, 2.4 * s);
    ctx.quadraticCurveTo(38 * s, (6.2 + w1 * 0.55) * s, 25.5 * s, (9.8 + w2) * s);
    // Раздвоенный рваный хвост вымпела
    ctx.lineTo(31.5 * s, (9.2 + w1 * 0.65) * s);
    ctx.lineTo(27.0 * s, (13.6 + w2 * 0.95) * s);
    ctx.quadraticCurveTo(36.5 * s, (10.2 + w1 * 0.5) * s, 43.2 * s, 2.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Тонкая золотая кайма вдоль верхнего края вымпела
    ctx.strokeStyle = '#E5B84B';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(46.2 * s, 3.1 * s);
    ctx.quadraticCurveTo(37.5 * s, (6.6 + w1 * 0.52) * s, 27.6 * s, (9.6 + w2 * 0.92) * s);
    ctx.stroke();

    // 5. Бронзовая резная обойма-втулка у основания наконечника
    const colG = ctx.createLinearGradient(47 * s, -3.5 * s, 52 * s, 3.5 * s);
    colG.addColorStop(0, '#FFF0A8');
    colG.addColorStop(0.45, '#D4AF37');
    colG.addColorStop(1, '#7A5B14');
    ctx.fillStyle = colG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.3;
    ctx.fillRect(46.8 * s, -3.2 * s, 4.6 * s, 6.4 * s);
    ctx.strokeRect(46.8 * s, -3.2 * s, 4.6 * s, 6.4 * s);

    // 6. Кованый листовидный наконечник с крылышками (заканчивается ровно на 74 * s!)
    if (isPierce) {
      ctx.save();
      ctx.fillStyle = 'rgba(245, 217, 130, 0.28)';
      ctx.beginPath();
      ctx.ellipse(61.5 * s, 0, 16.5 * s, 8.8 * s, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 240, 168, 0.34)';
      ctx.beginPath();
      ctx.ellipse(62.5 * s, 0, 12.2 * s, 5.6 * s, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    const spG = ctx.createLinearGradient(51 * s, -5.8 * s, 74 * s, 5.8 * s);
    if (hurt) {
      spG.addColorStop(0, '#ffffff');
      spG.addColorStop(1, '#e6eef5');
    } else {
      spG.addColorStop(0, '#9AA6B4');
      spG.addColorStop(0.45, '#F4F8FC');
      spG.addColorStop(0.54, '#7E8A98');
      spG.addColorStop(1, '#444C56');
    }
    ctx.fillStyle = spG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(51.2 * s, -2.5 * s);
    // Крылышки-упоры у основания
    ctx.lineTo(49.5 * s, -6.2 * s);
    ctx.lineTo(54.8 * s, -3.6 * s);
    // Листовидный изгиб клинка
    ctx.quadraticCurveTo(62.5 * s, -5.0 * s, 74.0 * s, 0);
    ctx.quadraticCurveTo(62.5 * s, 5.0 * s, 54.8 * s, 3.6 * s);
    ctx.lineTo(49.5 * s, 6.2 * s);
    ctx.lineTo(51.2 * s, 2.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Центральное ребро и яркий стальной блик наконечника
    ctx.strokeStyle = '#2A313A';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(52.5 * s, 0);
    ctx.lineTo(71.0 * s, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(54.2 * s, -1.2 * s);
    ctx.quadraticCurveTo(62.0 * s, -2.8 * s, 71.5 * s, -0.3 * s);
    ctx.stroke();

    ctx.restore();
  }

  function drawSpearmanModel(ctx, e, opts) {
    const { bodyScale, bob, swordAngle, dur, gameTime } = opts;
    const hurt = e.hurtFlash > 0;
    const isDodge = e.state === 'dodge';
    const isPierce = e.state === 'skill_dash';
    const isAttack = e.state === 'windup' || e.state === 'active' || e.state === 'recovery';
    const isHeavy = e.attackType === 'heavy';

    ctx.save();
    if (isDodge) ctx.globalAlpha *= 0.56;

    const stepSway = Math.sin(e.stepPhase);
    let bodyTilt = stepSway * 0.05;
    let bodyShiftX = 0;
    if (isPierce) {
      bodyTilt = 0.05;
      bodyShiftX = 5.0 * bodyScale;
    } else if (e.state === 'windup') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = (isHeavy ? 0.22 : 0.1) * t * e.swingDir;
      bodyShiftX = -3.2 * t * bodyScale;
    } else if (e.state === 'active') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = isHeavy ? lerp(0.22, -0.24, t) * e.swingDir : -0.06 * e.swingDir;
      bodyShiftX = (isHeavy ? 3.0 : 5.2) * (1 - t * 0.3) * bodyScale;
    } else if (e.state === 'recovery') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(-0.1, 0, t) * e.swingDir;
      bodyShiftX = lerp(2.5, 0, t) * bodyScale;
    } else if (e.state === 'stagger') {
      bodyTilt = Math.sin(gameTime * 26) * 0.14;
      bodyShiftX = -2.5 * bodyScale;
    }

    // 1. Развевающийся алый плащ-шарф (#8F2626) за спиной
    ctx.save();
    ctx.translate(bodyShiftX, bob * 0.45);
    ctx.rotate(bodyTilt);
    const sway = Math.sin(e.stepPhase * 0.9 + gameTime * 2.8) * (isPierce ? 3.8 : 2.4);
    const cloakLen = (isPierce ? 22.0 : 18.0) * bodyScale;
    const cloakW = 14.0 * bodyScale;
    const cG = ctx.createLinearGradient(-cloakLen - 5, 0, 2, 0);
    cG.addColorStop(0, hurt ? '#ff9999' : '#5C1616');
    cG.addColorStop(0.55, hurt ? '#ff7a7a' : '#8F2626');
    cG.addColorStop(1, '#A83232');
    ctx.fillStyle = cG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-1.0 * bodyScale, -cloakW * 0.72);
    ctx.quadraticCurveTo(-cloakLen * 0.65, -cloakW * 0.95, -cloakLen - 4.0, -cloakW * 0.48 + sway * 0.65);
    ctx.quadraticCurveTo(-cloakLen - 7.0, sway * 0.9, -cloakLen - 2.0, cloakW * 0.35 + sway * 0.65);
    ctx.quadraticCurveTo(-cloakLen * 0.6, cloakW * 0.85, -1.0 * bodyScale, cloakW * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Складки алого плаща
    ctx.strokeStyle = 'rgba(13, 17, 23, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4 * bodyScale, -3.5 * bodyScale);
    ctx.lineTo(-cloakLen * 0.9, -4.5 * bodyScale + sway * 0.55);
    ctx.moveTo(-4 * bodyScale, 2.5 * bodyScale);
    ctx.lineTo(-cloakLen * 0.85, 3.0 * bodyScale + sway * 0.55);
    ctx.stroke();
    ctx.restore();

    // 2. Двуручное боевое копьё с алым вымпелом
    ctx.save();
    let thrust = stepSway * 1.8 * bodyScale;
    let spAng = 0.14 + stepSway * 0.06;
    let spX = 4.0 * bodyScale + bodyShiftX * 0.5;
    let spY = 8.5 * bodyScale;

    if (e.blocking) {
      // Копьё выставляется поперёк в защитную диагональ перед собой
      spX = 13.5 * bodyScale;
      spY = -1.0 * bodyScale;
      spAng = -1.28;
      thrust = -28 * bodyScale;
    } else if (isPierce) {
      // Пронзающий выпад (E)
      spX = 6.0 * bodyScale;
      spY = 6.0 * bodyScale;
      spAng = 0.03;
      thrust = 26 * bodyScale;
    } else if (isDodge) {
      spX = 3.0 * bodyScale;
      spY = 12.0 * bodyScale;
      spAng = 0.85;
      thrust = -8 * bodyScale;
    } else if (isAttack) {
      const t = clamp(e.stateTimer / dur, 0, 1);
      if (isHeavy) {
        spAng = swordAngle;
        thrust = (e.state === 'active' ? 14 : e.state === 'windup' ? -8 : 4) * bodyScale;
        spY = 4.0 * bodyScale;
      } else {
        // Чёткий колющий выпад вдоль оси
        spAng = 0.08 * e.swingDir;
        if (e.state === 'windup') thrust = -13 * t * bodyScale;
        else if (e.state === 'active') thrust = lerp(24, 28, t) * bodyScale;
        else thrust = 22 * (1 - t) * bodyScale;
      }
    } else if (e.state === 'stagger') {
      spAng = 1.35;
      thrust = -6 * bodyScale;
    }

    ctx.translate(spX, spY + bob * 0.35);
    ctx.rotate(spAng);
    ctx.translate(thrust, 0);

    // Обе руки на древке
    for (const gx of [2 * bodyScale, 20 * bodyScale]) {
      ctx.fillStyle = hurt ? '#ffcccc' : '#4A3222';
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(gx, 0, 3.2 * bodyScale, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    drawSpearmanSpear(ctx, bodyScale, hurt, gameTime, isPierce, isPierce || e.state === 'active');
    ctx.restore();

    // 3. Тело: коричневая ламеллярная броня #6E4B32 / #4A3222, алый шарф, стальной салад/капеллина
    ctx.save();
    const breath = 1 + Math.sin(gameTime * 3.8) * 0.017;
    ctx.translate(bodyShiftX, bob * 0.5);
    ctx.rotate(bodyTilt);
    ctx.scale(breath, 2 - breath);

    // Ламеллярный торс
    const torsoRX = 12.2 * bodyScale;
    const torsoRY = 15.8 * bodyScale;
    const lamG = ctx.createRadialGradient(3 * bodyScale, -2 * bodyScale, 1.5, 0, 0, torsoRY);
    lamG.addColorStop(0, hurt ? '#ffd4b8' : '#855C3E');
    lamG.addColorStop(0.55, hurt ? '#e0a080' : '#6E4B32');
    lamG.addColorStop(1, '#3B2618');
    ctx.fillStyle = lamG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0.4 * bodyScale, 0, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Линии ламеллярных пластин и кожаные ремни
    ctx.strokeStyle = 'rgba(13, 17, 23, 0.52)';
    ctx.lineWidth = 1.15;
    for (const lx of [-3.5, 1.5, 6.2]) {
      ctx.beginPath();
      ctx.arc(lx * bodyScale, 0, 10.5 * bodyScale, -1.0, 1.0);
      ctx.stroke();
    }

    // Алый ворот-шарф вокруг шеи (#8F2626)
    ctx.fillStyle = hurt ? '#ff8888' : '#8F2626';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-1.2 * bodyScale, 0, 9.2 * bodyScale, 11.4 * bodyScale, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Ламеллярные коричневые наплечники с кожаными ремешками
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0.6 * bodyScale, side * 12.4 * bodyScale);
      const pG = ctx.createRadialGradient(1.4 * bodyScale, -side * 1.2 * bodyScale, 0.8, 0, 0, 7.0 * bodyScale);
      pG.addColorStop(0, hurt ? '#ffd4b8' : '#8B6244');
      pG.addColorStop(0.6, hurt ? '#d89b78' : '#6E4B32');
      pG.addColorStop(1, '#4A3222');
      ctx.fillStyle = pG;
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.8 * bodyScale, 5.2 * bodyScale, side * 0.22, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Сегментные полосы наплечника
      ctx.strokeStyle = '#2B1B11';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-4.2 * bodyScale, side * 0.6 * bodyScale);
      ctx.lineTo(4.5 * bodyScale, side * 0.6 * bodyScale);
      ctx.stroke();
      ctx.restore();
    }

    // Стальной шлем-капеллина/салад с широкими полями и центральным гребнем
    const headR = 9.4 * bodyScale;
    const brimG = ctx.createRadialGradient(2.2 * bodyScale, -2.0 * bodyScale, 1.5, 1.0 * bodyScale, 0, headR * 1.15);
    brimG.addColorStop(0, hurt ? '#ffffff' : '#9AA3AE');
    brimG.addColorStop(0.5, hurt ? '#d8e0e8' : '#67707B');
    brimG.addColorStop(1, '#2D323A');
    ctx.fillStyle = brimG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(1.6 * bodyScale, 0, headR * 1.08, headR * 0.96, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Купол шлема (внутреннее кольцо полей)
    ctx.strokeStyle = 'rgba(13, 17, 23, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(1.2 * bodyScale, 0, headR * 0.72, headR * 0.66, 0, 0, TAU);
    ctx.stroke();

    // Центральный стальной гребень
    ctx.strokeStyle = '#C8D1DC';
    ctx.lineWidth = 1.9 * bodyScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.8 * bodyScale, 0);
    ctx.lineTo(7.4 * bodyScale, 0);
    ctx.stroke();

    // Тень под полями и решительные глаза
    ctx.fillStyle = '#181414';
    ctx.fillRect(7.4 * bodyScale, -3.6 * bodyScale, 2.5 * bodyScale, 7.2 * bodyScale);
    ctx.fillStyle = '#F2D29B';
    ctx.fillRect(8.2 * bodyScale, -2.3 * bodyScale, 1.4 * bodyScale, 1.6 * bodyScale);
    ctx.fillRect(8.2 * bodyScale, 0.7 * bodyScale, 1.4 * bodyScale, 1.6 * bodyScale);

    ctx.restore();

    if (e.state === 'drinking') drawHeroBloodFlask(ctx, bodyScale);
    ctx.restore();
  }

  // =========================================================================
  // 3. БЕРСЕРК КРОВИ (berserker) — рогатый шлем, мех, шипастый наплечник, двулезвийная секира
  // =========================================================================
  function drawBerserkerAxe(ctx, bodyScale, hurt, enraged) {
    ctx.save();
    const s = bodyScale;

    // 1. Мощное деревянное древко со стальным навершием-шипом сверху и стальным торцом снизу
    const shaftG = ctx.createLinearGradient(0, -3.2 * s, 0, 3.2 * s);
    shaftG.addColorStop(0, '#6B432C');
    shaftG.addColorStop(0.5, '#472B1C');
    shaftG.addColorStop(1, '#26160E');
    ctx.fillStyle = shaftG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.65;
    ctx.fillRect(-16 * s, -2.9 * s, 68 * s, 5.8 * s);
    ctx.strokeRect(-16 * s, -2.9 * s, 68 * s, 5.8 * s);

    // Кожаная перекрёстная обмотка на хвате
    ctx.fillStyle = '#2B1B15';
    ctx.fillRect(-5 * s, -3.2 * s, 19 * s, 6.4 * s);
    ctx.strokeRect(-5 * s, -3.2 * s, 19 * s, 6.4 * s);
    ctx.strokeStyle = '#5E3D2F';
    ctx.lineWidth = 1.1;
    for (let x = -3.2; x <= 11.5; x += 3.0) {
      ctx.beginPath();
      ctx.moveTo(x * s, -2.9 * s);
      ctx.lineTo((x + 1.8) * s, 2.9 * s);
      ctx.stroke();
    }

    // Стальные кольца-оковки на древке
    ctx.fillStyle = '#6C7582';
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.25;
    for (const rx of [-16.5, -6.5, 13.5, 29.0]) {
      ctx.fillRect(rx * s, -3.6 * s, 3.4 * s, 7.2 * s);
      ctx.strokeRect(rx * s, -3.6 * s, 3.4 * s, 7.2 * s);
    }

    // Короткий кованый шип на вершине древка
    const tipG = ctx.createLinearGradient(51 * s, -3 * s, 60 * s, 3 * s);
    tipG.addColorStop(0, '#6D7682');
    tipG.addColorStop(0.5, '#DCE4EE');
    tipG.addColorStop(1, '#464D56');
    ctx.fillStyle = tipG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(51.5 * s, -3.2 * s);
    ctx.lineTo(60.5 * s, 0);
    ctx.lineTo(51.5 * s, 3.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Два полностью СИММЕТРИЧНЫХ полулунных кованых лезвия (вверх -Y и вниз +Y)
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);

      const blG = ctx.createLinearGradient(39 * s, 3 * s, 44 * s, 22 * s);
      if (hurt) {
        blG.addColorStop(0, '#ffffff');
        blG.addColorStop(1, '#ffe4e4');
      } else {
        blG.addColorStop(0, '#3C424A');
        blG.addColorStop(0.52, '#78828E');
        blG.addColorStop(0.82, '#C8D2DE');
        blG.addColorStop(1, '#F2F6FA');
      }
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(34.5 * s, 3.5 * s);
      ctx.quadraticCurveTo(31.5 * s, 11.5 * s, 26.5 * s, 17.8 * s);
      // Внешняя режущая полулунная дуга с боевой щербиной
      ctx.quadraticCurveTo(35.0 * s, 22.8 * s, 42.2 * s, 22.2 * s);
      ctx.lineTo(43.8 * s, 19.6 * s);
      ctx.lineTo(45.6 * s, 21.8 * s);
      ctx.quadraticCurveTo(51.5 * s, 20.6 * s, 54.5 * s, 16.0 * s);
      ctx.quadraticCurveTo(49.2 * s, 10.2 * s, 46.5 * s, 3.5 * s);
      ctx.closePath();
      if (enraged) {
        ctx.strokeStyle = 'rgba(235, 52, 38, 0.32)';
        ctx.lineWidth = 7.0 * s;
        ctx.stroke();
      }
      ctx.fillStyle = blG;
      ctx.strokeStyle = '#111418';
      ctx.lineWidth = 1.75;
      ctx.fill();
      ctx.stroke();

      // Светлая заточенная фаска вдоль полулунной кромки
      ctx.strokeStyle = 'rgba(245, 250, 255, 0.8)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(28.5 * s, 17.2 * s);
      ctx.quadraticCurveTo(35.5 * s, 21.0 * s, 41.8 * s, 20.6 * s);
      ctx.moveTo(46.2 * s, 20.1 * s);
      ctx.quadraticCurveTo(50.5 * s, 19.0 * s, 53.0 * s, 15.6 * s);
      ctx.stroke();

      // Выразительные следы и потёки крови на лезвиях
      ctx.strokeStyle = enraged ? '#FF4632' : '#991B1B';
      ctx.lineWidth = 2.3 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(30.5 * s, 18.2 * s);
      ctx.quadraticCurveTo(36.0 * s, 20.4 * s, 41.2 * s, 20.5 * s);
      ctx.moveTo(46.5 * s, 19.8 * s);
      ctx.quadraticCurveTo(50.0 * s, 18.4 * s, 52.5 * s, 15.8 * s);
      ctx.stroke();

      ctx.fillStyle = enraged ? 'rgba(255, 70, 50, 0.85)' : 'rgba(138, 22, 26, 0.78)';
      ctx.beginPath();
      ctx.ellipse(38.0 * s, 16.4 * s, 2.6 * s, 1.3 * s, 0.25, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(47.2 * s, 14.8 * s, 1.8 * s, 1.1 * s, -0.35, 0, TAU);
      ctx.fill();

      ctx.restore();
    }

    // 3. Массивная центральная проушина-обух с X-образным железным креплением и заклёпками
    const hubG = ctx.createLinearGradient(34 * s, -5 * s, 47 * s, 5 * s);
    hubG.addColorStop(0, '#5B636E');
    hubG.addColorStop(0.5, '#3A4048');
    hubG.addColorStop(1, '#23282E');
    ctx.fillStyle = hubG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.6;
    ctx.fillRect(34.0 * s, -4.8 * s, 13.0 * s, 9.6 * s);
    ctx.strokeRect(34.0 * s, -4.8 * s, 13.0 * s, 9.6 * s);

    // X-образное железное крепление
    ctx.strokeStyle = '#8F99A6';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(35.8 * s, -3.4 * s);
    ctx.lineTo(45.2 * s, 3.4 * s);
    ctx.moveTo(35.8 * s, 3.4 * s);
    ctx.lineTo(45.2 * s, -3.4 * s);
    ctx.stroke();

    // Центральная заклёпка
    ctx.fillStyle = '#C8D2DE';
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(40.5 * s, 0, 1.55 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawBerserkerModel(ctx, e, opts) {
    const { bodyScale, bob, swordAngle, dur, gameTime } = opts;
    const hurt = e.hurtFlash > 0;
    const isDodge = e.state === 'dodge';
    const isSpin = e.state === 'skill_dash';
    const isAttack = e.state === 'windup' || e.state === 'active' || e.state === 'recovery';

    ctx.save();
    if (isDodge) ctx.globalAlpha *= 0.56;

    const stepSway = Math.sin(e.stepPhase);
    let bodyTilt = stepSway * 0.075;
    let bodyShiftX = 0;

    if (isSpin) {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = t * TAU * 2.0;
    } else if (e.state === 'windup') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = 0.34 * t * e.swingDir;
      bodyShiftX = -3.4 * t * bodyScale;
    } else if (e.state === 'active') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(0.34, -0.36, t) * e.swingDir;
      bodyShiftX = 4.6 * (1 - t * 0.3) * bodyScale;
    } else if (e.state === 'recovery') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(-0.36, 0, t) * e.swingDir;
    } else if (e.state === 'stagger') {
      bodyTilt = Math.sin(gameTime * 26) * 0.16;
      bodyShiftX = -3.0 * bodyScale;
    }

    // Алый вихревой шлейф при «Кровавом вихре» (E)
    if (isSpin) {
      ctx.save();
      ctx.rotate(bodyTilt);
      ctx.strokeStyle = 'rgba(220, 42, 38, 0.72)';
      ctx.lineWidth = 7 * bodyScale;
      ctx.beginPath();
      ctx.arc(0, 0, 52 * bodyScale, -1.6, 0.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 132, 92, 0.88)';
      ctx.lineWidth = 2.6 * bodyScale;
      ctx.beginPath();
      ctx.arc(0, 0, 56 * bodyScale, -1.2, 0.25);
      ctx.stroke();
      ctx.restore();
    }

    // 1. Кроваво-бордовые рваные полы за спиной
    ctx.save();
    ctx.translate(bodyShiftX, bob * 0.45);
    ctx.rotate(bodyTilt);
    const sway = Math.sin(e.stepPhase * 0.8 + gameTime * 2.4) * 2.2;
    ctx.fillStyle = hurt ? '#ff8888' : '#6B1A1F';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-2 * bodyScale, -13.5 * bodyScale);
    ctx.lineTo(-16.5 * bodyScale, -10.5 * bodyScale + sway * 0.5);
    ctx.lineTo(-13.5 * bodyScale, -3.5 * bodyScale + sway * 0.4);
    ctx.lineTo(-18.5 * bodyScale, 1.5 * bodyScale + sway * 0.7);
    ctx.lineTo(-14.5 * bodyScale, 9.5 * bodyScale + sway * 0.5);
    ctx.lineTo(-2 * bodyScale, 13.5 * bodyScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. Двуручная симметричная боевая секира
    ctx.save();
    let axX = 9.0 * bodyScale + bodyShiftX * 0.55;
    let axY = 8.0 * bodyScale;
    let axAng = 0.62 * e.swingDir + stepSway * 0.14;

    if (isSpin) {
      axX = 6.0 * bodyScale;
      axY = 0;
      axAng = bodyTilt + 0.2;
    } else if (e.blocking) {
      // Секира наперевес перед грудью
      axX = 14.5 * bodyScale;
      axY = -10.0 * bodyScale;
      axAng = 1.38;
    } else if (isDodge) {
      axX = 5.0 * bodyScale;
      axY = 12.5 * bodyScale;
      axAng = 1.32;
    } else if (isAttack) {
      axAng = swordAngle;
      const fwd = e.state === 'active' ? 6.5 : e.state === 'windup' ? -3.5 : 1.0;
      axX = (10.0 + fwd) * bodyScale;
      axY = 4.0 * bodyScale * e.swingDir;
    } else if (e.state === 'stagger') {
      axAng = 1.85 * e.swingDir;
    }

    ctx.translate(axX, axY + bob * 0.4);
    ctx.rotate(axAng);
    drawBerserkerAxe(ctx, bodyScale, hurt, !!e.enraged);
    ctx.restore();

    // 3. Широкие мускулистые плечи, меховая накидка слева, шипастый наплечник справа, рогатый шлем
    ctx.save();
    const breath = 1 + Math.sin(gameTime * 4.2) * 0.022;
    ctx.translate(bodyShiftX, bob * 0.5);
    ctx.rotate(bodyTilt);
    ctx.scale(breath * 1.04, (2 - breath) * 1.04);

    // Мощный мускулистый торс
    const torsoRX = 13.4 * bodyScale;
    const torsoRY = 18.0 * bodyScale;
    const skinG = ctx.createRadialGradient(3.5 * bodyScale, -2.5 * bodyScale, 1.5, 0, 0, torsoRY);
    skinG.addColorStop(0, hurt ? '#ffffff' : '#C99572');
    skinG.addColorStop(0.55, hurt ? '#f0b8a8' : '#A36F50');
    skinG.addColorStop(1, '#5E3B28');
    ctx.fillStyle = skinG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0.5 * bodyScale, 0, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Перекрёстные кожаные ремни с железной пряжкой
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 4.6 * bodyScale;
    ctx.beginPath();
    ctx.moveTo(-6 * bodyScale, -12 * bodyScale);
    ctx.lineTo(8 * bodyScale, 11 * bodyScale);
    ctx.moveTo(-6 * bodyScale, 12 * bodyScale);
    ctx.lineTo(8 * bodyScale, -11 * bodyScale);
    ctx.stroke();
    ctx.strokeStyle = '#4B3123';
    ctx.lineWidth = 2.5 * bodyScale;
    ctx.beginPath();
    ctx.moveTo(-6 * bodyScale, -12 * bodyScale);
    ctx.lineTo(8 * bodyScale, 11 * bodyScale);
    ctx.moveTo(-6 * bodyScale, 12 * bodyScale);
    ctx.lineTo(8 * bodyScale, -11 * bodyScale);
    ctx.stroke();

    ctx.fillStyle = '#78808A';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(6.8 * bodyScale, 0, 2.7 * bodyScale, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Тёмная меховая накидка на левом плече (side = -1)
    ctx.save();
    ctx.translate(-0.8 * bodyScale, -11.5 * bodyScale);
    ctx.fillStyle = hurt ? '#d6baa4' : '#4A3426';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(-8.5 * bodyScale, -3.5 * bodyScale);
    ctx.lineTo(-4.5 * bodyScale, -7.8 * bodyScale);
    ctx.lineTo(1.5 * bodyScale, -6.5 * bodyScale);
    ctx.lineTo(6.5 * bodyScale, -4.5 * bodyScale);
    ctx.lineTo(7.5 * bodyScale, 2.5 * bodyScale);
    ctx.lineTo(2.0 * bodyScale, 6.2 * bodyScale);
    ctx.lineTo(-5.5 * bodyScale, 5.5 * bodyScale);
    ctx.lineTo(-9.5 * bodyScale, 1.5 * bodyScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Фактура меха
    ctx.strokeStyle = '#2B1D14';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4.5 * bodyScale, -3.0 * bodyScale);
    ctx.lineTo(-1.5 * bodyScale, -5.0 * bodyScale);
    ctx.moveTo(0.5 * bodyScale, -1.5 * bodyScale);
    ctx.lineTo(4.0 * bodyScale, -3.0 * bodyScale);
    ctx.moveTo(-3.5 * bodyScale, 2.0 * bodyScale);
    ctx.lineTo(0.5 * bodyScale, 3.8 * bodyScale);
    ctx.stroke();
    ctx.restore();

    // Шипастый стальной наплечник на правом плече (side = +1)
    ctx.save();
    ctx.translate(0.8 * bodyScale, 13.5 * bodyScale);
    const spG = ctx.createRadialGradient(1.5 * bodyScale, -1.5 * bodyScale, 1, 0, 0, 8.2 * bodyScale);
    spG.addColorStop(0, hurt ? '#ffffff' : '#6A717B');
    spG.addColorStop(0.55, hurt ? '#cbd2dc' : '#3E434B');
    spG.addColorStop(1, '#1E2126');
    ctx.fillStyle = spG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.6 * bodyScale, 6.0 * bodyScale, 0.25, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // 3 стальных шипа на правом наплечнике
    ctx.fillStyle = '#B8C1CC';
    for (const [sx, sy, ang] of [[-2.5, 4.5, 1.9], [1.5, 5.2, 1.4], [5.0, 3.2, 0.75]]) {
      ctx.save();
      ctx.translate(sx * bodyScale, sy * bodyScale);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, -1.8 * bodyScale);
      ctx.lineTo(5.6 * bodyScale, 0);
      ctx.lineTo(0, 1.8 * bodyScale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Железный рогатый шлем викинга
    const headR = 9.2 * bodyScale;
    const helmG = ctx.createRadialGradient(2.8 * bodyScale, -2.2 * bodyScale, 1.2, 1.4 * bodyScale, 0, headR * 1.1);
    helmG.addColorStop(0, hurt ? '#ffffff' : '#6E7580');
    helmG.addColorStop(0.52, hurt ? '#d0d7e0' : '#454B54');
    helmG.addColorStop(1, '#1E2126');
    ctx.fillStyle = helmG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(1.8 * bodyScale, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Кованые рога викинга (с тёмной обводкой и костяным цветом)
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 5.4 * bodyScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2.2 * bodyScale, side * 7.8 * bodyScale);
      ctx.quadraticCurveTo(-2.5 * bodyScale, side * 14.5 * bodyScale, 4.8 * bodyScale, side * 17.5 * bodyScale);
      ctx.stroke();

      ctx.strokeStyle = '#DDD2BE';
      ctx.lineWidth = 3.0 * bodyScale;
      ctx.beginPath();
      ctx.moveTo(2.2 * bodyScale, side * 7.8 * bodyScale);
      ctx.quadraticCurveTo(-2.5 * bodyScale, side * 14.5 * bodyScale, 4.8 * bodyScale, side * 17.5 * bodyScale);
      ctx.stroke();
      ctx.restore();
    }

    // Стальная перемычка и яростные глаза
    ctx.fillStyle = '#0D1117';
    ctx.fillRect(7.0 * bodyScale, -4.4 * bodyScale, 3.4 * bodyScale, 8.8 * bodyScale);
    ctx.save();
    ctx.fillStyle = e.enraged ? 'rgba(255, 59, 40, 0.36)' : 'rgba(217, 56, 41, 0.28)';
    const eyeGlowR = (e.enraged ? 3.8 : 2.6) * bodyScale;
    ctx.beginPath();
    ctx.arc(8.7 * bodyScale, -1.9 * bodyScale, eyeGlowR, 0, TAU);
    ctx.arc(8.7 * bodyScale, 1.9 * bodyScale, eyeGlowR, 0, TAU);
    ctx.fill();
    ctx.fillStyle = e.enraged ? '#FF8866' : '#E84838';
    ctx.fillRect(7.8 * bodyScale, -2.9 * bodyScale, 1.8 * bodyScale, 2.0 * bodyScale);
    ctx.fillRect(7.8 * bodyScale, 0.9 * bodyScale, 1.8 * bodyScale, 2.0 * bodyScale);
    ctx.restore();

    ctx.restore();

    if (e.state === 'drinking') drawHeroBloodFlask(ctx, bodyScale);
    ctx.restore();
  }

  // =========================================================================
  // 4. ЛУЧНИК ТЕНИ (archer) — плащ #1E2D24, кожа #3A3530, уголь #191B1F, составной рекурсивный лук
  // =========================================================================
  function drawArcherBow(ctx, bodyScale, hurt, pull, isAim, isVolley) {
    ctx.save();
    const s = bodyScale;
    const pullRatio = clamp(pull / (11 * s), 0, 1);
    const flexX = pull * 0.28; // Прогиб концов плеч назад при натяжении тетивы
    const tipX = (2.2 - flexX) * s;
    const tipY = (21.5 - pullRatio * 1.4) * s;

    // Кривая одного рекурсивного плеча (от центра рукояти к верхнему или нижнему рогу)
    const traceLimb = (side) => {
      ctx.moveTo(13.5 * s, 0);
      ctx.bezierCurveTo(
        14.2 * s,
        side * 7.8 * s,
        (9.5 - flexX * 0.45) * s,
        side * 16.5 * s,
        tipX,
        side * tipY
      );
      // Характерный рекурсивный отгиб законцовки-рога вперёд
      ctx.quadraticCurveTo(
        (tipX + 2.8 * s),
        side * (tipY + 1.4 * s),
        (tipX + 3.8 * s),
        side * (tipY + 2.4 * s)
      );
    };

    // 1. Внешний тёмный лайн-арт составного лука (#111418)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 6.8 * s;
    ctx.beginPath();
    traceLimb(-1);
    traceLimb(1);
    ctx.stroke();

    // 2. Тёмные благородные деревянные плечи (#3B2E26 → #524034) в тон Лучника Тени
    const woodG = ctx.createLinearGradient(0, -tipY, 15 * s, tipY);
    if (hurt) {
      woodG.addColorStop(0, '#ffffff');
      woodG.addColorStop(1, '#d8ece0');
    } else {
      woodG.addColorStop(0, '#3B2E26');
      woodG.addColorStop(0.28, '#524034');
      woodG.addColorStop(0.5, '#614C3E');
      woodG.addColorStop(0.72, '#524034');
      woodG.addColorStop(1, '#3B2E26');
    }
    ctx.strokeStyle = woodG;
    ctx.lineWidth = 4.0 * s;
    ctx.beginPath();
    traceLimb(-1);
    traceLimb(1);
    ctx.stroke();

    // Тонкая лесная/серебристая прожилка по внешней грани лука для контраста на тёмном камне
    ctx.strokeStyle = 'rgba(148, 184, 162, 0.45)';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(14.2 * s, side * 2.5 * s);
      ctx.quadraticCurveTo(
        (11.4 - flexX * 0.35) * s,
        side * 12.5 * s,
        (tipX + 1.4 * s),
        side * (tipY - 1.5 * s)
      );
    }
    ctx.stroke();

    // 3. Тёмно-зелёные лесные накладки (#1E2D24 / #2E4A39 / #3D634C) и стальные оковки на рогах (#64748B / #94A3B8)
    for (const side of [-1, 1]) {
      // Лесная накладка с тёмно-стальным ободом в средней части плеча
      const padX = (11.6 - flexX * 0.25) * s;
      const padY = side * 11.2 * s;
      ctx.fillStyle = '#2E4A39';
      ctx.strokeStyle = '#111418';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(padX, padY, 2.35 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#3D634C';
      ctx.beginPath();
      ctx.arc(padX + 0.35 * s, padY - side * 0.35 * s, 1.15 * s, 0, TAU);
      ctx.fill();

      // Тёмно-стальная / серебристая оковка на законцовке рога
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#111418';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(tipX + 3.2 * s, side * (tipY + 1.9 * s), 1.9 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // 4. Центральная рукоять в тёмно-зелёной кожаной обмотке со стальными кольцами
    ctx.fillStyle = '#1E2D24';
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect
      ? ctx.roundRect(11.1 * s, -5.2 * s, 4.8 * s, 10.4 * s, 1.8 * s)
      : ctx.rect(11.1 * s, -5.2 * s, 4.8 * s, 10.4 * s);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(11.3 * s, -4.4 * s);
    ctx.lineTo(15.7 * s, -4.4 * s);
    ctx.moveTo(11.3 * s, 4.4 * s);
    ctx.lineTo(15.7 * s, 4.4 * s);
    ctx.stroke();

    // 5. Чёткая светлая тетива
    const nockX = tipX + 2.0 * s;
    const nockY = tipY + 0.8 * s;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(nockX, -nockY);
    ctx.lineTo(nockX - pull, 0);
    ctx.lineTo(nockX, nockY);
    ctx.stroke();

    // 6. Контрастная стрела при натяжении (или веер из 3 стрел при volley!)
    if (isAim) {
      const angles = isVolley ? [-0.2, 0, 0.2] : [0];
      for (const a of angles) {
        ctx.save();
        ctx.translate(nockX - pull, 0);
        ctx.rotate(a);
        const arrowLen = 28 * s + pull * 0.65;

        // Тёмный контур и светлое контрастное древко стрелы
        ctx.strokeStyle = '#111418';
        ctx.lineWidth = 3.2 * s;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(arrowLen, 0);
        ctx.stroke();

        ctx.strokeStyle = '#D9B98C';
        ctx.lineWidth = 1.7 * s;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(arrowLen, 0);
        ctx.stroke();

        // Яркое светло-зелёное/белое оперение
        ctx.fillStyle = '#86EFAC';
        ctx.strokeStyle = '#111418';
        ctx.lineWidth = 0.9;
        for (const fSide of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(1.0 * s, 0);
          ctx.lineTo(-1.2 * s, fSide * 3.1 * s);
          ctx.lineTo(5.6 * s, fSide * 2.1 * s);
          ctx.lineTo(6.8 * s, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.strokeStyle = '#F0FDF4';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(1.2 * s, -1.6 * s);
        ctx.lineTo(5.2 * s, -1.1 * s);
        ctx.moveTo(1.2 * s, 1.6 * s);
        ctx.lineTo(5.2 * s, 1.1 * s);
        ctx.stroke();

        // Острый стальной наконечник с бликом
        if (pullRatio > 0.72) {
          ctx.fillStyle = 'rgba(134, 239, 172, 0.34)';
          ctx.beginPath();
          ctx.arc(arrowLen + 2.5 * s, 0, 6.2 * s, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = pullRatio > 0.72 ? '#F0FDF4' : '#E2EBF2';
        ctx.strokeStyle = '#111418';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(arrowLen + 7.5 * s, 0);
        ctx.lineTo(arrowLen - 1.5 * s, -3.2 * s);
        ctx.lineTo(arrowLen + 0.6 * s, 0);
        ctx.lineTo(arrowLen - 1.5 * s, 3.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawArcherModel(ctx, e, opts) {
    const { bodyScale, bob, dur, gameTime } = opts;
    const hurt = e.hurtFlash > 0;
    const isDodge = e.state === 'dodge';
    const isAim = e.state === 'windup';
    const isVolley = e.attackType === 'volley';

    ctx.save();
    if (isDodge) ctx.globalAlpha *= 0.56;

    const stepSway = Math.sin(e.stepPhase);
    const aimK = isAim ? clamp(e.stateTimer / dur, 0, 1) : 0;
    const recoilK = e.state === 'recovery' ? 1 - clamp(e.stateTimer / dur, 0, 1) : 0;

    let bodyTilt = stepSway * 0.05;
    let bodyShiftX = 0;
    if (isAim) {
      bodyTilt = -0.14 * aimK;
      bodyShiftX = -1.8 * aimK * bodyScale;
    } else if (e.state === 'active' || e.state === 'recovery') {
      bodyTilt = 0.08 * recoilK;
      bodyShiftX = -1.2 * recoilK * bodyScale;
    } else if (e.state === 'stagger') {
      bodyTilt = Math.sin(gameTime * 28) * 0.14;
    }

    // 1. Тёмно-зелёный плащ охотника (#1E2D24) и колчан со стрелами за спиной
    ctx.save();
    ctx.translate(bodyShiftX, bob * 0.45);
    ctx.rotate(bodyTilt);
    const sway = Math.sin(e.stepPhase * 0.9 + gameTime * 2.5) * 2.2;
    const cloakLen = 17.5 * bodyScale;
    const cloakW = 15.2 * bodyScale;
    const cG = ctx.createLinearGradient(-cloakLen - 5, 0, 2, 0);
    cG.addColorStop(0, hurt ? '#78a888' : '#111A15');
    cG.addColorStop(0.55, hurt ? '#94c4a4' : '#1E2D24');
    cG.addColorStop(1, '#2B4033');
    ctx.fillStyle = cG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(-1.2 * bodyScale, -cloakW * 0.8);
    ctx.quadraticCurveTo(-cloakLen * 0.75, -cloakW * 1.05, -cloakLen - 2.5, -cloakW * 0.52 + sway * 0.55);
    ctx.quadraticCurveTo(-cloakLen - 6.5, sway * 0.85, -cloakLen - 2.5, cloakW * 0.52 + sway * 0.55);
    ctx.quadraticCurveTo(-cloakLen * 0.75, cloakW * 1.05, -1.2 * bodyScale, cloakW * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Кожаный колчан с оперением стрел за спиной
    ctx.save();
    ctx.translate(-9.5 * bodyScale, -6.5 * bodyScale);
    ctx.rotate(-0.48);
    ctx.fillStyle = hurt ? '#b89a84' : '#3A3530';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.45;
    ctx.fillRect(-5.5 * bodyScale, -3.6 * bodyScale, 11.5 * bodyScale, 7.2 * bodyScale);
    ctx.strokeRect(-5.5 * bodyScale, -3.6 * bodyScale, 11.5 * bodyScale, 7.2 * bodyScale);
    // Оперение стрел
    for (const fy of [-2.0, 0, 2.0]) {
      ctx.fillStyle = fy === 0 ? '#E5DFD0' : '#78C48B';
      ctx.fillRect(-8.2 * bodyScale, (fy - 0.8) * bodyScale, 3.2 * bodyScale, 1.6 * bodyScale);
    }
    ctx.restore();
    ctx.restore();

    // 2. Составной рекурсивный охотничий лук + правая рука на тетиве
    ctx.save();
    let bowX = 12.0 * bodyScale + bodyShiftX * 0.5;
    let bowY = (isAim ? 0 : -1.5) * bodyScale;
    let bowAng = stepSway * 0.06;
    const pull = isAim ? aimK * 11 * bodyScale : 0;

    if (isDodge) {
      // При перекате лук прижимается к боку
      bowX = 5.5 * bodyScale;
      bowY = -12.5 * bodyScale;
      bowAng = -1.05;
    } else if (e.blocking) {
      bowX = 13.5 * bodyScale;
      bowY = 0;
      bowAng = 0.16;
    }

    ctx.translate(bowX, bowY + bob * 0.35);
    ctx.rotate(bowAng);
    drawArcherBow(ctx, bodyScale, hurt, pull, isAim, isVolley);

    // Правая рука натягивает тетиву при прицеливании
    if (isAim && !isDodge) {
      ctx.fillStyle = '#3A3530';
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(3.5 * bodyScale - pull, 1.5 * bodyScale, 2.8 * bodyScale, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 3. Тело Лучника Тени: угольный торс #191B1F, кожаные наплечники #3A3530, капюшон #1E2D24
    ctx.save();
    const breath = 1 + Math.sin(gameTime * 3.9) * 0.017;
    ctx.translate(bodyShiftX, bob * 0.5);
    ctx.rotate(bodyTilt);
    ctx.scale(breath, 2 - breath);

    // Торс (#191B1F)
    const torsoRX = 11.4 * bodyScale;
    const torsoRY = 15.0 * bodyScale;
    const tG = ctx.createRadialGradient(3 * bodyScale, -2 * bodyScale, 1.4, 0, 0, torsoRY);
    tG.addColorStop(0, hurt ? '#a8c8b4' : '#2C3037');
    tG.addColorStop(0.55, hurt ? '#7ea68e' : '#191B1F');
    tG.addColorStop(1, '#0F1114');
    ctx.fillStyle = tG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0.4 * bodyScale, 0, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Плечевая накидка плаща (#1E2D24) поверх торса
    ctx.fillStyle = hurt ? '#8bb89a' : '#1E2D24';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-8.2 * bodyScale, -11.2 * bodyScale);
    ctx.quadraticCurveTo(2.0 * bodyScale, -13.8 * bodyScale, 5.2 * bodyScale, -8.2 * bodyScale);
    ctx.quadraticCurveTo(6.8 * bodyScale, 0, 5.2 * bodyScale, 8.2 * bodyScale);
    ctx.quadraticCurveTo(2.0 * bodyScale, 13.8 * bodyScale, -8.2 * bodyScale, 11.2 * bodyScale);
    ctx.quadraticCurveTo(-10.8 * bodyScale, 0, -8.2 * bodyScale, -11.2 * bodyScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Кожаные наплечники (#3A3530) с тёмной окантовкой и ремнями
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0.6 * bodyScale, side * 11.8 * bodyScale);
      const pG = ctx.createRadialGradient(1.2 * bodyScale, -side * 1.0 * bodyScale, 0.8, 0, 0, 6.8 * bodyScale);
      pG.addColorStop(0, hurt ? '#d2c2b4' : '#524B44');
      pG.addColorStop(0.6, hurt ? '#a49486' : '#3A3530');
      pG.addColorStop(1, '#1F1C1A');
      ctx.fillStyle = pG;
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.6 * bodyScale, 4.9 * bodyScale, side * 0.24, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Ремешок-перетяжка и заклёпка
      ctx.strokeStyle = '#191B1F';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0.8 * bodyScale, -3.2 * bodyScale);
      ctx.lineTo(1.8 * bodyScale, 3.2 * bodyScale);
      ctx.stroke();
      ctx.fillStyle = '#9EA89F';
      ctx.beginPath();
      ctx.arc(1.3 * bodyScale, 0, 1.15 * bodyScale, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Заострённый тёмно-зелёный капюшон (#1E2D24)
    const headR = 8.6 * bodyScale;
    const hoodG = ctx.createRadialGradient(2.0 * bodyScale, -1.8 * bodyScale, 1.2, -1.0 * bodyScale, 0, headR * 1.55);
    hoodG.addColorStop(0, hurt ? '#a6d4b6' : '#2F4739');
    hoodG.addColorStop(0.55, hurt ? '#7eb090' : '#1E2D24');
    hoodG.addColorStop(1, '#101914');
    ctx.fillStyle = hoodG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-headR * 1.55, 0);
    ctx.quadraticCurveTo(-headR * 0.34, -headR * 1.16, headR * 0.94, -headR * 0.8);
    ctx.quadraticCurveTo(headR * 1.32, 0, headR * 0.94, headR * 0.8);
    ctx.quadraticCurveTo(-headR * 0.34, headR * 1.16, -headR * 1.55, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Складки капюшона и кожаная кайма
    ctx.strokeStyle = 'rgba(13, 17, 23, 0.52)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-headR * 1.25, 0);
    ctx.lineTo(headR * 0.25, 0);
    ctx.stroke();

    ctx.strokeStyle = '#3A3530';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(2.2 * bodyScale, 0, headR * 0.78, -1.04, 1.04);
    ctx.stroke();

    // Тень лица и прищуренные изумрудно-янтарные глаза охотника
    ctx.fillStyle = '#0B0E0D';
    ctx.beginPath();
    ctx.ellipse(headR * 0.72, 0, headR * 0.36, headR * 0.52, 0, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.fillStyle = 'rgba(123, 216, 143, 0.32)';
    ctx.beginPath();
    ctx.arc(7.6 * bodyScale, -1.8 * bodyScale, 2.7 * bodyScale, 0, TAU);
    ctx.arc(7.6 * bodyScale, 1.8 * bodyScale, 2.7 * bodyScale, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#A8F0B4';
    ctx.fillRect(6.8 * bodyScale, -2.5 * bodyScale, 1.6 * bodyScale, 1.4 * bodyScale);
    ctx.fillRect(6.8 * bodyScale, 1.1 * bodyScale, 1.6 * bodyScale, 1.4 * bodyScale);
    ctx.restore();

    ctx.restore();

    if (e.state === 'drinking') drawHeroBloodFlask(ctx, bodyScale);
    ctx.restore();
  }

  // =========================================================================
  // 5. САМУРАЙ ПЕПЛА (samurai) — кабуто #24292E, кувагата #D4AF37, бирюза #1E6B7B, мастерская катана
  // =========================================================================
  function drawSamuraiKatana(ctx, bodyScale, hurt, isUlt, isStance, chargeK, isBlock, isParry, gameTime) {
    ctx.save();
    const s = bodyScale;
    const bladeLen = (isUlt ? 132 : 62) * s;
    const bladeW = (isUlt ? 6.4 : 3.2) * s;
    const energized = isUlt || isStance || chargeK > 0.12;

    // 1. Золотое навершие-касира (#D4AF37)
    ctx.fillStyle = '#D4AF37';
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.25;
    ctx.fillRect(-16.2 * s, -2.5 * s, 2.8 * s, 5.0 * s);
    ctx.strokeRect(-16.2 * s, -2.5 * s, 2.8 * s, 5.0 * s);

    // 2. Рукоять цука с бирюзовой оплёткой (#1E6B7B) и тёмным ромбическим плетением
    ctx.fillStyle = isUlt ? '#38E8CA' : '#1E6B7B';
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.35;
    ctx.fillRect(-13.8 * s, -2.35 * s, 13.0 * s, 4.7 * s);
    ctx.strokeRect(-13.8 * s, -2.35 * s, 13.0 * s, 4.7 * s);

    // Тёмные ромбы плетения цукамаки
    ctx.fillStyle = '#11161B';
    for (let x = -12.0; x <= -2.6; x += 2.9) {
      ctx.beginPath();
      ctx.moveTo(x * s, 0);
      ctx.lineTo((x + 1.2) * s, -1.65 * s);
      ctx.lineTo((x + 2.4) * s, 0);
      ctx.lineTo((x + 1.2) * s, 1.65 * s);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Круглая/овальная золотая цуба (#D4AF37) и золотая муфта-хабаки
    const tsuG = ctx.createLinearGradient(-1.4 * s, -6.4 * s, 2.2 * s, 6.4 * s);
    tsuG.addColorStop(0, '#FFF2B2');
    tsuG.addColorStop(0.5, '#D4AF37');
    tsuG.addColorStop(1, '#7A5B14');
    ctx.fillStyle = tsuG;
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0.3 * s, 0, 2.2 * s, 6.2 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Хабаки у основания клинка
    ctx.fillStyle = '#D4AF37';
    ctx.fillRect(2.1 * s, -2.1 * s, 3.2 * s, 4.2 * s);
    ctx.strokeRect(2.1 * s, -2.1 * s, 3.2 * s, 4.2 * s);

    // 4. Изящно изогнутый стальной клинок катаны с волнистым хамоном и бегущим бликом
    const bx = 5.0 * s;
    const tipX = bladeLen + 10 * s;
    const kG = ctx.createLinearGradient(bx, -bladeW, bx, bladeW);
    if (hurt) {
      kG.addColorStop(0, '#ffffff');
      kG.addColorStop(1, '#e8fffb');
    } else if (isUlt) {
      kG.addColorStop(0, '#FFFFFF');
      kG.addColorStop(0.45, '#B8FFF2');
      kG.addColorStop(1, '#3EFCD8');
    } else {
      kG.addColorStop(0, '#F5FCFD');
      kG.addColorStop(0.46, energized ? '#C2FBF2' : '#D5E4E8');
      kG.addColorStop(0.54, '#6A7F8A');
      kG.addColorStop(1, '#3D4B54');
    }

    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, -bladeW * 0.56);
    ctx.quadraticCurveTo(bladeLen * 0.56, -bladeW * 1.52, tipX, -bladeW * 0.22);
    // Острая вершина киссаки
    ctx.lineTo(tipX - 5.2 * s, bladeW * 0.52);
    ctx.quadraticCurveTo(bladeLen * 0.56, bladeW * 0.92, bx, bladeW * 0.62);
    ctx.closePath();

    if (energized || isParry) {
      const glowW = (isUlt ? 11 : isParry ? 7 : isStance ? 6 : 7 * chargeK) * s;
      ctx.strokeStyle = isParry ? 'rgba(255, 240, 168, 0.26)' : 'rgba(62, 252, 216, 0.24)';
      ctx.lineWidth = glowW;
      ctx.stroke();
      ctx.strokeStyle = isParry ? 'rgba(255, 240, 168, 0.44)' : 'rgba(62, 252, 216, 0.42)';
      ctx.lineWidth = glowW * 0.48;
      ctx.stroke();
    }

    ctx.fillStyle = kG;
    ctx.strokeStyle = isUlt ? '#FFFFFF' : isParry ? '#FFF3B8' : '#111418';
    ctx.lineWidth = isUlt ? 1.8 : 1.45;
    ctx.fill();
    ctx.stroke();

    // Волнистая светлая кромка закалки (хамон) вдоль режущей грани
    ctx.strokeStyle = isUlt
      ? 'rgba(255, 255, 255, 0.96)'
      : isBlock
        ? 'rgba(255, 248, 210, 0.9)'
        : energized
          ? 'rgba(74, 255, 223, 0.92)'
          : 'rgba(225, 250, 252, 0.82)';
    ctx.lineWidth = isUlt ? 1.6 : 1.1;
    ctx.beginPath();
    const steps = isUlt ? 14 : 9;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const hx = lerp(bx + 2 * s, tipX - 3 * s, f);
      const curveY = -Math.sin(f * PI) * bladeW * 0.72 - bladeW * 0.16;
      const wave = (i % 2 === 0 ? -0.32 : 0.32) * bladeW;
      if (i === 0) ctx.moveTo(hx, curveY + wave);
      else ctx.lineTo(hx, curveY + wave);
    }
    ctx.stroke();

    // Бегущий стально-бирюзовый блик вдоль клинка
    const shimmerPhase = ((gameTime || 0) * 1.35) % 1;
    const shF = 0.12 + shimmerPhase * 0.76;
    const shX1 = lerp(bx + 2 * s, tipX - 6 * s, shF);
    const shX2 = lerp(bx + 2 * s, tipX - 4 * s, Math.min(0.95, shF + 0.16));
    const shY1 = -Math.sin(shF * PI) * bladeW * 0.85 - bladeW * 0.2;
    const shY2 = -Math.sin(Math.min(0.95, shF + 0.16) * PI) * bladeW * 0.85 - bladeW * 0.2;
    ctx.strokeStyle = energized ? 'rgba(138, 255, 236, 0.92)' : 'rgba(210, 252, 250, 0.78)';
    ctx.lineWidth = isUlt ? 2.4 : 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shX1, shY1);
    ctx.lineTo(shX2, shY2);
    ctx.stroke();

    ctx.restore();
  }

  function drawSamuraiModel(ctx, e, opts) {
    const { bodyScale, bob, swordAngle, dur, gameTime } = opts;
    const hurt = e.hurtFlash > 0;
    const isDodge = e.state === 'dodge';
    const isUlt = !!e.samuraiUltActive;
    const isStance = (e.samuraiStanceTimer || 0) > 0;
    const isCharging = e.state === 'charging';
    const chargeK = isCharging ? clamp(((e.chargeTimer || 0) - 0.14) / 0.72, 0, 1) : 0;
    const isIaido = (isStance || isCharging) && e.state !== 'windup' && e.state !== 'active' && !e.blocking;
    const isAttack = e.state === 'windup' || e.state === 'active' || e.state === 'recovery';
    const isParry = e.blocking && gameTime - (e.blockStartTime || 0) <= 0.21;

    ctx.save();
    if (isDodge) ctx.globalAlpha *= 0.56;

    const stepSway = Math.sin(e.stepPhase);
    let bodyTilt = stepSway * 0.04;
    let bodyShiftX = 0;

    if (isIaido) {
      // Низкая собранная стойка иайдо
      bodyTilt = -0.22;
      bodyShiftX = -2.2 * bodyScale;
    } else if (e.state === 'windup') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = 0.26 * t * e.swingDir;
      bodyShiftX = -2.5 * t * bodyScale;
    } else if (e.state === 'active') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(0.26, -0.3, t) * e.swingDir;
      bodyShiftX = 4.4 * (1 - t * 0.35) * bodyScale;
    } else if (e.state === 'recovery') {
      const t = clamp(e.stateTimer / dur, 0, 1);
      bodyTilt = lerp(-0.3, 0, t) * e.swingDir;
    } else if (e.state === 'stagger') {
      bodyTilt = Math.sin(gameTime * 28) * 0.14;
      bodyShiftX = -2.5 * bodyScale;
    }

    // Мягкое бирюзовое свечение вокруг стойки иайдо / зарядки
    if (isIaido) {
      const pulse = 0.65 + 0.35 * Math.sin(gameTime * 9);
      const ig = ctx.createRadialGradient(0, 0, 4, 0, 0, 26 * bodyScale);
      ig.addColorStop(0, `rgba(74, 255, 223, ${0.24 * pulse})`);
      ig.addColorStop(0.6, `rgba(30, 107, 123, ${0.16 * pulse})`);
      ig.addColorStop(1, 'rgba(30, 107, 123, 0)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * bodyScale, 0, TAU);
      ctx.fill();
    }

    // 1. Ножны катаны (сая) на левом поясе и тёмно-стальной хаори/плащ
    ctx.save();
    ctx.translate(bodyShiftX, bob * 0.4);
    ctx.rotate(bodyTilt);
    const sway = Math.sin(e.stepPhase * 0.85 + gameTime * 2.2) * 1.8;

    // Короткий боевой плащ-накидка #24292E с бирюзовой каймой #1E6B7B
    ctx.fillStyle = hurt ? '#88a8b4' : '#1E2328';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-2.0 * bodyScale, -14.0 * bodyScale);
    ctx.quadraticCurveTo(-14.5 * bodyScale, -15.5 * bodyScale, -17.0 * bodyScale, -9.0 * bodyScale + sway * 0.5);
    ctx.quadraticCurveTo(-19.5 * bodyScale, sway * 0.7, -17.0 * bodyScale, 9.0 * bodyScale + sway * 0.5);
    ctx.quadraticCurveTo(-14.5 * bodyScale, 15.5 * bodyScale, -2.0 * bodyScale, 14.0 * bodyScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#1E6B7B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14.2 * bodyScale, -10.5 * bodyScale + sway * 0.4);
    ctx.quadraticCurveTo(-17.2 * bodyScale, sway * 0.65, -14.2 * bodyScale, 10.5 * bodyScale + sway * 0.4);
    ctx.stroke();

    // Ножны катаны на поясе (слева-сзади)
    ctx.save();
    ctx.translate(-3.5 * bodyScale, -14.5 * bodyScale);
    ctx.rotate(-2.45);
    ctx.fillStyle = '#14171A';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-4 * bodyScale, -2.0 * bodyScale, 32 * bodyScale, 4.0 * bodyScale);
    ctx.strokeRect(-4 * bodyScale, -2.0 * bodyScale, 32 * bodyScale, 4.0 * bodyScale);
    // Золотые оковки ножен и бирюзовый шнур сагэо
    ctx.fillStyle = '#D4AF37';
    ctx.fillRect(-4 * bodyScale, -2.2 * bodyScale, 3.2 * bodyScale, 4.4 * bodyScale);
    ctx.fillRect(25 * bodyScale, -2.2 * bodyScale, 3.0 * bodyScale, 4.4 * bodyScale);
    ctx.fillStyle = '#1E6B7B';
    ctx.fillRect(6 * bodyScale, -2.2 * bodyScale, 4.5 * bodyScale, 4.4 * bodyScale);
    ctx.restore();
    ctx.restore();

    // 2. Мастерская катана Самурая Пепла
    ctx.save();
    let kX = 9.5 * bodyScale + bodyShiftX * 0.55;
    let kY = 10.5 * bodyScale;
    let kAng = 0.52 * e.swingDir + stepSway * 0.06;
    // Выгнутая режущая кромка с хамоном (в локальном -Y при bladeFlip=1) всегда идёт вперёд по ходу взмаха
    let bladeFlip = e.swingDir >= 0 ? 1 : -1;

    if (e.blocking) {
      // Вертикальный/диагональный блок клинком перед собой со стальным бликом (лезвием наружу к врагу)
      kX = 14.5 * bodyScale;
      kY = 18.0 * bodyScale;
      kAng = -1.42;
      bladeFlip = -1;
    } else if (isIaido) {
      // Стойка иайдо — рукоять у левого пояса, клинок отведён назад; при ударе swingDir сменит знак, поэтому заранее ориентируем лезвие по будущему взмаху
      kX = 4.0 * bodyScale;
      kY = -11.5 * bodyScale;
      kAng = (0.95 + chargeK * 0.75) * (e.swingDir >= 0 ? -1 : 1);
      bladeFlip = e.swingDir >= 0 ? -1 : 1;
    } else if (isDodge) {
      kX = 5.0 * bodyScale;
      kY = 12.5 * bodyScale;
      kAng = 1.45;
      bladeFlip = 1;
    } else if (isAttack) {
      kAng = swordAngle;
      const fwd = e.state === 'active' ? 6.5 : e.state === 'windup' ? -2.5 : 1.0;
      kX = (10.0 + fwd) * bodyScale;
      kY = (e.state === 'active' ? 5.0 : 10.0) * bodyScale * (e.swingDir >= 0 ? 1 : -0.6);
      // При swingDir >= 0 взмах идёт от +1.65 к -1.45 (в сторону -Y → bladeFlip = 1); при swingDir < 0 — от -1.65 к +1.45 (в сторону +Y → bladeFlip = -1)
      bladeFlip = e.swingDir >= 0 ? 1 : -1;
    } else if (e.state === 'stagger') {
      kAng = 1.8 * e.swingDir;
    }

    ctx.translate(kX, kY + bob * 0.35);
    ctx.rotate(kAng);
    ctx.scale(1, bladeFlip);
    drawSamuraiKatana(ctx, bodyScale, hurt, isUlt, isStance, chargeK, e.blocking, isParry, gameTime);

    // Стальной блик на клинке при блоке/парировании
    if (e.blocking) {
      ctx.save();
      ctx.strokeStyle = isParry ? 'rgba(255, 246, 178, 0.95)' : 'rgba(220, 248, 255, 0.72)';
      ctx.lineWidth = isParry ? 3.0 : 1.8;
      ctx.beginPath();
      ctx.moveTo(18 * bodyScale, -6 * bodyScale);
      ctx.lineTo(30 * bodyScale, 6 * bodyScale);
      ctx.moveTo(30 * bodyScale, -6 * bodyScale);
      ctx.lineTo(18 * bodyScale, 6 * bodyScale);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 3. Доспех самурая: кираса #24292E, содэ с бирюзовой шнуровкой #1E6B7B и золотом #D4AF37, шлем кабуто
    ctx.save();
    const breath = 1 + Math.sin(gameTime * 3.6) * 0.015;
    ctx.translate(bodyShiftX, bob * 0.5);
    ctx.rotate(bodyTilt);
    ctx.scale(breath, 2 - breath);

    // Ламеллярная кираса до (#24292E / #5A5D64)
    const torsoRX = 12.4 * bodyScale;
    const torsoRY = 16.0 * bodyScale;
    const doG = ctx.createRadialGradient(3 * bodyScale, -2 * bodyScale, 1.4, 0, 0, torsoRY);
    doG.addColorStop(0, hurt ? '#c8f0f4' : '#464E56');
    doG.addColorStop(0.55, hurt ? '#8ec4cc' : '#24292E');
    doG.addColorStop(1, '#14171A');
    ctx.fillStyle = doG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0.4 * bodyScale, 0, torsoRX, torsoRY, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Бирюзовая шнуровка одоси на груди (#1E6B7B) и золотой кант (#D4AF37)
    ctx.strokeStyle = '#1E6B7B';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.arc(0.5 * bodyScale, 0, 9.6 * bodyScale, -1.12, 1.12);
    ctx.stroke();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0.5 * bodyScale, 0, 11.4 * bodyScale, -0.92, 0.92);
    ctx.stroke();

    // Прямоугольные пластинчатые наплечники содэ с бирюзовой шнуровкой и золотой каймой
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0.5 * bodyScale, side * 12.8 * bodyScale);
      ctx.rotate(side * 0.14);
      const sw = 11.6 * bodyScale;
      const sh = 10.2 * bodyScale;
      ctx.fillStyle = hurt ? '#a8dde4' : '#24292E';
      ctx.strokeStyle = '#0D1117';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);
      ctx.strokeRect(-sw * 0.5, -sh * 0.5, sw, sh);

      // Горизонтальные пластины с бирюзовой шнуровкой
      ctx.strokeStyle = '#1E6B7B';
      ctx.lineWidth = 1.35;
      for (const lx of [-2.8, 0.2, 3.2]) {
        ctx.beginPath();
        ctx.moveTo(lx * bodyScale, -sh * 0.42);
        ctx.lineTo(lx * bodyScale, sh * 0.42);
        ctx.stroke();
      }
      // Золотая окантовка внешнего края содэ
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-sw * 0.46, -sh * 0.46, sw * 0.92, sh * 0.92);
      ctx.restore();
    }

    // Тёмно-угольный шлем кабуто (#24292E) с назатыльником сикоро и золотыми рогами-кувагата (#D4AF37)
    const headR = 9.0 * bodyScale;
    // Задний пластинчатый назатыльник (сикоро)
    ctx.fillStyle = hurt ? '#94c4cc' : '#1E2328';
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0.5 * bodyScale, 0, headR * 1.18, 1.85, TAU - 1.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Купол кабуто
    const kabG = ctx.createRadialGradient(3.2 * bodyScale, -2.0 * bodyScale, 1.2, 1.6 * bodyScale, 0, headR * 1.05);
    kabG.addColorStop(0, hurt ? '#ffffff' : '#5A5D64');
    kabG.addColorStop(0.52, hurt ? '#b8d8dc' : '#24292E');
    kabG.addColorStop(1, '#121518');
    ctx.fillStyle = kabG;
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(1.8 * bodyScale, 0, headR, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Золотые рога-кувагата (#D4AF37) на лбу кабуто
    ctx.save();
    ctx.strokeStyle = '#0D1117';
    ctx.lineWidth = 4.4 * bodyScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6.2 * bodyScale, -10.8 * bodyScale);
    ctx.quadraticCurveTo(13.2 * bodyScale, 0, 6.2 * bodyScale, 10.8 * bodyScale);
    ctx.stroke();

    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2.4 * bodyScale;
    ctx.beginPath();
    ctx.moveTo(6.2 * bodyScale, -10.8 * bodyScale);
    ctx.quadraticCurveTo(13.2 * bodyScale, 0, 6.2 * bodyScale, 10.8 * bodyScale);
    ctx.stroke();

    // Центральный золотой герб-маэдатэ
    ctx.fillStyle = '#F5DF8A';
    ctx.beginPath();
    ctx.arc(9.8 * bodyScale, 0, 1.8 * bodyScale, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Тёмная маска мэмпо и бирюзовый блеск глаз
    ctx.fillStyle = '#0B0E11';
    ctx.fillRect(6.5 * bodyScale, -4.0 * bodyScale, 2.8 * bodyScale, 8.0 * bodyScale);
    ctx.save();
    ctx.fillStyle = isIaido || isUlt ? 'rgba(62, 252, 216, 0.36)' : 'rgba(62, 252, 216, 0.26)';
    const samEyeR = (isIaido || isUlt ? 3.4 : 2.5) * bodyScale;
    ctx.beginPath();
    ctx.arc(8.0 * bodyScale, -1.65 * bodyScale, samEyeR, 0, TAU);
    ctx.arc(8.0 * bodyScale, 1.65 * bodyScale, samEyeR, 0, TAU);
    ctx.fill();
    ctx.fillStyle = isIaido || isUlt ? '#74FFEA' : '#35C6D4';
    ctx.fillRect(7.2 * bodyScale, -2.5 * bodyScale, 1.5 * bodyScale, 1.7 * bodyScale);
    ctx.fillRect(7.2 * bodyScale, 0.8 * bodyScale, 1.5 * bodyScale, 1.7 * bodyScale);
    ctx.restore();

    ctx.restore();

    if (e.state === 'drinking') drawHeroBloodFlask(ctx, bodyScale);
    ctx.restore();
  }

  // Детализированная отрисовка всех видов оружия (вид сверху)
  function drawDetailedWeapon(ctx, e, opts) {
    const {
      isP,
      pCol,
      eCol,
      weaponKind,
      isBoss,
      isColossus,
      cStage,
      isRedDemon,
      bodyScale,
      swordAngle,
      swordOffset,
      dur,
      gameTime
    } = opts;

    const hurt = e.hurtFlash > 0;

    if (weaponKind === 'bow') {
      const drawPull = e.state === 'windup' ? clamp(e.stateTimer / dur, 0, 1) * 10 : 0;
      ctx.save();
      ctx.translate(12 * bodyScale, 0);
      // Рекурсивная дуга лука (тёмная основа + дерево + золотые концы)
      ctx.strokeStyle = '#291a10';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-5, 0, 19 * bodyScale, -1.08, 1.08);
      ctx.stroke();

      ctx.strokeStyle = '#9c734b';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(-5, 0, 19 * bodyScale, -1.04, 1.04);
      ctx.stroke();

      ctx.strokeStyle = '#d4b472';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(-5, 0, 19 * bodyScale, -1.08, -0.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-5, 0, 19 * bodyScale, 0.88, 1.08);
      ctx.stroke();

      // Тетива
      const tipX = -5 + 19 * bodyScale * Math.cos(1.05);
      const tipY = 19 * bodyScale * Math.sin(1.05);
      ctx.strokeStyle = '#e8dfd0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tipX, -tipY);
      ctx.lineTo(tipX - drawPull, 0);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Натянутая стрела со светящимся наконечником
      if (e.state === 'windup') {
        const pullRatio = drawPull / 10;
        ctx.strokeStyle = '#a68256';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tipX - drawPull, 0);
        ctx.lineTo(25 * bodyScale - drawPull * 0.35, 0);
        ctx.stroke();

        ctx.fillStyle = pullRatio > 0.7 ? '#fff3c4' : '#e6eef5';
        ctx.beginPath();
        ctx.moveTo(31 * bodyScale - drawPull * 0.35, 0);
        ctx.lineTo(23 * bodyScale - drawPull * 0.35, -3.4);
        ctx.lineTo(23 * bodyScale - drawPull * 0.35, 3.4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (weaponKind === 'golem_fists') {
      const punchOff =
        e.state === 'windup'
          ? -15 * clamp(e.stateTimer / dur, 0, 1)
          : e.state === 'active'
            ? 30
            : 0;
      for (const side of [-1, 1]) {
        ctx.save();
        // Костяное предплечье с тенью
        ctx.strokeStyle = '#2d2334';
        ctx.lineWidth = 15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(4, side * 34);
        ctx.lineTo(34 + punchOff, side * 42);
        ctx.stroke();

        ctx.strokeStyle = hurt ? '#ffffff' : '#d8d0c0';
        ctx.lineWidth = 10.5;
        ctx.beginPath();
        ctx.moveTo(4, side * 34);
        ctx.lineTo(34 + punchOff, side * 42);
        ctx.stroke();

        // Массивный шипастый костяной кулак
        fillShadedCircle(
          ctx,
          39 + punchOff,
          side * 42,
          17.5,
          hurt ? '#ffffff' : '#e4ddd0',
          '#faf7ef',
          '#6e645c'
        );
        ctx.strokeStyle = '#2e203b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(39 + punchOff, side * 42, 17.5, 0, TAU);
        ctx.stroke();

        // Фиолетовые трещины-руны на кулаке и костяные шипы
        ctx.strokeStyle = 'rgba(186, 92, 255, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(31 + punchOff, side * 42 - 5);
        ctx.lineTo(42 + punchOff, side * 42);
        ctx.lineTo(35 + punchOff, side * 42 + 6);
        ctx.stroke();

        ctx.fillStyle = '#f6f2e8';
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(57 + punchOff, side * 42 + k * 7);
          ctx.lineTo(47 + punchOff, side * 42 + k * 7 - 3);
          ctx.lineTo(47 + punchOff, side * 42 + k * 7 + 3);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      return;
    }

    if (weaponKind === 'staff') {
      ctx.save();
      if (isP) {
        // Витой рунический посох Мага Огня с огненной сферой (по концепт-арту)
        const isCast = e.state === 'windup' || e.state === 'active';
        const castK =
          e.state === 'windup'
            ? clamp(e.stateTimer / Math.max(0.01, dur), 0, 1)
            : e.state === 'active'
              ? 1
              : 0;
        const staffRot =
          e.state === 'windup'
            ? lerp(0.42, 0.04, castK)
            : e.state === 'active'
              ? -0.06
              : 0.42;
        ctx.rotate(staffRot);
        ctx.translate(0, 6 * bodyScale);

        // Изогнутое витое древко с контрастным dark-fantasy лайн-артом (#111418)
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-13 * bodyScale, 1.3 * bodyScale);
        ctx.bezierCurveTo(
          4 * bodyScale,
          -2.6 * bodyScale,
          18 * bodyScale,
          2.8 * bodyScale,
          38 * bodyScale,
          0
        );
        ctx.strokeStyle = '#111418';
        ctx.lineWidth = 6.8 * bodyScale;
        ctx.stroke();

        const staffG = ctx.createLinearGradient(-13 * bodyScale, -3 * bodyScale, 38 * bodyScale, 3 * bodyScale);
        staffG.addColorStop(0, hurt ? '#ffffff' : '#2C1D16');
        staffG.addColorStop(0.5, hurt ? '#ffffff' : '#4E3528');
        staffG.addColorStop(1, hurt ? '#ffffff' : '#3A261D');
        ctx.strokeStyle = staffG;
        ctx.lineWidth = 4.1 * bodyScale;
        ctx.stroke();

        // Светлая витая древесная и руническая жила по древку
        ctx.strokeStyle = hurt ? '#ffffff' : '#8A634B';
        ctx.lineWidth = 1.35 * bodyScale;
        ctx.beginPath();
        ctx.moveTo(-10 * bodyScale, 0.35 * bodyScale);
        ctx.bezierCurveTo(
          4 * bodyScale,
          -2.4 * bodyScale,
          18 * bodyScale,
          2.1 * bodyScale,
          36 * bodyScale,
          -0.6 * bodyScale
        );
        ctx.stroke();

        // Бронзовое навершие на тыльном конце посоха
        ctx.fillStyle = '#D49E2A';
        ctx.strokeStyle = '#111418';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(-13.5 * bodyScale, 1.3 * bodyScale, 2.6 * bodyScale, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Рельефные золотые рунические кольца на древке с бликом
        for (const rx of [6, 20, 32]) {
          const rg = ctx.createLinearGradient(rx * bodyScale, -3.2 * bodyScale, rx * bodyScale, 3.2 * bodyScale);
          rg.addColorStop(0, '#FFF2B2');
          rg.addColorStop(0.45, '#E5A823');
          rg.addColorStop(1, '#7D5410');
          ctx.fillStyle = rg;
          ctx.strokeStyle = '#111418';
          ctx.lineWidth = 1.15;
          ctx.fillRect(rx * bodyScale - 1.9 * bodyScale, -3.2 * bodyScale, 3.8 * bodyScale, 6.4 * bodyScale);
          ctx.strokeRect(rx * bodyScale - 1.9 * bodyScale, -3.2 * bodyScale, 3.8 * bodyScale, 6.4 * bodyScale);
        }

        // Резная бронзово-золотая корона-оголовье (точка сферы строго orbX = 46.5 * bodyScale!)
        const orbX = 46.5 * bodyScale;
        ctx.strokeStyle = '#111418';
        ctx.lineWidth = 4.8 * bodyScale;
        ctx.beginPath();
        ctx.moveTo(35 * bodyScale, 0);
        ctx.quadraticCurveTo(42 * bodyScale, -9.2 * bodyScale, 52 * bodyScale, -5.6 * bodyScale);
        ctx.moveTo(35 * bodyScale, 0);
        ctx.quadraticCurveTo(42 * bodyScale, 9.2 * bodyScale, 52 * bodyScale, 5.6 * bodyScale);
        ctx.moveTo(37 * bodyScale, 0);
        ctx.quadraticCurveTo(43 * bodyScale, -4.6 * bodyScale, 49.5 * bodyScale, -3.4 * bodyScale);
        ctx.moveTo(37 * bodyScale, 0);
        ctx.quadraticCurveTo(43 * bodyScale, 4.6 * bodyScale, 49.5 * bodyScale, 3.4 * bodyScale);
        ctx.stroke();

        ctx.strokeStyle = hurt ? '#ffffff' : '#E8AE2B';
        ctx.lineWidth = 2.4 * bodyScale;
        ctx.beginPath();
        ctx.moveTo(35 * bodyScale, 0);
        ctx.quadraticCurveTo(42 * bodyScale, -9.2 * bodyScale, 52 * bodyScale, -5.6 * bodyScale);
        ctx.moveTo(35 * bodyScale, 0);
        ctx.quadraticCurveTo(42 * bodyScale, 9.2 * bodyScale, 52 * bodyScale, 5.6 * bodyScale);
        ctx.stroke();

        ctx.strokeStyle = hurt ? '#ffffff' : '#FCE28B';
        ctx.lineWidth = 1.3 * bodyScale;
        ctx.beginPath();
        ctx.moveTo(37 * bodyScale, 0);
        ctx.quadraticCurveTo(43 * bodyScale, -4.6 * bodyScale, 49.5 * bodyScale, -3.4 * bodyScale);
        ctx.moveTo(37 * bodyScale, 0);
        ctx.quadraticCurveTo(43 * bodyScale, 4.6 * bodyScale, 49.5 * bodyScale, 3.4 * bodyScale);
        ctx.stroke();

        // Живое многослойное пламя-сфера на конце посоха
        const flicker = Math.sin(gameTime * 12) * 0.14 + Math.cos(gameTime * 19) * 0.08;
        const glow = isCast ? 0.88 + castK * 0.12 : 0.82 + flicker * 0.38;
        const auraR = (isCast ? 19 + castK * 5.5 : 14.5 + flicker * 2.2) * bodyScale;
        const og = ctx.createRadialGradient(orbX, 0, 1.5, orbX, 0, auraR);
        og.addColorStop(0, `rgba(255, 250, 214, ${clamp(glow, 0.55, 1)})`);
        og.addColorStop(0.36, `rgba(245, 178, 38, ${clamp(glow * 0.92, 0.45, 0.96)})`);
        og.addColorStop(0.68, `rgba(224, 86, 28, ${clamp(glow * 0.78, 0.35, 0.88)})`);
        og.addColorStop(1, 'rgba(158, 42, 27, 0)');
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(orbX, 0, auraR, 0, TAU);
        ctx.fill();

        // Языки пламени вокруг сферы
        const flameScale = (isCast ? 1.28 + castK * 0.26 : 1.04) * bodyScale;
        ctx.fillStyle = '#E6581E';
        ctx.strokeStyle = '#8F2114';
        ctx.lineWidth = 0.85;
        for (let k = 0; k < 4; k++) {
          const ang = (k - 1.5) * 0.48 + Math.sin(gameTime * 13 + k * 2.1) * 0.18;
          const len = (8.8 + (k === 1 || k === 2 ? 3.2 : 0) + Math.sin(gameTime * 16 + k) * 1.5) * flameScale;
          ctx.save();
          ctx.translate(orbX, 0);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(-2 * flameScale, -2.6 * flameScale);
          ctx.quadraticCurveTo(len * 0.55, -3.3 * flameScale, len, 0);
          ctx.quadraticCurveTo(len * 0.55, 3.3 * flameScale, -2 * flameScale, 2.6 * flameScale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Золотое и белое раскалённое ядро сферы с тёплым ободом
        ctx.fillStyle = '#F5B52B';
        ctx.beginPath();
        ctx.arc(orbX + 0.4 * bodyScale, 0, 5.0 * flameScale, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#FFF9DB';
        ctx.beginPath();
        ctx.arc(orbX + 1.0 * bodyScale, 0, 2.8 * flameScale, 0, TAU);
        ctx.fill();
      } else {
        ctx.rotate(e.state === 'windup' ? 0.08 : 0.44);
        ctx.fillStyle = '#473024';
        ctx.fillRect(-10, -2.4, 54, 4.8);
        ctx.fillStyle = '#d49a48';
        ctx.fillRect(36, -3.5, 4, 7);
        // Кованые зубцы вокруг кристалла
        ctx.strokeStyle = '#c88c3e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(46, 0, 7.5, -1.0, 1.0);
        ctx.stroke();
        const glow = e.state === 'windup' ? 0.65 + clamp(e.stateTimer / dur, 0, 1) * 0.35 : 0.7;
        const rad = e.state === 'windup' ? 14 : 10;
        const og = ctx.createRadialGradient(47, 0, 1, 47, 0, rad);
        og.addColorStop(0, `rgba(255, 250, 206, ${glow})`);
        og.addColorStop(0.45, `rgba(255, 108, 34, ${glow * 0.88})`);
        og.addColorStop(1, 'rgba(180, 24, 10, 0)');
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(47, 0, rad, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff6d4';
        ctx.beginPath();
        ctx.arc(47, 0, 3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (weaponKind === 'katana') {
      ctx.save();
      const isUlt = !!e.samuraiUltActive;
      const isCharging = e.state === 'charging';
      const chargeK = isCharging ? clamp(((e.chargeTimer || 0) - 0.14) / 0.72, 0, 1) : 0;
      const katAng = isCharging ? (0.85 + chargeK * 0.95) * e.swingDir : swordAngle;
      ctx.rotate(katAng);
      const bladeLen = isUlt ? 136 : 60;
      const bladeW = isUlt ? 6.8 : 3.1;

      // Рукоять цука с бирюзовой обмоткой и золотая цуба
      ctx.fillStyle = '#152024';
      ctx.fillRect(swordOffset - 13, -2.5, 13, 5);
      ctx.strokeStyle = '#45e6c8';
      ctx.lineWidth = 1.1;
      for (let x = swordOffset - 11; x < swordOffset - 1; x += 3.5) {
        ctx.beginPath();
        ctx.moveTo(x, -2.2);
        ctx.lineTo(x + 2, 2.2);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0bd6c';
      ctx.fillRect(swordOffset - 1, -7.2, 3.4, 14.4);

      const kG = ctx.createLinearGradient(swordOffset + 2, 0, swordOffset + bladeLen + 10, 0);
      kG.addColorStop(0, hurt ? '#ffffff' : isUlt ? '#74ffea' : '#9cb8b5');
      kG.addColorStop(0.6, hurt ? '#ffffff' : isUlt ? '#d2fff7' : chargeK > 0.55 ? '#c4fff4' : '#e6faf6');
      kG.addColorStop(1, '#ffffff');
      ctx.beginPath();
      ctx.moveTo(swordOffset + 2, -bladeW * 0.6);
      ctx.quadraticCurveTo(swordOffset + bladeLen * 0.55, -bladeW * 1.45, swordOffset + bladeLen + 11, -bladeW * 0.3);
      ctx.quadraticCurveTo(swordOffset + bladeLen * 0.55, bladeW * 0.95, swordOffset + 2, bladeW * 0.65);
      ctx.closePath();
      if (isUlt || chargeK > 0.2) {
        const gW = isUlt ? 11 : 6.5 * chargeK;
        ctx.strokeStyle = 'rgba(62, 252, 216, 0.24)';
        ctx.lineWidth = gW;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(62, 252, 216, 0.42)';
        ctx.lineWidth = gW * 0.48;
        ctx.stroke();
      }
      ctx.fillStyle = kG;
      ctx.fill();
      ctx.strokeStyle = isUlt ? '#ffffff' : 'rgba(74, 255, 223, 0.65)';
      ctx.lineWidth = isUlt ? 1.8 : 1;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (weaponKind === 'spear') {
      ctx.save();
      const thrust =
        e.state === 'windup'
          ? -11 * clamp(e.stateTimer / dur, 0, 1)
          : e.state === 'active'
            ? 25
            : e.state === 'recovery'
              ? 18 * (1 - clamp(e.stateTimer / dur, 0, 1))
              : 0;
      ctx.rotate(e.state === 'stagger' ? 1.4 : 0.12 * e.swingDir);
      // Древко с кольцами и алым вымпелом
      ctx.fillStyle = '#5c422c';
      ctx.fillRect(-16 + thrust, -2.3, 76, 4.6);
      ctx.fillStyle = '#c8a45c';
      ctx.fillRect(56 + thrust, -3.2, 4, 6.4);
      // Вымпел
      ctx.fillStyle = isP ? '#a6262a' : '#702026';
      ctx.beginPath();
      ctx.moveTo(56 + thrust, 2.5);
      ctx.lineTo(44 + thrust, 9 + Math.sin(gameTime * 9) * 2);
      ctx.lineTo(49 + thrust, 2.5);
      ctx.closePath();
      ctx.fill();
      // Крылатое лезвие
      const spG = ctx.createLinearGradient(59 + thrust, -5, 84 + thrust, 5);
      spG.addColorStop(0, hurt ? '#ffffff' : '#9ea5b0');
      spG.addColorStop(0.5, '#f2f6fa');
      spG.addColorStop(1, '#6f7782');
      ctx.fillStyle = spG;
      ctx.strokeStyle = '#1b1d22';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(59 + thrust, -5.2);
      ctx.lineTo(67 + thrust, -3);
      ctx.lineTo(84 + thrust, 0);
      ctx.lineTo(67 + thrust, 3);
      ctx.lineTo(59 + thrust, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (weaponKind === 'daggers') {
      for (const side of [-1, 1]) {
        ctx.save();
        const aOff = side === e.swingDir ? swordAngle : -0.45 * side;
        ctx.rotate(aOff);
        // Гарда
        ctx.fillStyle = '#8aa0c2';
        ctx.fillRect(7, side * 5 - 4.2, 2.5, 8.4);
        // Изогнутый стальной клинок кинжала
        const dgG = ctx.createLinearGradient(9, side * 5, 42, side * 5);
        dgG.addColorStop(0, hurt ? '#ffffff' : '#6f82a0');
        dgG.addColorStop(0.65, hurt ? '#ffffff' : eCol.blade);
        dgG.addColorStop(1, '#f0f8ff');
        ctx.fillStyle = dgG;
        ctx.strokeStyle = '#161b24';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(9, side * 5 - 2.2);
        ctx.lineTo(35, side * 5 - 1.1);
        ctx.lineTo(42, side * 5);
        ctx.lineTo(35, side * 5 + 1.1);
        ctx.lineTo(9, side * 5 + 2.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (weaponKind === 'axe') {
      ctx.save();
      ctx.rotate(swordAngle);
      // Древко с железным оковом
      ctx.fillStyle = '#472f22';
      ctx.fillRect(swordOffset - 11, -2.8, 60, 5.6);
      ctx.fillStyle = '#75685e';
      ctx.fillRect(swordOffset + 32, -3.5, 6, 7);
      // Двустороннее зазубренное лезвие
      const axG = ctx.createLinearGradient(swordOffset + 32, -16, swordOffset + 58, 16);
      axG.addColorStop(0, hurt ? '#ffffff' : '#5e636b');
      axG.addColorStop(0.65, hurt ? '#ffffff' : eCol.blade);
      axG.addColorStop(1, '#eef3f8');
      ctx.fillStyle = axG;
      ctx.strokeStyle = '#1b1414';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(swordOffset + 32, -2.5);
      ctx.quadraticCurveTo(swordOffset + 47, -19, swordOffset + 59, -11);
      ctx.lineTo(swordOffset + 56, 0);
      ctx.lineTo(swordOffset + 59, 11);
      ctx.quadraticCurveTo(swordOffset + 47, 19, swordOffset + 32, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Кровавый отблеск на кромке при ярости
      if (e.enraged) {
        ctx.strokeStyle = 'rgba(255, 86, 56, 0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Меч (обычные враги и Страж)
    const drawSword = (ang, mirrorY, offOverride) => {
      const sOff = offOverride !== undefined ? offOverride : swordOffset;
      ctx.save();
      if (mirrorY) ctx.translate(0, mirrorY);
      ctx.rotate(ang);
      const bladeLen = isP ? 48 : 54;
      const halfW = 2.9;

      const blG = ctx.createLinearGradient(sOff, -halfW, sOff, halfW);
      if (hurt) {
        blG.addColorStop(0, '#ffffff');
        blG.addColorStop(1, '#ffffff');
      } else {
        blG.addColorStop(0, '#6a7380');
        blG.addColorStop(0.48, '#f0f5fa');
        blG.addColorStop(0.52, '#a8b2bf');
        blG.addColorStop(1, '#555d69');
      }

      ctx.fillStyle = blG;
      ctx.beginPath();
      ctx.moveTo(sOff, -halfW);
      ctx.lineTo(sOff + bladeLen, -halfW * 0.56);
      ctx.lineTo(sOff + bladeLen + 8, 0);
      ctx.lineTo(sOff + bladeLen, halfW * 0.56);
      ctx.lineTo(sOff, halfW);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1a1e24';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Дол посередине клинка
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sOff + 4, 0);
      ctx.lineTo(sOff + bladeLen - 4, 0);
      ctx.stroke();

      // Гарда и рукоять с навершием
      ctx.fillStyle = isP ? pCol.guard : '#635140';
      ctx.fillRect(sOff - 2.5, -8.5, 4.2, 17);
      ctx.fillStyle = '#281f1a';
      ctx.fillRect(sOff - 11, -2.4, 8.5, 4.8);
      ctx.fillStyle = isP ? pCol.guard : '#7a6852';
      ctx.beginPath();
      ctx.arc(sOff - 11.5, 0, 2.6, 0, TAU);
      ctx.fill();
      ctx.restore();
    };

    drawSword(swordAngle, 0);
  }

  // Отрисовка павшего/мёртвого бойца
  function drawDeadBody(ctx, e, opts) {
    const { isP, pCol, eCol, isBoss } = opts;
    if (window.FallenPaladinRenderer && window.FallenPaladinRenderer.handles(e)) {
      window.FallenPaladinRenderer.drawDead(ctx, e, opts);
      return;
    }
    if (window.WaxiddRenderer && window.WaxiddRenderer.handles(e)) {
      window.WaxiddRenderer.drawDead(ctx, e, opts);
      return;
    }
    if (window.StylenismoRenderer && window.StylenismoRenderer.handles(e)) {
      window.StylenismoRenderer.drawDead(ctx, e, opts);
      return;
    }
    if ((isP || e.isGetoSpirit) && window.JjkRenderer && window.JjkRenderer.handles(e)) {
      window.JjkRenderer.drawDead(ctx, e, opts);
      return;
    }
    if (!isP && window.UndeadRenderer && window.UndeadRenderer.handles(e.archetype)) {
      window.UndeadRenderer.drawDead(ctx, e);
      return;
    }
    if (!isP && window.PaladinRenderer && window.PaladinRenderer.handles(e.archetype)) {
      window.PaladinRenderer.drawDead(ctx, e);
      return;
    }
    if (!isP && window.ColossusRenderer && window.ColossusRenderer.handles(e.archetype)) {
      window.ColossusRenderer.drawDead(ctx, e);
      return;
    }
    if (!isP && window.MobsRenderer && window.MobsRenderer.handles(e)) {
      window.MobsRenderer.drawDead(ctx, e);
      return;
    }
    ctx.rotate(e.angle + 0.6);
    const scale = isBoss ? 1.38 : 1.0;

    // Тёмная лужа под телом
    const bg = ctx.createRadialGradient(0, 2, 4, 0, 2, 26 * scale);
    bg.addColorStop(0, 'rgba(64, 10, 14, 0.62)');
    bg.addColorStop(0.65, 'rgba(22, 6, 8, 0.35)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 3, 27 * scale, 17 * scale, 0, 0, TAU);
    ctx.fill();

    // Поверженный плащ и торс
    ctx.fillStyle = eCol.cloak || '#1a181d';
    ctx.beginPath();
    ctx.ellipse(-4 * scale, 1, 22 * scale, 13 * scale, 0.15, 0, TAU);
    ctx.fill();

    ctx.fillStyle = isP ? pCol.dead : eCol.armor;
    ctx.strokeStyle = '#100e12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(1 * scale, 0, 18 * scale, 10 * scale, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Откатившийся шлем
    fillShadedCircle(ctx, 15 * scale, 1, 7.2 * scale, '#5c5854', '#86827c', '#242224');
  }

  // Главная функция детальной отрисовки тела, доспехов, головы и деталей бойца (в локальных повёрнутых координатах!)
  function drawFighterBody(ctx, e, opts) {
    const {
      isP,
      pHero,
      pCol,
      eCol,
      weaponKind,
      isBoss,
      isColossus,
      cStage,
      isRedDemon,
      bodyScale,
      bob,
      gameTime
    } = opts;

    const hurt = e.hurtFlash > 0;
    const arch = !isP ? e.archetype : null;
    const heroId = isP && pHero ? pHero.id : null;

    if ((e.slimeTimer || 0) > 0 && window.JjkPack3Renderer && window.JjkPack3Renderer.drawSlime) {
      window.JjkPack3Renderer.drawSlime(ctx, e, opts);
      return;
    }

    if (window.FallenPaladinRenderer && window.FallenPaladinRenderer.handles(e)) {
      window.FallenPaladinRenderer.drawModel(ctx, e, opts);
      return;
    }
    if (window.WaxiddRenderer && window.WaxiddRenderer.handles(e)) {
      window.WaxiddRenderer.drawModel(ctx, e, opts);
      return;
    }
    if (window.StylenismoRenderer && window.StylenismoRenderer.handles(e)) {
      window.StylenismoRenderer.drawModel(ctx, e, opts);
      return;
    }
    if ((isP || e.isGetoSpirit) && window.JjkRenderer && window.JjkRenderer.handles(e)) {
      window.JjkRenderer.drawModel(ctx, e, opts);
      return;
    }
    if (!isP && window.UndeadRenderer && window.UndeadRenderer.handles(arch)) {
      window.UndeadRenderer.drawModel(ctx, e, opts);
      return;
    }
    if (!isP && window.PaladinRenderer && window.PaladinRenderer.handles(arch)) {
      window.PaladinRenderer.drawModel(ctx, e, opts);
      return;
    }
    if (!isP && window.ColossusRenderer && window.ColossusRenderer.handles(arch)) {
      window.ColossusRenderer.drawModel(ctx, e, opts);
      return;
    }
    if (!isP && window.MobsRenderer && window.MobsRenderer.handles(e)) {
      window.MobsRenderer.drawModel(ctx, e, opts);
      return;
    }

    if (isP && heroId === 'assassin') {
      drawAssassinModel(ctx, e, opts);
      return;
    }
    if (isP && heroId === 'knight') {
      drawKnightModel(ctx, e, opts);
      return;
    }
    if (isP && heroId === 'spearman') {
      drawSpearmanModel(ctx, e, opts);
      return;
    }
    if (isP && heroId === 'berserker') {
      drawBerserkerModel(ctx, e, opts);
      return;
    }
    if (isP && heroId === 'archer') {
      drawArcherModel(ctx, e, opts);
      return;
    }
    if (isP && heroId === 'samurai') {
      drawSamuraiModel(ctx, e, opts);
      return;
    }
    const isImp = arch === 'imp_blade';
    const isPlayerMage = isP && heroId === 'mage';
    const isHooded =
      heroId === 'archer' ||
      heroId === 'mage' ||
      heroId === 'assassin' ||
      arch === 'archer' ||
      arch === 'mage' ||
      arch === 'assassin';

    const sway = Math.sin(e.stepPhase * 0.85 + gameTime * 2.2) * 2.1;

    // 1. Спина: плащ / крылья / колчан
    if (isImp) {
      // Демонические кожистые крылья за спиной Чёрта-клинка
      const wingS = 0.72;
      const flap = Math.sin(gameTime * 10) * 4;
      ctx.save();
      ctx.fillStyle = '#3a1118';
      ctx.strokeStyle = '#7a1c36';
      ctx.lineWidth = 1.6;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-6 * bodyScale, side * 8 * bodyScale);
        ctx.quadraticCurveTo(
          (-22 - flap) * wingS * bodyScale * 0.7,
          side * 28 * wingS * bodyScale * 0.7,
          (-32 - flap) * wingS * bodyScale * 0.65,
          side * 20 * wingS * bodyScale * 0.65
        );
        ctx.quadraticCurveTo(
          (-18) * wingS * bodyScale * 0.65,
          side * 14 * wingS * bodyScale * 0.65,
          -10 * bodyScale,
          side * 4 * bodyScale
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (isPlayerMage) {
      // Широкий многослойный багровый плащ Мага Огня с огненной каймой и золотыми рунами
      ctx.save();
      const cloakLen = 18.5 * bodyScale;
      const cloakW = 16.8 * bodyScale;
      const cG = ctx.createLinearGradient(-cloakLen - 6, 0, 2, 0);
      cG.addColorStop(0, '#221E1E');
      cG.addColorStop(0.24, '#6B1A11');
      cG.addColorStop(0.62, '#9E2A1B');
      cG.addColorStop(1, '#B83623');
      ctx.fillStyle = hurt ? '#ff8e7a' : cG;
      ctx.strokeStyle = '#161212';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-1.5 * bodyScale, -cloakW * 0.86);
      ctx.quadraticCurveTo(-cloakLen * 0.85, -cloakW * 1.12, -cloakLen - 3.5, -cloakW * 0.56 + sway * 0.65);
      ctx.quadraticCurveTo(-cloakLen - 7.5, sway * 0.85, -cloakLen - 3.5, cloakW * 0.56 + sway * 0.65);
      ctx.quadraticCurveTo(-cloakLen * 0.85, cloakW * 1.12, -1.5 * bodyScale, cloakW * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Пламенно-оранжевая кайма по подолу плаща (#D9531E)
      ctx.strokeStyle = '#D9531E';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-cloakLen * 0.72, -cloakW * 0.82 + sway * 0.35);
      ctx.quadraticCurveTo(-cloakLen - 1.5, -cloakW * 0.42 + sway * 0.6, -cloakLen - 4.2, sway * 0.8);
      ctx.quadraticCurveTo(-cloakLen - 1.5, cloakW * 0.42 + sway * 0.6, -cloakLen * 0.72, cloakW * 0.82 + sway * 0.35);
      ctx.stroke();

      // Золотая руническая окантовка и узор на подоле (#E5A823)
      ctx.strokeStyle = '#E5A823';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-cloakLen * 0.62, -cloakW * 0.68 + sway * 0.3);
      ctx.quadraticCurveTo(-cloakLen + 1.5, -cloakW * 0.32 + sway * 0.52, -cloakLen - 1.2, sway * 0.72);
      ctx.quadraticCurveTo(-cloakLen + 1.5, cloakW * 0.32 + sway * 0.52, -cloakLen * 0.62, cloakW * 0.68 + sway * 0.3);
      ctx.stroke();

      // Складки ткани и золотой шеврон на спине
      ctx.strokeStyle = 'rgba(22, 18, 18, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-4 * bodyScale, -5 * bodyScale);
      ctx.lineTo(-cloakLen - 0.5, -6.5 * bodyScale + sway * 0.55);
      ctx.moveTo(-4 * bodyScale, 5 * bodyScale);
      ctx.lineTo(-cloakLen - 0.5, 6.5 * bodyScale + sway * 0.55);
      ctx.stroke();

      ctx.strokeStyle = '#E5A823';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-7.5 * bodyScale, -4.5 * bodyScale);
      ctx.lineTo(-13.5 * bodyScale, sway * 0.35);
      ctx.lineTo(-7.5 * bodyScale, 4.5 * bodyScale);
      ctx.stroke();
      ctx.restore();
    } else {
      // Многослойный развевающийся плащ со складкой и каймой
      ctx.save();
      const cloakLen = (isBoss ? 18 : 14) * bodyScale;
      const cloakW = (isBoss ? 17 : 15) * bodyScale;
      const cG = ctx.createLinearGradient(-cloakLen - 6, 0, 2, 0);
      cG.addColorStop(0, '#0a090d');
      cG.addColorStop(0.55, eCol.cloak);
      cG.addColorStop(1, eCol.cloak);
      ctx.fillStyle = cG;
      ctx.strokeStyle = '#0c0b0f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2 * bodyScale, -cloakW * 0.78);
      ctx.quadraticCurveTo(-cloakLen * 0.9, -cloakW * 1.05, -cloakLen - 4, -cloakW * 0.45 + sway * 0.6);
      ctx.quadraticCurveTo(-cloakLen - 7, sway * 0.8, -cloakLen - 4, cloakW * 0.45 + sway * 0.6);
      ctx.quadraticCurveTo(-cloakLen * 0.9, cloakW * 1.05, -2 * bodyScale, cloakW * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Складки на плаще
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4 * bodyScale, -4 * bodyScale);
      ctx.lineTo(-cloakLen - 1, -5 * bodyScale + sway * 0.5);
      ctx.moveTo(-4 * bodyScale, 4 * bodyScale);
      ctx.lineTo(-cloakLen - 1, 5 * bodyScale + sway * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // Колчан за спиной у Лучника
    if (heroId === 'archer' || arch === 'archer') {
      ctx.save();
      ctx.translate(-10 * bodyScale, -6 * bodyScale);
      ctx.rotate(-0.45);
      ctx.fillStyle = '#5c3c24';
      ctx.strokeStyle = '#24160c';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-5, -3.5, 11, 7);
      ctx.strokeRect(-5, -3.5, 11, 7);
      ctx.fillStyle = '#c83e3e';
      ctx.fillRect(-7, -2.5, 3, 2);
      ctx.fillRect(-7, 0.5, 3, 2);
      ctx.restore();
    }

    // 2. Оружие
    drawDetailedWeapon(ctx, e, opts);

    // 3. Щит у Рыцаря (с металлическим градиентом и крестом)
    if (isP && weaponKind === 'sword') {
      ctx.save();
      if (e.blocking) {
        ctx.translate(16, -3);
        ctx.rotate(0.18);
      } else {
        ctx.translate(5, -17);
        ctx.rotate(-0.62);
      }
      const shG = ctx.createLinearGradient(-4, -13, 6, 13);
      shG.addColorStop(0, pCol.shieldStroke);
      shG.addColorStop(0.4, pCol.shieldFill);
      shG.addColorStop(1, '#1a1d22');
      ctx.fillStyle = shG;
      ctx.strokeStyle = pCol.shieldStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-4.5, -13, 10, 26, 3.5);
      else ctx.rect(-4.5, -13, 10, 26);
      ctx.fill();
      ctx.stroke();
      // Ребро щита
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0.5, -9);
      ctx.lineTo(0.5, 9);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Торс / Кираса / Костяная грудная клетка
    ctx.save();
    if (isPlayerMage) {
      // Широкие багровые рукава с золотой каймой и огненными всполохами на манжетах
      const isCast = e.state === 'windup' || e.state === 'active';
      const castK =
        e.state === 'windup'
          ? clamp(e.stateTimer / Math.max(0.01, e.stateDuration || 0.32), 0, 1)
          : e.state === 'active'
            ? 1
            : 0;
      const cuffPulse = 0.72 + 0.28 * Math.sin(gameTime * 11);

      for (const side of [-1, 1]) {
        ctx.save();
        const sleeveX = (side === -1 ? 9.5 + castK * 3.5 : 8.0) * bodyScale;
        const sleeveY = side * 14.5 * bodyScale;
        ctx.translate(sleeveX, sleeveY);
        ctx.rotate(side * (side === -1 ? -0.22 : 0.28));

        // Багровый раструб рукава с лайн-артом
        ctx.fillStyle = hurt ? '#ff9988' : '#9E2A1B';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(-7 * bodyScale, -3.5 * bodyScale);
        ctx.lineTo(4.5 * bodyScale, -5.2 * bodyScale);
        ctx.lineTo(4.5 * bodyScale, 5.2 * bodyScale);
        ctx.lineTo(-7 * bodyScale, 3.5 * bodyScale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Огненно-оранжевая и золотая окантовка манжеты
        ctx.strokeStyle = '#D9531E';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(2.4 * bodyScale, -4.6 * bodyScale);
        ctx.lineTo(2.4 * bodyScale, 4.6 * bodyScale);
        ctx.stroke();

        ctx.strokeStyle = '#E5A823';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(4.2 * bodyScale, -4.8 * bodyScale);
        ctx.lineTo(4.2 * bodyScale, 4.8 * bodyScale);
        ctx.stroke();

        // Огненные всполохи на манжетах (при касте — заметно ярче и шире!)
        const wispR = (isCast ? 8.5 + castK * 4.5 : 5.4) * bodyScale;
        const wispAlpha = isCast ? 0.92 : 0.58 * cuffPulse;
        const wg = ctx.createRadialGradient(5.5 * bodyScale, 0, 0.8, 5.5 * bodyScale, 0, wispR);
        wg.addColorStop(0, `rgba(255, 244, 194, ${wispAlpha})`);
        wg.addColorStop(0.45, `rgba(229, 168, 35, ${wispAlpha * 0.82})`);
        wg.addColorStop(0.78, `rgba(217, 83, 30, ${wispAlpha * 0.58})`);
        wg.addColorStop(1, 'rgba(158, 42, 27, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(5.5 * bodyScale, 0, wispR, 0, TAU);
        ctx.fill();

        // Живой язычок пламени с манжеты
        const flLen = (isCast ? 6.5 + castK * 3.5 : 3.8) * bodyScale;
        const flWob = Math.sin(gameTime * 15 + side * 2) * 1.4 * bodyScale;
        ctx.fillStyle = isCast ? '#FFE28A' : '#D9531E';
        ctx.beginPath();
        ctx.moveTo(4.5 * bodyScale, -2.2 * bodyScale);
        ctx.quadraticCurveTo(4.5 * bodyScale + flLen * 0.6, flWob - 1.5, 4.5 * bodyScale + flLen, flWob);
        ctx.quadraticCurveTo(4.5 * bodyScale + flLen * 0.6, flWob + 1.5, 4.5 * bodyScale, 2.2 * bodyScale);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Торс: тёмно-угольная броня + багровая плечевая накидка с золотым кантом и кристаллом пламени
      const torsoRX = 13.0 * bodyScale;
      const torsoRY = 16.8 * bodyScale;

      // Тёмно-стальная основа груди (#221E1E / #3D3638)
      const steelG = ctx.createRadialGradient(4 * bodyScale, -2 * bodyScale, 1.5, 0, 0, torsoRY);
      steelG.addColorStop(0, hurt ? '#ff9999' : '#4a4346');
      steelG.addColorStop(0.55, hurt ? '#d95454' : '#2a2526');
      steelG.addColorStop(1, '#161212');
      ctx.fillStyle = steelG;
      ctx.strokeStyle = '#161212';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0.5 * bodyScale, bob * 0.3, torsoRX, torsoRY, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Многослойная багровая плечевая мантия поверх брони (#9E2A1B)
      const mantleG = ctx.createLinearGradient(-torsoRX, 0, 7 * bodyScale, 0);
      mantleG.addColorStop(0, '#6B1A11');
      mantleG.addColorStop(0.55, '#9E2A1B');
      mantleG.addColorStop(1, '#B83422');
      ctx.fillStyle = hurt ? '#ff8877' : mantleG;
      ctx.strokeStyle = '#161212';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(6.5 * bodyScale, -12.5 * bodyScale);
      ctx.quadraticCurveTo(1.5 * bodyScale, -17.5 * bodyScale, -6.5 * bodyScale, -15.5 * bodyScale);
      ctx.quadraticCurveTo(-13.5 * bodyScale, 0, -6.5 * bodyScale, 15.5 * bodyScale);
      ctx.quadraticCurveTo(1.5 * bodyScale, 17.5 * bodyScale, 6.5 * bodyScale, 12.5 * bodyScale);
      ctx.quadraticCurveTo(2.5 * bodyScale, 6 * bodyScale, 4.5 * bodyScale, 0);
      ctx.quadraticCurveTo(2.5 * bodyScale, -6 * bodyScale, 6.5 * bodyScale, -12.5 * bodyScale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Золотая окантовка плечевой мантии (#E5A823)
      ctx.strokeStyle = '#E5A823';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(5.6 * bodyScale, -11.5 * bodyScale);
      ctx.quadraticCurveTo(1.8 * bodyScale, -5.5 * bodyScale, 3.6 * bodyScale, 0);
      ctx.quadraticCurveTo(1.8 * bodyScale, 5.5 * bodyScale, 5.6 * bodyScale, 11.5 * bodyScale);
      ctx.stroke();

      // Парные золотые застёжки на плечах
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#E5A823';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(4.8 * bodyScale, side * 7.8 * bodyScale, 2.2 * bodyScale, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }

      // Тлеющий огненный кристалл в центре груди
      const gemPulse = isCast ? 1.0 : 0.72 + 0.28 * Math.sin(gameTime * 6.5);
      const gemX = 9.2 * bodyScale;
      const gemG = ctx.createRadialGradient(gemX, 0, 0.5, gemX, 0, (isCast ? 7.5 : 5.2) * bodyScale);
      gemG.addColorStop(0, `rgba(255, 245, 196, ${gemPulse})`);
      gemG.addColorStop(0.5, `rgba(217, 83, 30, ${gemPulse * 0.85})`);
      gemG.addColorStop(1, 'rgba(158, 42, 27, 0)');
      ctx.fillStyle = gemG;
      ctx.beginPath();
      ctx.arc(gemX, 0, (isCast ? 7.5 : 5.2) * bodyScale, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#E5A823';
      ctx.strokeStyle = '#161212';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(gemX + 3.0 * bodyScale, 0);
      ctx.lineTo(gemX, -2.3 * bodyScale);
      ctx.lineTo(gemX - 2.6 * bodyScale, 0);
      ctx.lineTo(gemX, 2.3 * bodyScale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(gemX + 0.3 * bodyScale, 0, 1.2 * bodyScale, 0, TAU);
      ctx.fill();
    } else {
      const torsoRX = 12.5 * bodyScale;
      const torsoRY = (isP ? 16.5 : 18.5) * bodyScale;
      const tG = ctx.createRadialGradient(-3 * bodyScale, -4 * bodyScale, 2, 0, 0, torsoRY);
      tG.addColorStop(0, hurt ? '#ff9999' : 'rgba(255, 248, 236, 0.24)');
      tG.addColorStop(0.35, hurt ? '#d95454' : eCol.armor);
      tG.addColorStop(1, '#100e13');
      ctx.fillStyle = hurt ? '#d95454' : eCol.armor;
      ctx.strokeStyle = isBoss ? '#b59048' : '#121116';
      ctx.lineWidth = isBoss ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.ellipse(0, bob * 0.3, torsoRX, torsoRY, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = tG;
      ctx.fill();
      ctx.stroke();

      // Декоративные элементы на плечах/груди
      if (heroId === 'berserker' || arch === 'berserker') {
        // Меховая накидка на плечах
        ctx.strokeStyle = '#6e5846';
        ctx.lineWidth = 4.2 * bodyScale;
        ctx.beginPath();
        ctx.arc(-2 * bodyScale, 0, 12.5 * bodyScale, -1.8, 1.8);
        ctx.stroke();
      } else if (heroId === 'samurai') {
        // Бирюзовые ламеллярные линии на кирасе
        ctx.strokeStyle = '#45e6c8';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, 10 * bodyScale, -1.2, 1.2);
        ctx.stroke();
      }
    }

    // Объёмные наплечники с бликами
    const pR = (isBoss ? 7.2 : 6.4) * bodyScale;
    for (const side of [-1, 1]) {
      const py = side * 12.5 * bodyScale;
      if (isPlayerMage) {
        // Многослойные багрово-угольные наплечники мантии с золотой каймой и руной
        ctx.save();
        ctx.translate(0.5 * bodyScale, py);
        ctx.fillStyle = hurt ? '#ff8877' : '#9E2A1B';
        ctx.strokeStyle = '#161212';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.2 * bodyScale, 5.6 * bodyScale, side * 0.25, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Тёмно-стальная пластина внутри наплечника
        ctx.fillStyle = '#2A2526';
        ctx.beginPath();
        ctx.ellipse(1.2 * bodyScale, 0, 3.8 * bodyScale, 3.1 * bodyScale, side * 0.25, 0, TAU);
        ctx.fill();

        // Золотая дуга-вышивка по краю наплечника
        ctx.strokeStyle = '#E5A823';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.arc(0.4 * bodyScale, 0, 5.8 * bodyScale, side === -1 ? -2.4 : 0.6, side === -1 ? -0.6 : 2.4);
        ctx.stroke();
        ctx.restore();
      } else if (heroId === 'samurai') {
        // Прямоугольные содэ
        ctx.fillStyle = hurt ? '#ff8888' : eCol.pauldron;
        ctx.strokeStyle = '#45e6c8';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-5.5 * bodyScale, py - 5.5 * bodyScale, 11 * bodyScale, 11 * bodyScale);
        ctx.strokeRect(-5.5 * bodyScale, py - 5.5 * bodyScale, 11 * bodyScale, 11 * bodyScale);
      } else {
        fillShadedCircle(
          ctx,
          1.2 * bodyScale,
          py,
          pR,
          hurt ? '#ff7777' : eCol.pauldron,
          'rgba(255, 248, 232, 0.42)',
          '#131118'
        );
        ctx.strokeStyle = isBoss ? '#d4b05c' : '#121016';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(1.2 * bodyScale, py, pR, 0, TAU);
        ctx.stroke();
      }
    }

    // 5. Голова / Шлем / Капюшон / Череп
    const headR = (isP ? 8.8 : 9.6) * bodyScale;
    if (isPlayerMage) {
      // Заострённый багровый капюшон Мага Огня с золотой окантовкой, лайн-артом и мягкой тенью внутри
      const hoodG = ctx.createRadialGradient(2 * bodyScale, -2 * bodyScale, 1.2, -1 * bodyScale, 0, headR * 1.55);
      hoodG.addColorStop(0, hurt ? '#ffb3a6' : '#C43A26');
      hoodG.addColorStop(0.55, hurt ? '#ff8877' : '#9E2A1B');
      hoodG.addColorStop(1, '#57150E');
      ctx.fillStyle = hoodG;
      ctx.strokeStyle = '#161212';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-headR * 1.52, 0);
      ctx.quadraticCurveTo(-headR * 0.35, -headR * 1.2, headR * 0.96, -headR * 0.82);
      ctx.quadraticCurveTo(headR * 1.34, 0, headR * 0.96, headR * 0.82);
      ctx.quadraticCurveTo(-headR * 0.35, headR * 1.2, -headR * 1.52, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Объёмные складки и центральный шов капюшона
      ctx.strokeStyle = 'rgba(22, 18, 18, 0.42)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-headR * 1.28, 0);
      ctx.lineTo(headR * 0.25, 0);
      ctx.moveTo(-headR * 0.95, -headR * 0.36);
      ctx.quadraticCurveTo(-headR * 0.15, -headR * 0.62, headR * 0.55, -headR * 0.46);
      ctx.moveTo(-headR * 0.95, headR * 0.36);
      ctx.quadraticCurveTo(-headR * 0.15, headR * 0.62, headR * 0.55, headR * 0.46);
      ctx.stroke();

      // Мягкая тень внутри капюшона спереди
      ctx.fillStyle = '#161112';
      ctx.beginPath();
      ctx.ellipse(headR * 0.72, 0, headR * 0.38, headR * 0.56, 0, 0, TAU);
      ctx.fill();

      // Золотая окантовка края капюшона (#E5A823) и огненный акцент
      ctx.strokeStyle = '#E5A823';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.arc(2.4 * bodyScale, 0, headR * 0.82, -1.08, 1.08);
      ctx.stroke();

      ctx.strokeStyle = '#D9531E';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(0.8 * bodyScale, 0, headR * 0.76, -0.95, 0.95);
      ctx.stroke();
    } else if (isHooded) {
      // Объёмный остроконечный капюшон (вид сверху)
      ctx.fillStyle = hurt ? '#ff9999' : eCol.cloak;
      ctx.strokeStyle = '#0c0b10';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-headR * 1.35, 0);
      ctx.quadraticCurveTo(-headR * 0.3, -headR * 1.15, headR * 0.9, -headR * 0.78);
      ctx.quadraticCurveTo(headR * 1.25, 0, headR * 0.9, headR * 0.78);
      ctx.quadraticCurveTo(-headR * 0.3, headR * 1.15, -headR * 1.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Край капюшона с каймой
      ctx.strokeStyle = eCol.trim || '#7a6c58';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(2.5 * bodyScale, 0, headR * 0.72, -1.05, 1.05);
      ctx.stroke();
    } else {
      fillShadedCircle(
        ctx,
        2 * bodyScale,
        0,
        headR,
        hurt ? '#ff9999' : eCol.helm,
        'rgba(255, 248, 235, 0.5)',
        '#141218'
      );
      ctx.strokeStyle = isBoss ? '#cfa758' : '#121116';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(2 * bodyScale, 0, headR, 0, TAU);
      ctx.stroke();
    }

    // Классовые украшения головы
    if (heroId === 'samurai') {
      // Золотой полумесяц кабуто
      ctx.strokeStyle = '#f2d06b';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, -10);
      ctx.quadraticCurveTo(12, 0, 6, 10);
      ctx.stroke();
    } else if (heroId === 'berserker' || arch === 'berserker' || isImp) {
      ctx.strokeStyle = isImp ? '#3a1014' : '#d6c8b2';
      ctx.lineWidth = isImp ? 2.4 : 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2 * bodyScale, -8 * bodyScale);
      ctx.lineTo(-5 * bodyScale, -15 * bodyScale);
      ctx.moveTo(2 * bodyScale, 8 * bodyScale);
      ctx.lineTo(-5 * bodyScale, 15 * bodyScale);
      ctx.stroke();
    } else if (heroId === 'knight' || heroId === 'spearman') {
      // Гребень на шлеме
      ctx.strokeStyle = heroId === 'spearman' ? '#b8282b' : '#9aa7b8';
      ctx.lineWidth = 3.2 * bodyScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-7 * bodyScale, 0);
      ctx.lineTo(5 * bodyScale, 0);
      ctx.stroke();
    }

    // Забрало и светящиеся глаза
    if (isPlayerMage) {
      // Светящиеся огненно-янтарные глаза в тени капюшона
      ctx.save();
      ctx.fillStyle = 'rgba(217, 83, 30, 0.36)';
      ctx.beginPath();
      ctx.arc(7.8 * bodyScale, -1.65 * bodyScale, 3.1 * bodyScale, 0, TAU);
      ctx.arc(7.8 * bodyScale, 1.65 * bodyScale, 3.1 * bodyScale, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#FFE28A';
      ctx.fillRect(6.8 * bodyScale, -2.6 * bodyScale, 2.0 * bodyScale, 1.9 * bodyScale);
      ctx.fillRect(6.8 * bodyScale, 0.7 * bodyScale, 2.0 * bodyScale, 1.9 * bodyScale);
      ctx.restore();
    } else {
      ctx.fillStyle = '#09080c';
      ctx.fillRect(6 * bodyScale, -4.6 * bodyScale, 3.6 * bodyScale, 9.2 * bodyScale);
      if (eCol.eye) {
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = eCol.eye;
        ctx.beginPath();
        ctx.arc(7.9 * bodyScale, -1.7 * bodyScale, 2.8 * bodyScale, 0, TAU);
        ctx.arc(7.9 * bodyScale, 1.7 * bodyScale, 2.8 * bodyScale, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillRect(7 * bodyScale, -2.7 * bodyScale, 1.8 * bodyScale, 2 * bodyScale);
        ctx.fillRect(7 * bodyScale, 0.7 * bodyScale, 1.8 * bodyScale, 2 * bodyScale);
        ctx.restore();
      }
    }

    // Фляга крови в руке при лечении (с рубиновым свечением)
    if (e.state === 'drinking') {
      drawHeroBloodFlask(ctx, bodyScale);
    }

    ctx.restore();
  }

  window.EntityRenderer = {
    drawDeadBody,
    drawFighterBody
  };
})();
