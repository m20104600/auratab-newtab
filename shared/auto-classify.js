/**
 * 灵签主页 AuraTab — 纯本地多维智能自动分类引擎 (0ms 离线响应)
 *
 * 核心能力：
 * 1. 网络与设备拓扑识别（RFC1918 私网 IP、localhost、内网后缀、同主机 IP 聚合、多级公共后缀主域名提取）
 * 2. 八大通用领域特征词典（域名词典 + 端口指纹 + URL 架构路径特征 + 标题语义权重）
 * 3. “磁铁分类”自定义规则匹配 + 同域名/同主机历史归类亲和记忆 (Affinity Learning)
 * 4. 四大存量分群沙盘计划生成器（用途领域 / 网络与主机设备 / 同源站点聚合 / 仅归入现有分类）
 * 5. 日常新增收藏（Popup / 右键 / Alt+S / 新建窗口）毫秒级智能分类推荐器
 */

import { sanitizeUrl } from './storage.js';

export const SMART_VIEW_IDS = {
  FREQUENT: '__smart_frequent__',
  RECENT: '__smart_recent__'
};

/**
 * 内置通用特征标签库（既用于自动分类评分，也供用户在分类编辑弹窗中一键勾选绑定“磁铁规则”）
 */
export const BUILTIN_TOPICS = {
  lan: {
    id: 'lan',
    label: '局域网 / 内网设备',
    defaultCategoryName: '内网服务',
    icon: 'server',
    nameHints: ['内网', '局域网', '本地', 'nas', 'homelab', '家庭网络', '家庭服务']
  },
  pt: {
    id: 'pt',
    label: 'PT 站点与种子',
    defaultCategoryName: 'PT 站点',
    icon: 'layers',
    nameHints: ['pt', 'pt站', '种子', 'tracker', 'bt'],
    domains: [
      'm-team.cc', 'm-team.io', 'kp.m-team.cc', 'chdbits.co', 'ptchdbits.co',
      'hdsky.me', 'hdchina.org', 'totheglory.im', 'springsunday.net', 'ourbits.club',
      'audiences.me', 'pterclub.com', 'lemonhd.org', 'pthome.net', 'hdhome.org',
      'beitai.pt', 'keepfrds.com', 'pt.keepfrds.com', 'u2.dmhy.org', 'open.cd',
      'dicmusic.com', 'club.hares.top', 'hdarea.club', 'hdcity.city', 'hdtime.org',
      'pt.btschool.club', 'pttime.org', 'hdfans.org', 'pt.soulvoice.club', 'nicept.net',
      'joyhd.net', 'piggo.me', 'ubits.club', 'zmpt.cc', 'carpt.net', 'agsvpt.com',
      'rousi.zip', 'leaves.red', 'qingwapt.com', 'hhanclub.top', 'hdroute.org',
      'tjupt.org', 'byr.pt', 'npupt.com', 'hudbt.hust.edu.cn', 'nanyangpt.com',
      'pt.sjtu.edu.cn', 'hddolby.com', 'hdatmos.club', 'hdvideo.one', 'zhuque.in',
      'sharkpt.net', 'cyanbug.net', 'pandapt.net', 'ultrahd.net', '1ptba.com',
      '52pt.site', 'discfan.net', 'oshen.win', 'dragonhd.xyz', 'okpt.net',
      'broadcasthe.net', 'passthepopcorn.me', 'karagarga.in', 'redacted.sh',
      'orpheus.network', 'hdbits.org', 'blutopia.cc', 'aither.cc', 'beyond-hd.me',
      'avistaz.to', 'cinemaz.to', 'privatehd.to', 'gazellegames.net', 'jpopsuki.eu',
      'myanonamouse.net', 'anthelion.me', 'iptorrents.com', 'torrentleech.org', 'filelist.io'
    ],
    pathPatterns: [
      '/torrents.php', '/special.php', '/browse.php', '/offers.php', '/usercp.php',
      '/mybonus.php', '/details.php'
    ],
    keywords: [
      'm-team', 'mteam', 'chdbits', 'hdsky', 'hdchina', 'totheglory', 'ttg',
      'springsunday', 'ssd-pt', 'ourbits', 'audiences', 'pterclub', 'lemonhd',
      'pthome', 'hdhome', 'keepfrds', 'opencd', 'hdfans', 'hddolby', 'zhuque',
      'broadcasthenet', 'passthepopcorn', 'karagarga', 'hdbits', 'blutopia',
      'beyond-hd', 'avistaz', 'privatehd', 'browse torrents', ':: 种子',
      'powered by nexusphp', 'nexusphp', 'hdr-资源区', 'pt站', '种子列表', '魔力值'
    ]
  },
  ai: {
    id: 'ai',
    label: 'AI 与大模型',
    defaultCategoryName: 'AI 与智能',
    icon: 'cpu',
    nameHints: ['ai', '智能', '大模型', '模型', 'gpt', 'llm', 'api'],
    domains: [
      'chatgpt.com', 'openai.com', 'claude.ai', 'anthropic.com', 'gemini.google.com',
      'aistudio.google.com', 'perplexity.ai', 'deepseek.com', 'moonshot.cn', 'doubao.com',
      'aliyun.com', 'huggingface.co', 'poe.com', 'coze.com', 'coze.cn', 'dify.ai',
      'siliconflow.cn', 'openrouter.ai', 'midjourney.com', 'civitai.com', 'replicate.com', 'cursor.com'
    ],
    pathPatterns: [
      '/console/personal', '/console/token', '/console/log', '/tokenfactory', '/v1/chat'
    ],
    keywords: [
      'chatgpt', 'claude', 'gemini', 'deepseek', 'openai', 'anthropic', 'llm', 'gpt',
      '大模型', '模型', '智能体', 'agent', 'token', 'api', '公益站',
      '中转', 'codex', 'copilot', 'prompt', '人工智能'
    ]
  },
  dev: {
    id: 'dev',
    label: '开发与代码',
    defaultCategoryName: '开发技术',
    icon: 'code',
    nameHints: ['开发', '代码', '编程', '技术', '前端', '后端', '研发', 'dev', 'code'],
    domains: [
      'github.com', 'github.io', 'gitlab.com', 'gitee.com', 'bitbucket.org',
      'stackoverflow.com', 'juejin.cn', 'npmjs.com', 'pypi.org', 'crates.io',
      'pkg.go.dev', 'developer.mozilla.org', 'vercel.com', 'netlify.com',
      'cloudflare.com', 'docker.com', 'kubernetes.io', 'leetcode.cn', 'leetcode.com',
      'csdn.net', 'cnblogs.com', 'segmentfault.com', 'oschina.net', 'developer.amd.com',
      'w3school.com.cn', 'runoob.com', 'rust-lang.org', 'nodejs.org', 'vuejs.org', 'react.dev'
    ],
    pathPatterns: ['/repos', '/pulls', '/issues', '/docs/api'],
    keywords: [
      'github', 'gitlab', 'git', 'mdn', '开发', '技术文档', '代码', '开源', '编程',
      'docker', 'kubernetes', '前端', '后端', '算法', '架构', 'sdk', 'cli', '编译器'
    ]
  },
  ops: {
    id: 'ops',
    label: '运维与控制面板',
    defaultCategoryName: '运维与面板',
    icon: 'server',
    nameHints: ['运维', '面板', '路由', '服务器', '监控', '控制台', 'ops', 'server'],
    domains: [
      'synology.com', 'ikuai8.com', 'openwrt.org', 'tailscale.com', 'zerotier.com',
      '1panel.cn', 'bt.cn', 'grafana.com', 'prometheus.io', 'portainer.io', 'proxmox.com'
    ],
    ports: [
      '5000', '5001', '5700', '8123', '9090', '8081', '16601', '16602',
      '8099', '1984', '8780', '3000', '3005', '9000', '8006'
    ],
    pathPatterns: ['/crontab', '/hacs/', '/ui/metacubexd', '/#/proxies', '/#/system-overview'],
    keywords: [
      'synology', '群晖', 'ikuai', '爱快', 'openwrt', '路由器', '无线路由器',
      'home assistant', 'hacs', '青龙', 'metacubexd', 'clash', 'lucky', 'halo',
      'go2rtc', '软路由', '网关', '服务面板', '仪表盘', '定时任务', 'crontab', '节点', '代理'
    ]
  },
  media: {
    id: 'media',
    label: '影音与下载娱乐',
    defaultCategoryName: '影音与娱乐',
    icon: 'film',
    nameHints: ['影音', '视频', '音乐', '娱乐', '电影', '下载', '流媒体', '游戏', 'media'],
    domains: [
      'youtube.com', 'youtu.be', 'bilibili.com', 'netflix.com', 'spotify.com',
      'music.163.com', 'y.qq.com', 'v.qq.com', 'iqiyi.com', 'youku.com',
      'twitch.tv', 'douyin.com', 'tiktok.com', 'plex.tv', 'emby.media',
      'jellyfin.org', 'themoviedb.org', 'douban.com', 'steampowered.com',
      'epicgames.com'
    ],
    ports: ['32400', '8096', '8097', '8091', '9091', '9093', '6800'],
    pathPatterns: ['/transmission/web', '/web/index.html#!/'],
    keywords: [
      'youtube', '哔哩哔哩', 'bilibili', 'plex', 'jellyfin', 'emby',
      'qbittorrent', 'transmission', 'iyuu', 'iyuuplus', '电影', '视频', '影视',
      '音乐', '动漫', '番剧', '直播', '种子', '下载', '游戏'
    ]
  },
  community: {
    id: 'community',
    label: '社区论坛与资讯',
    defaultCategoryName: '社区与资讯',
    icon: 'message',
    nameHints: ['社区', '论坛', '资讯', '阅读', '文章', '博客', '社交', '微博', '知乎'],
    domains: [
      'linux.do', 'v2ex.com', 'reddit.com', 'news.ycombinator.com', 'x.com',
      'twitter.com', 'zhihu.com', 'weibo.com', 'tieba.baidu.com', 'nga.cn',
      'chiphell.com', 'nodeseek.com', 'hostloc.com', 'mp.weixin.qq.com',
      'sspai.com', '36kr.com', '9gag.com', 'medium.com', 'substack.com'
    ],
    pathPatterns: ['/t/topic/'],
    keywords: [
      'linux do', 'v2ex', '论坛', '社区', '知乎', '微博', '贴吧', '资讯',
      '新闻', '公众号', '博客', '热榜', '讨论', '指南'
    ]
  },
  design: {
    id: 'design',
    label: '设计创意与视觉',
    defaultCategoryName: '设计灵感',
    icon: 'palette',
    nameHints: ['设计', '创意', '灵感', '素材', '视觉', '摄影', '图标', 'design', 'ui'],
    domains: [
      'figma.com', 'dribbble.com', 'behance.net', 'pinterest.com', 'unsplash.com',
      'pexels.com', '500px.com', 'pixiv.net', 'iconfont.cn', 'canva.com',
      'huaban.com', 'zcool.com.cn', 'framer.com', 'awwwards.com'
    ],
    pathPatterns: [],
    keywords: [
      'figma', 'dribbble', 'behance', '设计', '图标', '插画', '摄影',
      '配色', '字体', '素材', '画板', '500px', '视觉'
    ]
  },
  tools: {
    id: 'tools',
    label: '效率工具与综合',
    defaultCategoryName: '效率与工具',
    icon: 'tool',
    nameHints: ['工具', '效率', '办公', '常用', '资源', '搜索', '生活', '商城', '综合'],
    domains: [
      'google.com', 'bing.com', 'baidu.com', 'duckduckgo.com', 'notion.so',
      'feishu.cn', 'yuque.com', 'wolai.com', 'chrome.google.com',
      'chromewebstore.google.com', 'deepl.com'
    ],
    pathPatterns: ['/webstore/'],
    keywords: [
      '搜索', '邮箱', 'gmail', '云盘', '网盘', '笔记', '扩展商店', '录屏',
      'recorder', '商城', 'market', '资源网', '翻译', '工具', '个人设置', '用户中心'
    ]
  }
};

