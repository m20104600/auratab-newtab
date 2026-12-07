/**
 * 灵签主页 AuraTab — 本地优先 (Local-First) 存储管理引擎
 *
 * 严格遵循安全隔离原则：
 * - auratab_vault：仅存储分类、书签与界面偏好，可安全序列化同步至 GitHub 私有 Gist
 * - auratab_sync_meta：仅在本机存储 GitHub Token、Gist ID、ETag 与用户资料，绝不外传到 Gist 内容中
 */

import {
  SCHEMA_VERSION,
  STORAGE_KEYS,
  CATEGORY_ICONS,
  createDefaultVault,
  createDefaultSyncMeta
} from './defaults.js';

/**
 * 生成带前缀的紧凑唯一 ID
 */
export function createId(prefix = 'id') {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * 规范化用户输入的 URL（自动补全 https://）
 */
export function sanitizeUrl(rawInput) {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
    return trimmed;
  }
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(trimmed)) {
    return `http://${trimmed}`;
  }
  return `https://${trimmed}`;
}

/**
 * 生成用于去重比对的标准归一化 URL 键
 */
export function normalizeUrlForMatch(rawUrl) {
  try {
    const u = new URL(sanitizeUrl(rawUrl));
    const host = u.host.toLowerCase().replace(/^www\./, '');
    const pathname = u.pathname.replace(/\/+$/, '') || '';
    return `${u.protocol.toLowerCase()}//${host}${pathname}${u.search}${u.hash}`;
  } catch {
    return String(rawUrl || '').trim().toLowerCase();
  }
}

/**
 * 清洗并规范化分类的自动吸纳规则 (Magnet Rules)
 */
export function normalizeCategoryRules(rawRules) {
  if (!rawRules || typeof rawRules !== 'object') {
    return { topics: [], domains: [], keywords: [] };
  }
  const cleanList = (arr) =>
    Array.isArray(arr)
      ? [...new Set(arr.map((s) => String(s || '').trim()).filter(Boolean))]
      : [];
  return {
    topics: cleanList(rawRules.topics),
    domains: cleanList(rawRules.domains),
    keywords: cleanList(rawRules.keywords)
  };
}

/**
 * 确保 Vault 数据结构完整合法（兼容云端恢复与旧版升级）
 */
export function normalizeVaultShape(raw) {
  const fallback = createDefaultVault();
  if (!raw || typeof raw !== 'object') return fallback;

  const categories = Array.isArray(raw.categories) && raw.categories.length > 0
    ? raw.categories
        .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
        .map((c, idx) => ({
          id: c.id,
          name: c.name.trim() || '未命名分类',
          icon: CATEGORY_ICONS[c.icon] ? c.icon : 'folder',
          order: typeof c.order === 'number' ? c.order : idx,
          rules: normalizeCategoryRules(c.rules)
        }))
        .sort((a, b) => a.order - b.order)
    : fallback.categories;

  const validCatIds = new Set(categories.map((c) => c.id));
  const defaultCatId = categories[0].id;

  const bookmarks = Array.isArray(raw.bookmarks)
    ? raw.bookmarks
        .filter((b) => b && typeof b.url === 'string' && b.url.trim())
        .map((b, idx) => ({
          id: typeof b.id === 'string' && b.id ? b.id : createId('bm'),
          categoryId: validCatIds.has(b.categoryId) ? b.categoryId : defaultCatId,
          title: String(b.title || b.url).trim(),
          url: sanitizeUrl(b.url),
          note: String(b.note || '').trim(),
          pinned: Boolean(b.pinned),
          useArtIcon: Boolean(b.useArtIcon),
          iconSeed: Number.isFinite(Number(b.iconSeed)) ? Number(b.iconSeed) : 0,
          visitCount: Number.isFinite(Number(b.visitCount)) ? Math.max(0, Number(b.visitCount)) : 0,
          lastVisitedAt: typeof b.lastVisitedAt === 'number' ? b.lastVisitedAt : 0,
          order: typeof b.order === 'number' ? b.order : idx,
          createdAt: typeof b.createdAt === 'number' ? b.createdAt : Date.now()
        }))
    : fallback.bookmarks;

  const settings = {
    ...fallback.settings,
    ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {})
  };
  const isSmartViewId =
    settings.activeCategoryId === '__smart_frequent__' ||
    settings.activeCategoryId === '__smart_recent__';
  if (!isSmartViewId && !validCatIds.has(settings.activeCategoryId)) {
    settings.activeCategoryId = defaultCatId;
  }

  return {
    version: SCHEMA_VERSION,
    isDefaultSeed: Boolean(raw.isDefaultSeed),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    settings,
    categories,
    bookmarks
  };
}

