import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { config } from './lib/config.js';
import { createStore } from './lib/store.js';
import { makeFeishu } from './lib/feishu.js';
import { DEMO_USERS, PRODUCTS, productAccount } from './lib/mockProducts.js';
import { enrichIdentity } from './lib/orgTenantMap.js';
import { clientFacingUrl } from './lib/publicUrl.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const store = createStore({ secret: config.sessionSecret });
const feishu = makeFeishu(config, store);

const PORTAL_COOKIE = 'portal.sid';
const SESSION_TTL_MS = config.sessionTtlMs;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const portalSession = (req) => store.readCookieSession(req, PORTAL_COOKIE);

/** BspBuddy URL Native IDE can actually reach (not Portal-machine loopback). */
function clientFacingBspbuddyUrl() {
  if (config.bspbuddy.mode !== 'real') return config.baseUrl.replace(/\/+$/, '');
  return clientFacingUrl(config.bspbuddy.baseUrl, config.baseUrl, config.bspbuddy.publicBaseUrl);
}

function bspbuddyExchangeHint() {
  if (config.bspbuddy.mode === 'real') {
    return { url: clientFacingBspbuddyUrl(), path: '/api/auth/portal' };
  }
  return { url: config.baseUrl.replace(/\/+$/, ''), path: '/mock/bspbuddy/exchange' };
}
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Native 客户端（IDE 插件）飞书授权白名单。
// 1) 本机回环 http://127.0.0.1|localhost:<port>/multica/auth（推荐，跨 IDE 可靠）
// 2) 自定义协议 *://tscoder.tscoder-code/…（legacy）
// 契约见 docs/tech-spec/portal-002-native-client-auth.md。
const NATIVE_REDIRECT_AUTHORITY = 'tscoder.tscoder-code';
const NATIVE_BLOCKED_SCHEMES = new Set([
  'file',
  'data',
  'javascript',
  'vbscript',
  'blob',
  'about',
]);
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);

function isLoopbackRedirect(u) {
  const scheme = u.protocol.replace(/:$/, '').toLowerCase();
  if (scheme !== 'http' && scheme !== 'https') return false;
  const host = (u.hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!LOOPBACK_HOSTS.has(host)) return false;
  return u.pathname === '/multica/auth' || u.pathname.startsWith('/multica/auth/');
}

function nativeClientAllowedRedirect(clientId, redirectUri) {
  if (clientId !== 'TsCoder-ide' || typeof redirectUri !== 'string') return false;
  let u;
  try {
    u = new URL(redirectUri);
  } catch {
    return false;
  }
  if (isLoopbackRedirect(u)) return true;
  const scheme = u.protocol.replace(/:$/, '').toLowerCase();
  if (!scheme || scheme === 'http' || scheme === 'https' || NATIVE_BLOCKED_SCHEMES.has(scheme)) return false;
  if (u.hostname !== NATIVE_REDIRECT_AUTHORITY) return false;
  return u.pathname.startsWith('/');
}

// ---------------------------------------------------------------- 健康 / 状态
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    name: 'tsbuddy-portal',
    feishuMode: config.feishu.mode,
    bspbuddyMode: config.bspbuddy.mode,
    bspbuddyLaunch: config.bspbuddy.launch,
    bspbuddyBaseUrl: config.bspbuddy.mode === 'real' ? config.bspbuddy.baseUrl : null,
    bspbuddyPublicBaseUrl: config.bspbuddy.mode === 'real' ? clientFacingBspbuddyUrl() : null,
    multicaMode: config.multica.mode,
    multicaLaunch: config.multica.launch,
    multicaBaseUrl: config.multica.mode === 'real' ? config.multica.baseUrl : null,
    multicaWebUrl: config.multica.mode === 'real' ? config.multica.webUrl : null,
    spec: 'portal-001 / portal-01 (P1 local)',
  });
});

app.get('/api/me', (req, res) => {
  const s = portalSession(req);
  res.json({
    loggedIn: Boolean(s),
    identity: s?.identity ?? null,
    feishuMode: config.feishu.mode,
    products: Object.values(PRODUCTS).map((p) => ({ id: p.id, name: p.name, tagline: p.tagline })),
  });
});

