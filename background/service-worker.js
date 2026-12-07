/**
 * 灵签主页 AuraTab — Manifest V3 后台 Service Worker
 *
 * 严格遵循 MV3 无状态规范：
 * - 所有事件监听器在顶层同步注册
 * - 零内存全局变量状态，并发锁使用 chrome.storage.session，持久化使用 chrome.storage.local
 * - 定时与防抖调度使用 chrome.alarms
 */

import {
  getVault,
  getSyncMeta,
  upsertBookmark
} from '../shared/storage.js';
import { recommendCategoryForBookmark } from '../shared/auto-classify.js';
import { performSync } from '../shared/github-sync.js';

const ALARM_PERIODIC_SYNC = 'auratab-periodic-sync';
const ALARM_DEBOUNCE_SYNC = 'auratab-debounce-sync';
const ALARM_CLEAR_BADGE = 'auratab-clear-badge';

const MENU_SAVE_PAGE = 'auratab-save-page';
const MENU_SAVE_LINK = 'auratab-save-link';

/**
 * 初始化右键菜单与周期同步任务
 */
async function initializeExtension() {
  await getVault();

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_SAVE_PAGE,
      title: '收藏当前网页到灵签主页',
      contexts: ['page']
    });
    chrome.contextMenus.create({
      id: MENU_SAVE_LINK,
      title: '收藏此链接到灵签主页',
      contexts: ['link']
    });
  });

  await chrome.alarms.create(ALARM_PERIODIC_SYNC, {
    periodInMinutes: 10
  });
}

/**
 * 在扩展图标上给予明确的操作结果视觉反馈（MV3 规范：右键/快捷键操作需有用户确认反馈）
 */
async function flashBadgeFeedback(text, color = '#10B981') {
  try {
    await chrome.action.setBadgeBackgroundColor({ color });
    await chrome.action.setBadgeText({ text });
    // 设置 alarm 兜底清理，同时在当前活跃周期内 2.4 秒后柔和清除
    await chrome.alarms.create(ALARM_CLEAR_BADGE, { when: Date.now() + 30000 });
    setTimeout(async () => {
      try {
        await chrome.action.setBadgeText({ text: '' });
      } catch {
        // ignore
      }
    }, 2400);
  } catch {
    // ignore
  }
}

/**
 * 带会话锁 (chrome.storage.session) 的安全同步执行器，防止并发请求冲突
 */
async function runGuardedSync(mode = 'auto') {
  const { syncLock = false, syncLockTime = 0 } = await chrome.storage.session.get([
    'syncLock',
    'syncLockTime'
  ]);

  // 防止异常残留锁超过 45 秒
  if (syncLock && Date.now() - syncLockTime < 45000) {
    return { status: 'busy', message: '同步任务正在进行中' };
  }

  await chrome.storage.session.set({ syncLock: true, syncLockTime: Date.now() });
  try {
    const meta = await getSyncMeta();
    if (!meta.token) {
      return { status: 'unauthenticated', message: '未登录' };
    }
    if (mode === 'auto' && !meta.autoSync) {
      return { status: 'disabled', message: '自动同步已关闭' };
    }
    return await performSync({ mode });
  } finally {
    await chrome.storage.session.set({ syncLock: false, syncLockTime: 0 });
  }
}

/**
 * 快速将指定网址存入智能匹配分类（或当前激活的真实分类）
 */
async function quickSaveUrlToActiveCategory({ url, title }) {
  if (!url || /^(chrome|edge|about|chrome-extension):/i.test(url)) {
    await flashBadgeFeedback('!', '#F59E0B');
    return null;
  }

  const vault = await getVault();
  const activeCatId = vault.settings.activeCategoryId;
  let categoryId = vault.categories.some((c) => c.id === activeCatId)
    ? activeCatId
    : vault.categories[0]?.id;

  if (vault.settings.autoClassifyOnSave !== false) {
    const rec = recommendCategoryForBookmark(vault, { url, title });
    if (rec?.categoryId) {
      categoryId = rec.categoryId;
    }
  }

  const saved = await upsertBookmark({
    url,
    title: title || url,
    categoryId
  });
  await flashBadgeFeedback('✓', '#10B981');
  return saved;
}

/* ==================== 顶层同步事件监听器注册 ==================== */

chrome.runtime.onInstalled.addListener(() => {
  initializeExtension().catch((err) => {
    console.error('[AuraTab] 初始化失败:', err);
  });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(ALARM_PERIODIC_SYNC, { periodInMinutes: 10 });
  runGuardedSync('auto').catch(() => {});
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  (async () => {
    try {
      if (info.menuItemId === MENU_SAVE_LINK && info.linkUrl) {
        await quickSaveUrlToActiveCategory({
          url: info.linkUrl,
          title: info.selectionText?.trim() || info.linkUrl
        });
      } else if (info.menuItemId === MENU_SAVE_PAGE) {
        const targetUrl = tab?.url || info.pageUrl;
        const targetTitle = tab?.title || targetUrl;
        await quickSaveUrlToActiveCategory({
          url: targetUrl,
          title: targetTitle
        });
      }
    } catch (err) {
      console.error('[AuraTab] 右键收藏失败:', err);
      await flashBadgeFeedback('ERR', '#EF4444');
    }
  })();
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'quick-bookmark') return;
  (async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url) {
        await quickSaveUrlToActiveCategory({
          url: tab.url,
          title: tab.title || tab.url
        });
      }
    } catch (err) {
      console.error('[AuraTab] 快捷键收藏失败:', err);
      await flashBadgeFeedback('ERR', '#EF4444');
    }
  })();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_CLEAR_BADGE) {
    chrome.action.setBadgeText({ text: '' }).catch(() => {});
    return;
  }
  if (alarm.name === ALARM_DEBOUNCE_SYNC || alarm.name === ALARM_PERIODIC_SYNC) {
    runGuardedSync('auto').catch((err) => {
      console.warn('[AuraTab] 后台自动同步异常:', err?.message || err);
    });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') return false;

  if (message.type === 'SCHEDULE_SYNC') {
    (async () => {
      await chrome.alarms.create(ALARM_DEBOUNCE_SYNC, {
        when: Date.now() + 3500
      });
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === 'TRIGGER_SYNC_NOW') {
    (async () => {
      try {
        const result = await runGuardedSync(message.mode || 'auto');
        sendResponse({ ok: true, result });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || '同步失败' });
      }
    })();
    return true;
  }

  return false;
});
