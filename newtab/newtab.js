/**
 * 灵签主页 AuraTab — 新标签页核心渲染与全量交互控制器
 */

import {
  STORAGE_KEYS,
  SEARCH_ENGINES,
  WALLPAPER_THEMES,
  CATEGORY_ICONS
} from '../shared/defaults.js';
import {
  getVault,
  getSyncMeta,
  saveSyncMeta,
  getSortedBookmarks,
  upsertBookmark,
  deleteBookmark,
  toggleBookmarkPin,
  reorderCategoryBookmarks,
  moveBookmarkToCategory,
  upsertCategory,
  deleteCategory,
  reorderCategories,
  updateSettings,
  importNativeBookmarkGroups,
  exportVaultAsJson,
  importVaultFromJson,
  sanitizeUrl,
  recordBookmarkVisit,
  getClassifyUndoSnapshotInfo,
  applyAutoClassifyPlan,
  confirmAutoClassifySnapshot,
  undoLastAutoClassify
} from '../shared/storage.js';
import {
  SMART_VIEW_IDS,
  BUILTIN_TOPICS,
  recommendCategoryForBookmark,
  generateAutoClassifyPlan,
  scanNativeBookmarksByFilter
} from '../shared/auto-classify.js';
import {
  attachSmartFavicon,
  resolveBestIconSrc,
  generateArtIconDataUrl,
  extractHostIdentifier
} from '../shared/favicon.js';
import { getPtHdRedrawnIconUrl } from '../shared/pt-hd-icons.js';
import {
  GITHUB_QUICK_TOKEN_URL,
  loginWithGitHubToken,
  startGitHubDeviceFlow,
  pollGitHubDeviceToken,
  logoutGitHub,
  performSync
} from '../shared/github-sync.js';

const ENGINE_ORDER = ['bing', 'google', 'baidu', 'github', 'duckduckgo'];
const CLOCK_STYLES = [
  { id: 'aurora', name: '极光流光' },
  { id: 'flip', name: '机械翻页' },
  { id: 'neon', name: '赛博霓虹' },
  { id: 'editorial', name: '杂志衬线' }
];
const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

const state = {
  vault: null,
  syncMeta: null,
  isSyncing: false,
  searchQuery: '',
  suggestItems: [],
  activeSuggestIndex: 0,
  isPointerDragging: false,
  suppressNextClick: false,
  editingBookmark: {
    id: '',
    useArtIcon: false,
    iconSeed: 0,
    userChangedCategory: false
  },
  editingCategory: {
    id: '',
    icon: 'sparkles',
    topics: []
  },
  classifyWizard: {
    dimension: 'purpose',
    scope: 'current',
    plan: null
  },
  nativeFolderCandidates: [],
  nativeAllBookmarks: [],
  smartImportState: {
    mode: 'smart', // 'smart' | 'folder'
    preset: 'pt',
    matchedItems: []
  },
  deviceFlowAbort: null
};