// Desktop 会话页同源代理：浏览器勿直连 Multica :8080（CORS）
app.get('/api/multica/me', async (req, res) => {
  const auth = req.headers.authorization || '';
  if (!/^Bearer\s+\S+/i.test(auth)) {
    return res.status(401).json({ error: 'unauthorized', message: '需要 Bearer Multica JWT' });
  }
  if (config.multica.mode !== 'real') {
    return res.status(503).json({ error: 'multica_not_real', message: '请设 MULTICA_MODE=real' });
  }
  try {
    const r = await fetch(`${config.multica.baseUrl}/api/me`, {
      headers: { Authorization: auth, Accept: 'application/json' },
    });
    const text = await r.text();
    res.status(r.status);
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    res.send(text);
  } catch (e) {
    res.status(502).json({ error: 'multica_unreachable', message: e.message || String(e) });
  }
});

app.post('/api/logout', (req, res) => {
  store.clearCookieSession(res, PORTAL_COOKIE);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- 飞书登录
// Native 客户端（kilocode IDE）授权发起：校验 client_id / redirect_uri 白名单，
// 走飞书授权后，callback 不设 cookie，而是把一次性 portal_code 回传 redirect_uri。
app.get('/auth/feishu/authorize', (req, res) => {
  const clientId = typeof req.query.client_id === 'string' ? req.query.client_id : '';
  const redirectUri = typeof req.query.redirect_uri === 'string' ? req.query.redirect_uri : '';
  if (!nativeClientAllowedRedirect(clientId, redirectUri)) {
    return res
      .status(400)
      .send('<h1>client_id / redirect_uri 不在白名单</h1><p>仅允许注册过的 Native 客户端发起飞书授权。</p>');
  }
  const state = typeof req.query.state === 'string' && req.query.state ? req.query.state : '';
  if (!state) {
    return res.status(400).send('<h1>缺少 state</h1><p>Native 授权发起必须携带不透明 state 防 CSRF。</p>');
  }
  const multicaApiUrl = typeof req.query.multica_api_url === 'string' ? req.query.multica_api_url : '';
  store.set(
    `state:${state}`,
    { ts: Date.now(), native: { clientId, redirectUri, multicaApiUrl } },
    10 * 60_000,
  );
  res.redirect(302, feishu.authorizeUrl(state));
});

app.get('/auth/feishu', (req, res) => {
  const state = crypto.randomBytes(16).toString('hex');
  store.set(`state:${state}`, { ts: Date.now() }, 10 * 60_000);
  res.redirect(302, feishu.authorizeUrl(state));
});

// dev 模式本地模拟授权（prod 时飞书直接跳 redirect_uri，不会到这儿）
app.get('/mock/feishu/authorize', (req, res) => {
  const { redirect_uri: rawRedirect, state } = req.query;
  const redirect_uri = typeof rawRedirect === 'string' ? rawRedirect : `${config.baseUrl}/auth/feishu/callback`;
  if (req.query.auto === '1' && typeof req.query.user === 'string') {
    let code;
    try {
      code = feishu.issueMockCode(req.query.user);
    } catch (e) {
      return res.status(400).send(`<h1>未知演示用户</h1><p>${escapeHtml(e.message)}</p><a href="/auth/feishu">重新登录</a>`);
    }
    const url = new URL(redirect_uri);
    url.searchParams.set('code', code);
    if (state) url.searchParams.set('state', state);
    return res.redirect(302, url.toString());
  }
  // 渲染选择页面（feishu.html 会读取这些参数）
  const p = new URLSearchParams({ redirect_uri, state: state ?? '' });
  res.redirect(302, `/feishu.html?${p.toString()}`);
});

app.get('/mock/feishu/users', (_req, res) => {
  res.json({
    mode: config.feishu.mode,
    users: DEMO_USERS.map(({ id, name, email }) => ({ id, name, email })),
  });
});

app.get('/auth/feishu/callback', async (req, res) => {
  const { code, state } = req.query;
  if (typeof state !== 'string') {
    return res.status(400).send('<h1>state 校验失败（可能已过期或来源异常）</h1><a href="/">回到 Portal</a>');
  }
  const authEntry = store.take(`state:${state}`);
  if (!authEntry) {
    return res.status(400).send('<h1>state 校验失败（可能已过期或来源异常）</h1><a href="/">回到 Portal</a>');
  }
  if (typeof code !== 'string' || !code) {
    return res.status(400).send('<h1>缺少授权码 code</h1><a href="/auth/feishu">重新登录</a>');
  }
  try {
    const identity = enrichIdentity(await feishu.resolveIdentity(code));

    // Native 客户端（IDE）：签 Multica + BspBuddy 两份 portal_code，一次飞书打通任务与专家
    if (authEntry.native) {
      const { clientId, redirectUri, multicaApiUrl } = authEntry.native;
      if (!nativeClientAllowedRedirect(clientId, redirectUri)) {
        return res.status(400).send('<h1>redirect_uri 不在白名单</h1><p>授权码已作废。</p>');
      }
      const multicaCode = crypto.randomBytes(24).toString('base64url');
      const bspbuddyCode = crypto.randomBytes(24).toString('base64url');
      const portalGrant = crypto.randomBytes(24).toString('base64url');
      store.set(`code:${multicaCode}`, { target: 'multica', identity, returnUrl: '/' }, config.codeTtlMs);
      store.set(`code:${bspbuddyCode}`, { target: 'bspbuddy', identity, returnUrl: '/' }, config.codeTtlMs);
      store.set(`grant:${portalGrant}`, { identity, clientId }, SESSION_TTL_MS);
      const q = new URLSearchParams({
        code: multicaCode,
        bspbuddy_code: bspbuddyCode,
        portal_grant: portalGrant,
        state,
      });
      const serverUrl =
        (typeof multicaApiUrl === 'string' && multicaApiUrl.trim()) ||
        (config.multica.mode === 'real' ? config.multica.baseUrl : '');
      if (serverUrl) q.set('server_url', serverUrl.replace(/\/+$/, ''));
      const bsp = bspbuddyExchangeHint();
      q.set('bspbuddy_url', bsp.url);
      q.set('bspbuddy_exchange', bsp.path);
      const sep = redirectUri.includes('?') ? '&' : '?';
      const dest = `${redirectUri}${sep}${q.toString()}`;
      console.log(`[portal] native redirect → ${dest.slice(0, 140)}…`);
      return res.redirect(302, dest);
    }

    store.createCookieSession(req, res, PORTAL_COOKIE, { identity, loginAt: Date.now() }, SESSION_TTL_MS);
    return res.redirect(302, '/');
  } catch (err) {
    console.error('[feishu]', err.message);
    return res.status(502).send(
      `<h1>飞书登录失败</h1><p>${escapeHtml(err.message)}</p><a href="/auth/feishu">重试</a>`,
    );
  }
});

// ---------------------------------------------------------------- Portal BFF：签发 / 内省一次性 code
app.post('/api/portal/codes', (req, res) => {
  const s = portalSession(req);
  if (!s) return res.status(401).json({ error: 'unauthorized', message: '请先在 Portal 完成飞书登录' });
  const { target, return_url } = req.body ?? {};
  if (target !== 'multica' && target !== 'bspbuddy') {
    return res.status(400).json({ error: 'invalid_target', message: 'target 必须是 multica 或 bspbuddy' });
  }
  const code = crypto.randomBytes(24).toString('base64url');
  const returnUrl = typeof return_url === 'string' && return_url ? return_url : '/';
  store.set(
    `code:${code}`,
    { target, identity: enrichIdentity(s.identity), returnUrl },
    config.codeTtlMs,
  );

  let ssoBase = config.baseUrl;
  let ssoPath = PRODUCTS[target].ssoPath;
  if (target === 'bspbuddy' && config.bspbuddy.mode === 'real') {
    ssoBase = config.bspbuddy.baseUrl;
    ssoPath = config.bspbuddy.ssoPath;
  }
  if (target === 'multica' && config.multica.mode === 'real') {
    ssoBase = config.multica.baseUrl;
    ssoPath = config.multica.ssoPath;
  }
  const httpSso = new URL(`${ssoBase}${ssoPath}`);
  httpSso.searchParams.set('code', code);
  httpSso.searchParams.set('return_url', returnUrl);

  // real + embed：Desktop 单窗用 code 换票；redirect 仍给 HTTP SSO 供 Web 兜底
  if (target === 'bspbuddy' && config.bspbuddy.mode === 'real' && config.bspbuddy.launch === 'embed') {
    return res.json({
      code,
      expires_in: Math.floor(config.codeTtlMs / 1000),
      redirect_url: httpSso.toString(),
      launch: 'embed',
    });
  }

  // real + protocol：主路径唤起 BspBuddy Electron；HTTP 页作兜底
  if (target === 'bspbuddy' && config.bspbuddy.mode === 'real' && config.bspbuddy.launch === 'protocol') {
    const proto = new URL('bspbuddy://auth/sso');
    proto.searchParams.set('code', code);
    proto.searchParams.set('return_url', returnUrl);
    return res.json({
      code,
      expires_in: Math.floor(config.codeTtlMs / 1000),
      redirect_url: proto.toString(),
      fallback_url: httpSso.toString(),
      launch: 'protocol',
    });
  }

  // real + embed：Desktop 单窗用 code 换票后嵌 Multica Web
  if (target === 'multica' && config.multica.mode === 'real' && config.multica.launch === 'embed') {
    return res.json({
      code,
      expires_in: Math.floor(config.codeTtlMs / 1000),
      redirect_url: httpSso.toString(),
      web_url: config.multica.webUrl,
      launch: 'embed',
    });
  }

  if (target === 'multica' && config.multica.mode === 'real' && config.multica.launch === 'protocol') {
    const proto = new URL('multica://auth/sso');
    proto.searchParams.set('code', code);
    proto.searchParams.set('return_url', returnUrl);
    return res.json({
      code,
      expires_in: Math.floor(config.codeTtlMs / 1000),
      redirect_url: proto.toString(),
      fallback_url: httpSso.toString(),
      launch: 'protocol',
    });
  }

  res.json({
    code,
    expires_in: Math.floor(config.codeTtlMs / 1000),
    redirect_url: httpSso.toString(),
    launch: 'http',
  });
});

// Native IDE: mint another product code from the portal_grant issued at Feishu callback.
// Cookie-less — the plugin has no browser session.
app.post('/api/portal/native/codes', (req, res) => {
  const { grant, target } = req.body ?? {};
  if (target !== 'multica' && target !== 'bspbuddy') {
    return res.status(400).json({ error: 'invalid_target', message: 'target 必须是 multica 或 bspbuddy' });
  }
  if (typeof grant !== 'string' || !grant) {
    return res.status(401).json({ error: 'unauthorized', message: '缺少 portal_grant' });
  }
  const entry = store.get(`grant:${grant}`);
  if (!entry?.identity) {
    return res.status(401).json({ error: 'unauthorized', message: 'grant 无效或已过期，请重新飞书登录' });
  }
  const code = crypto.randomBytes(24).toString('base64url');
  store.set(`code:${code}`, { target, identity: enrichIdentity(entry.identity), returnUrl: '/' }, config.codeTtlMs);
  const body = {
    code,
    expires_in: Math.floor(config.codeTtlMs / 1000),
    target,
  };
  if (target === 'bspbuddy') {
    const bsp = bspbuddyExchangeHint();
    body.bspbuddy_url = bsp.url;
    body.bspbuddy_exchange = bsp.path;
  }
  res.json(body);
});

// 产品后端回调 Portal 验 code（一次性，用过即废）
app.post('/api/portal/codes/introspect', (req, res) => {
  const { code, target } = req.body ?? {};
  const entry = store.take(`code:${code}`);
  if (!entry) return res.json({ valid: false, reason: 'missing_or_expired' });
  if (target && entry.target !== target) return res.json({ valid: false, reason: 'target_mismatch' });
  res.json({ valid: true, target: entry.target, identity: entry.identity, return_url: entry.returnUrl });
});

// ---------------------------------------------------------------- Mock 产品（对应真实仓库的 /auth/portal 与 /api/auth/portal）
      app.get('/mock/:product/meta', (req, res) => {
        const p = PRODUCTS[req.params.product];
        if (!p) return res.status(404).json({ error: 'unknown_product' });
        res.json({
          id: p.id,
          name: p.name,
          tagline: p.tagline,
          desc: p.desc,
          realEndpoint: p.realEndpoint,
          realSso: p.realSso,
          exchangePath: p.exchangePath,
        });
      });

      // Mock 产品 SSO 入口：对应真实产品的 /auth/sso（Multica）与 /auth/sso（BspBuddy）。
      // 这里把 /mock/{product}/auth/sso?code=… 转交给 product.html 渲染并执行换票。
      app.get('/mock/:product/auth/sso', (req, res) => {
        const p = PRODUCTS[req.params.product];
        if (!p) return res.status(404).send('unknown_product');
        const q = new URLSearchParams({ product: p.id });
        if (typeof req.query.code === 'string') q.set('code', req.query.code);
        if (typeof req.query.return_url === 'string') q.set('return_url', req.query.return_url);
        res.redirect(302, `/product.html?${q.toString()}`);
      });

app.get('/mock/:product/me', (req, res) => {
  const p = PRODUCTS[req.params.product];
  if (!p) return res.status(404).json({ error: 'unknown_product' });
  const s = store.readCookieSession(req, p.sessionCookie);
  const acct = s ? store.get(`mocktoken:${p.id}:${s.token}`) : null;
  if (!acct) return res.json({ loggedIn: false });
  res.json({
    loggedIn: true,
    user: acct.user,
    ...(p.id === 'multica' ? { workspace: acct.workspace } : { tenant: acct.tenant }),
  });
});

app.post('/mock/:product/exchange', (req, res) => {
  const p = PRODUCTS[req.params.product];
  if (!p) return res.status(404).json({ error: 'unknown_product' });
  const { code } = req.body ?? {};
  if (typeof code !== 'string' || !code) {
    return res.status(400).json({ error: 'missing_code', message: '缺少 portal_code' });
  }
  const entry = store.take(`code:${code}`);
  if (!entry || entry.target !== p.id) {
    return res.status(400).json({ error: 'code_invalid', message: 'portal_code 无效、已使用或目标不符，请从 Portal 重新进入' });
  }
  const acct = productAccount(store, p, entry.identity);
  const token = crypto.randomBytes(24).toString('base64url');
  store.set(`mocktoken:${p.id}:${token}`, acct, SESSION_TTL_MS);
  store.createCookieSession(req, res, p.sessionCookie, { token }, SESSION_TTL_MS);
  res.json({
    token,
    user: acct.user,
    ...(p.id === 'multica'
      ? { workspace: acct.workspace }
      : { tenant: acct.tenant, tenant_id: acct.tenant?.id }),
    expires_in: Math.floor(SESSION_TTL_MS / 1000),
    return_url: entry.returnUrl || '/',
  });
});

app.post('/mock/:product/logout', (req, res) => {
  const p = PRODUCTS[req.params.product];
  if (!p) return res.status(404).json({ error: 'unknown_product' });
  store.clearCookieSession(res, p.sessionCookie);
  res.json({ ok: true });
});

// API 未知路径给 JSON 404，静态页留给 express.static
app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

app.listen(config.port, () => {
  console.log(`tsbuddy-portal → ${config.baseUrl}  (feishuMode=${config.feishu.mode})`);
  console.log(`  入口页      ${config.baseUrl}/`);
  console.log(`  登录        ${config.baseUrl}/auth/feishu`);
  console.log(`  Native 授权 ${config.baseUrl}/auth/feishu/authorize?client_id=…&redirect_uri=…&state=…`);
  console.log(`  签发 code   POST ${config.baseUrl}/api/portal/codes`);
  console.log(`  Native 补票 POST ${config.baseUrl}/api/portal/native/codes`);
  console.log(`  introspect  POST ${config.baseUrl}/api/portal/codes/introspect`);
  console.log(`  mock 兑换    POST ${config.baseUrl}/mock/{multica|bspbuddy}/exchange`);
});