/**
 * 读取本地收藏库（若首次运行则自动写入初始精选数据）
 */
export async function getVault() {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.VAULT);
  if (!stored[STORAGE_KEYS.VAULT]) {
    const initial = createDefaultVault();
    await chrome.storage.local.set({ [STORAGE_KEYS.VAULT]: initial });
    return initial;
  }
  return normalizeVaultShape(stored[STORAGE_KEYS.VAULT]);
}

/**
 * 保存收藏库，并可选标记 dirty 以触发后台防抖云同步
 */
export async function saveVault(vault, { markDirty = true, touchTimestamp = true } = {}) {
  const normalized = normalizeVaultShape(vault);
  if (touchTimestamp) {
    normalized.updatedAt = Date.now();
    normalized.isDefaultSeed = false;
  }

  await chrome.storage.local.set({ [STORAGE_KEYS.VAULT]: normalized });

  // 在前端页面上下文同步镜像一份业务快照至 localStorage，供新开标签页 0ms 同步首帧直出
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('auratab_vault_mirror', JSON.stringify(normalized));
    }
  } catch {
    // ignore
  }

  if (markDirty) {
    const meta = await getSyncMeta();
    await saveSyncMeta({ dirty: true });
    if (meta.token && meta.autoSync) {
      try {
        await chrome.runtime.sendMessage({ type: 'SCHEDULE_SYNC' });
      } catch {
        // 若在 Service Worker 自身上下文调用或尚未监听，由 alarms 机制兜底
      }
    }
  }

  return normalized;
}

/**
 * 读取本地同步与鉴权状态
 */
export async function getSyncMeta() {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.SYNC_META);
  return {
    ...createDefaultSyncMeta(),
    ...(stored[STORAGE_KEYS.SYNC_META] || {})
  };
}

/**
 * 增量更新同步与鉴权状态
 */
export async function saveSyncMeta(patch) {
  const current = await getSyncMeta();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ [STORAGE_KEYS.SYNC_META]: next });
  return next;
}

/**
 * 根据 URL 查找已收藏的书签（防重复收藏）
 */
export async function findBookmarkByUrl(url) {
  if (!url) return null;
  const targetKey = normalizeUrlForMatch(url);
  if (!targetKey) return null;
  const vault = await getVault();
  return vault.bookmarks.find((b) => normalizeUrlForMatch(b.url) === targetKey) || null;
}

/**
 * 获取某个分类下排好序的书签（置顶优先，其次按 order 升序）
 */
