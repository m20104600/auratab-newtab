/**
 * 灵签主页 AuraTab — 智能图标加载与无文字生成式艺术图标引擎
 *
 * 核心特性：
 * 1. 调用 Chrome MV3 原生 _favicon 高速读取本地缓存图标
 * 2. 同源离屏 Canvas 像素指纹比对，100% 精准识别并拦截 Chrome 默认灰色小地球占位图
 * 3. 纯图形生成式 SVG 艺术图标（18 组高定弥散渐变 + 8 种玻璃拟态/包豪斯几何构图，绝不使用任何首字母或文字）
 */

import { getPtHdRedrawnIconUrl } from './pt-hd-icons.js';

const SAMPLE_SIZE = 16;
const SHARPNESS_SIZE = 64;
const ICON_CACHE_STORAGE_KEY = 'auratab_icon_cache_v2';
const iconCheckCache = new Map();
const artSvgCache = new Map();
let globeSignaturePromise = null;
let persistCacheTimer = null;

// 启动时同步从 localStorage 恢复高清图标检测缓存
(() => {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(ICON_CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [urlKey, entry] of Object.entries(parsed)) {
        if (entry === null) {
          iconCheckCache.set(urlKey, null);
        } else if (entry && typeof entry.u === 'string') {
          iconCheckCache.set(urlKey, {
            url: entry.u,
            isDark: Boolean(entry.d),
            isLowRes: Boolean(entry.l)
          });
        }
      }
    }
  } catch {
    // ignore
  }
})();

function schedulePersistIconCache() {
  if (typeof localStorage === 'undefined') return;
  clearTimeout(persistCacheTimer);
  persistCacheTimer = setTimeout(() => {
    try {
      const serialized = {};
      let count = 0;
      for (const [k, v] of iconCheckCache.entries()) {
        if (count++ >= 350) break;
        serialized[k] = v ? { u: v.url, d: v.isDark ? 1 : 0, l: v.isLowRes ? 1 : 0 } : null;
      }
      localStorage.setItem(ICON_CACHE_STORAGE_KEY, JSON.stringify(serialized));
    } catch {
      // ignore quota error
    }
  }, 150);
}

/**
 * 18 组经过色彩学调校的流光渐变色板 [主色起, 主色中, 主色止, 柔光点缀色]
 */
const ART_PALETTES = [
  ['#4F46E5', '#7C3AED', '#06B6D4', '#A5F3FC'], // 极光紫青
  ['#2563EB', '#0EA5E9', '#14B8A6', '#99F6E4'], // 晴空蔚蓝
  ['#EC4899', '#F43F5E', '#FB923C', '#FDE68A'], // 暮光珊瑚
  ['#059669', '#10B981', '#06B6D4', '#A7F3D0'], // 翡翠碧海
  ['#7C3AED', '#C026D3', '#F43F5E', '#FBCFE8'], // 霓虹紫玫
  ['#0284C7', '#2563EB', '#6366F1', '#BAE6FD'], // 深海琉璃
  ['#D97706', '#F59E0B', '#EF4444', '#FEF08A'], // 琥珀流金
  ['#0D9488', '#0891B2', '#3B82F6', '#CCFBF1'], // 薄荷冰川
  ['#6366F1', '#8B5CF6', '#EC4899', '#E0E7FF'], // 星云幻紫
  ['#E11D48', '#DB2777', '#9333EA', '#FECDD3'], // 绯红星夜
  ['#16A34A', '#0D9488', '#0284C7', '#BBF7D0'], // 森屿晨露
  ['#4338CA', '#6D28D9', '#2563EB', '#C7D2FE'], // 皇家靛蓝
  ['#EA580C', '#F97316', '#EAB308', '#FED7AA'], // 暖阳橘金
  ['#0891B2', '#06B6D4', '#34D399', '#CFFAFE'], // 极地青翠
  ['#9333EA', '#6366F1', '#0EA5E9', '#E9D5FF'], // 幻境星轨
  ['#BE123C', '#E11D48', '#F97316', '#FFE4E6'], // 晚霞赤金
  ['#1D4ED8', '#4F46E5', '#9333EA', '#DBEAFE'], // 宇宙深蓝
  ['#0F766E', '#047857', '#10B981', '#99F6E4']  // 幽谷松石
];

/**
 * 确定性 32 位哈希（保证相同域名在所有同步设备上生成完全一致的艺术图形）
 */
