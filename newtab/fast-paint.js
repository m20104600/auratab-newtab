/**
 * 灵签主页 AuraTab — 同步首帧直出引擎 (紧接 DOM 末尾同步执行，早于 Browser First Paint)
 * 直接从 localStorage 同步镜像渲染出 1:1 像素级一致的时钟、分类栏与书签网格，
 * 彻底消除新开标签页时的“先闪纯背景再蹦出卡片”现象。
 */
(() => {
  try {
    const now = new Date();
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const lunarDayNames = [
      '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
      '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
      '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
    ];

    const hourEl = document.getElementById('clockHour');
    const minEl = document.getElementById('clockMinute');
    const secEl = document.getElementById('clockSecond');
    const secWrapEl = document.getElementById('clockSecWrap');
    const gregEl = document.getElementById('clockGregorian');
    const weekEl = document.getElementById('clockWeekday');
    const lunarEl = document.getElementById('clockLunar');

    if (hourEl) hourEl.textContent = String(now.getHours()).padStart(2, '0');
    if (minEl) minEl.textContent = String(now.getMinutes()).padStart(2, '0');
    if (secEl) secEl.textContent = String(now.getSeconds()).padStart(2, '0');
    if (gregEl) gregEl.textContent = `${now.getMonth() + 1}月${now.getDate()}日`;
    if (weekEl) weekEl.textContent = weekdays[now.getDay()];
    if (lunarEl) {
      try {
        const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }).formatToParts(now);
        const y = parts.find((p) => p.type === 'yearName')?.value || '';
        const m = parts.find((p) => p.type === 'month')?.value || '';
        const dNum = parseInt(parts.find((p) => p.type === 'day')?.value || '0', 10);
        const dText = lunarDayNames[dNum] || '';
        lunarEl.textContent = `${y ? `${y}年 ` : ''}${m}${dText}`;
      } catch {
        lunarEl.textContent = '';
      }
    }

    const rawVault = localStorage.getItem('auratab_vault_mirror');
    if (!rawVault) return;
    const vault = JSON.parse(rawVault);
    if (!vault || !Array.isArray(vault.categories) || !Array.isArray(vault.bookmarks)) return;

    const settings = vault.settings || {};
    const clockBlock = document.getElementById('clockBlock');
    if (clockBlock) {
      clockBlock.hidden = settings.showClock === false;
      clockBlock.dataset.clockStyle = settings.clockStyle || 'aurora';
    }
    if (secWrapEl) {
      secWrapEl.hidden = settings.showSeconds === false;
    }

    const gridEl = document.getElementById('bookmarkGrid');
    const catBarEl = document.getElementById('categoryBar');
    if (!gridEl || !catBarEl) return;

    gridEl.dataset.density = settings.cardDensity || 'standard';

    // 读取已缓存的图标状态（v2 含高清源与低清防糊标记），首帧直接放置零闪变
    let iconCache = {};
    try {
      iconCache = JSON.parse(localStorage.getItem('auratab_icon_cache_v2') || '{}') || {};
    } catch {
      iconCache = {};
    }

    const activeId = settings.activeCategoryId || vault.categories[0]?.id;
    const frequentList = vault.bookmarks
      .filter((b) => (b.visitCount || 0) > 0)
      .sort((a, b) => (b.visitCount || 0) - (a.visitCount || 0) || (b.lastVisitedAt || 0) - (a.lastVisitedAt || 0))
      .slice(0, 18);

    const showFrequent = Boolean(settings.showFrequentView) && frequentList.length > 0;
    const showRecent = Boolean(settings.showRecentView) && vault.bookmarks.length > 0;

    let effectiveActiveId = activeId;
    if (
      (effectiveActiveId === '__smart_frequent__' && !showFrequent) ||
      (effectiveActiveId === '__smart_recent__' && !showRecent)
    ) {
      effectiveActiveId = vault.categories[0]?.id;
    }

    // 同步首帧渲染分类胶囊占位（保持完全一致的高度与间距，避免任何重排）
    const catFrag = document.createDocumentFragment();
    if (showFrequent) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-tab is-smart-view${effectiveActiveId === '__smart_frequent__' ? ' is-active' : ''}`;
      btn.innerHTML = `<span class="cat-tab-icon"></span><span>常用</span><span class="cat-tab-count">${frequentList.length}</span>`;
      catFrag.appendChild(btn);
    }
    if (showRecent) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-tab is-smart-view${effectiveActiveId === '__smart_recent__' ? ' is-active' : ''}`;
      btn.innerHTML = `<span class="cat-tab-icon"></span><span>最近</span><span class="cat-tab-count">${Math.min(18, vault.bookmarks.length)}</span>`;
      catFrag.appendChild(btn);
    }
    for (const cat of vault.categories) {
      const count = vault.bookmarks.filter((b) => b.categoryId === cat.id).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-tab${cat.id === effectiveActiveId ? ' is-active' : ''}`;
      const iconSpan = document.createElement('span');
      iconSpan.className = 'cat-tab-icon';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = cat.name;
      const countSpan = document.createElement('span');
      countSpan.className = 'cat-tab-count';
      countSpan.textContent = String(count);
      btn.append(iconSpan, nameSpan, countSpan);
      catFrag.appendChild(btn);
    }
    catBarEl.appendChild(catFrag);

    // 同步首帧渲染当前激活分类下的全部书签卡片
    let list;
    if (effectiveActiveId === '__smart_frequent__') {
      list = frequentList;
    } else if (effectiveActiveId === '__smart_recent__') {
      list = [...vault.bookmarks].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 18);
    } else {
      list = vault.bookmarks
        .filter((b) => b.categoryId === effectiveActiveId)
        .sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : (a.order ?? 0) - (b.order ?? 0)));
    }

    const gridFrag = document.createDocumentFragment();
    for (const bm of list) {
      const card = document.createElement('a');
      card.className = 'bm-card';
      card.href = bm.url;
      card.draggable = false;

      const iconWrap = document.createElement('div');
      iconWrap.className = 'bm-icon-wrap';
      const img = document.createElement('img');
      img.className = 'bm-icon-img';
      img.alt = '';
      img.draggable = false;

      let cacheKey = bm.url;
      try {
        cacheKey = new URL(bm.url).href;
      } catch {
        // ignore
      }
      const cachedIcon = !bm.useArtIcon ? iconCache[cacheKey] : null;
      if (cachedIcon && cachedIcon.u) {
        img.src = cachedIcon.u;
        img.dataset.darkIcon = cachedIcon.d ? 'true' : 'false';
        img.dataset.lowRes = cachedIcon.l ? 'true' : 'false';
      }
      iconWrap.appendChild(img);

      const info = document.createElement('div');
      info.className = 'bm-info';
      const titleRow = document.createElement('div');
      titleRow.className = 'bm-title-row';
      if (bm.pinned) {
        const pinSpan = document.createElement('span');
        pinSpan.className = 'pin-indicator';
        pinSpan.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
        titleRow.appendChild(pinSpan);
      }
      const titleEl = document.createElement('span');
      titleEl.className = 'bm-title';
      titleEl.textContent = bm.title;
      titleRow.appendChild(titleEl);

      const subEl = document.createElement('div');
      subEl.className = 'bm-subtitle';
      let hostText = bm.url;
      try {
        hostText = new URL(bm.url).host.replace(/^www\./, '');
      } catch {
        // ignore
      }
      subEl.textContent = bm.note || hostText;

      info.append(titleRow, subEl);
      card.append(iconWrap, info);
      gridFrag.appendChild(card);
    }
    gridEl.appendChild(gridFrag);
  } catch {
    // 同步首帧预渲染出现任何异常时安全静默交由 newtab.js 主逻辑渲染
  }
})();
