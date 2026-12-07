/**
 * 灵签主页 AuraTab — 工具栏一键收藏弹窗逻辑
 */

import {
  getVault,
  findBookmarkByUrl,
  upsertBookmark,
  deleteBookmark,
  upsertCategory,
  sanitizeUrl
} from '../shared/storage.js';
import {
  resolveBestIconSrc,
  generateArtIconDataUrl
} from '../shared/favicon.js';
import { recommendCategoryForBookmark } from '../shared/auto-classify.js';

const els = {
  statusBadge: document.getElementById('statusBadge'),
  openNewTabBtn: document.getElementById('openNewTabBtn'),
  unsupportedPanel: document.getElementById('unsupportedPanel'),
  switchManualBtn: document.getElementById('switchManualBtn'),
  bookmarkForm: document.getElementById('bookmarkForm'),
  iconPreview: document.getElementById('iconPreview'),
  iconTypeLabel: document.getElementById('iconTypeLabel'),
  shuffleArtBtn: document.getElementById('shuffleArtBtn'),
  resetFaviconBtn: document.getElementById('resetFaviconBtn'),
  titleInput: document.getElementById('titleInput'),
  urlInput: document.getElementById('urlInput'),
  smartRecommendBadge: document.getElementById('smartRecommendBadge'),
  categoryChips: document.getElementById('categoryChips'),
  toggleNewCatBtn: document.getElementById('toggleNewCatBtn'),
  quickCatRow: document.getElementById('quickCatRow'),
  newCatInput: document.getElementById('newCatInput'),
  confirmNewCatBtn: document.getElementById('confirmNewCatBtn'),
  noteInput: document.getElementById('noteInput'),
  pinnedInput: document.getElementById('pinnedInput'),
  toastBar: document.getElementById('toastBar'),
  removeBtn: document.getElementById('removeBtn'),
  saveBtn: document.getElementById('saveBtn')
};

const state = {
  vault: null,
  categories: [],
  selectedCategoryId: '',
  existingId: '',
  useArtIcon: false,
  iconSeed: 0,
  userPickedCategory: false
};

function showToast(msg, isError = false) {
  els.toastBar.textContent = msg;
  els.toastBar.className = `toast-bar ${isError ? 'is-error' : 'is-success'}`;
  els.toastBar.hidden = false;
}

function renderCategories() {
  els.categoryChips.innerHTML = '';
  for (const cat of state.categories) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-chip${cat.id === state.selectedCategoryId ? ' is-active' : ''}`;
    btn.textContent = cat.name;
    btn.addEventListener('click', () => {
      state.selectedCategoryId = cat.id;
      state.userPickedCategory = true;
      els.smartRecommendBadge.hidden = true;
      renderCategories();
    });
    els.categoryChips.appendChild(btn);
  }
}

async function refreshIconPreview() {
  const rawUrl = sanitizeUrl(els.urlInput.value) || 'https://auratab.local';
  if (state.useArtIcon) {
    els.iconPreview.src = generateArtIconDataUrl(rawUrl, state.iconSeed);
    els.iconPreview.dataset.darkIcon = 'false';
    els.iconTypeLabel.textContent = `已启用无文字艺术生成图标 (样式 #${state.iconSeed + 1})`;
    els.resetFaviconBtn.hidden = false;
    return;
  }

  els.resetFaviconBtn.hidden = true;
  const { src, isGenerated, isDarkIcon } = await resolveBestIconSrc(rawUrl, {
    useArtIcon: false,
    iconSeed: state.iconSeed
  });
  els.iconPreview.src = src;
  els.iconPreview.dataset.darkIcon = isDarkIcon ? 'true' : 'false';
  els.iconTypeLabel.textContent = isGenerated
    ? '该网页无有效图标 · 已自动生成专属几何图形'
    : '已自动获取网站高清图标';
}

function applySmartRecommendationIfNeeded() {
  if (
    state.existingId ||
    state.userPickedCategory ||
    !state.vault ||
    state.vault.settings?.autoClassifyOnSave === false
  ) {
    return;
  }
  const url = els.urlInput.value.trim();
  const title = els.titleInput.value.trim();
  if (!url) {
    els.smartRecommendBadge.hidden = true;
    return;
  }
  const rec = recommendCategoryForBookmark(state.vault, { url, title });
  if (rec && rec.isSmart) {
    state.selectedCategoryId = rec.categoryId;
    els.smartRecommendBadge.textContent = `智能匹配 · ${rec.reason}`;
    els.smartRecommendBadge.title = rec.reason;
    els.smartRecommendBadge.hidden = false;
    renderCategories();
  } else {
    els.smartRecommendBadge.hidden = true;
  }
}

