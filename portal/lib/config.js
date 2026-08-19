import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// 极简 .env 加载（不引入 dotenv 依赖）
const envFile = resolve(process.cwd(), '.env');
if (existsSync(envFile)) {
  for (const raw of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (m && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

export const config = {
  port: Number(process.env.PORT || 3100),
  baseUrl: (process.env.PORTAL_BASE_URL || 'http://localhost:3100').replace(/\/+$/, ''),
  sessionSecret: process.env.SESSION_SECRET || 'dev-only-change-me',
  feishu: {
    mode: (process.env.FEISHU_MODE || 'dev').toLowerCase() === 'prod' ? 'prod' : 'dev',
    appId: process.env.FEISHU_APP_ID || '',
    appSecret: process.env.FEISHU_APP_SECRET || '',
  },
  // bspbuddy: mock = 本地 /mock/bspbuddy/*；real = 真仓
  // launch: embed = Portal Desktop 单窗嵌入（real 默认）；protocol = bspbuddy://；http = 网页 SSO
  bspbuddy: {
    mode: (process.env.BSPBUDDY_MODE || 'mock').toLowerCase() === 'real' ? 'real' : 'mock',
    baseUrl: (process.env.BSPBUDDY_BASE_URL || 'http://127.0.0.1:52020').replace(/\/+$/, ''),
    // Native IDE is not on the Portal host; loopback 127.0.0.1:52020 is rewritten to Portal hostname unless this is set.
    publicBaseUrl: (process.env.BSPBUDDY_PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
    ssoPath: process.env.BSPBUDDY_SSO_PATH || '/auth/sso',
    launch: (() => {
      const raw = (process.env.BSPBUDDY_LAUNCH || '').toLowerCase();
      if (raw === 'http' || raw === 'protocol' || raw === 'embed') return raw;
      return (process.env.BSPBUDDY_MODE || 'mock').toLowerCase() === 'real' ? 'embed' : 'http';
    })(),
  },
  // multica: mock = 本地 /mock/multica/*；real = 真仓 API
  // launch: embed = Portal Desktop 单窗加载 Multica Web（real 默认）；protocol / http
  multica: {
    mode: (process.env.MULTICA_MODE || 'mock').toLowerCase() === 'real' ? 'real' : 'mock',
    baseUrl: (process.env.MULTICA_BASE_URL || 'http://127.0.0.1:8080').replace(/\/+$/, ''),
    ssoPath: process.env.MULTICA_SSO_PATH || '/auth/sso',
    webUrl: (process.env.MULTICA_WEB_URL || 'http://127.0.0.1:3000').replace(/\/+$/, ''),
    launch: (() => {
      const raw = (process.env.MULTICA_LAUNCH || '').toLowerCase();
      if (raw === 'http' || raw === 'protocol' || raw === 'embed') return raw;
      return (process.env.MULTICA_MODE || 'mock').toLowerCase() === 'real' ? 'embed' : 'http';
    })(),
  },
  codeTtlMs: 60_000,          // portal_code 一次性 · TTL 60s
  sessionTtlMs: 8 * 3600_000, // Portal / mock 产品会话 8h
};
