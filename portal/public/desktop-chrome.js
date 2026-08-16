/**
 * Desktop 顶栏：标题 + 菜单同一行（仅 Electron 注入 portalDesktop 时启用）
 * 单窗：切换 = showSurface，不新开窗口
 */
(function () {
  if (!window.portalDesktop?.isDesktop) return;

  document.documentElement.classList.add('is-desktop');
  document.body.classList.add('is-desktop');

  // Desktop 下标题栏统一由 chromeView（chrome.html）承担。
  // 内容页（index / product / feishu 等）一律视为内容表面、隐藏页内顶栏，
  // 避免内部导航（如飞书登录回调 redirect 到 /）丢失 surface 参数后出现双顶栏。
  const isChrome = location.pathname === '/chrome.html';
  if (!isChrome) {
    document.documentElement.classList.add('is-surface-content');
    document.body.classList.add('is-surface-content');
  }

  const menu = document.getElementById('desktop-menu');
  if (menu) menu.hidden = !isChrome;

  const badge = document.getElementById('desktop-badge');
  if (badge) badge.hidden = !isChrome;

  // WebContentsView 里 env(titlebar-area-*) 不可用（返回 fallback），导致 styles.css 的
  // padding-right 避让公式失效，右侧徽标被 Windows 窗口控件（最小化/最大化/关闭）挤出。
  // 这里按平台手动避让：win32/linux 窗口控件在右上角，约占 140px；darwin 红绿灯在左侧。
  if (isChrome && window.portalDesktop?.platform !== 'darwin') {
    const bar = document.querySelector('.topbar');
    if (bar) bar.style.paddingRight = '140px';
  }

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-desktop-nav]');
    if (!btn || !window.portalDesktop) return;
    // chrome.html / embed-error 上的导航
    if (!btn.closest('#desktop-menu') && !btn.closest('main')) {
      /* allow */
    }
    const nav = btn.getAttribute('data-desktop-nav');
    if (!nav) return;

    const menuRoot = document.getElementById('desktop-menu');
    menuRoot?.querySelectorAll('[data-desktop-nav]').forEach((el) => {
      el.classList.toggle('is-active', el === btn);
    });

    e.preventDefault();
    if (nav === 'portal') {
      await window.portalDesktop.focusPortal();
      return;
    }
    if (nav === 'multica' || nav === 'bspbuddy') {
      await window.portalDesktop.focusProduct(nav);
    }
  });
})();
