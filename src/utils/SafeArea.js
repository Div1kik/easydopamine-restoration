// Безопасная зона сверху: вырез камеры / статус-бар.
//
// На iOS и в edge-to-edge WebView работает env(safe-area-inset-top).
// В Android-сборке Capacitor в fullscreen он часто равен 0, поэтому
// подставляем небольшой запасной отступ, чтобы HUD не уезжал под вырез камеры.

let cachedCss = null;

export function getSafeTopCss() {
  if (cachedCss !== null) return cachedCss;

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
      if (p === 'android') v = 22;
      else if (p === 'ios') v = 44;
    } catch {}
  }

  cachedCss = v;
  return v;
}

// Перевод CSS-пикселей в логические единицы сцены (ширина сцены — 480).
export function getSafeTopLogical() {
  const css = getSafeTopCss();
  if (!css) return 0;
  const scale = (window.innerWidth || 480) / 480;
  return Math.round(css / Math.max(scale, 0.2));
}