const els = {
  topAddBookmarkBtn: document.getElementById('topAddBookmarkBtn'),
  openImportBtn: document.getElementById('openImportBtn'),
  openAutoClassifyBtn: document.getElementById('openAutoClassifyBtn'),
  openSyncBtn: document.getElementById('openSyncBtn'),
  userAvatarImg: document.getElementById('userAvatarImg'),
  githubDefaultIcon: document.getElementById('githubDefaultIcon'),
  syncStatusDot: document.getElementById('syncStatusDot'),
  syncBtnLabel: document.getElementById('syncBtnLabel'),
  quickSyncNowBtn: document.getElementById('quickSyncNowBtn'),
  layoutModeSwitch: document.getElementById('layoutModeSwitch'),
  toggleThemeBtn: document.getElementById('toggleThemeBtn'),
  themeIcon: document.getElementById('themeIcon'),
  openSettingsBtn: document.getElementById('openSettingsBtn'),

  clockBlock: document.getElementById('clockBlock'),
  clockTime: document.getElementById('clockTime'),
  clockHour: document.getElementById('clockHour'),
  clockMinute: document.getElementById('clockMinute'),
  clockSecWrap: document.getElementById('clockSecWrap'),
  clockSecond: document.getElementById('clockSecond'),
  clockDate: document.getElementById('clockDate'),
  clockGregorian: document.getElementById('clockGregorian'),
  clockWeekday: document.getElementById('clockWeekday'),
  clockLunar: document.getElementById('clockLunar'),
  calendarPopover: document.getElementById('calendarPopover'),
  calMonthTitle: document.getElementById('calMonthTitle'),
  calLunarYearTag: document.getElementById('calLunarYearTag'),
  calPrevMonthBtn: document.getElementById('calPrevMonthBtn'),
  calTodayBtn: document.getElementById('calTodayBtn'),
  calNextMonthBtn: document.getElementById('calNextMonthBtn'),
  calDaysGrid: document.getElementById('calDaysGrid'),
  calFooterDetail: document.getElementById('calFooterDetail'),

  searchWrapper: document.getElementById('searchWrapper'),
  searchForm: document.getElementById('searchForm'),
  engineSwitchBtn: document.getElementById('engineSwitchBtn'),
  engineIconSlot: document.getElementById('engineIconSlot'),
  engineNameSlot: document.getElementById('engineNameSlot'),
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  shortcutHint: document.getElementById('shortcutHint'),
  engineDropdown: document.getElementById('engineDropdown'),
  searchSuggestPanel: document.getElementById('searchSuggestPanel'),

  classifyReviewBar: document.getElementById('classifyReviewBar'),
  classifyReviewText: document.getElementById('classifyReviewText'),
  reviewUndoBtn: document.getElementById('reviewUndoBtn'),
  reviewConfirmBtn: document.getElementById('reviewConfirmBtn'),
  ptIconsReviewBar: document.getElementById('ptIconsReviewBar'),
  ptIconsReviewText: document.getElementById('ptIconsReviewText'),
  ptIconsUndoBtn: document.getElementById('ptIconsUndoBtn'),
  ptIconsConfirmBtn: document.getElementById('ptIconsConfirmBtn'),

  categoryBar: document.getElementById('categoryBar'),
  openAllInCategoryBtn: document.getElementById('openAllInCategoryBtn'),
  addCategoryBtn: document.getElementById('addCategoryBtn'),

  bookmarksStage: document.getElementById('bookmarksStage'),
  filterStatusBanner: document.getElementById('filterStatusBanner'),
  filterStatusText: document.getElementById('filterStatusText'),
  exitFilterBtn: document.getElementById('exitFilterBtn'),
  bookmarkGrid: document.getElementById('bookmarkGrid'),

  contextMenu: document.getElementById('contextMenu'),
  globalToast: document.getElementById('globalToast'),
  globalToastText: document.getElementById('globalToastText'),
  globalToastActionBtn: document.getElementById('globalToastActionBtn'),

  // 书签编辑弹窗
  bookmarkDialog: document.getElementById('bookmarkDialog'),
  bmDialogTitle: document.getElementById('bmDialogTitle'),
  bmDialogForm: document.getElementById('bmDialogForm'),
  bmDialogIconImg: document.getElementById('bmDialogIconImg'),
  bmDialogIconHint: document.getElementById('bmDialogIconHint'),
  bmShuffleArtBtn: document.getElementById('bmShuffleArtBtn'),
  bmRestoreFavBtn: document.getElementById('bmRestoreFavBtn'),
  bmTitleField: document.getElementById('bmTitleField'),
  bmUrlField: document.getElementById('bmUrlField'),
  bmSmartMatchBadge: document.getElementById('bmSmartMatchBadge'),
  bmCategorySelect: document.getElementById('bmCategorySelect'),
  bmNoteField: document.getElementById('bmNoteField'),
  bmPinnedField: document.getElementById('bmPinnedField'),
  bmDeleteInModalBtn: document.getElementById('bmDeleteInModalBtn'),

  // 分类编辑弹窗
  categoryDialog: document.getElementById('categoryDialog'),
  catDialogTitle: document.getElementById('catDialogTitle'),
  catDialogForm: document.getElementById('catDialogForm'),
  catNameField: document.getElementById('catNameField'),
  catIconPicker: document.getElementById('catIconPicker'),
  catRuleTopicsPicker: document.getElementById('catRuleTopicsPicker'),
  catRuleDomainsInput: document.getElementById('catRuleDomainsInput'),
  catRuleKeywordsInput: document.getElementById('catRuleKeywordsInput'),
  catDeleteInModalBtn: document.getElementById('catDeleteInModalBtn'),

  // GitHub 同步弹窗
  syncDialog: document.getElementById('syncDialog'),
  syncLoggedOutView: document.getElementById('syncLoggedOutView'),
  syncLoggedInView: document.getElementById('syncLoggedInView'),
  tabPatMode: document.getElementById('tabPatMode'),
  tabDeviceMode: document.getElementById('tabDeviceMode'),
  patLoginForm: document.getElementById('patLoginForm'),
  openGithubTokenPageBtn: document.getElementById('openGithubTokenPageBtn'),
  githubTokenInput: document.getElementById('githubTokenInput'),
  patLoginSubmitBtn: document.getElementById('patLoginSubmitBtn'),
  deviceLoginPanel: document.getElementById('deviceLoginPanel'),
  oauthClientIdInput: document.getElementById('oauthClientIdInput'),
  deviceCodeBox: document.getElementById('deviceCodeBox'),
  deviceUserCodeDisplay: document.getElementById('deviceUserCodeDisplay'),
  devicePollingStatus: document.getElementById('devicePollingStatus'),
  cancelDeviceFlowBtn: document.getElementById('cancelDeviceFlowBtn'),
  startDeviceFlowBtn: document.getElementById('startDeviceFlowBtn'),
  syncProfileAvatar: document.getElementById('syncProfileAvatar'),
  syncProfileName: document.getElementById('syncProfileName'),
  syncProfileLogin: document.getElementById('syncProfileLogin'),
  viewGistOnGithubBtn: document.getElementById('viewGistOnGithubBtn'),
  logoutGithubBtn: document.getElementById('logoutGithubBtn'),
  lastSyncedTimeText: document.getElementById('lastSyncedTimeText'),
  syncDetailStateText: document.getElementById('syncDetailStateText'),
  autoSyncCheckbox: document.getElementById('autoSyncCheckbox'),
  syncAutoNowBtn: document.getElementById('syncAutoNowBtn'),
  syncForcePushBtn: document.getElementById('syncForcePushBtn'),
  syncForcePullBtn: document.getElementById('syncForcePullBtn'),

  // 原生书签导入弹窗
  importDialog: document.getElementById('importDialog'),
  importTabSmart: document.getElementById('importTabSmart'),
  importTabFolder: document.getElementById('importTabFolder'),
  importSmartPanel: document.getElementById('importSmartPanel'),
  importFolderPanel: document.getElementById('importFolderPanel'),
  smartImportPresetChips: document.getElementById('smartImportPresetChips'),
  smartImportKeywordInput: document.getElementById('smartImportKeywordInput'),
  smartImportTargetCatInput: document.getElementById('smartImportTargetCatInput'),
  smartImportSummaryText: document.getElementById('smartImportSummaryText'),
  smartImportCheckAllBtn: document.getElementById('smartImportCheckAllBtn'),
  smartImportUncheckAllBtn: document.getElementById('smartImportUncheckAllBtn'),
  smartImportResultList: document.getElementById('smartImportResultList'),
  selectAllFoldersBtn: document.getElementById('selectAllFoldersBtn'),
  deselectAllFoldersBtn: document.getElementById('deselectAllFoldersBtn'),
  nativeFoldersList: document.getElementById('nativeFoldersList'),
  confirmImportNativeBtn: document.getElementById('confirmImportNativeBtn'),

  // 个性化设置弹窗
  settingsDialog: document.getElementById('settingsDialog'),
  wallpaperGallery: document.getElementById('wallpaperGallery'),
  colorModeControl: document.getElementById('colorModeControl'),
  densityControl: document.getElementById('densityControl'),
  widthControl: document.getElementById('widthControl'),
  columnsControl: document.getElementById('columnsControl'),
  cardSizeControl: document.getElementById('cardSizeControl'),
  settingShowClock: document.getElementById('settingShowClock'),
  clockStyleControl: document.getElementById('clockStyleControl'),
  settingShowSeconds: document.getElementById('settingShowSeconds'),
  settingOpenInNewTab: document.getElementById('settingOpenInNewTab'),
  settingUsePtHdIcons: document.getElementById('settingUsePtHdIcons'),
  settingAutoClassifyOnSave: document.getElementById('settingAutoClassifyOnSave'),
  settingShowFrequentView: document.getElementById('settingShowFrequentView'),
  settingShowRecentView: document.getElementById('settingShowRecentView'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  triggerImportJsonBtn: document.getElementById('triggerImportJsonBtn'),
  importJsonFileInput: document.getElementById('importJsonFileInput'),

  // 智能自动分类沙盘向导弹窗
  classifyDialog: document.getElementById('classifyDialog'),
  undoClassifyBanner: document.getElementById('undoClassifyBanner'),
  undoClassifyBannerText: document.getElementById('undoClassifyBannerText'),
  undoLastClassifyBtn: document.getElementById('undoLastClassifyBtn'),
  classifyDimensionCards: document.getElementById('classifyDimensionCards'),
  classifyScopeControl: document.getElementById('classifyScopeControl'),
  splitLanHostOptionWrap: document.getElementById('splitLanHostOptionWrap'),
  classifySplitLanByHost: document.getElementById('classifySplitLanByHost'),
  classifySkipPinned: document.getElementById('classifySkipPinned'),
  classifyCleanEmpty: document.getElementById('classifyCleanEmpty'),
  classifySummaryText: document.getElementById('classifySummaryText'),
  classifyCheckAllBtn: document.getElementById('classifyCheckAllBtn'),
  classifyUncheckAllBtn: document.getElementById('classifyUncheckAllBtn'),
  classifyPreviewList: document.getElementById('classifyPreviewList'),
  applyClassifyPlanBtn: document.getElementById('applyClassifyPlanBtn')
};

/* ==================== 基础工具函数 ==================== */

let toastTimer = null;
let currentToastActionHandler = null;

function showToast(message, isError = false, action = null) {
  clearTimeout(toastTimer);
  els.globalToastText.textContent = message;
  els.globalToast.className = `global-toast${isError ? ' is-error' : ''}`;

  if (action && action.label && typeof action.onClick === 'function') {
    els.globalToastActionBtn.textContent = action.label;
    els.globalToastActionBtn.hidden = false;
    currentToastActionHandler = action.onClick;
  } else {
    els.globalToastActionBtn.hidden = true;
    currentToastActionHandler = null;
  }

  els.globalToast.hidden = false;
  toastTimer = setTimeout(() => {
    els.globalToast.hidden = true;
    currentToastActionHandler = null;
  }, action ? 6500 : 2800);
}

function formatRelativeTime(ts) {
  if (!ts) return '尚未同步';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 15) return '刚刚';
  if (diffSec < 60) return `${diffSec} 秒前`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} 小时前`;
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function runWithViewTransition(fn) {
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(() => fn());
  } else {
    fn();
  }
}

/* ==================== 时钟、公历与传统农历渲染 ==================== */

const LUNAR_DAY_NAMES = [
  '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
];

let cachedLunarDayKey = '';
let cachedLunarText = '';

function formatChineseLunarDate(date) {
  const dayKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  if (dayKey === cachedLunarDayKey && cachedLunarText) {
    return cachedLunarText;
  }
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).formatToParts(date);
    const yearName = parts.find((p) => p.type === 'yearName')?.value || '';
    const monthName = parts.find((p) => p.type === 'month')?.value || '';
    const dayNum = parseInt(parts.find((p) => p.type === 'day')?.value || '0', 10);
    const dayName = LUNAR_DAY_NAMES[dayNum] || '';
    cachedLunarText = `${yearName ? `${yearName}年 ` : ''}${monthName}${dayName}`;
    cachedLunarDayKey = dayKey;
    return cachedLunarText;
  } catch {
    return '';
  }
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  if (els.clockHour.textContent !== hh) els.clockHour.textContent = hh;
  if (els.clockMinute.textContent !== mm) els.clockMinute.textContent = mm;
  if (els.clockSecond.textContent !== ss) els.clockSecond.textContent = ss;

  const gregText = `${now.getMonth() + 1}月${now.getDate()}日`;
  if (els.clockGregorian.textContent !== gregText) els.clockGregorian.textContent = gregText;

  const weekText = WEEKDAYS[now.getDay()];
  if (els.clockWeekday.textContent !== weekText) els.clockWeekday.textContent = weekText;

  const lunarText = formatChineseLunarDate(now);
  if (els.clockLunar.textContent !== lunarText) els.clockLunar.textContent = lunarText;
}

/* ==================== 方案 B：悬浮农历月历弹层逻辑 ==================== */

const SOLAR_FESTIVALS = {
  '1-1': '元旦',
  '2-14': '情人节',
  '3-8': '妇女节',
  '4-1': '愚人节',
  '5-1': '劳动节',
  '6-1': '儿童节',
  '10-1': '国庆节',
  '12-25': '圣诞节'
};

const LUNAR_FESTIVALS = {
  '正月-1': '春节',
  '正月-15': '元宵',
  '五月-5': '端午',
  '七月-7': '七夕',
  '八月-15': '中秋',
  '九月-9': '重阳',
  '腊月-8': '腊八'
};

const lunarCellCache = new Map();
const calendarState = {
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth(), // 0-11
  selectedKey: ''
};

function getLunarDayInfo(date) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  if (lunarCellCache.has(key)) return lunarCellCache.get(key);

  let yearName = '';
  let monthName = '';
  let dayNum = 0;
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).formatToParts(date);
    yearName = parts.find((p) => p.type === 'yearName')?.value || '';
    monthName = parts.find((p) => p.type === 'month')?.value || '';
    dayNum = parseInt(parts.find((p) => p.type === 'day')?.value || '0', 10);
  } catch {
    // ignore
  }

  const solarKey = `${date.getMonth() + 1}-${date.getDate()}`;
  const lunarKey = `${monthName}-${dayNum}`;
  const festival = LUNAR_FESTIVALS[lunarKey] || SOLAR_FESTIVALS[solarKey] || '';
  const dayName = LUNAR_DAY_NAMES[dayNum] || '';
  const shortLabel = festival || (dayNum === 1 ? monthName : dayName);

  const info = {
    yearName,
    monthName,
    dayName,
    shortLabel,
    isFestival: Boolean(festival) || dayNum === 1,
    fullLunar: `${yearName ? `${yearName}年 ` : ''}${monthName}${dayName}`
  };
  lunarCellCache.set(key, info);
  return info;
}

function renderCalendarPopover() {
  const { viewYear, viewMonth } = calendarState;
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  if (!calendarState.selectedKey) {
    calendarState.selectedKey = todayKey;
  }

  els.calMonthTitle.textContent = `${viewYear}年 ${viewMonth + 1}月`;
  const midMonthInfo = getLunarDayInfo(new Date(viewYear, viewMonth, 15));
  els.calLunarYearTag.textContent = midMonthInfo.yearName ? `${midMonthInfo.yearName}年` : '农历';

  // 周一作为每周第一列
  const firstDay = new Date(viewYear, viewMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStartDate = new Date(viewYear, viewMonth, 1 - startOffset);

  els.calDaysGrid.innerHTML = '';
  let selectedDateObj = today;

  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(
      gridStartDate.getFullYear(),
      gridStartDate.getMonth(),
      gridStartDate.getDate() + i
    );
    const cellKey = `${cellDate.getFullYear()}-${cellDate.getMonth()}-${cellDate.getDate()}`;
    const isOtherMonth = cellDate.getMonth() !== viewMonth;
    const isToday = cellKey === todayKey;
    const isSelected = cellKey === calendarState.selectedKey;
    const isWeekend = cellDate.getDay() === 0 || cellDate.getDay() === 6;
    const lunarInfo = getLunarDayInfo(cellDate);

    if (isSelected) selectedDateObj = cellDate;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cal-day-cell' +
      (isOtherMonth ? ' is-other-month' : '') +
      (isWeekend ? ' is-weekend' : '') +
      (isToday ? ' is-today' : '') +
      (isSelected && !isToday ? ' is-selected' : '');

    const numSpan = document.createElement('span');
    numSpan.className = 'cal-day-num';
    numSpan.textContent = String(cellDate.getDate());

    const lunarSpan = document.createElement('span');
    lunarSpan.className = `cal-day-lunar${lunarInfo.isFestival ? ' is-festival' : ''}`;
    lunarSpan.textContent = lunarInfo.shortLabel;

    btn.append(numSpan, lunarSpan);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      calendarState.selectedKey = cellKey;
      if (isOtherMonth) {
        calendarState.viewYear = cellDate.getFullYear();
        calendarState.viewMonth = cellDate.getMonth();
      }
      renderCalendarPopover();
    });

    els.calDaysGrid.appendChild(btn);
  }

  const selInfo = getLunarDayInfo(selectedDateObj);
  els.calFooterDetail.textContent =
    `${selectedDateObj.getFullYear()}年${selectedDateObj.getMonth() + 1}月${selectedDateObj.getDate()}日 · ${WEEKDAYS[selectedDateObj.getDay()]} · ${selInfo.fullLunar}`;
}

function toggleCalendarPopover(forceOpen = null) {
  const willOpen = forceOpen !== null ? forceOpen : els.calendarPopover.hidden;
  if (willOpen) {
    const now = new Date();
    calendarState.viewYear = now.getFullYear();
    calendarState.viewMonth = now.getMonth();
    calendarState.selectedKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    renderCalendarPopover();
    els.calendarPopover.hidden = false;
    els.clockDate.setAttribute('aria-expanded', 'true');
  } else {
    els.calendarPopover.hidden = true;
    els.clockDate.setAttribute('aria-expanded', 'false');
  }
}

const systemDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');

function resolveEffectiveColorMode(colorMode) {
  if (colorMode === 'light') return 'light';
  if (colorMode === 'dark') return 'dark';
  return systemDarkMedia.matches ? 'dark' : 'light';
}

function applyAppearance() {
  if (!state.vault) return;
  const { settings } = state.vault;
  const effectiveTheme = resolveEffectiveColorMode(settings.colorMode);
  document.documentElement.dataset.theme = effectiveTheme;
  document.documentElement.dataset.wallpaper = settings.wallpaper || 'aurora';
  document.documentElement.dataset.layoutWidth = settings.layoutWidth || 'wide';
  document.documentElement.dataset.cardSize = settings.cardSize || 'comfortable';

  els.clockBlock.hidden = !settings.showClock;
  els.clockBlock.dataset.clockStyle = settings.clockStyle || 'aurora';
  els.clockSecWrap.hidden = settings.showSeconds === false;
  const density = settings.cardDensity || 'standard';
  els.bookmarkGrid.dataset.density = density;

  const gridCols = settings.gridColumns || 'auto';
  if (gridCols !== 'auto' && Number(gridCols) >= 2) {
    document.documentElement.dataset.fixedCols = 'true';
    document.documentElement.style.setProperty('--custom-grid-cols', String(gridCols));
    els.bookmarkGrid.dataset.fixedCols = 'true';
    els.bookmarkGrid.style.setProperty('--custom-grid-cols', String(gridCols));
  } else {
    document.documentElement.dataset.fixedCols = 'false';
    document.documentElement.style.removeProperty('--custom-grid-cols');
    els.bookmarkGrid.dataset.fixedCols = 'false';
    els.bookmarkGrid.style.removeProperty('--custom-grid-cols');
  }

  // 将轻量外观参数镜像至 localStorage，供下次新开标签页 <head> 同步 0ms 预热
  try {
    localStorage.setItem(
      'auratab_boot_prefs',
      JSON.stringify({
        theme: effectiveTheme,
        wallpaper: settings.wallpaper || 'aurora',
        layoutWidth: settings.layoutWidth || 'wide',
        cardSize: settings.cardSize || 'comfortable',
        gridColumns: gridCols
      })
    );
  } catch {
    // ignore
  }

  // 同步顶部 [卡片 | 图标] 开关高亮状态
  els.layoutModeSwitch.querySelectorAll('button[data-density]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.density === density);
  });

  // 更新顶部明暗图标提示
  els.themeIcon.innerHTML = effectiveTheme === 'dark'
    ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
    : '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';

  // 同步搜索引擎外观
  const engine = SEARCH_ENGINES[settings.searchEngine] || SEARCH_ENGINES.bing;
  els.engineIconSlot.innerHTML = engine.iconSvg;
  els.engineNameSlot.textContent = engine.name;
  els.searchInput.placeholder = engine.placeholder;
}

/* ==================== 顶部同步状态胶囊与同步面板渲染 ==================== */

function renderSyncUI() {
  const meta = state.syncMeta;
  if (!meta || !meta.token || !meta.user) {
    els.userAvatarImg.hidden = true;
    els.githubDefaultIcon.hidden = false;
    els.syncBtnLabel.textContent = '登录同步';
    els.syncStatusDot.dataset.state = 'offline';
    els.quickSyncNowBtn.hidden = true;

    els.syncLoggedOutView.hidden = false;
    els.syncLoggedInView.hidden = true;
    if (meta?.oauthClientId && !els.oauthClientIdInput.value) {
      els.oauthClientIdInput.value = meta.oauthClientId;
    }
    return;
  }

  // 已登录状态
  if (meta.user.avatarUrl) {
    els.userAvatarImg.src = meta.user.avatarUrl;
    els.userAvatarImg.hidden = false;
    els.githubDefaultIcon.hidden = true;
  } else {
    els.userAvatarImg.hidden = true;
    els.githubDefaultIcon.hidden = false;
  }

  els.quickSyncNowBtn.hidden = false;
  els.quickSyncNowBtn.classList.toggle('is-spinning', state.isSyncing);

  if (state.isSyncing) {
    els.syncStatusDot.dataset.state = 'syncing';
    els.syncBtnLabel.textContent = '同步中...';
  } else if (meta.lastSyncError) {
    els.syncStatusDot.dataset.state = 'error';
    els.syncBtnLabel.textContent = meta.user.login;
  } else if (meta.dirty) {
    els.syncStatusDot.dataset.state = 'dirty';
    els.syncBtnLabel.textContent = meta.user.login;
  } else {
    els.syncStatusDot.dataset.state = 'synced';
    els.syncBtnLabel.textContent = meta.user.login;
  }

  // 弹窗内已登录详情
  els.syncLoggedOutView.hidden = true;
  els.syncLoggedInView.hidden = false;
  els.syncProfileAvatar.src = meta.user.avatarUrl || '../icons/icon-128.png';
  els.syncProfileName.textContent = meta.user.name || meta.user.login;
  els.syncProfileLogin.textContent = `@${meta.user.login}`;
  els.viewGistOnGithubBtn.hidden = !meta.gistId;
  els.autoSyncCheckbox.checked = Boolean(meta.autoSync);
  els.lastSyncedTimeText.textContent = formatRelativeTime(meta.lastSyncedAt);

  if (state.isSyncing) {
    els.syncDetailStateText.textContent = '正在与 GitHub Gist 同步...';
  } else if (meta.lastSyncError) {
    els.syncDetailStateText.textContent = `异常：${meta.lastSyncError}`;
  } else if (meta.dirty) {
    els.syncDetailStateText.textContent = '本地有新改动待同步';
  } else {
    els.syncDetailStateText.textContent = `已同步 (${state.vault?.bookmarks.length || 0} 条收藏)`;
  }
}

/* ==================== 分类栏与收藏网格渲染 ==================== */

function isSmartViewActive() {
  const id = state.vault?.settings?.activeCategoryId;
  return id === SMART_VIEW_IDS.FREQUENT || id === SMART_VIEW_IDS.RECENT;
}

function getFrequentBookmarks(bookmarks) {
  return bookmarks
    .filter((b) => (b.visitCount || 0) > 0)
    .sort((a, b) => {
      if ((b.visitCount || 0) !== (a.visitCount || 0)) {
        return (b.visitCount || 0) - (a.visitCount || 0);
      }
      return (b.lastVisitedAt || 0) - (a.lastVisitedAt || 0);
    })
    .slice(0, 18);
}

function getRecentBookmarks(bookmarks) {
  return [...bookmarks]
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 18);
}

function renderCategoriesBar() {
  if (!state.vault) return;
  const { categories, bookmarks, settings } = state.vault;
  let activeId = settings.activeCategoryId || categories[0]?.id;

  const frequentList = getFrequentBookmarks(bookmarks);
  const showFrequent = Boolean(settings.showFrequentView) && frequentList.length > 0;
  const showRecent = Boolean(settings.showRecentView) && bookmarks.length > 0;

  if (
    (activeId === SMART_VIEW_IDS.FREQUENT && !showFrequent) ||
    (activeId === SMART_VIEW_IDS.RECENT && !showRecent)
  ) {
    activeId = categories[0]?.id;
    state.vault.settings.activeCategoryId = activeId;
  }

  els.categoryBar.innerHTML = '';

  function createSmartTab(viewId, label, iconKey, count, tooltip) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-tab is-smart-view${!state.searchQuery && activeId === viewId ? ' is-active' : ''}`;
    btn.title = tooltip;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'cat-tab-icon';
    iconSpan.innerHTML = CATEGORY_ICONS[iconKey];

    const nameSpan = document.createElement('span');
    nameSpan.textContent = label;

    const countSpan = document.createElement('span');
    countSpan.className = 'cat-tab-count';
    countSpan.textContent = String(count);

    btn.append(iconSpan, nameSpan, countSpan);
    btn.addEventListener('click', () => {
      if (state.searchQuery) clearSearchFilter();
      if (state.vault.settings.activeCategoryId !== viewId) {
        state.vault.settings.activeCategoryId = viewId;
        runWithViewTransition(() => {
          renderCategoriesBar();
          renderBookmarkGrid();
        });
        updateSettings({ activeCategoryId: viewId }, { markDirty: false });
      }
    });
    return btn;
  }

  if (showFrequent) {
    els.categoryBar.appendChild(
      createSmartTab(SMART_VIEW_IDS.FREQUENT, '常用', 'flame', frequentList.length, '动态聚合您点击访问频率最高的收藏')
    );
  }

  if (showRecent) {
    const recentCount = Math.min(18, bookmarks.length);
    els.categoryBar.appendChild(
      createSmartTab(SMART_VIEW_IDS.RECENT, '最近', 'clock', recentCount, '动态展示最近新增的收藏')
    );
  }

  for (const cat of categories) {
    const count = bookmarks.filter((b) => b.categoryId === cat.id).length;
    const hasRules =
      (cat.rules?.topics?.length || 0) > 0 ||
      (cat.rules?.domains?.length || 0) > 0 ||
      (cat.rules?.keywords?.length || 0) > 0;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-tab${!state.searchQuery && cat.id === activeId ? ' is-active' : ''}`;
    btn.dataset.categoryId = cat.id;
    if (hasRules) {
      btn.title = '已绑定自动吸纳规则（右键可编辑规则）';
    }

    const iconSpan = document.createElement('span');
    iconSpan.className = 'cat-tab-icon';
    iconSpan.innerHTML = CATEGORY_ICONS[cat.icon] || CATEGORY_ICONS.folder;

    const nameSpan = document.createElement('span');
    nameSpan.textContent = cat.name;

    btn.append(iconSpan, nameSpan);

    if (hasRules) {
      const ruleDot = document.createElement('span');
      ruleDot.className = 'cat-rule-dot';
      btn.appendChild(ruleDot);
    }

    const countSpan = document.createElement('span');
    countSpan.className = 'cat-tab-count';
    countSpan.textContent = String(count);
    btn.appendChild(countSpan);

    // 点击切换分类（拖拽刚结束时不误触发切换）
    btn.addEventListener('click', (e) => {
      if (state.suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
        state.suppressNextClick = false;
        return;
      }
      if (state.searchQuery) {
        clearSearchFilter();
      }
      if (state.vault.settings.activeCategoryId !== cat.id) {
        state.vault.settings.activeCategoryId = cat.id;
        runWithViewTransition(() => {
          renderCategoriesBar();
          renderBookmarkGrid();
        });
        updateSettings({ activeCategoryId: cat.id }, { markDirty: false });
      }
    });

    // 支持分类胶囊左右实时拖拽排序
    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || categories.length <= 1) return;
      startCategoryPointerDrag(e, btn, cat);
    });

    // 右键管理该分类
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openCategoryContextMenu(e.clientX, e.clientY, cat);
    });

    els.categoryBar.appendChild(btn);
  }
}

/**
 * 分类胶囊左右实时拖拽排序控制器 (Pointer Events)
 */
function startCategoryPointerDrag(downEvent, tabBtn, cat) {
  const startX = downEvent.clientX;
  const startY = downEvent.clientY;
  const initialRect = tabBtn.getBoundingClientRect();
  const offsetX = startX - initialRect.left;
  const offsetY = startY - initialRect.top;

  let ghostEl = null;
  let orderChanged = false;

  function enterCatDragMode() {
    state.isPointerDragging = true;
    state.suppressNextClick = true;
    document.body.classList.add('is-sorting-bookmarks');

    ghostEl = tabBtn.cloneNode(true);
    ghostEl.classList.add('cat-drag-ghost');
    ghostEl.style.width = `${initialRect.width}px`;
    ghostEl.style.height = `${initialRect.height}px`;
    ghostEl.style.left = `${initialRect.left}px`;
    ghostEl.style.top = `${initialRect.top}px`;
    document.body.appendChild(ghostEl);

    tabBtn.classList.add('is-drag-placeholder');
  }

  function onPointerMove(e) {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!state.isPointerDragging) {
      if (Math.hypot(dx, dy) < 6) return;
      enterCatDragMode();
    }

    e.preventDefault();
    ghostEl.style.left = `${e.clientX - offsetX}px`;
    ghostEl.style.top = `${e.clientY - offsetY}px`;

    const hitEl = document.elementFromPoint(e.clientX, e.clientY);
    const targetTab = hitEl?.closest('.cat-tab[data-category-id]');
    if (!targetTab || targetTab === tabBtn || !els.categoryBar.contains(targetTab)) {
      return;
    }

    const targetRect = targetTab.getBoundingClientRect();
    const insertBefore = e.clientX < targetRect.left + targetRect.width / 2;

    if (insertBefore) {
      if (targetTab.previousElementSibling !== tabBtn) {
        els.categoryBar.insertBefore(tabBtn, targetTab);
        orderChanged = true;
      }
    } else if (targetTab.nextElementSibling !== tabBtn) {
      els.categoryBar.insertBefore(tabBtn, targetTab.nextElementSibling);
      orderChanged = true;
    }
  }

  async function onPointerFinish() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerFinish);
    window.removeEventListener('pointercancel', onPointerFinish);

    if (!state.isPointerDragging) return;

    ghostEl?.remove();
    ghostEl = null;
    tabBtn.classList.remove('is-drag-placeholder');
    document.body.classList.remove('is-sorting-bookmarks');
    state.isPointerDragging = false;

    setTimeout(() => {
      state.suppressNextClick = false;
    }, 80);

    if (orderChanged) {
      const orderedIds = Array.from(
        els.categoryBar.querySelectorAll('.cat-tab[data-category-id]')
      ).map((el) => el.dataset.categoryId);
      await reorderCategories(orderedIds);
    }
  }

  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerFinish);
  window.addEventListener('pointercancel', onPointerFinish);
}

function getFilteredBookmarks() {
  if (!state.vault) return [];
  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    return getSortedBookmarks(state.vault.bookmarks).filter((bm) =>
      bm.title.toLowerCase().includes(q) ||
      bm.url.toLowerCase().includes(q) ||
      (bm.note && bm.note.toLowerCase().includes(q))
    );
  }
  const activeCatId = state.vault.settings.activeCategoryId || state.vault.categories[0]?.id;
  if (activeCatId === SMART_VIEW_IDS.FREQUENT) {
    return getFrequentBookmarks(state.vault.bookmarks);
  }
  if (activeCatId === SMART_VIEW_IDS.RECENT) {
    return getRecentBookmarks(state.vault.bookmarks);
  }
  return getSortedBookmarks(state.vault.bookmarks, activeCatId);
}

function navigateToUrl(url, forceNewTab = false) {
  const openNew = forceNewTab || Boolean(state.vault?.settings?.openInNewTab);
  if (openNew) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    window.location.href = url;
  }
}

/**
 * 一键在后台平滑打开指定分类（或当前视图）下的所有网页，避免浏览器拦截与瞬时卡顿
 */
async function openAllBookmarksInList(bookmarks, labelName = '当前分类') {
  const list = Array.isArray(bookmarks) ? bookmarks.filter((b) => b?.url) : [];
  if (list.length === 0) {
    showToast(`「${labelName}」下暂无可打开的网页`, true);
    return;
  }

  if (list.length > 10) {
    const ok = window.confirm(
      `确定要在后台一键打开「${labelName}」中的全部 ${list.length} 个网页吗？`
    );
    if (!ok) return;
  }

  showToast(`正在后台依次打开「${labelName}」的 ${list.length} 个网页...`);
  for (let i = 0; i < list.length; i++) {
    try {
      await chrome.tabs.create({ url: list[i].url, active: false });
    } catch {
      window.open(list[i].url, '_blank', 'noopener,noreferrer');
    }
    if (i < list.length - 1) {
      await new Promise((r) => setTimeout(r, 60));
    }
  }
}

function renderBookmarkGrid() {
  if (!state.vault) return;
  const isFiltering = Boolean(state.searchQuery.trim());
  const list = getFilteredBookmarks();
  const catMap = new Map(state.vault.categories.map((c) => [c.id, c.name]));

  if (isFiltering) {
    els.filterStatusBanner.hidden = false;
    els.filterStatusText.textContent = `在全部分类中匹配「${state.searchQuery.trim()}」：共找到 ${list.length} 条收藏`;
  } else {
    els.filterStatusBanner.hidden = true;
  }

  els.bookmarkGrid.innerHTML = '';

  const usePtHdIcons = state.vault.settings.usePtHdIcons !== false;
  let ptHdMatchedInView = 0;

  for (const bm of list) {
    if (getPtHdRedrawnIconUrl(bm.url)) {
      ptHdMatchedInView++;
    }
    const card = document.createElement('a');
    card.className = 'bm-card';
    card.href = bm.url;
    if (state.vault.settings.openInNewTab) {
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
    }
    card.dataset.bookmarkId = bm.id;
    card.draggable = false;
    card.title = bm.note ? `${bm.title}\n${bm.note}` : bm.title;

    const iconWrap = document.createElement('div');
    iconWrap.className = 'bm-icon-wrap';
    const img = document.createElement('img');
    img.className = 'bm-icon-img';
    img.alt = '';
    img.draggable = false;
    attachSmartFavicon(img, bm, { usePtHdIcons });
    iconWrap.appendChild(img);

    const info = document.createElement('div');
    info.className = 'bm-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'bm-title-row';

    if (bm.pinned) {
      const pinSpan = document.createElement('span');
      pinSpan.className = 'pin-indicator';
      pinSpan.title = '已置顶';
      pinSpan.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
      titleRow.appendChild(pinSpan);
    }

    const titleEl = document.createElement('span');
    titleEl.className = 'bm-title';
    titleEl.textContent = bm.title;
    titleRow.appendChild(titleEl);

    const subEl = document.createElement('div');
    subEl.className = 'bm-subtitle';
    if (isFiltering) {
      const catLabel = catMap.get(bm.categoryId) || '';
      subEl.textContent = `${catLabel ? `[${catLabel}] ` : ''}${bm.note || extractHostIdentifier(bm.url)}`;
    } else {
      subEl.textContent = bm.note || extractHostIdentifier(bm.url);
    }

    info.append(titleRow, subEl);

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'bm-more-btn';
    moreBtn.title = '管理此收藏';
    moreBtn.setAttribute('aria-label', `管理 ${bm.title}`);
    moreBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
    moreBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = moreBtn.getBoundingClientRect();
      openBookmarkContextMenu(rect.left, rect.bottom + 4, bm);
    });

    card.append(iconWrap, info, moreBtn);

    // 右键菜单
    card.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openBookmarkContextMenu(e.clientX, e.clientY, bm);
    });

    // 防止拖拽松手瞬间误触发 <a> 链接跳转，并在正常点击时静默记录访问热度
    card.addEventListener('click', (e) => {
      if (state.suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
        state.suppressNextClick = false;
        return;
      }
      recordBookmarkVisit(bm.id).catch(() => {});
    });

    card.addEventListener('auxclick', (e) => {
      if (e.button === 1) {
        recordBookmarkVisit(bm.id).catch(() => {});
      }
    });

    // 现代 Pointer Events 实时流体拖拽排序 + 拖入顶部分类跨组移动（动态智能视图下按热度排列不启用手动排序）
    if (!isFiltering && !isSmartViewActive()) {
      card.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.target.closest('.bm-more-btn')) return;
        startBookmarkPointerDrag(e, card, bm);
      });
    }

    els.bookmarkGrid.appendChild(card);
  }

  // 非搜索态且非动态视图下在末尾放置优雅的 "+ 添加收藏" 卡片
  if (!isFiltering && !isSmartViewActive()) {
    const addCard = document.createElement('button');
    addCard.type = 'button';
    addCard.className = 'bm-add-card';
    addCard.innerHTML = `
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M12 5v14M5 12h14"/>
      </svg>
      <span>添加收藏</span>
    `;
    addCard.addEventListener('click', () => openBookmarkModal());
    els.bookmarkGrid.appendChild(addCard);
  }

  // 若当前视图包含已重绘的 PT 站点且尚未定稿，显示常驻预览/撤回确认条
  const showPtReview =
    ptHdMatchedInView > 0 &&
    usePtHdIcons &&
    !state.vault.settings.ptHdIconsConfirmed;
  if (showPtReview) {
    els.ptIconsReviewText.textContent = `已为当前页面的 ${ptHdMatchedInView} 个 PT 站点替换为高清矢量重绘图标，不满意可一键撤回原图标。`;
  }
  els.ptIconsReviewBar.hidden = !showPtReview;
}

/**
 * 基于 Pointer Events 的实时流体拖拽排序与跨分类投递控制器
 */
function startBookmarkPointerDrag(downEvent, card, bm) {
  const startX = downEvent.clientX;
  const startY = downEvent.clientY;
  const initialRect = card.getBoundingClientRect();
  const offsetX = startX - initialRect.left;
  const offsetY = startY - initialRect.top;

  let ghostEl = null;
  let hoveredCatBtn = null;
  let orderChanged = false;
  let autoScrollFrame = 0;
  let lastPointerY = startY;

  function stepAutoScroll() {
    if (!state.isPointerDragging) return;
    const edgeZone = 68;
    if (lastPointerY < edgeZone) {
      window.scrollBy(0, -10);
    } else if (lastPointerY > window.innerHeight - edgeZone) {
      window.scrollBy(0, 10);
    }
    autoScrollFrame = requestAnimationFrame(stepAutoScroll);
  }

  function enterDraggingMode() {
    state.isPointerDragging = true;
    state.suppressNextClick = true;
    document.body.classList.add('is-sorting-bookmarks');

    ghostEl = card.cloneNode(true);
    ghostEl.classList.add('bm-drag-ghost');
    ghostEl.style.width = `${initialRect.width}px`;
    ghostEl.style.height = `${initialRect.height}px`;
    ghostEl.style.left = `${initialRect.left}px`;
    ghostEl.style.top = `${initialRect.top}px`;
    document.body.appendChild(ghostEl);

    card.classList.add('is-drag-placeholder');
    autoScrollFrame = requestAnimationFrame(stepAutoScroll);
  }

  function onPointerMove(e) {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    lastPointerY = e.clientY;

    if (!state.isPointerDragging) {
      if (Math.hypot(dx, dy) < 6) return;
      enterDraggingMode();
    }

    e.preventDefault();
    ghostEl.style.left = `${e.clientX - offsetX}px`;
    ghostEl.style.top = `${e.clientY - offsetY}px`;

    const hitEl = document.elementFromPoint(e.clientX, e.clientY);

    // 1. 检测是否拖到了顶部分类胶囊上（跨分类投递高亮）
    const catBtn = hitEl?.closest('.cat-tab');
    if (hoveredCatBtn && hoveredCatBtn !== catBtn) {
      hoveredCatBtn.classList.remove('is-drop-target');
    }
    if (catBtn && catBtn.dataset.categoryId !== bm.categoryId) {
      catBtn.classList.add('is-drop-target');
      hoveredCatBtn = catBtn;
      return;
    }
    hoveredCatBtn = null;

    // 2. 检测是否悬停在其他书签卡片上（实时 DOM 让位换位）
    const targetCard = hitEl?.closest('.bm-card');
    if (!targetCard || targetCard === card || !els.bookmarkGrid.contains(targetCard)) {
      return;
    }

    const targetRect = targetCard.getBoundingClientRect();
    const insertBeforeTarget = e.clientX < targetRect.left + targetRect.width / 2;

    if (insertBeforeTarget) {
      if (targetCard.previousElementSibling !== card) {
        els.bookmarkGrid.insertBefore(card, targetCard);
        orderChanged = true;
      }
    } else if (targetCard.nextElementSibling !== card) {
      els.bookmarkGrid.insertBefore(card, targetCard.nextElementSibling);
      orderChanged = true;
    }
  }

  async function onPointerFinish() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerFinish);
    window.removeEventListener('pointercancel', onPointerFinish);
    cancelAnimationFrame(autoScrollFrame);

    if (!state.isPointerDragging) return;

    const dropCatId = hoveredCatBtn?.dataset?.categoryId || '';
    if (hoveredCatBtn) {
      hoveredCatBtn.classList.remove('is-drop-target');
      hoveredCatBtn = null;
    }

    ghostEl?.remove();
    ghostEl = null;
    card.classList.remove('is-drag-placeholder');
    document.body.classList.remove('is-sorting-bookmarks');
    state.isPointerDragging = false;

    // 延迟清除点击拦截标记，确保本次松手不会触发链接打开
    setTimeout(() => {
      state.suppressNextClick = false;
    }, 80);

    if (dropCatId && dropCatId !== bm.categoryId) {
      const targetCat = state.vault.categories.find((c) => c.id === dropCatId);
      await moveBookmarkToCategory(bm.id, dropCatId);
      if (targetCat) {
        showToast(`已将「${bm.title}」移至「${targetCat.name}」`);
      }
      return;
    }

    if (orderChanged) {
      const orderedIds = Array.from(
        els.bookmarkGrid.querySelectorAll('.bm-card[data-bookmark-id]')
      ).map((el) => el.dataset.bookmarkId);
      await reorderCategoryBookmarks(bm.categoryId, orderedIds, bm.id);
    }
  }

  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerFinish);
  window.addEventListener('pointercancel', onPointerFinish);
}

/* ==================== 聚合搜索与瞬时下拉建议面板 ==================== */

function renderEngineDropdown() {
  const currentId = state.vault?.settings?.searchEngine || 'bing';
  els.engineDropdown.innerHTML = '';

  for (const engId of ENGINE_ORDER) {
    const eng = SEARCH_ENGINES[engId];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `engine-option${engId === currentId ? ' is-selected' : ''}`;
    btn.innerHTML = `${eng.iconSvg}<span>${eng.name}</span>`;
    btn.addEventListener('click', async () => {
      els.engineDropdown.hidden = true;
      await updateSettings({ searchEngine: engId });
      els.searchInput.focus();
    });
    els.engineDropdown.appendChild(btn);
  }
}

function isLikelyDirectUrl(input) {
  const s = input.trim();
  if (/^https?:\/\//i.test(s)) return true;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(s)) return true;
  return /^[a-z0-9-]+(\.[a-z]{2,})+(\/.*)?$/i.test(s) && !s.includes(' ');
}

function buildAndRenderSuggestions() {
  const q = state.searchQuery.trim();
  els.clearSearchBtn.hidden = !q;
  els.shortcutHint.hidden = Boolean(q);

  if (!q) {
    state.suggestItems = [];
    els.searchSuggestPanel.hidden = true;
    return;
  }

  const engine = SEARCH_ENGINES[state.vault?.settings?.searchEngine] || SEARCH_ENGINES.bing;
  const catMap = new Map(state.vault.categories.map((c) => [c.id, c.name]));
  const matchedBookmarks = getFilteredBookmarks().slice(0, 6);

  const items = [];
  if (isLikelyDirectUrl(q)) {
    const directUrl = sanitizeUrl(q);
    items.push({
      type: 'direct-url',
      title: `直接打开网址：${directUrl}`,
      subtitle: '按回车立即前往该网页',
      url: directUrl
    });
  }

  items.push({
    type: 'web-search',
    title: `使用 ${engine.name} 搜索 “${q}”`,
    subtitle: engine.name,
    url: engine.urlTemplate.replace('{q}', encodeURIComponent(q))
  });

  for (const bm of matchedBookmarks) {
    items.push({
      type: 'bookmark',
      title: bm.title,
      subtitle: bm.note ? `${bm.note} · ${bm.url}` : bm.url,
      badge: catMap.get(bm.categoryId) || '已收藏',
      url: bm.url,
      bookmark: bm
    });
  }

  state.suggestItems = items;
  if (state.activeSuggestIndex >= items.length) {
    state.activeSuggestIndex = 0;
  }

  els.searchSuggestPanel.innerHTML = '';
  items.forEach((item, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `suggest-item${index === state.activeSuggestIndex ? ' is-active' : ''}`;

    if (item.type === 'bookmark') {
      const iconImg = document.createElement('img');
      iconImg.className = 'suggest-icon';
      iconImg.alt = '';
      attachSmartFavicon(iconImg, item.bookmark);
      btn.appendChild(iconImg);
    } else {
      const glyph = document.createElement('span');
      glyph.className = 'suggest-search-glyph';
      glyph.innerHTML = item.type === 'direct-url'
        ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17L17 7M7 7h10v10"/></svg>'
        : engine.iconSvg;
      btn.appendChild(glyph);
    }

    const mainDiv = document.createElement('div');
    mainDiv.className = 'suggest-main';
    const titleDiv = document.createElement('div');
    titleDiv.className = 'suggest-title';
    titleDiv.textContent = item.title;
    const subDiv = document.createElement('div');
    subDiv.className = 'suggest-sub';
    subDiv.textContent = item.subtitle;
    mainDiv.append(titleDiv, subDiv);
    btn.appendChild(mainDiv);

    if (item.badge) {
      const badgeSpan = document.createElement('span');
      badgeSpan.className = 'suggest-badge';
      badgeSpan.textContent = item.badge;
      btn.appendChild(badgeSpan);
    }

    btn.addEventListener('mouseenter', () => {
      state.activeSuggestIndex = index;
      updateActiveSuggestionHighlight();
    });
    btn.addEventListener('click', () => {
      if (item.bookmark?.id) {
        recordBookmarkVisit(item.bookmark.id).catch(() => {});
      }
      navigateToUrl(item.url);
    });

    els.searchSuggestPanel.appendChild(btn);
  });

  els.searchSuggestPanel.hidden = false;
}

function updateActiveSuggestionHighlight() {
  const buttons = els.searchSuggestPanel.querySelectorAll('.suggest-item');
  buttons.forEach((btn, idx) => {
    btn.classList.toggle('is-active', idx === state.activeSuggestIndex);
  });
}

function clearSearchFilter() {
  state.searchQuery = '';
  state.suggestItems = [];
  state.activeSuggestIndex = 0;
  els.searchInput.value = '';
  els.clearSearchBtn.hidden = true;
  els.shortcutHint.hidden = false;
  els.searchSuggestPanel.hidden = true;
  renderCategoriesBar();
  renderBookmarkGrid();
}

/* ==================== 自定义毛玻璃右键菜单 ==================== */

function closeContextMenu() {
  els.contextMenu.hidden = true;
  els.contextMenu.innerHTML = '';
}

function showContextMenuAt(x, y, entries) {
  els.contextMenu.innerHTML = '';
  for (const entry of entries) {
    if (entry.divider) {
      const div = document.createElement('div');
      div.className = 'ctx-divider';
      els.contextMenu.appendChild(div);
      continue;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ctx-item${entry.danger ? ' is-danger' : ''}`;
    btn.textContent = entry.label;
    btn.addEventListener('click', () => {
      closeContextMenu();
      entry.onClick();
    });
    els.contextMenu.appendChild(btn);
  }

  els.contextMenu.hidden = false;
  const menuRect = els.contextMenu.getBoundingClientRect();
  const safeLeft = Math.min(x, window.innerWidth - menuRect.width - 10);
  const safeTop = Math.min(y, window.innerHeight - menuRect.height - 10);
  els.contextMenu.style.left = `${Math.max(8, safeLeft)}px`;
  els.contextMenu.style.top = `${Math.max(8, safeTop)}px`;
}

