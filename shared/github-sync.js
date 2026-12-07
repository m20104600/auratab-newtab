/**
 * 灵签主页 AuraTab — GitHub 身份认证与私有 Secret Gist 双向同步引擎
 *
 * 支持特性：
 * 1. 一键预填最小权限 (gist) 快捷令牌登录 + GitHub OAuth Device Flow 设备码网页授权登录
 * 2. 新设备登录自动遍历定位已有私有 Gist (auratab-bookmarks-v1.json)，零配置跨设备恢复
 * 3. ETag (If-None-Match) 条件拉取省配额、大文件 raw_url 防截断读取、404 自愈重建
 * 4. 严格的敏感数据隔离：上传至 Gist 的内容经过白名单清洗，绝不包含任何 Token
 */

import {
  getVault,
  saveVault,
  getSyncMeta,
  saveSyncMeta,
  normalizeVaultShape
} from './storage.js';
import { createDefaultSyncMeta } from './defaults.js';

export const GIST_FILENAME = 'auratab-bookmarks-v1.json';
export const GIST_DESCRIPTION = 'AuraTab Bookmarks Sync Vault (Private)';
export const GITHUB_QUICK_TOKEN_URL =
  'https://github.com/settings/tokens/new?description=AuraTab%20Bookmarks%20Sync&scopes=gist';

const API_BASE = 'https://api.github.com';

/**
 * 构建仅含安全业务字段的 Gist 序列化字符串（白名单清洗，严禁任何鉴权信息混入）
 */
function serializeCleanVault(vault) {
  const normalized = normalizeVaultShape(vault);
  const safePayload = {
    app: 'AuraTab',
    version: normalized.version,
    updatedAt: normalized.updatedAt,
    settings: normalized.settings,
    categories: normalized.categories,
    bookmarks: normalized.bookmarks
  };
  return JSON.stringify(safePayload, null, 2);
}

/**
 * 统一封装 GitHub REST API 请求与错误语义化提示
 */
async function githubApiRequest(path, { token, method = 'GET', body = null, etag = '' } = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28'
  };

  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (etag && method === 'GET') {
    headers['If-None-Match'] = etag;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    });
  } catch {
    throw new Error('无法连接至 GitHub 服务器，请检查当前网络环境');
  }

  if (response.status === 304) {
    return { notModified: true, status: 304, headers: response.headers, data: null };
  }

  if (response.status === 401) {
    throw new Error('GitHub 授权令牌无效或已过期，请重新登录');
  }

  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    if (remaining === '0') {
      throw new Error('GitHub API 请求频率已达上限，请稍后再试');
    }
    throw new Error('访问被拒绝，请确认您的 GitHub 令牌已勾选 gist 权限');
  }

  if (response.status === 404) {
    return { notFound: true, status: 404, headers: response.headers, data: null };
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errJson = await response.json();
      detail = errJson?.message ? ` (${errJson.message})` : '';
    } catch {
      // ignore
    }
    throw new Error(`GitHub 请求失败 [${response.status}]${detail}`);
  }

  const data = await response.json();
  return {
    notModified: false,
    notFound: false,
    status: response.status,
    headers: response.headers,
    etag: response.headers.get('etag') || '',
    data
  };
}

/**
 * 解析远端 Gist 中的完整 JSON 内容（自动处理大文件 truncated 情况）
 */
async function extractVaultFromGistObject(gistObj, token) {
  const fileEntry = gistObj?.files?.[GIST_FILENAME];
  if (!fileEntry) return null;

  let rawContent = fileEntry.content || '';
  if (fileEntry.truncated && fileEntry.raw_url) {
    const rawResp = await fetch(fileEntry.raw_url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store'
    });
    if (!rawResp.ok) {
      throw new Error('拉取完整云端书签文件失败');
    }
    rawContent = await rawResp.text();
  }

  if (!rawContent.trim()) return null;
  const parsed = JSON.parse(rawContent);
  return normalizeVaultShape({ ...parsed, isDefaultSeed: false });
}

/**
 * 自动在用户账号下查找已有的灵签主页同步 Gist
 */
