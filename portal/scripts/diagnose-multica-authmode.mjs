/** 看 auth store 与 api base 在嵌入页的实际状态 */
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
  const r = await send('Runtime.evaluate', {
    expression: `(async () => {
      // 尝试动态 import auth（若 bundler 暴露失败则只测 fetch）
      let storeSnap = null;
      try {
        const mod = await import('/_next/static/chunks/noop');
      } catch (_) {}
      // 触发与 core 相同的鉴权探测：带 token 的 /api/me + cookie 模式 /api/me
      const token = localStorage.getItem('multica_token');
      const withTok = await fetch('/api/me', {
        headers: { Authorization: 'Bearer ' + token },
      }).then(async (res) => ({ status: res.status, ok: res.ok }));
      const cookieOnly = await fetch('/api/me', { credentials: 'include' }).then(
        async (res) => ({ status: res.status, ok: res.ok }),
      );
      // 看页面上是否有 React fiber 可读 —— 简化：检查是否仍显示邮箱表单
      const emailInput = Boolean(document.querySelector('input[type="email"]'));
      return {
        href: location.href,
        hasToken: Boolean(token),
        withTok,
        cookieOnly,
        emailInput,
        title: document.title,
      };
    })()`,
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