const MULTI_PART_TLDS = new Set([
  'com.cn', 'net.cn', 'org.cn', 'gov.cn', 'edu.cn',
  'co.uk', 'org.uk', 'co.jp', 'ne.jp', 'com.hk', 'com.tw',
  'us.ci', 'eu.org'
]);

/**
 * 深度解析 URL 的网络拓扑与域名层级特征
 */
export function analyzeUrlTopology(rawUrl) {
  let u;
  try {
    u = new URL(sanitizeUrl(rawUrl));
  } catch {
    return {
      valid: false,
      hostname: '',
      port: '',
      pathname: '',
      fullPath: '',
      isLan: false,
      isIp: false,
      subnet: '',
      rootDomain: ''
    };
  }

  const hostname = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const port = u.port || '';
  const pathname = u.pathname.toLowerCase();
  const fullPath = `${u.pathname}${u.search}${u.hash}`.toLowerCase();

  // IPv4 检测与 RFC1918 私网判定
  const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  let isIp = false;
  let isPrivateIpv4 = false;
  let subnet = '';

  if (ipv4Match) {
    const [a, b, c, d] = ipv4Match.slice(1).map(Number);
    if ([a, b, c, d].every((n) => n >= 0 && n <= 255)) {
      isIp = true;
      subnet = `${a}.${b}.${c}.x`;
      if (
        a === 10 ||
        a === 127 ||
        a === 0 ||
        (a === 192 && b === 168) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 169 && b === 254)
      ) {
        isPrivateIpv4 = true;
      }
    }
  }

  const isLocalHostName =
    hostname === 'localhost' ||
    hostname === '::1' ||
    hostname.startsWith('fe80:') ||
    hostname.startsWith('fc') ||
    hostname.startsWith('fd') ||
    (!hostname.includes('.') && hostname.length > 0) ||
    /\.(local|lan|internal|home|nas|intranet|corp)$/i.test(hostname);

  const isLan = isPrivateIpv4 || isLocalHostName;

  // 提取主域名 (Root Domain, e.g. sub.linux.do -> linux.do, dev.amd.com.cn -> amd.com.cn)
  let rootDomain = hostname;
  if (!isIp && !isLan && hostname.includes('.')) {
    const parts = hostname.replace(/^www\./, '').split('.');
    if (parts.length >= 3) {
      const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
      if (MULTI_PART_TLDS.has(lastTwo)) {
        rootDomain = parts.slice(-3).join('.');
      } else {
        rootDomain = parts.slice(-2).join('.');
      }
    } else {
      rootDomain = parts.join('.');
    }
  }

  return {
    valid: true,
    hostname,
    port,
    pathname,
    fullPath,
    isLan,
    isIp,
    subnet,
    rootDomain
  };
}