async function discoverExistingSyncGist(token) {
  for (let page = 1; page <= 3; page++) {
    const res = await githubApiRequest(`/gists?per_page=100&page=${page}`, { token });
    const list = Array.isArray(res.data) ? res.data : [];
    if (list.length === 0) break;

    const matched = list.find((g) => g && g.files && Object.hasOwn(g.files, GIST_FILENAME));
    if (matched) {
      return matched.id;
    }
    if (list.length < 100) break;
  }
  return '';
}

/**
 * 创建全新的私有 Secret Gist 并上传当前书签库
 */
async function createNewSyncGist(token, vault) {
  const res = await githubApiRequest('/gists', {
    token,
    method: 'POST',
    body: {
      description: GIST_DESCRIPTION,
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: serializeCleanVault(vault)
        }
      }
    }
  });

  return {
    gistId: res.data.id,
    etag: res.etag
  };
}

/**
 * 更新指定 Gist 内容
 */
async function patchSyncGist(token, gistId, vault) {
  return githubApiRequest(`/gists/${gistId}`, {
    token,
    method: 'PATCH',
    body: {
      description: GIST_DESCRIPTION,
      files: {
        [GIST_FILENAME]: {
          content: serializeCleanVault(vault)
        }
      }
    }
  });
}

/**
 * 验证 Token、获取 GitHub 用户头像资料并完成首次智能握手同步
 */
export async function loginWithGitHubToken(rawToken, { authMethod = 'pat', oauthClientId = '' } = {}) {
  const token = String(rawToken || '').trim();
  if (!token) {
    throw new Error('请输入 GitHub 授权令牌');
  }

  // 1. 验证用户身份并检查 Classic PAT Scope
  const userRes = await githubApiRequest('/user', { token });
  const oauthScopesHeader = userRes.headers.get('x-oauth-scopes');
  if (oauthScopesHeader !== null) {
    const scopes = oauthScopesHeader
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (!scopes.includes('gist')) {
      throw new Error('该令牌尚未勾选 gist 权限，请点击上方按钮生成包含 gist 权限的令牌');
    }
  }

  const ghUser = {
    login: userRes.data.login,
    name: userRes.data.name || userRes.data.login,
    avatarUrl: userRes.data.avatar_url || '',
    htmlUrl: userRes.data.html_url || `https://github.com/${userRes.data.login}`
  };

  // 2. 验证 Gist 访问权限并查找是否已有历史同步 Gist
  const existingGistId = await discoverExistingSyncGist(token);

  await saveSyncMeta({
    token,
    authMethod,
    oauthClientId,
    gistId: existingGistId,
    etag: '',
    user: ghUser,
    lastSyncError: ''
  });

  // 3. 执行登录后首次智能同步
  const syncResult = await performSync({ mode: 'login-handshake' });
  return { user: ghUser, syncResult };
}

/**
 * GitHub OAuth Device Flow 第一步：申请设备验证码
 */
export async function startGitHubDeviceFlow(rawClientId) {
  const clientId = String(rawClientId || '').trim();
  if (!clientId) {
    throw new Error('请输入 GitHub OAuth App 的 Client ID');
  }

  let response;
  try {
    response = await fetch('https://github.com/login/device/code', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        scope: 'gist'
      })
    });
  } catch {
    throw new Error('无法连接 GitHub 授权服务，请检查网络');
  }

  if (!response.ok) {
    throw new Error('申请设备验证码失败，请确认 Client ID 正确且已在 GitHub 开启 Enable Device Flow');
  }

  const data = await response.json();
  if (data.error || !data.device_code) {
    throw new Error(data.error_description || '无法获取设备授权码，请检查 OAuth App 配置');
  }

  return {
    clientId,
    deviceCode: data.device_code,
    userCode: data.user_code,
    verificationUri: data.verification_uri || 'https://github.com/login/device',
    expiresIn: Number(data.expires_in) || 900,
    interval: Number(data.interval) || 5
  };
}

/**
 * GitHub OAuth Device Flow 第二步：轮询等待用户在网页点击确认授权
 */
