import crypto from 'node:crypto';
import { DEMO_USERS, identityFromDemo } from './mockProducts.js';

// 飞书 OAuth 客户端：
//   dev  模式 → 本地模拟授权（/mock/feishu/authorize 选择演示用户）
//   prod 模式 → 真实飞书开放平台（授权码换 user_access_token → user_info）
export function makeFeishu(config, store) {
  const { mode, appId, appSecret } = config.feishu;
  const redirectUri = `${config.baseUrl}/auth/feishu/callback`;

  function authorizeUrl(state) {
    if (mode === 'prod') {
      const p = new URLSearchParams({ app_id: appId, redirect_uri: redirectUri, state });
      return `https://open.feishu.cn/open-apis/authen/v1/authorize?${p.toString()}`;
    }
    const p = new URLSearchParams({ redirect_uri: redirectUri, state });
    return `${config.baseUrl}/mock/feishu/authorize?${p.toString()}`;
  }

  async function resolveIdentity(code) {
    if (mode === 'prod') {
      // 1) app_id + app_secret → app_access_token
      const appTokRes = await fetch('https://open.feishu.cn/open-apis/auth/v3/app_access_token/internal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
      });
      const appTok = await appTokRes.json();
      const appAccessToken = appTok?.app_access_token;
      if (!appAccessToken) {
        throw new Error(`飞书换 app_access_token 失败：${appTok.code ?? ''} ${appTok.msg ?? appTokRes.status}`);
      }

      // 2) app_access_token + code → user_access_token（grant_type 固定 authorization_code）
      const tokRes = await fetch('https://open.feishu.cn/open-apis/authen/v1/oidc/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${appAccessToken}`,
        },
        body: JSON.stringify({ grant_type: 'authorization_code', code }),
      });
      const tok = await tokRes.json();
      const accessToken = tok?.data?.access_token;
      if (!accessToken) {
        throw new Error(`飞书换 token 失败：${tok.code ?? ''} ${tok.msg ?? tokRes.status}`);
      }

      // 3) user_access_token → user_info
      const uRes = await fetch('https://open.feishu.cn/open-apis/authen/v1/user_info', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const u = await uRes.json();
      const d = u?.data ?? {};
      if (!d.union_id && !d.open_id) {
        throw new Error(`飞书 user_info 缺少身份：${u.code ?? ''} ${u.msg ?? uRes.status}`);
      }
      return {
        union_id: d.union_id || d.open_id,
        open_id: d.open_id || '',
        name: d.name || '',
        email: (d.email || '').toLowerCase(),
        avatar: d.avatar_url || '',
        // Feishu tenant_key = enterprise id when present; used for org→tenant map
        tenant_key: d.tenant_key || d.tenant_id || '',
        org_id: d.tenant_key || d.tenant_id || '',
        enterprise_id: d.tenant_key || d.tenant_id || '',
        source: 'feishu',
      };
    }

    // dev：/mock/feishu/authorize 签发的本地授权码
    const user = store.take('feishuCode:' + code);
    if (!user) throw new Error('本地模拟的飞书授权码无效或已过期，请重新登录');
    return user;
  }

  // dev 模式：为演示用户签发 2 分钟有效的模拟授权码
  function issueMockCode(userId) {
    const user = DEMO_USERS.find((u) => u.id === userId);
    if (!user) throw new Error(`未知的演示用户：${userId}`);
    const code = 'mf_' + crypto.randomBytes(12).toString('hex');
    store.set('feishuCode:' + code, identityFromDemo(user), 2 * 60_000);
    return code;
  }

  return { authorizeUrl, resolveIdentity, issueMockCode };
}
