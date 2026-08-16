// Portal → 真 Multica 换票联调（API）。
// 前提：Portal MULTICA_MODE=real，Multica server 已起并配置 PORTAL_INTROSPECT_URL。
import { config } from '../lib/config.js';

const PORTAL = (process.env.PORTAL_BASE_URL || config.baseUrl || 'http://127.0.0.1:3100').replace(/\/+$/, '');
const API = (process.env.MULTICA_BASE_URL || config.multica?.baseUrl || 'http://127.0.0.1:8080').replace(/\/+$/, '');
const WEB = (process.env.MULTICA_WEB_URL || config.multica?.webUrl || 'http://127.0.0.1:3000').replace(/\/+$/, '');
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
  const cookie = Object.entries(jar)
    .map(([k, v]) => k + '=' + v)
    .join('; ');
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
  console.log(`Portal↔Multica 联调\n  Portal  ${PORTAL}\n  Multica ${API}\n  Web     ${WEB}\n`);

  let res = await req('/api/health');
  let data = await res.json();
  ok(res.status === 200 && data.multicaMode === 'real', `Portal multicaMode=real (got ${data.multicaMode})`);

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
    body: JSON.stringify({ target: 'multica', return_url: '/' }),
  });
  data = await res.json();
  ok(res.status === 200 && data.code, '签发 multica portal_code');
  const launchOk =
    data.launch === 'embed' ||
    (typeof data.redirect_url === 'string' &&
      (data.redirect_url.startsWith(API + '/auth/sso') || data.redirect_url.startsWith('multica://')));
  ok(launchOk, `launch/redirect ok (${data.launch}: ${data.redirect_url})`);
  if (data.launch === 'embed') {
    ok(typeof data.web_url === 'string' && data.web_url.length > 0, `web_url=${data.web_url}`);
  }

  res = await fetch(API + '/auth/portal', {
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
  ok(res.status === 200 && exchanged.token, `Multica POST /auth/portal → token (${res.status})`);
  ok(Boolean(exchanged.user?.id), `user.id present`);

  res = await fetch(API + '/api/me', {
    headers: { Authorization: 'Bearer ' + exchanged.token },
  });
  const me = await res.json().catch(() => ({}));
  ok(res.status === 200 && me.id, `Bearer /api/me → ${me.name || me.email || me.id}`);

  res = await fetch(API + '/auth/portal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: data.code }),
  });
  ok(res.status === 400 || res.status === 401 || res.status >= 400, `重复 code → 4xx (got ${res.status})`);

  if (failed) {
    console.log('\n✗ Multica 换票联调失败');
    process.exit(1);
  }
  console.log('\n✓ Portal 飞书会话 → 真 Multica 独立 JWT 换票通过');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
