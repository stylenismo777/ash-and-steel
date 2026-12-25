'use strict';
// МАТЕМАТИКА, КОЛЛИЗИИ И ОФФСКРИН-БУФЕР АРЕНЫ

// ============================================================================
// МАТЕМАТИКА И ГЕОМЕТРИЯ АРЕНЫ
// ============================================================================
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  return normalizeAngle(a + angleDiff(a, b) * t);
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function normalizeAngle(a) {
  while (a > PI) a -= TAU;
  while (a < -PI) a += TAU;
  return a;
}

function angleDiff(from, to) {
  return normalizeAngle(to - from);
}

function rotateToward(current, target, maxStep) {
  const diff = angleDiff(current, target);
  if (Math.abs(diff) <= maxStep) return target;
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function applyArenaMap(roomId) {
  currentMap = window.MapCatalog.getRoom(roomId);
  currentMapId = currentMap.id;
  currentChapterId = currentMap.chapterId || currentChapterId;
  WORLD_W = currentMap.worldW;
  WORLD_H = currentMap.worldH;
  BRAZIERS = currentMap.braziers;
  OBSTACLES = window.MapCatalog.buildObstaclesForMap(currentMapId);
  if (typeof arenaBuffer !== 'undefined' && arenaBuffer) {
    if (arenaBuffer.width !== WORLD_W || arenaBuffer.height !== WORLD_H) {
      arenaBuffer.width = WORLD_W;
      arenaBuffer.height = WORLD_H;
    }
  }
}

function getArenaBounds() {
  const cols = currentMap && currentMap.cols ? currentMap.cols : Math.round(WORLD_W / TILE);
  const rows = currentMap && currentMap.rows ? currentMap.rows : Math.round(WORLD_H / TILE);
  return {
    w: WORLD_W,
    h: WORLD_H,
    cols,
    rows,
    tile: TILE,
    minX: TILE,
    maxX: WORLD_W - TILE,
    minY: TILE,
    maxY: WORLD_H - TILE
  };
}

function screenToWorld(sx, sy) {
  return {
    x: sx + cam.x,
    y: sy + cam.y
  };
}

let lastNormalRoomId = null;

function pickRoomForWave(wave) {
  const chId = currentChapterId || 'castle';
  const posInCycle = ((wave - 1) % 10) + 1;
  if (posInCycle === 10) {
    return window.MapCatalog.getBossRoomId(chId);
  }
  if (posInCycle === 5) {
    return window.MapCatalog.pickMiniBossRoomId(devState.miniBossPref || 'auto', chId);
  }
  if (chapterRoomDeck.length === 0) {
    chapterRoomDeck = window.MapCatalog.buildChapterDeck(lastNormalRoomId, chId);
  }
  const nextId = chapterRoomDeck.shift();
  lastNormalRoomId = nextId;
  return nextId;
}

function resolveCircleRects(entity) {
  for (const rect of OBSTACLES) {
    const closestX = clamp(entity.x, rect.x, rect.x + rect.w);
    const closestY = clamp(entity.y, rect.y, rect.y + rect.h);
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const d2 = dx * dx + dy * dy;
    if (d2 < entity.radius * entity.radius) {
      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        const push = entity.radius - d;
        entity.x += (dx / d) * push;
        entity.y += (dy / d) * push;
      } else {
        entity.x += entity.radius;
      }
    }
  }
}