function openBookmarkContextMenu(x, y, bm) {
  const items = [
    {
      label: '在新标签页打开',
      onClick: () => window.open(bm.url, '_blank', 'noopener,noreferrer')
    },
    {
      label: bm.pinned ? '取消置顶' : '置顶到最前排',
      onClick: async () => {
        await toggleBookmarkPin(bm.id);
        showToast(bm.pinned ? '已取消置顶' : '已置顶该收藏');
      }
    },
    {
      label: '换一款无文字艺术图标',
      onClick: async () => {
        const nextSeed = ((Number(bm.iconSeed) || 0) + 1) % 64;
        await upsertBookmark({
          ...bm,
          useArtIcon: true,
          iconSeed: nextSeed
        });
        showToast(`已切换艺术图形样式 #${nextSeed + 1}`);
      }
    },
    {
      label: '编辑收藏信息...',
      onClick: () => openBookmarkModal(bm)
    },
    {
      label: '复制网页链接',
      onClick: async () => {
        await navigator.clipboard.writeText(bm.url);
        showToast('链接已复制到剪贴板');
      }
    },
    { divider: true },
    {
      label: '删除收藏',
      danger: true,
      onClick: async () => {
        await deleteBookmark(bm.id);
        showToast(`已删除「${bm.title}」`);
      }
    }
  ];
  showContextMenuAt(x, y, items);
}

