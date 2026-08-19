// TsCoder-portal 自检：真实走一遍「飞书登录 → 签发 code → 进 Multica/BspBuddy」主链路。
// 用法：先启动 `npm start`，再 `npm run self-check`（或 `node scripts/self-check.mjs`）。
// 退出码 0 = 全部通过；1 = 有失败。

const BASE = (process.env.PORTAL_BASE_URL || 'http://localhost:3100').replace(/\/+$/, '');
const USER = 'alice';
const USER_NAME = '陈晓露';

let jar = {};
let failed = false;

function setCookies(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  if (!list.length && res.headers.get('set-cookie')) list.push(res.headers.get('set-cookie'));
  for (const sc of list) {
    const pair = sc.split(';')[0];
    const i = pair.indexOf('=');
    if (i > 0) jar[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  }
}

async function req(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  const cookie = Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  if (cookie) headers.Cookie = cookie;
  const url = /^https?:\/\//i.test(path) ? path : BASE + path;
  const res = await fetch(url, { ...opts, headers, redirect: 'manual' });
  setCookies(res);
  return res;
}

const ok = (cond, msg) => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failed = true;
};

async function main() {
  console.log(`TsCoder-portal 自检  →  ${BASE}\n`);

  // 1. 健康与初始状态
  console.log('① 服务与初始状态');
  let res = await req('/api/health');
  let data = await res.json();
  ok(res.status === 200 && data.ok === true, `GET /api/health → ok (feishuMode=${data.feishuMode})`);

  res = await req('/api/me');
  data = await res.json();
  ok(res.status === 200 && data.loggedIn === false, 'GET /api/me 未登录');

  // 2. 飞书登录（dev 模式：本地模拟授权）
  console.log('② 飞书登录（dev mock）');
  res = await req('/auth/feishu');
  ok(res.status === 302 && /\/mock\/feishu\/authorize\?/.test(res.headers.get('location') || ''), 'GET /auth/feishu → 302 到本地模拟授权');
  let location = res.headers.get('location');

  res = await req(location + '&auto=1&user=' + USER);
  ok(res.status === 302 && /\/auth\/feishu\/callback\?code=/.test(res.headers.get('location') || ''), '模拟授权 → 302 回 callback(code)');
  location = res.headers.get('location');

  res = await req(location);
  ok(res.status === 302 && jar['portal.sid'], 'callback → 302 回 Portal 并种下 portal.sid');
  ok(res.headers.get('location') === '/', 'callback 302 → /');

  res = await req('/api/me');
  data = await res.json();
  ok(data.loggedIn === true && data.identity.name === USER_NAME, `已登录：${data.identity?.name} / union_id=${data.identity?.union_id}`);

  // 2.5 Native IDE：一次飞书 → Multica code + BspBuddy code + portal_grant
  console.log('②.5 Native IDE 双票回调');
  const nativeState = 'n-' + Date.now();
  const redirectUri = 'http://127.0.0.1:9/multica/auth';
  res = await req(
    `/auth/feishu/authorize?client_id=TsCoder-ide&redirect_uri=${encodeURIComponent(redirectUri)}&state=${nativeState}`,
  );
  ok(res.status === 302, 'GET /auth/feishu/authorize Native 白名单通过');
  location = res.headers.get('location');
  res = await req(location + (location.includes('?') ? '&' : '?') + 'auto=1&user=' + USER);
  ok(res.status === 302 && /\/auth\/feishu\/callback\?/.test(res.headers.get('location') || ''), 'Native mock 飞书 → callback');
  location = res.headers.get('location');
  res = await req(location);
  const dest = res.headers.get('location') || '';
  ok(res.status === 302 && dest.startsWith(redirectUri), 'callback → Native loopback（不设 cookie）');
  let destUrl = null;
  try {
    destUrl = dest ? new URL(dest) : null;
  } catch {
    destUrl = null;
  }
  ok(!!destUrl?.searchParams.get('code'), '带回 Multica code');
  ok(!!destUrl?.searchParams.get('bspbuddy_code'), '带回 bspbuddy_code');
  ok(!!destUrl?.searchParams.get('portal_grant'), '带回 portal_grant');
  ok(destUrl?.searchParams.get('state') === nativeState, 'state 回显一致');
  const grant = destUrl?.searchParams.get('portal_grant') || '';
  if (grant) {
    res = await req('/api/portal/native/codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant, target: 'bspbuddy' }),
    });
    data = await res.json();
    ok(res.status === 200 && data.code && data.bspbuddy_exchange, 'portal_grant 可补签 bspbuddy code');
  }

  // 3. 签发 code → 进 Multica
  console.log('③ 进 Multica（code 换独立会话）');
  res = await req('/api/portal/codes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target: 'multica', return_url: '/' }),
  });
  data = await res.json();
  const multicaRedirectOk =
    res.status === 200 &&
    data.code &&
    (data.redirect_url.includes('/mock/multica/auth/sso?code=') ||
      data.redirect_url.includes('/auth/sso?code=') ||
      data.launch === 'embed');
  ok(multicaRedirectOk, 'POST /api/portal/codes → 一次性 code');
  const multicaCode = data.code;

  res = await req('/mock/multica/exchange', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: multicaCode }),
  });
  data = await res.json();
  ok(res.status === 200 && data.token && data.workspace?.id, 'mock Multica 兑换 → token + workspace');
  ok(jar['mock:multica.sid'], '兑换后种下 mock:multica.sid');
  ok(data.user.name === USER_NAME, `Multica user.name = ${data.user.name}`);

        res = await req('/mock/multica/me');
        data = await res.json();
        ok(data.loggedIn === true && data.workspace?.id, 'GET /mock/multica/me → 已登录');

        // 3.5 SSO 入口路由：/mock/{product}/auth/sso 应 302 到 product.html 渲染
        res = await req('/mock/multica/auth/sso?code=x&return_url=%2F');
        ok(
          res.status === 302 &&
            /product\.html\?product=multica/.test(res.headers.get('location') || ''),
          'GET /mock/multica/auth/sso → 302 到 product.html',
        );

  // 4. 一次性：重复使用 code 必须失败
  res = await req('/mock/multica/exchange', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: multicaCode }),
  });
  ok(res.status === 400 && /code_invalid|无效/.test((await res.text()) || ''), '重复使用同一 code → 400（一次性）');

  // 5. 进 BspBuddy
  console.log('④ 进 BspBuddy');
  res = await req('/api/portal/codes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target: 'bspbuddy' }),
  });
  data = await res.json();
  const bspRedirectOk =
    res.status === 200 &&
    data.code &&
    (data.redirect_url.includes('/mock/bspbuddy/auth/sso?code=') ||
      data.redirect_url.includes('/auth/sso?code=') ||
      data.redirect_url.startsWith('bspbuddy://') ||
      data.launch === 'embed');
  ok(bspRedirectOk, '签发 bspbuddy code');

  res = await req('/mock/bspbuddy/exchange', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: data.code }),
  });
  data = await res.json();
  ok(res.status === 200 && data.token && data.tenant?.roles?.includes('admin'), 'mock BspBuddy 兑换 → token + tenant(roles)');
  ok(jar['mock:bspbuddy.sid'], '兑换后种下 mock:bspbuddy.sid');

  // 6. introspect 校验（每次用独立的未使用 code，introspect 是一次性消费）
  console.log('⑤ introspect / 边界');
  const issue = async (target) =>
    (await (await req('/api/portal/codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target }),
    })).json());

  let codeA = (await issue('multica')).code;
  res = await req('/api/portal/codes/introspect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: codeA, target: 'multica' }),
  });
  let intro = await res.json();
  ok(intro.valid === true && intro.identity?.union_id, 'introspect 有效 code → valid + identity');

  codeA = (await issue('multica')).code;
  res = await req('/api/portal/codes/introspect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: codeA, target: 'bspbuddy' }),
  });
  intro = await res.json();
  ok(intro.valid === false && intro.reason === 'target_mismatch', 'target 不符 → invalid');

  res = await req('/api/portal/codes/introspect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'nope_' + Date.now() }),
  });
  intro = await res.json();
  ok(intro.valid === false, '未知 code → invalid');

  // 7. 未登录签发必须 401
  console.log('⑥ 鉴权边界');
  const portalCookie = jar['portal.sid'];
  jar = {};
  res = await req('/api/portal/codes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target: 'multica' }),
  });
  ok(res.status === 401, '未登录签发 code → 401');
  jar['portal.sid'] = portalCookie;

  console.log('');
  if (failed) {
    console.log('✗ 存在失败项');
    process.exit(1);
  }
  console.log('✓ 全部通过：一次飞书登录 → 分别进入 Multica / BspBuddy，互不共用会话。');
}

main().catch((e) => {
  console.error('自检脚本异常：', e);
  process.exit(1);
});