export function getSortedBookmarks(bookmarks, categoryId = null) {
  const filtered = categoryId
    ? bookmarks.filter((b) => b.categoryId === categoryId)
    : [...bookmarks];
  return filtered.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

/**
 * 新增或编辑书签
 */
export async function upsertBookmark(payload) {
  const vault = await getVault();
  const cleanUrl = sanitizeUrl(payload.url);
  if (!cleanUrl) {
    throw new Error('请输入有效的网页地址');
  }

  const validCategory = vault.categories.some((c) => c.id === payload.categoryId)
    ? payload.categoryId
    : vault.categories[0].id;

  const cleanTitle = String(payload.title || '').trim() || cleanUrl;
  const cleanNote = String(payload.note || '').trim();

  let savedItem = null;
  const existingIndex = payload.id
    ? vault.bookmarks.findIndex((b) => b.id === payload.id)
    : -1;

  if (existingIndex >= 0) {
    const prev = vault.bookmarks[existingIndex];
    const categoryChanged = prev.categoryId !== validCategory;
    let nextOrder = prev.order;
    if (categoryChanged) {
      const catItems = vault.bookmarks.filter((b) => b.categoryId === validCategory);
      nextOrder = catItems.length;
    }
    savedItem = {
      ...prev,
      categoryId: validCategory,
      title: cleanTitle,
      url: cleanUrl,
      note: cleanNote,
      pinned: payload.pinned !== undefined ? Boolean(payload.pinned) : prev.pinned,
      useArtIcon: payload.useArtIcon !== undefined ? Boolean(payload.useArtIcon) : prev.useArtIcon,
      iconSeed: payload.iconSeed !== undefined ? Number(payload.iconSeed) || 0 : prev.iconSeed,
      order: nextOrder
    };
    vault.bookmarks[existingIndex] = savedItem;
  } else {
    // 若未传 id，检查同一网址是否已存在，若已存在则更新而非重复插入
    const duplicateIndex = vault.bookmarks.findIndex(
      (b) => normalizeUrlForMatch(b.url) === normalizeUrlForMatch(cleanUrl)
    );
    if (duplicateIndex >= 0 && !payload.allowDuplicate) {
      const prev = vault.bookmarks[duplicateIndex];
      savedItem = {
        ...prev,
        categoryId: validCategory,
        title: cleanTitle || prev.title,
        url: cleanUrl,
        note: cleanNote !== '' ? cleanNote : prev.note,
        pinned: payload.pinned !== undefined ? Boolean(payload.pinned) : prev.pinned,
        useArtIcon: payload.useArtIcon !== undefined ? Boolean(payload.useArtIcon) : prev.useArtIcon,
        iconSeed: payload.iconSeed !== undefined ? Number(payload.iconSeed) || 0 : prev.iconSeed
      };
      vault.bookmarks[duplicateIndex] = savedItem;
    } else {
      const catItems = vault.bookmarks.filter((b) => b.categoryId === validCategory);
      const maxOrder = catItems.reduce((max, b) => Math.max(max, b.order ?? 0), -1);
      savedItem = {
        id: createId('bm'),
        categoryId: validCategory,
        title: cleanTitle,
        url: cleanUrl,
        note: cleanNote,
        pinned: Boolean(payload.pinned),
        useArtIcon: Boolean(payload.useArtIcon),
        iconSeed: Number(payload.iconSeed) || 0,
        order: maxOrder + 1,
        createdAt: Date.now()
      };
      vault.bookmarks.push(savedItem);
    }
  }

  await saveVault(vault);
  return savedItem;
}

/**
 * 删除书签
 */
export async function deleteBookmark(bookmarkId) {
  const vault = await getVault();
  vault.bookmarks = vault.bookmarks.filter((b) => b.id !== bookmarkId);
  await saveVault(vault);
}

/**
 * 切换书签置顶状态
 */
export async function toggleBookmarkPin(bookmarkId) {
  const vault = await getVault();
  const target = vault.bookmarks.find((b) => b.id === bookmarkId);
  if (!target) return null;
  target.pinned = !target.pinned;
  await saveVault(vault);
  return target;
}

/**
 * 同分类内拖拽重新排序书签
 * 若用户将卡片跨越置顶与普通卡片边界拖动，自动同步调整该卡片的置顶状态，确保松手位置 100% 所见即所得
 */
export async function reorderCategoryBookmarks(categoryId, orderedBookmarkIds, movedId = '') {
  const vault = await getVault();
  const catBookmarks = vault.bookmarks.filter((b) => b.categoryId === categoryId);
  const pinnedCount = catBookmarks.filter((b) => b.pinned).length;

  if (movedId) {
    const movedItem = catBookmarks.find((b) => b.id === movedId);
    const newIndex = orderedBookmarkIds.indexOf(movedId);
    if (movedItem && newIndex >= 0) {
      if (!movedItem.pinned && newIndex < pinnedCount) {
        movedItem.pinned = true;
      } else if (movedItem.pinned && newIndex >= pinnedCount) {
        movedItem.pinned = false;
      }
    }
  }

  const orderMap = new Map(orderedBookmarkIds.map((id, idx) => [id, idx]));
  for (const bm of catBookmarks) {
    if (orderMap.has(bm.id)) {
      bm.order = orderMap.get(bm.id);
    }
  }
  await saveVault(vault);
}

/**
 * 跨分类移动书签
 */
export async function moveBookmarkToCategory(bookmarkId, targetCategoryId) {
  const vault = await getVault();
  const bm = vault.bookmarks.find((b) => b.id === bookmarkId);
  if (!bm || bm.categoryId === targetCategoryId) return;
  if (!vault.categories.some((c) => c.id === targetCategoryId)) return;

  const targetItems = vault.bookmarks.filter((b) => b.categoryId === targetCategoryId);
  const maxOrder = targetItems.reduce((max, item) => Math.max(max, item.order ?? 0), -1);
  bm.categoryId = targetCategoryId;
  bm.order = maxOrder + 1;
  await saveVault(vault);
}

/**
 * 新增或编辑分类（支持保存自动吸纳磁铁规则 rules）
 */
export async function upsertCategory({ id, name, icon, rules }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('请输入分类名称');

  const vault = await getVault();
  const validIcon = CATEGORY_ICONS[icon] ? icon : 'folder';
  let savedCat = null;

  if (id) {
    const existing = vault.categories.find((c) => c.id === id);
    if (existing) {
      existing.name = cleanName;
      existing.icon = validIcon;
      if (rules !== undefined) {
        existing.rules = normalizeCategoryRules(rules);
      }
      savedCat = existing;
    }
  }

  if (!savedCat) {
    const maxOrder = vault.categories.reduce((max, c) => Math.max(max, c.order ?? 0), -1);
    savedCat = {
      id: createId('cat'),
      name: cleanName,
      icon: validIcon,
      order: maxOrder + 1,
      rules: normalizeCategoryRules(rules)
    };
    vault.categories.push(savedCat);
    vault.settings.activeCategoryId = savedCat.id;
  }

  await saveVault(vault);
  return savedCat;
}

/**
 * 记录书签点击访问频次（支撑「🔥 常用」动态智能视图）
 */
export async function recordBookmarkVisit(bookmarkId) {
  if (!bookmarkId) return;
  const vault = await getVault();
  const target = vault.bookmarks.find((b) => b.id === bookmarkId);
  if (!target) return;
  target.visitCount = (Number(target.visitCount) || 0) + 1;
  target.lastVisitedAt = Date.now();
  await saveVault(vault, { markDirty: true, touchTimestamp: true });
}

/**
 * 查询本地是否存在可一键回滚的智能分类前快照
 */
export async function getClassifyUndoSnapshotInfo() {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.CLASSIFY_SNAPSHOT);
  const snap = stored[STORAGE_KEYS.CLASSIFY_SNAPSHOT];
  if (!snap || !snap.vault) return null;
  return {
    savedAt: snap.savedAt || 0,
    categoryCount: snap.vault.categories?.length || 0,
    bookmarkCount: snap.vault.bookmarks?.length || 0
  };
}