function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Murmur3 avalanche 混合，让相邻 seedOffset 也能产生丰富显著的构图与配色变化
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * 提取用于图标特征生成的稳定标识
 */
export function extractHostIdentifier(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return (u.host || u.pathname || rawUrl).toLowerCase().replace(/^www\./, '');
  } catch {
    return String(rawUrl || 'auratab').toLowerCase().trim();
  }
}

/**
 * 构建 8 种纯图形（零首字母/零文字）现代玻璃拟态与包豪斯几何 SVG 图层
 */
function buildGeometricMotif(patternIndex, h, accent) {
  const rot = ((h >>> 12) % 4) * 90;
  const shift = ((h >>> 16) % 5) - 2; // -2 ~ +2 微调，增加灵动感

  switch (patternIndex) {
    case 0:
      // 0. 层叠流光玻璃球 (Glassmorphic Layered Orbs)
      return `
        <g transform="rotate(${rot} 32 32)">
          <circle cx="${27 + shift}" cy="34" r="15.5" fill="#FFFFFF" fill-opacity="0.22" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.2"/>
          <circle cx="${38 - shift}" cy="24" r="10.5" fill="${accent}" fill-opacity="0.42" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="1.2"/>
          <circle cx="24" cy="24" r="4.2" fill="#FFFFFF" fill-opacity="0.88"/>
        </g>`;

    case 1:
      // 1. 四角棱镜星芒与星轨 (Prism Sparkle & Orbit)
      return `
        <g>
          <ellipse cx="32" cy="32" rx="21" ry="11" transform="rotate(${-30 + shift * 8} 32 32)" fill="none" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="1.5"/>
          <path d="M32 13 C33.5 25.5 38.5 30.5 51 32 C38.5 33.5 33.5 38.5 32 51 C30.5 38.5 25.5 33.5 13 32 C25.5 30.5 30.5 25.5 32 13 Z" fill="#FFFFFF" fill-opacity="0.9"/>
          <circle cx="46" cy="18" r="2.8" fill="${accent}" fill-opacity="0.9"/>
          <circle cx="18" cy="45" r="2" fill="#FFFFFF" fill-opacity="0.65"/>
        </g>`;

    case 2:
      // 2. 柔光山峦波纹与悬日 (Fluid Waves & Sun)
      return `
        <g>
          <circle cx="${41 + shift}" cy="21" r="7.5" fill="#FFFFFF" fill-opacity="0.88"/>
          <circle cx="${41 + shift}" cy="21" r="11.5" fill="#FFFFFF" fill-opacity="0.18"/>
          <path d="M0 41 C16 31 28 47 44 38 C53 33 60 36 64 39 L64 64 L0 64 Z" fill="#FFFFFF" fill-opacity="0.24"/>
          <path d="M0 48 C18 40 34 54 50 45 C57 41 61 43 64 45 L64 64 L0 64 Z" fill="#FFFFFF" fill-opacity="0.42"/>
        </g>`;

    case 3:
      // 3. 等距立体晶体棱镜 (Isometric Crystal Cube)
      return `
        <g>
          <polygon points="32,13 49,22.8 32,32.5 15,22.8" fill="#FFFFFF" fill-opacity="0.92"/>
          <polygon points="15,22.8 32,32.5 32,51.5 15,41.8" fill="#FFFFFF" fill-opacity="0.52"/>
          <polygon points="49,22.8 49,41.8 32,51.5 32,32.5" fill="#FFFFFF" fill-opacity="0.26"/>
          <polyline points="15,22.8 32,32.5 49,22.8" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.1"/>
          <line x1="32" y1="32.5" x2="32" y2="51.5" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1.1"/>
        </g>`;

    case 4:
      // 4. 行星同心涟漪轨道 (Planetary Orbital Rings)
      return `
        <g transform="rotate(${rot} 32 32)">
          <circle cx="32" cy="32" r="20" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.5"/>
          <circle cx="32" cy="32" r="13" fill="#FFFFFF" fill-opacity="0.14" stroke="#FFFFFF" stroke-opacity="0.48" stroke-width="1.5"/>
          <circle cx="32" cy="32" r="6.2" fill="#FFFFFF" fill-opacity="0.92"/>
          <circle cx="45" cy="32" r="3.2" fill="${accent}" fill-opacity="0.95"/>
          <circle cx="18" cy="18" r="2.6" fill="#FFFFFF" fill-opacity="0.8"/>
        </g>`;

    case 5:
      // 5. 包豪斯几何图腾 (Bauhaus Arch & Sphere)
      return `
        <g>
          <path d="M17 49 L17 33 A15 15 0 0 1 47 33 L47 49 Z" fill="#FFFFFF" fill-opacity="0.25" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="1.2"/>
          <circle cx="32" cy="24" r="6.8" fill="#FFFFFF" fill-opacity="0.92"/>
          <rect x="22" y="38" width="20" height="5.5" rx="2.75" fill="${accent}" fill-opacity="0.78"/>
        </g>`;

    case 6:
      // 6. 四叶流光晶簇 (Luminous Petal Cluster)
      return `
        <g transform="rotate(${45 + shift * 10} 32 32)">
          <rect x="17" y="17" width="14" height="14" rx="7" fill="#FFFFFF" fill-opacity="0.78"/>
          <rect x="33" y="17" width="14" height="14" rx="7" fill="#FFFFFF" fill-opacity="0.38"/>
          <rect x="17" y="33" width="14" height="14" rx="7" fill="#FFFFFF" fill-opacity="0.38"/>
          <rect x="33" y="33" width="14" height="14" rx="7" fill="${accent}" fill-opacity="0.72"/>
          <circle cx="32" cy="32" r="5.2" fill="#FFFFFF" fill-opacity="0.96"/>
        </g>`;

    default:
      // 7. 现代圆角镜像徽章 (Symmetric Capsule Crest)
      return `
        <g>
          <rect x="28.5" y="14" width="7" height="36" rx="3.5" fill="#FFFFFF" fill-opacity="0.9"/>
          <rect x="17" y="21" width="7" height="22" rx="3.5" fill="#FFFFFF" fill-opacity="0.52"/>
          <rect x="40" y="21" width="7" height="22" rx="3.5" fill="#FFFFFF" fill-opacity="0.52"/>
          <circle cx="12.5" cy="32" r="2.8" fill="${accent}" fill-opacity="0.88"/>
          <circle cx="51.5" cy="32" r="2.8" fill="${accent}" fill-opacity="0.88"/>
        </g>`;
  }
}

