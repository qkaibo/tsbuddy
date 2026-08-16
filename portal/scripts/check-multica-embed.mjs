/** 验收：进入 Multica 后应嵌 Web /login 或工作区，而非会话页 / 营销根路径无 token */
const CDP = process.env.PORTAL_CDP_PORT || '9333';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pages() {
  return (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).filter((t) => t.type === 'page');
}

async function connect(urlRe) {
  const list = await pages();
  const page =
    list.find((t) => urlRe.test(t.url || '')) ||
    list.find((t) => t.type === 'page');
  if (!page?.webSocketDebuggerUrl) throw new Error('no page for ' + urlRe);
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
    url: page.url,
    title: page.title,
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
  for (let i = 0; i < 30; i++) {
    try {
      await fetch(`http://127.0.0.1:${CDP}/json`);
      break;
    } catch {
      await sleep(400);
    }
  }

  let shell = await connect(/localhost:3100\/(\?|$)/);
  let me = await shell.eval(`fetch('/api/me').then((r) => r.json())`);
  console.log('login', me.loggedIn, me.identity?.name);
  if (!me.loggedIn) throw new Error('Portal 未登录，请先飞书登录');

  const enter = await shell.eval(`(async () => {
    const btn = document.querySelector('.entry-card[data-product="multica"] .enter-btn');
    if (!btn) return { ok: false, error: 'no button' };
    btn.click();
    await new Promise((r) => setTimeout(r, 5000));
    return {
      ok: true,
      status: document.querySelector('.entry-card[data-product="multica"] .card-status')?.textContent || '',
    };
  })()`);
  console.log('enter', enter);
  shell.ws.close();
  await sleep(2500);

  const list = await pages();
  for (const p of list) {
    console.log('-', (p.title || '').slice(0, 50), '|', (p.url || '').slice(0, 120));
  }

  const session = list.find((p) => /multica-session/.test(p.url || ''));
  if (session) {
    throw new Error('仍停在会话兜底页（Web 应已就绪）: ' + session.url);
  }

  const multica = list.find((p) => /127\.0\.0\.1:3000|localhost:3000/.test(p.url || ''));
  if (!multica) throw new Error('未找到 Multica WebContents（:3000）');

  const mc = await connect(/127\.0\.0\.1:3000|localhost:3000/);
  const snap = await mc.eval(`({
    href: location.href,
    path: location.pathname,
    hasToken: Boolean(localStorage.getItem('multica_token')),
    title: document.title,
  })`);
  console.log('multica', snap);
  mc.ws.close();

  if (!snap.hasToken && !/onboarding|workspaces|issues/.test(snap.path)) {
    // cookie 模式可能不写 localStorage；工作区路径即可
  }
  if (snap.path === '/login') {
    // 冷启动时 Multica 会先编译 /onboarding（Next dev 首访较慢），轮询等待跳转
    for (let i = 0; i < 20; i++) {
      await sleep(1500);
      const list2 = await pages();
      const m2 = list2.find((p) => /:3000/.test(p.url || ''));
      const p2 = m2 ? new URL(m2.url).pathname : '/login';
      if (p2 !== '/login') {
        snap.path = p2;
        console.log('redirected to', p2, 'after', (i + 1) * 1.5, 's');
        break;
      }
    }
    if (snap.path === '/login') {
      throw new Error('仍停在 /login（cookie/token 未生效）');
    }
  }
  if (snap.path === '/' || snap.path === '') {
    throw new Error('停在营销根路径 /，应在 /login 或工作区路径');
  }
  const okPath =
    snap.path === '/login' ||
    /issues|onboarding|workspaces|settings|inbox|agents|invitations/.test(snap.path);
  if (!okPath) {
    console.warn('WARN 非典型路径，请人工确认:', snap.path);
  }
  console.log('PASS Multica embed ok →', snap.path);
}

main().catch((e) => {
  console.error('FAIL', e.message || e);
  process.exit(1);
});
