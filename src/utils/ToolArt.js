// Отрисовка инструментов мастера.
//
// Было: плоские векторные фигуры с парой градиентов — читались как
// иконки-заглушки, тиры отличались в основном цветом.
//
// Стало: единый источник света (верх-лево, как свеча на верстаке),
// материальная шейдингом дерево/металл/стекло/ткань, контактная тень,
// блики и — главное — читаемая прогрессия тиров:
//   1 — примитив (кость, грубое дерево, матовый металл);
//   2 — ковка (сталь, кожаная обмотка, заклёпки);
//   3 — точность (гранёная кромка, гравировка, камень в оправе);
//   4 — легенда (филигрань, самосвет, кристаллическая кромка).

export const TOOL_SKINS = [
  {
    id: 'default',
    name: 'Набор: Классика (Орех)',
    desc: 'Традиционный комплект из 5 приборов из тёмного ореха и стали',
    priceCoins: 0,
    adsRequired: 0,
    palette: {
      woodDark: '#3e200d',
      woodLight: '#7c431e',
      metalDark: '#475569',
      metalLight: '#e2e8f0',
      accent: '#d97706',
      liquid: '#38bdf8',
      glow: 'rgba(255,255,255,0.35)'
    }
  },
  {
    id: 'gold',
    name: 'Набор: Императорское золото',
    desc: 'Все 5 инструментов из литого золота с хрустальным звоном',
    priceCoins: 1500,
    adsRequired: 0,
    palette: {
      woodDark: '#854d0e',
      woodLight: '#facc15',
      metalDark: '#b45309',
      metalLight: '#fef9c3',
      accent: '#ffffff',
      liquid: '#fbbf24',
      glow: 'rgba(250,204,21,0.5)'
    }
  },
  {
    id: 'jade',
    name: 'Набор: Нефритовый мастер',
    desc: 'Все 5 инструментов из резного нефрита с мягким шелестом',
    priceCoins: 2200,
    adsRequired: 2,
    palette: {
      woodDark: '#064e3b',
      woodLight: '#10b981',
      metalDark: '#047857',
      metalLight: '#a7f3d0',
      accent: '#facc15',
      liquid: '#34d399',
      glow: 'rgba(16,185,129,0.45)'
    }
  },
  {
    id: 'damascus',
    name: 'Набор: Дамасский сапфир',
    desc: 'Все 5 инструментов из воронёной стали с сапфирами',
    priceCoins: 3000,
    adsRequired: 0,
    palette: {
      woodDark: '#1e1b4b',
      woodLight: '#4f46e5',
      metalDark: '#312e81',
      metalLight: '#c7d2fe',
      accent: '#38bdf8',
      liquid: '#818cf8',
      glow: 'rgba(99,102,241,0.45)'
    }
  },
  {
    id: 'ruby',
    name: 'Набор: Рубиновый алхимик',
    desc: 'Все 5 инструментов из обсидиана и рубинов (за рекламу)',
    priceCoins: null,
    adsRequired: 3,
    palette: {
      woodDark: '#4c0519',
      woodLight: '#e11d48',
      metalDark: '#881337',
      metalLight: '#fecdd3',
      accent: '#fde047',
      liquid: '#fb7185',
      glow: 'rgba(244,63,94,0.45)'
    }
  }
];

export function getSkinPalette(skinId) {
  const found = TOOL_SKINS.find((s) => s.id === skinId) || TOOL_SKINS[0];
  return found.palette;
}

/* ------------------------------------------------------------------ */
/*  Примитивы                                                          */
/* ------------------------------------------------------------------ */

function rrPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    const k = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + k, y);
    ctx.arcTo(x + w, y, x + w, y + h, k);
    ctx.arcTo(x + w, y + h, x, y + h, k);
    ctx.arcTo(x, y + h, x, y, k);
    ctx.arcTo(x, y, x + w, y, k);
    ctx.closePath();
  }
}

