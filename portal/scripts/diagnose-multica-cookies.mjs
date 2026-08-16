/** 安全诊断：只看 cookie 名与 /api/me 状态，不打印 token/cookie 值 */
const CDP = process.env.PORTAL_CDP_PORT || '9333';

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${CDP}/json`)).json();
  const page = list.find((t) => t.type === 'page' && /:3000/.test(t.url || ''));
  if (!page) throw new Error('no multica');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) reject(new Error(JSON.stringify(m.error)));
      else resolve(m.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = ++id;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
    });
  await send('Network.enable');
  const cookies = await send('Network.getCookies', { urls: ['http://127.0.0.1:3000/'] });
  const names = (cookies.cookies || []).map((c) => ({
    name: c.name,
    httpOnly: c.httpOnly,
    sameSite: c.sameSite,
    path: c.path,
    hasValue: Boolean(c.value),
  }));
  const r = await send('Runtime.evaluate', {
    expression: `(async () => {
      const token = Boolean(localStorage.getItem('multica_token'));
      const cookieMe = await fetch('/api/me', { credentials: 'include' }).then(async (res) => ({
        status: res.status,
        ok: res.ok,
      }));
      const bearerMe = token
        ? await fetch('/api/me', {
            headers: { Authorization: 'Bearer ' + localStorage.getItem('multica_token') },
          }).then(async (res) => ({ status: res.status, ok: res.ok }))
        : null;
      return {
        path: location.pathname,
        hasToken: token,
        cookieMe,
        bearerMe,
        emailForm: Boolean(document.querySelector('input[type="email"]')),
      };
    })()`,
    returnByValue: true,
    awaitPromise: true,
  });
  console.log(JSON.stringify({ cookieNames: names, page: r.result?.value }, null, 2));
  ws.close();
}

main().catch((e) => {
  console.error('FAIL', e.message || e);
  process.exit(1);
});
