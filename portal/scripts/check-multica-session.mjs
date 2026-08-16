/** CDP: 读 Multica 会话页是否已渲染用户（无 CORS Failed to fetch） */
const CDP = process.env.PORTAL_CDP_PORT || '9333';

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${CDP}/json`)).json();
  const page = list.find((t) => t.type === 'page' && /multica-session/.test(t.url || ''));
  if (!page?.webSocketDebuggerUrl) throw new Error('no multica-session page');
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
  const r = await send('Runtime.evaluate', {
    expression: `({
      sub: document.getElementById('sub')?.textContent,
      meta: document.getElementById('meta')?.innerText,
      hint: document.getElementById('hint')?.textContent,
      hasToken: Boolean(window.__PORTAL_MULTICA__?.token),
      userName: window.__PORTAL_MULTICA__?.user?.name || window.__PORTAL_MULTICA__?.user?.email || null,
    })`,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval');
  console.log(JSON.stringify(r.result?.value, null, 2));
  const v = r.result?.value;
  if (!v?.hasToken) throw new Error('missing injected token');
  if (/Failed to fetch|不可达|换票 token 无效/.test(String(v.sub || ''))) {
    throw new Error('still showing fetch/CORS error: ' + v.sub);
  }
  if (!v.meta || !String(v.meta).trim()) throw new Error('user meta empty');
  console.log('PASS session page ok');
  ws.close();
}

main().catch((e) => {
  console.error('FAIL', e.message || e);
  process.exit(1);
});
