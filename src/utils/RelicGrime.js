// Процедурная генерация слоя «породы / пыли / окислов» на артефакте.
//
// Было: глухая заливка + 34 случайных круга → плоское коричневое пятно,
// которое читалось как «текстура не загрузилась».
//
// Стало: тайловый fBm-шум (5 октав), псевдо-рельеф через две смещённые
// копии шума (screen / multiply), трещины с подсветкой края, минеральная
// «блеск»-крошка и свет от свечи сверху-слева — общая атмосфера верстака.
// Плюс легкий «просвет» артефакта под слоем, чтобы игрок видел: там что-то есть.

const NOISE_SIZE = 256;
let noiseCanvas = null;

function makeLattice(n, seed) {
  const g = new Float32Array(n * n);
  let s = seed >>> 0 || 1;
  for (let i = 0; i < n * n; i++) {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    g[i] = (s >>> 0) / 4294967295;
  }
  return g;
}

function sampleLattice(g, n, x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ix0 = ((x0 % n) + n) % n;
  const iy0 = ((y0 % n) + n) % n;
  const ix1 = (ix0 + 1) % n;
  const iy1 = (iy0 + 1) % n;

  const a = g[iy0 * n + ix0];
  const b = g[iy0 * n + ix1];
  const c = g[iy1 * n + ix0];
  const d = g[iy1 * n + ix1];

  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function buildNoiseCanvas() {
  const S = NOISE_SIZE;
  const cvs = document.createElement('canvas');
  cvs.width = S;
  cvs.height = S;
  const ctx = cvs.getContext('2d');
  const img = ctx.createImageData(S, S);
  const data = img.data;

  const sizes = [8, 16, 32, 64, 128];
  const tables = sizes.map((n, i) => ({ n, g: makeLattice(n, 1337 + i * 7919) }));

  let idx = 0;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let v = 0;
      let amp = 0.55;
      let norm = 0;
      for (let o = 0; o < tables.length; o++) {
        const { n, g } = tables[o];
        const freq = n / S;
        v += sampleLattice(g, n, x * freq, y * freq) * amp;
        norm += amp;
        amp *= 0.5;
      }
      v /= norm;
      v = Math.min(1, Math.max(0, (v - 0.5) * 1.35 + 0.5));
      const c = Math.round(v * 255);
      data[idx++] = c;
      data[idx++] = c;
      data[idx++] = c;
      data[idx++] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return cvs;
}

export function getGrimeNoise() {
  if (!noiseCanvas) noiseCanvas = buildNoiseCanvas();
  return noiseCanvas;
}

const PALETTES = {
  tool_scraper: {
    base: [72, 58, 40],
    cracks: 18,
    glitter: 150,
    relief: 0.85,
    tint: 'rgba(168, 122, 66, 0.40)',
    shadow: 'rgba(12, 9, 5, 0.72)',
    highlight: 'rgba(255, 236, 200, 0.16)'
  },
  tool_brush: {
    base: [132, 120, 101],
    cracks: 7,
    glitter: 95,
    relief: 0.40,
    tint: 'rgba(196, 176, 140, 0.34)',
    shadow: 'rgba(34, 29, 23, 0.50)',
    highlight: 'rgba(255, 250, 235, 0.20)'
  },
  tool_solvent: {
    base: [40, 66, 56],
    cracks: 11,
    glitter: 65,
    relief: 0.55,
    tint: 'rgba(74, 148, 116, 0.40)',
    shadow: 'rgba(5, 18, 12, 0.60)',
    highlight: 'rgba(190, 255, 226, 0.16)'
  },
  default: {
    base: [56, 52, 44],
    cracks: 9,
    glitter: 75,
    relief: 0.46,
    tint: 'rgba(150, 128, 96, 0.36)',
    shadow: 'rgba(10, 9, 7, 0.60)',
    highlight: 'rgba(255, 240, 210, 0.14)'
  }
};

function makePattern(ctx, noise, scale, ox, oy) {
  const pat = ctx.createPattern(noise, 'repeat');
  if (pat && pat.setTransform && typeof DOMMatrix !== 'undefined') {
    pat.setTransform(new DOMMatrix([scale, 0, 0, scale, ox, oy]));
  }
  return pat;
}

export function paintRelicGrime(ctx, w, h, tool, opts = {}) {
  const p = PALETTES[tool] || PALETTES.default;
  const noise = getGrimeNoise();
  const hintCanvas = opts.hintCanvas || null;
  const hintAlpha = opts.hintAlpha != null ? opts.hintAlpha : 0.30;

  // 1. База
  ctx.fillStyle = `rgb(${p.base[0]}, ${p.base[1]}, ${p.base[2]})`;
  ctx.fillRect(0, 0, w, h);

  // 2. Просвет артефакта — цвета «просачиваются» в грунт ещё до фактуры
  if (hintCanvas) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = hintAlpha;
    ctx.drawImage(hintCanvas, 0, 0, w, h);
    ctx.restore();
  }

  const layer = (scale, alpha, comp, ox = 0, oy = 0) => {
    const pat = makePattern(ctx, noise, scale, ox, oy);
    if (!pat) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = comp;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };

  // 3. Фактура: крупные подтёки → наплывы → средняя → мелкое крошево
  layer(3.2, 0.52, 'multiply');
  layer(1.6, 0.62, 'overlay');
  layer(0.90, 0.48, 'overlay');
  layer(0.30, 0.08, 'hard-light');

  // 4. Псевдо-рельеф: светлый скол вверх-влево, тень вниз-вправо
  const d = Math.max(2, Math.round(w / 120));
  layer(0.90, 0.30 * p.relief, 'screen', -d, -d);
  layer(0.90, 0.85 * p.relief, 'multiply', d, d);
  layer(0.40, 0.24 * p.relief, 'overlay', -d * 2, -d * 2);

  // 5. Тёплый тон — возвращаем грунту цвет, а не «бетон»
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = p.tint;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 5. Трещины с подсветкой верхнего края
  const crackLen = w * 0.06;
  for (let i = 0; i < p.cracks; i++) {
    let x = Math.random() * w;
    let y = Math.random() * h;
    const segs = 5 + Math.floor(Math.random() * 10);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < segs; s++) {
      const a = Math.random() * Math.PI * 2;
      x += Math.cos(a) * crackLen * (0.45 + Math.random());
      y += Math.sin(a) * crackLen * (0.45 + Math.random());
      ctx.lineTo(x, y);
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = p.shadow;
    ctx.lineWidth = Math.max(1, w / 260);
    ctx.stroke();
    ctx.strokeStyle = p.highlight;
    ctx.lineWidth = Math.max(1, w / 520);
    ctx.stroke();
  }

  // 6. Минеральная крошка — «искры» кварца
  for (let i = 0; i < p.glitter; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = Math.random() * 1.6 + 0.3;
    const a = 0.12 + Math.random() * 0.42;
    ctx.fillStyle = `rgba(255, 244, 214, ${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Теплый свет от свечи (верх-лево, как на фоне верстака)
  const glow = ctx.createRadialGradient(
    w * 0.24, h * 0.10, 0,
    w * 0.24, h * 0.10, Math.max(w, h) * 0.9
  );
  glow.addColorStop(0, 'rgba(255, 206, 140, 0.22)');
  glow.addColorStop(0.40, 'rgba(255, 206, 140, 0.05)');
  glow.addColorStop(1, 'rgba(255, 206, 140, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 8. Затемнение к краям — объём
  const vig = ctx.createRadialGradient(
    w * 0.5, h * 0.5, Math.min(w, h) * 0.14,
    w * 0.5, h * 0.5, Math.hypot(w, h) * 0.60
  );
  vig.addColorStop(0, 'rgba(5, 3, 1, 0)');
  vig.addColorStop(1, 'rgba(5, 3, 1, 0.68)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}