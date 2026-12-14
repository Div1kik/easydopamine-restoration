// Безопасная зона сверху: вырез камеры / статус-бар.
//
// На iOS и в edge-to-edge WebView работает env(safe-area-inset-top).
// В Android-сборке Capacitor в fullscreen он часто равен 0, поэтому
// подставляем небольшой запасной отступ, чтобы HUD не уезжал под вырез камеры.

let cachedTopCss = null;
let cachedBottomCss = null;

export function getSafeTopCss() {
  if (cachedTopCss !== null) return cachedTopCss;

  let v = 0;
  try {
    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;' +
      'padding-top:env(safe-area-inset-top,0px);' +
      'visibility:hidden;pointer-events:none;';
    document.body.appendChild(el);
    v = parseFloat(getComputedStyle(el).paddingTop) || 0;
    el.remove();
  } catch {}

  if (!v) {
    try {
      const p = window.Capacitor && typeof window.Capacitor.getPlatform === 'function'
        ? window.Capacitor.getPlatform()
        : null;
      if (p === 'android') v = 12;
      else if (p === 'ios') v = 44;
    } catch {}
  }

  cachedTopCss = v;
  return v;
}

export function getSafeBottomCss() {
  if (cachedBottomCss !== null) return cachedBottomCss;

  let v = 0;
  try {
    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;bottom:0;left:0;width:0;height:0;' +
      'padding-bottom:env(safe-area-inset-bottom,0px);' +
      'visibility:hidden;pointer-events:none;';
    document.body.appendChild(el);
    v = parseFloat(getComputedStyle(el).paddingBottom) || 0;
    el.remove();
  } catch {}

  if (!v) {
    try {
      const p = window.Capacitor && typeof window.Capacitor.getPlatform === 'function'
        ? window.Capacitor.getPlatform()
        : null;
      if (p === 'android') v = 18;
      else if (p === 'ios') v = 34;
    } catch {}
  }

  cachedBottomCss = v;
  return v;
}

// Перевод CSS-пикселей в логические единицы сцены (ширина сцены — 480).
function cssToLogical(css) {
  if (!css) return 0;
  const scale = (window.innerWidth || 480) / 480;
  return Math.round(css / Math.max(scale, 0.2));
}

export function getSafeTopLogical() {
  return cssToLogical(getSafeTopCss());
}

export function getSafeBottomLogical() {
  return cssToLogical(getSafeBottomCss());
}