/**
 * 批量执行用户在沙盘预览中确认的智能自动分类计划（执行前自动保存完整撤销快照）
 * @param {Object} params
 * @param {Array<{key: string, existingCategoryId?: string, name: string, icon: string, rules?: Object}>} params.targetGroups
 * @param {Array<{bookmarkId: string, groupKey: string}>} params.assignments
 * @param {boolean} params.removeEmptyCategories
 * @param {boolean} params.bindRulesToCategories
 */
export async function applyAutoClassifyPlan({
  targetGroups = [],
  assignments = [],
  removeEmptyCategories = false,
  bindRulesToCategories = true
}) {
  if (!assignments.length) {
    return { movedCount: 0, createdCategories: 0 };
  }

  const vault = await getVault();

  // 1. 保存完整整理前快照，随时可一键无损回滚
  await chrome.storage.local.set({
    [STORAGE_KEYS.CLASSIFY_SNAPSHOT]: {
      savedAt: Date.now(),
      vault: JSON.parse(JSON.stringify(vault))
    }
  });

  // 2. 建立 groupKey -> 真实 categoryId 的映射（复用已有同名/同 ID 分类，或按需创建新分类）
  const groupKeyToCatId = new Map();
  let createdCategories = 0;

  for (const grp of targetGroups) {
    // 仅处理本次确实有书签被分配进去的目标组
    const hasAssigned = assignments.some((a) => a.groupKey === grp.key);
    if (!hasAssigned) continue;

    let cat = grp.existingCategoryId
      ? vault.categories.find((c) => c.id === grp.existingCategoryId)
      : null;

    if (!cat) {
      cat = vault.categories.find(
        (c) => c.name.trim().toLowerCase() === grp.name.trim().toLowerCase()
      );
    }

    if (!cat) {
      const maxOrder = vault.categories.reduce((max, c) => Math.max(max, c.order ?? 0), -1);
      cat = {
        id: createId('cat'),
        name: grp.name.trim(),
        icon: CATEGORY_ICONS[grp.icon] ? grp.icon : 'folder',
        order: maxOrder + 1,
        rules: bindRulesToCategories ? normalizeCategoryRules(grp.rules) : normalizeCategoryRules(null)
      };
      vault.categories.push(cat);
      createdCategories++;
    } else if (bindRulesToCategories && grp.rules) {
      // 将新特征温和并入已有分类的磁铁规则
      cat.rules = normalizeCategoryRules({
        topics: [...(cat.rules?.topics || []), ...(grp.rules.topics || [])],
        domains: [...(cat.rules?.domains || []), ...(grp.rules.domains || [])],
        keywords: [...(cat.rules?.keywords || []), ...(grp.rules.keywords || [])]
      });
    }

    groupKeyToCatId.set(grp.key, cat.id);
  }

  // 3. 批量迁移书签并保持平滑排序
  const nextOrderByCat = new Map();
  for (const c of vault.categories) {
    const maxOrd = vault.bookmarks
      .filter((b) => b.categoryId === c.id)
      .reduce((max, b) => Math.max(max, b.order ?? 0), -1);
    nextOrderByCat.set(c.id, maxOrd + 1);
  }

  let movedCount = 0;
  const assignMap = new Map(assignments.map((a) => [a.bookmarkId, a.groupKey]));

  for (const bm of vault.bookmarks) {
    const gKey = assignMap.get(bm.id);
    if (!gKey) continue;
    const targetCatId = groupKeyToCatId.get(gKey);
    if (!targetCatId || bm.categoryId === targetCatId) continue;

    bm.categoryId = targetCatId;
    const ord = nextOrderByCat.get(targetCatId) ?? 0;
    bm.order = ord;
    nextOrderByCat.set(targetCatId, ord + 1);
    movedCount++;
  }

  // 4. 可选：清理移动后变为空壳的旧分类（至少保留 1 个分类）
  let removedCategories = 0;
  if (removeEmptyCategories && vault.categories.length > 1) {
    const nonEmptyIds = new Set(vault.bookmarks.map((b) => b.categoryId));
    const filteredCats = vault.categories.filter((c) => nonEmptyIds.has(c.id));
    if (filteredCats.length > 0) {
      removedCategories = vault.categories.length - filteredCats.length;
      vault.categories = filteredCats.map((c, idx) => ({ ...c, order: idx }));
    }
  }

  // 确保当前激活分类仍然有效
  const validIds = new Set(vault.categories.map((c) => c.id));
  if (!validIds.has(vault.settings.activeCategoryId)) {
    vault.settings.activeCategoryId = vault.categories[0].id;
  }

  await saveVault(vault, { markDirty: true, touchTimestamp: true });
  return { movedCount, createdCategories, removedCategories };
}