function openCategoryContextMenu(x, y, cat) {
  const cats = state.vault.categories;
  const idx = cats.findIndex((c) => c.id === cat.id);
  const catBookmarks = getSortedBookmarks(state.vault.bookmarks, cat.id);
  const items = [
    {
      label: `一键打开全部网页 (${catBookmarks.length} 个)`,
      onClick: () => openAllBookmarksInList(catBookmarks, cat.name)
    },
    { divider: true },
    {
      label: '编辑分类与自动吸纳规则...',
      onClick: () => openCategoryModal(cat)
    },
    {
      label: '智能拆分整理此分类...',
      onClick: () => openAutoClassifyWizard('current', cat.id)
    }
  ];

  if (idx > 0) {
    items.push({
      label: '向前移动位置',
      onClick: async () => {
        const ids = cats.map((c) => c.id);
        [ids[idx - 1], ids[idx]] = [ids[idx], ids[idx - 1]];
        await reorderCategories(ids);
      }
    });
  }
  if (idx < cats.length - 1) {
    items.push({
      label: '向后移动位置',
      onClick: async () => {
        const ids = cats.map((c) => c.id);
        [ids[idx + 1], ids[idx]] = [ids[idx], ids[idx + 1]];
        await reorderCategories(ids);
      }
    });
  }

  if (cats.length > 1) {
    items.push(
      { divider: true },
      {
        label: '删除分类 (保留书签)',
        danger: true,
        onClick: async () => {
          try {
            await deleteCategory(cat.id, { deleteBookmarks: false });
            showToast(`已移除分类「${cat.name}」，原书签已归入首分类`);
          } catch (err) {
            showToast(err.message, true);
          }
        }
      }
    );
  }
  showContextMenuAt(x, y, items);
}

