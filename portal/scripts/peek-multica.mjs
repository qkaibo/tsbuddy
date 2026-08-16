const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDP = process.env.PORTAL_CDP_PORT || '9333';

async function main() {
  await sleep(Number(process.argv[2] || 5000));
  const list = await (await fetch(`http://127.0.0.1:${CDP}/json`)).json();
  const page = list.find((t) => t.type === 'page' && /:3000/.test(t.url || ''));
  if (!page) throw new Error('no multica page');
  console.log('url', page.url);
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
      href: location.href,
      path: location.pathname,
      hasToken: Boolean(localStorage.getItem('multica_token')),
      bodyText: (document.body && document.body.innerText || '').slice(0, 500),
    })`,
    returnByValue: true,
    awaitPromise: true,
  });
  console.log(JSON.stringify(r.result?.value, null, 2));
  ws.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