/**
 * 用户对智能分类效果满意后，确认保留并清理撤销快照
 */
export async function confirmAutoClassifySnapshot() {
  await chrome.storage.local.remove(STORAGE_KEYS.CLASSIFY_SNAPSHOT);
}

/**
 * 一键无损撤销上一次智能自动分类整理
 */
export async function undoLastAutoClassify() {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.CLASSIFY_SNAPSHOT);
  const snap = stored[STORAGE_KEYS.CLASSIFY_SNAPSHOT];
  if (!snap || !snap.vault) {
    throw new Error('当前没有可撤销的智能分类快照');
  }

  const restored = await saveVault(snap.vault, { markDirty: true, touchTimestamp: true });
  await chrome.storage.local.remove(STORAGE_KEYS.CLASSIFY_SNAPSHOT);
  return restored;
}

/**
 * 删除分类（至少保留 1 个分类；默认将其下书签安全迁移至首个剩余分类，也可选择一并删除）
 */
export async function deleteCategory(categoryId, { deleteBookmarks = false } = {}) {
  const vault = await getVault();
  if (vault.categories.length <= 1) {
    throw new Error('至少需要保留一个收藏分类');
  }

  vault.categories = vault.categories
    .filter((c) => c.id !== categoryId)
    .map((c, idx) => ({ ...c, order: idx }));

  const fallbackCategoryId = vault.categories[0].id;

  if (deleteBookmarks) {
    vault.bookmarks = vault.bookmarks.filter((b) => b.categoryId !== categoryId);
  } else {
    let appendOrder = vault.bookmarks
      .filter((b) => b.categoryId === fallbackCategoryId)
      .reduce((max, b) => Math.max(max, b.order ?? 0), -1) + 1;

    for (const bm of vault.bookmarks) {
      if (bm.categoryId === categoryId) {
        bm.categoryId = fallbackCategoryId;
        bm.order = appendOrder++;
      }
    }
  }

  if (vault.settings.activeCategoryId === categoryId) {
    vault.settings.activeCategoryId = fallbackCategoryId;
  }

  await saveVault(vault);
  return vault;
}