async function initPopup() {
  const vault = await getVault();
  state.vault = vault;
  state.categories = vault.categories;
  const activeCatId = vault.settings.activeCategoryId;
  state.selectedCategoryId = vault.categories.some((c) => c.id === activeCatId)
    ? activeCatId
    : (vault.categories[0]?.id || '');

  let activeTab = null;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTab = tabs[0] || null;
  } catch {
    activeTab = null;
  }

  const tabUrl = activeTab?.url || '';
  const isInternalPage = !tabUrl || /^(chrome|edge|about|chrome-extension|view-source):/i.test(tabUrl);

  if (isInternalPage) {
    els.unsupportedPanel.hidden = false;
    els.bookmarkForm.hidden = true;
    renderCategories();
    return;
  }

  els.urlInput.value = tabUrl;
  els.titleInput.value = activeTab?.title || tabUrl;

  const existing = await findBookmarkByUrl(tabUrl);
  if (existing) {
    state.existingId = existing.id;
    state.selectedCategoryId = existing.categoryId;
    state.useArtIcon = Boolean(existing.useArtIcon);
    state.iconSeed = Number(existing.iconSeed) || 0;
    state.userPickedCategory = true;

    els.titleInput.value = existing.title;
    els.urlInput.value = existing.url;
    els.noteInput.value = existing.note || '';
    els.pinnedInput.checked = Boolean(existing.pinned);
    els.statusBadge.hidden = false;
    els.removeBtn.hidden = false;
    els.saveBtn.textContent = '更新收藏信息';
  } else {
    applySmartRecommendationIfNeeded();
  }

  renderCategories();
  await refreshIconPreview();
  els.titleInput.select();
}

/* ==================== 事件绑定 ==================== */

els.openNewTabBtn.addEventListener('click', async () => {
  await chrome.tabs.create({ url: 'chrome://newtab' });
  window.close();
});

els.switchManualBtn.addEventListener('click', async () => {
  els.unsupportedPanel.hidden = true;
  els.bookmarkForm.hidden = false;
  await refreshIconPreview();
  els.urlInput.focus();
});

let urlDebounceTimer = null;
els.urlInput.addEventListener('input', () => {
  clearTimeout(urlDebounceTimer);
  urlDebounceTimer = setTimeout(() => {
    refreshIconPreview();
    applySmartRecommendationIfNeeded();
  }, 220);
});

els.shuffleArtBtn.addEventListener('click', async () => {
  state.useArtIcon = true;
  state.iconSeed = (state.iconSeed + 1) % 64;
  await refreshIconPreview();
});

els.resetFaviconBtn.addEventListener('click', async () => {
  state.useArtIcon = false;
  state.iconSeed = 0;
  await refreshIconPreview();
});

els.toggleNewCatBtn.addEventListener('click', () => {
  els.quickCatRow.hidden = !els.quickCatRow.hidden;
  if (!els.quickCatRow.hidden) {
    els.newCatInput.focus();
  }
});

async function handleCreateQuickCategory() {
  const name = els.newCatInput.value.trim();
  if (!name) return;
  try {
    const created = await upsertCategory({ name, icon: 'folder' });
    const vault = await getVault();
    state.categories = vault.categories;
    state.selectedCategoryId = created.id;
    els.newCatInput.value = '';
    els.quickCatRow.hidden = true;
    renderCategories();
  } catch (err) {
    showToast(err.message || '创建分类失败', true);
  }
}

els.confirmNewCatBtn.addEventListener('click', handleCreateQuickCategory);
els.newCatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    handleCreateQuickCategory();
  }
});

els.bookmarkForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    els.saveBtn.disabled = true;
    const saved = await upsertBookmark({
      id: state.existingId || undefined,
      title: els.titleInput.value,
      url: els.urlInput.value,
      categoryId: state.selectedCategoryId,
      note: els.noteInput.value,
      pinned: els.pinnedInput.checked,
      useArtIcon: state.useArtIcon,
      iconSeed: state.iconSeed
    });
    state.existingId = saved.id;
    els.statusBadge.hidden = false;
    els.removeBtn.hidden = false;
    els.saveBtn.textContent = '✓ 已保存';
    showToast('已保存至灵签主页');
    setTimeout(() => window.close(), 550);
  } catch (err) {
    els.saveBtn.disabled = false;
    showToast(err.message || '保存失败', true);
  }
});

els.removeBtn.addEventListener('click', async () => {
  if (!state.existingId) return;
  try {
    await deleteBookmark(state.existingId);
    showToast('已从主页移除该收藏');
    setTimeout(() => window.close(), 450);
  } catch (err) {
    showToast(err.message || '移除失败', true);
  }
});

initPopup().catch((err) => {
  showToast(err?.message || '初始化弹窗失败', true);
});