/**
 * 为任意网址生成确定性高颜值纯图形 SVG Data URL（零首字母/零文字）
 */
export function generateArtIconDataUrl(rawUrl, seedOffset = 0) {
  const hostKey = extractHostIdentifier(rawUrl);
  const cacheKey = `${hostKey}#${seedOffset}`;
  if (artSvgCache.has(cacheKey)) {
    return artSvgCache.get(cacheKey);
  }

  const h = hashString(`${hostKey}::aura::${seedOffset}`);
  const palette = ART_PALETTES[h % ART_PALETTES.length];
  const patternIndex = (h >>> 5) % 8;
  const gradAngle = ((h >>> 9) % 4) * 45 + 35; // 多角度自然对角流光

  const [c1, c2, c3, accent] = palette;
  const motif = buildGeometricMotif(patternIndex, h, accent);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(${gradAngle - 45} 0.5 0.5)">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="52%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="${c3}"/>
      </linearGradient>
      <radialGradient id="glow" cx="25%" cy="18%" r="70%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="64" height="64" rx="15" fill="url(#bg)"/>
    <rect width="64" height="64" rx="15" fill="url(#glow)"/>
    ${motif}
    <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14.25" fill="none" stroke="#FFFFFF" stroke-opacity="0.24" stroke-width="1.5"/>
  </svg>`;

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  artSvgCache.set(cacheKey, dataUrl);
  return dataUrl;
}

/**
 * 构建 Chrome MV3 原生 _favicon 接口地址（请求 128px 以获取浏览器内最高清缓存）
 */
export function getChromeFaviconUrl(pageUrl, size = 128) {
  const faviconUrl = new URL(chrome.runtime.getURL('/_favicon/'));
  faviconUrl.searchParams.set('pageUrl', pageUrl);
  faviconUrl.searchParams.set('size', String(size));
  return faviconUrl.toString();
}

/**
 * 加载同源图片并返回 16x16 指纹像素与 64x64 清晰度评估结果
 * 通过“下采样重构残差”原理精准识别 16x16 硬拉伸成的假高清模糊图标
 */
function analyzeSameOriginIcon(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        // 1. 16x16 基准采样（用于灰地球与暗色图标识别）
        const c16 = document.createElement('canvas');
        c16.width = SAMPLE_SIZE;
        c16.height = SAMPLE_SIZE;
        const ctx16 = c16.getContext('2d', { willReadFrequently: true });
        ctx16.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        ctx16.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const pixels16 = ctx16.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;

        // 2. 清晰度残差检测：对比 64x64 原图与 (64->16->64) 重构图的差异
        let isBlurry = img.naturalWidth <= 24 || img.naturalHeight <= 24;
        if (!isBlurry && img.naturalWidth > 0) {
          const c64 = document.createElement('canvas');
          c64.width = SHARPNESS_SIZE;
          c64.height = SHARPNESS_SIZE;
          const ctx64 = c64.getContext('2d', { willReadFrequently: true });
          ctx64.drawImage(img, 0, 0, SHARPNESS_SIZE, SHARPNESS_SIZE);
          const orig64 = ctx64.getImageData(0, 0, SHARPNESS_SIZE, SHARPNESS_SIZE).data;

          const cRe = document.createElement('canvas');
          cRe.width = SHARPNESS_SIZE;
          cRe.height = SHARPNESS_SIZE;
          const ctxRe = cRe.getContext('2d', { willReadFrequently: true });
          ctxRe.drawImage(c16, 0, 0, SHARPNESS_SIZE, SHARPNESS_SIZE);
          const recon64 = ctxRe.getImageData(0, 0, SHARPNESS_SIZE, SHARPNESS_SIZE).data;

          let diffSum = 0;
          let activePixels = 0;
          for (let i = 0; i < orig64.length; i += 4) {
            if (orig64[i + 3] > 20 || recon64[i + 3] > 20) {
              activePixels++;
              diffSum +=
                Math.abs(orig64[i] - recon64[i]) +
                Math.abs(orig64[i + 1] - recon64[i + 1]) +
                Math.abs(orig64[i + 2] - recon64[i + 2]) +
                Math.abs(orig64[i + 3] - recon64[i + 3]);
            }
          }
          const avgDetail = activePixels > 0 ? diffSum / (activePixels * 4) : 0;
          // 16px 硬拉的糊图高频细节残差极低（通常 < 7.5），真高清 48~128px 图标残差显著更高
          isBlurry = avgDetail < 7.8;
        }

        resolve({ pixels: pixels16, isBlurry });
      } catch {
        resolve({ pixels: null, isBlurry: false });
      }
    };
    img.onerror = () => resolve({ pixels: null, isBlurry: false });
    img.src = src;
  });
}

/**
 * 探测外部高清图标 URL（仅采纳 naturalWidth >= 48 且近似正方形的真高清大图，带超时保护）
 */
function probeExternalHdImage(url, timeoutMs = 3200) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => {
      img.src = '';
      finish(null);
    }, timeoutMs);

    img.onload = () => {
      const w = img.naturalWidth || 0;
      const h = img.naturalHeight || 0;
      const isSquareLike = w >= 48 && h >= 48 && Math.abs(w - h) <= Math.max(w, h) * 0.35;
      finish(isSquareLike ? { url, width: w, height: h } : null);
    };
    img.onerror = () => finish(null);
    img.src = url;
  });
}

/**
 * 为公网模糊图标并发探测多个真高清图标源（apple-touch-icon / 高清 Favicon 服务）
 */
async function tryFetchHdIconForPublicSite(parsedUrl) {
  const host = parsedUrl.hostname.toLowerCase();
  // 跳过局域网 / 本地 IP，避免无意义外网查询
  if (
    host === 'localhost' ||
    /^(\d{1,3}\.){3}\d{1,3}$/.test(host) ||
    !host.includes('.')
  ) {
    return null;
  }

  const candidates = [
    `${parsedUrl.origin}/apple-touch-icon.png`,
    `${parsedUrl.origin}/apple-touch-icon-precomposed.png`,
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`
  ];

  const results = await Promise.all(candidates.map((u) => probeExternalHdImage(u)));
  // 优先选站点原生 apple-touch-icon，其次选分辨率最高的有效高清图
  const valid = results.filter(Boolean);
  if (valid.length === 0) return null;
  valid.sort((a, b) => b.width - a.width);
  return valid[0].url;
}

