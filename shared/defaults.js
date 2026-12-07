/**
 * 灵签主页 AuraTab — 默认配置、主题预设、分类矢量图标与初始示例数据
 */

export const SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  VAULT: 'auratab_vault',
  SYNC_META: 'auratab_sync_meta',
  CLASSIFY_SNAPSHOT: 'auratab_classify_undo_snapshot'
};

export const SEARCH_ENGINES = {
  google: {
    id: 'google',
    name: 'Google',
    placeholder: '使用 Google 搜索，或直接筛选已收藏书签...',
    urlTemplate: 'https://www.google.com/search?q={q}',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8" stroke-linecap="round"/></svg>'
  },
  bing: {
    id: 'bing',
    name: 'Bing',
    placeholder: '使用必应搜索，或直接筛选已收藏书签...',
    urlTemplate: 'https://www.bing.com/search?q={q}',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3v14l4.5 2.5 7.5-4.2-4.5-2.3L11 9l-5-6z" stroke-linejoin="round"/></svg>'
  },
  baidu: {
    id: 'baidu',
    name: '百度',
    placeholder: '使用百度搜索，或直接筛选已收藏书签...',
    urlTemplate: 'https://www.baidu.com/s?wd={q}',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7.5" cy="8.5" r="2"/><circle cx="12" cy="6.5" r="2"/><circle cx="16.5" cy="8.5" r="2"/><path d="M8 15.5c0-2.2 1.8-3.5 4-3.5s4 1.3 4 3.5c0 2-1.5 3.5-4 3.5s-4-1.5-4-3.5z"/></svg>'
  },
  github: {
    id: 'github',
    name: 'GitHub',
    placeholder: '在 GitHub 搜索开源项目，或筛选已收藏书签...',
    urlTemplate: 'https://github.com/search?q={q}',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  },
  duckduckgo: {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    placeholder: '使用 DuckDuckGo 隐私搜索，或筛选已收藏书签...',
    urlTemplate: 'https://duckduckgo.com/?q={q}',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/><path d="M8.5 15c1.2 1.3 5.8 1.3 7 0" stroke-linecap="round"/></svg>'
  }
};

export const WALLPAPER_THEMES = [
  { id: 'aurora', name: '极光夜幕', preview: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 45%, #0f3d4c 100%)' },
  { id: 'dawn', name: '晨曦流光', preview: 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 45%, #831843 100%)' },
  { id: 'ocean', name: '深海静谧', preview: 'linear-gradient(135deg, #081226 0%, #0c2d48 50%, #145374 100%)' },
  { id: 'forest', name: '迷雾松林', preview: 'linear-gradient(135deg, #0b1915 0%, #13332a 50%, #1d4d3e 100%)' },
  { id: 'minimal', name: '纯粹曜石', preview: 'linear-gradient(135deg, #111318 0%, #1c2029 100%)' }
];

export const CATEGORY_ICONS = {
  sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>',
  palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>',
  cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>',
  film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.5"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>',
  message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
  tool: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>'
};

export function createDefaultVault() {
  const now = Date.now();
  return {
    version: SCHEMA_VERSION,
    isDefaultSeed: true,
    updatedAt: now,
    settings: {
      colorMode: 'dark',        // 'dark' | 'light' | 'auto'
      wallpaper: 'aurora',      // 'aurora' | 'dawn' | 'ocean' | 'forest' | 'minimal'
      cardDensity: 'standard',  // 'standard' (方案A: 通透卡片) | 'compact' (方案B: 悬浮图标)
      layoutWidth: 'wide',      // 'wide' (宽幅自适应) | 'full' (超宽铺满) | 'normal' (经典居中)
      gridColumns: 'auto',      // 'auto' | '3' | '4' | '5' | '6' | '8'
      cardSize: 'comfortable',  // 'compact' (紧凑) | 'comfortable' (舒适) | 'spacious' (宽大)
      searchEngine: 'bing',     // 'google' | 'bing' | 'baidu' | 'github' | 'duckduckgo'
      openInNewTab: false,      // 点击书签是否在新建标签页打开
      showClock: true,
      clockStyle: 'aurora',     // 'aurora' (极光) | 'flip' (翻页) | 'neon' (霓虹) | 'editorial' (衬线)
      showSeconds: true,        // 是否显示秒数
      usePtHdIcons: true,       // 使用高清矢量重绘的 PT 站点图标
      ptHdIconsConfirmed: true, // 默认已确认，可在设置中随时切换
      autoClassifyOnSave: true, // 新增收藏时自动匹配推荐/归入智能分类
      showFrequentView: true,   // 在分类栏显示「常用」动态智能视图
      showRecentView: false,    // 在分类栏显示「最近」动态智能视图
      activeCategoryId: 'cat_featured'
    },
    categories: [
      { id: 'cat_featured', name: '常用精选', icon: 'sparkles', order: 0, rules: { topics: [], domains: [], keywords: [] } },
      { id: 'cat_dev', name: '开发技术', icon: 'code', order: 1, rules: { topics: ['dev'], domains: [], keywords: [] } },
      { id: 'cat_ai', name: 'AI 效率', icon: 'cpu', order: 2, rules: { topics: ['ai'], domains: [], keywords: [] } },
      { id: 'cat_design', name: '设计灵感', icon: 'palette', order: 3, rules: { topics: ['design'], domains: [], keywords: [] } }
    ],
    bookmarks: []
  };
}

export function createDefaultSyncMeta() {
  return {
    token: '',
    authMethod: 'pat',       // 'pat' | 'device'
    oauthClientId: '',
    gistId: '',
    etag: '',
    user: null,              // { login, name, avatarUrl, htmlUrl }
    dirty: false,
    autoSync: true,
    lastSyncedAt: 0,
    lastCheckedAt: 0,
    lastSyncError: ''
  };
}