/**
 * 计算单条书签在内置特定 Topic 上的匹配得分与命中原因
 */
export function scoreBookmarkAgainstTopic(bookmark, topicId, topo = null) {
  const topic = BUILTIN_TOPICS[topicId];
  if (!topic) return { score: 0, reason: '' };

  const t = topo || analyzeUrlTopology(bookmark.url);
  if (!t.valid) return { score: 0, reason: '' };

  if (topicId === 'lan') {
    return t.isLan
      ? { score: 25, reason: `局域网主机 (${t.hostname})` }
      : { score: 0, reason: '' };
  }

  let score = 0;
  let topReason = '';

  // 1. 域名精准/后缀命中 (+14 分)
  if (Array.isArray(topic.domains)) {
    for (const d of topic.domains) {
      if (t.hostname === d || t.hostname.endsWith(`.${d}`) || t.rootDomain === d) {
        score += 14;
        topReason = `知名站点 (${t.rootDomain})`;
        break;
      }
    }
  }

  // 2. 端口指纹命中 (+11 分)
  if (t.port && Array.isArray(topic.ports) && topic.ports.includes(t.port)) {
    score += 11;
    if (!topReason) topReason = `服务端口 (:${t.port})`;
  }

  // 3. URL 路径架构指纹命中 (+10 分)
  if (Array.isArray(topic.pathPatterns)) {
    for (const pat of topic.pathPatterns) {
      if (t.fullPath.includes(pat)) {
        score += 10;
        if (!topReason) topReason = `路径特征 (${pat})`;
        break;
      }
    }
  }

  // 4. 标题与备注关键词加权 (+6 分/词，封顶 +14)
  const textBlob = `${bookmark.title || ''} ${bookmark.note || ''}`.toLowerCase();
  if (Array.isArray(topic.keywords) && textBlob.trim()) {
    let kwScore = 0;
    for (const kw of topic.keywords) {
      if (textBlob.includes(kw.toLowerCase())) {
        kwScore += 6;
        if (!topReason) topReason = `语义特征 (${kw})`;
        if (kwScore >= 14) break;
      }
    }
    score += kwScore;
  }

  // 内网服务未命中影音等其他专用端口时，对 ops (运维与面板) 给予拓扑加权
  if (topicId === 'ops' && t.isLan && score === 0) {
    score += 7;
    topReason = `内网控制端 (${t.hostname})`;
  }

  return { score, reason: topReason };
}