function segmentIntersectsRect(x1, y1, x2, y2, r) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const checks = [
    [-dx, x1 - r.x],
    [dx, r.x + r.w - x1],
    [-dy, y1 - r.y],
    [dy, r.y + r.h - y1]
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

function hasLineOfSight(ax, ay, bx, by) {
  for (const rect of OBSTACLES) {
    if (rect.kind !== 'pillar') continue;
    if (segmentIntersectsRect(ax, ay, bx, by, rect)) return false;
  }
  return true;
}

// ============================================================================
// ОФФСКРИН-БУФЕР АРЕНЫ (2D-ТАЙЛЫ + ДЕКАЛИ КРОВИ)
// ============================================================================
const arenaBuffer = document.createElement('canvas');
arenaBuffer.width = WORLD_W;
arenaBuffer.height = WORLD_H;
const arenaCtx = arenaBuffer.getContext('2d');
let impactDecalCount = 0;

// ============================================================================
// УПРАВЛЯЕМЫЕ РАЗЛОМЫ И КРАТЕРЫ ПОЛА (arenaFractures)
// Оффскрин-кэш на каждый разлом, слияние близких ударов, лимит и плавное затухание
// ============================================================================
const MAX_ARENA_FRACTURES = 6;
const ARENA_FRACTURE_MAX_LIFE = 30;
const ARENA_FRACTURE_FADE_SEC = 6;
const FRACTURE_MERGE_DIST_FACTOR = 0.52;
const FRACTURE_MAX_RADIUS = 205;
const FRACTURE_STYLE_PRIORITY = {
  stone: 1,
  crater_circle: 2,
  slash: 3,
  fire: 4,
  holy: 4,
  necro: 4,
  fp_shatter: 5
};

const arenaFractures = [];
let arenaFractureNextId = 1;

function clearArenaFractures() {
  arenaFractures.length = 0;
  impactDecalCount = 0;
}

function renderStaticArena() {
  if (arenaBuffer.width !== WORLD_W || arenaBuffer.height !== WORLD_H) {
    arenaBuffer.width = WORLD_W;
    arenaBuffer.height = WORLD_H;
  }
  clearArenaFractures();
  window.MapCatalog.renderMapToCanvas(arenaCtx, currentMapId);
}

function stampBloodDecal(x, y, dirAngle, heavy = false) {
  const c = arenaCtx;
  const drops = heavy ? 9 : 5;
  for (let i = 0; i < drops; i++) {
    const spread = (Math.random() - 0.5) * 1.1;
    const distOff = Math.random() * (heavy ? 34 : 20) + 4;
    const px = clamp(x + Math.cos(dirAngle + spread) * distOff, TILE + 8, WORLD_W - TILE - 8);
    const py = clamp(y + Math.sin(dirAngle + spread) * distOff, TILE + 8, WORLD_H - TILE - 8);
    const radX = 3 + Math.random() * (heavy ? 8 : 5);
    const radY = 2 + Math.random() * (heavy ? 5 : 3.5);
    c.fillStyle = `rgba(${85 + Math.floor(Math.random() * 45)}, 12, 16, ${0.42 + Math.random() * 0.3})`;
    c.beginPath();
    c.ellipse(px, py, radX, radY, dirAngle + spread, 0, TAU);
    c.fill();
  }
}

// Хелпер детерминированного PRNG (Mulberry32) для совпадения геометрии у хоста и гостей
function createFractureRng(seed) {
  let s = (Math.abs(Math.floor(seed || 0)) || 4242) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fractureRgba(rgb, alpha) {
  const a = clamp(alpha, 0, 1);
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`;
}

function shiftRgb(rgb, dr, dg, db) {
  return [
    clamp(Math.round(rgb[0] + dr), 0, 255),
    clamp(Math.round(rgb[1] + dg), 0, 255),
    clamp(Math.round(rgb[2] + db), 0, 255)
  ];
}

// Анализ текущей арены (currentMap и currentMap.theme) для подстройки разломов под пол
function getArenaFloorPalette() {
  const map = typeof currentMap !== 'undefined' && currentMap ? currentMap : null;
  const th = map && map.theme ? map.theme : {};
  const fr = typeof th.floorR === 'number' ? th.floorR : 40;
  const fg = typeof th.floorG === 'number' ? th.floorG : 38;
  const fb = typeof th.floorB === 'number' ? th.floorB : 39;

  const decor = map ? map.decorPreset || '' : '';
  const chapter = map ? map.chapterId || '' : '';
  const mapId = map ? map.id || '' : typeof currentMapId === 'string' ? currentMapId : 'castle_r1';

  let surfaceKind = th.surfaceKind || 'stone';
  let tileSize = TILE;

  if (!th.surfaceKind) {
    if (decor === 'paladin_chapel' || (map && map.miniBossVariant === 'paladin')) {
      surfaceKind = 'marble';
    } else if (chapter === 'coliseum' || th.arenaSandRings) {
      surfaceKind = 'sand';
    } else if (decor === 'shinjuku_ruins' || chapter === 'jjk_shinjuku') {
      surfaceKind = 'asphalt';
    } else if (decor === 'castle_foundry' || decor === 'castle_boss' || (map && map.isBossArena)) {
      surfaceKind = 'ash';
    } else if (decor === 'shibuya_station' || chapter === 'jjk_shibuya') {
      surfaceKind = 'stone';
      tileSize = TILE * 2;
    } else {
      surfaceKind = 'stone';
    }
  }

  // Средний цвет плитки пола (в maps.js к floorR/G/B добавляется 0..11)
  const baseRgb = shiftRgb([fr, fg, fb], 5, 5, 5);
  const isLightFloor = (baseRgb[0] + baseRgb[1] + baseRgb[2]) / 3 > 85;

  let lightRgb;
  let darkRgb;
  let dustRgb;
  let groutRgb;

  if (surfaceKind === 'marble') {
    lightRgb = shiftRgb(baseRgb, 52, 48, 42);
    darkRgb = [46, 40, 32];
    dustRgb = shiftRgb(baseRgb, 26, 22, 16);
    groutRgb = [84, 74, 58];
  } else if (surfaceKind === 'sand') {
    lightRgb = shiftRgb(baseRgb, 48, 38, 26);
    darkRgb = [22, 16, 12];
    dustRgb = shiftRgb(baseRgb, 32, 24, 14);
    groutRgb = [30, 22, 16];
  } else if (surfaceKind === 'wood') {
    lightRgb = shiftRgb(baseRgb, 42, 30, 18);
    darkRgb = [18, 12, 9];
    dustRgb = shiftRgb(baseRgb, 24, 16, 10);
    groutRgb = [22, 15, 10];
  } else if (surfaceKind === 'asphalt') {
    lightRgb = shiftRgb(baseRgb, 38, 38, 42);
    darkRgb = [10, 9, 12];
    dustRgb = shiftRgb(baseRgb, 22, 21, 24);
    groutRgb = [14, 13, 17];
  } else if (surfaceKind === 'forest') {
    lightRgb = shiftRgb(baseRgb, 42, 46, 30);
    darkRgb = [12, 18, 11];
    dustRgb = shiftRgb(baseRgb, 26, 22, 14);
    groutRgb = [16, 24, 14];
  } else if (surfaceKind === 'dirt') {
    lightRgb = shiftRgb(baseRgb, 44, 34, 22);
    darkRgb = [20, 14, 10];
    dustRgb = shiftRgb(baseRgb, 30, 22, 14);
    groutRgb = [24, 16, 11];
  } else if (surfaceKind === 'swamp') {
    lightRgb = shiftRgb(baseRgb, 30, 46, 34);
    darkRgb = [9, 16, 12];
    dustRgb = shiftRgb(baseRgb, 18, 28, 20);
    groutRgb = [10, 20, 14];
  } else if (surfaceKind === 'ash') {
    lightRgb = shiftRgb(baseRgb, 42, 37, 34);
    darkRgb = [9, 7, 8];
    dustRgb = shiftRgb(baseRgb, 24, 20, 18);
    groutRgb = [10, 8, 10];
  } else if (decor === 'necro_dungeon') {
    lightRgb = shiftRgb(baseRgb, 44, 38, 56);
    darkRgb = [8, 5, 14];
    dustRgb = shiftRgb(baseRgb, 22, 18, 30);
    groutRgb = [8, 5, 14];
  } else if (chapter === 'crypt') {
    lightRgb = shiftRgb(baseRgb, 36, 46, 54);
    darkRgb = [6, 9, 13];
    dustRgb = shiftRgb(baseRgb, 18, 24, 30);
    groutRgb = [8, 12, 16];
  } else if (decor === 'shibuya_station' || chapter === 'jjk_shibuya') {
    lightRgb = shiftRgb(baseRgb, 42, 48, 58);
    darkRgb = [9, 12, 18];
    dustRgb = shiftRgb(baseRgb, 24, 28, 34);
    groutRgb = [12, 16, 26];
  } else {
    lightRgb = shiftRgb(baseRgb, 48, 44, 40);
    darkRgb = [9, 8, 10];
    dustRgb = shiftRgb(baseRgb, 24, 22, 20);
    groutRgb = [10, 9, 12];
  }

  return {
    baseRgb,
    lightRgb,
    darkRgb,
    dustRgb,
    groutRgb,
    surfaceKind,
    tileSize,
    isLightFloor,
    mapId
  };
}

function getFractureStyleAccent(style, pal) {
  switch (style) {
    case 'fp_shatter':
      return {
        glowRgb: [122, 48, 198],
        veinRgb: [176, 108, 248],
        rimRgb: [192, 152, 232],
        scorchAlpha: 0.22,
        veinAlpha: 0.56
      };
    case 'fire':
      return {
        glowRgb: [168, 46, 14],
        veinRgb: [238, 118, 34],
        rimRgb: [255, 198, 112],
        scorchAlpha: 0.26,
        veinAlpha: 0.54
      };
    case 'holy':
      return {
        glowRgb: [196, 156, 68],
        veinRgb: [248, 218, 126],
        rimRgb: [252, 234, 174],
        scorchAlpha: 0.14,
        veinAlpha: 0.48
      };
    case 'necro':
      return {
        glowRgb: [108, 40, 172],
        veinRgb: [168, 92, 236],
        rimRgb: [182, 134, 232],
        scorchAlpha: 0.22,
        veinAlpha: 0.52
      };
    case 'slash':
      return {
        glowRgb: [64, 118, 132],
        veinRgb: [164, 224, 232],
        rimRgb: pal.isLightFloor ? [242, 238, 226] : [182, 226, 232],
        scorchAlpha: 0.12,
        veinAlpha: 0.34
      };
    default:
      return {
        glowRgb: pal.darkRgb,
        veinRgb: null,
        rimRgb: pal.lightRgb,
        scorchAlpha: 0.14,
        veinAlpha: 0
      };
  }
}

function ensureFractureCacheCanvas(fr, w, h) {
  const cw = Math.max(8, Math.ceil(w));
  const ch = Math.max(8, Math.ceil(h));
  if (!fr.cacheCanvas) {
    fr.cacheCanvas = document.createElement('canvas');
  }
  if (fr.cacheCanvas.width !== cw || fr.cacheCanvas.height !== ch) {
    fr.cacheCanvas.width = cw;
    fr.cacheCanvas.height = ch;
  }
  fr.cacheW = cw;
  fr.cacheH = ch;
  return fr.cacheCanvas.getContext('2d');
}

function traceFracturePoly(c, pts) {
  if (!pts || pts.length < 3) return;
  c.beginPath();
  c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    c.lineTo(pts[i].x, pts[i].y);
  }
  c.closePath();
}

// Хелпер отрисовки одного угловатого осколка камня/мрамора/асфальта или деревянной щепки
function drawFractureDebrisPiece(c, x, y, w, h, rot, pal, rnd, kind) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);

  if (kind === 'wood') {
    // Острая деревянная щепка с контактной тенью и светлым свежим сломом
    c.fillStyle = 'rgba(0, 0, 0, 0.44)';
    c.beginPath();
    c.moveTo(-w * 0.6 + 1.4, -h * 0.32 + 1.8);
    c.lineTo(w * 0.65 + 1.4, 0.2 + 1.8);
    c.lineTo(-w * 0.48 + 1.4, h * 0.46 + 1.8);
    c.closePath();
    c.fill();

    const toneShift = Math.round((rnd() - 0.3) * 24);
    const bodyRgb = shiftRgb(pal.baseRgb, toneShift + 10, toneShift + 6, toneShift);
    c.fillStyle = fractureRgba(bodyRgb, 0.94);
    c.strokeStyle = fractureRgba(pal.darkRgb, 0.85);
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-w * 0.62, -h * 0.36);
    c.lineTo(w * 0.66, 0);
    c.lineTo(-w * 0.44, h * 0.48);
    c.lineTo(-w * 0.56, h * 0.08);
    c.closePath();
    c.fill();
    c.stroke();

    c.strokeStyle = fractureRgba(pal.lightRgb, 0.58);
    c.lineWidth = 0.75;
    c.beginPath();
    c.moveTo(-w * 0.5, -h * 0.22);
    c.lineTo(w * 0.46, -h * 0.04);
    c.stroke();
    c.restore();
    return;
  }

  // Каменный / мраморный / асфальтовый / песчаный угловатый 4-5-угольный камушек
  const verts = rnd() < 0.45 ? 5 : 4;
  const pts = [];
  for (let v = 0; v < verts; v++) {
    const a = (TAU * v) / verts + (rnd() - 0.5) * 0.42;
    const rx = w * (0.42 + rnd() * 0.28);
    const ry = h * (0.42 + rnd() * 0.28);
    pts.push({ x: Math.cos(a) * rx, y: Math.sin(a) * ry });
  }

  // Контактная тень под камушком
  c.fillStyle = 'rgba(0, 0, 0, 0.45)';
  c.beginPath();
  c.moveTo(pts[0].x + 1.3, pts[0].y + 1.7);
  for (let v = 1; v < pts.length; v++) {
    c.lineTo(pts[v].x + 1.3, pts[v].y + 1.7);
  }
  c.closePath();
  c.fill();

  const delta = Math.round((rnd() - 0.38) * 28);
  const srcRgb = rnd() < 0.42 ? pal.dustRgb : pal.baseRgb;
  const chunkRgb = shiftRgb(srcRgb, delta, delta, delta);

  traceFracturePoly(c, pts);
  c.fillStyle = fractureRgba(chunkRgb, 0.94);
  c.strokeStyle = fractureRgba(pal.darkRgb, 0.86);
  c.lineWidth = 0.85;
  c.fill();
  c.stroke();

  // Светлый блик по верхней/левой грани скола
  c.strokeStyle = fractureRgba(pal.lightRgb, pal.surfaceKind === 'marble' ? 0.64 : 0.46);
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(pts[0].x * 0.86, pts[0].y * 0.86);
  c.lineTo(pts[1].x * 0.86, pts[1].y * 0.86);
  c.stroke();
  c.restore();
}

// Рисует 15-35 осколков/щебня естественными кластерами (без ровного кольца)
function drawFractureRubbleClusters(c, cx, cy, r, pal, intensity, rnd, kind) {
  const clusterCount = 3 + Math.floor(rnd() * 3);
  const clusterAngles = [];
  let baseA = rnd() * TAU;
  for (let i = 0; i < clusterCount; i++) {
    baseA += (TAU / clusterCount) * (0.55 + rnd() * 0.9);
    clusterAngles.push(baseA);
  }

  const pieceCount = clamp(Math.round(13 + (r / 10.5) + intensity * 4), 15, 35);
  for (let i = 0; i < pieceCount; i++) {
    const inCluster = rnd() < 0.74;
    const cAng = clusterAngles[i % clusterAngles.length];
    const ang = inCluster ? cAng + (rnd() - 0.5) * 0.68 : rnd() * TAU;
    const distR = r * (inCluster ? 0.24 + rnd() * 0.84 : 0.18 + rnd() * 0.96);
    const px = cx + Math.cos(ang) * distR;
    const py = cy + Math.sin(ang) * distR;

    const isLarge = rnd() < 0.26;
    const pw = kind === 'wood'
      ? (isLarge ? 7 + rnd() * 8 : 4 + rnd() * 5.5)
      : (isLarge ? 5.2 + rnd() * clamp(r * 0.065, 3.5, 7.2) : 2.4 + rnd() * 3.8);
    const ph = kind === 'wood'
      ? (isLarge ? 2.4 + rnd() * 2.2 : 1.4 + rnd() * 1.6)
      : pw * (0.62 + rnd() * 0.44);
    const rot = kind === 'wood' ? (rnd() - 0.5) * 0.75 : rnd() * TAU;
    drawFractureDebrisPiece(c, px, py, pw, ph, rot, pal, rnd, kind);
  }

  // Мелкая каменная/пылевая крошка россыпью
  const dustSpecs = clamp(Math.round(10 + r / 4.2), 12, 34);
  for (let i = 0; i < dustSpecs; i++) {
    const ang = rnd() < 0.65 ? clusterAngles[i % clusterAngles.length] + (rnd() - 0.5) * 0.9 : rnd() * TAU;
    const distR = r * (0.16 + rnd() * 1.06);
    const gx = cx + Math.cos(ang) * distR;
    const gy = cy + Math.sin(ang) * distR;
    const sz = 1.2 + rnd() * 2.1;
    c.fillStyle = fractureRgba(rnd() < 0.55 ? pal.dustRgb : pal.lightRgb, 0.36 + rnd() * 0.34);
    c.fillRect(gx, gy, sz, sz * (0.7 + rnd() * 0.5));
  }
}

// Художественная отрисовка расколотых каменных/мраморных/пепельных плит по реальной сетке tileStep
function drawTiledStoneFracture(c, cx, cy, r, pal, accent, intensity, rnd, style) {
  const tileStep = pal.tileSize || TILE;
  const isMarble = pal.surfaceKind === 'marble';
  const isAsh = pal.surfaceKind === 'ash';
  const bevelRgb = isMarble && style === 'holy'
    ? [252, 234, 174]
    : isMarble
      ? shiftRgb(pal.lightRgb, 16, 14, 10)
      : pal.lightRgb;

  // Неровная угловая модуляция границы пролома (чтобы силуэт не был идеальным кругом)
  const lobePhase1 = rnd() * TAU;
  const lobePhase2 = rnd() * TAU;
  const radiusAtAngle = (a) => r * (0.94 + 0.14 * Math.sin(a * 3 + lobePhase1) + 0.09 * Math.cos(a * 5 + lobePhase2));

  const minCol = Math.floor((cx - r * 1.18) / tileStep);
  const maxCol = Math.floor((cx + r * 1.18) / tileStep);
  const minRow = Math.floor((cy - r * 1.18) / tileStep);
  const maxRow = Math.floor((cy + r * 1.18) / tileStep);

  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      const tx = col * tileStep;
      const ty = row * tileStep;
      const tcx = tx + tileStep * 0.5;
      const tcy = ty + tileStep * 0.5;
      const dx = tcx - cx;
      const dy = tcy - cy;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const localR = radiusAtAngle(ang);

      if (d > localR + tileStep * 0.45) continue;

      const normD = d / Math.max(1, localR);
      const prox = clamp(1 - normD, 0, 1);

      if (normD < 0.48) {
        // === ВНУТРЕННЕЕ ЯДРО: плитка проваливается и раскалывается на 2-3 угловатых смещённых осколка ===
        const padIn = 1.0;
        // Глубокая тень обрыва под просевшей плиткой
        c.fillStyle = fractureRgba(pal.darkRgb, 0.78 + prox * 0.16);
        c.fillRect(tx + padIn, ty + padIn, tileStep - padIn * 2, tileStep - padIn * 2);

        // Режем плитку на 2-3 многоугольных осколка через смещённый центр разлома
        const mx = tx + tileStep * (0.38 + rnd() * 0.24);
        const my = ty + tileStep * (0.38 + rnd() * 0.24);
        const topX = tx + tileStep * (0.22 + rnd() * 0.56);
        const botX = tx + tileStep * (0.22 + rnd() * 0.56);
        const leftY = ty + tileStep * (0.22 + rnd() * 0.56);
        const rightY = ty + tileStep * (0.22 + rnd() * 0.56);

        const threeWay = rnd() < 0.58;
        const rawShards = threeWay
          ? [
              [{ x: tx, y: ty }, { x: topX, y: ty }, { x: mx, y: my }, { x: tx, y: leftY }],
              [{ x: topX, y: ty }, { x: tx + tileStep, y: ty }, { x: tx + tileStep, y: rightY }, { x: mx, y: my }],
              [{ x: tx, y: leftY }, { x: mx, y: my }, { x: tx + tileStep, y: rightY }, { x: tx + tileStep, y: ty + tileStep }, { x: tx, y: ty + tileStep }]
            ]
          : [
              [{ x: tx, y: ty }, { x: topX, y: ty }, { x: mx, y: my }, { x: botX, y: ty + tileStep }, { x: tx, y: ty + tileStep }],
              [{ x: topX, y: ty }, { x: tx + tileStep, y: ty }, { x: tx + tileStep, y: ty + tileStep }, { x: botX, y: ty + tileStep }, { x: mx, y: my }]
            ];

        for (let si = 0; si < rawShards.length; si++) {
          const poly = rawShards[si];
          // Вычисляем центроид осколка
          let sx = 0;
          let sy = 0;
          for (let pi = 0; pi < poly.length; pi++) {
            sx += poly[pi].x;
            sy += poly[pi].y;
          }
          sx /= poly.length;
          sy /= poly.length;

          const sDist = dist(sx, sy, cx, cy);
          // Осколки в самом центре проваливаются глубже (меньше масштаб и темнее)
          const sink = clamp(1 - sDist / (localR * 0.58), 0, 1);
          const scale = 0.84 - sink * 0.08 + rnd() * 0.05;
          const rot = (rnd() - 0.5) * (0.14 + sink * 0.14);
          const pullAng = Math.atan2(cy - sy, cx - sx);
          const shiftAmt = (1.1 + sink * 2.4) * (rnd() < 0.7 ? 1 : -0.6);
          const offX = Math.cos(pullAng) * shiftAmt;
          const offY = Math.sin(pullAng) * shiftAmt;

          const shadeDrop = Math.round(8 + sink * 22 + (rnd() - 0.4) * 10);
          const slabRgb = shiftRgb(pal.baseRgb, -shadeDrop, -shadeDrop, -shadeDrop);

          c.save();
          c.translate(sx + offX, sy + offY);
          c.rotate(rot);
          c.scale(scale, scale);
          c.translate(-sx, -sy);

          traceFracturePoly(c, poly);
          c.fillStyle = fractureRgba(slabRgb, 0.92);
          c.fill();

          // Глубокая тень обрыва по верхнему/левому краю провалившегося осколка
          c.strokeStyle = fractureRgba(pal.darkRgb, 0.88);
          c.lineWidth = 1.9 + sink * 0.9;
          c.stroke();

          // Светлая каменная фаска скола по противоположной (нижней/правой или внутренней) грани
          c.strokeStyle = fractureRgba(bevelRgb, isMarble ? 0.64 : 0.44);
          c.lineWidth = isMarble ? 1.25 : 1.0;
          c.beginPath();
          const eIdx = Math.min(poly.length - 2, 1);
          c.moveTo(poly[eIdx].x, poly[eIdx].y);
          c.lineTo(poly[eIdx + 1].x, poly[eIdx + 1].y);
          if (eIdx + 2 < poly.length) {
            c.lineTo(poly[eIdx + 2].x, poly[eIdx + 2].y);
          }
          c.stroke();
          c.restore();
        }

        // Тонкая тёмная тень обрыва по верхнему/левому краю ячейки
        c.strokeStyle = fractureRgba(pal.darkRgb, 0.76);
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(tx + 1, ty + tileStep - 1);
        c.lineTo(tx + 1, ty + 1);
        c.lineTo(tx + tileStep - 1, ty + 1);
        c.stroke();

        // Светлая фаска нетронутого края пролома с противоположной стороны
        c.strokeStyle = fractureRgba(bevelRgb, isMarble ? 0.56 : 0.36);
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(tx + tileStep - 1, ty + 2);
        c.lineTo(tx + tileStep - 1, ty + tileStep - 1);
        c.lineTo(tx + 2, ty + tileStep - 1);
        c.stroke();

        // Деликатная жила акцента в глубине швов центральных плит
        if (accent.veinRgb && rnd() < 0.75) {
          c.strokeStyle = fractureRgba(accent.veinRgb, accent.veinAlpha * (0.65 + prox * 0.35));
          c.lineWidth = 1.05;
          c.beginPath();
          c.moveTo(topX, ty + 2);
          c.lineTo(mx, my);
          c.lineTo(threeWay ? tx + tileStep - 2 : botX, threeWay ? rightY : ty + tileStep - 2);
          c.stroke();
        }
      } else {
        // === ВНЕШНЕЕ КОЛЬЦО: реальная плитка пола ВИДНА! Ломаем только швы, уголки и трещины ===
        const edgeStrength = clamp(1 - (normD - 0.48) / 0.56, 0.12, 1);

        // 1) Растрескавшиеся реальные швы со стороны эпицентра
        c.strokeStyle = fractureRgba(pal.darkRgb, 0.42 + edgeStrength * 0.44);
        c.lineWidth = 1.2 + edgeStrength * 1.2;
        if (dx > -tileStep * 0.4) {
          // Левый шов ближе к эпицентру
          c.beginPath();
          c.moveTo(tx, ty + tileStep * (0.05 + rnd() * 0.2));
          c.lineTo(tx + (rnd() - 0.5) * 1.4, ty + tileStep * 0.5);
          c.lineTo(tx, ty + tileStep * (0.78 + rnd() * 0.18));
          c.stroke();
        }
        if (dx < tileStep * 0.4) {
          // Правый шов ближе к эпицентру
          c.beginPath();
          c.moveTo(tx + tileStep, ty + tileStep * (0.08 + rnd() * 0.2));
          c.lineTo(tx + tileStep + (rnd() - 0.5) * 1.4, ty + tileStep * 0.52);
          c.lineTo(tx + tileStep, ty + tileStep * (0.76 + rnd() * 0.2));
          c.stroke();
        }
        if (dy > -tileStep * 0.4) {
          // Верхний шов
          c.beginPath();
          c.moveTo(tx + tileStep * (0.08 + rnd() * 0.2), ty);
          c.lineTo(tx + tileStep * 0.5, ty + (rnd() - 0.5) * 1.4);
          c.lineTo(tx + tileStep * (0.78 + rnd() * 0.18), ty);
          c.stroke();
        }
        if (dy < tileStep * 0.4) {
          // Нижний шов
          c.beginPath();
          c.moveTo(tx + tileStep * (0.08 + rnd() * 0.2), ty + tileStep);
          c.lineTo(tx + tileStep * 0.5, ty + tileStep + (rnd() - 0.5) * 1.4);
          c.lineTo(tx + tileStep * (0.78 + rnd() * 0.18), ty + tileStep);
          c.stroke();
        }

        // 2) Отколотый уголок плитки со стороны эпицентра
        if (edgeStrength > 0.26 && rnd() < 0.72) {
          const cornerX = dx >= 0 ? tx : tx + tileStep;
          const cornerY = dy >= 0 ? ty : ty + tileStep;
          const dirX = dx >= 0 ? 1 : -1;
          const dirY = dy >= 0 ? 1 : -1;
          const chipA = tileStep * (0.22 + rnd() * 0.26) * (0.55 + edgeStrength * 0.45);
          const chipB = tileStep * (0.22 + rnd() * 0.26) * (0.55 + edgeStrength * 0.45);

          c.fillStyle = fractureRgba(pal.darkRgb, 0.58 + edgeStrength * 0.26);
          c.beginPath();
          c.moveTo(cornerX, cornerY);
          c.lineTo(cornerX + dirX * chipA, cornerY);
          c.lineTo(cornerX + dirX * chipA * 0.42, cornerY + dirY * chipB * 0.48);
          c.lineTo(cornerX, cornerY + dirY * chipB);
          c.closePath();
          c.fill();

          // Светлая фаска скола на отколотом уголке
          c.strokeStyle = fractureRgba(bevelRgb, (isMarble ? 0.58 : 0.38) * edgeStrength);
          c.lineWidth = 1.05;
          c.beginPath();
          c.moveTo(cornerX + dirX * chipA, cornerY);
          c.lineTo(cornerX + dirX * chipA * 0.42, cornerY + dirY * chipB * 0.48);
          c.lineTo(cornerX, cornerY + dirY * chipB);
          c.stroke();
        }

        // 3) Угловатая трещина через плитку от шва к шву
        if (rnd() < 0.45 + edgeStrength * 0.4) {
          const sx = dx >= 0 ? tx : tx + tileStep;
          const sy = ty + tileStep * (0.2 + rnd() * 0.6);
          const ex = tx + tileStep * (0.25 + rnd() * 0.5);
          const ey = dy >= 0 ? ty + tileStep * (0.55 + rnd() * 0.42) : ty + tileStep * (0.04 + rnd() * 0.42);
          const midX = (sx + ex) * 0.5 + (rnd() - 0.5) * (tileStep * 0.26);
          const midY = (sy + ey) * 0.5 + (rnd() - 0.5) * (tileStep * 0.26);

          c.strokeStyle = fractureRgba(pal.darkRgb, 0.46 + edgeStrength * 0.36);
          c.lineWidth = 0.95 + edgeStrength * 0.85;
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(midX, midY);
          c.lineTo(ex, ey);
          c.stroke();

          c.strokeStyle = fractureRgba(bevelRgb, (isMarble ? 0.42 : 0.26) * edgeStrength);
          c.lineWidth = 0.75;
          c.beginPath();
          c.moveTo(sx + 1.1, sy + 1.1);
          c.lineTo(midX + 1.1, midY + 1.1);
          c.lineTo(ex + 1.1, ey + 1.1);
          c.stroke();
        }

        // Лёгкий пепельно-сажевый налёт у швов для ash
        if (isAsh && edgeStrength > 0.45 && rnd() < 0.5) {
          c.fillStyle = fractureRgba(pal.darkRgb, 0.14 * edgeStrength);
          c.fillRect(tx + 2, ty + 2, tileStep - 4, tileStep - 4);
        }
      }
    }
  }
}

// Художественная отрисовка разлома асфальта (Сибуя/Синдзюку) с бетонной подложкой
function drawAsphaltFracture(c, cx, cy, r, pal, accent, intensity, rnd) {
  const concreteRgb = shiftRgb(pal.baseRgb, 34, 36, 40);
  const concreteHi = shiftRgb(pal.lightRgb, 18, 20, 24);
  const asphaltDark = shiftRgb(pal.baseRgb, -14, -14, -12);

  // 1. Обнажённая серая бетонная подложка под сорванным слоем асфальта
  const subVerts = 12 + Math.floor(rnd() * 4);
  const subPts = [];
  for (let i = 0; i < subVerts; i++) {
    const a = (i / subVerts) * TAU + (rnd() - 0.5) * 0.26;
    const rr = r * (0.42 + rnd() * 0.26);
    subPts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
  }
  traceFracturePoly(c, subPts);
  c.fillStyle = fractureRgba(concreteRgb, 0.82);
  c.fill();
  c.strokeStyle = fractureRgba(pal.darkRgb, 0.9);
  c.lineWidth = 2.6;
  c.stroke();

  // Текстура треснувшего бетона внутри пролома
  for (let i = 0; i < 6; i++) {
    const a1 = rnd() * TAU;
    const a2 = a1 + 1.6 + rnd() * 2.2;
    const r1 = r * (0.1 + rnd() * 0.34);
    const r2 = r * (0.12 + rnd() * 0.36);
    c.strokeStyle = fractureRgba(pal.darkRgb, 0.52);
    c.lineWidth = 1.0 + rnd() * 0.8;
    c.beginPath();
    c.moveTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
    c.lineTo(cx + (rnd() - 0.5) * r * 0.18, cy + (rnd() - 0.5) * r * 0.18);
    c.lineTo(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2);
    c.stroke();
  }

  // Светлая бетонная фаска по нижне-правому обрезу асфальта
  c.strokeStyle = fractureRgba(concreteHi, 0.52);
  c.lineWidth = 1.3;
  c.beginPath();
  for (let i = 0; i < Math.floor(subPts.length * 0.5); i++) {
    const pt = subPts[i];
    if (i === 0) c.moveTo(pt.x, pt.y);
    else c.lineTo(pt.x, pt.y);
  }
  c.stroke();

  // 2. Вздыбленные рваные куски тёмного асфальта по кромке пролома
  const flapCount = clamp(Math.round(5 + r / 24), 5, 9);
  for (let i = 0; i < flapCount; i++) {
    const idx = Math.floor((i / flapCount) * subPts.length);
    const pt = subPts[idx];
    const ang = Math.atan2(pt.y - cy, pt.x - cx);
    const fw = 9 + rnd() * clamp(r * 0.18, 8, 16);
    const fh = 6 + rnd() * clamp(r * 0.13, 6, 12);

    c.save();
    c.translate(pt.x + Math.cos(ang) * 3, pt.y + Math.sin(ang) * 3);
    c.rotate(ang + (rnd() - 0.5) * 0.5);
    c.fillStyle = 'rgba(0, 0, 0, 0.48)';
    c.fillRect(-fw * 0.5 + 2, -fh * 0.5 + 2.2, fw, fh);

    c.fillStyle = fractureRgba(asphaltDark, 0.95);
    c.strokeStyle = fractureRgba(pal.darkRgb, 0.92);
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-fw * 0.46, -fh * 0.5);
    c.lineTo(fw * 0.52, -fh * 0.34);
    c.lineTo(fw * 0.38, fh * 0.52);
    c.lineTo(-fw * 0.5, fh * 0.32);
    c.closePath();
    c.fill();
    c.stroke();

    // Бетонная нижняя кромка вывороченного куска
    c.strokeStyle = fractureRgba(concreteHi, 0.55);
    c.lineWidth = 1.25;
    c.beginPath();
    c.moveTo(-fw * 0.45, fh * 0.3);
    c.lineTo(fw * 0.36, fh * 0.48);
    c.stroke();
    c.restore();
  }
}

// Художественная отрисовка песчаной воронки (Колизей / пустынные арены)
function drawSandCrater(c, cx, cy, r, pal, accent, intensity, rnd) {
  const rimVerts = 22;
  const outerRim = [];
  const innerRim = [];
  for (let i = 0; i < rimVerts; i++) {
    const a = (i / rimVerts) * TAU;
    const jitter = 0.86 + rnd() * 0.24;
    outerRim.push({ x: cx + Math.cos(a) * r * 0.94 * jitter, y: cy + Math.sin(a) * r * 0.94 * jitter });
    innerRim.push({ x: cx + Math.cos(a) * r * 0.66 * jitter, y: cy + Math.sin(a) * r * 0.66 * jitter });
  }

  // 1. Внешняя мягкая тень от приподнятого вала песка (снизу-справа)
  c.save();
  c.translate(3.5, 4.5);
  traceFracturePoly(c, outerRim);
  c.fillStyle = fractureRgba(pal.darkRgb, 0.26);
  c.fill();
  c.restore();

  // 2. Приподнятый вал светлого выброшенного песка по краю воронки
  const moundGrad = c.createRadialGradient(cx - r * 0.12, cy - r * 0.12, r * 0.48, cx, cy, r * 1.04);
  moundGrad.addColorStop(0, fractureRgba(pal.baseRgb, 0.1));
  moundGrad.addColorStop(0.58, fractureRgba(pal.lightRgb, 0.54));
  moundGrad.addColorStop(0.84, fractureRgba(pal.dustRgb, 0.38));
  moundGrad.addColorStop(1, fractureRgba(pal.dustRgb, 0));
  traceFracturePoly(c, outerRim);
  c.fillStyle = moundGrad;
  c.fill();

  // Освещённый гребень песчаного вала (верхний-левый и нижний-правый полукруг)
  c.strokeStyle = fractureRgba(pal.lightRgb, 0.52);
  c.lineWidth = clamp(r * 0.08, 3.2, 7.5);
  c.beginPath();
  for (let i = 0; i < innerRim.length; i++) {
    const pt = innerRim[i];
    if (i === 0) c.moveTo(pt.x, pt.y);
    else c.lineTo(pt.x, pt.y);
  }
  c.closePath();
  c.stroke();

  // 3. Тёмная внутренняя тень углубления воронки (смещена к верхне-левому склону для 2.5D объёма)
  const pitGrad = c.createRadialGradient(cx + r * 0.12, cy + r * 0.12, r * 0.05, cx - r * 0.08, cy - r * 0.08, r * 0.72);
  pitGrad.addColorStop(0, fractureRgba(pal.darkRgb, 0.72 + (intensity - 1) * 0.1));
  pitGrad.addColorStop(0.55, fractureRgba(pal.darkRgb, 0.48));
  pitGrad.addColorStop(0.88, fractureRgba(pal.groutRgb, 0.24));
  pitGrad.addColorStop(1, fractureRgba(pal.baseRgb, 0));
  traceFracturePoly(c, innerRim);
  c.fillStyle = pitGrad;
  c.fill();

  // Тёмная теневая дуга на верхне-левом внутреннем склоне ямы
  c.strokeStyle = fractureRgba(pal.darkRgb, 0.58);
  c.lineWidth = clamp(r * 0.055, 2.2, 5.0);
  c.beginPath();
  const startIdx = Math.floor(innerRim.length * 0.45);
  const endIdx = Math.floor(innerRim.length * 0.95);
  for (let i = startIdx; i <= endIdx; i++) {
    const pt = innerRim[i % innerRim.length];
    if (i === startIdx) c.moveTo(pt.x, pt.y);
    else c.lineTo(pt.x, pt.y);
  }
  c.stroke();

  // 4. Радиальные борозды выброшенного песка
  const furrowCount = clamp(Math.round(12 + r / 9), 12, 24);
  for (let i = 0; i < furrowCount; i++) {
    const a = (i / furrowCount) * TAU + (rnd() - 0.5) * 0.22;
    const r0 = r * (0.45 + rnd() * 0.22);
    const r1 = r * (0.86 + rnd() * 0.34);
    const midA = a + (rnd() - 0.5) * 0.14;
    const rm = (r0 + r1) * 0.5;
    c.strokeStyle = fractureRgba(i % 2 === 0 ? pal.lightRgb : pal.darkRgb, i % 2 === 0 ? 0.34 : 0.28);
    c.lineWidth = 1.2 + rnd() * 1.8;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    c.quadraticCurveTo(cx + Math.cos(midA) * rm, cy + Math.sin(midA) * rm, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    c.stroke();
  }

  // Деликатный стилевой акцент на дне песчаной воронки (угли / тьма / золото)
  if (accent.veinRgb) {
    const eg = c.createRadialGradient(cx, cy, 1, cx, cy, r * 0.36);
    eg.addColorStop(0, fractureRgba(accent.veinRgb, accent.veinAlpha * 0.72));
    eg.addColorStop(0.55, fractureRgba(accent.glowRgb, accent.scorchAlpha * 0.8));
    eg.addColorStop(1, fractureRgba(accent.glowRgb, 0));
    c.fillStyle = eg;
    c.beginPath();
    c.arc(cx, cy, r * 0.36, 0, TAU);
    c.fill();
  }
}

// Художественная отрисовка выломленных и расщеплённых деревянных досок
function drawWoodFracture(c, cx, cy, r, pal, accent, intensity, rnd) {
  const plankH = Math.max(10, Math.round((pal.tileSize || TILE) / 3));
  const freshWood = shiftRgb(pal.lightRgb, 28, 18, 8);
  const minRow = Math.floor((cy - r * 0.92) / plankH);
  const maxRow = Math.floor((cy + r * 0.92) / plankH);

  // 1. Тёмная пробоина под выломленными досками + очертания нижних лаг
  const holeVerts = 12;
  const holePts = [];
  for (let i = 0; i < holeVerts; i++) {
    const a = (i / holeVerts) * TAU;
    const rx = r * (0.52 + rnd() * 0.16);
    const ry = r * (0.44 + rnd() * 0.16);
    holePts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  traceFracturePoly(c, holePts);
  c.fillStyle = fractureRgba(pal.darkRgb, 0.92);
  c.fill();

  // Еле заметная деревянная балка в глубине пробоины
  c.fillStyle = fractureRgba(shiftRgb(pal.darkRgb, 12, 8, 5), 0.75);
  c.fillRect(cx - 7, cy - r * 0.45, 14, r * 0.9);

  // 2. Построчно рисуем сломанные концы досок с острыми зубцами щеп
  for (let row = minRow; row <= maxRow; row++) {
    const py = row * plankH;
    const pcy = py + plankH * 0.5;
    const dy = Math.abs(pcy - cy);
    if (dy > r * 0.88) continue;

    const span = Math.sqrt(Math.max(0, r * r * 0.72 - dy * dy));
    if (span < 6) continue;

    const leftBreak = cx - span * (0.68 + rnd() * 0.34);
    const rightBreak = cx + span * (0.68 + rnd() * 0.34);

    // Продольные трещины в соседних досках у края пролома
    c.strokeStyle = fractureRgba(pal.darkRgb, 0.72);
    c.lineWidth = 1.25;
    c.beginPath();
    c.moveTo(leftBreak - 10 - rnd() * r * 0.4, py + plankH * (0.3 + rnd() * 0.4));
    c.lineTo(leftBreak, py + plankH * 0.5);
    c.moveTo(rightBreak, py + plankH * 0.5);
    c.lineTo(rightBreak + 10 + rnd() * r * 0.4, py + plankH * (0.3 + rnd() * 0.4));
    c.stroke();

    // Зазубренные концы слома (слева и справа от пробоины)
    for (const side of [-1, 1]) {
      const bx = side < 0 ? leftBreak : rightBreak;
      const dir = -side; // зубцы торчат внутрь пробоины
      const jag1 = (4 + rnd() * 9) * dir;
      const jag2 = (2 + rnd() * 7) * dir;
      const jag3 = (5 + rnd() * 10) * dir;

      // Тень под зазубренным краем доски
      c.fillStyle = 'rgba(0, 0, 0, 0.52)';
      c.beginPath();
      c.moveTo(bx - dir * 5, py + 1.5);
      c.lineTo(bx + jag1, py + plankH * 0.22 + 2);
      c.lineTo(bx + jag2 * 0.5, py + plankH * 0.5 + 2);
      c.lineTo(bx + jag3, py + plankH * 0.78 + 2);
      c.lineTo(bx - dir * 5, py + plankH + 1);
      c.closePath();
      c.fill();

      // Тело сломанного конца доски
      const plankRgb = shiftRgb(pal.baseRgb, Math.round((rnd() - 0.5) * 14), Math.round((rnd() - 0.5) * 10), Math.round((rnd() - 0.5) * 8));
      c.fillStyle = fractureRgba(plankRgb, 0.94);
      c.beginPath();
      c.moveTo(bx - dir * 6, py + 0.8);
      c.lineTo(bx + jag1, py + plankH * 0.22);
      c.lineTo(bx + jag2 * 0.4, py + plankH * 0.5);
      c.lineTo(bx + jag3, py + plankH * 0.78);
      c.lineTo(bx - dir * 6, py + plankH - 0.8);
      c.closePath();
      c.fill();

      // Светлый свежий скол древесины по зазубренной кромке
      c.strokeStyle = fractureRgba(freshWood, 0.78);
      c.lineWidth = 1.35;
      c.beginPath();
      c.moveTo(bx, py + 1);
      c.lineTo(bx + jag1, py + plankH * 0.22);
      c.lineTo(bx + jag2 * 0.4, py + plankH * 0.5);
      c.lineTo(bx + jag3, py + plankH * 0.78);
      c.lineTo(bx, py + plankH - 1);
      c.stroke();
    }
  }

  // Деликатный акцент в глубине пробоины
  if (accent.veinRgb) {
    const eg = c.createRadialGradient(cx, cy, 1, cx, cy, r * 0.34);
    eg.addColorStop(0, fractureRgba(accent.veinRgb, accent.veinAlpha * 0.65));
    eg.addColorStop(1, fractureRgba(accent.glowRgb, 0));
    c.fillStyle = eg;
    c.beginPath();
    c.arc(cx, cy, r * 0.34, 0, TAU);
    c.fill();
  }
}

// Художественная, привязанная к материалу и реальной сетке плиток отрисовка кратера в оффскрин-кэш
function renderCraterFractureToCache(fr) {
  const pal = fr.palette || getArenaFloorPalette();
  const accent = getFractureStyleAccent(fr.style, pal);
  const cx = fr.x;
  const cy = fr.y;
  const r = clamp(fr.radius || 56, 22, FRACTURE_MAX_RADIUS);
  const intensity = clamp(fr.intensity || 1, 1, 2);
  const rnd = createFractureRng(fr.seed);
  const surface = pal.surfaceKind || 'stone';

  const pad = Math.ceil(r * 0.42) + 22;
  const size = Math.ceil((r + pad) * 2);
  fr.cacheX = Math.floor(cx - size * 0.5);
  fr.cacheY = Math.floor(cy - size * 0.5);

  const c = ensureFractureCacheCanvas(fr, size, size);
  if (!c) return;
  c.clearRect(0, 0, fr.cacheW, fr.cacheH);
  c.save();
  c.translate(-fr.cacheX, -fr.cacheY);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // 1. Отрисовка основы по материалу арены (без огромной тёмной кляксы поверх пола!)
  if (surface === 'sand') {
    drawSandCrater(c, cx, cy, r, pal, accent, intensity, rnd);
  } else if (surface === 'wood') {
    drawWoodFracture(c, cx, cy, r, pal, accent, intensity, rnd);
  } else if (surface === 'asphalt') {
    drawAsphaltFracture(c, cx, cy, r, pal, accent, intensity, rnd);
  } else {
    drawTiledStoneFracture(c, cx, cy, r, pal, accent, intensity, rnd, fr.style);
  }

  // 2. Компактная угловатая центральная воронка и неравномерные кластерные трещины (для твёрдых поверхностей)
  if (surface !== 'sand' && surface !== 'wood') {
    // Лёгкий локальный нагар только у самой кромки эпицентра (для fire / fp_shatter / necro)
    if (fr.style === 'fire' || fr.style === 'fp_shatter' || fr.style === 'necro') {
      const scorchR = r * 0.46;
      const sg = c.createRadialGradient(cx, cy, scorchR * 0.15, cx, cy, scorchR);
      sg.addColorStop(0, fractureRgba(pal.darkRgb, 0.32));
      sg.addColorStop(0.55, fractureRgba(accent.glowRgb, accent.scorchAlpha * 0.72));
      sg.addColorStop(1, fractureRgba(accent.glowRgb, 0));
      c.fillStyle = sg;
      c.beginPath();
      c.arc(cx, cy, scorchR, 0, TAU);
      c.fill();
    }

    // Компактная асимметричная впадина в эпицентре удара
    const pitVerts = 7 + Math.floor(rnd() * 3);
    const pitPts = [];
    for (let i = 0; i < pitVerts; i++) {
      const a = (i / pitVerts) * TAU + (rnd() - 0.5) * 0.34;
      const pr = r * (0.12 + rnd() * 0.12) * (0.9 + intensity * 0.08);
      pitPts.push({ x: cx + Math.cos(a) * pr, y: cy + Math.sin(a) * pr });
    }
    traceFracturePoly(c, pitPts);
    c.fillStyle = fractureRgba(pal.darkRgb, 0.88);
    c.fill();

    // Светлая фаска скола по освещённой части кромки впадины
    c.strokeStyle = fractureRgba(accent.rimRgb, pal.surfaceKind === 'marble' ? 0.56 : 0.38);
    c.lineWidth = 1.15;
    c.beginPath();
    for (let i = 0; i < Math.ceil(pitPts.length * 0.55); i++) {
      const pt = pitPts[i];
      if (i === 0) c.moveTo(pt.x, pt.y);
      else c.lineTo(pt.x, pt.y);
    }
    c.stroke();

    // Тлеющая сердцевина внутри пролома (для магических/огненных стилей)
    if (accent.veinRgb) {
      const eg = c.createRadialGradient(cx, cy, 1, cx, cy, r * 0.22);
      eg.addColorStop(0, fractureRgba(accent.veinRgb, accent.veinAlpha * 0.85));
      eg.addColorStop(0.55, fractureRgba(accent.glowRgb, accent.scorchAlpha * 0.8));
      eg.addColorStop(1, fractureRgba(accent.glowRgb, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(cx, cy, r * 0.22, 0, TAU);
      c.fill();
    }

    // Неравномерные кластерные трещины (не ровная звёздочка!)
    const crackCount = clamp(Math.round(5 + r / 18 + intensity * 1.4), 5, 11);
    let curA = rnd() * TAU;
    for (let i = 0; i < crackCount; i++) {
      // Переменный шаг углов: кластеры по 2-3 трещины + широкие нетронутые промежутки
      const gapMul = i % 3 === 0 ? 1.48 : i % 3 === 1 ? 0.46 : 1.06;
      curA += (TAU / crackCount) * gapMul * (0.72 + rnd() * 0.56);

      const totalL = r * (0.48 + rnd() * 0.62);
      const segs = r >= 72 ? 4 : 3;
      let px = cx + Math.cos(curA) * (r * 0.08);
      let py = cy + Math.sin(curA) * (r * 0.08);
      let a = curA + (rnd() - 0.5) * 0.24;
      const pts = [{ x: px, y: py, a }];
      for (let k = 0; k < segs; k++) {
        const sl = (totalL / segs) * (0.64 + rnd() * 0.68);
        a += (rnd() < 0.5 ? 1 : -1) * (0.16 + rnd() * 0.44);
        px += Math.cos(a) * sl;
        py += Math.sin(a) * sl;
        pts.push({ x: px, y: py, a });
      }

      const baseW = clamp(1.7 + (r / 74) * (0.85 + intensity * 0.25), 1.6, 3.4);
      for (let k = 0; k < pts.length - 1; k++) {
        const frac = k / (pts.length - 1);
        const segW = Math.max(0.7, baseW * (1 - frac * 0.68));
        c.strokeStyle = fractureRgba(pal.darkRgb, 0.92 - frac * 0.22);
        c.lineWidth = segW;
        c.beginPath();
        c.moveTo(pts[k].x, pts[k].y);
        c.lineTo(pts[k + 1].x, pts[k + 1].y);
        c.stroke();

        // Деликатная жила стилевого акцента строго внутри глубины первых 1-2 сегментов
        if (k < 2 && accent.veinRgb) {
          c.strokeStyle = fractureRgba(accent.veinRgb, accent.veinAlpha * (1 - k * 0.45));
          c.lineWidth = Math.max(0.65, segW * 0.36);
          c.beginPath();
          c.moveTo(pts[k].x, pts[k].y);
          c.lineTo(pts[k + 1].x, pts[k + 1].y);
          c.stroke();
        }

        // Светлая каменная фаска скола вдоль края трещины
        if (k < 2) {
          const perpX = -Math.sin(pts[k].a);
          const perpY = Math.cos(pts[k].a);
          c.strokeStyle = fractureRgba(pal.lightRgb, pal.surfaceKind === 'marble' ? 0.52 : 0.34);
          c.lineWidth = 0.85;
          c.beginPath();
          c.moveTo(pts[k].x + perpX * 1.25, pts[k].y + perpY * 1.25);
          c.lineTo(pts[k + 1].x + perpX * 1.25, pts[k + 1].y + perpY * 1.25);
          c.stroke();
        }
      }

      // 1-2 острых боковых ответвления
      if (rnd() < 0.68 && pts.length > 2) {
        const node = pts[1];
        const bSide = rnd() < 0.5 ? 1 : -1;
        const ba = node.a + bSide * (0.48 + rnd() * 0.62);
        const bl = totalL * (0.2 + rnd() * 0.24);
        const mx = node.x + Math.cos(ba) * bl * 0.52;
        const my = node.y + Math.sin(ba) * bl * 0.52;
        const ex = mx + Math.cos(ba + (rnd() - 0.5) * 0.55) * bl * 0.52;
        const ey = my + Math.sin(ba + (rnd() - 0.5) * 0.55) * bl * 0.52;
        c.strokeStyle = fractureRgba(pal.darkRgb, 0.78);
        c.lineWidth = 1.05;
        c.beginPath();
        c.moveTo(node.x, node.y);
        c.lineTo(mx, my);
        c.lineTo(ex, ey);
        c.stroke();
      }
    }
  }

  // 3. Особые стилевые детали ('slash', 'holy', 'fire')
  if (fr.style === 'slash') {
    const slashA = rnd() * PI;
    const cosS = Math.cos(slashA);
    const sinS = Math.sin(slashA);
    const pxS = -sinS;
    const pyS = cosS;
    for (let k = -1; k <= 1; k++) {
      if (k !== 0 && rnd() < 0.35) continue;
      const off = k * (r * (0.14 + rnd() * 0.08));
      const halfL = r * (k === 0 ? 0.94 : 0.52 + rnd() * 0.22);
      const sx = cx + pxS * off - cosS * halfL;
      const sy = cy + pyS * off - sinS * halfL;
      const ex = cx + pxS * off + cosS * halfL;
      const ey = cy + pyS * off + sinS * halfL;
      const mx = cx + pxS * (off + (rnd() - 0.5) * 4);
      const my = cy + pyS * (off + (rnd() - 0.5) * 4);

      // Глубокий клиновидный след рассечения
      c.strokeStyle = fractureRgba(pal.darkRgb, 0.94);
      c.lineWidth = k === 0 ? 3.2 : 1.5;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(mx, my);
      c.lineTo(ex, ey);
      c.stroke();

      // Яркая сколотая фаска по краю рассечения
      c.strokeStyle = fractureRgba(accent.rimRgb, k === 0 ? 0.56 : 0.34);
      c.lineWidth = k === 0 ? 1.15 : 0.8;
      c.beginPath();
      c.moveTo(sx + pxS * 1.6, sy + pyS * 1.6);
      c.lineTo(mx + pxS * 1.6, my + pyS * 1.6);
      c.lineTo(ex + pxS * 1.6, ey + pyS * 1.6);
      c.stroke();

      // Мелкая крошка вдоль главного разреза
      if (k === 0) {
        for (let g = 0; g < 10; g++) {
          const t = (rnd() - 0.5) * 1.7;
          const sideOff = (rnd() < 0.5 ? 1 : -1) * (3 + rnd() * 9);
          const gx = cx + cosS * (halfL * t) + pxS * sideOff;
          const gy = cy + sinS * (halfL * t) + pyS * sideOff;
          c.fillStyle = fractureRgba(pal.dustRgb, 0.55 + rnd() * 0.3);
          c.fillRect(gx, gy, 1.8 + rnd() * 2.2, 1.5 + rnd() * 1.8);
        }
      }
    }
  } else if (fr.style === 'holy') {
    // Деликатный выжженный золотой след-дуги внутри растрескавшегося камня
    c.strokeStyle = fractureRgba(accent.veinRgb, 0.34);
    c.lineWidth = 1.25;
    for (let i = 0; i < 4; i++) {
      const a0 = (i / 4) * TAU + rnd() * 0.35;
      c.beginPath();
      c.arc(cx, cy, r * (0.48 + rnd() * 0.14), a0, a0 + 0.72 + rnd() * 0.35);
      c.stroke();
    }
  } else if (fr.style === 'fire') {
    // 4-7 крошечных тлеющих углей в глубине центрального пролома
    const emberCount = 4 + Math.floor(rnd() * 4);
    for (let i = 0; i < emberCount; i++) {
      const ea = rnd() * TAU;
      const ed = r * (0.04 + rnd() * 0.22);
      c.fillStyle = fractureRgba(accent.veinRgb, 0.62 + rnd() * 0.28);
      c.beginPath();
      c.arc(cx + Math.cos(ea) * ed, cy + Math.sin(ea) * ed, 1.3 + rnd() * 1.6, 0, TAU);
      c.fill();
    }
  }

  // 4. Вывернутые осколки, щебень или щепки естественными кластерами (15-35 шт.)
  drawFractureRubbleClusters(c, cx, cy, r, pal, intensity, rnd, surface);

  c.restore();
}

// Художественная отрисовка линейного разлома (от ударной волны земли) в оффскрин-кэш
function renderCrackFractureToCache(fr) {
  const pal = fr.palette || getArenaFloorPalette();
  const surface = pal.surfaceKind || 'stone';
  const segsList = Array.isArray(fr.segments) && fr.segments.length > 0
    ? fr.segments
    : [{ x1: fr.x1, y1: fr.y1, x2: fr.x2, y2: fr.y2, width: fr.width || 70, seed: fr.seed }];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxW = 40;
  for (const sg of segsList) {
    minX = Math.min(minX, sg.x1, sg.x2);
    minY = Math.min(minY, sg.y1, sg.y2);
    maxX = Math.max(maxX, sg.x1, sg.x2);
    maxY = Math.max(maxY, sg.y1, sg.y2);
    maxW = Math.max(maxW, sg.width || 70);
  }

  const pad = Math.ceil(maxW * 0.72) + 24;
  fr.cacheX = Math.floor(minX - pad);
  fr.cacheY = Math.floor(minY - pad);
  const w = Math.ceil(maxX - minX + pad * 2);
  const h = Math.ceil(maxY - minY + pad * 2);

  const c = ensureFractureCacheCanvas(fr, w, h);
  if (!c) return;
  c.clearRect(0, 0, fr.cacheW, fr.cacheH);
  c.save();
  c.translate(-fr.cacheX, -fr.cacheY);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  for (let sgIdx = 0; sgIdx < segsList.length; sgIdx++) {
    const sg = segsList[sgIdx];
    const x1 = sg.x1;
    const y1 = sg.y1;
    const x2 = sg.x2;
    const y2 = sg.y2;
    const width = sg.width || 70;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const perpX = -sinA;
    const perpY = cosA;
    const len = Math.max(8, dist(x1, y1, x2, y2));
    const rnd = createFractureRng(sg.seed || Math.round(x1 * 17.3 + y1 * 31.7 + x2 * 11.1 + y2 * 7.9));

    const spine = [{ x: x1, y: y1, w: 0.95 + rnd() * 0.35, t: 0 }];
    let d = 0;
    let lat = (rnd() - 0.5) * width * 0.14;
    while (d < len - 9) {
      const step = 9 + rnd() * 15;
      d = Math.min(len, d + step);
      const t = d / len;
      if (d >= len) {
        spine.push({ x: x2, y: y2, w: 0.55 + rnd() * 0.25, t: 1 });
      } else {
        lat = clamp(lat * 0.42 + (rnd() - 0.5) * width * 0.34, -width * 0.24, width * 0.24);
        const depthVar = 0.58 + rnd() * 0.66 * (1 - t * 0.25);
        spine.push({
          x: x1 + cosA * d + perpX * lat,
          y: y1 + sinA * d + perpY * lat,
          w: depthVar,
          t
        });
      }
    }
    if (spine.length < 2) spine.push({ x: x2, y: y2, w: 0.7, t: 1 });

    // 1. Для песка — выбитый песчаный вал по обе стороны борозды; для асфальта — полоска бетонной подложки
    if (surface === 'sand') {
      for (let i = 0; i < spine.length - 1; i++) {
        const a = spine[i];
        const b = spine[i + 1];
        c.strokeStyle = fractureRgba(pal.lightRgb, 0.38);
        c.lineWidth = width * 0.32 * a.w;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    } else if (surface === 'asphalt') {
      const concreteRgb = shiftRgb(pal.baseRgb, 32, 34, 38);
      for (let i = 0; i < spine.length - 1; i++) {
        const a = spine[i];
        const b = spine[i + 1];
        c.strokeStyle = fractureRgba(concreteRgb, 0.56);
        c.lineWidth = 6.5 + a.w * 4.2;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    }

    // 2. Сколотые края плиток / вывернутые пластины по обе стороны разлома
    if (surface !== 'sand') {
      const slabCount = Math.max(2, Math.round(len / 20));
      for (let i = 0; i < slabCount; i++) {
        const segIdx = Math.min(spine.length - 2, Math.floor(rnd() * (spine.length - 1)));
        const frac = rnd();
        const bx = lerp(spine[segIdx].x, spine[segIdx + 1].x, frac);
        const by = lerp(spine[segIdx].y, spine[segIdx + 1].y, frac);
        const side = i % 2 === 0 ? 1 : -1;
        const off = (4.5 + rnd() * (width * 0.16)) * side;
        const sx = bx + perpX * off;
        const sy = by + perpY * off;
        const pw = surface === 'wood' ? 7 + rnd() * 7 : 5 + rnd() * 6.5;
        const ph = surface === 'wood' ? 2.2 + rnd() * 1.8 : 3.6 + rnd() * 4.8;
        drawFractureDebrisPiece(c, sx, sy, pw, ph, angle + (rnd() - 0.5) * 0.7, pal, rnd, surface);
      }
    }

    // 3. Основной рваный разлом с переменной глубиной и светлой фаской скола
    for (let i = 0; i < spine.length - 1; i++) {
      const a = spine[i];
      const b = spine[i + 1];
      const edgeW = 4.0 + a.w * 3.0;
      const coreW = 1.8 + a.w * 2.2;

      // Широкий скол кромки
      c.strokeStyle = fractureRgba(pal.darkRgb, 0.42);
      c.lineWidth = edgeW;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();

      // Глубокая тёмная трещина
      c.strokeStyle = fractureRgba(pal.darkRgb, 0.92);
      c.lineWidth = coreW;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();

      // Светлая каменная/мраморная/древесная фаска по одной стороне разлома
      c.strokeStyle = fractureRgba(pal.lightRgb, surface === 'marble' ? 0.56 : 0.4);
      c.lineWidth = 1.05;
      c.beginPath();
      c.moveTo(a.x + perpX * (coreW * 0.65 + 0.9), a.y + perpY * (coreW * 0.65 + 0.9));
      c.lineTo(b.x + perpX * (coreW * 0.65 + 0.9), b.y + perpY * (coreW * 0.65 + 0.9));
      c.stroke();
    }

    // 4. Острые боковые ответвления и каменная крошка вдоль краёв
    const branches = Math.max(3, Math.round(len / 14));
    for (let i = 0; i < branches; i++) {
      const segIdx = Math.min(spine.length - 2, Math.floor(rnd() * (spine.length - 1)));
      const frac = rnd();
      const bx = lerp(spine[segIdx].x, spine[segIdx + 1].x, frac);
      const by = lerp(spine[segIdx].y, spine[segIdx + 1].y, frac);
      const bSide = rnd() < 0.5 ? 1 : -1;
      let bAngle = angle + bSide * (0.45 + rnd() * 0.78);
      const bSegs = rnd() < 0.55 ? 3 : 2;
      const bW = 1.45 + rnd() * 1.1;
      let px = bx;
      let py = by;
      for (let sIdx = 0; sIdx < bSegs; sIdx++) {
        const segL = (6 + rnd() * (width * 0.17)) * (1 - sIdx * 0.18);
        bAngle += (rnd() - 0.5) * 0.62;
        const nx = px + Math.cos(bAngle) * segL;
        const ny = py + Math.sin(bAngle) * segL;
        c.strokeStyle = fractureRgba(pal.darkRgb, 0.86 - sIdx * 0.16);
        c.lineWidth = Math.max(0.7, bW * (1 - sIdx * 0.3));
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(nx, ny);
        c.stroke();

        if (sIdx === 0) {
          c.strokeStyle = fractureRgba(pal.lightRgb, 0.3);
          c.lineWidth = 0.75;
          c.beginPath();
          c.moveTo(px + 1, py + 1);
          c.lineTo(nx + 1, ny + 1);
          c.stroke();
        }
        px = nx;
        py = ny;
      }

      // Крошка и мелкие осколки вдоль боковых веток
      if (rnd() < 0.78) {
        const gx = bx + perpX * bSide * (6 + rnd() * width * 0.24) + (rnd() - 0.5) * 7;
        const gy = by + perpY * bSide * (6 + rnd() * width * 0.24) + (rnd() - 0.5) * 7;
        if (rnd() < 0.45) {
          drawFractureDebrisPiece(c, gx, gy, 2.4 + rnd() * 3.0, 2.0 + rnd() * 2.4, rnd() * TAU, pal, rnd, surface);
        } else {
          c.fillStyle = fractureRgba(pal.dustRgb, 0.48 + rnd() * 0.32);
          c.fillRect(gx, gy, 1.5 + rnd() * 2.2, 1.3 + rnd() * 1.9);
        }
      }
    }
  }

  c.restore();
}

// Единая точка сборки оффскрин-кэша (контракт для Визуалиста)
function renderFractureToCache(fr) {
  if (!fr) return null;
  if (fr.kind === 'crack') {
    renderCrackFractureToCache(fr);
  } else {
    renderCraterFractureToCache(fr);
  }
  return fr.cacheCanvas;
}

function enforceArenaFractureLimit() {
  while (arenaFractures.length > MAX_ARENA_FRACTURES) {
    arenaFractures.shift();
  }
}

function addArenaCraterFracture(cx, cy, radius = 56, style = 'stone', seed = 0) {
  const r = clamp(radius || 56, 22, FRACTURE_MAX_RADIUS);
  const finalSeed = seed
    ? Math.abs(Math.floor(seed))
    : Math.abs(Math.round(cx * 29.3 + cy * 47.1 + r * 13.7)) || 4242;
  const pal = getArenaFloorPalette();
  impactDecalCount++;

  // Анти-наложение: ищем ближайший существующий кратер в радиусе слияния
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < arenaFractures.length; i++) {
    const existing = arenaFractures[i];
    if (existing.kind !== 'crater') continue;
    const d = dist(existing.x, existing.y, cx, cy);
    const mergeThreshold = (existing.radius + r) * FRACTURE_MERGE_DIST_FACTOR;
    if (d < mergeThreshold && d < bestD) {
      best = existing;
      bestD = d;
    }
  }

  if (best) {
    best.radius = Math.min(FRACTURE_MAX_RADIUS, Math.max(best.radius, r) + 10);
    const oldPrio = FRACTURE_STYLE_PRIORITY[best.style] || 1;
    const newPrio = FRACTURE_STYLE_PRIORITY[style] || 1;
    if (newPrio >= oldPrio) {
      best.style = style;
    }
    best.life = best.maxLife;
    best.fadeSec = ARENA_FRACTURE_FADE_SEC;
    best.intensity = Math.min(2, (best.intensity || 1) + 0.35);
    best.merges = (best.merges || 0) + 1;
    best.palette = pal;
    renderFractureToCache(best);
    return best;
  }

  const fr = {
    id: arenaFractureNextId++,
    kind: 'crater',
    x: cx,
    y: cy,
    radius: r,
    style: style || 'stone',
    seed: finalSeed,
    intensity: 1,
    merges: 0,
    life: ARENA_FRACTURE_MAX_LIFE,
    maxLife: ARENA_FRACTURE_MAX_LIFE,
    fadeSec: ARENA_FRACTURE_FADE_SEC,
    palette: pal,
    cacheCanvas: null,
    cacheX: 0,
    cacheY: 0,
    cacheW: 0,
    cacheH: 0
  };
  renderFractureToCache(fr);
  arenaFractures.push(fr);
  enforceArenaFractureLimit();
  return fr;
}

function stampGroundCrack(x1, y1, x2, y2, width = 70, seed = 0) {
  const finalSeed = seed
    ? Math.abs(Math.floor(seed))
    : Math.abs(Math.round(x1 * 17.3 + y1 * 31.7 + x2 * 11.1 + y2 * 7.9)) || 1337;
  const pal = getArenaFloorPalette();
  const seg = { x1, y1, x2, y2, width: width || 70, seed: finalSeed };
  impactDecalCount++;

  // Если рядом заканчивается свежая цепочка трещин (одна ударная волна), объединяем сегмент в неё
  for (let i = arenaFractures.length - 1; i >= 0; i--) {
    const existing = arenaFractures[i];
    if (existing.kind !== 'crack' || !Array.isArray(existing.segments) || existing.segments.length >= 12) continue;
    const lastSeg = existing.segments[existing.segments.length - 1];
    if (dist(lastSeg.x2, lastSeg.y2, x1, y1) <= 36) {
      existing.segments.push(seg);
      existing.x2 = x2;
      existing.y2 = y2;
      existing.x = (existing.x1 + x2) * 0.5;
      existing.y = (existing.y1 + y2) * 0.5;
      existing.life = existing.maxLife;
      existing.palette = pal;
      renderFractureToCache(existing);
      return existing;
    }
  }

  const fr = {
    id: arenaFractureNextId++,
    kind: 'crack',
    x: (x1 + x2) * 0.5,
    y: (y1 + y2) * 0.5,
    x1,
    y1,
    x2,
    y2,
    width: width || 70,
    radius: Math.max((width || 70) * 0.6, dist(x1, y1, x2, y2) * 0.5),
    style: 'stone',
    seed: finalSeed,
    intensity: 1,
    merges: 0,
    segments: [seg],
    life: ARENA_FRACTURE_MAX_LIFE,
    maxLife: ARENA_FRACTURE_MAX_LIFE,
    fadeSec: ARENA_FRACTURE_FADE_SEC,
    palette: pal,
    cacheCanvas: null,
    cacheX: 0,
    cacheY: 0,
    cacheW: 0,
    cacheH: 0
  };
  renderFractureToCache(fr);
  arenaFractures.push(fr);
  enforceArenaFractureLimit();
  return fr;
}

function updateArenaFractures(dt) {
  if (!dt || arenaFractures.length === 0) return;
  for (let i = arenaFractures.length - 1; i >= 0; i--) {
    const fr = arenaFractures[i];
    fr.life -= dt;
    if (fr.life <= 0) {
      arenaFractures.splice(i, 1);
    }
  }
}

function drawArenaFractures(targetCtx) {
  if (!targetCtx || arenaFractures.length === 0) return;
  targetCtx.save();
  targetCtx.beginPath();
  targetCtx.rect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
  targetCtx.clip();

  for (let i = 0; i < arenaFractures.length; i++) {
    const fr = arenaFractures[i];
    if (!fr.cacheCanvas) {
      renderFractureToCache(fr);
    }
    if (!fr.cacheCanvas) continue;
    const fadeSec = fr.fadeSec || ARENA_FRACTURE_FADE_SEC;
    const alpha = fr.life < fadeSec ? clamp(fr.life / fadeSec, 0, 1) : 1;
    if (alpha <= 0.004) continue;
    targetCtx.globalAlpha = alpha;
    targetCtx.drawImage(fr.cacheCanvas, fr.cacheX, fr.cacheY);
  }
  targetCtx.restore();
}

function stampWallCrack(x, y, angle) {
  const c = arenaCtx;
  const cx = clamp(x + Math.cos(angle) * 10, 6, WORLD_W - 6);
  const cy = clamp(y + Math.sin(angle) * 10, 6, WORLD_H - 6);
  c.save();

  c.fillStyle = 'rgba(8, 7, 8, 0.86)';
  c.beginPath();
  c.arc(cx, cy, 10, 0, TAU);
  c.fill();

  for (let i = 0; i < 7; i++) {
    const a = (TAU / 7) * i + (Math.random() - 0.5) * 0.45;
    const r1 = 10 + Math.random() * 12;
    const r2 = r1 + 10 + Math.random() * 18;
    c.strokeStyle = 'rgba(6, 5, 6, 0.92)';
    c.lineWidth = 2.2 - i * 0.12;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * r1 + (Math.random() - 0.5) * 4, cy + Math.sin(a) * r1 + (Math.random() - 0.5) * 4);
    c.lineTo(cx + Math.cos(a + (Math.random() - 0.5) * 0.4) * r2, cy + Math.sin(a + (Math.random() - 0.5) * 0.4) * r2);
    c.stroke();

    c.strokeStyle = 'rgba(98, 86, 78, 0.4)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx + 1, cy + 1);
    c.lineTo(cx + Math.cos(a) * r1 + 1, cy + Math.sin(a) * r1 + 1);
    c.stroke();
  }
  c.restore();
}

function stampCraterCircle(cx, cy, radius, seed = 0) {
  return addArenaCraterFracture(cx, cy, radius || 110, 'crater_circle', seed);
}

// Универсальная детерминированная штамповка кратера/трещин/камушков от мощных атак
// style: 'stone' | 'fp_shatter' | 'fire' | 'holy' | 'necro' | 'slash' | 'crater_circle'
function stampImpactCrater(cx, cy, radius = 56, style = 'stone', seed = 0) {
  return addArenaCraterFracture(cx, cy, radius, style, seed);
}

function stampDestroyedPillar(rect) {
  const c = arenaCtx;
  const theme = currentMap.theme;
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const maxDim = Math.max(rect.w, rect.h);
  const minDim = Math.min(rect.w, rect.h);

  // Детерминированный генератор по координатам колонны (одинаковые руины у хоста и гостей)
  let seed = Math.round(rect.x * 13.7 + rect.y * 7.3 + rect.w * 3.1 + rect.h * 5.9);
  const rnd = () => {
    seed += 1.6180339;
    return seededRand(seed);
  };

  c.save();
  c.beginPath();
  c.rect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
  c.clip();

  // 1. Закрашиваем силуэт бывшей колонны тоном пола с лёгкой неровной каменной фактурой
  c.fillStyle = `rgb(${theme.floorR}, ${theme.floorG}, ${theme.floorB})`;
  c.fillRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
  for (let i = 0; i < 6; i++) {
    const px = rect.x + rnd() * rect.w;
    const py = rect.y + rnd() * rect.h;
    c.fillStyle = `rgba(${theme.floorR - 10}, ${theme.floorG - 10}, ${theme.floorB - 9}, 0.25)`;
    c.fillRect(px - 6, py - 6, 8 + rnd() * 14, 8 + rnd() * 14);
  }

  // 2. Асимметричное тёмное пятно скола и каменной пыли
  const dustOffX = (rnd() - 0.5) * maxDim * 0.28;
  const dustOffY = (rnd() - 0.5) * maxDim * 0.28;
  const dustRad = maxDim * (1.02 + rnd() * 0.22);
  const dustGrad = c.createRadialGradient(cx + dustOffX, cy + dustOffY, 6, cx + dustOffX, cy + dustOffY, dustRad);
  dustGrad.addColorStop(0, 'rgba(9, 7, 8, 0.72)');
  dustGrad.addColorStop(0.45, 'rgba(26, 22, 20, 0.44)');
  dustGrad.addColorStop(0.78, 'rgba(54, 48, 43, 0.18)');
  dustGrad.addColorStop(1, 'rgba(20, 16, 16, 0)');
  c.fillStyle = dustGrad;
  c.beginPath();
  c.ellipse(
    cx + dustOffX,
    cy + dustOffY,
    dustRad * (0.95 + rnd() * 0.25),
    dustRad * (0.78 + rnd() * 0.25),
    rnd() * PI,
    0,
    TAU
  );
  c.fill();

  // 3. Рваные ветвящиеся трещины разной длины и толщины (без симметричной «звёздочки»)
  const crackCount = 5 + Math.floor(rnd() * 3);
  let curAngle = rnd() * TAU;
  for (let i = 0; i < crackCount; i++) {
    curAngle += (TAU / crackCount) * (0.55 + rnd() * 0.9);
    const startR = minDim * (0.12 + rnd() * 0.22);
    const totalLen = maxDim * (0.48 + rnd() * 0.78);
    const segs = 3 + Math.floor(rnd() * 3);
    const baseWidth = 1.4 + rnd() * 1.6;

    let x = cx + Math.cos(curAngle) * startR;
    let y = cy + Math.sin(curAngle) * startR;
    let a = curAngle + (rnd() - 0.5) * 0.35;

    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(7, 6, 7, 0.88)';
    c.lineWidth = baseWidth;
    c.beginPath();
    c.moveTo(x, y);

    const pts = [{ x, y, a }];
    for (let s = 1; s <= segs; s++) {
      const segLen = (totalLen / segs) * (0.72 + rnd() * 0.55);
      a += (rnd() - 0.5) * 0.65;
      x += Math.cos(a) * segLen;
      y += Math.sin(a) * segLen;
      c.lineTo(x, y);
      pts.push({ x, y, a });
    }
    c.stroke();

    // Тонкий светлый скол кромки вдоль главной трещины
    c.strokeStyle = theme.blockBase > 90 ? 'rgba(255, 248, 226, 0.42)' : 'rgba(148, 138, 126, 0.34)';
    c.lineWidth = 1.0;
    c.beginPath();
    c.moveTo(pts[0].x + 1.3, pts[0].y + 1.3);
    for (let s = 1; s < pts.length; s++) {
      c.lineTo(pts[s].x + 1.3, pts[s].y + 1.3);
    }
    c.stroke();

    // Ветвящиеся боковые отростки на 1-2 узлах трещины
    const branchCount = rnd() < 0.65 ? 2 : 1;
    for (let b = 0; b < branchCount; b++) {
      const node = pts[1 + Math.floor(rnd() * Math.max(1, pts.length - 2))];
      const bSign = rnd() < 0.5 ? 1 : -1;
      const bAng = node.a + bSign * (0.45 + rnd() * 0.75);
      const bLen = totalLen * (0.24 + rnd() * 0.3);
      const midX = node.x + Math.cos(bAng) * bLen * 0.52 + (rnd() - 0.5) * 5;
      const midY = node.y + Math.sin(bAng) * bLen * 0.52 + (rnd() - 0.5) * 5;
      const endX = node.x + Math.cos(bAng + (rnd() - 0.5) * 0.4) * bLen;
      const endY = node.y + Math.sin(bAng + (rnd() - 0.5) * 0.4) * bLen;

      c.strokeStyle = 'rgba(9, 8, 9, 0.78)';
      c.lineWidth = Math.max(0.9, baseWidth * 0.56);
      c.beginPath();
      c.moveTo(node.x, node.y);
      c.lineTo(midX, midY);
      c.lineTo(endX, endY);
      c.stroke();
    }
  }

  // 4. Асимметричный сломанный постамент / рваное основание колонны
  const stumpVerts = 8 + Math.floor(rnd() * 3);
  const stumpPts = [];
  const stumpOffX = (rnd() - 0.5) * rect.w * 0.14;
  const stumpOffY = (rnd() - 0.5) * rect.h * 0.14;
  for (let i = 0; i < stumpVerts; i++) {
    const a = (TAU * i) / stumpVerts + (rnd() - 0.5) * 0.24;
    const rx = rect.w * (0.28 + rnd() * 0.24);
    const ry = rect.h * (0.28 + rnd() * 0.24);
    stumpPts.push({
      x: cx + stumpOffX + Math.cos(a) * rx,
      y: cy + stumpOffY + Math.sin(a) * ry
    });
  }

  // Тень под сломанным основанием
  c.fillStyle = 'rgba(6, 5, 6, 0.58)';
  c.beginPath();
  stumpPts.forEach((pt, idx) => {
    if (idx === 0) c.moveTo(pt.x + 4, pt.y + 5);
    else c.lineTo(pt.x + 4, pt.y + 5);
  });
  c.closePath();
  c.fill();

  // Само рваное каменное основание
  const baseShade = theme.blockBase;
  c.fillStyle = `rgb(${baseShade - 6}, ${baseShade - 8}, ${baseShade - 10})`;
  c.strokeStyle = 'rgba(10, 9, 10, 0.9)';
  c.lineWidth = 1.8;
  c.beginPath();
  stumpPts.forEach((pt, idx) => {
    if (idx === 0) c.moveTo(pt.x, pt.y);
    else c.lineTo(pt.x, pt.y);
  });
  c.closePath();
  c.fill();
  c.stroke();

  // Внутренний светлый скол на сломанном постаменте и трещина поперёк
  c.fillStyle = `rgba(${Math.min(255, baseShade + 22)}, ${Math.min(255, baseShade + 18)}, ${Math.min(255, baseShade + 14)}, 0.45)`;
  c.beginPath();
  stumpPts.forEach((pt, idx) => {
    const ix = lerp(cx + stumpOffX, pt.x, 0.58);
    const iy = lerp(cy + stumpOffY, pt.y, 0.58);
    if (idx === 0) c.moveTo(ix, iy);
    else c.lineTo(ix, iy);
  });
  c.closePath();
  c.fill();

  const splitA = rnd() * PI;
  c.strokeStyle = 'rgba(8, 7, 8, 0.85)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(cx + stumpOffX - Math.cos(splitA) * minDim * 0.28, cy + stumpOffY - Math.sin(splitA) * minDim * 0.28);
  c.lineTo(cx + stumpOffX + (rnd() - 0.5) * 6, cy + stumpOffY + (rnd() - 0.5) * 6);
  c.lineTo(cx + stumpOffX + Math.cos(splitA) * minDim * 0.3, cy + stumpOffY + Math.sin(splitA) * minDim * 0.3);
  c.stroke();

  // Хелпер отрисовки сколотого каменного кирпича / обломка
  const drawStoneChunk = (rx, ry, rw, rh, rot, shadeShift, alpha = 1) => {
    const sh = clamp(baseShade + shadeShift, 22, 165);
    c.save();
    c.translate(rx, ry);
    c.rotate(rot);
    c.globalAlpha = alpha;
    // Тень под камнем
    c.fillStyle = 'rgba(6, 5, 6, 0.52)';
    c.fillRect(-rw * 0.5 + 2, -rh * 0.5 + 2.5, rw, rh);
    // Сколотый многоугольник кирпича
    const cut = Math.min(rw, rh) * 0.24;
    c.fillStyle = `rgb(${sh}, ${sh - 2}, ${sh - 5})`;
    c.strokeStyle = 'rgba(8, 7, 8, 0.85)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-rw * 0.5 + cut * 0.6, -rh * 0.5);
    c.lineTo(rw * 0.5, -rh * 0.5 + cut * 0.4);
    c.lineTo(rw * 0.5 - cut * 0.5, rh * 0.5);
    c.lineTo(-rw * 0.5, rh * 0.5 - cut * 0.6);
    c.closePath();
    c.fill();
    c.stroke();
    // Светлая грань скола сверху-слева
    c.strokeStyle = `rgba(${Math.min(255, sh + 30)}, ${Math.min(255, sh + 26)}, ${Math.min(255, sh + 20)}, 0.45)`;
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-rw * 0.46, rh * 0.3);
    c.lineTo(-rw * 0.42, -rh * 0.44);
    c.lineTo(rw * 0.38, -rh * 0.42);
    c.stroke();
    c.restore();
  };

  // 5. Ближние крупные и средние обломки вокруг сломанного постамента
  const nearCount = Math.max(8, Math.min(14, Math.round((rect.w * rect.h) / 300)));
  for (let i = 0; i < nearCount; i++) {
    const a = rnd() * TAU;
    const distR = maxDim * (0.34 + rnd() * 0.64);
    const rx = cx + Math.cos(a) * distR;
    const ry = cy + Math.sin(a) * distR;
    const rw = 7 + rnd() * 11;
    const rh = 4.5 + rnd() * 8;
    drawStoneChunk(rx, ry, rw, rh, rnd() * TAU, Math.floor((rnd() - 0.45) * 26), 0.96);
  }

  // 6. Широкий разлёт отлетевших кирпичей и каменных осколков (с акцентом в 2-3 направлениях обрушения)
  const burstDirs = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
  const farCount = Math.max(11, Math.min(18, Math.round((rect.w * rect.h) / 220)));
  for (let i = 0; i < farCount; i++) {
    const dirBase = burstDirs[i % burstDirs.length];
    const a = rnd() < 0.7 ? dirBase + (rnd() - 0.5) * 0.95 : rnd() * TAU;
    const distR = maxDim * (0.85 + rnd() * 1.18);
    const rx = cx + Math.cos(a) * distR;
    const ry = cy + Math.sin(a) * distR;
    const isTiny = rnd() < 0.42;
    const rw = isTiny ? 3 + rnd() * 4.5 : 5.5 + rnd() * 8.5;
    const rh = isTiny ? 2.5 + rnd() * 3.5 : 4 + rnd() * 6;
    drawStoneChunk(rx, ry, rw, rh, rnd() * TAU, Math.floor((rnd() - 0.5) * 30), isTiny ? 0.8 : 0.92);
  }

  // 7. Мелкая каменная крошка и пылевые крупицы по широкому радиусу
  for (let i = 0; i < 18; i++) {
    const a = rnd() * TAU;
    const distR = maxDim * (0.25 + rnd() * 1.65);
    const sx = cx + Math.cos(a) * distR;
    const sy = cy + Math.sin(a) * distR;
    const sh = clamp(baseShade + Math.floor((rnd() - 0.5) * 28), 20, 150);
    c.fillStyle = `rgba(${sh}, ${sh - 2}, ${sh - 5}, ${0.48 + rnd() * 0.32})`;
    c.fillRect(sx, sy, 2 + rnd() * 3, 1.8 + rnd() * 2.6);
  }

  c.restore();
}

function destroyObstaclePillarLocal(x, y, w, h) {
  const idx = OBSTACLES.findIndex(
    (r) => r.kind === 'pillar' && Math.abs(r.x - x) < 2 && Math.abs(r.y - y) < 2 && Math.abs(r.w - w) < 2 && Math.abs(r.h - h) < 2
  );
  if (idx !== -1) {
    const [removed] = OBSTACLES.splice(idx, 1);
    stampDestroyedPillar(removed);
    return true;
  }
  return false;
}