/**
 * 获取当前浏览器内置的“默认灰地球占位图标”基准像素签名（单例缓存）
 */
function getDefaultGlobeSignature() {
  if (!globeSignaturePromise) {
    const probeUrl = getChromeFaviconUrl('https://nonexistent-probe-for-globe.invalid/', 128);
    globeSignaturePromise = analyzeSameOriginIcon(probeUrl).then((r) => r.pixels);
  }
  return globeSignaturePromise;
}

/**
 * 判断采样像素是否为空白或与默认灰色小地球一致
 */
function isDefaultGlobeOrBlank(pixels, globePixels) {
  if (!pixels) return true;

  // 1. 检查是否几乎全透明空白
  let visibleCount = 0;
  let colorSaturationSum = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a > 20) {
      visibleCount++;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      colorSaturationSum += Math.max(r, g, b) - Math.min(r, g, b);
    }
  }
  if (visibleCount < 8) return true;

  // 2. 与基准默认灰地球逐通道比对平均绝对误差 (MAD)
  if (globePixels && globePixels.length === pixels.length) {
    let diffSum = 0;
    for (let i = 0; i < pixels.length; i++) {
      diffSum += Math.abs(pixels[i] - globePixels[i]);
    }
    const mad = diffSum / pixels.length;
    if (mad < 8.5) {
      return true;
    }
  }

  // 3. 兜底：若完全无色彩饱和度（纯灰阶）且对比特征极接近小地球轮廓
  if (globePixels && colorSaturationSum / visibleCount < 3.5) {
    let alphaDiff = 0;
    for (let i = 3; i < pixels.length; i += 4) {
      alphaDiff += Math.abs(pixels[i] - globePixels[i]);
    }
    if (alphaDiff / (SAMPLE_SIZE * SAMPLE_SIZE) < 12) {
      return true;
    }
  }

  return false;
}

