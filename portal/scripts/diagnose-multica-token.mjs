/** 诊断：Multica /login 有 token 却仍停登录表单时，查 /api/me 与 auth 状态 */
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
  await send('Runtime.enable');
  await send('Network.enable').catch(() => {});
  const r = await send('Runtime.evaluate', {
    expression: `(async () => {
      const token = localStorage.getItem('multica_token');
      let me = null;
      let meErr = null;
      try {
        const res = await fetch('/api/me', {
          headers: token ? { Authorization: 'Bearer ' + token } : {},
          credentials: 'include',
        });
        const text = await res.text();
        me = { status: res.status, body: text.slice(0, 300) };
      } catch (e) {
        meErr = String(e && e.message ? e.message : e);
      }
      let meDirect = null;
      try {
        const res = await fetch('http://127.0.0.1:8080/api/me', {
          headers: token ? { Authorization: 'Bearer ' + token } : {},
        });
        meDirect = { status: res.status, body: (await res.text()).slice(0, 200) };
      } catch (e) {
        meDirect = { error: String(e && e.message ? e.message : e) };
      }
      return {
        href: location.href,
        tokenLen: token ? token.length : 0,
        me,
        meErr,
        meDirect,
      };
    })()`,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  console.log(JSON.stringify(r.result?.value, null, 2));
  ws.close();
}

main().catch((e) => {
  console.error('FAIL', e.message || e);
  process.exit(1);
});