/* ==================== 模态框 1：新建 / 编辑书签 ==================== */

async function refreshBmModalIconPreview() {
  const rawUrl = sanitizeUrl(els.bmUrlField.value) || 'https://auratab.local';
  const { useArtIcon, iconSeed } = state.editingBookmark;

  if (useArtIcon) {
    els.bmDialogIconImg.src = generateArtIconDataUrl(rawUrl, iconSeed);
    els.bmDialogIconImg.dataset.darkIcon = 'false';
    els.bmDialogIconHint.textContent = `当前使用专属无文字艺术图标 (样式 #${iconSeed + 1})`;
    els.bmRestoreFavBtn.hidden = false;
    return;
  }

  els.bmRestoreFavBtn.hidden = true;
  const { src, isGenerated, isDarkIcon } = await resolveBestIconSrc(rawUrl, {
    useArtIcon: false,
    iconSeed
  });
  els.bmDialogIconImg.src = src;
  els.bmDialogIconImg.dataset.darkIcon = isDarkIcon ? 'true' : 'false';
  els.bmDialogIconHint.textContent = isGenerated
    ? '该网页无有效图标 · 已自动合成专属几何图形'
    : '已自动获取网站高清真实图标';
}

function openBookmarkModal(bookmark = null) {
  els.bmCategorySelect.innerHTML = '';
  for (const cat of state.vault.categories) {
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = cat.name;
    els.bmCategorySelect.appendChild(opt);
  }

  if (bookmark) {
    state.editingBookmark = {
      id: bookmark.id,
      useArtIcon: Boolean(bookmark.useArtIcon),
      iconSeed: Number(bookmark.iconSeed) || 0,
      userChangedCategory: true
    };
    els.bmDialogTitle.textContent = '编辑收藏';
    els.bmTitleField.value = bookmark.title;
    els.bmUrlField.value = bookmark.url;
    els.bmCategorySelect.value = bookmark.categoryId;
    els.bmNoteField.value = bookmark.note || '';
    els.bmPinnedField.checked = Boolean(bookmark.pinned);
    els.bmSmartMatchBadge.hidden = true;
    els.bmDeleteInModalBtn.hidden = false;
  } else {
    const activeCatId = state.vault.settings.activeCategoryId;
    const defaultRealCatId = state.vault.categories.some((c) => c.id === activeCatId)
      ? activeCatId
      : state.vault.categories[0]?.id;

    state.editingBookmark = {
      id: '',
      useArtIcon: false,
      iconSeed: 0,
      userChangedCategory: false
    };
    els.bmDialogTitle.textContent = '添加新收藏';
    els.bmTitleField.value = '';
    els.bmUrlField.value = '';
    els.bmCategorySelect.value = defaultRealCatId;
    els.bmNoteField.value = '';
    els.bmPinnedField.checked = false;
    els.bmSmartMatchBadge.hidden = true;
    els.bmDeleteInModalBtn.hidden = true;
  }

  refreshBmModalIconPreview();
  els.bookmarkDialog.showModal();
}

function updateBmModalSmartRecommendation() {
  if (
    state.editingBookmark.id ||
    state.editingBookmark.userChangedCategory ||
    !state.vault?.settings?.autoClassifyOnSave
  ) {
    return;
  }
  const url = els.bmUrlField.value.trim();
  const title = els.bmTitleField.value.trim();
  if (!url) {
    els.bmSmartMatchBadge.hidden = true;
    return;
  }
  const rec = recommendCategoryForBookmark(state.vault, { url, title });
  if (rec && rec.isSmart) {
    els.bmCategorySelect.value = rec.categoryId;
    els.bmSmartMatchBadge.textContent = `智能推荐 · ${rec.reason}`;
    els.bmSmartMatchBadge.hidden = false;
  } else {
    els.bmSmartMatchBadge.hidden = true;
  }
}

/* ==================== 模态框 2：新建 / 编辑分类（含磁铁规则） ==================== */