function lg(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function rg(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function softShadow(ctx, blur, color, ox, oy, draw) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = ox;
  ctx.shadowOffsetY = oy;
  draw();
  ctx.restore();
}

// Дерево: базовая заливка + прожилки, обрезанные по фигуре
function woodBody(ctx, x, y, w, h, r, p, seed = 1) {
  ctx.save();
  rrPath(ctx, x, y, w, h, r);
  ctx.clip();

  ctx.fillStyle = lg(ctx, x, y, x + w, y, [
    [0, p.woodDark],
    [0.42, p.woodLight],
    [0.62, p.woodLight],
    [1, p.woodDark]
  ]);
  ctx.fillRect(x, y, w, h);

  // прожилки
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  for (let i = 0; i < 7; i++) {
    ctx.lineWidth = 0.5 + rnd() * 0.6;
    const gx = x + (w * (i + 0.5)) / 7 + (rnd() - 0.5) * 2;
    ctx.beginPath();
    ctx.moveTo(gx, y - 2);
    ctx.bezierCurveTo(gx + 2, y + h * 0.35, gx - 2, y + h * 0.65, gx + 1, y + h + 2);
    ctx.stroke();
  }

  // объём: тень справа, свет слева
  ctx.fillStyle = lg(ctx, x, y, x + w, y, [
    [0, 'rgba(255,255,255,0.16)'],
    [0.25, 'rgba(255,255,255,0)'],
    [0.75, 'rgba(0,0,0,0)'],
    [1, 'rgba(0,0,0,0.35)']
  ]);
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// Металл: тёмный корпус + световой скат + резкий блик
function metalBody(ctx, x, y, w, h, r, p, opts = {}) {
  const {
    light = p.metalLight,
    dark = p.metalDark,
    shine = 0.55,
    angle = 'v'
  } = opts;

  const gx0 = angle === 'h' ? x : x;
  const gy0 = angle === 'v' ? y : y;
  const gx1 = angle === 'h' ? x + w : x;
  const gy1 = angle === 'v' ? y + h : y;

  ctx.fillStyle = lg(ctx, gx0, gy0, gx1, gy1, [
    [0, dark],
    [0.32, light],
    [0.46, dark],
    [0.72, light],
    [1, dark]
  ]);
  rrPath(ctx, x, y, w, h, r);
  ctx.fill();

  // блик-полоса
  ctx.save();
  rrPath(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.globalAlpha = shine;
  ctx.fillStyle = lg(ctx, angle === 'v' ? x : x, angle === 'v' ? y : y,
    angle === 'v' ? x + w : x + w, angle === 'v' ? y : y + h, [
      [0, 'rgba(255,255,255,0.85)'],
      [0.16, 'rgba(255,255,255,0)'],
      [1, 'rgba(255,255,255,0)']
    ]);
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // контур
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1;
  rrPath(ctx, x, y, w, h, r);
  ctx.stroke();
}

// Камень в оправе — маркер высоких тиров
function gem(ctx, cx, cy, r, color, glowColor) {
  if (glowColor) {
    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 10;
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = lg(ctx, cx - r, cy - r, cx + r, cy + r, [
    [0, '#ffffff'],
    [0.35, color],
    [1, '#0b1120']
  ]);
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.85, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.85, cy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

function contactShadow(ctx, cx, cy, rx, ry, alpha = 0.45) {
  ctx.save();
  ctx.fillStyle = rg(ctx, cx, cy, 0, rx, [
    [0, `rgba(0,0,0,${alpha})`],
    [1, 'rgba(0,0,0,0)']
  ]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Инструменты                                                        */
/* ------------------------------------------------------------------ */

function drawScraper(ctx, p, tier) {
  contactShadow(ctx, 64, 116, 34, 9, 0.5);

  // рукоять
  softShadow(ctx, 6, 'rgba(0,0,0,0.5)', 2, 3, () => {
    woodBody(ctx, 55, 54, 18, 62, 8, p, tier);
  });

  // кожаная обмотка (тир 2+)
  if (tier >= 2) {
    ctx.save();
    rrPath(ctx, 55, 54, 18, 62, 8);
    ctx.clip();
    for (let i = 0; i < 6; i++) {
      const y = 66 + i * 8;
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.10)';
      ctx.fillRect(55, y, 18, 4);
    }
    ctx.restore();
  }

  // заклёпки (тир 2+)
  if (tier >= 2) {
    [70, 88, 106].forEach((ry) => {
      ctx.fillStyle = rg(ctx, 63, ry - 1, 0, 3, [
        [0, '#fff'],
        [0.5, p.accent],
        [1, 'rgba(0,0,0,0.5)']
      ]);
      ctx.beginPath();
      ctx.arc(64, ry, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // обойма
  metalBody(ctx, 51, 42, 26, 14, 4, p, { shine: 0.6 });
  if (tier >= 3) {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(53, 49);
    ctx.lineTo(75, 49);
    ctx.stroke();
  }

  // клинок
  const bladeTop = tier >= 3 ? 8 : 12;
  ctx.beginPath();
  if (tier === 1) {
    ctx.moveTo(48, bladeTop + 4);
    ctx.lineTo(80, bladeTop + 4);
    ctx.lineTo(74, 44);
    ctx.lineTo(54, 44);
  } else if (tier === 2) {
    ctx.moveTo(42, bladeTop);
    ctx.lineTo(86, bladeTop);
    ctx.lineTo(76, 44);
    ctx.lineTo(52, 44);
  } else if (tier === 3) {
    ctx.moveTo(64, bladeTop);
    ctx.lineTo(84, 32);
    ctx.lineTo(76, 44);
    ctx.lineTo(52, 44);
    ctx.lineTo(44, 32);
  } else {
    ctx.moveTo(64, bladeTop);
    ctx.lineTo(88, 36);
    ctx.lineTo(76, 44);
    ctx.lineTo(52, 44);
    ctx.lineTo(40, 36);
  }
  ctx.closePath();

  // клинок: тир 1 — кость (по описанию «Костяной скребок»)
  ctx.fillStyle = lg(ctx, 40, bladeTop, 88, 44, tier === 1
    ? [[0, '#f2e9d6'], [0.35, '#cdbc98'], [0.7, '#8f7f60'], [1, '#4a3f2c']]
    : [[0, p.metalLight], [0.35, tier >= 3 ? '#f8fafc' : p.metalDark], [0.7, p.metalDark], [1, '#0f172a']]
  );
  ctx.fill();

  // грань (свет сверху-слева)
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(40, bladeTop);
  ctx.lineTo(66, bladeTop);
  ctx.lineTo(60, 44);
  ctx.lineTo(46, 44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // режущая кромка
  ctx.strokeStyle = tier === 4 ? p.accent : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = tier >= 3 ? 2.2 : 1.6;
  ctx.beginPath();
  if (tier <= 2) {
    ctx.moveTo(43, bladeTop + 1);
    ctx.lineTo(85, bladeTop + 1);
  } else {
    ctx.moveTo(64, bladeTop + 1);
    ctx.lineTo(84, 33);
  }
  ctx.stroke();

  if (tier >= 3) gem(ctx, 64, 26, 3.4, tier === 4 ? '#fde047' : '#7dd3fc', p.accent);
  if (tier === 4) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(64, 26, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBrush(ctx, p, tier, field = false) {
  contactShadow(ctx, 64, 116, 32, 9, 0.45);

  // рукоять
  softShadow(ctx, 6, 'rgba(0,0,0,0.5)', 2, 3, () => {
    woodBody(ctx, 57, 58, 14, 58, 6, p, tier + 3);
  });

  // обойма
  metalBody(ctx, 51, 42, 26, 16, 4, p, { shine: 0.5 });

  // ворс
  const hairTop = tier >= 3 ? 12 : 18;
  const halfW = tier === 1 ? 11 : tier === 2 ? 14 : 16;
  const hairGrad = lg(ctx, 64, hairTop, 64, 42, [
    [0, tier === 4 ? '#e0f2fe' : (tier === 3 ? '#fef9c3' : '#fde68a')],
    [0.6, tier === 4 ? '#38bdf8' : (tier === 3 ? '#f59e0b' : '#b45309')],
    [1, tier === 4 ? '#0284c7' : (tier === 3 ? '#78350f' : '#451a03')]
  ]);

  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  if (tier >= 3 || field) {
    ctx.moveTo(64 - halfW, 42);
    ctx.lineTo(64 + halfW, 42);
    ctx.lineTo(64 + halfW + 18, hairTop);
    ctx.quadraticCurveTo(64, hairTop - 6, 64 - halfW - 18, hairTop);
  } else {
    ctx.moveTo(64 - halfW, 42);
    ctx.lineTo(64 + halfW, 42);
    ctx.bezierCurveTo(64 + halfW + 6, 28, 64 + 6, hairTop, 64, hairTop - 2);
    ctx.bezierCurveTo(64 - 6, hairTop, 64 - halfW - 6, 28, 64 - halfW, 42);
  }
  ctx.closePath();
  ctx.fill();

  // волоски
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 0.6;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(64 + i * (halfW / 5), 42);
    ctx.lineTo(64 + i * ((halfW + (tier >= 3 ? 16 : 4)) / 5), hairTop + 2);
    ctx.stroke();
  }
  ctx.restore();

  // блик на ворсе
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(58, 30, 3, 12, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSolvent(ctx, p, tier) {
  contactShadow(ctx, 64, 118, 28, 8, 0.5);

  // стекло
  softShadow(ctx, 6, 'rgba(0,0,0,0.35)', 1, 2, () => {
    ctx.fillStyle = lg(ctx, 38, 0, 90, 0, [
      [0, 'rgba(120,140,160,0.55)'],
      [0.35, 'rgba(255,255,255,0.85)'],
      [0.7, 'rgba(120,140,160,0.35)'],
      [1, 'rgba(50,65,85,0.7)']
    ]);
    rrPath(ctx, 40, 36, 48, 80, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.2;
    rrPath(ctx, 40, 36, 48, 80, 12);
    ctx.stroke();
  });

  // жидкость
  const liquid = tier === 4 ? '#818cf8' : p.liquid;
  ctx.save();
  rrPath(ctx, 44, 56, 40, 56, 9);
  ctx.clip();
  ctx.fillStyle = lg(ctx, 44, 56, 44, 112, [
    [0, liquid],
    [1, 'rgba(0,0,0,0.35)']
  ]);
  ctx.fillRect(44, 56, 40, 56);

  // мениск
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(64, 57, 19, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // пузырьки
  if (tier >= 2) {
    [[54, 78], [70, 90], [60, 100]].forEach(([bx, by], i) => {
      ctx.fillStyle = `rgba(255,255,255,${0.35 - i * 0.07})`;
      ctx.beginPath();
      ctx.arc(bx, by, 1.6 - i * 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();

  // блик стекла
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  rrPath(ctx, 46, 42, 5, 64, 2.5);
  ctx.fill();

  // этикетка
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  rrPath(ctx, 50, 88, 28, 14, 3);
  ctx.fill();
  ctx.fillStyle = p.accent;
  for (let i = 0; i < Math.min(tier, 4); i++) {
    ctx.beginPath();
    ctx.arc(58 + i * 5, 95, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // горло + крышка
  metalBody(ctx, 54, 24, 20, 14, 3, p, { shine: 0.6 });
  ctx.fillStyle = lg(ctx, 48, 14, 80, 14, [
    [0, p.woodDark],
    [0.5, p.accent],
    [1, p.woodDark]
  ]);
  rrPath(ctx, 48, 12, 32, 10, 4);
  ctx.fill();
  ctx.fillStyle = p.metalLight;
  ctx.fillRect(76, 14, 10, 5);

  if (tier === 4) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = rg(ctx, 64, 84, 4, 34, [
      [0, p.liquid],
      [1, 'rgba(0,0,0,0)']
    ]);
    ctx.fillRect(40, 56, 48, 60);
    ctx.restore();
  }
}

function drawGlue(ctx, p, tier) {
  contactShadow(ctx, 64, 118, 26, 8, 0.5);

  // тюбик
  softShadow(ctx, 6, 'rgba(0,0,0,0.4)', 1, 2, () => {
    ctx.fillStyle = lg(ctx, 44, 0, 86, 0, [
      [0, p.woodDark],
      [0.45, p.woodLight],
      [1, p.woodDark]
    ]);
    rrPath(ctx, 44, 42, 40, 70, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    rrPath(ctx, 44, 42, 40, 70, 10);
    ctx.stroke();
  });

  // нижняя завальцовка
  ctx.fillStyle = p.metalDark;
  rrPath(ctx, 44, 104, 40, 8, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(46 + i * 6, 105);
    ctx.lineTo(46 + i * 6, 111);
    ctx.stroke();
  }

  // этикетка
  ctx.fillStyle = p.accent;
  rrPath(ctx, 48, 64, 32, 30, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rrPath(ctx, 52, 70, 24, 3, 1.5);
  ctx.fill();
  rrPath(ctx, 52, 77, 18, 3, 1.5);
  ctx.fill();
  if (tier >= 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    rrPath(ctx, 52, 84, 14, 3, 1.5);
    ctx.fill();
  }

  // горло и носик
  metalBody(ctx, 54, 26, 20, 16, 3, p, { shine: 0.55 });
  ctx.fillStyle = p.metalLight;
  ctx.beginPath();
  ctx.moveTo(58, 26);
  ctx.lineTo(70, 26);
  ctx.lineTo(66, 8);
  ctx.lineTo(62, 8);
  ctx.closePath();
  ctx.fill();

  // капля клея
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(64, 7, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(63, 6, 1.1, 0, Math.PI * 2);
  ctx.fill();

  if (tier >= 3) gem(ctx, 64, 78, 3, tier === 4 ? '#fde047' : '#7dd3fc', p.accent);
}

function drawPolish(ctx, p, tier) {
  contactShadow(ctx, 64, 114, 36, 10, 0.5);

  if (tier === 1) {
    // льняная ветошь: мягкая драпировка с фалдами
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(32, 58);
    ctx.bezierCurveTo(24, 72, 30, 94, 46, 102);
    ctx.bezierCurveTo(62, 111, 86, 108, 96, 95);
    ctx.bezierCurveTo(105, 83, 100, 61, 87, 52);
    ctx.bezierCurveTo(73, 42, 42, 45, 32, 58);
    ctx.closePath();

    ctx.fillStyle = lg(ctx, 28, 40, 98, 110, [
      [0, p.metalLight],
      [0.45, p.woodLight],
      [1, p.woodDark]
    ]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.clip();

    // складки
    for (let i = 0; i < 3; i++) {
      const fx = 40 + i * 16;
      ctx.strokeStyle = 'rgba(0,0,0,0.26)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fx, 44);
      ctx.quadraticCurveTo(fx + 9, 74, fx - 2, 108);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fx + 3, 44);
      ctx.quadraticCurveTo(fx + 12, 74, fx + 1, 108);
      ctx.stroke();
    }

    // тканая фактура
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 0.6;
    for (let y = 44; y < 112; y += 4) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(108, y + 5);
      ctx.stroke();
    }
    ctx.restore();

    // подшитый край
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(38, 100);
    ctx.quadraticCurveTo(64, 108, 92, 98);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // круглая подушечка
  softShadow(ctx, 8, 'rgba(0,0,0,0.45)', 1, 3, () => {
    ctx.fillStyle = rg(ctx, 54, 54, 6, 46, [
      [0, p.metalLight],
      [0.5, p.woodLight],
      [1, p.woodDark]
    ]);
    rrPath(ctx, 32, 44, 64, 60, 20);
    ctx.fill();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2;
    rrPath(ctx, 32, 44, 64, 60, 20);
    ctx.stroke();
  });

  // строчка по краю
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.2;
  rrPath(ctx, 38, 50, 52, 48, 16);
  ctx.stroke();
  ctx.restore();

  // блик-дуга
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(60, 70, 18, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();

  if (tier >= 3) gem(ctx, 64, 34, 4, tier === 4 ? '#38bdf8' : '#fef08a', p.accent);
  if (tier === 4) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = p.accent;
    ctx.setLineDash([2, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(64, 74, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPickaxe(ctx, p, tier) {
  contactShadow(ctx, 64, 120, 34, 9, 0.5);

  // рукоять
  softShadow(ctx, 6, 'rgba(0,0,0,0.5)', 2, 3, () => {
    woodBody(ctx, 58, 24, 12, 94, 5, p, tier + 11);
  });

  if (tier === 1) {
    // Примитив: колотая каменная голова на корде
    ctx.fillStyle = lg(ctx, 14, 26, 114, 46, [
      [0, '#a89d8c'],
      [0.4, '#6f665a'],
      [0.7, '#4a443b'],
      [1, '#2e2a24']
    ]);
    ctx.beginPath();
    ctx.moveTo(16, 46);
    ctx.lineTo(38, 34);
    ctx.lineTo(62, 30);
    ctx.lineTo(88, 33);
    ctx.lineTo(112, 46);
    ctx.lineTo(88, 40);
    ctx.lineTo(62, 38);
    ctx.lineTo(38, 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // сколы
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(40, 39);
    ctx.lineTo(52, 34);
    ctx.lineTo(70, 35);
    ctx.stroke();

    // корд
    ctx.strokeStyle = '#8a6a3e';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(52, 29 + i * 5);
      ctx.lineTo(78, 33 + i * 5);
      ctx.stroke();
    }
  } else {
    // Кованая металлическая голова
    ctx.fillStyle = lg(ctx, 14, 26, 114, 46, [
      [0, tier >= 3 ? p.accent : p.metalLight],
      [0.35, p.metalLight],
      [0.55, p.metalDark],
      [1, tier >= 3 ? p.accent : p.metalLight]
    ]);
    ctx.beginPath();
    ctx.moveTo(14, 46);
    ctx.quadraticCurveTo(64, 14, 114, 46);
    ctx.quadraticCurveTo(64, 32, 14, 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = tier === 4 ? p.accent : 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // блик по верху головы
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, 43);
    ctx.quadraticCurveTo(64, 20, 106, 43);
    ctx.stroke();
  }

  // муфта
  metalBody(ctx, 53, 24, 22, 16, 4, p, { shine: 0.7 });
  if (tier >= 3) gem(ctx, 64, 32, 3, tier === 4 ? '#fde047' : '#7dd3fc', p.accent);
}

function drawRadar(ctx, p, tier) {
  contactShadow(ctx, 64, 118, 30, 8, 0.5);

  softShadow(ctx, 8, 'rgba(0,0,0,0.45)', 1, 3, () => {
    ctx.fillStyle = lg(ctx, 34, 40, 94, 116, [
      [0, p.woodLight],
      [0.6, p.woodDark],
      [1, '#0b0f1a']
    ]);
    rrPath(ctx, 34, 44, 60, 72, 12);
    ctx.fill();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2;
    rrPath(ctx, 34, 44, 60, 72, 12);
    ctx.stroke();
  });

  // экран
  ctx.fillStyle = '#04140f';
  ctx.beginPath();
  ctx.arc(64, 76, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = tier >= 3 ? p.accent : '#34d399';
  ctx.lineWidth = 2;
  ctx.stroke();

  // сетка
  ctx.strokeStyle = 'rgba(52,211,153,0.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(64, 76, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(43, 76);
  ctx.lineTo(85, 76);
  ctx.stroke();

  // сектор развёртки
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = rg(ctx, 64, 76, 0, 21, [
    [0, tier >= 3 ? 'rgba(250,204,21,0.85)' : 'rgba(52,211,153,0.85)'],
    [1, 'rgba(52,211,153,0)']
  ]);
  ctx.beginPath();
  ctx.moveTo(64, 76);
  ctx.arc(64, 76, 21, -0.9, -0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // антенна
  ctx.strokeStyle = p.metalLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 44);
  ctx.lineTo(64, 20);
  ctx.stroke();
  ctx.fillStyle = tier >= 3 ? '#facc15' : '#34d399';
  ctx.beginPath();
  ctx.arc(64, 17, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(62.5, 15.5, 1.4, 0, Math.PI * 2);
  ctx.fill();

  if (tier >= 2) {
    // кнопки
    [[52, 108], [64, 108], [76, 108]].forEach(([bx, by], i) => {
      ctx.fillStyle = i === 0 ? '#ef4444' : (i === 1 ? '#22c55e' : p.accent);
      ctx.beginPath();
      ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function drawCamp(ctx, p, tier) {
  contactShadow(ctx, 64, 118, 32, 8, 0.5);

  // ручка сверху
  ctx.strokeStyle = p.metalLight;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(64, 27, 13, Math.PI, Math.PI * 2);
  ctx.stroke();

  // основание и крышка
  ctx.fillStyle = p.metalDark;
  rrPath(ctx, 36, 94, 56, 18, 6);
  ctx.fill();
  rrPath(ctx, 42, 26, 44, 14, 5);
  ctx.fill();

  // сила свечения растёт с тиром
  const glowBlur = [10, 16, 24, 30][tier - 1];
  softShadow(ctx, glowBlur, 'rgba(250,204,21,0.55)', 0, 0, () => {
    ctx.fillStyle = rg(ctx, 64, 66, 6, 32, [
      [0, '#fef9c3'],
      [0.45, '#facc15'],
      [1, '#b45309']
    ]);
    rrPath(ctx, 44, 40, 40, 54, 8);
    ctx.fill();
  });

  // рама
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 2.2;
  rrPath(ctx, 44, 40, 40, 54, 8);
  ctx.stroke();

  // клетка (тир 2+)
  if (tier >= 2) {
    ctx.strokeStyle = p.metalDark;
    ctx.lineWidth = 1.6;
    [52, 64, 76].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x, 92);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(46, 66);
    ctx.lineTo(82, 66);
    ctx.stroke();
  }

  // стеклянные панели (тир 3+)
  if (tier >= 3) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffffff';
    rrPath(ctx, 47, 43, 7, 48, 3);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    rrPath(ctx, 40, 36, 48, 62, 10);
    ctx.stroke();
  }

  // молния
  ctx.fillStyle = '#1a1004';
  ctx.beginPath();
  ctx.moveTo(68, 50);
  ctx.lineTo(54, 68);
  ctx.lineTo(64, 68);
  ctx.lineTo(60, 84);
  ctx.lineTo(74, 64);
  ctx.lineTo(64, 64);
  ctx.closePath();
  ctx.fill();

  // золотая оправа (тир 4)
  if (tier === 4) {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.6;
    rrPath(ctx, 40, 36, 48, 62, 10);
    ctx.stroke();
    gem(ctx, 64, 104, 3, '#fde047', p.accent);
  }
}

/* ------------------------------------------------------------------ */
/*  Точка входа                                                        */
/* ------------------------------------------------------------------ */

export function drawDetailedToolCanvas(ctx, toolType, tier = 1, skinId = 'default', size = 192) {
  const p = getSkinPalette(skinId);
  const s = size / 128;
  const t = Math.max(1, Math.min(4, tier));

  ctx.save();
  ctx.clearRect(0, 0, size, size);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (toolType) {
    case 'scraper': drawScraper(ctx, p, t); break;
    case 'brush': drawBrush(ctx, p, t, false); break;
    case 'fieldbrush': drawBrush(ctx, p, t, true); break;
    case 'solvent': drawSolvent(ctx, p, t); break;
    case 'glue': drawGlue(ctx, p, t); break;
    case 'polish': drawPolish(ctx, p, t); break;
    case 'pickaxe': drawPickaxe(ctx, p, t); break;
    case 'radar': drawRadar(ctx, p, t); break;
    case 'camp': drawCamp(ctx, p, t); break;
    default: drawScraper(ctx, p, t);
  }

  ctx.restore();
}

export function drawFullToolSetPreview(ctx, skinId = 'default', width = 360, height = 84) {
  ctx.clearRect(0, 0, width, height);
  const items = [
    { type: 'scraper', tier: 3 },
    { type: 'brush', tier: 3 },
    { type: 'solvent', tier: 2 },
    { type: 'glue', tier: 1 },
    { type: 'polish', tier: 3 }
  ];

  const slotW = width / items.length;
  const iconSize = Math.min(slotW - 4, height - 4);

  items.forEach((it, idx) => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 192;
    tempCanvas.height = 192;
    const tCtx = tempCanvas.getContext('2d');
    tCtx.imageSmoothingEnabled = true;
    tCtx.imageSmoothingQuality = 'high';
    drawDetailedToolCanvas(tCtx, it.type, it.tier, skinId, 192);

    const drawX = idx * slotW + (slotW - iconSize) / 2;
    const drawY = (height - iconSize) / 2;
    ctx.drawImage(tempCanvas, drawX, drawY, iconSize, iconSize);
  });
}