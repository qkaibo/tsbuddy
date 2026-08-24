/**
 * Portal Desktop — 单窗统一入口
 * - 顶栏 chromeView（Portal | Multica | BspBuddy）
 * - 内容区：shellView（Portal） / multicaView（Multica Web 或 mock） / BspBuddy embed
 */
const { app, BrowserWindow, WebContentsView, ipcMain, shell, Menu } = require('electron');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const Module = require('node:module');
const { pathToFileURL } = require('node:url');
const { setTimeout: sleep } = require('node:timers/promises');

const PORTAL_ROOT = path.resolve(__dirname, '..');
const PRELOAD = path.join(__dirname, 'preload.cjs');
const SMOKE = process.env.PORTAL_DESKTOP_SMOKE === '1';
const TITLEBAR_HEIGHT = 36;
const IS_PACKAGED = () => Boolean(app?.isPackaged);
/** 安装包默认只连这一处统一入口；各系统地址登录后由 Portal 下发。开发态仍用本机。 */
const PACKAGED_PORTAL_URL = 'http://10.2.130.9:3100';
let BASE_URL = (
  process.env.PORTAL_BASE_URL || (IS_PACKAGED() ? PACKAGED_PORTAL_URL : 'http://localhost:3100')
).replace(/\/?$/, '');

/**
 * 用户在设置页保存的服务器地址，持久化到 userData/settings.json。
 * 优先级：用户设置 > 安装目录 .env 的 PORTAL_BASE_URL > 打包默认值。
 * 地址变更无需重新打包，重启即生效。
 */
const USER_SETTINGS_FILE = () => path.join(app.getPath('userData'), 'settings.json');

function loadUserSettings() {
  try {
    const file = USER_SETTINGS_FILE();
    if (!fs.existsSync(file)) return {};
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.warn('[portal-desktop] 读取用户设置失败:', e.message);
    return {};
  }
}