/**
 * 检测真实图标是否为深黑/暗色透明底图标（如 GitHub、Notion、Vercel、X 等）
 * 在深色模式下为这类图标自动提供亮白衬底，避免“黑上加黑”看不清
 */
function isDarkMonochromeIcon(pixels) {
  if (!pixels) return false;
  let visibleCount = 0;
  let lumSum = 0;
  let satSum = 0;
  const totalPixels = pixels.length / 4;

  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a > 40) {
      visibleCount++;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
      satSum += Math.max(r, g, b) - Math.min(r, g, b);
    }
  }

  if (visibleCount === 0) return false;
  const avgLum = lumSum / visibleCount;
  const avgSat = satSum / visibleCount;
  const opaqueRatio = visibleCount / totalPixels;

  // 整体亮度偏暗，且要么带透明背景、要么是低饱和暗色图标
  return avgLum < 88 && (opaqueRatio < 0.94 || avgSat < 32);
}

/**
 * 检测某网址在本地是否有真实的非灰地球网站图标（带内存缓存）
 */
export async function resolveBestIconSrc(rawUrl, { useArtIcon = false, iconSeed = 0, usePtHdIcons = true } = {}) {
  const artSrc = generateArtIconDataUrl(rawUrl, iconSeed);
  if (useArtIcon || !rawUrl) {
    return { src: artSrc, isGenerated: true, isDarkIcon: false, isLowRes: false };
  }

  if (usePtHdIcons) {
    const hdPtSvg = getPtHdRedrawnIconUrl(rawUrl);
    if (hdPtSvg) {
      return { src: hdPtSvg, isGenerated: false, isDarkIcon: false, isLowRes: false, isPtHd: true };
    }
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { src: artSrc, isGenerated: true };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { src: artSrc, isGenerated: true };
  }

  const normalizedOriginPath = parsed.href;
  if (iconCheckCache.has(normalizedOriginPath)) {
    const cached = iconCheckCache.get(normalizedOriginPath);
    return cached
      ? { src: cached.url, isGenerated: false, isDarkIcon: cached.isDark, isLowRes: Boolean(cached.isLowRes) }
      : { src: artSrc, isGenerated: true, isDarkIcon: false, isLowRes: false };
  }

  const candidateUrl = getChromeFaviconUrl(normalizedOriginPath, 128);
  const [analysis, globePixels] = await Promise.all([
    analyzeSameOriginIcon(candidateUrl),
    getDefaultGlobeSignature()
  ]);

  if (isDefaultGlobeOrBlank(analysis.pixels, globePixels)) {
    // 若本地无缓存灰地球，也顺手尝试探测一次公网高清图标（如刚导入的书签尚未访问过）
    const hdExternal = await tryFetchHdIconForPublicSite(parsed);
    if (hdExternal) {
      iconCheckCache.set(normalizedOriginPath, { url: hdExternal, isDark: false, isLowRes: false });
      schedulePersistIconCache();
      return { src: hdExternal, isGenerated: false, isDarkIcon: false, isLowRes: false };
    }
    iconCheckCache.set(normalizedOriginPath, null);
    schedulePersistIconCache();
    return { src: artSrc, isGenerated: true, isDarkIcon: false, isLowRes: false };
  }

  const isDark = isDarkMonochromeIcon(analysis.pixels);

  // 若本地 _favicon 检测出是 16px 硬拉糊图，自动并发探测真高清图标源；
  // 若全网无更高清源，则标记 isLowRes=true 启用高清防糊居中徽章呈现
  if (analysis.isBlurry) {
    const hdExternal = await tryFetchHdIconForPublicSite(parsed);
    if (hdExternal) {
      iconCheckCache.set(normalizedOriginPath, { url: hdExternal, isDark, isLowRes: false });
      schedulePersistIconCache();
      return { src: hdExternal, isGenerated: false, isDarkIcon: isDark, isLowRes: false };
    }
    iconCheckCache.set(normalizedOriginPath, { url: candidateUrl, isDark, isLowRes: true });
    schedulePersistIconCache();
    return { src: candidateUrl, isGenerated: false, isDarkIcon: isDark, isLowRes: true };
  }

  iconCheckCache.set(normalizedOriginPath, { url: candidateUrl, isDark, isLowRes: false });
  schedulePersistIconCache();
  return { src: candidateUrl, isGenerated: false, isDarkIcon: isDark, isLowRes: false };
}

