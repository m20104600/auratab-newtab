/**
 * 灵签主页 AuraTab — 首帧同步预热脚本 (置于 <head> 零延迟执行)
 * 在浏览器绘制第 1 帧前同步还原主题、宽幅、行高与每行列数，并禁用首帧过渡动画。
 * 不再隐藏页面，配合 fast-paint.js 实现第 1 帧 0ms 直接完整显现。
 */
(() => {
  const root = document.documentElement;
  root.dataset.booting = 'true';

  try {
    const raw = localStorage.getItem('auratab_boot_prefs');
    if (raw) {
      const prefs = JSON.parse(raw);
      if (prefs.theme) root.dataset.theme = prefs.theme;
      if (prefs.wallpaper) root.dataset.wallpaper = prefs.wallpaper;
      if (prefs.layoutWidth) root.dataset.layoutWidth = prefs.layoutWidth;
      if (prefs.cardSize) root.dataset.cardSize = prefs.cardSize;
      if (prefs.gridColumns && prefs.gridColumns !== 'auto') {
        root.dataset.fixedCols = 'true';
        root.style.setProperty('--custom-grid-cols', String(prefs.gridColumns));
      } else {
        root.dataset.fixedCols = 'false';
      }
    }
  } catch {
    // ignore
  }

  setTimeout(() => {
    delete root.dataset.booting;
  }, 300);
})();