/**
 * 检测单条书签是否命中某个分类配置的自定义“磁铁规则” (rules)
 */
export function matchCategoryCustomRules(bookmark, category, topo = null) {
  const rules = category?.rules;
  if (!rules) return { matched: false, score: 0, reason: '' };

  const t = topo || analyzeUrlTopology(bookmark.url);
  const fullUrlLower = String(bookmark.url || '').toLowerCase();
  const textLower = `${bookmark.title || ''} ${bookmark.note || ''}`.toLowerCase();

  // 1. 自定义域名 / IP 前缀匹配（最高优先级）
  if (Array.isArray(rules.domains)) {
    for (const pattern of rules.domains) {
      const p = pattern.toLowerCase().trim();
      if (!p) continue;
      if (t.hostname.includes(p) || fullUrlLower.includes(p)) {
        return { matched: true, score: 35, reason: `规则域名 (${pattern})` };
      }
    }
  }

  // 2. 自定义标题 / 备注关键词匹配
  if (Array.isArray(rules.keywords)) {
    for (const kw of rules.keywords) {
      const k = kw.toLowerCase().trim();
      if (!k) continue;
      if (textLower.includes(k) || fullUrlLower.includes(k)) {
        return { matched: true, score: 30, reason: `规则关键词 (${kw})` };
      }
    }
  }

  // 3. 分类绑定的内置特征包标签 (topics)
  if (Array.isArray(rules.topics) && rules.topics.length > 0) {
    let bestScore = 0;
    let bestReason = '';
    for (const topicId of rules.topics) {
      const res = scoreBookmarkAgainstTopic(bookmark, topicId, t);
      if (res.score > bestScore) {
        bestScore = res.score;
        bestReason = res.reason || BUILTIN_TOPICS[topicId]?.label || '';
      }
    }
    if (bestScore >= 6) {
      return { matched: true, score: bestScore + 5, reason: `绑定领域 · ${bestReason}` };
    }
  }

  return { matched: false, score: 0, reason: '' };
}

/**
 * 根据分类名称智能推断其潜在对应的内置 Topic ID
 */
function inferTopicsFromCategoryName(categoryName) {
  const lower = String(categoryName || '').toLowerCase();
  const matched = [];
  for (const [topicId, def] of Object.entries(BUILTIN_TOPICS)) {
    if (def.nameHints?.some((hint) => lower.includes(hint.toLowerCase()))) {
      matched.push(topicId);
    }
  }
  return matched;
}

/**
 * 构建“同域名/同主机 -> 现有分类”历史亲和度索引 (Affinity Map)
 */
function buildDomainAffinityMap(bookmarks, excludeIds = new Set()) {
  // sourceKey -> Map<categoryId, count>
  const freq = new Map();

  for (const bm of bookmarks) {
    if (excludeIds.has(bm.id)) continue;
    const t = analyzeUrlTopology(bm.url);
    const key = t.isLan ? t.hostname : t.rootDomain;
    if (!key) continue;

    if (!freq.has(key)) freq.set(key, new Map());
    const catCounts = freq.get(key);
    catCounts.set(bm.categoryId, (catCounts.get(bm.categoryId) || 0) + 1);
  }

  const affinity = new Map();
  for (const [key, catCounts] of freq.entries()) {
    let bestCatId = '';
    let maxCount = 0;
    for (const [catId, cnt] of catCounts.entries()) {
      if (cnt > maxCount) {
        maxCount = cnt;
        bestCatId = catId;
      }
    }
    if (bestCatId) {
      affinity.set(key, { categoryId: bestCatId, count: maxCount });
    }
  }
  return affinity;
}