function saveUserSettings(patch) {
  const file = USER_SETTINGS_FILE();
  const merged = { ...loadUserSettings(), ...patch };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

/** 用户设置覆盖 BASE_URL（最高优先级）。返回是否发生了覆盖。 */
function applyUserServerUrl() {
  const url = String(loadUserSettings().portalBaseUrl || '').trim().replace(/\/+$/, '');
  if (url) {
    BASE_URL = url;
    return true;
  }
  return false;
}

// 打包后（asar:false）app 落在 resources/app/，server.js 与 node_modules 同目录可直接运行。
//   - bspbuddy/   BspBuddy out/ + backend exe（extraResources）
// 开发态维持原路径（portal/ 源码 + 外层 BspBuddy 仓）。
function resolveBundledRoot() {
  if (IS_PACKAGED()) {
    const resources = process.resourcesPath || '';
    return {
      portalServer: PORTAL_ROOT,
      bspbuddy: path.join(resources, 'bspbuddy'),
    };
  }
  return {
    portalServer: PORTAL_ROOT,
    bspbuddy: path.resolve(process.env.BSPBUDDY_ROOT || path.join(PORTAL_ROOT, '..', '..', 'BspBuddy')),
  };
}
const BUNDLED = resolveBundledRoot();
const PORTAL_SERVER_ROOT = BUNDLED.portalServer;
const BSPBUDDY_ROOT = BUNDLED.bspbuddy;
let MULTICA_BASE_URL = (process.env.MULTICA_BASE_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
let MULTICA_WEB_URL = (process.env.MULTICA_WEB_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');

if (process.env.PORTAL_CDP === '1') {
  app.commandLine.appendSwitch('remote-debugging-port', process.env.PORTAL_CDP_PORT || '9333');
}

/** @type {Electron.BrowserWindow | null} */
let mainWindow = null;
/** @type {Electron.WebContentsView | null} */
let chromeView = null;
/** @type {Electron.WebContentsView | null} */
let shellView = null;
/** @type {Electron.WebContentsView | null} */
let multicaView = null;

/** @type {'portal' | 'multica' | 'bspbuddy'} */
let activeSurface = 'portal';
/** mock | real */
let bspbuddyMode = 'mock';
/** embed | protocol | http */
let bspbuddyLaunch = 'embed';
/** mock | real */
let multicaMode = 'mock';
/** embed | protocol | http */
let multicaLaunch = 'embed';

/** @type {Awaited<ReturnType<typeof loadBspbuddyEmbed>> | null} */
let buddyEmbed = null;
let buddyBootError = null;
/** 本次进程内是否已成功为 BspBuddy 换票。内存态：重启后重置，自动用 Portal 登录态重新换票。 */
let bspbuddyLoggedIn = false;
let multicaBootError = null;
let multicaTokenInjected = false;
/** 最近一次换票 JWT，供「打开 Multica Web」/ preferWeb 复用（不进 URL） */
let lastMulticaToken = null;

/** @type {import('node:child_process').ChildProcess | null} */
let serverProc = null;
let weStartedServer = false;
/** @type {import('node:child_process').ChildProcess | null} */
let rendererProc = null;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    const deep = argv.find((a) => typeof a === 'string' && /^(multica|bspbuddy|multica-portal):\/\//i.test(a));
    if (deep) void handleDeepLink(deep);
    else focusMain();
  });
}

async function fetchOk(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * 解析 .env 文本（与 lib/config.js 同款极简解析）。
 */
function parseDotEnv(text) {
  const vars = {};
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (m) vars[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return vars;
}

/**
 * 打包产物没有 portal/.env（密钥不进包）。启动 server 前从可配置位置
 * 读取 .env 并注入子进程环境变量：
 *   1) exe 同级目录（win-unpacked/.env，分发后用户可自行放置）
 *   2) 应用根目录（resources/app/.env）
 * 已存在的环境变量优先（与 lib/config.js 语义一致，不覆盖）。
 */
function loadExternalEnv() {
  const candidates = [];
  try {
    candidates.push(path.join(path.dirname(process.execPath), '.env'));
  } catch {
    /* ignore */
  }
  candidates.push(path.join(PORTAL_ROOT, '.env'));
  const merged = {};
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    try {
      const parsed = parseDotEnv(fs.readFileSync(file, 'utf8'));
      for (const [k, v] of Object.entries(parsed)) {
        if (!(k in merged)) merged[k] = v;
      }
    } catch (e) {
      console.warn(`[portal-desktop] 读取 ${file} 失败:`, e.message);
    }
  }
  // 外部 .env 的 PORTAL_BASE_URL 覆盖默认 BASE_URL（本地 / 云端共享可切换）。
  // 不改 process.env：避免把外部文件里可能带密钥的变量全局泄漏。
  if (typeof merged.PORTAL_BASE_URL === 'string' && merged.PORTAL_BASE_URL) {
    BASE_URL = merged.PORTAL_BASE_URL.replace(/\/?$/, '');
  }
  return merged;
}

/** FastAPI 验 portal_code 必须打到当前统一入口。安装包禁止沿用本机 3100（不会起本地 Portal）。 */
function bindPortalIntrospectEnv() {
  const next = `${BASE_URL}/api/portal/codes/introspect`;
  const cur = String(process.env.PORTAL_INTROSPECT_URL || '').trim();
  const loopback = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(?::|\/|$)/i;
  if (IS_PACKAGED() || !cur || loopback.test(cur)) {
    process.env.PORTAL_INTROSPECT_URL = next;
  }
}

async function ensureServer() {
  if (await fetchOk(`${BASE_URL}/api/health`)) return;

  if (IS_PACKAGED()) {
    throw new Error(
      `无法连接统一入口 ${BASE_URL}。请确认内网可达后重试；安装包不会在本机起模拟飞书。`,
    );
  }

  const serverEntry = path.join(PORTAL_SERVER_ROOT, 'server.js');
  if (!fs.existsSync(serverEntry)) {
    throw new Error(`Portal 后端入口不存在：${serverEntry}`);
  }

  // 打包后本机没有 `node` 命令：用 Electron 二进制以 Node 模式运行 server.js。
  // 开发态直接 spawn `node`，保持原有行为。
  const useSelfNode = IS_PACKAGED();
  const nodeBin = useSelfNode ? process.execPath : 'node';
  const external = loadExternalEnv();
  const env = {
    ...process.env,
    ...external,
    PORTAL_BASE_URL: BASE_URL,
    ...(useSelfNode ? { ELECTRON_RUN_AS_NODE: '1' } : {}),
  };
  serverProc = spawn(nodeBin, [serverEntry], {
    cwd: PORTAL_SERVER_ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32' && !useSelfNode,
  });
  weStartedServer = true;
  serverProc.stdout?.on('data', (buf) => process.stdout.write(`[portal-server] ${buf}`));
  serverProc.stderr?.on('data', (buf) => process.stderr.write(`[portal-server] ${buf}`));
  serverProc.on('exit', (code) => {
    console.log(`[portal-server] exited code=${code}`);
    serverProc = null;
  });

  for (let i = 0; i < 40; i++) {
    if (await fetchOk(`${BASE_URL}/api/health`)) return;
    await sleep(250);
  }
  throw new Error(`Portal 后端未能在 ${BASE_URL} 就绪，请先手动 npm start`);
}

function contentBounds() {
  if (!mainWindow || mainWindow.isDestroyed()) return { x: 0, y: TITLEBAR_HEIGHT, width: 800, height: 600 };
  const [width, height] = mainWindow.getContentSize();
  return {
    x: 0,
    y: TITLEBAR_HEIGHT,
    width,
    height: Math.max(100, height - TITLEBAR_HEIGHT),
  };
}

function chromeBounds() {
  if (!mainWindow || mainWindow.isDestroyed()) return { x: 0, y: 0, width: 800, height: TITLEBAR_HEIGHT };
  const [width] = mainWindow.getContentSize();
  return { x: 0, y: 0, width, height: TITLEBAR_HEIGHT };
}

function layoutViews() {
  if (chromeView) chromeView.setBounds(chromeBounds());
  const bounds = contentBounds();
  if (shellView) shellView.setBounds(bounds);
  if (multicaView) multicaView.setBounds(bounds);
  if (buddyEmbed?.setEmbedBounds) buddyEmbed.setEmbedBounds(bounds);
}

function hideProductViews() {
  if (multicaView) multicaView.setVisible(false);
  if (buddyEmbed?.hideEmbed) buddyEmbed.hideEmbed();
}

function focusMain() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.center();
  mainWindow.show();
  mainWindow.focus();
  mainWindow.setAlwaysOnTop(true);
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setAlwaysOnTop(false);
  }, 800);
}

