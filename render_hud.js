'use strict';
// БОЕВОЙ HUD, МОДЕЛИ БОЙЦОВ С БАРАМИ/ИНДИКАТОРАМИ И СИНХРОНИЗАЦИЯ HUD

function drawFighter(e) {
  if (!e.isPlayer && e.golemAirborne) return;
  const isP = e.isPlayer;
  const renderAsHero = isP || (!!e.isHeroDummy && !!e.heroClass);
  const pHero = renderAsHero ? window.HeroCatalog.getHero(e.heroClass) : null;
  const pCol = isP ? getPlayerColors(e.palette) : renderAsHero ? (pHero && pHero.colors ? pHero.colors : getPlayerColors('p2')) : null;
  const eCfg = !isP ? window.EnemyCatalog.getArchetype(e.archetype) : null;
  let eCol = eCfg ? eCfg.colors : pHero ? pHero.colors : null;
  const isColossus = !isP && e.archetype === 'boss_knight';
  const cStage = isColossus ? e.colossusStage || 1 : 0;
  if (isColossus && cStage === 2) {
    eCol = { cloak: '#8f1820', armor: '#6e1a20', pauldron: '#a6262e', helm: '#7d1e24', eye: 'rgba(255, 224, 96, 0.98)', blade: '#ffe266' };
  } else if (isColossus && (cStage === 3 || cStage === 4)) {
    eCol = { cloak: '#1a0c14', armor: '#252328', pauldron: '#7a1626', helm: '#1e1c22', eye: 'rgba(255, 48, 86, 0.98)', blade: '#b81d4e' };
  } else if (isColossus && cStage >= 5) {
    eCol = { cloak: '#45080c', armor: '#a8181c', pauldron: '#d62828', helm: '#8f1216', eye: 'rgba(255, 232, 92, 0.98)', blade: '#ff3b3b' };
  }
  const weaponKind = renderAsHero ? e.weaponKind || (pHero && pHero.weaponKind) || 'sword' : e.weaponKind || (eCfg && eCfg.weaponKind) || 'sword';
  const isBoss = !isP && !!e.isBoss;

  ctx.save();
  ctx.translate(e.x, e.y);
  if (isColossus && e.colossusIntangible) {
    ctx.globalAlpha = 0.52 + 0.15 * Math.sin(gameTime * 8);
  }

  if (e.state === 'dead' || e.state === 'collapsed') {
    window.EntityRenderer.drawDeadBody(ctx, e, { isP: renderAsHero, pCol, eCol, isBoss });
    ctx.restore();
    return;
  }

  // Золотой барьер неуязвимости Колосса во время короткого перехода на 50% ХП
  if (isColossus && e.state === 'colossus_stage2_trans') {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 14);
    ctx.save();
    ctx.fillStyle = `rgba(255, 168, 52, ${0.16 + pulse * 0.14})`;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 18, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 224, 112, ${0.75 + pulse * 0.25})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 18 + pulse * 3, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Золотой щит Паладина при касте Копья Небес (100 ОЗ)
  if (!isP && e.archetype === 'miniboss_paladin' && (e.paladinShieldHp || 0) > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 11);
    ctx.save();
    ctx.fillStyle = `rgba(255, 224, 102, ${0.16 + pulse * 0.12})`;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 14, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 240, 152, ${0.72 + pulse * 0.28})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 14 + pulse * 2, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Щит Некроманта (фиолетовый барьер: сбиваемый в I фазе или неуязвимый в III фазе)
  if (!isP && (e.necroShieldInvuln || (e.necroShieldHp || 0) > 0)) {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * (e.necroShieldInvuln ? 14 : 9));
    ctx.save();
    ctx.fillStyle = e.necroShieldInvuln
      ? `rgba(164, 72, 255, ${0.18 + pulse * 0.14})`
      : `rgba(146, 78, 224, ${0.14 + pulse * 0.1})`;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 11, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = e.necroShieldInvuln
      ? `rgba(224, 152, 255, ${0.72 + pulse * 0.28})`
      : `rgba(186, 114, 255, ${0.62 + pulse * 0.28})`;
    ctx.lineWidth = e.necroShieldInvuln ? 3.2 : 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 11 + pulse * 2, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Аура ярости берсерка (и у игрока, и у врага)
  if (e.enraged) {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 16);
    ctx.strokeStyle = `rgba(235, 68, 48, ${0.35 + pulse * 0.35})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 6 + pulse * 3, 0, TAU);
    ctx.stroke();
  }

  // Сияние окна пробития 60% брони Ассасина после «Теневого прокола»
  if ((e.armorPierceTimer || 0) > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 20);
    ctx.strokeStyle = `rgba(138, 212, 255, ${0.45 + pulse * 0.42})`;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 7 + pulse * 2, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Фоллбэк-ауры JJK-героев (если render_jjk.js ещё не подключён)
  if (isP && (!window.JjkRenderer || !window.JjkRenderer.handles(e))) {
    if (e.heroClass === 'gojo' && (e.gojoInfinityTimer || 0) > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(gameTime * 14);
      ctx.save();
      ctx.fillStyle = `rgba(76, 201, 255, ${0.12 + pulse * 0.1})`;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 11, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = `rgba(140, 232, 255, ${0.7 + pulse * 0.3})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 11 + pulse * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    if (e.heroClass === 'gojo' && e.state === 'gojo_purple_charge') {
      const prog = clamp(e.stateTimer / Math.max(0.01, e.stateDuration), 0, 1);
      const sep = (1 - prog) * 18;
      ctx.save();
      ctx.rotate(e.angle);
      ctx.fillStyle = '#4cc9ff';
      ctx.beginPath();
      ctx.arc(e.radius + 14, -sep, 6 + prog * 4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ff2e4c';
      ctx.beginPath();
      ctx.arc(e.radius + 14, sep, 6 + prog * 4, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    if (e.heroClass === 'mahoraga') {
      const flash = clamp((e.mahoWheelFlash || 0) / 0.6, 0, 1);
      const stacks = clamp(Math.floor(e.jjkAdaptStacks || 0), 0, 8);
      if ((e.mahoRoarSpeedTimer || 0) > 0.01) {
        const rPulse = 0.65 + 0.35 * Math.sin(gameTime * 16);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 228, 118, ${(0.55 + rPulse * 0.35).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 14 + rPulse * 2.5, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      ctx.save();
      ctx.rotate(e.mahoWheelRot || 0);
      ctx.strokeStyle = stacks >= 8 || flash > 0.05 ? '#fff3a8' : '#e6b84c';
      ctx.lineWidth = 2.2 + flash * 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 9, 0, TAU);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k * TAU) / 8;
        ctx.strokeStyle = k < stacks || flash > 0.05 ? '#fff3a8' : 'rgba(154, 120, 52, 0.75)';
        ctx.lineWidth = k < stacks ? 2.6 : 1.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (e.radius + 5), Math.sin(a) * (e.radius + 5));
        ctx.lineTo(Math.cos(a) * (e.radius + 13), Math.sin(a) * (e.radius + 13));
        ctx.stroke();
      }
      ctx.restore();
    }
    if (e.heroClass === 'itadori' && typeof hasActiveItadoriDomain === 'function' && hasActiveItadoriDomain(e)) {
      const pulse = 0.5 + 0.5 * Math.sin(gameTime * 16);
      const ready = (e.itadoriBfCd || 0) <= 0;
      ctx.save();
      ctx.strokeStyle = ready ? `rgba(255, 46, 76, ${0.72 + pulse * 0.28})` : `rgba(255, 136, 114, ${0.35 + pulse * 0.25})`;
      ctx.lineWidth = ready ? 3.0 : 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 9 + pulse * 2.5, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    if (e.heroClass === 'toji' && e.tojiAwakened) {
      const pulse = 0.5 + 0.5 * Math.sin(gameTime * 18);
      ctx.save();
      ctx.strokeStyle = `rgba(182, 130, 255, ${0.55 + pulse * 0.35})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 8 + pulse * 2.5, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    if (e.heroClass === 'mahito' && (e.mahitoTrueFormTimer || 0) > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(gameTime * 15);
      ctx.save();
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.6 + pulse * 0.35})`;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 9 + pulse * 3, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    if (e.heroClass === 'kashimo' && (e.kashimoAuraActive || (e.kashimoAmberTimer || 0) > 0)) {
      const pulse = 0.5 + 0.5 * Math.sin(gameTime * 22);
      const isUlt = (e.kashimoAmberTimer || 0) > 0;
      ctx.save();
      ctx.strokeStyle = isUlt
        ? `rgba(255, 216, 107, ${0.65 + pulse * 0.32})`
        : `rgba(96, 239, 255, ${0.55 + pulse * 0.35})`;
      ctx.lineWidth = isUlt ? 3.0 : 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 10 + pulse * 2.5, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if (e.heroClass === 'hakari') {
      if ((e.hakariJackpotTimer || 0) > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(gameTime * 20);
        ctx.save();
        ctx.fillStyle = `rgba(74, 222, 128, ${0.14 + pulse * 0.1})`;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 12, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.72 + pulse * 0.28})`;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 12 + pulse * 2.5, 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else if ((e.hakariShieldHp || 0) > 0 && (e.hakariShieldTimer || 0) > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.78)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 10, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Форма Слизня Махито (визуальный фоллбэк поверх любого бойца)
  if ((e.slimeTimer || 0) > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 10);
    ctx.save();
    ctx.fillStyle = `rgba(147, 51, 234, ${0.32 + pulse * 0.14})`;
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, e.radius + 4 + pulse * 2, e.radius * 0.85, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Сияние готовности быстрой контратаки Копейщика
  if (isP && (e.counterReadyTimer || 0) > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 24);
    ctx.strokeStyle = `rgba(247, 222, 138, ${0.55 + pulse * 0.4})`;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 9 + pulse * 3, 0, TAU);
    ctx.stroke();
  }

  // Траектория выстрела для игрока-Лучника и игрока-Мага (с учётом настроек и скрытия от соперников в PvP)
  if (isP && pHero && pHero.isRanged && e.state !== 'dead') {
    const st = window.GameSettings.get();
    const isMe = e.id === getMyPlayerId();
    const visibleForViewer = st.showAimTrajectory && (isMe || !st.hideOpponentTrajectory);
    if (visibleForViewer) {
      const isAiming = e.state === 'windup';
      const aimProg = isAiming ? clamp(e.stateTimer / Math.max(0.01, e.stateDuration), 0, 1) : 0;
      const aimAngle = isAiming ? e.attackOriginAngle : e.angle;
      const maxLen = Math.min(380, pHero.attackReach || 420);
      const isMage = pHero.id === 'mage';
      const isVolley = !isMage && isAiming && e.attackType === 'volley';
      const rayOffsets = isVolley ? [-0.2, 0, 0.2] : [0];

      for (const off of rayOffsets) {
        const rayAngle = aimAngle + off;
        const hitLen = traceTrajectoryDist(e.x, e.y, rayAngle, maxLen);
        ctx.save();
        ctx.rotate(rayAngle);
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = isMage
          ? `rgba(255, 118, 52, ${isAiming ? 0.58 + aimProg * 0.34 : 0.5})`
          : `rgba(236, 206, 146, ${isAiming ? 0.52 + aimProg * 0.36 : 0.45})`;
        ctx.lineWidth = (isMage ? 1.8 : 1.4) + (isAiming ? aimProg * 0.8 : 0);
        ctx.beginPath();
        ctx.moveTo(e.radius + 10, 0);
        ctx.lineTo(hitLen, 0);
        ctx.stroke();

        // Концевой маркер траектории
        ctx.setLineDash([]);
        if (isMage) {
          if (isAiming) {
            ctx.fillStyle = `rgba(255, 118, 46, ${0.1 + aimProg * 0.16})`;
            ctx.beginPath();
            ctx.arc(hitLen, 0, 10 + aimProg * 14, 0, TAU);
            ctx.fill();
          }
          ctx.strokeStyle = `rgba(255, 134, 62, ${isAiming ? 0.65 + aimProg * 0.3 : 0.6})`;
          ctx.lineWidth = isAiming ? 1.8 : 1.4;
          ctx.beginPath();
          ctx.arc(hitLen, 0, isAiming ? 8 + aimProg * 5 : 8, 0, TAU);
          ctx.stroke();
        } else {
          ctx.strokeStyle = `rgba(245, 218, 158, ${isAiming ? 0.72 + aimProg * 0.25 : 0.65})`;
          ctx.lineWidth = isAiming ? 1.7 : 1.4;
          ctx.beginPath();
          ctx.arc(hitLen, 0, isAiming ? 4.5 + aimProg * 2 : 4.5, 0, TAU);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  const showTelegraphs = window.GameSettings.get().showTelegraphs;

  // Телеграф лечения врага (чтобы игрок успел сбить хилку!)
  if (showTelegraphs && !isP && e.state === 'drinking') {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 18);
    ctx.strokeStyle = `rgba(225, 58, 66, ${0.5 + pulse * 0.45})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 8 + pulse * 4, 0, TAU);
    ctx.stroke();
  }

  // Телеграф атаки на земле (для врагов ИИ)
  if (showTelegraphs && !isP && e.state === 'windup') {
    const progress = clamp(e.stateTimer / Math.max(0.01, e.stateDuration), 0, 1);
    if (weaponKind === 'bow') {
      // Линия прицела лучника
      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      ctx.strokeStyle = `rgba(245, 196, 110, ${0.22 + progress * 0.58})`;
      ctx.lineWidth = 1.2 + progress * 1.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(e.radius + 8, 0);
      ctx.lineTo(Math.min(340, e.attackReach), 0);
      ctx.stroke();
      ctx.restore();
    } else if (weaponKind === 'necro_staff' && e.attackType === 'necro_skull') {
      // Фиолетовый каст самонаводящегося черепа Некроманта
      ctx.save();
      ctx.strokeStyle = `rgba(186, 98, 255, ${0.4 + progress * 0.55})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 10 + progress * 6, 0, TAU);
      ctx.stroke();
      ctx.rotate(e.attackOriginAngle);
      ctx.fillStyle = `rgba(216, 146, 255, ${0.45 + progress * 0.5})`;
      ctx.beginPath();
      ctx.arc(e.radius + 18, 0, 4 + progress * 6.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (e.attackType === 'necro_palm') {
      // Фиолетовый сектор отталкивающего удара рукой Некроманта
      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, e.attackReach, -e.attackArc * 0.5, e.attackArc * 0.5);
      ctx.closePath();
      ctx.fillStyle = `rgba(176, 82, 255, ${0.14 + progress * 0.28})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(222, 142, 255, ${0.45 + progress * 0.5})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'paladin_slam') {
      // Золотой круг ударной ауры Паладина
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, e.attackReach, 0, TAU);
      ctx.fillStyle = `rgba(255, 214, 88, ${0.12 + progress * 0.28})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 236, 138, ${0.5 + progress * 0.5})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'paladin_giant') {
      // Колоссальный золотой сектор копья ×3 на 10% ХП
      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, e.attackReach, -e.attackArc * 0.5, e.attackArc * 0.5);
      ctx.closePath();
      ctx.fillStyle = `rgba(255, 224, 92, ${0.18 + progress * 0.36})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 248, 178, ${0.6 + progress * 0.4})`;
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'paladin_throw') {
      // Линия броска Копья Света
      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      ctx.strokeStyle = `rgba(255, 232, 128, ${0.4 + progress * 0.55})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(e.radius + 10, 0);
      ctx.lineTo(390, 0);
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'red_demon_sweep' || e.attackType === 'red_demon_thrust') {
      // Телеграф размаха рукой или колющего выпада Красного Демона (с Elden Ring-вспышкой на финале замаха!)
      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, e.attackReach, -e.attackArc * 0.5, e.attackArc * 0.5);
      ctx.closePath();
      ctx.fillStyle = `rgba(230, 42, 36, ${0.14 + progress * 0.28})`;
      ctx.fill();
      ctx.strokeStyle = progress > 0.78 ? 'rgba(255, 236, 128, 0.98)' : `rgba(255, 86, 66, ${0.5 + progress * 0.45})`;
      ctx.lineWidth = progress > 0.78 ? 3.8 : 2.4;
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'red_demon_delay') {
      // Удар руками Красного Демона с Elden Ring задержкой (delay) — яркая вспышка на финале замаха!
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, e.attackReach, 0, TAU);
      ctx.fillStyle = `rgba(225, 38, 38, ${0.12 + progress * 0.3})`;
      ctx.fill();
      ctx.strokeStyle = progress > 0.78 ? 'rgba(255, 236, 128, 0.98)' : `rgba(255, 84, 66, ${0.5 + progress * 0.45})`;
      ctx.lineWidth = progress > 0.78 ? 4.2 : 2.6;
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'golem_slam') {
      // Мощный удар кулаками Костяного Голема по земле
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, e.attackReach, 0, TAU);
      ctx.fillStyle = `rgba(214, 52, 62, ${0.12 + progress * 0.26})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 118, 126, ${0.45 + progress * 0.5})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    } else if (weaponKind === 'staff') {
      // Огненный круг каста
      ctx.save();
      ctx.strokeStyle = `rgba(255, 108, 42, ${0.38 + progress * 0.55})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 10 + progress * 6, 0, TAU);
      ctx.stroke();
      ctx.rotate(e.attackOriginAngle);
      ctx.fillStyle = `rgba(255, 152, 56, ${0.4 + progress * 0.55})`;
      ctx.beginPath();
      ctx.arc(e.radius + 18, 0, 4 + progress * 6, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (e.attackType === 'boss_phase2') {
      // Расширяющийся красный круг смертельной ударной волны II фазы
      ctx.save();
      const curRad = e.attackReach * (0.25 + progress * 0.75);
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, e.attackReach);
      grad.addColorStop(0, `rgba(255, 78, 36, ${0.22 + progress * 0.34})`);
      grad.addColorStop(0.7, `rgba(210, 36, 26, ${0.12 + progress * 0.22})`);
      grad.addColorStop(1, 'rgba(180, 20, 18, 0.04)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, e.attackReach, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 92, 56, ${0.5 + progress * 0.48})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, e.attackReach, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 204, 96, ${0.45 + progress * 0.45})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, curRad, 0, TAU);
      ctx.stroke();

      // Золотой щит неуязвимости вокруг босса на время перехода во II фазу
      ctx.strokeStyle = `rgba(255, 224, 130, ${0.7 + 0.3 * Math.sin(gameTime * 20)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 10, 0, TAU);
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'boss_spin' || e.attackType === 'enemy_spin') {
      // Круговой телеграф непарируемой раскрутки 360°
      const isDemonSpin = isColossus && (cStage === 3 || cStage === 4);
      const isRedDemonSpin = isColossus && cStage >= 5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, e.attackReach, 0, TAU);
      ctx.fillStyle = isDemonSpin
        ? `rgba(225, 38, 108, ${0.11 + progress * 0.24})`
        : isRedDemonSpin
          ? `rgba(225, 32, 54, ${0.11 + progress * 0.24})`
          : `rgba(225, 58, 42, ${0.09 + progress * 0.24})`;
      ctx.fill();
      ctx.setLineDash([10, 6]);
      ctx.strokeStyle = isDemonSpin
        ? `rgba(255, 96, 154, ${0.45 + progress * 0.5})`
        : isRedDemonSpin
          ? `rgba(255, 76, 98, ${0.45 + progress * 0.5})`
          : `rgba(255, 108, 66, ${0.42 + progress * 0.5})`;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'boss_slam') {
      // Направленный коридор ударной волны «Раскол земли»
      const isDemonSlam = isColossus && (cStage === 3 || cStage === 4);
      const isRedDemonSlam = isColossus && cStage >= 5;
      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      const halfW = window.BossCatalog.COLOSSUS.slamWidth * 0.5;
      ctx.fillStyle = isDemonSlam
        ? `rgba(225, 38, 108, ${0.12 + progress * 0.24})`
        : isRedDemonSlam
          ? `rgba(225, 32, 54, ${0.12 + progress * 0.24})`
          : `rgba(230, 74, 38, ${0.1 + progress * 0.24})`;
      ctx.fillRect(e.radius, -halfW, e.attackReach, halfW * 2);
      ctx.strokeStyle = isDemonSlam
        ? `rgba(255, 96, 154, ${0.45 + progress * 0.5})`
        : isRedDemonSlam
          ? `rgba(255, 76, 98, ${0.45 + progress * 0.5})`
          : `rgba(255, 134, 66, ${0.4 + progress * 0.5})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(e.radius, -halfW, e.attackReach, halfW * 2);
      ctx.restore();
    } else if (e.attackType === 'boss_crossbow_load') {
      // Индикатор зарядки арбалета
      const isDemonCb = isColossus && cStage >= 3;
      ctx.save();
      ctx.strokeStyle = isDemonCb
        ? `rgba(255, 96, 154, ${0.45 + progress * 0.5})`
        : `rgba(245, 194, 102, ${0.45 + progress * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 11, -PI * 0.5, -PI * 0.5 + TAU * progress);
      ctx.stroke();
      ctx.restore();
    } else if (e.attackType === 'boss_crossbow_fire') {
      // Быстрый прицел заряженного арбалета
      const isDemonAim = isColossus && (cStage === 3 || cStage === 4);
      const isRedDemonAim = isColossus && cStage >= 5;
      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      ctx.strokeStyle = isDemonAim
        ? `rgba(255, 76, 146, ${0.45 + progress * 0.52})`
        : isRedDemonAim
          ? `rgba(255, 68, 92, ${0.45 + progress * 0.52})`
          : `rgba(255, 118, 64, ${0.4 + progress * 0.55})`;
      ctx.lineWidth = 1.8 + progress * 1.4;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.moveTo(e.radius + 10, 0);
      ctx.lineTo(420, 0);
      ctx.stroke();
      ctx.restore();
    } else {
      const isHeavy = e.attackType === 'heavy';
      const isPunish = e.attackType === 'punish';
      const isLunge = e.attackType === 'lunge';
      // Компенсируем дальность рывка вперёд во время удара, чтобы игрок видел РЕАЛЬНУЮ зону поражения!
      const lungeExtra = isLunge
        ? e.archetype === 'assassin'
          ? 68
          : 58
        : isPunish
          ? 46
          : isBoss
            ? 28
            : isHeavy || e.attackType === 'sweep'
              ? 28
              : 30;
      const totalReach = e.attackReach + lungeExtra;

      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, totalReach, -e.attackArc * 0.5, e.attackArc * 0.5);
      ctx.closePath();
      const alpha = 0.08 + progress * (isHeavy || isBoss || isLunge ? 0.3 : 0.2);
      const isDemonMelee = isColossus && (cStage === 3 || cStage === 4);
      ctx.fillStyle = isDemonMelee
        ? `rgba(225, 38, 108, ${alpha})`
        : isHeavy || isBoss
          ? `rgba(214, 48, 42, ${alpha})`
          : isPunish || isLunge
            ? `rgba(235, 134, 52, ${alpha})`
            : `rgba(205, 165, 120, ${alpha * 0.85})`;
      ctx.fill();
      ctx.strokeStyle = isDemonMelee
        ? `rgba(255, 96, 154, ${0.42 + progress * 0.52})`
        : isHeavy || isBoss
          ? `rgba(245, 92, 72, ${0.35 + progress * 0.5})`
          : isLunge || isPunish
            ? `rgba(248, 162, 76, ${0.35 + progress * 0.5})`
            : `rgba(232, 168, 92, ${0.28 + progress * 0.45})`;
      ctx.lineWidth = isHeavy || isBoss || isLunge ? 2.2 : 1.3;
      ctx.stroke();

      // Внутренняя пунктирная дуга базовой дальности (показывает, насколько далеко враг дэшнет)
      if (lungeExtra >= 40) {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = `rgba(255, 210, 130, ${0.22 + progress * 0.35})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, e.attackReach, -e.attackArc * 0.5, e.attackArc * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  // Зона атаки ближних героев-игроков (Рыцарь, Ассасин, Копейщик, Берсерк, Самурай) во время замаха и удара
  if (
    showTelegraphs &&
    isP &&
    pHero &&
    !pHero.isRanged &&
    (e.state === 'windup' || e.state === 'active') &&
    (e.attackReach || 0) > 0 &&
    (e.attackArc || 0) > 0
  ) {
    const st = window.GameSettings.get();
    const isMe = e.id === getMyPlayerId();
    const visibleForViewer = isMe || gameMode !== 'pvp' || !st.hideOpponentTrajectory;
    if (visibleForViewer) {
      const progress = clamp(e.stateTimer / Math.max(0.01, e.stateDuration), 0, 1);
      const isWindup = e.state === 'windup';
      const intensity = isWindup ? 0.35 + progress * 0.65 : 1 - progress * 0.72;
      const heroId = pHero.id;
      const isCounter = e.attackType === 'counter';
      const isHeavy = e.attackType === 'heavy';
      const isSamuraiUlt = e.attackType === 'samurai_ult';
      const isSamuraiCharge = e.attackType === 'samurai_charge';

      // Цветовая палитра сектора под класс героя и тип удара
      let fillRgb = '226, 206, 162';
      let strokeRgb = '245, 224, 172';
      if (heroId === 'knight') {
        fillRgb = '154, 167, 184';
        strokeRgb = '197, 208, 222';
      } else if (heroId === 'assassin') {
        fillRgb = '72, 186, 255';
        strokeRgb = '166, 228, 255';
      } else if (heroId === 'spearman') {
        fillRgb = isCounter ? '245, 217, 130' : '222, 198, 154';
        strokeRgb = isCounter ? '255, 228, 138' : '238, 216, 170';
      } else if (heroId === 'berserker') {
        fillRgb = e.enraged ? '240, 64, 48' : '232, 118, 72';
        strokeRgb = e.enraged ? '255, 112, 86' : '248, 158, 108';
      } else if (heroId === 'samurai') {
        fillRgb = isSamuraiUlt ? '48, 255, 214' : isSamuraiCharge ? '96, 248, 226' : '112, 230, 216';
        strokeRgb = isSamuraiUlt ? '146, 255, 236' : '156, 246, 234';
      }

      const halfArc = e.attackArc * 0.5;
      const fillAlpha = (isHeavy || isCounter || isSamuraiUlt || isSamuraiCharge ? 0.24 : 0.16) * intensity;
      const strokeAlpha = (isWindup ? 0.45 + progress * 0.45 : 0.78 * (1 - progress * 0.65));

      ctx.save();
      ctx.rotate(e.attackOriginAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, e.attackReach, -halfArc, halfArc);
      ctx.closePath();
      ctx.fillStyle = `rgba(${fillRgb}, ${fillAlpha.toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${strokeRgb}, ${clamp(strokeAlpha, 0, 0.95).toFixed(3)})`;
      ctx.lineWidth = isSamuraiUlt ? 2.8 : isCounter || isHeavy || isSamuraiCharge ? 2.1 : 1.5;
      ctx.stroke();

      // Внутренняя дуга-прогресс замаха, бегущая к внешней границе удара
      if (isWindup) {
        const innerR = e.attackReach * (0.35 + progress * 0.65);
        ctx.strokeStyle = `rgba(${strokeRgb}, ${(0.28 + progress * 0.48).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, innerR, -halfArc, halfArc);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Сектор прицела стойки «Рассечение Небес» Самурая (окно 3.5с, чтобы точно видеть зону разруба и колонны!)
  if (showTelegraphs && isP && (e.samuraiStanceTimer || 0) > 0 && e.state !== 'dead') {
    const ratio = clamp((e.samuraiStanceTimer || 0) / 3.5, 0, 1);
    ctx.save();
    ctx.rotate(e.angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 215, -2.55 * 0.5, 2.55 * 0.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(48, 255, 214, 0.11)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 255, 223, 0.58)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.restore();

    // Круговой индикатор оставшегося времени стойки вокруг Самурая
    ctx.save();
    ctx.strokeStyle = 'rgba(74, 255, 223, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 12, -PI * 0.5, -PI * 0.5 + TAU * ratio);
    ctx.stroke();
    ctx.restore();
  }

  // Шкала зарядки и расширяющаяся зона разрубающего удара Самурая (удержание ЛКМ)
  if (isP && e.state === 'charging' && (e.chargeTimer || 0) >= 0.14) {
    const chargeP = clamp(((e.chargeTimer || 0) - 0.14) / 0.72, 0, 1);
    if (showTelegraphs) {
      const chReach = lerp(92, 122, chargeP);
      const chArc = lerp(2.15, 2.35, chargeP);
      ctx.save();
      ctx.rotate(e.angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, chReach, -chArc * 0.5, chArc * 0.5);
      ctx.closePath();
      ctx.fillStyle = `rgba(74, 255, 223, ${(0.07 + chargeP * 0.12).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = chargeP >= 0.95 ? 'rgba(146, 255, 236, 0.88)' : `rgba(116, 245, 228, ${(0.36 + chargeP * 0.42).toFixed(3)})`;
      ctx.lineWidth = chargeP >= 0.95 ? 2.2 : 1.5;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = chargeP >= 0.95 ? 'rgba(74, 255, 223, 0.95)' : 'rgba(130, 245, 228, 0.78)';
    ctx.lineWidth = chargeP >= 0.95 ? 3.6 : 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 11, -PI * 0.5, -PI * 0.5 + TAU * chargeP);
    ctx.stroke();
    ctx.restore();
  }

  // Подсветка оглушения
  if (e.state === 'stagger') {
    const pulse = 0.5 + 0.5 * Math.sin(gameTime * 22);
    ctx.strokeStyle = `rgba(244, 209, 112, ${0.45 + pulse * 0.4})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 9 + pulse * 3, 0, TAU);
    ctx.stroke();
  }

  // Визуал каста Территории (1.6с) под игроком на полу: расширяющееся кольцо, вращающаяся печать и стягивающиеся линии
  if (isP && (e.jjkDomCastTimer || 0) > 0) {
    const castMax = Math.max(0.01, e.jjkDomCastMax || 1.6);
    const castProg = 1 - clamp(e.jjkDomCastTimer / castMax, 0, 1);
    const castCol = typeof getDomainClashColor === 'function' ? getDomainClashColor(e.jjkDomCastKind) : '#ffe07d';
    const castPulse = 0.72 + 0.28 * Math.sin(gameTime * 18);
    const ringR = lerp(e.radius + 14, e.radius + 54, castProg);

    ctx.save();
    // Мягкая энергетическая подложка (без shadowBlur)
    const cg = ctx.createRadialGradient(0, 0, 4, 0, 0, ringR + 8);
    cg.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    cg.addColorStop(0.55, 'rgba(18, 12, 24, 0.26)');
    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, ringR + 8, 0, TAU);
    ctx.fill();

    // Расширяющееся внешнее кольцо + контрастная тёмная подложка
    ctx.strokeStyle = 'rgba(10, 8, 14, 0.72)';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = castCol;
    ctx.globalAlpha = 0.78 + 0.22 * castPulse;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, TAU);
    ctx.stroke();

    // Вращающаяся магическая печать (два встречно-вращающихся многоугольника + рунные штрихи)
    const sealR = ringR * 0.76;
    ctx.save();
    ctx.rotate(gameTime * 2.2);
    ctx.strokeStyle = castCol;
    ctx.lineWidth = 1.7;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * TAU) / 6;
      const sx = Math.cos(a) * sealR;
      const sy = Math.sin(a) * sealR;
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.stroke();

    // Внутренний треугольник печати
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k * TAU) / 3;
      const sx = Math.cos(a) * sealR;
      const sy = Math.sin(a) * sealR;
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-gameTime * 1.7);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.56 + 0.24 * castProg;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k * TAU) / 3 + PI / 3;
      const sx = Math.cos(a) * sealR;
      const sy = Math.sin(a) * sealR;
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Стягивающиеся линии энергии к игроку
    ctx.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8 + gameTime * 0.9;
      const phase = (gameTime * 2.8 + k * 0.37) % 1;
      const rOuter = lerp(ringR + 18, e.radius + 8, phase);
      const rInner = Math.max(e.radius + 3, rOuter - 16);
      ctx.strokeStyle = k % 2 === 0 ? castCol : '#ffffff';
      ctx.globalAlpha = (1 - phase) * 0.85;
      ctx.lineWidth = k % 2 === 0 ? 2.1 : 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
      ctx.lineTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Тень под бойцом (при подбросе пружиной слегка сжимается)
  const springZ = e.springJumpZ || 0;
  const shadowShrink = springZ > 0.2 ? clamp(1 - springZ / 75, 0.62, 1) : 1;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(2, 6, (e.radius + 3) * shadowShrink, e.radius * 0.78 * shadowShrink, 0, 0, TAU);
  ctx.fill();

  // Подсветка-кольцо под ногами игроков в мультиплеере (чтобы легко отличать союзников от соперников)
  if (isP && gameMode !== 'solo') {
    const isMe = e.id === getMyPlayerId();
    const ringCol = isMe
      ? 'rgba(235, 213, 157, 0.62)'
      : gameMode === 'coop'
        ? e.palette === 'emerald'
          ? 'rgba(95, 205, 138, 0.65)'
          : 'rgba(110, 178, 232, 0.65)'
        : e.palette === 'emerald'
          ? 'rgba(238, 136, 72, 0.68)'
          : 'rgba(230, 74, 78, 0.68)';
    ctx.save();
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = isMe ? 2.4 : 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 4, e.radius + 7, (e.radius + 7) * 0.72, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Индикатор паралича (зелёное замедляющее кольцо)
  if ((e.slowTimer || 0) > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(155, 224, 122, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 5, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Дуга щита / магического барьера при блоке
  if ((isP && e.blocking) || (!isP && e.state === 'guard')) {
    const isParryWindow = isP && pHero && pHero.canParry && gameTime - e.blockStartTime <= 0.21;
    const isMagicBarrier = isP && e.heroClass === 'mage';
    ctx.save();
    ctx.rotate(e.angle);
    ctx.strokeStyle = isParryWindow
      ? 'rgba(247, 222, 138, 0.92)'
      : isMagicBarrier
        ? 'rgba(255, 126, 48, 0.82)'
        : 'rgba(142, 178, 214, 0.58)';
    ctx.lineWidth = isParryWindow ? 4 : isMagicBarrier ? 3.2 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 10, -1.15, 1.15);
    ctx.stroke();
    ctx.restore();
  }

  if (springZ > 0.2) {
    ctx.translate(0, -springZ);
    const airScale = 1 + springZ * 0.005;
    ctx.scale(airScale, airScale);
  }
  ctx.rotate(e.angle);
  const bob = Math.sin(e.stepPhase) * 1.4;
  const isGolem = !isP && e.archetype === 'bone_golem';
  const isRedDemon = isColossus && cStage >= 5;
  const isPaladinP3 = !isP && e.archetype === 'miniboss_paladin' && (e.paladinPhase || 1) >= 3;
  const bodyScale = isGolem || isRedDemon
    ? 2.45
    : isPaladinP3
      ? 1.78
      : isBoss
        ? 1.35
        : e.archetype === 'berserker'
          ? 1.12
          : e.archetype === 'assassin'
            ? 0.9
            : 1.0;

  // 1–5. Детализированная моделька бойца (плащ, оружие, щиты, доспехи, шлем/капюшон)
  let swordAngle = 0.55 * e.swingDir;
  let swordOffset = 10 * bodyScale;
  const dur = Math.max(0.01, e.stateDuration);
  if (e.state === 'windup') {
    const t = clamp(e.stateTimer / dur, 0, 1);
    swordAngle = lerp(0.55, 1.85, t) * e.swingDir;
    swordOffset = (e.attackType === 'heavy' ? 6 : 9) * bodyScale;
  } else if (e.state === 'active') {
    const t = clamp(e.stateTimer / dur, 0, 1);
    swordAngle = lerp(1.65, -1.45, t) * e.swingDir;
    swordOffset = 15 * bodyScale;
  } else if (e.state === 'recovery') {
    const t = clamp(e.stateTimer / dur, 0, 1);
    swordAngle = lerp(-1.45, 0.45, t) * e.swingDir;
    swordOffset = 10 * bodyScale;
  } else if (e.state === 'stagger') {
    swordAngle = 1.9 * e.swingDir;
    swordOffset = 6;
  }

  window.EntityRenderer.drawFighterBody(ctx, e, {
    isP: renderAsHero,
    pHero,
    pCol,
    eCol,
    weaponKind,
    isBoss,
    isColossus,
    cStage,
    isGolem,
    isRedDemon,
    isPaladinP3,
    bodyScale,
    bob,
    swordAngle,
    swordOffset,
    dur,
    gameTime,
    paladinThrownSpear
  });

  ctx.restore();

  // Надголовые подписи и полоски здоровья
  if (e.state !== 'dead') {
    const myId = getMyPlayerId();
    ctx.save();
    ctx.font = '700 10px Consolas, monospace';
    ctx.textAlign = 'center';
    if (isP && gameMode !== 'solo') {
      const isMe = e.id === myId;
      const label = isMe
        ? 'ВЫ'
        : gameMode === 'coop'
          ? `СОЮЗНИК (${e.id.toUpperCase()})`
          : `СОПЕРНИК (${e.id.toUpperCase()})`;
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillText(label, e.x + 1, e.y - 34);
      ctx.fillStyle = isMe
        ? '#ebd59d'
        : gameMode === 'coop'
          ? e.palette === 'emerald'
            ? '#7fd49e'
            : '#8cc2eb'
          : '#eb8a82';
      ctx.fillText(label, e.x, e.y - 35);

      if (!isMe) {
        const bw = 42;
        const pct = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(10, 9, 11, 0.82)';
        ctx.fillRect(e.x - bw * 0.5, e.y - 30, bw, 5);
        ctx.fillStyle = gameMode === 'coop' ? (e.palette === 'emerald' ? '#4fa872' : '#5694c4') : '#b92d31';
        ctx.fillRect(e.x - bw * 0.5 + 1, e.y - 29, (bw - 2) * pct, 3);
      }
    } else if (!isP && (enemies.length > 1 || isBoss || e.archetype === 'bone_golem')) {
      const bw = isBoss ? 64 : e.archetype === 'bone_golem' ? 86 : 44;
      const yOff = isBoss ? 44 : e.archetype === 'bone_golem' ? 68 : 34;
      const pct = clamp(e.hp / e.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(10, 9, 11, 0.84)';
      ctx.fillRect(e.x - bw * 0.5, e.y - yOff, bw, isBoss ? 6 : 5);
      ctx.fillStyle = isBoss ? '#d98a36' : e.archetype === 'bone_golem' ? '#c868e8' : '#b92d31';
      ctx.fillRect(e.x - bw * 0.5 + 1, e.y - yOff + 1, (bw - 2) * pct, isBoss ? 4 : 3);

      // Фиолетовая полоска щита Некроманта прямо под полоской ХП
      if (e.archetype === 'miniboss_necro' && (e.necroShieldInvuln || (e.necroShieldHp || 0) > 0)) {
        const shPct = e.necroShieldInvuln
          ? 1
          : clamp((e.necroShieldHp || 0) / Math.max(1, e.necroShieldMax || 50), 0, 1);
        ctx.fillStyle = 'rgba(16, 8, 26, 0.88)';
        ctx.fillRect(e.x - bw * 0.5, e.y - yOff + 7, bw, 4);
        ctx.fillStyle = e.necroShieldInvuln ? '#d48cff' : '#9b4dff';
        ctx.fillRect(e.x - bw * 0.5 + 1, e.y - yOff + 8, (bw - 2) * shPct, 2);
      }
      // Золотая полоска щита Паладина при касте Копья Небес
      if (e.archetype === 'miniboss_paladin' && (e.paladinShieldHp || 0) > 0) {
        const shPct = clamp((e.paladinShieldHp || 0) / Math.max(1, e.paladinShieldMax || 100), 0, 1);
        ctx.fillStyle = 'rgba(24, 18, 6, 0.88)';
        ctx.fillRect(e.x - bw * 0.5, e.y - yOff + 7, bw, 4);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(e.x - bw * 0.5 + 1, e.y - yOff + 8, (bw - 2) * shPct, 2);
      }
    }
    // Полоса прогресса каста Территории (1.6с) над головой игрока — хорошо видна оппоненту!
    if (isP && (e.jjkDomCastTimer || 0) > 0) {
      const castMax = Math.max(0.01, e.jjkDomCastMax || 1.6);
      const castProg = 1 - clamp(e.jjkDomCastTimer / castMax, 0, 1);
      const castCol = typeof getDomainClashColor === 'function' ? getDomainClashColor(e.jjkDomCastKind) : '#ffe07d';
      const barW = 88;
      const barH = 7;
      const barX = e.x - barW * 0.5;
      const barY = e.y - 54;

      ctx.save();
      // Тёмная контрастная подложка и рамка
      ctx.fillStyle = 'rgba(10, 8, 14, 0.9)';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
      ctx.strokeStyle = castCol;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(barX - 1, barY - 1, barW + 2, barH + 2);

      // Заполнение прогресса
      const fillW = Math.max(0, barW * castProg);
      ctx.fillStyle = castCol;
      ctx.fillRect(barX, barY, fillW, barH);

      // Белый блик на передней кромке заполнения
      if (fillW > 2) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(barX + fillW - 2, barY, 2, barH);
      }

      // Контрастная подпись над полосой
      ctx.font = '800 10px Consolas, "Courier New", monospace';
      ctx.textAlign = 'center';
      const castTitle = 'РАСКРЫТИЕ ТЕРРИТОРИИ';
      ctx.fillStyle = 'rgba(8, 6, 12, 0.92)';
      ctx.fillText(castTitle, e.x + 1, barY - 4);
      ctx.fillText(castTitle, e.x - 1, barY - 4);
      ctx.fillStyle = castCol;
      ctx.fillText(castTitle, e.x, barY - 5);
      ctx.restore();
    }

    // Полоса прогресса зарядки новых усиленных техник (Годжо / Сукуна / Касимо)
    if (isP) {
      let chProg = 0;
      let chCol = '';
      let chTitle = '';
      if (e.state === 'gojo_blue_hold' && (e.gojoChargeTimer || 0) >= 0.2) {
        chProg = clamp((e.gojoChargeTimer - 0.2) / 0.7, 0, 1);
        chCol = '#5ce1ff';
        chTitle = 'ОРБИТАЛЬНЫЙ СИНИЙ';
      } else if (e.state === 'gojo_red_hold' && (e.gojoChargeTimer || 0) >= 0.2) {
        chProg = clamp((e.gojoChargeTimer - 0.2) / 0.6, 0, 1);
        chCol = '#ff4d6a';
        chTitle = 'ЗАРЯЖЕННЫЙ КРАСНЫЙ';
      } else if (e.state === 'gojo_r_hold' && (e.gojoChargeTimer || 0) >= 0.14) {
        chProg = clamp((e.gojoChargeTimer - 0.14) / 1.16, 0, 1);
        chCol = '#e879f9';
        chTitle = '200% ФИОЛЕТОВЫЙ';
      } else if (e.state === 'gojo_purple200_cast' && (e.superCastTimer || 0) > 0) {
        chProg = clamp(1 - (e.superCastTimer || 0) / Math.max(0.01, e.superCastMax || 1.3), 0, 1);
        chCol = '#e879f9';
        chTitle = '200% ФИОЛЕТОВЫЙ';
      } else if (e.state === 'gojo_e_hold' && (e.gojoChargeTimer || 0) >= 0.26) {
        chProg = clamp((e.gojoChargeTimer - 0.26) / 1.04, 0, 1);
        chCol = '#e879f9';
        chTitle = '200% ФИОЛЕТОВЫЙ';
      } else if (e.state === 'sukuna_storm_cast' && (e.superCastTimer || 0) > 0) {
        chProg = clamp(1 - (e.superCastTimer || 0) / Math.max(0.01, e.superCastMax || 1.3), 0, 1);
        chCol = '#ff2442';
        chTitle = 'ШКВАЛ РАЗРЕЗОВ';
      } else if (e.state === 'sukuna_e_hold' && (e.sukunaStormCharge || 0) >= 0.26) {
        chProg = clamp((e.sukunaStormCharge - 0.26) / 1.04, 0, 1);
        chCol = '#ff2442';
        chTitle = 'ШКВАЛ РАЗРЕЗОВ';
      } else if (e.state === 'kashimo_rmb_hold' && (e.kashimoChargeTimer || 0) >= 0.22) {
        chProg = clamp((e.kashimoChargeTimer - 0.22) / 0.63, 0, 1);
        chCol = '#c084fc';
        chTitle = 'ФИОЛЕТОВАЯ МОЛНИЯ 180°';
      } else if (e.state === 'mahito_worm_cast' && (e.superCastTimer || 0) > 0) {
        chProg = clamp(1 - (e.superCastTimer || 0) / Math.max(0.01, e.superCastMax || 0.85), 0, 1);
        chCol = '#c084fc';
        chTitle = 'ТРАНСФИГУРАЦИЯ ЧЕРВЯ';
      }
      if (chTitle) {
        const barW = 84;
        const barH = 6;
        const barX = e.x - barW * 0.5;
        const barY = e.y - 52;
        ctx.save();
        ctx.fillStyle = 'rgba(10, 8, 14, 0.9)';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.strokeStyle = chCol;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = chCol;
        ctx.fillRect(barX, barY, barW * chProg, barH);
        ctx.font = '800 9.5px Consolas, "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(8, 6, 12, 0.92)';
        ctx.fillText(chTitle, e.x + 1, barY - 4);
        ctx.fillStyle = chCol;
        ctx.fillText(chTitle, e.x, barY - 5);
        ctx.restore();
      }
    }

    if ((e.slimeTimer || 0) > 0) {
      const pulse = 0.65 + 0.35 * Math.sin(gameTime * 16);
      ctx.fillStyle = `rgba(216, 180, 254, ${pulse})`;
      ctx.fillText(`СЛИЗЕНЬ (${e.slimeTimer.toFixed(1)}с)`, e.x, e.y - 48);
    } else if (isP && (e.gojoBrainOverheatTimer || 0) > 0) {
      const pulse = 0.65 + 0.35 * Math.sin(gameTime * 20);
      ctx.fillStyle = `rgba(255, 86, 112, ${pulse})`;
      ctx.fillText(`ПЕРЕГРЕВ МОЗГА! (${e.gojoBrainOverheatTimer.toFixed(1)}с)`, e.x, e.y - 48);
    } else if (isP && (e.sukunaExhaustTimer || 0) > 0) {
      const pulse = 0.65 + 0.35 * Math.sin(gameTime * 18);
      ctx.fillStyle = `rgba(255, 96, 120, ${pulse})`;
      ctx.fillText(`ИСТОЩЕНИЕ ХРАМА! (${e.sukunaExhaustTimer.toFixed(1)}с)`, e.x, e.y - 48);
    } else if (isP && (e.kashimoInvertTimer || 0) > 0) {
      const pulse = 0.65 + 0.35 * Math.sin(gameTime * 24);
      ctx.fillStyle = `rgba(122, 239, 255, ${pulse})`;
      ctx.fillText(`ПЕРЕВОРОТ 180°! (${e.kashimoInvertTimer.toFixed(1)}с)`, e.x, e.y - 48);
    } else if (isP && ((e.invertTimer || 0) > 0 || (e.invertControlTimer || 0) > 0 || (e.gojoReverseTimer || 0) > 0)) {
      const pulse = 0.65 + 0.35 * Math.sin(gameTime * 22);
      ctx.fillStyle = (e.invertControlTimer || 0) > 0 ? `rgba(96, 239, 255, ${pulse})` : `rgba(214, 134, 255, ${pulse})`;
      ctx.fillText('ИНВЕРСИЯ!', e.x, e.y - 46);
    } else if (isP && (e.disorientTimer || 0) > 0) {
      const pulse = 0.65 + 0.35 * Math.sin(gameTime * 18);
      ctx.fillStyle = `rgba(255, 224, 102, ${pulse})`;
      ctx.fillText('ДЕЗОРИЕНТАЦИЯ!', e.x, e.y - 46);
    }
    // Стаки души Махито (1..6/7) — фиолетовые метки над целью
    if ((e.mahitoStacks || 0) > 0) {
      const my = isBoss || e.archetype === 'bone_golem' ? e.y - 60 : e.y - 46;
      ctx.fillStyle = '#d8b4fe';
      ctx.fillText(`ДУША ${e.mahitoStacks}/7`, e.x, my);
    }
    // Стаки «Раны» Самурая (1/3, 2/3) — бирюзовые метки над целью
    if ((e.samuraiStacks || 0) > 0) {
      const sy = isBoss || e.archetype === 'bone_golem' ? e.y - 54 : e.y - 42;
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = k < e.samuraiStacks ? '#4affdf' : 'rgba(20, 45, 48, 0.75)';
        ctx.beginPath();
        ctx.arc(e.x + (k - 1) * 9, sy, 3.2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}


function drawAiDebugOverlay() {
  if (!showAiDebug) return;
  const me = getMyPlayer();
  if (!me) return;
  ctx.save();

  ctx.strokeStyle = 'rgba(130, 178, 224, 0.35)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(me.x, me.y);
  ctx.arc(me.x, me.y, 92, me.angle - 1.22, me.angle + 1.22);
  ctx.closePath();
  ctx.stroke();

  for (const e of enemies) {
    if (e.state === 'dead') continue;
    ctx.strokeStyle = 'rgba(232, 168, 92, 0.24)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(me.x, me.y, e.desiredDist, 0, TAU);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = '#f0a65c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + e.vx * 0.45, e.y + e.vy * 0.45);
    ctx.stroke();

    ctx.font = '11px Consolas, monospace';
    ctx.fillStyle = '#f2cfa0';
    ctx.textAlign = 'center';
    ctx.fillText(`AI: ${e.aiMode} | ST: ${Math.round(e.stamina)}`, e.x, e.y + 34);
  }

  ctx.restore();
}

// ============================================================================
// УНИКАЛЬНЫЕ DARK-FANTASY SVG-ИКОНКИ ПАНЕЛИ УМЕНИЙ ДЛЯ ВСЕХ 7 ГЕРОЕВ
// ============================================================================
const HERO_HUD_ICONS = {
  knight: {
    // Полуторный рыцарский меч
    lmb:
      '<path fill="currentColor" d="M19.8 3.2 L20.8 4.2 L12.3 13.7 L14.8 16.2 L13.4 17.6 L10.8 15 L6.7 19.1 L7.6 20 L6.2 21.4 L2.6 17.8 L4 16.4 L4.9 17.3 L9 13.2 L6.4 10.6 L7.8 9.2 L10.3 11.7 L18.8 3.2 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.1" stroke-linecap="round" opacity="0.55" d="M11.6 12.4 L18.2 5.8"/>',
    // Рыцарский щит
    rmb:
      '<path fill="currentColor" d="M12 2.4 L19.6 5.5 V11.7 C19.6 16.6 16.4 20.1 12 21.8 C7.6 20.1 4.4 16.6 4.4 11.7 V5.5 Z M12 4.8 L6.6 7 V11.7 C6.6 15.2 8.9 17.9 12 19.3 C15.1 17.9 17.4 15.2 17.4 11.7 V7 Z"/>' +
      '<path fill="currentColor" opacity="0.82" d="M11.2 6.8 H12.8 V10.6 H15.8 V12.2 H12.8 V16.9 H11.2 V12.2 H8.2 V10.6 H11.2 Z"/>',
    // Таран щитом
    skill:
      '<path fill="currentColor" d="M14.2 3.4 L20.4 6 V11.6 C20.4 15.8 17.7 19 14.2 20.6 C10.7 19 8.2 15.8 8.2 11.6 V6 Z M14.2 5.7 L10.3 7.3 V11.6 C10.3 14.6 12 16.9 14.2 18.2 C16.4 16.9 18.3 14.6 18.3 11.6 V7.3 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M2.5 8.5 H6.8 M1.8 12 H6.4 M2.8 15.5 H7"/>' +
      '<path stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.85" d="M21.2 7.2 C22.5 9.8 22.5 14.2 21.2 16.8"/>'
  },
  assassin: {
    // Парные изогнутые кинжалы
    lmb:
      '<path fill="currentColor" d="M4.2 3.2 C7.8 4.4 11.6 7.5 14.6 11.8 L16.2 10.6 L17.3 11.9 L15.6 13.4 L18.4 16.7 L16.9 18 L14 14.7 L12.4 16 L11.3 14.7 L12.8 13.4 C9.6 10.2 6.6 7 4.2 3.2 Z"/>' +
      '<path fill="currentColor" d="M19.8 3.2 C16.2 4.4 12.4 7.5 9.4 11.8 L7.8 10.6 L6.7 11.9 L8.4 13.4 L5.6 16.7 L7.1 18 L10 14.7 L11.6 16 L12.7 14.7 L11.2 13.4 C14.4 10.2 17.4 7 19.8 3.2 Z"/>',
    // Скрещённые клинки парирования с искрой
    rmb:
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4.5 19.5 L18.5 5.5 M19.5 19.5 L5.5 5.5"/>' +
      '<path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M5.5 15.5 L8.5 18.5 M18.5 15.5 L15.5 18.5"/>' +
      '<path fill="currentColor" d="M12 2.4 L13.1 6.1 L16.8 7.2 L13.1 8.3 L12 12 L10.9 8.3 L7.2 7.2 L10.9 6.1 Z"/>',
    // Теневой рывок / призрачный клинок
    skill:
      '<path fill="currentColor" d="M21 4.2 L12.8 14.2 L14.8 16.2 L13.4 17.6 L10.8 15 L7.5 18.3 L5.7 16.5 L9 13.2 L6.4 10.6 L7.8 9.2 L9.8 11.2 L19.8 3 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.72" d="M2.6 14.5 C5 10.5 8.5 7.2 13.2 5.2"/>' +
      '<path stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.5" d="M4.2 19.6 C8.5 18.5 13 15.8 17.2 11.8"/>'
  },
  spearman: {
    // Длинное боевое копьё
    lmb:
      '<path fill="currentColor" d="M20.6 3.4 L18.2 10.2 L15.8 8.2 L13.8 5.8 Z"/>' +
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M3.6 20.4 L15.6 8.4"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M12.2 7.6 L16.4 11.8"/>' +
      '<path fill="currentColor" opacity="0.72" d="M11.6 12.4 L9.2 14.8 L11.4 15.4 L12.6 13.4 Z"/>',
    // Копьё в защитной стойке / отражении
    rmb:
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4.5 19.5 L18.5 5.5"/>' +
      '<path fill="currentColor" d="M20.8 3.2 L19.2 8.2 L15.8 4.8 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" d="M6.2 6.8 C9.8 4.2 14.8 4.4 17.8 7.4 C20.4 10 20.6 14.5 18 18"/>' +
      '<path stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.65" d="M8.8 9.2 C11.4 7.6 14.6 8.2 16 10.8"/>',
    // Пронзающий вихревой выпад
    skill:
      '<path fill="currentColor" d="M21.4 12 L15.2 8.4 L16.4 12 L15.2 15.6 Z"/>' +
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M2.6 12 H16.6"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.82" d="M6.5 6.8 C10.2 5.4 13.8 6.4 15.8 8.8 M6.5 17.2 C10.2 18.6 13.8 17.6 15.8 15.2"/>' +
      '<path stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.55" d="M3.5 9.2 C6.5 8.4 9.5 8.8 11.8 10 M3.5 14.8 C6.5 15.6 9.5 15.2 11.8 14"/>'
  },
  berserker: {
    // Двуручная боевая секира
    lmb:
      '<path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M12 3.2 V21"/>' +
      '<path fill="currentColor" d="M12 5.2 C15.2 4.6 18.4 5.8 20.4 8.2 C19.2 11.6 16.4 14 12 13.4 Z"/>' +
      '<path fill="currentColor" d="M12 5.2 C8.8 4.6 5.6 5.8 3.6 8.2 C4.8 11.6 7.6 14 12 13.4 Z"/>' +
      '<path fill="currentColor" d="M10.4 18.6 H13.6 V21.2 H10.4 Z"/>',
    // Тяжёлая секира в защитном блоке
    rmb:
      '<path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M9.5 3.6 V20.6"/>' +
      '<path fill="currentColor" d="M9.5 5.4 C13.2 5 16.2 6.6 17.6 9.6 C16.2 12.8 13.2 14.4 9.5 14 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" d="M18.2 5.2 C21.2 8.8 21.2 15.2 18.2 18.8"/>' +
      '<path stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.65" d="M15.8 7.5 C17.6 10 17.6 14 15.8 16.5"/>',
    // Пылающая ярость / вихрь берсерка
    skill:
      '<path fill="currentColor" d="M12 2.4 C14.6 5.4 16.6 7.8 16.2 11.2 C17.4 10.4 18.2 9.2 18.4 7.8 C20.2 10.4 20.2 14.6 17.8 17.4 C16.2 19.4 14.2 20.4 12 20.8 C9.8 20.4 7.8 19.4 6.2 17.4 C3.8 14.6 3.8 10.4 5.6 7.8 C5.8 9.2 6.6 10.4 7.8 11.2 C7.4 7.8 9.4 5.4 12 2.4 Z M12 11.2 C10.4 13.2 9.8 15 10.8 16.8 C11.4 17.6 12.6 17.6 13.2 16.8 C14.2 15 13.6 13.2 12 11.2 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.72" d="M3.2 18.6 C6.2 21.4 17.8 21.4 20.8 18.6"/>'
  },
  archer: {
    // Боевой лук со стрелой
    lmb:
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" d="M6.4 4.2 C12.4 5.6 15.6 9.2 16.6 15.8 C16.8 17.2 16.6 18.6 15.8 19.8"/>' +
      '<path stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.72" d="M6.4 4.2 L15.8 19.8"/>' +
      '<path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M4.2 19.8 L19.6 4.4"/>' +
      '<path fill="currentColor" d="M21 3 L19.4 8.2 L15.8 4.6 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M4.2 19.8 L7.4 19.8 M4.2 19.8 L4.2 16.6"/>',
    // Веер из 3 стрел
    rmb:
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M4.4 19.6 L19.2 4.8 M4.4 19.6 L19.8 12.2 M4.4 19.6 L11.8 4.2"/>' +
      '<path fill="currentColor" d="M20.6 3.4 L19.2 7.8 L16.2 4.8 Z"/>' +
      '<path fill="currentColor" d="M21.4 11.5 L17.6 14.6 L17.2 10.6 Z"/>' +
      '<path fill="currentColor" d="M12.5 2.6 L13.4 6.8 L9.4 6.4 Z"/>',
    // Теневой клон (двойной силуэт)
    skill:
      '<circle cx="9" cy="6.6" r="2.6" fill="currentColor"/>' +
      '<path fill="currentColor" d="M4.2 19.2 C4.5 14.8 6.4 12.4 9 12.4 C11.6 12.4 13.5 14.8 13.8 19.2 Z"/>' +
      '<circle cx="15.8" cy="7.4" r="2.3" stroke="currentColor" stroke-width="1.5" fill="none" opacity="0.78"/>' +
      '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.78" d="M13.6 18.8 C13.9 15.2 15.2 13.2 16.8 13.2 C18.8 13.2 20 15.2 20.2 18.8"/>' +
      '<path stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.68" d="M11 20.8 H15.6 M13.8 19.4 L15.8 20.8 L13.8 22"/>'
  },
  mage: {
    // Огненный посох с горящим навершием
    lmb:
      '<path stroke="currentColor" stroke-width="2.1" stroke-linecap="round" d="M4.6 20.4 L13.8 11.2"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" d="M12.2 9.4 C11.8 6.8 13.6 4.4 16.4 4.2 C18.8 4 20.4 5.8 19.8 8.2 C19.3 10.2 17.4 11.8 15 11.8"/>' +
      '<path fill="currentColor" d="M16.5 2.4 C18.1 4.2 18.8 5.6 18.4 7.4 C17.9 8.8 16.6 9.4 15.4 9 C14.2 8.5 13.8 7.2 14.5 5.8 C15 4.8 15.8 3.8 16.5 2.4 Z"/>',
    // Пылающая стена магмы (полукруглая дуга барьера + языки лавы)
    rmb:
      '<path stroke="currentColor" stroke-width="2.8" stroke-linecap="round" fill="none" d="M3.4 17.6 C4.8 11.2 8.2 8.4 12 8.4 C15.8 8.4 19.2 11.2 20.6 17.6"/>' +
      '<path fill="currentColor" d="M12 2.4 C13.5 4.6 14 6.2 13.2 7.8 C12.5 8.8 11.5 8.8 10.8 7.8 C10 6.2 10.5 4.6 12 2.4 Z"/>' +
      '<path fill="currentColor" opacity="0.88" d="M6.4 5.6 C7.6 7.2 8 8.6 7.4 10 C6.8 10.8 5.8 10.6 5.4 9.6 C5 8.4 5.4 7 6.4 5.6 Z"/>' +
      '<path fill="currentColor" opacity="0.88" d="M17.6 5.6 C18.6 7 19 8.4 18.6 9.6 C18.2 10.6 17.2 10.8 16.6 10 C16 8.6 16.4 7.2 17.6 5.6 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.58" d="M6.4 18.4 C8 14.8 10 13.6 12 13.6 C14 13.6 16 14.8 17.6 18.4"/>',
    // Огненная вспышка (сияющий взрыв пламени)
    skill:
      '<path fill="currentColor" d="M12 2.2 L14.1 8.1 L20.2 6.2 L16.2 11.2 L21.8 12.8 L15.8 14.6 L18.4 20.2 L12.8 16.4 L12 21.8 L10.2 16.2 L4.8 19.4 L8.2 14.2 L2.2 12 L8.2 10.2 L5.2 4.8 L10.4 8.2 Z"/>' +
      '<circle cx="12" cy="12" r="2.4" fill="#121012"/>'
  },
  samurai: {
    // Изогнутая катана
    lmb:
      '<path fill="currentColor" d="M20.6 3.4 C17.6 7.6 14.2 11.2 10.2 14.4 L12.2 16.2 L11 17.4 L9 15.6 L5.2 19.6 L3.6 18 L7.4 14.1 L5.6 12.4 L6.8 11.2 L8.6 12.8 C12.4 9.6 16 6.4 19.6 2.6 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.6" d="M6.4 15.2 L4.6 17"/>',
    // Клинок катаны с дугой парирования / иайдо
    rmb:
      '<path fill="currentColor" d="M19.8 4.4 C16.6 8.4 13 11.8 8.8 14.8 L10.4 16.4 L9.2 17.6 L7.4 15.9 L4.4 19 L3 17.6 L6 14.5 L4.6 13.1 L5.8 11.9 L7.4 13.3 C11.4 10.3 15 7.1 18.8 3.4 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" d="M6.2 4.8 C11.8 3.4 17.4 6.2 19.6 11.6 C20.4 13.8 20.4 16.2 19.6 18.2"/>' +
      '<path fill="currentColor" d="M15.4 13.4 L16.4 15.6 L18.6 16.4 L16.4 17.2 L15.4 19.4 L14.4 17.2 L12.2 16.4 L14.4 15.6 Z"/>',
    // Рассекающий рывок катаны
    skill:
      '<path fill="currentColor" d="M4.2 18.8 C7.4 11.2 12.8 6.4 20.6 3.6 C16.4 8.6 12.4 13.4 8.4 19.4 C6.8 19.6 5.2 19.4 4.2 18.8 Z"/>' +
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M3 15.4 L19.4 6.2"/>' +
      '<path stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.72" d="M9.6 18.6 C14.2 17.2 18.2 14.2 20.6 9.8"/>'
  },
  gojo: {
    // Синий (сфера притяжения)
    lmb:
      '<circle cx="12" cy="12" r="5.2" fill="currentColor"/>' +
      '<circle cx="12" cy="12" r="8.6" stroke="currentColor" stroke-width="1.6" fill="none" stroke-dasharray="3 2.5"/>',
    // Красный (сфера отталкивания с лучами)
    rmb:
      '<circle cx="12" cy="12" r="4.8" fill="currentColor"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 2.5 V5.2 M12 18.8 V21.5 M2.5 12 H5.2 M18.8 12 H21.5 M5.3 5.3 L7.2 7.2 M16.8 16.8 L18.7 18.7 M18.7 5.3 L16.8 7.2 M7.2 16.8 L5.3 18.7"/>',
    // Безграничная Пустота (знак бесконечности / сфера космоса)
    skill:
      '<circle cx="12" cy="12" r="9.2" stroke="currentColor" stroke-width="1.6" fill="none" opacity="0.72"/>' +
      '<path stroke="currentColor" stroke-width="2.1" stroke-linecap="round" fill="none" d="M7.5 12 C7.5 9.8 9.8 9.8 12 12 C14.2 14.2 16.5 14.2 16.5 12 C16.5 9.8 14.2 9.8 12 12 C9.8 14.2 7.5 14.2 7.5 12 Z"/>'
  },
  sukuna: {
    // Перекрестье разрезов (Расщепление)
    lmb:
      '<path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M3.5 18.5 L20.5 5.5"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.82" d="M5.5 4.5 L18.5 19.5"/>' +
      '<path stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.6" d="M2.5 12 H21.5"/>',
    // Проклятый контрблок
    rmb:
      '<path stroke="currentColor" stroke-width="2.1" stroke-linecap="round" fill="none" d="M5.5 6.5 C9.8 3.6 15.2 4.2 18.4 8.2 C20.8 11.4 20.4 16.2 17.2 19.2"/>' +
      '<path stroke="currentColor" stroke-width="2.1" stroke-linecap="round" d="M4.5 18.5 L16.5 7.5"/>',
    // Зловещая Святыня (арка святыни)
    skill:
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" d="M3.2 7.8 C7.5 5.6 16.5 5.6 20.8 7.8 M5.5 11.2 H18.5 M7.2 11.2 V19.5 M16.8 11.2 V19.5 M12 11.2 V19.5"/>' +
      '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.7" d="M4 19.5 H20"/>'
  },
  mahoraga: {
    // Меч Истребления
    lmb:
      '<path fill="currentColor" d="M20.4 3.6 L12.2 14.2 L14.4 16.4 L12.8 18 L10.2 15.4 L6.4 19.4 L4.4 17.4 L8.4 13.6 L5.8 11 L7.4 9.4 L9.6 11.6 L19.2 2.6 Z"/>' +
      '<circle cx="10.4" cy="13.6" r="2.2" fill="#121012"/>',
    // Пролом Генерала (рывок-таран)
    rmb:
      '<path fill="currentColor" d="M21 12 L13.5 6.5 L15.2 12 L13.5 17.5 Z"/>' +
      '<path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M2.8 12 H15.6 M4.5 7.5 H10.5 M4.5 16.5 H10.5"/>',
    // Колесо Дхармы (8 спиц)
    skill:
      '<circle cx="12" cy="12" r="6.4" stroke="currentColor" stroke-width="2" fill="none"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 2.4 V21.6 M2.4 12 H21.6 M5.2 5.2 L18.8 18.8 M18.8 5.2 L5.2 18.8"/>'
  },
  itadori: {
    // Боевой кулак с искрой Чёрной молнии
    lmb:
      '<path fill="currentColor" d="M7 9.5 C7 7.6 8.3 6.5 9.8 6.5 C10.4 6.5 10.9 6.8 11.3 7.2 C11.8 6.6 12.6 6.4 13.4 6.6 C14.1 6.8 14.6 7.3 14.9 7.8 C15.8 7.5 17 8.1 17.3 9.2 L17.6 13.8 C17.7 16.4 15.8 18.8 13.2 19.2 H9.8 C7.6 19.2 6.4 17.4 6.4 15.2 V11.4 C6.4 10.4 6.6 9.9 7 9.5 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M18.5 4.2 L20.8 6.5 M19.2 9.2 L21.8 8.4 M4.2 5.2 L6.4 7"/>',
    // Два кровавых копья (Манипуляция кровью)
    rmb:
      '<path fill="currentColor" d="M20.5 3.5 L16.2 10.2 L13.8 7.8 Z"/>' +
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4.2 19.8 L15.4 8.6"/>' +
      '<path fill="currentColor" opacity="0.82" d="M14.8 2.8 L11.4 8.2 L9.4 6.2 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity="0.82" d="M2.8 14.8 L10.6 7"/>',
    // Территория «Родной город» (силуэт арки / города)
    skill:
      '<path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none" d="M3 19.5 H21 M4.5 19.5 V10.5 L8.5 7.5 L12.5 10.5 V19.5 M12.5 13.5 H19.5 V19.5 M16 13.5 V7.5"/>' +
      '<circle cx="17.5" cy="5.5" r="2.2" fill="currentColor"/>'
  },
  toji: {
    // Кинжал / Проклятое копьё небес
    lmb:
      '<path fill="currentColor" d="M20.6 3.4 L13.4 13.8 L15.2 15.6 L13.8 17 L11.4 14.6 L7.2 18.8 L5.2 16.8 L9.4 12.6 L7 10.2 L8.4 8.8 L10.2 10.6 L19.4 2.6 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.7" d="M15.2 6.8 L17.6 9.2"/>',
    // Проклятый Червь (смена оружия)
    rmb:
      '<path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none" d="M5.5 17.5 C3.5 13.5 5.2 7.5 10.5 6.2 C15.2 5 19.2 8.2 18.5 13.2 C18 16.5 14.5 18.5 11.2 17.5"/>' +
      '<path fill="currentColor" d="M8.5 15.5 L13.2 17.2 L9.8 20.2 Z"/>',
    // Небесный рывок (молниеносный прорез)
    skill:
      '<path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M3 16.5 L19.5 6.5"/>' +
      '<path fill="currentColor" d="M21.4 5.4 L15.8 5.2 L18.4 10.2 Z"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.72" d="M3.5 11.5 L11.5 7.5 M7.5 18.5 L15.5 14.5"/>'
  },
  mahito: {
    // Ладонь трансфигурации души
    lmb:
      '<path fill="currentColor" d="M12 3.2 C13 3.2 13.7 4 13.7 5.2 V10.2 L15 6.4 C15.4 5.3 16.5 5 17.3 5.5 C18 6 18.2 7 17.8 8 L16.2 12.8 L17.6 10.8 C18.2 10 19.3 10 19.8 10.7 C20.3 11.4 20.1 12.4 19.5 13.2 L15.8 18.2 C14.6 19.8 13.1 20.6 11.2 20.6 C8.4 20.6 6.2 18.6 6 15.6 L5.6 10.2 C5.5 9.1 6.2 8.2 7.2 8.2 C8.1 8.2 8.8 8.9 8.9 9.8 L9.1 11.6 L9.3 5.6 C9.3 4.4 10.1 3.6 11 3.6 C11.4 3.6 11.7 3.4 12 3.2 Z"/>',
    // Территория «Самовоплощение совершенства» (сплетение рук / купол)
    rmb:
      '<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.8" fill="none"/>' +
      '<path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none" d="M7.5 15.5 C8.5 11.5 10.2 8.5 12 7.2 C13.8 8.5 15.5 11.5 16.5 15.5 M9.5 12.5 H14.5"/>' +
      '<circle cx="12" cy="12" r="2.1" fill="currentColor"/>',
    // Истинное обличье мгновенного убийства души (маска / швы)
    skill:
      '<path fill="currentColor" d="M12 2.8 C16.6 2.8 19.6 6.2 19.6 11.2 C19.6 15.8 16.4 20.2 12 21.4 C7.6 20.2 4.4 15.8 4.4 11.2 C4.4 6.2 7.4 2.8 12 2.8 Z M8.8 10.2 L10.8 11.6 L8.8 12.6 Z M15.2 10.2 L13.2 11.6 L15.2 12.6 Z"/>' +
      '<path stroke="#121012" stroke-width="1.4" stroke-linecap="round" d="M7.5 16.2 H16.5 M9.5 14.8 V17.6 M12 14.8 V17.6 M14.5 14.8 V17.6"/>'
  },
  kashimo: {
    // Посох Нёи с искрами молнии
    lmb:
      '<path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M4.2 19.8 L19.8 4.2"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" d="M7.2 6.5 L10.2 9.5 L8.2 11.5 L11.5 14.5 M13.5 9.5 L16.8 12.5 L14.8 14.5 L17.5 17.5"/>',
    // Разряд молнии (зигзаг)
    rmb:
      '<path fill="currentColor" d="M13.8 2.4 L5.4 13.2 H11.4 L9.8 21.6 L18.6 10.6 H12.6 Z"/>',
    // Мифический зверь: Янтарь (грозовая корона / разряд)
    skill:
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" d="M3.5 12 L7.5 6.5 L12 10.5 L16.5 6.5 L20.5 12 L16.5 17.5 L12 13.5 L7.5 17.5 Z"/>' +
      '<circle cx="12" cy="12" r="2.6" fill="currentColor"/>'
  },
  hakari: {
    // Азартные кулаки
    lmb:
      '<path fill="currentColor" d="M6.8 9.4 C6.8 7.6 8.2 6.4 9.8 6.4 C10.6 6.4 11.2 6.7 11.6 7.2 C12.1 6.5 12.9 6.3 13.8 6.5 C14.5 6.7 15.1 7.2 15.4 7.8 C16.3 7.5 17.4 8.2 17.6 9.4 L17.8 14.2 C17.8 16.8 15.9 19 13.3 19.4 H9.6 C7.5 19.4 6.2 17.6 6.2 15.3 V11.4 C6.2 10.4 6.4 9.9 6.8 9.4 Z"/>' +
      '<path stroke="#121012" stroke-width="1.4" stroke-linecap="round" d="M9.5 12.5 H14.5"/>',
    // Смена стойки (3 игральные кости / цикл)
    rmb:
      '<rect x="4.5" y="4.5" width="15" height="15" rx="3" stroke="currentColor" stroke-width="2" fill="none"/>' +
      '<circle cx="8.8" cy="8.8" r="1.4" fill="currentColor"/>' +
      '<circle cx="12" cy="12" r="1.4" fill="currentColor"/>' +
      '<circle cx="15.2" cy="15.2" r="1.4" fill="currentColor"/>',
    // Казино «7-7-7» (слот-машина)
    skill:
      '<rect x="3" y="5.5" width="18" height="13" rx="2.4" stroke="currentColor" stroke-width="1.9" fill="none"/>' +
      '<path stroke="currentColor" stroke-width="1.5" d="M9 5.5 V18.5 M15 5.5 V18.5"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" d="M5 9.5 H7.2 L5.6 14.5 M11 9.5 H13.2 L11.6 14.5 M17 9.5 H19.2 L17.6 14.5"/>'
  },
  yuta: {
    // Проклятая катана Юты
    lmb:
      '<path fill="currentColor" d="M20.8 3.2 L10.2 14.8 L12.4 17 L11 18.4 L8.4 15.8 L5.2 19.2 L3.4 17.4 L6.8 14.2 L4.4 11.8 L5.8 10.4 L8 12.6 L19.4 2.4 Z"/>',
    // Рика (когтистая печать проклятия)
    rmb:
      '<circle cx="12" cy="12" r="7.2" stroke="currentColor" stroke-width="2" fill="none"/>' +
      '<circle cx="9.6" cy="11.2" r="1.4" fill="currentColor"/>' +
      '<circle cx="14.4" cy="11.2" r="1.4" fill="currentColor"/>' +
      '<path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M8.5 15.2 Q12 17.4 15.5 15.2"/>',
    // Территория «Истинная и Взаимная Любовь» (перекрещённые катаны и кольцо)
    skill:
      '<circle cx="12" cy="12" r="8.2" stroke="currentColor" stroke-width="1.7" fill="none"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M7.5 16.5 L16.5 7.5 M16.5 16.5 L7.5 7.5"/>' +
      '<circle cx="12" cy="12" r="2.1" fill="currentColor"/>'
  },
  geto: {
    // Трёхсекционное облако (посох-нунчаки)
    lmb:
      '<path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M3.5 18.5 L8.5 13.5 M10.5 11.5 L13.5 8.5 M15.5 6.5 L20.5 3.5"/>' +
      '<circle cx="9.5" cy="12.5" r="1.4" fill="currentColor"/>' +
      '<circle cx="14.5" cy="7.5" r="1.4" fill="currentColor"/>',
    // Сфера поглощённого проклятого духа
    rmb:
      '<circle cx="12" cy="12" r="7.8" stroke="currentColor" stroke-width="2" fill="none"/>' +
      '<path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none" d="M7.5 12 C8.5 8.5 15.5 8.5 16.5 12 C15.5 15.5 8.5 15.5 7.5 12 Z"/>' +
      '<circle cx="12" cy="12" r="2.2" fill="currentColor"/>',
    // Территория «Утроба проклятий» (вихрь духов)
    skill:
      '<circle cx="12" cy="12" r="8.6" stroke="currentColor" stroke-width="1.8" fill="none"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" d="M12 5.2 C16.2 5.2 18.4 8.6 16.8 12.2 C15.4 15.4 11.2 16.8 8.2 14.8 C6.2 13.4 6.4 10.2 8.8 9.2"/>' +
      '<circle cx="12" cy="12" r="2" fill="currentColor"/>'
  },
  waxidd: {
    // Пороховая бомба с фитилём
    lmb:
      '<circle cx="11" cy="13.5" r="6.2" stroke="currentColor" stroke-width="2" fill="none"/>' +
      '<path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none" d="M15 9 C16.5 6.5 18.5 6 20 7"/>' +
      '<circle cx="20.2" cy="7.2" r="1.7" fill="currentColor"/>',
    // Невидимая мина / Липучка
    rmb:
      '<circle cx="12" cy="12" r="6.8" stroke="currentColor" stroke-width="2" fill="none"/>' +
      '<circle cx="12" cy="12" r="2.4" fill="currentColor"/>' +
      '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 2.8 V5 M12 19 V21.2 M2.8 12 H5 M19 12 H21.2"/>',
    // Взрывной Прыжок!
    skill:
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" d="M4 17 Q12 3 20 17"/>' +
      '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 13 L9 19 M12 13 L15 19 M12 13 V20"/>'
  },
  stylenismo: {
    // Гравитационный Залп
    lmb:
      '<circle cx="12" cy="12" r="5.2" fill="currentColor"/>' +
      '<ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-24 12 12)" stroke="currentColor" stroke-width="1.8" fill="none"/>',
    // Сжатие Пространства (ПКМ)
    rmb:
      '<rect x="5" y="5" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9"/>' +
      '<path d="M2 12 H6 M18 12 H22 M12 2 V6 M12 18 V22" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="12" cy="12" r="2.2" fill="currentColor"/>',
    // Дуга Искажения
    skill:
      '<path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none" d="M4 16 C8 6, 16 6, 20 16"/>' +
      '<circle cx="4" cy="16" r="1.8" fill="currentColor"/><circle cx="20" cy="16" r="1.8" fill="currentColor"/>'
  }
};

let lastHudHeroClass = null;

function updateHudHeroIcons(heroClass) {
  const key = HERO_HUD_ICONS[heroClass] ? heroClass : 'knight';
  if (lastHudHeroClass === key) return;
  lastHudHeroClass = key;

  const pack = HERO_HUD_ICONS[key];
  if (ui.slotWeaponIcon) ui.slotWeaponIcon.innerHTML = pack.lmb;
  if (ui.slotShieldIcon) ui.slotShieldIcon.innerHTML = pack.rmb;
  if (ui.slotSkillIcon) ui.slotSkillIcon.innerHTML = pack.skill;
  if (ui.inventoryPanel) ui.inventoryPanel.setAttribute('data-hero', key);
}

// ============================================================================
// СИНХРОНИЗАЦИЯ HUD И ЛОББИ
// ============================================================================
let _lastAlliesSig = null;

function renderSubBars(list, isAlly) {
  if (!list || list.length === 0) {
    if (_lastAlliesSig !== '') {
      _lastAlliesSig = '';
      ui.alliesList.classList.add('hidden');
      ui.alliesList.innerHTML = '';
    }
    return;
  }
  let sig = isAlly ? 'A|' : 'E|';
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    sig += `${p.id}:${p.name}:${Math.ceil(p.hp)}/${p.maxHp}:${p.state === 'dead' ? 1 : 0}:${p.palette || ''}|`;
  }
  if (sig === _lastAlliesSig) return;
  _lastAlliesSig = sig;
  ui.alliesList.classList.remove('hidden');
  ui.alliesList.innerHTML = list
    .map((p) => {
      const pct = clamp((p.hp / p.maxHp) * 100, 0, 100);
      const hpStr = p.state === 'dead' ? 'ПОВЕРЖЕН' : `${Math.ceil(p.hp)} / ${p.maxHp}`;
      const prefix = isAlly ? 'СОЮЗНИК' : 'СОПЕРНИК';
      const fillClass = !isAlly ? 'pvp-sub' : p.palette === 'emerald' ? 'emerald' : '';
      return `
        <div>
          <div class="ally-mini-row ${isAlly ? '' : 'enemy-sub'}">
            <span>${prefix} • ${p.name}</span>
            <span>${hpStr}</span>
          </div>
          <div class="bar-track ally-hp-track">
            <div class="bar-fill ally-hp-fill ${fillClass}" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function syncHud() {
  const me = getMyPlayer();
  const others = getOtherPlayers();
  if (!me) return;

  const hpPct = `${(me.hp / me.maxHp) * 100}%`;
  const stPct = `${(me.stamina / me.maxStamina) * 100}%`;
  ui.hpFill.style.width = hpPct;
  ui.hpTrail.style.width = hpPct;
  ui.hpText.textContent = `${Math.ceil(me.hp)} / ${me.maxHp}`;

  ui.playerRoleTag.textContent = net.isOnline()
    ? net.isHost()
      ? '[ХОСТ • P1]'
      : `[ГОСТЬ • ${me.id.toUpperCase()}]`
    : '';

  ui.staminaFill.style.width = stPct;
  ui.staminaTrail.style.width = stPct;
  ui.staminaText.textContent = `${Math.round(me.stamina)} / ${me.maxStamina}`;
  const usesCe = typeof usesCursedEnergy === 'function' && usesCursedEnergy(me.heroClass);
  if (ui.staminaLabel) {
    ui.staminaLabel.textContent = usesCe ? 'ПРОКЛЯТАЯ ЭНЕРГИЯ' : 'ВЫНОСЛИВОСТЬ';
  }
  ui.staminaFill.classList.toggle('cursed-energy', usesCe);
  ui.staminaFill.classList.toggle('exhausted', me.exhaustedTimer > 0);
  ui.exhaustedTag.classList.toggle('hidden', me.exhaustedTimer <= 0);

  if (gameMode === 'pvp' && others.length > 0) {
    ui.enemyPanel.classList.remove('boss-panel');
    if (ui.enemyShieldWrap) ui.enemyShieldWrap.classList.add('hidden');
    const mainOpp = others.find((p) => p.state !== 'dead') || others[0];
    const extraOpps = others.filter((p) => p.id !== mainOpp.id);

    ui.enemyName.textContent = mainOpp.name;
    if (ui.pvpHeatBadge) {
      const hasJjkInPvp = players.some((p) => isJjkHero(p));
      if (hasJjkInPvp && typeof getJjkPvpHeatState === 'function') {
        const heat = getJjkPvpHeatState(pvpElapsed);
        const mins = Math.floor(Math.max(0, pvpElapsed) / 60);
        const secs = Math.floor(Math.max(0, pvpElapsed) % 60);
        const timeStr = `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
        const healPct = Math.round(heat.healMult * 100);
        ui.pvpHeatBadge.classList.remove('hidden');
        ui.pvpHeatBadge.textContent =
          heat.phase === 1
            ? `${timeStr} • ${heat.phaseName.toUpperCase()}`
            : `${timeStr} • УРОН ×${heat.dmgMult.toFixed(2)} • ХИЛ ${healPct}%`;
        ui.pvpHeatBadge.className = `intent-badge ${heat.phase >= 3 ? 'danger' : heat.phase === 2 ? 'warn' : 'cursed'}`;
      } else {
        ui.pvpHeatBadge.classList.add('hidden');
      }
    }
    ui.matchBadge.classList.remove('hidden');
    ui.matchBadge.textContent = `СЧЁТ ${formatPvpScore(pvpScore, players.length)}`;
    ui.matchBadge.className = 'intent-badge gold';

    ui.enemyHpFill.style.width = `${(mainOpp.hp / mainOpp.maxHp) * 100}%`;
    ui.enemyHpTrail.style.width = `${(mainOpp.hp / mainOpp.maxHp) * 100}%`;
    ui.enemyStaminaFill.style.width = `${(mainOpp.stamina / mainOpp.maxStamina) * 100}%`;

    const oppLabel =
      mainOpp.state === 'dead'
        ? 'ПОВЕРЖЕН'
        : mainOpp.state === 'stagger'
          ? 'ОГЛУШЁН'
          : mainOpp.blocking
            ? 'В БЛОКЕ'
            : mainOpp.state === 'drinking'
              ? 'ПЬЁТ ЗЕЛЬЕ'
              : 'ДУЭЛЯНТ';
    ui.enemyIntent.textContent = oppLabel;
    ui.enemyIntent.className = `intent-badge ${mainOpp.state === 'stagger' ? 'stagger' : ''}`;

    renderSubBars(extraOpps, false);
  } else {
    const aliveEnemies = enemies.filter((e) => e.state !== 'dead' && !e.isGetoSpirit && !e.isFpSkeleton);
    const lead =
      aliveEnemies.find((e) => e.isBoss) ||
      aliveEnemies[0] ||
      enemies.find((e) => !e.isGetoSpirit && !e.isFpSkeleton);
    const isBossLead = !!(lead && lead.isBoss && lead.state !== 'dead');
    ui.enemyPanel.classList.toggle('boss-panel', isBossLead);
    if (ui.pvpHeatBadge) ui.pvpHeatBadge.classList.add('hidden');

    ui.matchBadge.classList.remove('hidden');
    const isMiniBossLead = !!(
      lead &&
      (lead.archetype === 'miniboss_necro' || lead.archetype === 'miniboss_paladin') &&
      lead.state !== 'dead'
    );
    ui.matchBadge.textContent =
      gameMode === 'training'
        ? 'ПОЛИГОН • ТРЕНИРОВКА'
        : isMiniBossLead
          ? `МИНИ-БОСС • ВОЛНА ${waveNumber}`
          : isBossLead
            ? `БОСС • ВОЛНА ${waveNumber}`
            : `ВОЛНА ${waveNumber} • ВРАГОВ: ${aliveEnemies.length}`;
    ui.matchBadge.className = isBossLead ? 'intent-badge danger' : 'intent-badge gold';

    if (lead) {
      if (lead.archetype === 'miniboss_necro') {
        const ph = lead.necroPhase || 1;
        const phTag = ph === 3 ? ` • ФИНАЛ (${lead.necroHitsLeft || 3} УД.)` : ph === 2 ? ' • ФАЗА II' : '';
        ui.enemyName.textContent = `★ ${lead.name}${phTag}`;
      } else if (lead.archetype === 'miniboss_paladin') {
        const ph = lead.paladinPhase || 1;
        const phTag = ph >= 3 ? ' • ВОСКРЕСШИЙ' : ph === 2 ? ' • ФАЗА II' : '';
        ui.enemyName.textContent = `★ ${lead.name}${phTag}`;
      } else if (lead.archetype === 'boss_knight') {
        const cst = lead.colossusStage || 1;
        const cTag =
          cst >= 5
            ? ' • ФИНАЛ (КРАСНЫЙ ДЕМОН)'
            : cst === 4
              ? lead.colossusDualSwords
                ? ' • ПАРНЫЕ МЕЧИ'
                : ' • ДЕМОН (30%)'
              : cst === 3
                ? ' • ДЕМОН ПЕПЛА'
                : cst === 2
                  ? ' • КРАСНЫЙ КОЛОСС'
                  : '';
        ui.enemyName.textContent = `★ ${lead.name}${cTag}`;
      } else {
        ui.enemyName.textContent = lead.isBoss
          ? `★ ${lead.name}${(lead.bossPhase || 1) >= 2 ? ' • ФАЗА II' : ''}`
          : lead.name;
      }
      const eHpPct = `${(lead.hp / lead.maxHp) * 100}%`;
      const eStPct = `${(lead.stamina / lead.maxStamina) * 100}%`;
      ui.enemyHpFill.style.width = eHpPct;
      ui.enemyHpTrail.style.width = eHpPct;
      ui.enemyStaminaFill.style.width = eStPct;
      ui.enemyIntent.textContent = lead.state === 'dead' ? 'ПОВЕРЖЕН' : lead.aiLabel;
      ui.enemyIntent.className = `intent-badge ${lead.state === 'dead' ? '' : lead.aiLabelTone}`;

      if (ui.enemyShieldWrap && ui.enemyShieldFill && ui.enemyShieldText) {
        const hasNecroShield =
          lead.state !== 'dead' &&
          lead.archetype === 'miniboss_necro' &&
          (lead.necroShieldInvuln || (lead.necroShieldHp || 0) > 0);
        const hasPaladinShield =
          lead.state !== 'dead' &&
          lead.archetype === 'miniboss_paladin' &&
          (lead.paladinShieldHp || 0) > 0;
        const hasColossusTotems =
          lead.state !== 'dead' && lead.archetype === 'boss_knight' && colossusTotems.length > 0;
        const hasShield = hasNecroShield || hasPaladinShield || hasColossusTotems;
        ui.enemyShieldWrap.classList.toggle('hidden', !hasShield);
        if (hasNecroShield) {
          if (lead.necroShieldInvuln) {
            ui.enemyShieldFill.style.width = '100%';
            ui.enemyShieldText.textContent = `НЕУЯЗВИМЫЙ ЩИТ (${Math.ceil(lead.necroShieldTimer || 0)}с)`;
          } else {
            const sMax = Math.max(1, lead.necroShieldMax || 50);
            const sCur = Math.max(0, lead.necroShieldHp || 0);
            ui.enemyShieldFill.style.width = `${clamp((sCur / sMax) * 100, 0, 100)}%`;
            ui.enemyShieldText.textContent = `ЩИТ: ${Math.ceil(sCur)} / ${sMax}`;
          }
        } else if (hasPaladinShield) {
          const sMax = Math.max(1, lead.paladinShieldMax || 100);
          const sCur = Math.max(0, lead.paladinShieldHp || 0);
          ui.enemyShieldFill.style.width = `${clamp((sCur / sMax) * 100, 0, 100)}%`;
          ui.enemyShieldText.textContent = `ЗОЛОТОЙ ЩИТ: ${Math.ceil(sCur)} / ${sMax}`;
        } else if (hasColossusTotems) {
          const totalT = lead.colossusStage === 4 ? 6 : 4;
          ui.enemyShieldFill.style.width = `${clamp((colossusTotems.length / totalT) * 100, 0, 100)}%`;
          ui.enemyShieldText.textContent = `БАРЬЕР ТОТЕМОВ: ОСТАЛОСЬ ${colossusTotems.length}`;
        }
      }
    } else if (ui.enemyShieldWrap) {
      ui.enemyShieldWrap.classList.add('hidden');
    }

    renderSubBars(gameMode === 'coop' ? others : [], true);
  }

  // Инвентарь (4 слота) — иконки, подписи и кулдауны обновляются под выбранного героя
  const meHero = window.HeroCatalog.getHero(me.heroClass);
  updateHudHeroIcons(meHero.id);
  const kb = window.GameSettings.get().keybinds;
  ui.slotWeaponName.textContent =
    meHero.id === 'toji'
      ? (me.tojiWeapon || 'dagger') === 'spear'
        ? 'Копьё Небес'
        : 'Кинжал'
      : meHero.weaponName;
  if (meHero.id === 'gojo') {
    const sepSuperGojo = window.GameSettings.get().separateSuperBtn !== false;
    const pCd = me.gojoPurpleCd || 0;
    const rCd = me.rmbCooldown || 0;
    const oCd = me.gojoOrbitCd || 0;
    ui.slotWeaponMeta.textContent = sepSuperGojo
      ? oCd > 0
        ? `ОРБ: ${oCd.toFixed(1)}с`
        : meHero.weaponMeta
      : pCd > 0
        ? `Ф: ${pCd.toFixed(1)}с`
        : rCd <= 0
          ? 'Л+П: ФИОЛ.'
          : meHero.weaponMeta;
  } else if (meHero.id === 'mahoraga' && (me.jjkAdaptStacks || 0) > 0) {
    ui.slotWeaponMeta.textContent = me.jjkPierceReady
      ? `ПРОБОЙ ${me.jjkAdaptStacks}/8`
      : `АДАПТ ${me.jjkAdaptStacks}/8`;
  } else if (meHero.id === 'itadori' && typeof hasActiveItadoriDomain === 'function' && hasActiveItadoriDomain(me)) {
    const bfCd = me.itadoriBfCd || 0;
    ui.slotWeaponMeta.textContent = bfCd <= 0 ? 'ЧЁРН. МОЛНИЯ!' : `ЧМ: ${bfCd.toFixed(1)}с`;
  } else if (meHero.id === 'toji') {
    if (me.tojiAwakened) {
      const lg = me.tojiAwakenLinger || 0;
      ui.slotWeaponMeta.textContent = lg > 0 && me.hp >= me.maxHp * 0.5 ? `ПРОБУЖД ${lg.toFixed(0)}с` : 'ПРОБУЖДЕНИЕ';
    } else {
      ui.slotWeaponMeta.textContent = (me.tojiWeapon || 'dagger') === 'spear' ? '33 ур.' : '23 ур.';
    }
  } else if (meHero.id === 'mahito') {
    ui.slotWeaponMeta.textContent =
      (me.mahitoTrueFormTimer || 0) > 0 ? `ИСТ. ${me.mahitoTrueFormTimer.toFixed(0)}с` : 'СЛИЗЕНЬ ×7';
  } else if (meHero.id === 'kashimo') {
    if ((me.kashimoAmberTimer || 0) > 0) {
      ui.slotWeaponMeta.textContent = `ЯНТАРЬ ${me.kashimoAmberTimer.toFixed(0)}с`;
    } else if ((me.kashimoExhaustTimer || 0) > 0) {
      ui.slotWeaponMeta.textContent = `ИСТОЩ. ${me.kashimoExhaustTimer.toFixed(1)}с`;
    } else {
      ui.slotWeaponMeta.textContent = me.kashimoAuraActive ? 'АУРА ВКЛ!' : '26 ур.';
    }
  } else if (meHero.id === 'hakari') {
    if ((me.hakariJackpotTimer || 0) > 0) {
      ui.slotWeaponMeta.textContent = `7-7-7 ${me.hakariJackpotTimer.toFixed(0)}с`;
    } else if ((me.hakariBuffTimer || 0) > 0) {
      ui.slotWeaponMeta.textContent = `КУШ ${me.hakariBuffTimer.toFixed(0)}с`;
    } else if ((me.hakariShieldHp || 0) > 0 && (me.hakariShieldTimer || 0) > 0) {
      ui.slotWeaponMeta.textContent = `ЩИТ ${Math.round(me.hakariShieldHp)}`;
    } else {
      ui.slotWeaponMeta.textContent = meHero.weaponMeta;
    }
  } else if (meHero.id === 'fallen_paladin') {
    if ((me.fpShieldHp || 0) > 0) {
      ui.slotWeaponMeta.textContent = `ЩИТ ${Math.round(me.fpShieldHp)}`;
    } else if ((me.fpSlamCd || 0) > 0.05) {
      ui.slotWeaponMeta.textContent = `РАСК. ${me.fpSlamCd.toFixed(1)}с`;
    } else {
      ui.slotWeaponMeta.textContent = meHero.weaponMeta;
    }
  } else if (meHero.id === 'yuta') {
    const tMeta = typeof getYutaTechMeta === 'function' ? getYutaTechMeta(me.yutaCopiedTech) : null;
    const qCd = me.yutaCopyCd || 0;
    if (qCd > 0) {
      ui.slotWeaponMeta.textContent = `Q: ${qCd.toFixed(1)}с`;
    } else if (tMeta) {
      ui.slotWeaponMeta.textContent = `Q: ${tMeta.shortName}`;
    } else {
      ui.slotWeaponMeta.textContent = 'ПКМ → Q';
    }
  } else if (meHero.id === 'geto') {
    const aliveSp = typeof getGetoAliveSpirits === 'function' ? getGetoAliveSpirits(me.id).length : 0;
    const swCd = me.getoSwapCd || 0;
    ui.slotWeaponMeta.textContent = swCd > 0 ? `ДУХ:${aliveSp} • П:${swCd.toFixed(0)}с` : `ДУХ:${aliveSp} • ПОДМ.`;
  } else if (meHero.id === 'waxidd') {
    const mineCount = typeof waxiddMines !== 'undefined' ? waxiddMines.filter((m) => m && m.ownerId === me.id).length : 0;
    const stCd = me.waxiddStickyCd || 0;
    ui.slotWeaponMeta.textContent = stCd > 0.05 ? `ЛИП. ${stCd.toFixed(1)}с` : `МИН: ${mineCount}/4`;
  } else if (meHero.id === 'stylenismo') {
    const oc = me.gravOrbCount || 0;
    ui.slotWeaponMeta.textContent = oc === 2 ? '3-Я: ВОРОНКА!' : `ЗАЛП ${oc}/3`;
  } else {
    ui.slotWeaponMeta.textContent = meHero.weaponMeta;
  }
  ui.slotShieldName.textContent =
    meHero.id === 'toji'
      ? (me.tojiWeapon || 'dagger') === 'spear'
        ? 'КОПЬЁ НЕБЕС'
        : 'КИНЖАЛ'
      : meHero.id === 'hakari'
        ? (me.hakariStanceTimer || 0) > 0
          ? me.hakariStance === 'pure'
            ? 'ЧИСТЫЙ'
            : me.hakariStance === 'mag'
              ? 'МАГИЯ'
              : 'ФИЗИКА'
          : 'СЛУЧ. СТОЙКА'
        : meHero.id === 'geto' && typeof getGetoSpiritCfg === 'function'
          ? `Q: ${getGetoSpiritCfg(me.getoSelectedSpirit || 0).shortName}`
          : meHero.offhandName;
  const isMagmaSlot = meHero.offhandKind === 'magma_wall';
  const isVolleySlot = meHero.offhandKind === 'volley';
  const isTojiSwapSlot = meHero.offhandKind === 'toji_swap';
  const isHakariStanceSlot = meHero.offhandKind === 'hakari_stance';
  const isJjkRmbCdSlot =
    meHero.offhandKind === 'gojo_red' ||
    meHero.offhandKind === 'maho_dash' ||
    meHero.offhandKind === 'sukuna_fuga' ||
    meHero.offhandKind === 'itadori_blood' ||
    meHero.offhandKind === 'mahito_domain' ||
    meHero.offhandKind === 'kashimo_bolt' ||
    meHero.offhandKind === 'yuta_rika' ||
    meHero.offhandKind === 'geto_summon' ||
    meHero.offhandKind === 'waxidd_mines' ||
    meHero.offhandKind === 'grav_focus';
  const hasRmbCd = isMagmaSlot || isVolleySlot || isJjkRmbCdSlot || isTojiSwapSlot || isHakariStanceSlot;
  ui.slotShield.classList.toggle('is-magma-slot', isMagmaSlot);
  if (meHero.id === 'kashimo' && (me.kashimoExhaustTimer || 0) > 0) {
    ui.slotShieldMeta.textContent = `ИСТОЩ ${me.kashimoExhaustTimer.toFixed(1)}с`;
    ui.slotShield.classList.add('on-cd');
    ui.slotShield.classList.remove('skill-special-ready', 'skill-ready');
  } else if (hasRmbCd && (me.rmbCooldown || 0) > 0) {
    ui.slotShieldMeta.textContent = `${me.rmbCooldown.toFixed(1)}с`;
    ui.slotShield.classList.add('on-cd');
    ui.slotShield.classList.remove('skill-special-ready', 'skill-ready');
  } else if (isTojiSwapSlot) {
    ui.slotShieldMeta.textContent = me.tojiAwakened ? 'ПРОБУЖДЕНИЕ' : 'ПКМ: СМЕНА';
    ui.slotShield.classList.remove('on-cd');
    ui.slotShield.classList.toggle('skill-special-ready', !!me.tojiAwakened);
    ui.slotShield.classList.toggle('skill-ready', !me.tojiAwakened);
  } else if (isHakariStanceSlot) {
    ui.slotShieldMeta.textContent =
      (me.hakariStanceTimer || 0) > 0 ? `${me.hakariStanceTimer.toFixed(1)}с` : 'ПКМ: СМЕНА';
    ui.slotShield.classList.remove('on-cd');
    ui.slotShield.classList.toggle('skill-special-ready', (me.hakariStanceTimer || 0) > 0);
    ui.slotShield.classList.toggle('skill-ready', (me.hakariStanceTimer || 0) <= 0);
  } else {
    ui.slotShieldMeta.textContent = isVolleySlot || isJjkRmbCdSlot ? 'Готово' : meHero.offhandMeta;
    ui.slotShield.classList.remove('on-cd');
    ui.slotShield.classList.toggle('skill-special-ready', isMagmaSlot);
    ui.slotShield.classList.toggle('skill-ready', isVolleySlot || isJjkRmbCdSlot);
  }
  ui.slotWeapon.classList.toggle('active', !me.blocking && me.state !== 'drinking');
  ui.slotShield.classList.toggle('blocking', me.blocking);

  if (ui.slotSkill) {
    const hasActiveClone =
      meHero.id === 'archer' && archerClones.some((c) => c.ownerId === me.id && c.hp > 0 && c.life > 0);
    const sepSuper = window.GameSettings.get().separateSuperBtn !== false;
    ui.slotSkillKey.textContent = window.GameSettings.formatKeyCode(kb.skill || 'KeyE');
    ui.slotSkillName.textContent = hasActiveClone ? 'Обмен' : meHero.skillName || 'Умение';
    if (!sepSuper && (meHero.id === 'gojo' || meHero.id === 'sukuna')) {
      ui.slotSkill.title =
        meHero.id === 'gojo'
          ? 'Клик E: Безграничная Пустота • Удержание E (1.3с): 200% Пустой Фиолетовый'
          : 'Клик E: Зловещее Святилище • Удержание E (1.3с): Шквал Мировых Разрезов';
    } else {
      ui.slotSkill.title = `Особое умение героя (${window.GameSettings.formatKeyCode(kb.skill || 'KeyE')})`;
    }
    const skCd = me.skillCooldown || 0;
    if (hasActiveClone) {
      ui.slotSkillMeta.textContent = 'НАЖМИ!';
      ui.slotSkill.classList.remove('on-cd', 'skill-ready');
      ui.slotSkill.classList.add('skill-swap');
    } else if (meHero.id === 'hakari' && (me.hakariJackpotTimer || 0) > 0) {
      ui.slotSkillMeta.textContent = `7-7-7 ${me.hakariJackpotTimer.toFixed(1)}с`;
      ui.slotSkill.classList.remove('on-cd', 'skill-ready');
      ui.slotSkill.classList.add('skill-swap');
    } else if (meHero.id === 'kashimo' && (me.kashimoAmberTimer || 0) > 0) {
      ui.slotSkillMeta.textContent = `ЯНТАРЬ ${me.kashimoAmberTimer.toFixed(1)}с`;
      ui.slotSkill.classList.remove('on-cd', 'skill-ready');
      ui.slotSkill.classList.add('skill-swap');
    } else if (meHero.id === 'mahito' && (me.mahitoTrueFormTimer || 0) > 0) {
      ui.slotSkillMeta.textContent = `ФОРМА ${me.mahitoTrueFormTimer.toFixed(1)}с`;
      ui.slotSkill.classList.remove('on-cd', 'skill-ready');
      ui.slotSkill.classList.add('skill-swap');
    } else if (meHero.id === 'yuta' && typeof hasActiveYutaDomain === 'function' && hasActiveYutaDomain(me)) {
      const yDom = jjkDomains.find((d) => d.kind === 'yuta_domain' && d.ownerId === me.id);
      ui.slotSkillMeta.textContent = `ЛЮБОВЬ ${(yDom ? yDom.timer : 0).toFixed(1)}с`;
      ui.slotSkill.classList.remove('on-cd', 'skill-ready');
      ui.slotSkill.classList.add('skill-swap');
    } else if (meHero.id === 'geto' && typeof hasActiveGetoDomain === 'function' && hasActiveGetoDomain(me)) {
      const gDom = jjkDomains.find((d) => d.kind === 'geto_domain' && d.ownerId === me.id);
      ui.slotSkillMeta.textContent = `УТРОБА ${(gDom ? gDom.timer : 0).toFixed(1)}с`;
      ui.slotSkill.classList.remove('on-cd', 'skill-ready');
      ui.slotSkill.classList.add('skill-swap');
    } else if (meHero.id === 'fallen_paladin' && (me.fpAscendTimer || 0) > 0) {
      ui.slotSkillMeta.textContent = 'БЛОК (УЛЬТА)';
      ui.slotSkill.classList.add('on-cd');
      ui.slotSkill.classList.remove('skill-ready', 'skill-swap');
    } else if (skCd > 0) {
      ui.slotSkillMeta.textContent = `${skCd.toFixed(1)}с`;
      ui.slotSkill.classList.add('on-cd');
      ui.slotSkill.classList.remove('skill-ready', 'skill-swap');
    } else {
      ui.slotSkillMeta.textContent =
        meHero.id === 'hakari' && (me.hakariPity || 0) > 0
          ? `ШАНС ${Math.round((0.22 + me.hakariPity) * 100)}%`
          : !sepSuper && (meHero.id === 'gojo' || meHero.id === 'sukuna')
            ? 'УДЕРЖ: СУПЕР'
            : 'Готово';
      ui.slotSkill.classList.remove('on-cd', 'skill-swap');
      ui.slotSkill.classList.add('skill-ready');
    }
  }

  // 4-й слот супер-приёмов (показывается при separateSuperBtn !== false для героев с супер-приёмом, а для Падшего Паладина — всегда)
  if (ui.slotSuper) {
    const sepSuper =
      window.GameSettings.get().separateSuperBtn !== false ||
      meHero.id === 'fallen_paladin' ||
      meHero.id === 'waxidd' ||
      meHero.id === 'stylenismo';
    const supCfg =
      sepSuper && typeof getJjkSuperSkillConfig === 'function' ? getJjkSuperSkillConfig(meHero.id) : null;
    if (!supCfg) {
      ui.slotSuper.classList.add('hidden');
    } else {
      ui.slotSuper.classList.remove('hidden');
      const keyLabel = window.GameSettings.formatKeyCode(kb.superSkill || 'KeyR');
      ui.slotSuperKey.textContent = keyLabel;
      ui.slotSuperName.textContent = supCfg.name;
      ui.slotSuper.title =
        meHero.id === 'fallen_paladin'
          ? `${supCfg.hint} [${keyLabel} / Q]`
          : meHero.id === 'gojo'
            ? `Клик [${keyLabel}]: Пустой Фиолетовый (КД 12с) • Удержание [${keyLabel}] (0.65с): 200% Фиолетовый (КД 60с)`
            : `${supCfg.hint} [${keyLabel}] (КД ${supCfg.cd}с)`;
      if (ui.slotSuperIcon && ui.slotSuperIcon.dataset.superIcon !== supCfg.icon) {
        ui.slotSuperIcon.dataset.superIcon = supCfg.icon;
        ui.slotSuperIcon.innerHTML = getJjkSuperIconPath(supCfg.icon);
      }
      const supCd = supCfg.getCd ? supCfg.getCd(me) : me.superSkillCd || 0;
      const isActive = supCfg.getActive ? !!supCfg.getActive(me) : false;
      const isBlocked =
        (meHero.id === 'yuta' && (me.yutaRikaCooldown || 0) > 0) ||
        (meHero.id === 'kashimo' && (me.kashimoExhaustTimer || 0) > 0) ||
        (meHero.id === 'mahito' && (me.mahitoExhaustTimer || 0) > 0) ||
        (meHero.id === 'geto' && (me.getoSuperExhaustTimer || 0) > 0) ||
        (meHero.id === 'gojo' && (me.gojoBrainOverheatTimer || 0) > 0) ||
        (meHero.id === 'sukuna' && (me.sukunaExhaustTimer || 0) > 0) ||
        (meHero.id === 'mahoraga' && (me.mahoragaExhaustTimer || 0) > 0) ||
        (meHero.id === 'hakari' && (me.hakariExhaustTimer || 0) > 0) ||
        (meHero.id === 'itadori' && (me.itadoriExhaustTimer || 0) > 0);

      if (meHero.id === 'fallen_paladin') {
        const ascT = me.fpAscendTimer || 0;
        const shards = Math.min(6, me.fpShards || 0);
        if (ascT > 0.05) {
          ui.slotSuperMeta.textContent = `${ascT.toFixed(1)}с`;
          ui.slotSuper.classList.remove('on-cd', 'skill-ready');
          ui.slotSuper.classList.add('skill-swap');
        } else if (shards >= 6) {
          ui.slotSuperMeta.textContent = '6/6 ГОТОВО!';
          ui.slotSuper.classList.remove('on-cd', 'skill-swap');
          ui.slotSuper.classList.add('skill-ready');
        } else {
          ui.slotSuperMeta.textContent = `${shards}/6 ОСК.`;
          ui.slotSuper.classList.add('on-cd');
          ui.slotSuper.classList.remove('skill-ready', 'skill-swap');
        }
      } else if (meHero.id === 'gojo' && !isActive && !isBlocked) {
        const pCd = me.gojoPurpleCd || 0;
        const p2Cd = me.gojoPurple200Cd || 0;
        if (pCd <= 0.05 && p2Cd <= 0.05) {
          ui.slotSuperMeta.textContent = 'Фиол. / 200%';
          ui.slotSuper.classList.remove('on-cd', 'skill-swap');
          ui.slotSuper.classList.add('skill-ready');
        } else if (pCd <= 0.05) {
          ui.slotSuperMeta.textContent = `Готов | ${Math.ceil(p2Cd)}с`;
          ui.slotSuper.classList.remove('on-cd', 'skill-swap');
          ui.slotSuper.classList.add('skill-ready');
        } else if (p2Cd <= 0.05) {
          ui.slotSuperMeta.textContent = `${pCd.toFixed(1)}с | 200%`;
          ui.slotSuper.classList.remove('on-cd', 'skill-swap');
          ui.slotSuper.classList.add('skill-ready');
        } else {
          ui.slotSuperMeta.textContent = `${pCd.toFixed(1)}с | ${Math.ceil(p2Cd)}с`;
          ui.slotSuper.classList.add('on-cd');
          ui.slotSuper.classList.remove('skill-ready', 'skill-swap');
        }
      } else if (isActive) {
        const activeT =
          meHero.id === 'mahito'
            ? me.mahitoWormTimer || 0
            : meHero.id === 'toji'
              ? me.tojiBlitzTimer || me.superCastTimer || 0
              : meHero.id === 'hakari'
                ? me.hakariGambleStanceTimer || me.hakariTripleTimer || 0
                : meHero.id === 'mahoraga'
                  ? me.state === 'mahoraga_leap'
                    ? Math.max(0, (me.stateDuration || 0.55) - (me.stateTimer || 0))
                    : me.superCastTimer || 0
                  : me.superCastTimer || 0;
        ui.slotSuperMeta.textContent = activeT > 0.05 ? `${activeT.toFixed(1)}с` : 'КАСТ!';
        ui.slotSuper.classList.remove('on-cd', 'skill-ready');
        ui.slotSuper.classList.add('skill-swap');
      } else if (supCd > 0.05) {
        ui.slotSuperMeta.textContent = `${supCd >= 10 ? Math.ceil(supCd) : supCd.toFixed(1)}с`;
        ui.slotSuper.classList.add('on-cd');
        ui.slotSuper.classList.remove('skill-ready', 'skill-swap');
      } else if (isBlocked) {
        ui.slotSuperMeta.textContent = meHero.id === 'yuta' ? `РИКА ${(me.yutaRikaCooldown || 0).toFixed(1)}с` : 'ПЕРЕГР.';
        ui.slotSuper.classList.add('on-cd');
        ui.slotSuper.classList.remove('skill-ready', 'skill-swap');
      } else {
        ui.slotSuperMeta.textContent = 'Готово';
        ui.slotSuper.classList.remove('on-cd', 'skill-swap');
        ui.slotSuper.classList.add('skill-ready');
      }
    }
  }

  if (ui.slotPotionKey) {
    ui.slotPotionKey.textContent = window.GameSettings.formatKeyCode(kb.potion || 'KeyF');
  }
  ui.slotPotion.classList.toggle('empty', me.potions <= 0);
  ui.slotPotion.classList.toggle('active', me.state === 'drinking');
  ui.potionCount.textContent = `×${me.potions}`;

  if (typeof renderHudBlessings === 'function') {
    renderHudBlessings(me);
  }

  renderJjkSlotBar(me);
  renderMahoAdaptHud(me);
  renderFpShardsHud(me);
  updateHudOcclusion();

  const inActiveOnlineMatch =
    hasStartedGame &&
    !gameOver &&
    !(typeof onlineLobby !== 'undefined' && onlineLobby.active) &&
    (net.isHost() || net.isGuest());
  const canSpectateBrowse = inActiveOnlineMatch && me.state === 'dead';
  if (ui.spectatorBar) {
    ui.spectatorBar.classList.toggle('hidden', !canSpectateBrowse);
  }
  if (ui.btnSpectatorEndVote && typeof matchEndVote !== 'undefined') {
    const voteActive = !!matchEndVote.active;
    const voteCd = Math.max(0, Math.ceil(matchEndVote.cooldown || 0));
    ui.btnSpectatorEndVote.disabled = !canSpectateBrowse || voteActive || voteCd > 0;
    if (voteActive) {
      ui.btnSpectatorEndVote.textContent = '🏳 Голосование идёт...';
    } else if (voteCd > 0) {
      ui.btnSpectatorEndVote.textContent = `🏳 Завершить бой (${voteCd}с)`;
    } else {
      ui.btnSpectatorEndVote.textContent = '🏳 Завершить бой';
    }
  }
  if (ui.endVoteBar && typeof matchEndVote !== 'undefined') {
    const showVoteBar = inActiveOnlineMatch && !!matchEndVote.active;
    ui.endVoteBar.classList.toggle('hidden', !showVoteBar);
    if (showVoteBar) {
      const totalPlayers = players.length;
      const yesCount = players.filter((pl) => matchEndVote.votes && matchEndVote.votes[pl.id] === true).length;
      const secLeft = Math.max(0, Math.ceil(matchEndVote.timer || 0));
      const initName = matchEndVote.initiatorName || 'Игрок';
      if (ui.endVoteText) {
        ui.endVoteText.textContent = `🏳 ${initName} предлагает завершить бой (${yesCount}/${totalPlayers}) • ${secLeft}с`;
      }
      const myId = getMyPlayerId();
      const iAgreed = !!(matchEndVote.votes && matchEndVote.votes[myId] === true);
      if (ui.endVoteActions) {
        ui.endVoteActions.classList.toggle('hidden', iAgreed);
      }
      if (ui.endVoteWaiting) {
        ui.endVoteWaiting.classList.toggle('hidden', !iAgreed);
      }
    }
  }
  if (
    !canSpectateBrowse &&
    typeof heroSelectBrowseOnly !== 'undefined' &&
    heroSelectBrowseOnly &&
    typeof closeHeroSelect === 'function'
  ) {
    closeHeroSelect();
  }
}

function getJjkSuperIconPath(iconKind) {
  switch (iconKind) {
    case 'fp_ascend':
      return '<path d="M12 2 L15 8 L22 9 L16.5 13.5 L18.5 21 L12 17 L5.5 21 L7.5 13.5 L2 9 L9 8 Z" fill="#c084fc" stroke="#f5d0fe" stroke-width="1.2"/>';
    case 'waxidd_barrage':
      return '<circle cx="12" cy="13" r="6.2" fill="#dc2626" stroke="#fca5a5" stroke-width="1.5"/><path d="M12 3 V7 M12 19 V22 M3 13 H6 M18 13 H21 M5.8 6.8 L8 9 M18.2 6.8 L16 9" stroke="#ff6b2b" stroke-width="2" stroke-linecap="round"/>';
    case 'stylenismo_blackhole':
      return '<circle cx="12" cy="12" r="8.6" fill="none" stroke="#9333ea" stroke-width="1.8" stroke-dasharray="6 3"/><ellipse cx="12" cy="12" rx="9.8" ry="4.2" transform="rotate(-22 12 12)" fill="none" stroke="#e879f9" stroke-width="1.8"/><circle cx="12" cy="12" r="4.4" fill="#070210" stroke="#fdf4ff" stroke-width="1.6"/>';
    case 'stylenismo_squeeze':
      return '<rect x="5" y="5" width="14" height="14" fill="none" stroke="#c084fc" stroke-width="2.1"/><path d="M2 12 H6 M18 12 H22 M12 2 V6 M12 18 V22" stroke="#f0abfc" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="2.6" fill="#e879f9"/>';
    case 'purple200':
      return '<circle cx="12" cy="12" r="8" fill="none" stroke="#c084fc" stroke-width="2.2"/><circle cx="12" cy="12" r="4" fill="#e9d5ff"/>';
    case 'storm':
      return '<path d="M4 20 L20 4 M4 10 L14 20 M10 4 L20 14" stroke="#ff425e" stroke-width="2.4" stroke-linecap="round"/>';
    case 'dragon':
      return '<path d="M14 2 L6 13 H12 L10 22 L19 10 H13 Z" fill="#c084fc" stroke="#f0c4ff" stroke-width="1"/>';
    case 'uzumaki':
      return '<path d="M12 12 m-8 0 a8 8 0 1 0 16 0 a6 6 0 1 0 -12 0 a4 4 0 1 0 8 0" fill="none" stroke="#c084fc" stroke-width="2.2" stroke-linecap="round"/>';
    case 'love_beam':
      return '<path d="M3 12 H21 M15 6 L21 12 L15 18" fill="none" stroke="#f472b6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="12" r="3" fill="#fbcfe8"/>';
    case 'blitz':
      return '<path d="M4 18 L12 6 L14 12 L20 4 L15 18 L11 13 Z" fill="#78e8ff"/>';
    case 'worm':
      return '<path d="M5 17 C6 9 11 6 15 9 C18 11 17 16 19 17" fill="none" stroke="#c084fc" stroke-width="4.2" stroke-linecap="round"/><circle cx="18.5" cy="16.5" r="2.2" fill="#f3e8ff"/>';
    case 'titan_leap':
      return '<path d="M5 19 L12 6 L19 19 M8 14 L12 10 L16 14" fill="none" stroke="#ff9248" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20 H20" stroke="#ffd166" stroke-width="2" stroke-linecap="round"/>';
    case 'gamble':
      return '<circle cx="12" cy="12" r="8" fill="none" stroke="#4ade80" stroke-width="2.2"/><path d="M8 12 H16 M12 8 V16" stroke="#facc15" stroke-width="2.2" stroke-linecap="round"/>';
    case 'divergent':
      return '<circle cx="12" cy="12" r="7.5" fill="none" stroke="#38bdf8" stroke-width="2.3"/><circle cx="12" cy="12" r="3.2" fill="#0f172a" stroke="#7dd3fc" stroke-width="1.6"/>';
    default:
      return '<path fill="currentColor" d="M12 2 L14.8 8.6 L22 9.4 L16.5 14 L18.2 21 L12 17.3 L5.8 21 L7.5 14 L2 9.4 L9.2 8.6 Z"/>';
  }
}

let cachedHudOcclusionEls = null;

function getHudOcclusionElements() {
  if (!cachedHudOcclusionEls) {
    cachedHudOcclusionEls = [
      ui.enemyPanel || document.getElementById('enemy-panel'),
      document.getElementById('vitals-panel'),
      ui.inventoryPanel || document.getElementById('inventory-panel'),
      ui.jjkSlotBar || document.getElementById('jjk-slot-bar'),
      ui.mahoAdaptHud || document.getElementById('maho-adapt-hud'),
      ui.fpShardsHud || document.getElementById('fp-shards-hud'),
      document.getElementById('blessings-bar'),
      ui.combatLog || document.getElementById('combat-log'),
      ui.controlsHint || document.getElementById('controls-hint'),
      ui.trainingPanel || document.getElementById('training-panel')
    ].filter(Boolean);
  }
  return cachedHudOcclusionEls;
}

function updateHudOcclusion() {
  const panels = getHudOcclusionElements();
  if (!panels.length) return;

  const isOverlayOpen =
    (ui.mainMenu && !ui.mainMenu.classList.contains('hidden')) ||
    (ui.heroSelectModal && !ui.heroSelectModal.classList.contains('hidden')) ||
    (ui.matchSetupModal && !ui.matchSetupModal.classList.contains('hidden')) ||
    (ui.heroDetailsModal && !ui.heroDetailsModal.classList.contains('hidden')) ||
    (ui.settingsModal && !ui.settingsModal.classList.contains('hidden')) ||
    (ui.progressModal && !ui.progressModal.classList.contains('hidden')) ||
    (ui.netModal && !ui.netModal.classList.contains('hidden')) ||
    (ui.altarModal && !ui.altarModal.classList.contains('hidden')) ||
    (ui.overlay && !ui.overlay.classList.contains('hidden'));

  if (isOverlayOpen || !canvas) {
    for (let i = 0; i < panels.length; i++) panels[i].classList.remove('hud-faded');
    return;
  }

  const rect = canvas.getBoundingClientRect();
  if (!rect || rect.width <= 0 || rect.height <= 0) {
    for (let i = 0; i < panels.length; i++) panels[i].classList.remove('hud-faded');
    return;
  }

  const scaleX = rect.width / CANVAS_W;
  const scaleY = rect.height / CANVAS_H;
  const scaleR = Math.max(scaleX, scaleY);

  const fighters = [];
  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    if (!p || p.state === 'dead') continue;
    fighters.push({
      x: rect.left + (p.x - cam.x) * scaleX,
      y: rect.top + (p.y - cam.y) * scaleY,
      r: Math.max(18, (p.radius || 18) * scaleR + 18)
    });
  }
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (!en || en.state === 'dead') continue;
    fighters.push({
      x: rect.left + (en.x - cam.x) * scaleX,
      y: rect.top + (en.y - cam.y) * scaleY,
      r: Math.max(18, (en.radius || 18) * scaleR + 18)
    });
  }

  for (let i = 0; i < panels.length; i++) {
    const el = panels[i];
    if (el.classList.contains('hidden') || el.offsetWidth <= 0 || el.offsetHeight <= 0) {
      el.classList.remove('hud-faded');
      continue;
    }
    const br = el.getBoundingClientRect();
    let occluded = false;
    for (let j = 0; j < fighters.length; j++) {
      const f = fighters[j];
      const cx = Math.max(br.left, Math.min(f.x, br.right));
      const cy = Math.max(br.top, Math.min(f.y, br.bottom));
      const dx = f.x - cx;
      const dy = f.y - cy;
      if (dx * dx + dy * dy <= f.r * f.r) {
        occluded = true;
        break;
      }
    }
    el.classList.toggle('hud-faded', occluded);
  }
}

// ============================================================================
// ПАНЕЛЬ МИНИ-КАРТОЧЕК ВЫБОРА ДУХОВ ГЕТО И ТЕХНИК ЮТЫ + АДАПТАЦИИ МАХОРАГИ
// ============================================================================
let lastJjkSlotBarSig = '';
let jjkSlotBarBound = false;
let lastMahoAdaptSig = '';

function getGetoSpiritSvg(kind) {
  switch (kind) {
    case 'samurai':
      // Рогатый шлем-кабуто Проклятого Самурая
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M7 11 L3 4 L12 9 Z M25 11 L29 4 L20 9 Z" fill="#facc15" stroke="#0d0a0c" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M6 19 C6 11.5 10.2 8 16 8 C21.8 8 26 11.5 26 19 L28 24 L22 25 L16 27 L10 25 L4 24 Z" fill="#3b1d5e" stroke="#0d0a0c" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M9 17 H23 V22 H9 Z" fill="#180d26" stroke="#a855f7" stroke-width="1.1"/>' +
        '<circle cx="12.5" cy="19.5" r="1.7" fill="#e879f9"/>' +
        '<circle cx="19.5" cy="19.5" r="1.7" fill="#e879f9"/>' +
        '<path d="M16 7 V15" stroke="#d8b4fe" stroke-width="1.4" stroke-linecap="round"/>' +
        '</svg>'
      );
    case 'heads':
      // 3 парящие проклятые головы-черепа
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="9.5" cy="18.5" r="5.5" fill="#7c3aed" stroke="#0d0a0c" stroke-width="1.4"/>' +
        '<circle cx="8" cy="18" r="1.2" fill="#f5d0fe"/><circle cx="11" cy="18" r="1.2" fill="#f5d0fe"/>' +
        '<circle cx="22.5" cy="18.5" r="5.5" fill="#7c3aed" stroke="#0d0a0c" stroke-width="1.4"/>' +
        '<circle cx="21" cy="18" r="1.2" fill="#f5d0fe"/><circle cx="24" cy="18" r="1.2" fill="#f5d0fe"/>' +
        '<circle cx="16" cy="12" r="6.6" fill="#c084fc" stroke="#0d0a0c" stroke-width="1.5"/>' +
        '<circle cx="13.8" cy="11.4" r="1.45" fill="#1a0b2e"/><circle cx="18.2" cy="11.4" r="1.45" fill="#1a0b2e"/>' +
        '<circle cx="13.8" cy="11.4" r="0.6" fill="#ffffff"/><circle cx="18.2" cy="11.4" r="0.6" fill="#ffffff"/>' +
        '<path d="M13.5 15.2 Q16 17.2 18.5 15.2" stroke="#1a0b2e" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
        '</svg>'
      );
    case 'mire':
      // Болотный дух с пузырями и тремя жёлтыми глазами
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M5 24 C4 16 8 8 16 8 C24 8 28 16 27 24 C24 27 20 25 16 26.5 C12 25 8 27 5 24 Z" fill="#10b981" stroke="#0d0a0c" stroke-width="1.5"/>' +
        '<path d="M8 21 C8 14 11.5 11 16 11 C20.5 11 24 14 24 21 Z" fill="#065f46" opacity="0.65"/>' +
        '<circle cx="11.5" cy="17" r="2.0" fill="#fde047" stroke="#0d0a0c" stroke-width="1"/>' +
        '<circle cx="16" cy="13.8" r="2.2" fill="#fde047" stroke="#0d0a0c" stroke-width="1"/>' +
        '<circle cx="20.5" cy="17" r="2.0" fill="#fde047" stroke="#0d0a0c" stroke-width="1"/>' +
        '<circle cx="8" cy="9" r="2.1" fill="#6ee7b7" stroke="#0d0a0c" stroke-width="1"/>' +
        '<circle cx="25" cy="10.5" r="1.6" fill="#6ee7b7" stroke="#0d0a0c" stroke-width="1"/>' +
        '</svg>'
      );
    case 'dragon':
      // Радужный Дракон
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M6 24 C8 16 12 10 19 8 C23 7 27 9.5 27 13.5 C27 17 23.5 18.5 19.5 17.5 C16.5 16.8 14.5 19.5 16 23.5 C17 26 21 26.5 25 25" fill="none" stroke="#0d0a0c" stroke-width="7.2" stroke-linecap="round"/>' +
        '<path d="M6 24 C8 16 12 10 19 8 C23 7 27 9.5 27 13.5 C27 17 23.5 18.5 19.5 17.5 C16.5 16.8 14.5 19.5 16 23.5 C17 26 21 26.5 25 25" fill="none" stroke="#38bdf8" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M18 6 L15 2.5 M22 6.5 L23.5 3" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="23.2" cy="11.2" r="1.5" fill="#fef08a" stroke="#0d0a0c" stroke-width="0.9"/>' +
        '<path d="M10 18 L13 15.5 M13 13 L16 11" stroke="#e0f2fe" stroke-width="1.4" stroke-linecap="round"/>' +
        '</svg>'
      );
    case 'kuchisake':
      // Проклятые ножницы Кутисакэ-онны
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M9 21 L25 5 L22 13 L13 22 Z" fill="#e2e8f0" stroke="#0d0a0c" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M23 21 L7 5 L10 13 L19 22 Z" fill="#cbd5e1" stroke="#0d0a0c" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<circle cx="16" cy="15.5" r="2.0" fill="#ff2e4c" stroke="#0d0a0c" stroke-width="1"/>' +
        '<circle cx="9.5" cy="24.2" r="3.4" fill="none" stroke="#f43f5e" stroke-width="2.1"/>' +
        '<circle cx="22.5" cy="24.2" r="3.4" fill="none" stroke="#f43f5e" stroke-width="2.1"/>' +
        '</svg>'
      );
    default:
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="16" r="10" fill="#a855f7" stroke="#0d0a0c" stroke-width="1.6"/>' +
        '</svg>'
      );
  }
}

function getYutaTechSvg(techId) {
  switch (techId) {
    case 'gojo_blue':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="16" r="11" fill="#1d4ed8" stroke="#0d0a0c" stroke-width="1.5"/>' +
        '<circle cx="16" cy="16" r="7.5" fill="#38bdf8"/>' +
        '<circle cx="16" cy="16" r="3.6" fill="#e0faff"/>' +
        '<path d="M8 12 A9 9 0 0 1 20 8 M24 20 A9 9 0 0 1 12 24" stroke="#ffffff" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '</svg>'
      );
    case 'gojo_red':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="16" r="11.2" fill="none" stroke="#ff6b84" stroke-width="1.8" stroke-dasharray="4 3"/>' +
        '<circle cx="16" cy="16" r="7.8" fill="#e11d48" stroke="#0d0a0c" stroke-width="1.4"/>' +
        '<circle cx="16" cy="16" r="3.4" fill="#ffe4e8"/>' +
        '</svg>'
      );
    case 'sukuna_dismantle':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M5 25 L27 7" stroke="#0d0a0c" stroke-width="5.2" stroke-linecap="round"/>' +
        '<path d="M5 25 L27 7" stroke="#ff2442" stroke-width="3.0" stroke-linecap="round"/>' +
        '<path d="M7 7 L25 25" stroke="#0d0a0c" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M7 7 L25 25" stroke="#ff5c74" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M5 25 L27 7" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round"/>' +
        '</svg>'
      );
    case 'sukuna_fuga':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M5 25 L24 8" stroke="#f97316" stroke-width="4.2" stroke-linecap="round"/>' +
        '<path d="M27 5 L16 9 L23 16 Z" fill="#fb923c" stroke="#0d0a0c" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M8 22 L23 9" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>' +
        '<circle cx="10" cy="22" r="2.6" fill="#ef4444"/>' +
        '</svg>'
      );
    case 'mahoraga_pierce':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="16" r="9.5" fill="none" stroke="#eab308" stroke-width="2.2"/>' +
        '<path d="M16 4 V28 M4 16 H28 M7.5 7.5 L24.5 24.5 M24.5 7.5 L7.5 24.5" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/>' +
        '<circle cx="16" cy="16" r="3" fill="#fffbeb" stroke="#0d0a0c" stroke-width="1"/>' +
        '</svg>'
      );
    case 'itadori_blood':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M6 26 L22 10" stroke="#9f1239" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="M27 5 L18 10 L22 14 Z" fill="#ff3858" stroke="#0d0a0c" stroke-width="1.2"/>' +
        '<path d="M4 18 L15 7" stroke="#be123c" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M19 3 L12 7 L15 10 Z" fill="#fb7185" stroke="#0d0a0c" stroke-width="1.1"/>' +
        '</svg>'
      );
    case 'toji_dash':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M5 25 L16 14 L14 11 L27 5 L21 18 L18 16 L8 27 Z" fill="#78e8ff" stroke="#0d0a0c" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<circle cx="14.5" cy="17.5" r="1.8" fill="#0d0a0c"/>' +
        '<path d="M4 14 L11 9 M17 27 L25 22" stroke="#bae6fd" stroke-width="1.5" stroke-linecap="round"/>' +
        '</svg>'
      );
    case 'mahito_touch':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M11 26 V13 L9 8 L12 8 L13 13 L14 6 L16.8 6 L17 13 L19.2 7 L21.8 8 L20 14.5 L23.5 11.5 L25 14 L21 21 V26 Z" fill="#c084fc" stroke="#0d0a0c" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M11 22 H21 M13.5 20.5 V23.5 M16.5 20.5 V23.5 M19 20.5 V23.5" stroke="#0d0a0c" stroke-width="1.1"/>' +
        '</svg>'
      );
    case 'kashimo_bolt':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M18.5 3.5 L7.5 17.5 H15.2 L12.8 28.5 L24.5 14 H16.8 Z" fill="#38bdf8" stroke="#0d0a0c" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M17.5 7 L11 16 H16.5 L15 24 L21.5 15.5 H16 Z" fill="#e0faff"/>' +
        '</svg>'
      );
    case 'hakari_pure_strike':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<rect x="5" y="7" width="22" height="18" rx="4" fill="#14532d" stroke="#4ade80" stroke-width="1.8"/>' +
        '<path d="M9 12 H13.5 L10.5 20 M15 12 H19.5 L16.5 20 M21 12 H25.2 L22.2 20" stroke="#fde047" stroke-width="2.0" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
      );
    case 'geto_spirit':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="16" r="10.5" fill="#581c87" stroke="#0d0a0c" stroke-width="1.5"/>' +
        '<path d="M9 16 C11 10.5 21 10.5 23 16 C21 21.5 11 21.5 9 16 Z" fill="#c084fc" stroke="#0d0a0c" stroke-width="1.2"/>' +
        '<circle cx="16" cy="16" r="3.2" fill="#0d0a0c"/>' +
        '<circle cx="17" cy="15" r="1.1" fill="#ffffff"/>' +
        '</svg>'
      );
    case 'rika_slash':
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="15" r="10" fill="#be185d" stroke="#0d0a0c" stroke-width="1.5"/>' +
        '<circle cx="12.5" cy="13.5" r="2.2" fill="#fce7f3"/>' +
        '<circle cx="19.5" cy="13.5" r="2.2" fill="#fce7f3"/>' +
        '<path d="M10.5 19 Q16 23 21.5 19" stroke="#fbcfe8" stroke-width="2.0" fill="none" stroke-linecap="round"/>' +
        '<path d="M6 8 L10 5 M26 8 L22 5" stroke="#f472b6" stroke-width="1.8" stroke-linecap="round"/>' +
        '</svg>'
      );
    default:
      return (
        '<svg class="jjk-slot-svg" viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="16" r="9" fill="none" stroke="#64748b" stroke-width="1.6" stroke-dasharray="3 3"/>' +
        '<path d="M12 16 H20" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>' +
        '</svg>'
      );
  }
}

function renderJjkSlotBar(me) {
  if (!ui.jjkSlotBar) return;
  if (!me || (me.heroClass !== 'geto' && me.heroClass !== 'yuta')) {
    if (lastJjkSlotBarSig !== '') {
      lastJjkSlotBarSig = '';
      ui.jjkSlotBar.classList.add('hidden');
      ui.jjkSlotBar.innerHTML = '';
    }
    return;
  }

  if (!jjkSlotBarBound) {
    jjkSlotBarBound = true;
    ui.jjkSlotBar.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-jjk-slot]') : null;
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-jjk-slot'));
      if (Number.isFinite(idx) && typeof window.selectJjkSlotFromUi === 'function') {
        window.selectJjkSlotFromUi(idx);
      }
      btn.blur();
    });
  }

  const isGeto = me.heroClass === 'geto';
  const list = isGeto
    ? typeof getGetoSlotHudList === 'function'
      ? getGetoSlotHudList(me)
      : []
    : typeof getYutaSlotHudList === 'function'
      ? getYutaSlotHudList(me)
      : [];

  if (!list || list.length === 0) {
    if (lastJjkSlotBarSig !== '') {
      lastJjkSlotBarSig = '';
      ui.jjkSlotBar.classList.add('hidden');
      ui.jjkSlotBar.innerHTML = '';
    }
    return;
  }

  const sig =
    me.heroClass +
    '|' +
    list
      .map((it) => {
        if (isGeto) {
          const cd = Math.max(0, Number(it.cd) || 0);
          const cdKey = cd > 0.05 ? (cd >= 10 ? Math.ceil(cd) : Math.round(cd * 10)) : 0;
          return `${it.idx}:${it.kind}:${it.selected ? 1 : 0}:${it.alive ? 1 : 0}:${cdKey}:${it.keyLabel}`;
        }
        return `${it.idx}:${it.techId}:${it.filled ? 1 : 0}:${it.selected ? 1 : 0}:${it.enhanced ? 1 : 0}:${it.keyLabel}`;
      })
      .join(';');

  if (sig === lastJjkSlotBarSig) return;
  lastJjkSlotBarSig = sig;
  ui.jjkSlotBar.classList.remove('hidden');

  ui.jjkSlotBar.innerHTML = list
    .map((it) => {
      const classes = ['jjk-slot-card'];
      const isAlive = isGeto && !!it.alive;
      const cd = isGeto ? Math.max(0, Number(it.cd) || 0) : 0;
      const maxCd = isGeto ? Math.max(0.1, Number(it.maxCd) || 1) : 1;
      const onCd = isGeto && cd > 0.05;
      if (it.selected) classes.push('active');
      if (isAlive) classes.push('alive');
      if (onCd) classes.push('on-cd');
      if (!isGeto && !it.filled) classes.push('empty');
      if (!isGeto && it.enhanced) classes.push('enhanced');
      const badge = isGeto
        ? isAlive
          ? '<span class="jjk-slot-badge alive">НА ПОЛЕ</span>'
          : it.tier === 'ult'
            ? '<span class="jjk-slot-badge ult">УЛЬТ</span>'
            : ''
        : it.enhanced
          ? '<span class="jjk-slot-badge enh">УСИЛ.</span>'
          : '';
      const cdPct = onCd ? clamp((cd / maxCd) * 100, 0, 100).toFixed(1) : '0';
      const cdLabel = onCd ? `${cd >= 10 ? Math.ceil(cd) : cd.toFixed(1)}с` : '';
      const cdOverlay = onCd
        ? `<span class="jjk-slot-cd-veil" style="height:${cdPct}%"></span>` +
          `<span class="jjk-slot-cd-timer">${cdLabel}</span>`
        : '';
      const svg = isGeto ? getGetoSpiritSvg(it.kind) : getYutaTechSvg(it.techId);
      const titleAttr = isGeto
        ? `${it.name}${isAlive ? ' (На поле)' : onCd ? ` (Откат ${cdLabel})` : ''} [${it.keyLabel}]`
        : it.filled
          ? `${it.name}${it.enhanced ? ' (Усилено в Территории!)' : ''} [${it.keyLabel}]`
          : `Пустой слот [${it.keyLabel}] — ударьте Рикой (ПКМ) для копирования`;
      return (
        `<button type="button" class="${classes.join(' ')}" data-jjk-slot="${it.idx}" ` +
        `style="--slot-accent:${it.color || '#f0c45a'}" title="${titleAttr}">` +
        `<span class="jjk-slot-key">${it.keyLabel}</span>` +
        badge +
        svg +
        `<span class="jjk-slot-title">${it.shortName}</span>` +
        cdOverlay +
        '</button>'
      );
    })
    .join('');
}

function buildDharmaWheelSvg(stacks, maxStacks) {
  const maxS = Math.max(1, maxStacks || 8);
  const filled = clamp(Math.floor(stacks || 0), 0, maxS);
  const full = filled >= maxS;
  let spokes = '';
  for (let i = 0; i < maxS; i++) {
    const a = -PI * 0.5 + (i * TAU) / maxS;
    const isLit = i < filled;
    const x1 = (12 + Math.cos(a) * 3.8).toFixed(2);
    const y1 = (12 + Math.sin(a) * 3.8).toFixed(2);
    const x2 = (12 + Math.cos(a) * 9.8).toFixed(2);
    const y2 = (12 + Math.sin(a) * 9.8).toFixed(2);
    const col = isLit ? (full ? '#fff3a8' : '#ffd86b') : 'rgba(148, 124, 78, 0.34)';
    spokes +=
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${isLit ? '2.0' : '1.3'}" stroke-linecap="round"/>` +
      `<circle cx="${x2}" cy="${y2}" r="${isLit ? '1.55' : '1.0'}" fill="${col}"/>`;
  }
  const ringCol = full ? '#fff3a8' : '#d4a644';
  return (
    '<svg class="maho-wheel-svg" viewBox="0 0 24 24" aria-hidden="true">' +
    `<circle cx="12" cy="12" r="6.8" fill="none" stroke="${ringCol}" stroke-width="${full ? '1.8' : '1.4'}"/>` +
    spokes +
    `<circle cx="12" cy="12" r="2.6" fill="${full ? '#fff6c2' : '#d4a644'}" stroke="#0d0a0c" stroke-width="0.9"/>` +
    '</svg>'
  );
}

function renderMahoAdaptHud(me) {
  if (!ui.mahoAdaptHud) return;
  if (!me || me.heroClass !== 'mahoraga' || typeof getMahoragaAdaptHudList !== 'function') {
    if (lastMahoAdaptSig !== '') {
      lastMahoAdaptSig = '';
      ui.mahoAdaptHud.classList.add('hidden');
      ui.mahoAdaptHud.innerHTML = '';
    }
    return;
  }

  const list = getMahoragaAdaptHudList(me);
  if (!list || list.length === 0) {
    if (lastMahoAdaptSig !== '') {
      lastMahoAdaptSig = '';
      ui.mahoAdaptHud.classList.add('hidden');
      ui.mahoAdaptHud.innerHTML = '';
    }
    return;
  }

  const sig = list
    .map((it) => `${it.id}:${it.stacks}/${it.maxStacks}:${it.reductionPct}:${it.recentlyTicked ? 1 : 0}`)
    .join('|');
  if (sig === lastMahoAdaptSig) return;
  lastMahoAdaptSig = sig;

  ui.mahoAdaptHud.classList.remove('hidden');
  ui.mahoAdaptHud.innerHTML =
    '<div class="maho-adapt-header">КОЛЕСО АДАПТАЦИИ</div>' +
    list
      .map((it) => {
        const maxed = it.stacks >= it.maxStacks;
        const cls = ['maho-adapt-item'];
        if (maxed) cls.push('maxed');
        if (it.recentlyTicked) cls.push('tick-flash');
        const wheelSvg = buildDharmaWheelSvg(it.stacks, it.maxStacks);
        const stackStr = maxed ? `${it.stacks}/${it.maxStacks} ✓` : `${it.stacks}/${it.maxStacks}`;
        const pierceTag = maxed && it.piercing ? '<span class="maho-adapt-pierce">ПРОБОЙ</span>' : '';
        return (
          `<div class="${cls.join(' ')}">` +
          wheelSvg +
          '<div class="maho-adapt-info">' +
          `<div class="maho-adapt-top"><span class="maho-adapt-name">${it.label}</span><span class="maho-adapt-stacks">${stackStr}</span></div>` +
          `<div class="maho-adapt-sub"><span>Защита −${it.reductionPct}%</span>${pierceTag}</div>` +
          '</div>' +
          '</div>'
        );
      })
      .join('');
}

let lastFpShardsHudSig = '';
function renderFpShardsHud(me) {
  if (!ui.fpShardsHud) return;
  if (!me || me.heroClass !== 'fallen_paladin') {
    if (lastFpShardsHudSig !== '') {
      lastFpShardsHudSig = '';
      ui.fpShardsHud.classList.add('hidden');
      ui.fpShardsHud.innerHTML = '';
    }
    return;
  }

  const shards = clamp(Math.floor(me.fpShards || 0), 0, 6);
  const ascT = Math.max(0, me.fpAscendTimer || 0);
  const shHp = Math.max(0, Math.round(me.fpShieldHp || 0));
  const slamCd = Math.max(0, me.fpSlamCd || 0);
  const sig = `${shards}|${ascT > 0 ? Math.ceil(ascT * 2) : 0}|${shHp}|${slamCd > 0 ? Math.ceil(slamCd * 2) : 0}`;
  if (sig === lastFpShardsHudSig) return;
  lastFpShardsHudSig = sig;

  ui.fpShardsHud.classList.remove('hidden');
  let dots = '';
  for (let i = 0; i < 6; i++) {
    const lit = ascT > 0 || i < shards;
    const bg = ascT > 0 ? '#f0abfc' : lit ? '#a855f7' : 'rgba(148, 124, 178, 0.28)';
    const brd = lit ? '#f5d0fe' : 'rgba(168, 85, 247, 0.35)';
    dots += `<span style="display:inline-block;width:11px;height:11px;border-radius:3px;transform:rotate(45deg);background:${bg};border:1px solid ${brd};margin:0 3px;"></span>`;
  }
  const statusLine =
    ascT > 0
      ? `<span style="color:#f0abfc;font-weight:700;">ВОЗНЕСЕНИЕ ${ascT.toFixed(1)}с${shHp > 0 ? ` • ЩИТ ${shHp}` : ''}</span>`
      : shards >= 6
        ? '<span style="color:#e879f9;font-weight:700;">ГОТОВО! Жмите [R] или [Q]</span>'
        : `<span style="color:#c4b5fd;">ОСКОЛКИ ТЬМЫ: ${shards} / 6</span>`;
  const slamLine =
    slamCd > 0.05
      ? `<div style="font-size:10px;color:#d48b63;margin-top:3px;">Раскол Земли: КД ${slamCd.toFixed(1)}с</div>`
      : '<div style="font-size:10px;color:#a78bfa;margin-top:3px;">Раскол Земли (удерж. ЛКМ): Готов</div>';

  ui.fpShardsHud.innerHTML =
    '<div class="maho-adapt-header" style="color:#e879f9;">ЖАТВА ДУШ</div>' +
    `<div style="padding:6px 8px;display:flex;flex-direction:column;gap:5px;align-items:center;">` +
    `<div style="display:flex;align-items:center;justify-content:center;padding:2px 0;">${dots}</div>` +
    `<div style="font-size:11px;letter-spacing:0.04em;">${statusLine}</div>` +
    slamLine +
    '</div>';
}