/**
 * 将智能图标绑定到 <img> 元素：
 * 命中缓存时 0ms 同步赋值；低清小图自动尝试高清升级或切换防糊居中徽章呈现。
 */
export function attachSmartFavicon(imgEl, bookmark, { usePtHdIcons = true } = {}) {
  if (!imgEl || !bookmark) return;
  const url = bookmark.url || '';
  const iconSeed = Number(bookmark.iconSeed) || 0;
  const useArtIcon = Boolean(bookmark.useArtIcon);

  const artSrc = generateArtIconDataUrl(url, iconSeed);
  imgEl.dataset.targetUrl = url;

  if (useArtIcon) {
    imgEl.src = artSrc;
    imgEl.dataset.generated = 'true';
    imgEl.dataset.darkIcon = 'false';
    imgEl.dataset.lowRes = 'false';
    return;
  }

  // 若启用了 PT 站点高清矢量重绘图标，0ms 同步直接应用无限清晰 SVG
  if (usePtHdIcons) {
    const hdPtSvg = getPtHdRedrawnIconUrl(url);
    if (hdPtSvg) {
      imgEl.src = hdPtSvg;
      imgEl.dataset.generated = 'false';
      imgEl.dataset.darkIcon = 'false';
      imgEl.dataset.lowRes = 'false';
      return;
    }
  }

  let cacheKey = url;
  try {
    cacheKey = new URL(url).href;
  } catch {
    // keep raw url
  }

  if (iconCheckCache.has(cacheKey)) {
    const cached = iconCheckCache.get(cacheKey);
    imgEl.src = cached ? cached.url : artSrc;
    imgEl.dataset.generated = cached ? 'false' : 'true';
    imgEl.dataset.darkIcon = cached?.isDark ? 'true' : 'false';
    imgEl.dataset.lowRes = cached?.isLowRes ? 'true' : 'false';
    return;
  }

  imgEl.src = artSrc;
  imgEl.dataset.generated = 'true';
  imgEl.dataset.darkIcon = 'false';
  imgEl.dataset.lowRes = 'false';

  resolveBestIconSrc(url, { useArtIcon, iconSeed, usePtHdIcons }).then(({ src, isGenerated, isDarkIcon, isLowRes }) => {
    if (imgEl.dataset.targetUrl === url) {
      imgEl.src = src;
      imgEl.dataset.generated = isGenerated ? 'true' : 'false';
      imgEl.dataset.darkIcon = isDarkIcon ? 'true' : 'false';
      imgEl.dataset.lowRes = isLowRes ? 'true' : 'false';
    }
  });
}