function syncChromeNav(surface) {
  if (!chromeView) return;
  chromeView.webContents
    .executeJavaScript(
      `(() => {
        document.querySelectorAll('[data-desktop-nav]').forEach((el) => {
          el.classList.toggle('is-active', el.getAttribute('data-desktop-nav') === ${JSON.stringify(surface)});
        });
      })()`,
    )
    .catch(() => {});
}

/**
 * 钉住 electron 到当前进程，再动态 import BspBuddy embed（ESM）。
 */
async function loadBspbuddyEmbed() {
  const embedPath = path.join(BSPBUDDY_ROOT, 'out', 'main', 'embed.js');
  if (!fs.existsSync(embedPath)) {
    throw new Error(`缺少 BspBuddy embed 构建：${embedPath}（请在 BspBuddy 执行 npm run build）`);
  }

  process.env.BSPBUDDY_BACKEND_DIR = path.join(BSPBUDDY_ROOT, 'backend');
  bindPortalIntrospectEnv();
  // 打包分发：用内置 embeddable Python 直接跑源码（PyInstaller 产物会被部分杀软拦截，
  // 官方签名 embeddable Python 则安全）。main.cjs 侧不设 BSPBUDDY_BACKEND_EXE，
  // 由 fastapi-bridge 检测到 bundled runtime 后自动选择启动方式。
  const runtimePy = path.join(BSPBUDDY_ROOT, 'backend', 'runtime', 'python.exe');
  if (IS_PACKAGED() && fs.existsSync(runtimePy)) {
    process.env.BSPBUDDY_BACKEND_PY = runtimePy;
  }
  if (!process.env.BSPBUDDY_RENDERER_URL && !process.env.ELECTRON_RENDERER_URL) {
    // 优先用已构建的 renderer；dev 可设 BSPBUDDY_RENDERER_URL=http://localhost:5173
    // loadFile 路径由 embed 内部处理
  }

  const electronEntry = require.resolve('electron');
  const originalResolve = Module._resolveFilename;
  Module._resolveFilename = function patched(request, parent, isMain, options) {
    if (request === 'electron') return electronEntry;
    return originalResolve.call(this, request, parent, isMain, options);
  };

  try {
    const mod = await import(pathToFileURL(embedPath).href);
    return mod;
  } finally {
    Module._resolveFilename = originalResolve;
  }
}

/** 并发点击 / 预热不能各 import 一次：bootstrap 中途 bootstrapped 仍为 false，会重复 ipcMain.handle。 */
let buddyEmbedPromise = null;

async function ensureBuddyEmbed() {
  if (buddyEmbed) return buddyEmbed;
  if (!buddyEmbedPromise) {
    buddyEmbedPromise = (async () => {
      const mod = await loadBspbuddyEmbed();
      await mod.bootstrapEmbed();
      buddyEmbed = mod;
      return mod;
    })().catch((err) => {
      buddyEmbedPromise = null;
      buddyEmbed = null;
      throw err;
    });
  }
  return buddyEmbedPromise;
}

async function showPortalSurface(url) {
  activeSurface = 'portal';
  hideProductViews();
  if (shellView) {
    shellView.setVisible(true);
    await shellView.webContents.loadURL(url || `${BASE_URL}/?surface=1`);
  }
  syncChromeNav('portal');
  layoutViews();
  return { ok: true, surface: 'portal', launch: 'embed' };
}

/**
 * 服务器连不上 / 用户主动打开设置：加载本地 server-setup.html。
 * 该页不依赖统一入口，纯本地资源（preload + public/ 静态页），
 * 用户可填写新的服务器地址保存后重连。
 */
async function showServerSetup(message = '') {
  activeSurface = 'setup';
  hideProductViews();
  if (shellView) {
    shellView.setVisible(true);
    const file = path.join(PORTAL_ROOT, 'public', 'server-setup.html');
    await shellView.webContents.loadFile(file, {
      query: { msg: message, base: BASE_URL },
    });
  }
  syncChromeNav('setup');
  layoutViews();
  return { ok: true, surface: 'setup', launch: 'local' };
}

function ensureMulticaView() {
  if (multicaView || !mainWindow || mainWindow.isDestroyed()) return multicaView;
  multicaView = new WebContentsView({
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      partition: 'persist:portal-multica',
    },
  });
  mainWindow.contentView.addChildView(multicaView);
  multicaView.setBounds(contentBounds());
  multicaView.setVisible(false);
  multicaView.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  // 嵌入的 Multica 用 next/font 的 Inter（偏窄偏细，Windows 上观感与系统字体有差距）。
  // 覆盖 --font-sans 为系统字体栈并对齐 BspBuddy 的抗锯齿，保持同一窗口内观感一致。
  multicaView.webContents.on('did-navigate', () => injectMulticaThemeCss(multicaView.webContents));
  multicaView.webContents.on('did-finish-load', () => injectMulticaThemeCss(multicaView.webContents));
  return multicaView;
}

/** 已注入的 CSS key，先 remove 再 insert，避免 SPA 多次导航后样式累积。 */
let multicaCssKey = null;

const MULTICA_THEME_CSS = `
:root, html {
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  --font-inter: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
}
html, body {
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
`;

