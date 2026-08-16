// Portal → 真 BspBuddy 换票联调。
// 前提：Portal 已起（BSPBUDDY_MODE=real），BspBuddy 已起（含 PORTAL_INTROSPECT_URL）。
import { config } from '../lib/config.js';

const PORTAL = (process.env.PORTAL_BASE_URL || config.baseUrl || 'http://127.0.0.1:3100').replace(/\/+$/, '');
const BSP = (process.env.BSPBUDDY_BASE_URL || config.bspbuddy?.baseUrl || 'http://127.0.0.1:52020').replace(/\/+$/, '');
const USER = 'alice';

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
  const url = /^https?:\/\//i.test(path) ? path : PORTAL + path;
  const res = await fetch(url, { ...opts, headers, redirect: 'manual' });
  setCookies(res);
  return res;
}

const ok = (cond, msg) => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failed = true;
};

async function main() {
  console.log(`Portal↔BspBuddy 联调\n  Portal  ${PORTAL}\n  BspBuddy ${BSP}\n`);

  let res = await req('/api/health');
  let data = await res.json();
  ok(res.status === 200 && data.bspbuddyMode === 'real', `Portal bspbuddyMode=real (got ${data.bspbuddyMode})`);

  res = await req('/auth/feishu');
  let loc = res.headers.get('location') || '';
  ok(res.status === 302 && /mock\/feishu\/authorize/.test(loc), '飞书登录发起');
  res = await req(loc + '&auto=1&user=' + USER);
  loc = res.headers.get('location') || '';
  ok(/auth\/feishu\/callback/.test(loc), '模拟授权回 callback');
  res = await req(loc);
  ok(res.status === 302 && jar['portal.sid'], '种下 portal.sid');

  res = await req('/api/portal/codes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target: 'bspbuddy', return_url: '/' }),
  });
  data = await res.json();
  ok(res.status === 200 && data.code, '签发 bspbuddy portal_code');
  const redirectOk =
    typeof data.redirect_url === 'string' &&
    (data.redirect_url.startsWith('bspbuddy://auth/sso') ||
      data.redirect_url.startsWith(BSP + '/auth/sso') ||
      data.launch === 'embed');
  ok(redirectOk, `redirect/launch ok (${data.launch}: ${data.redirect_url})`);
  if (data.launch === 'protocol') {
    ok(
      typeof data.fallback_url === 'string' && data.fallback_url.startsWith(BSP + '/auth/sso'),
      `fallback_url → 真仓 SSO (${data.fallback_url})`,
    );
  }
  if (data.launch === 'embed') {
    ok(typeof data.code === 'string' && data.code.length > 10, 'embed 模式带回 portal_code');
  }

  res = await fetch(BSP + '/api/auth/portal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: data.code }),
  });
  const bodyText = await res.text();
  let exchanged;
  try {
    exchanged = JSON.parse(bodyText);
  } catch {
    exchanged = { raw: bodyText };
  }
  ok(res.status === 200 && exchanged.token, `BspBuddy POST /api/auth/portal → token (${res.status})`);
  ok(exchanged.user?.source === 'portal', `user.source=portal (got ${exchanged.user?.source})`);
  ok(exchanged.tenant_id === 'tenant_demo', `tenant_id=tenant_demo (got ${exchanged.tenant_id})`);

  if (exchanged.token) {
    res = await fetch(BSP + '/api/auth/me', {
      headers: { Authorization: `Bearer ${exchanged.token}` },
    });
    const me = await res.json();
    ok(res.status === 200 && me.id === exchanged.user.id, `Bearer /api/auth/me → ${me.display_name || me.username}`);
  }

  // 一次性：重复兑换必须失败
  res = await fetch(BSP + '/api/auth/portal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: data.code }),
  });
  ok(res.status === 400, `重复 code → 400 (got ${res.status})`);

  console.log('');
  if (failed) {
    console.log('✗ 联调失败');
    process.exit(1);
  }
  console.log('✓ Portal 飞书会话 → 真 BspBuddy 独立 JWT 换票通过');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