/**
 * 分类拖拽排序
 */
export async function reorderCategories(orderedCategoryIds) {
  const vault = await getVault();
  const orderMap = new Map(orderedCategoryIds.map((id, idx) => [id, idx]));
  vault.categories.sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
  vault.categories.forEach((c, idx) => {
    c.order = idx;
  });
  await saveVault(vault);
}

/**
 * 更新界面与交互偏好设置（切换当前激活分类时默认不触发云同步写请求，节省 API 配额）
 */
export async function updateSettings(patch, { markDirty = true } = {}) {
  const vault = await getVault();
  vault.settings = {
    ...vault.settings,
    ...patch
  };
  return saveVault(vault, { markDirty, touchTimestamp: markDirty });
}

/**
 * 批量导入选中的 Chrome 原生书签文件夹（智能同名分类合并 + URL 去重）
 * @param {Array<{name: string, bookmarks: Array<{title: string, url: string}>}>} groups
 */
export async function importNativeBookmarkGroups(groups) {
  const vault = await getVault();
  const existingUrlSet = new Set(vault.bookmarks.map((b) => normalizeUrlForMatch(b.url)));

  let addedCategories = 0;
  let addedBookmarks = 0;
  let skippedDuplicates = 0;

  for (const group of groups) {
    if (!group || !Array.isArray(group.bookmarks) || group.bookmarks.length === 0) continue;
    const groupName = String(group.name || '导入书签').trim();

    let targetCat = vault.categories.find(
      (c) => c.name.toLowerCase() === groupName.toLowerCase()
    );

    if (!targetCat) {
      const maxCatOrder = vault.categories.reduce((max, c) => Math.max(max, c.order ?? 0), -1);
      targetCat = {
        id: createId('cat'),
        name: groupName,
        icon: CATEGORY_ICONS[group.icon] ? group.icon : 'folder',
        order: maxCatOrder + 1
      };
      vault.categories.push(targetCat);
      addedCategories++;
    }

    let nextOrder = vault.bookmarks
      .filter((b) => b.categoryId === targetCat.id)
      .reduce((max, b) => Math.max(max, b.order ?? 0), -1) + 1;

    for (const item of group.bookmarks) {
      if (!item?.url || !/^https?:\/\//i.test(item.url)) continue;
      const matchKey = normalizeUrlForMatch(item.url);
      if (existingUrlSet.has(matchKey)) {
        skippedDuplicates++;
        continue;
      }
      existingUrlSet.add(matchKey);
      vault.bookmarks.push({
        id: createId('bm'),
        categoryId: targetCat.id,
        title: String(item.title || item.url).trim(),
        url: sanitizeUrl(item.url),
        note: '',
        pinned: false,
        useArtIcon: false,
        iconSeed: 0,
        order: nextOrder++,
        createdAt: Date.now()
      });
      addedBookmarks++;
    }
  }

  if (addedCategories > 0 || addedBookmarks > 0) {
    await saveVault(vault);
  }

  return { addedCategories, addedBookmarks, skippedDuplicates };
}

/**
 * 导出干净的收藏库备份 JSON 字符串（不含任何敏感 Token）
 */
export async function exportVaultAsJson() {
  const vault = await getVault();
  const exportPayload = {
    app: 'AuraTab',
    exportedAt: new Date().toISOString(),
    ...vault
  };
  return JSON.stringify(exportPayload, null, 2);
}

/**
 * 校验并从 JSON 字符串恢复收藏库
 */
export async function importVaultFromJson(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('JSON 文件格式无效，请检查备份文件');
  }

  if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.categories) && !Array.isArray(parsed.bookmarks))) {
    throw new Error('未识别到有效的灵签主页书签数据结构');
  }

  const normalized = normalizeVaultShape({
    ...parsed,
    isDefaultSeed: false,
    updatedAt: Date.now()
  });

  await saveVault(normalized, { markDirty: true, touchTimestamp: true });
  return normalized;
}