/**
 * 日常新增收藏时：毫秒级为单条网页智能推荐最匹配的现有分类
 * 供 Popup 弹窗、主页添加弹窗、网页右键收藏与 Alt+S 快捷键联动调用
 */
export function recommendCategoryForBookmark(vault, { url, title = '', note = '' }) {
  if (!vault || !Array.isArray(vault.categories) || vault.categories.length === 0) {
    return null;
  }

  const fallbackCat =
    vault.categories.find((c) => c.id === vault.settings?.activeCategoryId) ||
    vault.categories[0];

  const cleanUrl = sanitizeUrl(url);
  if (!cleanUrl) {
    return { categoryId: fallbackCat.id, categoryName: fallbackCat.name, reason: '', isSmart: false };
  }

  const probe = { url: cleanUrl, title, note };
  const topo = analyzeUrlTopology(cleanUrl);

  // L1. 匹配各分类显式配置的“磁铁规则”
  let bestRuleCat = null;
  let bestRuleScore = 0;
  let bestRuleReason = '';

  for (const cat of vault.categories) {
    const m = matchCategoryCustomRules(probe, cat, topo);
    if (m.matched && m.score > bestRuleScore) {
      bestRuleScore = m.score;
      bestRuleCat = cat;
      bestRuleReason = m.reason;
    }
  }
  if (bestRuleCat) {
    return {
      categoryId: bestRuleCat.id,
      categoryName: bestRuleCat.name,
      reason: bestRuleReason,
      isSmart: true
    };
  }

  // L2. 同域名 / 同内网主机历史亲和记忆
  const sourceKey = topo.isLan ? topo.hostname : topo.rootDomain;
  if (sourceKey) {
    const affinityMap = buildDomainAffinityMap(vault.bookmarks);
    const hit = affinityMap.get(sourceKey);
    if (hit) {
      const cat = vault.categories.find((c) => c.id === hit.categoryId);
      // 若该分类并非容纳所有未整理书签的大杂烩首分类，或已有多个同源项，直接命中亲和推荐
      if (cat && (cat.order > 0 || hit.count >= 2)) {
        return {
          categoryId: cat.id,
          categoryName: cat.name,
          reason: `同源站点记忆 (${sourceKey})`,
          isSmart: true
        };
      }
    }
  }

  // L3. 根据现有分类名称推断语义并计算匹配分
  let bestSemanticCat = null;
  let bestSemanticScore = 0;
  let bestSemanticReason = '';

  for (const cat of vault.categories) {
    const inferredTopics = inferTopicsFromCategoryName(cat.name);
    for (const topicId of inferredTopics) {
      const res = scoreBookmarkAgainstTopic(probe, topicId, topo);
      if (res.score >= 6 && res.score > bestSemanticScore) {
        bestSemanticScore = res.score;
        bestSemanticCat = cat;
        bestSemanticReason = res.reason || BUILTIN_TOPICS[topicId]?.label || '语义匹配';
      }
    }
  }

  if (bestSemanticCat) {
    return {
      categoryId: bestSemanticCat.id,
      categoryName: bestSemanticCat.name,
      reason: bestSemanticReason,
      isSmart: true
    };
  }

  return {
    categoryId: fallbackCat.id,
    categoryName: fallbackCat.name,
    reason: '',
    isSmart: false
  };
}

/**
 * 友好格式化主域名作为聚合组名 (e.g. linux.do -> LINUX DO, github.com -> GitHub)
 */
function formatDomainGroupTitle(key, isLan) {
  if (isLan) {
    return `内网主机 (${key})`;
  }
  const wellKnown = {
    'github.com': 'GitHub',
    'linux.do': 'LINUX DO',
    'v2ex.com': 'V2EX',
    'bilibili.com': '哔哩哔哩',
    'youtube.com': 'YouTube',
    'weixin.qq.com': '微信公众号',
    'qq.com': '腾讯服务',
    'google.com': 'Google 服务'
  };
  if (wellKnown[key]) return wellKnown[key];
  const mainLabel = key.split('.')[0] || key;
  return mainLabel.length <= 4
    ? mainLabel.toUpperCase()
    : mainLabel.charAt(0).toUpperCase() + mainLabel.slice(1);
}

/**
 * 为存量书签生成可视化沙盘预览计划 (不会直接修改存储)
 *
 * @param {Object} vault
 * @param {Object} options
 * @param {'purpose'|'network'|'domain'|'existing'} options.dimension 四大分类维度视角
 * @param {'current'|'all'} options.scope 整理范围
 * @param {string} options.currentCategoryId 当前分类 ID
 * @param {boolean} options.skipPinned 是否跳过已置顶书签
 * @param {boolean} options.splitLanByHost 在 network 维度下是否按不同内网主机 IP 进一步拆组
 */