export async function pollGitHubDeviceToken({ clientId, deviceCode, interval = 5, signal }) {
  let waitSeconds = Math.max(5, interval);

  while (!signal?.aborted) {
    await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000));
    if (signal?.aborted) {
      throw new Error('已取消设备授权登录');
    }

    const resp = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        device_code: deviceCode,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
      })
    });

    if (!resp.ok) {
      throw new Error('轮询 GitHub 授权状态失败');
    }

    const data = await resp.json();
    if (data.access_token) {
      return loginWithGitHubToken(data.access_token, {
        authMethod: 'device',
        oauthClientId: clientId
      });
    }

    if (data.error === 'authorization_pending') {
      continue;
    }
    if (data.error === 'slow_down') {
      waitSeconds = (Number(data.interval) || waitSeconds) + 5;
      continue;
    }
    if (data.error === 'expired_token') {
      throw new Error('设备验证码已超时失效，请重新发起授权');
    }
    if (data.error === 'access_denied') {
      throw new Error('您已拒绝了授权请求');
    }
    if (data.error) {
      throw new Error(data.error_description || `授权失败: ${data.error}`);
    }
  }

  throw new Error('已取消设备授权登录');
}

/**
 * 退出 GitHub 账号（仅清除本机鉴权信息，完整保留本地已有的书签数据）
 */
export async function logoutGitHub() {
  const current = await getSyncMeta();
  await saveSyncMeta({
    ...createDefaultSyncMeta(),
    oauthClientId: current.oauthClientId || ''
  });
}

/**
 * 核心同步调度器
 * @param {Object} options
 * @param {'auto'|'push'|'pull'|'login-handshake'} options.mode
 */