function renderCatIconPicker() {
  els.catIconPicker.innerHTML = '';
  for (const [iconKey, svgMarkup] of Object.entries(CATEGORY_ICONS)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-icon-option${state.editingCategory.icon === iconKey ? ' is-selected' : ''}`;
    btn.innerHTML = svgMarkup;
    btn.addEventListener('click', () => {
      state.editingCategory.icon = iconKey;
      renderCatIconPicker();
    });
    els.catIconPicker.appendChild(btn);
  }
}

function renderCatRuleTopicsPicker() {
  els.catRuleTopicsPicker.innerHTML = '';
  const selectedSet = new Set(state.editingCategory.topics || []);

  for (const [topicId, def] of Object.entries(BUILTIN_TOPICS)) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `topic-tag-chip${selectedSet.has(topicId) ? ' is-selected' : ''}`;
    chip.textContent = def.label;
    chip.addEventListener('click', () => {
      if (selectedSet.has(topicId)) {
        state.editingCategory.topics = state.editingCategory.topics.filter((t) => t !== topicId);
      } else {
        state.editingCategory.topics = [...state.editingCategory.topics, topicId];
      }
      renderCatRuleTopicsPicker();
    });
    els.catRuleTopicsPicker.appendChild(chip);
  }
}

function openCategoryModal(category = null) {
  if (category) {
    state.editingCategory = {
      id: category.id,
      icon: category.icon || 'folder',
      topics: [...(category.rules?.topics || [])]
    };
    els.catDialogTitle.textContent = '编辑分类与自动吸纳规则';
    els.catNameField.value = category.name;
    els.catRuleDomainsInput.value = (category.rules?.domains || []).join(', ');
    els.catRuleKeywordsInput.value = (category.rules?.keywords || []).join(', ');
    els.catDeleteInModalBtn.hidden = state.vault.categories.length <= 1;
  } else {
    state.editingCategory = { id: '', icon: 'sparkles', topics: [] };
    els.catDialogTitle.textContent = '新建收藏分类';
    els.catNameField.value = '';
    els.catRuleDomainsInput.value = '';
    els.catRuleKeywordsInput.value = '';
    els.catDeleteInModalBtn.hidden = true;
  }
  renderCatIconPicker();
  renderCatRuleTopicsPicker();
  els.categoryDialog.showModal();
}

/* ==================== 模态框 6：多维度智能自动分类沙盘向导 ==================== */

async function refreshUndoSnapshotBanner() {
  const info = await getClassifyUndoSnapshotInfo();
  if (!info) {
    els.undoClassifyBanner.hidden = true;
    els.classifyReviewBar.hidden = true;
    return;
  }
  els.undoClassifyBannerText.textContent = `已有上次整理前备份（${formatRelativeTime(info.savedAt)} · ${info.categoryCount} 个分类 / ${info.bookmarkCount} 条书签）`;
  els.undoClassifyBanner.hidden = false;

  els.classifyReviewText.textContent = `正在预览智能分类效果（已备份整理前的 ${info.categoryCount} 个分类 / ${info.bookmarkCount} 条书签），不满意可随时一键撤回。`;
  els.classifyReviewBar.hidden = false;
}

function updateClassifySummaryFooter() {
  const checkedRows = els.classifyPreviewList.querySelectorAll('input.preview-bm-check:checked');
  const count = checkedRows.length;
  els.applyClassifyPlanBtn.disabled = count === 0;
  els.applyClassifyPlanBtn.textContent = count > 0
    ? `确认应用智能分类 (${count} 条变更)`
    : '暂无待移动的书签';
}

function rebuildClassifySandboxPreview() {
  if (!state.vault) return;
  const activeCatId = state.vault.settings.activeCategoryId;
  const realCurrentCatId = state.vault.categories.some((c) => c.id === activeCatId)
    ? activeCatId
    : state.vault.categories[0]?.id;

  const dimension = state.classifyWizard.dimension;
  const scope = state.classifyWizard.scope;

  els.splitLanHostOptionWrap.hidden = dimension !== 'network';

  const plan = generateAutoClassifyPlan(state.vault, {
    dimension,
    scope,
    currentCategoryId: realCurrentCatId,
    skipPinned: els.classifySkipPinned.checked,
    splitLanByHost: els.classifySplitLanByHost.checked
  });

  state.classifyWizard.plan = plan;

  const currentCatName =
    state.vault.categories.find((c) => c.id === realCurrentCatId)?.name || '当前分类';
  els.classifySummaryText.textContent =
    scope === 'current'
      ? `扫描「${currentCatName}」共 ${plan.totalCandidates} 条书签，预计归整 ${plan.totalMoving} 条至 ${plan.groups.length} 个分类`
      : `全局扫描 ${plan.totalCandidates} 条书签，预计归整 ${plan.totalMoving} 条至 ${plan.groups.length} 个分类`;

  els.classifyPreviewList.innerHTML = '';

  if (plan.groups.length === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'dialog-desc';
    emptyMsg.style.padding = '18px';
    emptyMsg.textContent = '当前范围内没有需要整理的书签（若全部被置顶锁定，可取消勾选“锁定已置顶”）。';
    els.classifyPreviewList.appendChild(emptyMsg);
    updateClassifySummaryFooter();
    return;
  }

  for (const grp of plan.groups) {
    const card = document.createElement('div');
    card.className = 'preview-group-card';

    const header = document.createElement('div');
    header.className = 'preview-group-header';

    const leftTitle = document.createElement('span');
    leftTitle.className = 'preview-group-title-left';
    leftTitle.innerHTML = `${CATEGORY_ICONS[grp.icon] || CATEGORY_ICONS.folder}<span></span>`;
    leftTitle.querySelector('span').textContent = grp.name;

    const tagBadge = document.createElement('span');
    tagBadge.className = grp.isNewCategory ? 'group-tag-new' : 'group-tag-exist';
    tagBadge.textContent = grp.isNewCategory ? '+ 新建分类' : '并入已有分类';
    leftTitle.appendChild(tagBadge);

    const rightCount = document.createElement('span');
    rightCount.className = 'folder-count-pill';
    rightCount.textContent = `${grp.items.length} 条`;

    header.append(leftTitle, rightCount);
    card.appendChild(header);

    const rowsWrap = document.createElement('div');
    rowsWrap.className = 'preview-items-rows';

    for (const item of grp.items) {
      const bm = item.bookmark;
      const row = document.createElement('div');
      row.className = 'preview-bm-row';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'preview-bm-check';
      cb.checked = item.willMove;
      cb.dataset.bookmarkId = bm.id;

      const iconImg = document.createElement('img');
      iconImg.className = 'preview-bm-icon';
      iconImg.alt = '';
      attachSmartFavicon(iconImg, bm);

      const titleSpan = document.createElement('span');
      titleSpan.className = 'preview-bm-title';
      titleSpan.textContent = bm.title;
      titleSpan.title = `${bm.title}\n${bm.url}`;

      const reasonSpan = document.createElement('span');
      reasonSpan.className = 'preview-reason-pill';
      reasonSpan.textContent = item.reason || (item.willMove ? '智能归类' : '已在目标分类');

      const targetSelect = document.createElement('select');
      targetSelect.className = 'preview-target-select';
      targetSelect.dataset.bookmarkId = bm.id;

      for (const optDef of plan.targetOptions) {
        const opt = document.createElement('option');
        opt.value = optDef.key;
        opt.textContent = optDef.isNewCategory ? `${optDef.name} (新)` : optDef.name;
        if (optDef.key === grp.key) opt.selected = true;
        targetSelect.appendChild(opt);
      }

      targetSelect.addEventListener('change', () => {
        cb.checked = true;
        updateClassifySummaryFooter();
      });

      cb.addEventListener('change', updateClassifySummaryFooter);

      row.append(cb, iconImg, titleSpan, reasonSpan, targetSelect);
      rowsWrap.appendChild(row);
    }

    card.appendChild(rowsWrap);
    els.classifyPreviewList.appendChild(card);
  }

  updateClassifySummaryFooter();
}

async function openAutoClassifyWizard(preferredScope = '', targetCatId = '') {
  if (targetCatId && state.vault.categories.some((c) => c.id === targetCatId)) {
    state.vault.settings.activeCategoryId = targetCatId;
    renderCategoriesBar();
    renderBookmarkGrid();
  }

  if (preferredScope === 'current' || preferredScope === 'all') {
    state.classifyWizard.scope = preferredScope;
  } else if (isSmartViewActive()) {
    state.classifyWizard.scope = 'all';
  }

  els.classifyDimensionCards.querySelectorAll('.dim-card').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.dimension === state.classifyWizard.dimension);
  });

  els.classifyScopeControl.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.scope === state.classifyWizard.scope);
  });

  await refreshUndoSnapshotBanner();
  rebuildClassifySandboxPreview();
  els.classifyDialog.showModal();
}

async function handleUndoLastClassification() {
  try {
    const restored = await undoLastAutoClassify();
    state.vault = restored;
    applyAppearance();
    renderCategoriesBar();
    renderBookmarkGrid();
    await refreshUndoSnapshotBanner();
    showToast('已无损回滚至智能分类前的原始状态');
  } catch (err) {
    showToast(err.message || '撤销失败', true);
  }
}

/* ==================== 模态框 3：GitHub 账号同步逻辑 ==================== */

async function triggerSyncWithFeedback(mode = 'auto', silentIfUpToDate = false) {
  if (state.isSyncing) return;
  state.isSyncing = true;
  renderSyncUI();

  try {
    let result;
    const bgRes = await chrome.runtime.sendMessage({ type: 'TRIGGER_SYNC_NOW', mode }).catch(() => null);
    if (bgRes && bgRes.ok) {
      result = bgRes.result;
    } else if (bgRes && !bgRes.ok) {
      throw new Error(bgRes.error);
    } else {
      result = await performSync({ mode });
    }

    state.vault = await getVault();
    state.syncMeta = await getSyncMeta();
    applyAppearance();
    renderCategoriesBar();
    renderBookmarkGrid();

    if (!(silentIfUpToDate && result?.status === 'up-to-date') && result?.message) {
      showToast(result.message);
    }
  } catch (err) {
    state.syncMeta = await getSyncMeta();
    showToast(err?.message || '同步失败', true);
  } finally {
    state.isSyncing = false;
    renderSyncUI();
  }
}

/* ==================== 模态框 4：按需授权导入 Chrome 原生书签 ==================== */

function collectBookmarkFolders(nodes, parentPath = '') {
  const result = [];
  for (const node of nodes) {
    if (!node.children) continue;
    const currentTitle = node.title?.trim() || '';
    const pathLabel = parentPath && currentTitle
      ? `${parentPath} / ${currentTitle}`
      : (currentTitle || parentPath);

    const directLinks = node.children.filter(
      (child) => child.url && /^https?:\/\//i.test(child.url)
    );
    if (directLinks.length > 0) {
      result.push({
        id: node.id,
        name: currentTitle || '浏览器书签',
        pathLabel: pathLabel || '书签栏',
        bookmarks: directLinks.map((l) => ({ title: l.title || l.url, url: l.url }))
      });
    }

    const childFolders = collectBookmarkFolders(node.children, pathLabel);
    result.push(...childFolders);
  }
  return result;
}

function collectFlatNativeBookmarks(nodes, parentPath = '') {
  const flat = [];
  for (const node of nodes) {
    if (node.url && /^https?:\/\//i.test(node.url)) {
      flat.push({
        title: (node.title || node.url).trim(),
        url: node.url.trim(),
        folderPath: parentPath || '书签栏'
      });
    } else if (node.children) {
      const title = node.title?.trim() || '';
      const nextPath = parentPath && title ? `${parentPath} / ${title}` : (title || parentPath);
      flat.push(...collectFlatNativeBookmarks(node.children, nextPath));
    }
  }
  return flat;
}

function updateSmartImportButtonState() {
  if (state.smartImportState.mode === 'folder') {
    els.confirmImportNativeBtn.disabled = false;
    els.confirmImportNativeBtn.textContent = '导入选中文件夹';
    return;
  }
  const checkedCount = els.smartImportResultList.querySelectorAll('input.smart-import-cb:checked').length;
  const catName = els.smartImportTargetCatInput.value.trim() || 'PT 站点';
  els.confirmImportNativeBtn.disabled = checkedCount === 0;
  els.confirmImportNativeBtn.textContent = checkedCount > 0
    ? `一键导入 ${checkedCount} 个书签到「${catName}」`
    : '请勾选要导入的书签';
}

function renderSmartImportResults() {
  const preset = state.smartImportState.preset;
  const customKeyword = els.smartImportKeywordInput.value.trim();
  const matched = scanNativeBookmarksByFilter(state.nativeAllBookmarks, {
    preset,
    customKeyword
  });
  state.smartImportState.matchedItems = matched;

  const label = customKeyword
    ? `关键词「${customKeyword}」`
    : (BUILTIN_TOPICS[preset]?.label || preset);
  els.smartImportSummaryText.textContent =
    `从浏览器共 ${state.nativeAllBookmarks.length} 个书签中，通过 ${label} 识别出 ${matched.length} 个匹配网站：`;

  els.smartImportResultList.innerHTML = '';
  if (matched.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'dialog-desc';
    empty.style.padding = '16px';
    empty.textContent = '未在浏览器原生书签中匹配到符合条件的网站，您可尝试输入自定义筛选词（如网站关键词或域名片段）。';
    els.smartImportResultList.appendChild(empty);
    updateSmartImportButtonState();
    return;
  }

  matched.forEach((item, idx) => {
    const row = document.createElement('label');
    row.className = 'preview-bm-row';
    row.style.cursor = 'pointer';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'smart-import-cb';
    cb.checked = true;
    cb.dataset.matchIndex = String(idx);
    cb.addEventListener('change', updateSmartImportButtonState);

    const iconImg = document.createElement('img');
    iconImg.className = 'preview-bm-icon';
    iconImg.alt = '';
    attachSmartFavicon(iconImg, item);

    const titleSpan = document.createElement('span');
    titleSpan.className = 'preview-bm-title';
    titleSpan.textContent = item.title;
    titleSpan.title = `${item.title}\n${item.url}`;

    const reasonSpan = document.createElement('span');
    reasonSpan.className = 'preview-reason-pill';
    reasonSpan.textContent = item.reason;

    row.append(cb, iconImg, titleSpan, reasonSpan);
    els.smartImportResultList.appendChild(row);
  });

  updateSmartImportButtonState();
}

function renderNativeFolderCandidates(selectAll = true) {
  els.nativeFoldersList.innerHTML = '';
  if (state.nativeFolderCandidates.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'dialog-desc';
    empty.style.padding = '16px';
    empty.textContent = '未在浏览器原生书签中发现可导入的网页链接。';
    els.nativeFoldersList.appendChild(empty);
    return;
  }

  state.nativeFolderCandidates.forEach((folder, idx) => {
    const label = document.createElement('label');
    label.className = 'folder-check-item';

    const left = document.createElement('span');
    left.className = 'folder-check-left';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = selectAll;
    cb.dataset.folderIndex = String(idx);
    const nameSpan = document.createElement('span');
    nameSpan.textContent = folder.pathLabel;
    left.append(cb, nameSpan);

    const pill = document.createElement('span');
    pill.className = 'folder-count-pill';
    pill.textContent = `${folder.bookmarks.length} 个网页`;

    label.append(left, pill);
    els.nativeFoldersList.appendChild(label);
  });
}

/* ==================== 模态框 5：外观设置与备份面板 ==================== */

function renderSettingsModalContent() {
  if (!state.vault) return;
  const { settings } = state.vault;

  els.wallpaperGallery.innerHTML = '';
  for (const wp of WALLPAPER_THEMES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `wallpaper-swatch${settings.wallpaper === wp.id ? ' is-active' : ''}`;

    const preview = document.createElement('span');
    preview.className = 'swatch-preview';
    preview.style.background = wp.preview;

    const name = document.createElement('span');
    name.textContent = wp.name;

    btn.append(preview, name);
    btn.addEventListener('click', async () => {
      await updateSettings({ wallpaper: wp.id });
      renderSettingsModalContent();
    });
    els.wallpaperGallery.appendChild(btn);
  }

  els.colorModeControl.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.mode === settings.colorMode);
  });

  els.densityControl.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.density === settings.cardDensity);
  });

  els.widthControl.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.width === (settings.layoutWidth || 'wide'));
  });

  els.columnsControl.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.cols === String(settings.gridColumns || 'auto'));
  });

  els.cardSizeControl.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.size === (settings.cardSize || 'comfortable'));
  });

  els.settingShowClock.checked = Boolean(settings.showClock);
  els.clockStyleControl.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.clockStyle === (settings.clockStyle || 'aurora'));
  });
  els.settingShowSeconds.checked = settings.showSeconds !== false;
  els.settingOpenInNewTab.checked = Boolean(settings.openInNewTab);
  els.settingUsePtHdIcons.checked = settings.usePtHdIcons !== false;
  els.settingAutoClassifyOnSave.checked = settings.autoClassifyOnSave !== false;
  els.settingShowFrequentView.checked = settings.showFrequentView !== false;
  els.settingShowRecentView.checked = Boolean(settings.showRecentView);
}

/* ==================== 全局事件监听器绑定 ==================== */

function setupDialogLightDismissFallback() {
  // 对尚不支持 <dialog closedby="any"> 的旧内核提供点击外部区域关闭的渐进增强兼容
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let downOutside = false;
      dlg.addEventListener('pointerdown', (e) => {
        downOutside = isOutside(e, dlg);
      });
      dlg.addEventListener('pointerup', (e) => {
        if (downOutside && isOutside(e, dlg)) dlg.close();
      });
    });
  }

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = document.getElementById(btn.dataset.closeDialog);
      dlg?.close();
    });
  });
}

function bindEvents() {
  setupDialogLightDismissFallback();

  systemDarkMedia.addEventListener('change', () => {
    if (state.vault?.settings?.colorMode === 'auto') {
      applyAppearance();
    }
  });

  // 顶部工具栏按钮
  els.topAddBookmarkBtn.addEventListener('click', () => openBookmarkModal());
  els.openAutoClassifyBtn.addEventListener('click', () => openAutoClassifyWizard());

  els.globalToastActionBtn.addEventListener('click', () => {
    const fn = currentToastActionHandler;
    els.globalToast.hidden = true;
    currentToastActionHandler = null;
    if (fn) fn();
  });

  // 严格遵循 MV3 用户手势规则：在点击事件同步帧第一时间调用 chrome.permissions.request（前无 await）
  els.openImportBtn.addEventListener('click', () => {
    chrome.permissions.request({ permissions: ['bookmarks'] }, async (granted) => {
      if (chrome.runtime.lastError || !granted) {
        showToast('需要授予书签读取权限才能导入浏览器书签', true);
        return;
      }
      const tree = await chrome.bookmarks.getTree();
      state.nativeFolderCandidates = collectBookmarkFolders(tree);
      state.nativeAllBookmarks = collectFlatNativeBookmarks(tree);
      state.smartImportState.mode = 'smart';
      state.smartImportState.preset = 'pt';
      els.importTabSmart.classList.add('is-active');
      els.importTabFolder.classList.remove('is-active');
      els.importSmartPanel.hidden = false;
      els.importFolderPanel.hidden = true;
      els.smartImportKeywordInput.value = '';
      els.smartImportTargetCatInput.value = 'PT 站点';
      els.smartImportPresetChips.querySelectorAll('.topic-tag-chip').forEach((c) => {
        c.classList.toggle('is-selected', c.dataset.preset === 'pt');
      });
      renderNativeFolderCandidates(true);
      renderSmartImportResults();
      els.importDialog.showModal();
    });
  });

  els.openSyncBtn.addEventListener('click', () => {
    renderSyncUI();
    els.syncDialog.showModal();
  });

  els.quickSyncNowBtn.addEventListener('click', () => {
    triggerSyncWithFeedback('auto', false);
  });

  els.layoutModeSwitch.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-density]');
    if (!btn) return;
    const next = btn.dataset.density;
    if (state.vault.settings.cardDensity === next) return;
    state.vault.settings.cardDensity = next;
    runWithViewTransition(() => {
      applyAppearance();
    });
    await updateSettings({ cardDensity: next });
    showToast(next === 'compact' ? '已切换为方案 B：悬浮大图标阵列' : '已切换为方案 A：通透宽幅信息卡片');
  });

  els.toggleThemeBtn.addEventListener('click', async () => {
    const current = resolveEffectiveColorMode(state.vault.settings.colorMode);
    const next = current === 'dark' ? 'light' : 'dark';
    await updateSettings({ colorMode: next });
  });

  els.openSettingsBtn.addEventListener('click', () => {
    renderSettingsModalContent();
    els.settingsDialog.showModal();
  });

  // 搜索栏交互
  els.engineSwitchBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    renderEngineDropdown();
    els.engineDropdown.hidden = !els.engineDropdown.hidden;
    els.searchSuggestPanel.hidden = true;
  });

  els.searchInput.addEventListener('input', () => {
    state.searchQuery = els.searchInput.value;
    state.activeSuggestIndex = 0;
    els.engineDropdown.hidden = true;
    buildAndRenderSuggestions();
    renderCategoriesBar();
    renderBookmarkGrid();
  });

  els.searchInput.addEventListener('focus', () => {
    if (state.searchQuery.trim()) {
      buildAndRenderSuggestions();
    }
  });

  els.searchInput.addEventListener('keydown', async (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const cur = state.vault.settings.searchEngine || 'bing';
      const nextIdx = (ENGINE_ORDER.indexOf(cur) + 1) % ENGINE_ORDER.length;
      await updateSettings({ searchEngine: ENGINE_ORDER[nextIdx] }, { markDirty: false });
      if (state.searchQuery.trim()) {
        buildAndRenderSuggestions();
      }
      return;
    }

    if (e.key === 'Escape') {
      if (state.searchQuery) {
        e.preventDefault();
        clearSearchFilter();
      } else {
        els.searchInput.blur();
      }
      return;
    }

    if (state.suggestItems.length > 0 && !els.searchSuggestPanel.hidden) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.activeSuggestIndex = (state.activeSuggestIndex + 1) % state.suggestItems.length;
        updateActiveSuggestionHighlight();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.activeSuggestIndex =
          (state.activeSuggestIndex - 1 + state.suggestItems.length) % state.suggestItems.length;
        updateActiveSuggestionHighlight();
      }
    }
  });

  els.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = state.searchQuery.trim();
    if (!q) return;

    const chosen = state.suggestItems[state.activeSuggestIndex];
    if (chosen?.url) {
      navigateToUrl(chosen.url);
      return;
    }
    const engine = SEARCH_ENGINES[state.vault.settings.searchEngine] || SEARCH_ENGINES.bing;
    navigateToUrl(engine.urlTemplate.replace('{q}', encodeURIComponent(q)));
  });

  els.clearSearchBtn.addEventListener('click', () => {
    clearSearchFilter();
    els.searchInput.focus();
  });

  els.exitFilterBtn.addEventListener('click', () => {
    clearSearchFilter();
  });

  // 分类滚轮快速切换 & 新建分类
  els.categoryBar.addEventListener('wheel', (e) => {
    if (!state.vault || state.vault.categories.length <= 1 || state.searchQuery) return;
    e.preventDefault();
    const cats = state.vault.categories;
    const curIdx = Math.max(0, cats.findIndex((c) => c.id === state.vault.settings.activeCategoryId));
    const delta = e.deltaY > 0 || e.deltaX > 0 ? 1 : -1;
    const nextIdx = (curIdx + delta + cats.length) % cats.length;
    const nextCat = cats[nextIdx];
    state.vault.settings.activeCategoryId = nextCat.id;
    runWithViewTransition(() => {
      renderCategoriesBar();
      renderBookmarkGrid();
    });
    updateSettings({ activeCategoryId: nextCat.id }, { markDirty: false });
  }, { passive: false });

  els.openAllInCategoryBtn.addEventListener('click', () => {
    const list = getFilteredBookmarks();
    const activeId = state.vault?.settings?.activeCategoryId;
    let labelName = '当前视图';
    if (state.searchQuery.trim()) {
      labelName = `搜索「${state.searchQuery.trim()}」`;
    } else if (activeId === SMART_VIEW_IDS.FREQUENT) {
      labelName = '常用';
    } else if (activeId === SMART_VIEW_IDS.RECENT) {
      labelName = '最近';
    } else {
      labelName = state.vault?.categories.find((c) => c.id === activeId)?.name || '当前分类';
    }
    openAllBookmarksInList(list, labelName);
  });

  els.addCategoryBtn.addEventListener('click', () => openCategoryModal());

  // 全局键盘快捷键 (Ctrl/Cmd + K 或 / 聚焦搜索，Esc 收起悬浮月历)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.calendarPopover.hidden) {
      toggleCalendarPopover(false);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
      return;
    }
    const tag = document.activeElement?.tagName;
    const inEditable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (!inEditable && !document.querySelector('dialog[open]') && e.key === '/') {
      e.preventDefault();
      els.searchInput.focus();
    }
  });

  // 点击外部收起下拉面板、悬浮月历与右键菜单
  document.addEventListener('click', (e) => {
    closeContextMenu();
    if (!els.searchWrapper.contains(e.target)) {
      els.engineDropdown.hidden = true;
      els.searchSuggestPanel.hidden = true;
    }
    if (!els.calendarPopover.hidden && !els.clockBlock.contains(e.target)) {
      toggleCalendarPopover(false);
    }
  });

  // 舞台空白处右键菜单
  els.bookmarksStage.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.bm-card')) return;
    e.preventDefault();
    const entries = [
      { label: '添加新收藏...', onClick: () => openBookmarkModal() },
      { label: '新建分类...', onClick: () => openCategoryModal() },
      { label: '多维度智能自动分类...', onClick: () => openAutoClassifyWizard() },
      {
        label: state.vault.settings.cardDensity === 'standard'
          ? '切换为悬浮大图标阵列'
          : '切换为通透信息卡片视图',
        onClick: async () => {
          const next = state.vault.settings.cardDensity === 'standard' ? 'compact' : 'standard';
          await updateSettings({ cardDensity: next });
        }
      }
    ];
    if (state.syncMeta?.token) {
      entries.push(
        { divider: true },
        { label: '立即与 GitHub 同步', onClick: () => triggerSyncWithFeedback('auto', false) }
      );
    }
    showContextMenuAt(e.clientX, e.clientY, entries);
  });

  /* ---------- 书签编辑弹窗事件 ---------- */
  let bmUrlDebounce = null;
  els.bmUrlField.addEventListener('input', () => {
    clearTimeout(bmUrlDebounce);
    bmUrlDebounce = setTimeout(() => {
      refreshBmModalIconPreview();
      updateBmModalSmartRecommendation();
    }, 200);
  });

  els.bmTitleField.addEventListener('input', () => {
    updateBmModalSmartRecommendation();
  });

  els.bmCategorySelect.addEventListener('change', () => {
    state.editingBookmark.userChangedCategory = true;
    els.bmSmartMatchBadge.hidden = true;
  });

  els.bmShuffleArtBtn.addEventListener('click', () => {
    state.editingBookmark.useArtIcon = true;
    state.editingBookmark.iconSeed = (state.editingBookmark.iconSeed + 1) % 64;
    refreshBmModalIconPreview();
  });

  els.bmRestoreFavBtn.addEventListener('click', () => {
    state.editingBookmark.useArtIcon = false;
    state.editingBookmark.iconSeed = 0;
    refreshBmModalIconPreview();
  });

  els.bmDialogForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await upsertBookmark({
        id: state.editingBookmark.id || undefined,
        title: els.bmTitleField.value,
        url: els.bmUrlField.value,
        categoryId: els.bmCategorySelect.value,
        note: els.bmNoteField.value,
        pinned: els.bmPinnedField.checked,
        useArtIcon: state.editingBookmark.useArtIcon,
        iconSeed: state.editingBookmark.iconSeed,
        allowDuplicate: true
      });
      els.bookmarkDialog.close();
      showToast(state.editingBookmark.id ? '收藏已更新' : '已添加新收藏');
    } catch (err) {
      showToast(err.message || '保存失败', true);
    }
  });

  els.bmDeleteInModalBtn.addEventListener('click', async () => {
    if (!state.editingBookmark.id) return;
    await deleteBookmark(state.editingBookmark.id);
    els.bookmarkDialog.close();
    showToast('已删除该收藏');
  });

  /* ---------- 分类编辑弹窗事件（含磁铁规则保存） ---------- */
  els.catDialogForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const parseCommaList = (val) =>
        String(val || '')
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean);

      await upsertCategory({
        id: state.editingCategory.id || undefined,
        name: els.catNameField.value,
        icon: state.editingCategory.icon,
        rules: {
          topics: state.editingCategory.topics || [],
          domains: parseCommaList(els.catRuleDomainsInput.value),
          keywords: parseCommaList(els.catRuleKeywordsInput.value)
        }
      });
      els.categoryDialog.close();
      showToast(state.editingCategory.id ? '分类及自动吸纳规则已更新' : '已创建新分类');
    } catch (err) {
      showToast(err.message || '保存分类失败', true);
    }
  });

  els.catDeleteInModalBtn.addEventListener('click', async () => {
    if (!state.editingCategory.id) return;
    try {
      await deleteCategory(state.editingCategory.id, { deleteBookmarks: false });
      els.categoryDialog.close();
      showToast('分类已删除，其下收藏已安全保留至首分类');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  /* ---------- GitHub 登录与同步弹窗事件 ---------- */
  els.tabPatMode.addEventListener('click', () => {
    els.tabPatMode.classList.add('is-active');
    els.tabDeviceMode.classList.remove('is-active');
    els.patLoginForm.hidden = false;
    els.deviceLoginPanel.hidden = true;
  });

  els.tabDeviceMode.addEventListener('click', () => {
    els.tabDeviceMode.classList.add('is-active');
    els.tabPatMode.classList.remove('is-active');
    els.patLoginForm.hidden = true;
    els.deviceLoginPanel.hidden = false;
  });

  els.openGithubTokenPageBtn.addEventListener('click', () => {
    window.open(GITHUB_QUICK_TOKEN_URL, '_blank', 'noopener,noreferrer');
  });

  els.patLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = els.githubTokenInput.value.trim();
    if (!token) return;

    els.patLoginSubmitBtn.disabled = true;
    els.patLoginSubmitBtn.textContent = '正在验证并同步...';
    state.isSyncing = true;

    try {
      const { user, syncResult } = await loginWithGitHubToken(token);
      els.githubTokenInput.value = '';
      state.vault = await getVault();
      state.syncMeta = await getSyncMeta();
      applyAppearance();
      renderCategoriesBar();
      renderBookmarkGrid();
      showToast(`欢迎 ${user.name}！${syncResult?.message || '云同步已开启'}`);
    } catch (err) {
      showToast(err.message || '登录验证失败', true);
    } finally {
      state.isSyncing = false;
      els.patLoginSubmitBtn.disabled = false;
      els.patLoginSubmitBtn.textContent = '验证登录并开启同步';
      renderSyncUI();
    }
  });

  els.startDeviceFlowBtn.addEventListener('click', async () => {
    const clientId = els.oauthClientIdInput.value.trim();
    if (!clientId) {
      showToast('请先填写 GitHub OAuth App 的 Client ID', true);
      return;
    }

    els.startDeviceFlowBtn.disabled = true;
    try {
      const flow = await startGitHubDeviceFlow(clientId);
      els.deviceUserCodeDisplay.textContent = flow.userCode;
      els.deviceCodeBox.hidden = false;
      els.cancelDeviceFlowBtn.hidden = false;
      els.devicePollingStatus.textContent = '正在等待您在 GitHub 页面完成确认...';

      await navigator.clipboard.writeText(flow.userCode).catch(() => {});
      window.open(flow.verificationUri, '_blank', 'noopener,noreferrer');

      state.deviceFlowAbort = new AbortController();
      const { user, syncResult } = await pollGitHubDeviceToken({
        clientId: flow.clientId,
        deviceCode: flow.deviceCode,
        interval: flow.interval,
        signal: state.deviceFlowAbort.signal
      });

      els.deviceCodeBox.hidden = true;
      els.cancelDeviceFlowBtn.hidden = true;
      state.vault = await getVault();
      state.syncMeta = await getSyncMeta();
      applyAppearance();
      renderCategoriesBar();
      renderBookmarkGrid();
      renderSyncUI();
      showToast(`授权成功，欢迎 ${user.name}！${syncResult?.message || ''}`);
    } catch (err) {
      showToast(err.message || '设备授权未完成', true);
      els.deviceCodeBox.hidden = true;
      els.cancelDeviceFlowBtn.hidden = true;
    } finally {
      els.startDeviceFlowBtn.disabled = false;
      state.deviceFlowAbort = null;
    }
  });

  els.cancelDeviceFlowBtn.addEventListener('click', () => {
    state.deviceFlowAbort?.abort();
  });

  els.syncDialog.addEventListener('close', () => {
    state.deviceFlowAbort?.abort();
  });

  els.viewGistOnGithubBtn.addEventListener('click', () => {
    if (state.syncMeta?.gistId) {
      window.open(`https://gist.github.com/${state.syncMeta.gistId}`, '_blank', 'noopener,noreferrer');
    }
  });

  els.autoSyncCheckbox.addEventListener('change', async () => {
    state.syncMeta = await saveSyncMeta({ autoSync: els.autoSyncCheckbox.checked });
    showToast(els.autoSyncCheckbox.checked ? '已开启后台自动同步' : '已切换为仅手动同步');
  });

  els.syncAutoNowBtn.addEventListener('click', () => triggerSyncWithFeedback('auto', false));
  els.syncForcePushBtn.addEventListener('click', () => triggerSyncWithFeedback('push', false));
  els.syncForcePullBtn.addEventListener('click', () => triggerSyncWithFeedback('pull', false));

  els.logoutGithubBtn.addEventListener('click', async () => {
    await logoutGitHub();
    state.syncMeta = await getSyncMeta();
    renderSyncUI();
    showToast('已退出 GitHub 账号，本地收藏数据已完整保留');
  });

  /* ---------- 原生书签导入弹窗事件（智能筛选导入 & 按文件夹导入） ---------- */
  els.importTabSmart.addEventListener('click', () => {
    state.smartImportState.mode = 'smart';
    els.importTabSmart.classList.add('is-active');
    els.importTabFolder.classList.remove('is-active');
    els.importSmartPanel.hidden = false;
    els.importFolderPanel.hidden = true;
    updateSmartImportButtonState();
  });

  els.importTabFolder.addEventListener('click', () => {
    state.smartImportState.mode = 'folder';
    els.importTabFolder.classList.add('is-active');
    els.importTabSmart.classList.remove('is-active');
    els.importFolderPanel.hidden = false;
    els.importSmartPanel.hidden = true;
    updateSmartImportButtonState();
  });

  const presetDefaultCatNames = {
    pt: 'PT 站点',
    lan: '内网服务',
    ai: 'AI 效率',
    dev: '开发技术'
  };

  els.smartImportPresetChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.topic-tag-chip[data-preset]');
    if (!chip) return;
    const preset = chip.dataset.preset;
    state.smartImportState.preset = preset;
    els.smartImportKeywordInput.value = '';
    els.smartImportTargetCatInput.value = presetDefaultCatNames[preset] || '精选导入';
    els.smartImportPresetChips.querySelectorAll('.topic-tag-chip').forEach((c) => {
      c.classList.toggle('is-selected', c === chip);
    });
    renderSmartImportResults();
  });

  els.smartImportKeywordInput.addEventListener('input', () => {
    renderSmartImportResults();
  });

  els.smartImportTargetCatInput.addEventListener('input', () => {
    updateSmartImportButtonState();
  });

  els.smartImportCheckAllBtn.addEventListener('click', () => {
    els.smartImportResultList.querySelectorAll('input.smart-import-cb').forEach((cb) => {
      cb.checked = true;
    });
    updateSmartImportButtonState();
  });

  els.smartImportUncheckAllBtn.addEventListener('click', () => {
    els.smartImportResultList.querySelectorAll('input.smart-import-cb').forEach((cb) => {
      cb.checked = false;
    });
    updateSmartImportButtonState();
  });

  els.selectAllFoldersBtn.addEventListener('click', () => renderNativeFolderCandidates(true));
  els.deselectAllFoldersBtn.addEventListener('click', () => renderNativeFolderCandidates(false));

  els.confirmImportNativeBtn.addEventListener('click', async () => {
    if (state.smartImportState.mode === 'smart') {
      const checkedBoxes = els.smartImportResultList.querySelectorAll('input.smart-import-cb:checked');
      const selectedItems = Array.from(checkedBoxes)
        .map((cb) => state.smartImportState.matchedItems[Number(cb.dataset.matchIndex)])
        .filter(Boolean);

      if (selectedItems.length === 0) {
        showToast('请至少勾选一个要导入的网站', true);
        return;
      }

      const targetName = els.smartImportTargetCatInput.value.trim() || 'PT 站点';
      const preset = state.smartImportState.preset;
      const presetDef = BUILTIN_TOPICS[preset];

      const stats = await importNativeBookmarkGroups([
        {
          name: targetName,
          icon: presetDef?.icon || 'layers',
          bookmarks: selectedItems.map((it) => ({ title: it.title, url: it.url }))
        }
      ]);

      // 为该分类自动绑定对应磁铁规则并切过去展示，方便以后新收藏同类站点自动归入
      const latestVault = await getVault();
      const targetCat = latestVault.categories.find(
        (c) => c.name.toLowerCase() === targetName.toLowerCase()
      );
      if (targetCat) {
        if (!els.smartImportKeywordInput.value.trim() && presetDef) {
          const nextTopics = [...new Set([...(targetCat.rules?.topics || []), preset])];
          await upsertCategory({
            id: targetCat.id,
            name: targetCat.name,
            icon: targetCat.icon,
            rules: { ...(targetCat.rules || {}), topics: nextTopics }
          });
        }
        await updateSettings({ activeCategoryId: targetCat.id }, { markDirty: false });
      }

      els.importDialog.close();
      showToast(
        `已成功将 ${stats.addedBookmarks} 个书签归入「${targetName}」（跳过 ${stats.skippedDuplicates} 个重复网址）`
      );
      return;
    }

    const checkedBoxes = els.nativeFoldersList.querySelectorAll('input[type="checkbox"]:checked');
    const selectedGroups = Array.from(checkedBoxes).map(
      (cb) => state.nativeFolderCandidates[Number(cb.dataset.folderIndex)]
    ).filter(Boolean);

    if (selectedGroups.length === 0) {
      showToast('请至少勾选一个要导入的书签文件夹', true);
      return;
    }

    const stats = await importNativeBookmarkGroups(selectedGroups);
    els.importDialog.close();
    showToast(
      `成功导入 ${stats.addedBookmarks} 个书签（新建 ${stats.addedCategories} 个分类，跳过 ${stats.skippedDuplicates} 个重复网址）`
    );
  });

  /* ---------- 个性化与备份设置弹窗事件 ---------- */
  els.colorModeControl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    await updateSettings({ colorMode: btn.dataset.mode });
    renderSettingsModalContent();
  });

  els.densityControl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-density]');
    if (!btn) return;
    await updateSettings({ cardDensity: btn.dataset.density });
    renderSettingsModalContent();
  });

  els.widthControl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-width]');
    if (!btn) return;
    await updateSettings({ layoutWidth: btn.dataset.width });
    renderSettingsModalContent();
  });

  els.columnsControl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-cols]');
    if (!btn) return;
    await updateSettings({ gridColumns: btn.dataset.cols });
    renderSettingsModalContent();
  });

  els.cardSizeControl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-size]');
    if (!btn) return;
    await updateSettings({ cardSize: btn.dataset.size });
    renderSettingsModalContent();
  });

  els.settingShowClock.addEventListener('change', async () => {
    await updateSettings({ showClock: els.settingShowClock.checked });
  });

  els.clockStyleControl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-clock-style]');
    if (!btn) return;
    await updateSettings({ clockStyle: btn.dataset.clockStyle });
    renderSettingsModalContent();
  });

  els.settingShowSeconds.addEventListener('change', async () => {
    await updateSettings({ showSeconds: els.settingShowSeconds.checked });
  });

  // 直接点击数字时间可快速循环切换 4 种时钟风格（与日期胶囊点击展开日历完全隔离）
  els.clockTime.addEventListener('click', async () => {
    const cur = state.vault?.settings?.clockStyle || 'aurora';
    const curIdx = CLOCK_STYLES.findIndex((s) => s.id === cur);
    const next = CLOCK_STYLES[(curIdx + 1) % CLOCK_STYLES.length];
    await updateSettings({ clockStyle: next.id });
    showToast(`时钟风格：${next.name}`);
  });

  // 点击日期农历胶囊展开 / 收起悬浮月历
  els.clockDate.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleCalendarPopover();
  });

  els.calendarPopover.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  els.calPrevMonthBtn.addEventListener('click', () => {
    if (calendarState.viewMonth === 0) {
      calendarState.viewYear -= 1;
      calendarState.viewMonth = 11;
    } else {
      calendarState.viewMonth -= 1;
    }
    renderCalendarPopover();
  });

  els.calNextMonthBtn.addEventListener('click', () => {
    if (calendarState.viewMonth === 11) {
      calendarState.viewYear += 1;
      calendarState.viewMonth = 0;
    } else {
      calendarState.viewMonth += 1;
    }
    renderCalendarPopover();
  });

  els.calTodayBtn.addEventListener('click', () => {
    const now = new Date();
    calendarState.viewYear = now.getFullYear();
    calendarState.viewMonth = now.getMonth();
    calendarState.selectedKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    renderCalendarPopover();
  });

  els.settingOpenInNewTab.addEventListener('change', async () => {
    await updateSettings({ openInNewTab: els.settingOpenInNewTab.checked });
  });

  els.settingUsePtHdIcons.addEventListener('change', async () => {
    await updateSettings({
      usePtHdIcons: els.settingUsePtHdIcons.checked,
      ptHdIconsConfirmed: els.settingUsePtHdIcons.checked
    });
    showToast(els.settingUsePtHdIcons.checked ? '已开启高清矢量重绘 PT 图标' : '已切换回站点原始图标');
  });

  els.ptIconsUndoBtn.addEventListener('click', async () => {
    await updateSettings({ usePtHdIcons: false, ptHdIconsConfirmed: true });
    showToast('已撤回，恢复为站点原始图标（随时可在设置中重新开启）');
  });

  els.ptIconsConfirmBtn.addEventListener('click', async () => {
    await updateSettings({ usePtHdIcons: true, ptHdIconsConfirmed: true });
    showToast('已确认定稿高清矢量重绘 PT 图标');
  });

  els.settingAutoClassifyOnSave.addEventListener('change', async () => {
    await updateSettings({ autoClassifyOnSave: els.settingAutoClassifyOnSave.checked });
  });

  els.settingShowFrequentView.addEventListener('change', async () => {
    await updateSettings({ showFrequentView: els.settingShowFrequentView.checked });
  });

  els.settingShowRecentView.addEventListener('change', async () => {
    await updateSettings({ showRecentView: els.settingShowRecentView.checked });
  });

  /* ---------- 智能自动分类沙盘向导弹窗事件 ---------- */
  els.classifyDimensionCards.addEventListener('click', (e) => {
    const cardBtn = e.target.closest('.dim-card[data-dimension]');
    if (!cardBtn) return;
    state.classifyWizard.dimension = cardBtn.dataset.dimension;
    els.classifyDimensionCards.querySelectorAll('.dim-card').forEach((b) => {
      b.classList.toggle('is-active', b === cardBtn);
    });
    rebuildClassifySandboxPreview();
  });

  els.classifyScopeControl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-scope]');
    if (!btn) return;
    state.classifyWizard.scope = btn.dataset.scope;
    els.classifyScopeControl.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('is-active', b === btn);
    });
    rebuildClassifySandboxPreview();
  });

  els.classifySplitLanByHost.addEventListener('change', rebuildClassifySandboxPreview);
  els.classifySkipPinned.addEventListener('change', rebuildClassifySandboxPreview);

  els.classifyCheckAllBtn.addEventListener('click', () => {
    els.classifyPreviewList.querySelectorAll('input.preview-bm-check').forEach((cb) => {
      cb.checked = true;
    });
    updateClassifySummaryFooter();
  });

  els.classifyUncheckAllBtn.addEventListener('click', () => {
    els.classifyPreviewList.querySelectorAll('input.preview-bm-check').forEach((cb) => {
      cb.checked = false;
    });
    updateClassifySummaryFooter();
  });

  els.undoLastClassifyBtn.addEventListener('click', async () => {
    await handleUndoLastClassification();
    rebuildClassifySandboxPreview();
  });

  els.reviewUndoBtn.addEventListener('click', async () => {
    await handleUndoLastClassification();
  });

  els.reviewConfirmBtn.addEventListener('click', async () => {
    await confirmAutoClassifySnapshot();
    await refreshUndoSnapshotBanner();
    showToast('已确认保留当前智能分类结果');
  });

  els.applyClassifyPlanBtn.addEventListener('click', async () => {
    const plan = state.classifyWizard.plan;
    if (!plan) return;

    const checkedBoxes = els.classifyPreviewList.querySelectorAll('input.preview-bm-check:checked');
    const assignments = [];
    for (const cb of checkedBoxes) {
      const bmId = cb.dataset.bookmarkId;
      const selectEl = els.classifyPreviewList.querySelector(
        `select.preview-target-select[data-bookmark-id="${bmId}"]`
      );
      if (bmId && selectEl?.value) {
        assignments.push({ bookmarkId: bmId, groupKey: selectEl.value });
      }
    }

    if (assignments.length === 0) {
      showToast('请至少勾选一条要归类的书签', true);
      return;
    }

    els.applyClassifyPlanBtn.disabled = true;
    try {
      const stats = await applyAutoClassifyPlan({
        targetGroups: plan.targetOptions,
        assignments,
        removeEmptyCategories: els.classifyCleanEmpty.checked,
        bindRulesToCategories: true
      });
      els.classifyDialog.close();
      await refreshUndoSnapshotBanner();
      showToast(
        `已进入分类预览：归类了 ${stats.movedCount} 条书签${stats.createdCategories ? `，新建 ${stats.createdCategories} 个分类` : ''}`
      );
    } catch (err) {
      showToast(err.message || '执行智能分类失败', true);
    } finally {
      els.applyClassifyPlanBtn.disabled = false;
    }
  });

  els.exportJsonBtn.addEventListener('click', async () => {
    const jsonStr = await exportVaultAsJson();
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `auratab-bookmarks-backup-${dateTag}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('已导出本地 JSON 备份文件');
  });

  els.triggerImportJsonBtn.addEventListener('click', () => {
    els.importJsonFileInput.value = '';
    els.importJsonFileInput.click();
  });

  els.importJsonFileInput.addEventListener('change', async () => {
    const file = els.importJsonFileInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = await importVaultFromJson(text);
      els.settingsDialog.close();
      showToast(`已成功从备份恢复 ${imported.bookmarks.length} 个收藏书签`);
    } catch (err) {
      showToast(err.message || '导入备份文件失败', true);
    }
  });

  // 跨页面 / 跨上下文存储变更实时监听（Popup 新增收藏、后台云同步拉取后 0 刷新自动响应）
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;

    if (changes[STORAGE_KEYS.VAULT]?.newValue) {
      state.vault = changes[STORAGE_KEYS.VAULT].newValue;
      if (state.isPointerDragging) return;
      applyAppearance();
      renderCategoriesBar();
      renderBookmarkGrid();
      if (!els.settingsDialog.hidden && els.settingsDialog.open) {
        renderSettingsModalContent();
      }
    }

    if (changes[STORAGE_KEYS.SYNC_META]?.newValue) {
      state.syncMeta = changes[STORAGE_KEYS.SYNC_META].newValue;
      renderSyncUI();
    }

    if (Object.hasOwn(changes, STORAGE_KEYS.CLASSIFY_SNAPSHOT)) {
      refreshUndoSnapshotBanner();
    }
  });
}

/* ==================== 启动初始化 ==================== */

async function bootstrap() {
  updateClock();
  setInterval(updateClock, 1000);

  // 并行拉取本地数据与快照状态，尽量压缩首屏就绪时间
  const [vault, syncMeta, snapInfo] = await Promise.all([
    getVault(),
    getSyncMeta(),
    getClassifyUndoSnapshotInfo()
  ]);
  state.vault = vault;
  state.syncMeta = syncMeta;

  try {
    localStorage.setItem('auratab_vault_mirror', JSON.stringify(vault));
  } catch {
    // ignore
  }

  applyAppearance();
  renderCategoriesBar();
  renderBookmarkGrid();
  renderSyncUI();
  bindEvents();

  if (snapInfo) {
    els.undoClassifyBannerText.textContent = `已有上次整理前备份（${formatRelativeTime(snapInfo.savedAt)} · ${snapInfo.categoryCount} 个分类 / ${snapInfo.bookmarkCount} 条书签）`;
    els.undoClassifyBanner.hidden = false;
    els.classifyReviewText.textContent = `正在预览智能分类效果（已备份整理前的 ${snapInfo.categoryCount} 个分类 / ${snapInfo.bookmarkCount} 条书签），不满意可随时一键撤回。`;
    els.classifyReviewBar.hidden = false;
  }

  // 所有 DOM 与列数样式已 100% 就绪，同步解除首帧隐藏，零跳动直接呈现
  delete document.documentElement.dataset.booting;

  // 若已登录且开启自动同步，距上次检查超过 45 秒则在后台静默校验一次云端更新（ETag 304 零配额消耗）
  if (syncMeta.token && syncMeta.autoSync && Date.now() - (syncMeta.lastCheckedAt || 0) > 45000) {
    triggerSyncWithFeedback('auto', true);
  }
}

bootstrap().catch((err) => {
  console.error('[AuraTab] 启动失败:', err);
});