export function generateAutoClassifyPlan(
  vault,
  {
    dimension = 'purpose',
    scope = 'current',
    currentCategoryId = '',
    skipPinned = true,
    splitLanByHost = false
  } = {}
) {
  const candidates = vault.bookmarks.filter((bm) => {
    if (skipPinned && bm.pinned) return false;
    if (scope === 'current' && currentCategoryId) {
      return bm.categoryId === currentCategoryId;
    }
    return true;
  });

  const candidateIds = new Set(candidates.map((b) => b.id));
  const currentCatMap = new Map(vault.categories.map((c) => [c.id, c]));

  // groupKey -> { key, name, icon, existingCategoryId, rules, items: [] }
  const groupsMap = new Map();

  function ensureTargetGroup({ key, name, icon = 'folder', existingCategoryId = '', rules = null }) {
    if (!groupsMap.has(key)) {
      let matchedExisting = existingCategoryId
        ? vault.categories.find((c) => c.id === existingCategoryId)
        : null;
      if (!matchedExisting) {
        matchedExisting = vault.categories.find(
          (c) => c.name.trim().toLowerCase() === name.trim().toLowerCase()
        );
      }
      groupsMap.set(key, {
        key,
        name: matchedExisting ? matchedExisting.name : name,
        icon: matchedExisting ? matchedExisting.icon : icon,
        isNewCategory: !matchedExisting,
        existingCategoryId: matchedExisting ? matchedExisting.id : '',
        rules,
        items: []
      });
    }
    return groupsMap.get(key);
  }

  /* ==================== 维度 1：按用途与行业领域 (purpose) ==================== */
  if (dimension === 'purpose') {
    const PURPOSE_ORDER = ['pt', 'ai', 'dev', 'ops', 'media', 'community', 'design', 'tools'];

    // 若现有分类已存在高度吻合的语义分类（如「AI 效率」「开发技术」「设计灵感」），优先映射到该已有分类名避免建重复分类
    // 每个现有分类只绑定其显式声明的 topics，或名称推断出的主领域，避免「AI 效率」同时占用 ai 和 tools
    const topicToExistingCat = new Map();
    for (const cat of vault.categories) {
      if (cat.id === 'cat_featured' || cat.name === '常用精选') continue;
      const explicitTopics = cat.rules?.topics || [];
      const targetTopics = explicitTopics.length > 0
        ? explicitTopics
        : inferTopicsFromCategoryName(cat.name).slice(0, 1);
      for (const tId of targetTopics) {
        if (!topicToExistingCat.has(tId)) {
          topicToExistingCat.set(tId, cat);
        }
      }
    }

    for (const bm of candidates) {
      const topo = analyzeUrlTopology(bm.url);

      // 先看是否命中用户手动设置的硬性域名/关键词规则
      let customHitCat = null;
      let customReason = '';
      for (const cat of vault.categories) {
        const hasExplicitRule =
          (cat.rules?.domains?.length || 0) > 0 || (cat.rules?.keywords?.length || 0) > 0;
        if (!hasExplicitRule) continue;
        const m = matchCategoryCustomRules(bm, cat, topo);
        if (m.matched) {
          customHitCat = cat;
          customReason = m.reason;
          break;
        }
      }

      if (customHitCat) {
        const grp = ensureTargetGroup({
          key: `cat_${customHitCat.id}`,
          name: customHitCat.name,
          icon: customHitCat.icon,
          existingCategoryId: customHitCat.id
        });
        grp.items.push({
          bookmark: bm,
          fromCategoryName: currentCatMap.get(bm.categoryId)?.name || '',
          willMove: bm.categoryId !== customHitCat.id,
          reason: customReason
        });
        continue;
      }

      // 评测 7 大用途领域得分
      let bestTopic = 'tools';
      let bestScore = 0;
      let bestReason = '通用网站归档';

      for (const topicId of PURPOSE_ORDER) {
        const { score, reason } = scoreBookmarkAgainstTopic(bm, topicId, topo);
        if (score > bestScore) {
          bestScore = score;
          bestTopic = topicId;
          bestReason = reason;
        }
      }

      const def = BUILTIN_TOPICS[bestTopic];
      const existingCat = topicToExistingCat.get(bestTopic);
      const grp = ensureTargetGroup({
        key: `topic_${bestTopic}`,
        name: existingCat ? existingCat.name : def.defaultCategoryName,
        icon: existingCat ? existingCat.icon : def.icon,
        existingCategoryId: existingCat ? existingCat.id : '',
        rules: { topics: [bestTopic], domains: [], keywords: [] }
      });

      const willMove = existingCat ? bm.categoryId !== existingCat.id : true;
      grp.items.push({
        bookmark: bm,
        fromCategoryName: currentCatMap.get(bm.categoryId)?.name || '',
        willMove,
        reason: bestReason
      });
    }
  }

  /* ==================== 维度 2：按网络与主机设备 (network) ==================== */
  else if (dimension === 'network') {
    // 统计内网各主机 IP 的书签数量，用于可选的同主机独立成组
    const lanHostCounts = new Map();
    for (const bm of candidates) {
      const t = analyzeUrlTopology(bm.url);
      if (t.isLan && t.hostname) {
        lanHostCounts.set(t.hostname, (lanHostCounts.get(t.hostname) || 0) + 1);
      }
    }

    for (const bm of candidates) {
      const t = analyzeUrlTopology(bm.url);
      if (t.isLan) {
        const hostCnt = lanHostCounts.get(t.hostname) || 0;
        if (splitLanByHost && hostCnt >= 2) {
          const grp = ensureTargetGroup({
            key: `lan_host_${t.hostname}`,
            name: `主机 ${t.hostname}`,
            icon: 'server',
            rules: { topics: [], domains: [t.hostname], keywords: [] }
          });
          grp.items.push({
            bookmark: bm,
            fromCategoryName: currentCatMap.get(bm.categoryId)?.name || '',
            willMove: grp.existingCategoryId ? bm.categoryId !== grp.existingCategoryId : true,
            reason: `同主机服务 (${hostCnt} 项)`
          });
        } else {
          const grp = ensureTargetGroup({
            key: 'net_lan',
            name: splitLanByHost ? '其他内网设备' : '内网服务',
            icon: 'server',
            rules: { topics: ['lan'], domains: [], keywords: [] }
          });
          grp.items.push({
            bookmark: bm,
            fromCategoryName: currentCatMap.get(bm.categoryId)?.name || '',
            willMove: grp.existingCategoryId ? bm.categoryId !== grp.existingCategoryId : true,
            reason: `局域网地址 (${t.hostname})`
          });
        }
      } else {
        const grp = ensureTargetGroup({
          key: 'net_wan',
          name: '外网网站',
          icon: 'globe',
          rules: null
        });
        grp.items.push({
          bookmark: bm,
          fromCategoryName: currentCatMap.get(bm.categoryId)?.name || '',
          willMove: grp.existingCategoryId ? bm.categoryId !== grp.existingCategoryId : true,
          reason: `公网域名 (${t.rootDomain || t.hostname})`
        });
      }
    }
  }

  /* ==================== 维度 3：按站点来源与同源聚合 (domain) ==================== */
  else if (dimension === 'domain') {
    const sourceBuckets = new Map();
    for (const bm of candidates) {
      const t = analyzeUrlTopology(bm.url);
      const sourceKey = t.isLan ? t.hostname : (t.rootDomain || t.hostname);
      if (!sourceBuckets.has(sourceKey)) {
        sourceBuckets.set(sourceKey, { isLan: t.isLan, list: [] });
      }
      sourceBuckets.get(sourceKey).list.push({ bm, t });
    }

    for (const [sourceKey, bucket] of sourceBuckets.entries()) {
      if (bucket.list.length >= 2 && sourceKey) {
        const title = formatDomainGroupTitle(sourceKey, bucket.isLan);
        const grp = ensureTargetGroup({
          key: `src_${sourceKey}`,
          name: title,
          icon: bucket.isLan ? 'server' : 'layers',
          rules: { topics: [], domains: [sourceKey], keywords: [] }
        });
        for (const { bm } of bucket.list) {
          grp.items.push({
            bookmark: bm,
            fromCategoryName: currentCatMap.get(bm.categoryId)?.name || '',
            willMove: grp.existingCategoryId ? bm.categoryId !== grp.existingCategoryId : true,
            reason: `同源聚合 (${bucket.list.length} 条来自 ${sourceKey})`
          });
        }
      } else {
        for (const { bm, t } of bucket.list) {
          const fallbackKey = t.isLan ? 'src_other_lan' : 'src_other_wan';
          const fallbackName = t.isLan ? '零散内网节点' : '综合精选站点';
          const grp = ensureTargetGroup({
            key: fallbackKey,
            name: fallbackName,
            icon: t.isLan ? 'server' : 'compass',
            rules: null
          });
          grp.items.push({
            bookmark: bm,
            fromCategoryName: currentCatMap.get(bm.categoryId)?.name || '',
            willMove: grp.existingCategoryId ? bm.categoryId !== grp.existingCategoryId : true,
            reason: t.isLan ? '独立内网地址' : '独立域名站点'
          });
        }
      }
    }
  }

  /* ==================== 维度 4：仅归入我现有的分类 (existing) ==================== */
  else if (dimension === 'existing') {
    // 预先确保所有现有分类都可作为目标选择项
    for (const cat of vault.categories) {
      ensureTargetGroup({
        key: `exist_${cat.id}`,
        name: cat.name,
        icon: cat.icon,
        existingCategoryId: cat.id
      });
    }

    const affinityMap = buildDomainAffinityMap(vault.bookmarks, candidateIds);

    for (const bm of candidates) {
      const topo = analyzeUrlTopology(bm.url);
      let chosenCat = null;
      let chosenReason = '';
      let bestScore = 0;

      // 1. 现有分类的自定义磁铁规则
      for (const cat of vault.categories) {
        const m = matchCategoryCustomRules(bm, cat, topo);
        if (m.matched && m.score > bestScore) {
          bestScore = m.score;
          chosenCat = cat;
          chosenReason = m.reason;
        }
      }

      // 2. 非待整理书签中的同域名亲和记忆
      if (!chosenCat) {
        const sKey = topo.isLan ? topo.hostname : topo.rootDomain;
        const aff = sKey ? affinityMap.get(sKey) : null;
        if (aff) {
          chosenCat = currentCatMap.get(aff.categoryId) || null;
          chosenReason = `同站点亲和 (${sKey})`;
        }
      }

      // 3. 现有分类名称语义匹配
      if (!chosenCat) {
        for (const cat of vault.categories) {
          const topics = inferTopicsFromCategoryName(cat.name);
          for (const topicId of topics) {
            const res = scoreBookmarkAgainstTopic(bm, topicId, topo);
            if (res.score >= 6 && res.score > bestScore) {
              bestScore = res.score;
              chosenCat = cat;
              chosenReason = res.reason || BUILTIN_TOPICS[topicId]?.label || '分类名语义匹配';
            }
          }
        }
      }

      if (!chosenCat) {
        chosenCat = currentCatMap.get(bm.categoryId) || vault.categories[0];
        chosenReason = '未命中其他分类特征 · 保持原位';
      }

      const grp = groupsMap.get(`exist_${chosenCat.id}`);
      grp.items.push({
        bookmark: bm,
        fromCategoryName: currentCatMap.get(bm.categoryId)?.name || '',
        willMove: bm.categoryId !== chosenCat.id,
        reason: chosenReason
      });
    }
  }

  // 汇总并按组内条目数降序排列（仅保留有书签的组，同时收集所有可选目标组供前端下拉改派）
  const allTargetOptions = Array.from(groupsMap.values()).map((g) => ({
    key: g.key,
    name: g.name,
    icon: g.icon,
    isNewCategory: g.isNewCategory,
    existingCategoryId: g.existingCategoryId,
    rules: g.rules
  }));

  // 也将用户当前其他现有分类补充进可选下拉列表，方便用户在预览沙盘自由改派到任意现有分类
  for (const cat of vault.categories) {
    const alreadyIn = allTargetOptions.some(
      (opt) => opt.existingCategoryId === cat.id || opt.name.toLowerCase() === cat.name.toLowerCase()
    );
    if (!alreadyIn) {
      allTargetOptions.push({
        key: `manual_exist_${cat.id}`,
        name: cat.name,
        icon: cat.icon,
        isNewCategory: false,
        existingCategoryId: cat.id,
        rules: null
      });
    }
  }

  const activeGroups = Array.from(groupsMap.values())
    .filter((g) => g.items.length > 0)
    .sort((a, b) => b.items.length - a.items.length);

  const totalCandidates = candidates.length;
  const totalMoving = activeGroups.reduce(
    (sum, g) => sum + g.items.filter((it) => it.willMove).length,
    0
  );

  return {
    dimension,
    scope,
    totalCandidates,
    totalMoving,
    groups: activeGroups,
    targetOptions: allTargetOptions
  };
}

