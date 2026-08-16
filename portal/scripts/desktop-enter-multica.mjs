/** 登录 Portal 后进入 Multica（单窗 embed / 会话兜底） */
const CDP = process.env.PORTAL_CDP_PORT || '9333';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(pred) {
  const list = await (await fetch(`http://127.0.0.1:${CDP}/json`)).json();
  const page = list.find((t) => t.type === 'page' && pred(t)) || list.find((t) => t.type === 'page');
  if (!page?.webSocketDebuggerUrl) throw new Error('no page');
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
  return {
    ws,
    async eval(expression) {
      const r = await send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval');
      return r.result?.value;
    },
  };
}

async function main() {
  // ensure desktop up
  for (let i = 0; i < 20; i++) {
    try {
      await fetch(`http://127.0.0.1:${CDP}/json`);
      break;
    } catch {
      await sleep(500);
    }
  }

  let shell = await connect(
    (t) =>
      /localhost:3100\/(\?|$)/.test(t.url || '') ||
      (/surface=1/.test(t.url || '') && !/chrome|product|session|embed-error/.test(t.url || '')),
  );
  let me = await shell.eval(`fetch('/api/me').then((r) => r.json())`);
  console.log('login', me.loggedIn, me.identity?.name);

  if (!me.loggedIn) {
    await shell.eval(`location.href = '/auth/feishu'`);
    await sleep(700);
    shell.ws.close();
    shell = await connect((t) => String(t.url || '').includes('feishu'));
    const href = await shell.eval('location.href');
    const u = new URL(href.startsWith('http') ? href : 'http://localhost:3100' + href);
    u.searchParams.set('auto', '1');
    u.searchParams.set('user', 'alice');
    await shell.eval(`location.href = ${JSON.stringify(u.toString())}`);
    await sleep(1200);
    shell.ws.close();
    shell = await connect((t) => /localhost:3100/.test(t.url || '') && !/chrome/.test(t.url || ''));
  }

  const enter = await shell.eval(`(async () => {
    const btn = document.querySelector('.entry-card[data-product="multica"] .enter-btn');
    if (!btn) return { ok: false, error: 'no button' };
    btn.click();
    await new Promise((r) => setTimeout(r, 3500));
    const status = document.querySelector('.entry-card[data-product="multica"] .card-status')?.textContent || '';
    return { ok: true, status };
  })()`);
  console.log('enter', enter);
  await sleep(1000);
  const pages = await (await fetch(`http://127.0.0.1:${CDP}/json`)).json();
  for (const p of pages.filter((x) => x.type === 'page')) {
    console.log('-', p.title, '|', (p.url || '').slice(0, 120));
  }
  shell.ws.close();
}

main().catch((e) => {
  console.error('FAIL', e.message || e);
  process.exit(1);
});
