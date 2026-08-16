/** 验收：重启后（靠 persist cookie 登录）来回切换 Multica，切回不应重载 /login 闪登录框 */
const CDP = process.env.PORTAL_CDP_PORT || '9333';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pages() {
  return (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).filter((t) => t.type === 'page');
}

async function connect(urlRe) {
  const list = await pages();
  const page = list.find((t) => urlRe.test(t.url || '')) || list.find((t) => t.type === 'page');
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

async function multicaPath() {
  const list = await pages();
  const m = list.find((p) => /:3000/.test(p.url || ''));
  if (!m) return '?';
  try {
    return new URL(m.url).pathname;
  } catch {
    return '?';
  }
}

async function main() {
  for (let i = 0; i < 40; i++) {
    try {
      await fetch(`http://127.0.0.1:${CDP}/json`);
      break;
    } catch {
      await sleep(400);
    }
  }

  const chrome = await connect(/chrome\.html/);

  // 1) 切到 Multica（模拟重启后首次，靠 cookie）
  await chrome.eval(`document.querySelector('[data-desktop-nav="multica"]')?.click()`);
  let first = '/login';
  for (let i = 0; i < 20; i++) {
    first = await multicaPath();
    if (first !== '/login' && first !== '/' && first !== '' && first !== '?') break;
    await sleep(1000);
  }
  console.log('first entry path:', first);
  if (first === '/login' || first === '/' || first === '?' || first === '') {
    console.log('WARN 首次进入仍停在 /login（冷启动靠 cookie 自动跳转，正常会瞬跳工作区）');
  }

  // 2) 切到 BspBuddy
  await chrome.eval(`document.querySelector('[data-desktop-nav="bspbuddy"]')?.click()`);
  await sleep(2500);
  console.log('switched to bspbuddy');

  // 3) 切回 Multica，高频采样，捕获是否闪 /login
  await chrome.eval(`document.querySelector('[data-desktop-nav="multica"]')?.click()`);
  const samples = [];
  for (let i = 0; i < 10; i++) {
    await sleep(250);
    samples.push(await multicaPath());
  }
  console.log('samples after switch-back:', JSON.stringify(samples));
  chrome.ws.close();

  if (samples.some((p) => p === '/login' || p === '/' || p === '?')) {
    console.log('FAIL 切回 Multica 仍出现 /login');
    process.exit(1);
  }
  console.log('PASS 切回 Multica 复用工作区，无 /login 闪烁 →', samples[0]);
}

main().catch((e) => {
  console.error('FAIL', e.message || e);
  process.exit(1);
});