export async function performSync({ mode = 'auto' } = {}) {
  const meta = await getSyncMeta();
  if (!meta.token) {
    return { status: 'unauthenticated', message: '尚未登录 GitHub' };
  }

  try {
    let gistId = meta.gistId;
    const localVault = await getVault();

    // 1. 若本地尚无记录的 gistId，先尝试从云端自动发现
    if (!gistId) {
      gistId = await discoverExistingSyncGist(meta.token);
      if (gistId) {
        await saveSyncMeta({ gistId, etag: '' });
      }
    }

    // 2. 云端尚无同步 Gist：如果是强制拉取则提示无备份，否则直接创建新的私有 Gist
    if (!gistId) {
      if (mode === 'pull') {
        throw new Error('云端尚未发现灵签主页的私有 Gist 备份，请先推送本地数据');
      }
      const created = await createNewSyncGist(meta.token, localVault);
      const now = Date.now();
      await saveSyncMeta({
        gistId: created.gistId,
        etag: created.etag,
        dirty: false,
        lastSyncedAt: now,
        lastCheckedAt: now,
        lastSyncError: ''
      });
      return {
        status: 'created',
        message: '已自动创建私有 Gist 并完成首次云端备份',
        bookmarkCount: localVault.bookmarks.length
      };
    }

    // 3. 强制推送模式 (push)
    if (mode === 'push') {
      const patchRes = await patchSyncGist(meta.token, gistId, localVault);
      if (patchRes.notFound) {
        // 远端 Gist 已被手动删除，自愈重建
        const created = await createNewSyncGist(meta.token, localVault);
        const now = Date.now();
        await saveSyncMeta({
          gistId: created.gistId,
          etag: created.etag,
          dirty: false,
          lastSyncedAt: now,
          lastCheckedAt: now,
          lastSyncError: ''
        });
        return { status: 'created', message: '原 Gist 不存在，已重新创建私有 Gist 并上传数据' };
      }

      const now = Date.now();
      await saveSyncMeta({
        etag: patchRes.etag,
        dirty: false,
        lastSyncedAt: now,
        lastCheckedAt: now,
        lastSyncError: ''
      });
      return {
        status: 'pushed',
        message: '本地收藏已同步至 GitHub 私有 Gist',
        bookmarkCount: localVault.bookmarks.length
      };
    }

    // 4. 强制拉取模式 (pull) 或 首次登录握手 (login-handshake) 或 自动模式 (auto)
    const shouldUseEtag = mode === 'auto' && !meta.dirty && Boolean(meta.etag);
    const getRes = await githubApiRequest(`/gists/${gistId}`, {
      token: meta.token,
      etag: shouldUseEtag ? meta.etag : ''
    });

    if (getRes.notFound) {
      await saveSyncMeta({ gistId: '', etag: '' });
      if (mode === 'pull') {
        throw new Error('云端 Gist 已被删除，无法从云端恢复');
      }
      return performSync({ mode: 'push' });
    }

    if (getRes.notModified) {
      await saveSyncMeta({
        lastCheckedAt: Date.now(),
        lastSyncError: ''
      });
      return { status: 'up-to-date', message: '当前已是最新同步状态' };
    }

    const remoteVault = await extractVaultFromGistObject(getRes.data, meta.token);

    if (mode === 'pull') {
      if (!remoteVault) {
        throw new Error('云端 Gist 中未找到有效的书签数据');
      }
      await saveVault(remoteVault, { markDirty: false, touchTimestamp: false });
      const now = Date.now();
      await saveSyncMeta({
        etag: getRes.etag,
        dirty: false,
        lastSyncedAt: now,
        lastCheckedAt: now,
        lastSyncError: ''
      });
      return {
        status: 'pulled',
        message: `已从云端恢复 ${remoteVault.bookmarks.length} 个收藏书签`,
        bookmarkCount: remoteVault.bookmarks.length
      };
    }

    if (mode === 'login-handshake') {
      // 登录握手策略：若本地是初始默认数据，或云端更新时间不早于本地，优先恢复云端数据
      if (remoteVault && (localVault.isDefaultSeed || remoteVault.updatedAt >= localVault.updatedAt)) {
        await saveVault(remoteVault, { markDirty: false, touchTimestamp: false });
        const now = Date.now();
        await saveSyncMeta({
          etag: getRes.etag,
          dirty: false,
          lastSyncedAt: now,
          lastCheckedAt: now,
          lastSyncError: ''
        });
        return {
          status: 'pulled',
          message: `已从云端自动恢复 ${remoteVault.bookmarks.length} 个收藏书签`,
          bookmarkCount: remoteVault.bookmarks.length
        };
      }
      // 否则本地已有更新的离线自定义修改，将其推送至云端
      return performSync({ mode: 'push' });
    }

    // auto 智能双向模式
    if (meta.dirty) {
      // 若远端在我们离线期间有更新的时间戳，且本地并非更新，则优先保护最新时间戳
      if (remoteVault && remoteVault.updatedAt > localVault.updatedAt) {
        await saveVault(remoteVault, { markDirty: false, touchTimestamp: false });
        const now = Date.now();
        await saveSyncMeta({
          etag: getRes.etag,
          dirty: false,
          lastSyncedAt: now,
          lastCheckedAt: now,
          lastSyncError: ''
        });
        return {
          status: 'pulled',
          message: '检测到其他设备有更新的收藏，已自动同步至本机'
        };
      }
      return performSync({ mode: 'push' });
    }

    if (remoteVault && (localVault.isDefaultSeed || remoteVault.updatedAt > localVault.updatedAt)) {
      await saveVault(remoteVault, { markDirty: false, touchTimestamp: false });
      const now = Date.now();
      await saveSyncMeta({
        etag: getRes.etag,
        dirty: false,
        lastSyncedAt: now,
        lastCheckedAt: now,
        lastSyncError: ''
      });
      return {
        status: 'pulled',
        message: '已自动拉取云端最新收藏变更'
      };
    }

    const now = Date.now();
    await saveSyncMeta({
      etag: getRes.etag,
      lastCheckedAt: now,
      lastSyncedAt: meta.lastSyncedAt || now,
      lastSyncError: ''
    });
    return { status: 'up-to-date', message: '本地与云端收藏已保持一致' };
  } catch (err) {
    const errMsg = err?.message || '同步过程中发生未知错误';
    await saveSyncMeta({ lastSyncError: errMsg });
    throw err;
  }
}
