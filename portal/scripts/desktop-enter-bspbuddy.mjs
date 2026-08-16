/**
 * 从 Portal Desktop 统一入口自动化：登录 → 进入 Multica → 进入 BspBuddy（单窗）。
 * 前提：PORTAL_CDP=1（默认 9333）
 */
const CDP = process.env.PORTAL_CDP_PORT || '9333';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function listPages() {
  return (await fetch(`http://127.0.0.1:${CDP}/json`)).json();
}

async function connect(predicate) {
  const list = await listPages();
  const page = list.find((t) => t.type === 'page' && predicate(t)) || list.find((t) => t.type === 'page');
  if (!page?.webSocketDebuggerUrl) throw new Error('no CDP page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const msgId = ++id;
      pending.set(msgId, { resolve, reject });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  await send('Runtime.enable');
  return {
    ws,
    send,
    async eval(expression) {
      const r = await send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval failed');
      return r.result?.value;
    },
  };
}

async function main() {
  console.log('连接 Portal Desktop CDP…');

  // 优先连 chrome 顶栏（切换不销毁）
  let chrome = await connect((t) => /chrome\.html/.test(t.url || ''));
  const chromeInfo = await chrome.eval(`({
    isDesktop: Boolean(window.portalDesktop?.isDesktop),
    labels: [...document.querySelectorAll('[data-desktop-nav]')].map((el) => el.textContent.trim()),
  })`);
  console.log('统一入口壳:', chromeInfo);

  // 内容区：Portal 首页
  let shell = await connect((t) => /localhost:3100\/(\?|$)/.test(t.url || '') || /surface=1/.test(t.url || ''));
  let me = await shell.eval(`fetch('/api/me').then((r) => r.json())`);
  console.log('登录状态:', me?.loggedIn ? me?.identity?.name || 'yes' : '未登录');

  if (!me?.loggedIn) {
    await shell.eval(`location.href = '/auth/feishu'`);
    await sleep(800);
    shell.ws.close();
    shell = await connect((t) => String(t.url || '').includes('feishu'));
    const href = await shell.eval('location.href');
    const u = new URL(href.startsWith('http') ? href : 'http://localhost:3100' + href);
    u.searchParams.set('auto', '1');
    u.searchParams.set('user', 'alice');
    await shell.eval(`location.href = ${JSON.stringify(u.toString())}`);
    await sleep(1200);
    shell.ws.close();
    shell = await connect((t) => /localhost:3100/.test(t.url || '') && !/chrome\.html/.test(t.url || ''));
    me = await shell.eval(`fetch('/api/me').then((r) => r.json())`);
    console.log('登录后:', me?.loggedIn, me?.identity?.name);
  }

  console.log('顶栏 → Multica');
  await chrome.eval(`document.querySelector('[data-desktop-nav="multica"]')?.click()`);
  await sleep(1200);

  console.log('顶栏 → BspBuddy');
  await chrome.eval(`document.querySelector('[data-desktop-nav="bspbuddy"]')?.click()`);
  await sleep(2000);

  console.log('顶栏 → Portal');
  await chrome.eval(`document.querySelector('[data-desktop-nav="portal"]')?.click()`);
  await sleep(800);

  // 从 Portal 卡片进入 BspBuddy（带 code）
  shell.ws.close();
  shell = await connect(
    (t) =>
      /localhost:3100\/(\?|index|$)/.test(t.url || '') ||
      (/localhost:3100/.test(t.url || '') && /surface=1/.test(t.url || '') && !/product\.html/.test(t.url || '')),
  );
  const enter = await shell.eval(`(async () => {
    const btn = document.querySelector('.entry-card[data-product="bspbuddy"] .enter-btn');
    if (!btn) return { ok: false, error: 'no button' };
    btn.click();
    await new Promise((r) => setTimeout(r, 2500));
    const status = document.querySelector('.entry-card[data-product="bspbuddy"] .card-status')?.textContent || '';
    return { ok: true, status };
  })()`);
  console.log('进入 BspBuddy:', enter);

  const pages = await listPages();
  console.log(
    '页面:',
    pages.filter((p) => p.type === 'page').map((p) => p.title + ' | ' + (p.url || '').slice(0, 80)),
  );

  chrome.ws.close();
  try {
    shell.ws.close();
  } catch {
    /* ignore */
  }
  console.log('完成：单窗顶栏切换 + 嵌入 BspBuddy');
}

main().catch((e) => {
  console.error('FAIL', e.message || e);
  process.exit(1);
});