async function injectMulticaThemeCss(webContents) {
  if (!webContents || webContents.isDestroyed()) return;
  const url = webContents.getURL() || '';
  if (!/^https?:\/\//.test(url)) return;
  try {
    if (multicaCssKey) {
      await webContents.removeInsertedCSS(multicaCssKey).catch(() => {});
      multicaCssKey = null;
    }
    multicaCssKey = await webContents.insertCSS(MULTICA_THEME_CSS);
  } catch (err) {
    console.warn('[portal-desktop] injectMulticaThemeCss:', err instanceof Error ? err.message : err);
  }
}

async function exchangeMulticaPortalCode(code) {
  const res = await fetch(`${MULTICA_BASE_URL}/auth/portal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error || data.message || `HTTP ${res.status}`;
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  if (!data.token) throw new Error('Multica 换票未返回 token');
  return data;
}

/** Multica Web 根路径 `/` 是营销落地页；嵌入必须进产品入口（/login 会认 token 再跳工作区）。 */
function multicaAppEntryUrl(base) {
  const root = String(base || MULTICA_WEB_URL || '').replace(/\/+$/, '');
  return `${root}/login?portal_embed=1`;
}

/**
 * Multica view 是否已停在产品页（工作区/onboarding，非 `/`、`/login`）。
 * 切换回来时若已就绪就直接复用，避免重载 /login 闪登录框。
 */
function multicaViewReady() {
  if (!multicaView || multicaView.webContents.isDestroyed()) return false;
  const url = multicaView.webContents.getURL() || '';
  const root = String(MULTICA_WEB_URL || '').replace(/\/+$/, '');
  if (!url.startsWith(root)) return false;
  let path = '/';
  try {
    path = new URL(url).pathname;
  } catch {
    /* ignore */
  }
  return path !== '/' && path !== '/login' && path !== '/login/' && path !== '';
}

/** 与 Multica `generateCSRFToken` 同算法：hex(nonce)+"."+hex(HMAC-SHA256(nonce, jwt)) */
function generateMulticaCsrf(authToken) {
  const nonce = crypto.randomBytes(16);
  const sig = crypto.createHmac('sha256', authToken).update(nonce).digest('hex');
  return `${nonce.toString('hex')}.${sig}`;
}

/**
 * Multica Web 默认 cookie 鉴权（HttpOnly `multica_auth` 在 **Web origin**）。
 * 主进程对 :8080 换票拿到的 Set-Cookie 不会落到 :3000，必须在 embed session 里手种。
 * 同时写 localStorage.multica_token，兼容 legacy token 模式。
 */
async function plantMulticaWebAuth(webOrigin, token) {
  const view = ensureMulticaView();
  const root = String(webOrigin || MULTICA_WEB_URL || '').replace(/\/+$/, '');
  const ses = view.webContents.session;
  const ttlSec = 30 * 24 * 60 * 60;
  const base = {
    url: root,
    path: '/',
    sameSite: 'strict',
    expirationDate: Math.floor(Date.now() / 1000) + ttlSec,
  };
  await ses.cookies.set({
    ...base,
    name: 'multica_auth',
    value: token,
    httpOnly: true,
  });
  await ses.cookies.set({
    ...base,
    name: 'multica_csrf',
    value: generateMulticaCsrf(token),
    httpOnly: false,
  });
  await ses.cookies.set({
    ...base,
    name: 'multica_logged_in',
    value: '1',
    httpOnly: false,
    sameSite: 'lax',
  });
}

async function loadURLIgnoreAbort(webContents, url) {
  try {
    await webContents.loadURL(url);
    return;
  } catch (e) {
    const msg = e && e.message ? e.message : String(e);
    // Chromium ERR_ABORTED (-3): often a superseded navigation / Fast Refresh.
    // If the frame already landed on the Multica host, treat as success.
    if (/\(-3\)/.test(msg) || /ERR_ABORTED/i.test(msg)) {
      const cur = webContents.getURL() || '';
      if (cur.startsWith('http://127.0.0.1:3000') || cur.startsWith('http://localhost:3000') || cur.startsWith(String(MULTICA_WEB_URL || '').replace(/\/+$/, ''))) {
        console.warn('[portal-desktop] loadURL aborted but page is on Multica; continuing', cur);
        return;
      }
      console.warn('[portal-desktop] loadURL aborted, retry once:', url);
      await webContents.loadURL(url);
      return;
    }
    throw e;
  }
}

async function loadMulticaWebWithToken(webUrl, token) {
  const view = ensureMulticaView();
  const root = String(webUrl || MULTICA_WEB_URL || '').replace(/\/+$/, '');
  const entry = multicaAppEntryUrl(root);
  await plantMulticaWebAuth(root, token);
  await loadURLIgnoreAbort(view.webContents, entry);
  // 兼容 legacy token 模式；不强制 reload，避免打断 cookie 鉴权后的跳转
  await view.webContents
    .executeJavaScript(
      `try { localStorage.setItem('multica_token', ${JSON.stringify(token)}); } catch (_) {} true;`,
    )
    .catch(() => {});
  multicaTokenInjected = true;
  lastMulticaToken = token || lastMulticaToken;
}

async function loadMulticaSessionFallback(token, user) {
  const view = ensureMulticaView();
  const q = new URLSearchParams({
    surface: '1',
    web: MULTICA_WEB_URL,
  });
  // 不把 JWT 放进 URL（避免日志泄露）；load 后再注入
  await view.webContents.loadURL(`${BASE_URL}/multica-session.html?${q.toString()}`);
  const payload = { token: token || '', user: user || null };
  await view.webContents.executeJavaScript(
    `window.__PORTAL_MULTICA__ = ${JSON.stringify(payload)};
     if (typeof window.bootMulticaSession === 'function') window.bootMulticaSession(window.__PORTAL_MULTICA__);
     true;`,
  );
  multicaTokenInjected = Boolean(token);
  if (token) lastMulticaToken = token;
}

async function showMulticaSurface(opts = {}) {
  activeSurface = 'multica';
  syncChromeNav('multica');
  if (buddyEmbed?.hideEmbed) buddyEmbed.hideEmbed();
  if (shellView) shellView.setVisible(false);

  const view = ensureMulticaView();
  view.setVisible(true);
  layoutViews();

  // mock：Portal 落地页
  if (multicaMode !== 'real' || multicaLaunch !== 'embed') {
    const url =
      opts.url ||
      `${BASE_URL}/product.html?product=multica&surface=1`;
    await view.webContents.loadURL(url);
    multicaBootError = null;
    return { ok: true, surface: 'multica', launch: multicaLaunch || 'http' };
  }

  // real + embed：换票 → 优先 Multica Web；Web 未就绪则会话页兜底（仍算接入成功）
  try {
    // 纯切换（非新换票/非强制打开）：view 已停在产品页就复用，避免重载 /login 闪登录框。
    // 不依赖 multicaTokenInjected（内存态）：persist session 的 cookie 登录路径不会置该标记，
    // 若依赖它，重启后（cookie 仍在）每次切换都会重载 /login 闪登录框。
    const switchingOnly = !opts.code && !opts.token && !opts.preferWeb;
    if (switchingOnly && multicaViewReady()) {
      multicaBootError = null;
      return { ok: true, surface: 'multica', launch: 'embed', ui: 'web', reused: true };
    }

    let token = opts.token || null;
    let user = opts.user || null;
    if (opts.code) {
      const exchanged = await exchangeMulticaPortalCode(opts.code);
      token = exchanged.token;
      user = exchanged.user;
      lastMulticaToken = token;
      console.log(
        '[portal-desktop] Multica exchange ok:',
        user?.name || user?.email || 'user',
      );
    }
    if (!token && lastMulticaToken) token = lastMulticaToken;

    const webUp = await fetchOk(MULTICA_WEB_URL);
    // preferWeb：会话页「打开 Multica Web」；或 Web 已就绪时直接嵌看板
    if (token && (opts.preferWeb || webUp)) {
      if (!webUp) {
        throw new Error(
          `Multica Web 未就绪（${MULTICA_WEB_URL}）。请先启动 apps/web（pnpm dev / next dev）`,
        );
      }
      await loadMulticaWebWithToken(MULTICA_WEB_URL, token);
      multicaBootError = null;
      return { ok: true, surface: 'multica', launch: 'embed', ui: 'web' };
    }

    if (token) {
      await loadMulticaSessionFallback(token, user);
      multicaBootError = `web_unavailable:${MULTICA_WEB_URL}`;
      console.warn('[portal-desktop] Multica Web 未就绪，已用会话页兜底', MULTICA_WEB_URL);
      return { ok: true, surface: 'multica', launch: 'embed', ui: 'session', warning: multicaBootError };
    }

    if (!multicaTokenInjected) {
      if (webUp) {
        await view.webContents.loadURL(multicaAppEntryUrl(MULTICA_WEB_URL));
        return { ok: true, surface: 'multica', launch: 'embed', ui: 'web' };
      }
      throw new Error(
        `尚未换票且 Multica Web 未就绪（${MULTICA_WEB_URL}）。请从 Portal「进入 Multica」签发`,
      );
    }
    multicaBootError = null;
    return { ok: true, surface: 'multica', launch: 'embed' };
  } catch (e) {
    multicaBootError = e.message || String(e);
    console.error('[portal-desktop] multica embed failed:', multicaBootError);
    if (shellView) {
      view.setVisible(false);
      shellView.setVisible(true);
      await shellView.webContents.loadURL(
        `${BASE_URL}/embed-error.html?product=multica&msg=${encodeURIComponent(multicaBootError)}`,
      );
    }
    return { ok: false, error: multicaBootError, surface: 'multica' };
  }
}

async function issuePortalCodeForBspbuddy() {
  if (!shellView || shellView.webContents.isDestroyed()) return null;
  try {
    const result = await shellView.webContents.executeJavaScript(
      `fetch('/api/portal/codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'bspbuddy' })
      }).then((r) => r.json()).catch(() => ({ error: 'fetch_failed' }))`,
      true,
    );
    return typeof result === 'object' && result && typeof result.code === 'string' ? result.code : null;
  } catch (e) {
    console.warn('[portal-desktop] 签发 bspbuddy code 失败：', e && e.message ? e.message : e);
    return null;
  }
}

async function showBspbuddySurface(opts = {}) {
  activeSurface = 'bspbuddy';
  syncChromeNav('bspbuddy');

  try {
    const embed = await ensureBuddyEmbed();
    const bounds = contentBounds();
    if (shellView) shellView.setVisible(false);
    if (multicaView) multicaView.setVisible(false);

    let code = opts.code || null;
    // 顶栏切换/深链无 code 时：本次进程尚未换过票就用 Portal 登录态自动换票，
    // 避免重启后 BspBuddy 会话（main 内存态）丢失而回落成本地默认「User」。
    if (!code && !bspbuddyLoggedIn) {
      code = await issuePortalCodeForBspbuddy();
    }
    if (code) {
      const login = await embed.loginWithPortalCode(code, opts.tenantId);
      if (!login.ok) {
        buddyBootError = login.error;
        if (shellView) {
          shellView.setVisible(true);
          await shellView.webContents.loadURL(
            `${BASE_URL}/embed-error.html?product=bspbuddy&msg=${encodeURIComponent(login.error)}`,
          );
        }
        return { ok: false, error: login.error, surface: 'bspbuddy' };
      }
      bspbuddyLoggedIn = true;
    } else if (!bspbuddyLoggedIn) {
      // 签不到 code（Portal 未登录）：回 Portal 登录页，别让用户看到错误的本地默认账号
      console.warn('[portal-desktop] bspbuddy 无登录态且无法自动换票，返回 Portal 登录');
      await showPortalSurface(`${BASE_URL}/?surface=1`);
      return { ok: false, error: 'portal_not_logged_in', surface: 'bspbuddy' };
    }

    await embed.mountEmbedView(mainWindow, bounds);
    embed.showEmbed();
    layoutViews();
    buddyBootError = null;
    return { ok: true, surface: 'bspbuddy', launch: 'embed' };
  } catch (e) {
    buddyBootError = e.message || String(e);
    console.error('[portal-desktop] bspbuddy embed failed:', buddyBootError);
    if (shellView) {
      shellView.setVisible(true);
      await shellView.webContents.loadURL(
        `${BASE_URL}/embed-error.html?product=bspbuddy&msg=${encodeURIComponent(buddyBootError)}`,
      );
    }
    return { ok: false, error: buddyBootError, surface: 'bspbuddy' };
  }
}

async function showSurface(surface, opts = {}) {
  if (surface === 'portal') return showPortalSurface(opts.url);
  if (surface === 'multica') return showMulticaSurface(opts);
  if (surface === 'bspbuddy') return showBspbuddySurface(opts);
  return { ok: false, error: 'invalid_surface' };
}

/**
 * 从 Portal 会话签发 code 并进入产品表面（同窗）。
 */
async function enterProduct(product, redirectUrl) {
  if (product === 'multica') {
    let code = optsCodeFromUrl(redirectUrl);
    if (
      !code &&
      typeof redirectUrl === 'string' &&
      !redirectUrl.includes('://') &&
      redirectUrl.length > 8
    ) {
      code = redirectUrl;
    }
    // mock：redirect 常为 Portal mock SSO / product.html
    if (multicaMode !== 'real' || multicaLaunch !== 'embed') {
      const url =
        typeof redirectUrl === 'string' && redirectUrl.startsWith('http')
          ? redirectUrl.includes('surface=')
            ? redirectUrl
            : redirectUrl + (redirectUrl.includes('?') ? '&' : '?') + 'surface=1'
          : null;
      return showMulticaSurface({ url: url || undefined, code: code || undefined });
    }
    return showMulticaSurface({ code: code || undefined });
  }

  if (product === 'bspbuddy') {
    let code = optsCodeFromUrl(redirectUrl);
    if (
      !code &&
      typeof redirectUrl === 'string' &&
      !redirectUrl.includes('://') &&
      redirectUrl.length > 8
    ) {
      code = redirectUrl;
    }
    return showBspbuddySurface({ code: code || undefined });
  }

  return { ok: false, error: 'invalid_product' };
}

function optsCodeFromUrl(redirectUrl) {
  if (typeof redirectUrl !== 'string') return null;
  try {
    if (redirectUrl.startsWith('bspbuddy://') || redirectUrl.startsWith('http')) {
      return new URL(redirectUrl).searchParams.get('code');
    }
  } catch {
    /* ignore */
  }
  return null;
}

async function handleDeepLink(raw) {
  try {
    const u = new URL(raw);
    const hostPath = `${u.host}${u.pathname}`.replace(/^\/+/, '');
    if (u.protocol === 'multica-portal:') {
      await showPortalSurface(`${BASE_URL}/${hostPath}${u.search}`);
      focusMain();
      return;
    }
    if (u.protocol === 'multica:') {
      const code = u.searchParams.get('code') || undefined;
      if (multicaMode === 'real' && multicaLaunch === 'embed') {
        await showMulticaSurface({ code });
      } else {
        await showMulticaSurface({
          url: `${BASE_URL}/mock/multica/auth/sso${u.search}${u.search ? '&' : '?'}surface=1`,
        });
      }
      focusMain();
      return;
    }
    if (u.protocol === 'bspbuddy:') {
      const code = u.searchParams.get('code') || undefined;
      await showBspbuddySurface({ code });
      focusMain();
      return;
    }
  } catch (e) {
    console.error('[deep-link]', e.message);
  }
  await showPortalSurface();
  focusMain();
}

function buildAppMenu() {
  const template = [
    {
      label: '窗口',
      submenu: [
        { label: 'Portal 入口', accelerator: 'CmdOrCtrl+1', click: () => void showSurface('portal') },
        { label: 'Multica', accelerator: 'CmdOrCtrl+2', click: () => void showSurface('multica') },
        { label: 'BspBuddy', accelerator: 'CmdOrCtrl+3', click: () => void showSurface('bspbuddy') },
        { type: 'separator' },
        { role: 'minimize' },
        { role: 'close' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
  ];
  if (process.platform === 'darwin') {
    template.unshift({
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    });
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    focusMain();
    return mainWindow;
  }

  const isMac = process.platform === 'darwin';
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    title: 'Portal · 统一入口',
    show: false,
    backgroundColor: '#fafafa',
    autoHideMenuBar: true,
    ...(isMac
      ? {
          titleBarStyle: 'hiddenInset',
          trafficLightPosition: { x: 14, y: 12 },
        }
      : {
          titleBarStyle: 'hidden',
          titleBarOverlay: {
            color: '#ffffff',
            symbolColor: '#1a1a1a',
            height: TITLEBAR_HEIGHT,
          },
        }),
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  chromeView = new WebContentsView({
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  shellView = new WebContentsView({
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.contentView.addChildView(chromeView);
  mainWindow.contentView.addChildView(shellView);
  chromeView.setBounds(chromeBounds());
  shellView.setBounds(contentBounds());

  chromeView.webContents.loadURL(`${BASE_URL}/chrome.html`);
  shellView.webContents.loadURL(`${BASE_URL}/?surface=1`);

  shellView.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('resize', () => layoutViews());
  mainWindow.once('ready-to-show', () => focusMain());
  setTimeout(() => focusMain(), 1200);
  mainWindow.on('closed', () => {
    if (buddyEmbed?.destroyEmbed) buddyEmbed.destroyEmbed();
    buddyEmbed = null;
    mainWindow = null;
    chromeView = null;
    shellView = null;
    multicaView = null;
    multicaTokenInjected = false;
    lastMulticaToken = null;
  });

  return mainWindow;
}

/** 从当前 BASE_URL 拉取 health，刷新 multica/bspbuddy 模式与地址。失败保持原值。 */
async function refreshHealth() {
  try {
    const h = await (await fetch(`${BASE_URL}/api/health`)).json();
    bspbuddyMode = h.bspbuddyMode === 'real' ? 'real' : 'mock';
    bspbuddyLaunch = h.bspbuddyLaunch || (bspbuddyMode === 'real' ? 'embed' : 'http');
    multicaMode = h.multicaMode === 'real' ? 'real' : 'mock';
    multicaLaunch = h.multicaLaunch || (multicaMode === 'real' ? 'embed' : 'http');
    if (typeof h.multicaBaseUrl === 'string' && h.multicaBaseUrl) {
      MULTICA_BASE_URL = h.multicaBaseUrl.replace(/\/+$/, '');
    }
    if (typeof h.multicaWebUrl === 'string' && h.multicaWebUrl) {
      MULTICA_WEB_URL = h.multicaWebUrl.replace(/\/+$/, '');
    }
  } catch {
    /* keep previous values */
  }
}

function registerIpc() {
  ipcMain.handle('portal:get-info', () => ({
    isDesktop: true,
    version: app.getVersion(),
    baseUrl: BASE_URL,
    singleWindow: true,
    activeSurface,
    bspbuddyMode,
    bspbuddyLaunch,
    bspbuddyRoot: BSPBUDDY_ROOT,
    buddyBootError,
    multicaMode,
    multicaLaunch,
    multicaBaseUrl: MULTICA_BASE_URL,
    multicaWebUrl: MULTICA_WEB_URL,
    multicaBootError,
    productsOpen: {
      multica: activeSurface === 'multica',
      bspbuddy: activeSurface === 'bspbuddy',
    },
  }));

  ipcMain.handle('portal:get-server-url', () => ({
    baseUrl: BASE_URL,
    savedUrl: loadUserSettings().portalBaseUrl || '',
  }));

  ipcMain.handle('portal:test-server-url', async (_evt, payload = {}) => {
    const raw = typeof payload.url === 'string' ? payload.url.trim() : '';
    if (!raw) return { ok: false, error: 'empty_url' };
    let url;
    try {
      const parsed = new URL(raw);
      if (!/^https?:$/.test(parsed.protocol)) throw new Error('仅支持 http/https');
      url = parsed.toString().replace(/\/+$/, '');
    } catch {
      return { ok: false, error: 'invalid_url' };
    }
    try {
      const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) return { ok: false, error: 'http_' + res.status, url };
      const h = await res.json();
      return {
        ok: true,
        url,
        multicaMode: h.multicaMode === 'real' ? 'real' : 'mock',
        bspbuddyMode: h.bspbuddyMode === 'real' ? 'real' : 'mock',
      };
    } catch (e) {
      return { ok: false, error: e.name === 'TimeoutError' ? 'timeout' : e.message, url };
    }
  });

  ipcMain.handle('portal:set-server-url', async (_evt, payload = {}) => {
    const raw = typeof payload.url === 'string' ? payload.url.trim() : '';
    if (!raw) return { ok: false, error: 'empty_url' };
    let url;
    try {
      const parsed = new URL(raw);
      if (!/^https?:$/.test(parsed.protocol)) throw new Error('仅支持 http/https');
      url = parsed.toString().replace(/\/+$/, '');
    } catch {
      return { ok: false, error: 'invalid_url' };
    }
    // 保存并立即应用到 BASE_URL
    saveUserSettings({ portalBaseUrl: url });
    BASE_URL = url;
    bindPortalIntrospectEnv();
    // 探活（带超时）：连不上也保留已保存的地址，下次启动会继续重试
    try {
      const res = await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) return { ok: false, error: 'unreachable', url };
    } catch {
      return { ok: false, error: 'unreachable', url };
    }
    await refreshHealth();
    return { ok: true, url };
  });

  ipcMain.handle('portal:show-surface', async (_evt, payload = {}) => {
    const surface = payload.surface;
    return showSurface(surface, payload);
  });

  ipcMain.handle('portal:open-product', async (_evt, payload = {}) => {
    const product = payload.product;
    const url = payload.url;
    if (product !== 'multica' && product !== 'bspbuddy') {
      return { ok: false, error: 'invalid_product' };
    }
    return enterProduct(product, url);
  });

  ipcMain.handle('portal:focus-portal', async (_evt, payload = {}) => {
    await showPortalSurface(typeof payload.url === 'string' ? payload.url : undefined);
    focusMain();
    return { ok: true };
  });

  ipcMain.handle('portal:focus-product', async (_evt, payload = {}) => {
    const product = payload.product;
    if (product !== 'multica' && product !== 'bspbuddy') return { ok: false, error: 'invalid_product' };
    // 顶栏切换：已进入过则直接显示表面；BspBuddy 无 code 时复用已挂载 view
    return showSurface(product);
  });

  ipcMain.handle('portal:show-server-setup', async () => {
    await showServerSetup('统一入口地址（服务器 IP 变更时在此修改，无需重新安装）。');
    return { ok: true };
  });
}

function registerProtocols() {
  const argv1 = process.argv.length >= 2 ? [path.resolve(process.argv[1])] : [];
  const register = (scheme) => {
    if (process.defaultApp && argv1.length) {
      app.setAsDefaultProtocolClient(scheme, process.execPath, argv1);
    } else {
      app.setAsDefaultProtocolClient(scheme);
    }
  };
  register('multica-portal');
  register('multica');
  // embed 模式不抢注 bspbuddy；mock 仍可注册便于深链测
  if (bspbuddyMode !== 'real' && bspbuddyLaunch !== 'embed') {
    register('bspbuddy');
  } else {
    console.log('[portal-desktop] 不注册 bspbuddy://（单窗 embed / real）');
  }
}

app.whenReady().then(async () => {
  app.setName('Portal');
  buildAppMenu();
  registerIpc();
  // 先读外部 .env 决定 BASE_URL（本地 / 云端共享），再探活/起 server。
  // 用户设置页保存的地址优先级最高，覆盖 .env 与打包默认值。
  loadExternalEnv();
  applyUserServerUrl();
  createMainWindow();
  let connected = false;
  try {
    await ensureServer();
    connected = true;
  } catch (e) {
    console.error(e.message);
    connected = false;
  }
  if (!connected) {
    // 服务器连不上：不退出，引导到本地设置页让用户填地址（IP 变更无需重新打包）。
    await showServerSetup('无法连接统一入口 ' + BASE_URL + '。请确认内网可达，或在下方填写新的服务器地址。');
    return;
  }

  try {
    const h = await (await fetch(`${BASE_URL}/api/health`)).json();
    bspbuddyMode = h.bspbuddyMode === 'real' ? 'real' : 'mock';
    bspbuddyLaunch = h.bspbuddyLaunch || (bspbuddyMode === 'real' ? 'embed' : 'http');
    multicaMode = h.multicaMode === 'real' ? 'real' : 'mock';
    multicaLaunch = h.multicaLaunch || (multicaMode === 'real' ? 'embed' : 'http');
    if (typeof h.multicaBaseUrl === 'string' && h.multicaBaseUrl) {
      MULTICA_BASE_URL = h.multicaBaseUrl.replace(/\/+$/, '');
    }
    if (typeof h.multicaWebUrl === 'string' && h.multicaWebUrl) {
      MULTICA_WEB_URL = h.multicaWebUrl.replace(/\/+$/, '');
    }
  } catch {
    bspbuddyMode = 'mock';
    bspbuddyLaunch = 'http';
    multicaMode = 'mock';
    multicaLaunch = 'http';
  }
  bindPortalIntrospectEnv();
  console.log(
    `[portal-desktop] BSPBUDDY_ROOT=${BSPBUDDY_ROOT} mode=${bspbuddyMode} launch=${bspbuddyLaunch}`,
  );
  console.log(
    `[portal-desktop] MULTICA api=${MULTICA_BASE_URL} web=${MULTICA_WEB_URL} mode=${multicaMode} launch=${multicaLaunch}`,
  );
  registerProtocols();

  // 预热 embed（不阻塞首屏）
  if (bspbuddyMode === 'real' || bspbuddyLaunch === 'embed') {
    ensureBuddyEmbed().catch((e) => {
      console.warn('[portal-desktop] embed preload skipped:', e.message);
      buddyBootError = e.message;
    });
  }

  const deep = process.argv.find((a) => typeof a === 'string' && /^(multica|bspbuddy|multica-portal):\/\//i.test(a));
  if (deep) void handleDeepLink(deep);

  if (SMOKE) {
    setTimeout(async () => {
      await showSurface('multica');
      await showSurface('bspbuddy');
      await showSurface('portal');
      console.log('[smoke] single-window surfaces ok');
      app.quit();
    }, 800);
  }
});

app.on('activate', () => {
  if (!mainWindow || mainWindow.isDestroyed()) createMainWindow();
  else focusMain();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (buddyEmbed?.destroyEmbed) buddyEmbed.destroyEmbed();
  if (weStartedServer && serverProc && !serverProc.killed) serverProc.kill();
  if (rendererProc && !rendererProc.killed) rendererProc.kill();
});
