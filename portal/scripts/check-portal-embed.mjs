/** 只读：检查 onboarding 页按钮文案，验证 portal_embed 生效（应无「下载桌面端」） */
const CDP = process.env.PORTAL_CDP_PORT || '9333';

async function main() {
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
      path: location.pathname,
      hasPortalEmbed: new URLSearchParams(location.search).get('portal_embed') === '1',
      buttons: [...document.querySelectorAll('button,a')].map((el) => ({
        text: (el.innerText || el.textContent || '').trim().replace(/\\s+/g, ' '),
        href: el.getAttribute('href') || null,
      })).filter((b) => b.text),
      hasDownloadDesktop: document.body.innerText.includes('下载桌面端'),
      hasStartExploring: document.body.innerText.includes('开始探索'),
      hasContinueWeb: document.body.innerText.includes('web 端继续'),
    })`,
    returnByValue: true,
  });
  console.log(JSON.stringify(r.result?.value, null, 2));
  const v = r.result?.value;
  ws.close();
  if (v?.hasDownloadDesktop || v?.hasContinueWeb) {
    throw new Error('仍显示「下载桌面端/继续web」CTA —— portal_embed 未生效');
  }
  // welcome 页可能已被「开始探索」越过（进入 about_you）；只要没有下载 CTA 即算通过
  if (v?.hasStartExploring) {
    console.log('PASS portal_embed 生效：welcome 显示单「开始探索」');
  } else if (!v?.buttons?.some((b) => /关于你|工作区/.test(b.text || ''))) {
    throw new Error('既无「开始探索」也不在后续步骤，状态异常');
  } else {
    console.log('PASS portal_embed 生效：无「下载桌面端」CTA，已进入 onboarding 后续步骤');
  }
}

main().catch((e) => {
  console.error('FAIL', e.message || e);
  process.exit(1);
});