/**
 * 从平铺的浏览器原生书签中按预设主题（如 PT 站点、内网服务、AI）或自定义关键词精准筛选
 */
export function scanNativeBookmarksByFilter(flatBookmarks, { preset = 'pt', customKeyword = '' } = {}) {
  const kw = String(customKeyword || '').trim().toLowerCase();
  const seenUrls = new Set();
  const matched = [];

  for (const bm of flatBookmarks) {
    if (!bm?.url || !/^https?:\/\//i.test(bm.url)) continue;
    const normKey = bm.url.trim().toLowerCase().replace(/\/+$/, '');
    if (seenUrls.has(normKey)) continue;

    const topo = analyzeUrlTopology(bm.url);
    const titleLower = String(bm.title || '').toLowerCase();
    const urlLower = String(bm.url || '').toLowerCase();

    if (kw) {
      if (titleLower.includes(kw) || urlLower.includes(kw) || (bm.folderPath || '').toLowerCase().includes(kw)) {
        seenUrls.add(normKey);
        matched.push({
          ...bm,
          reason: `关键词命中 (${customKeyword.trim()})`
        });
      }
      continue;
    }

    if (preset === 'pt') {
      const { score, reason } = scoreBookmarkAgainstTopic(bm, 'pt', topo);
      // 补充对常见极短 PT 标题（如单独的 "TTG"、"KG"、"PTP"、"BTN"、"MT"、"CHD"）或路径含 pt/torrent 的精准识别
      const shortPtRegex = /(^|[\s\-_|/:])(pt|ttg|kg|ptp|btn|hdb|chd|ssd|mt|frds|u2)([\s\-_|/:]|$)/i;
      const folderHasPt = /\bpt\b|种子|tracker/i.test(bm.folderPath || '');
      if (score >= 6) {
        seenUrls.add(normKey);
        matched.push({ ...bm, reason: reason || 'PT 站点特征' });
      } else if (shortPtRegex.test(bm.title || '') || folderHasPt) {
        seenUrls.add(normKey);
        matched.push({
          ...bm,
          reason: folderHasPt ? `原文件夹 (${bm.folderPath})` : 'PT 站点简称特征'
        });
      }
      continue;
    }

    const { score, reason } = scoreBookmarkAgainstTopic(bm, preset, topo);
    if (score >= 6) {
      seenUrls.add(normKey);
      matched.push({
        ...bm,
        reason: reason || BUILTIN_TOPICS[preset]?.label || '智能匹配'
      });
    }
  }

  return matched;
}
