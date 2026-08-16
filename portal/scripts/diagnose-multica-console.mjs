/** 读 Multica 页 console，找 auth init failed */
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
  const logs = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.consoleAPICalled') {
      const text = (m.params.args || [])
        .map((a) => a.value ?? a.description ?? '')
        .join(' ');
      logs.push({ type: m.params.type, text: String(text).slice(0, 200) });
    }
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
  await send('Log.enable').catch(() => {});
  // 硬刷新以抓启动日志
  await send('Page.enable');
  await send('Page.reload', { ignoreCache: true });
  await new Promise((r) => setTimeout(r, 5000));
  const interesting = logs.filter((l) =>
    /auth|error|fail|401|csrf|workspace/i.test(l.text),
  );
  console.log('interesting', JSON.stringify(interesting.slice(0, 40), null, 2));
  console.log('total logs', logs.length);
  const snap = await send('Runtime.evaluate', {
    expression: `({ path: location.pathname, email: Boolean(document.querySelector('input[type="email"]')), text: (document.body.innerText||'').slice(0,200) })`,
    returnByValue: true,
  });
  console.log('snap', snap.result?.value);
  ws.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
