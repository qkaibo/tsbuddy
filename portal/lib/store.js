import crypto from 'node:crypto';

// 内存键值存储 + 签名 cookie 会话（本地演示用；生产换 Redis + 真 JWT）
export function createStore({ secret }) {
  const map = new Map();

  const sign = (token) => crypto.createHmac('sha256', secret).update(token).digest('base64url');

  function parseCookies(req) {
    const out = {};
    for (const part of (req.headers.cookie || '').split(';')) {
      const eq = part.indexOf('=');
      if (eq <= 0) continue;
      const name = part.slice(0, eq).trim();
      const value = part.slice(eq + 1).trim();
      try { out[name] = decodeURIComponent(value); } catch { out[name] = value; }
    }
    return out;
  }

  return {
    set(key, value, ttlMs) {
      map.set(key, { data: value, expiresAt: Date.now() + ttlMs });
    },
    get(key) {
      const e = map.get(key);
      if (!e) return null;
      if (e.expiresAt < Date.now()) { map.delete(key); return null; }
      return e.data;
    },
    take(key) {
      const v = this.get(key);
      if (v !== null) map.delete(key); // 一次性
      return v;
    },
    delete(key) {
      map.delete(key);
    },

    // --- 签名 cookie 会话 ---
    createCookieSession(req, res, name, data, ttlMs) {
      const token = crypto.randomBytes(24).toString('base64url');
      map.set(token, { data, expiresAt: Date.now() + ttlMs });
      res.append(
        'Set-Cookie',
        `${name}=${encodeURIComponent(token + '.' + sign(token))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(ttlMs / 1000)}`,
      );
      return token;
    },
    readCookieSession(req, name) {
      const raw = parseCookies(req)[name];
      if (!raw) return null;
      const i = raw.lastIndexOf('.');
      if (i <= 0) return null;
      const token = raw.slice(0, i);
      if (sign(token) !== raw.slice(i + 1)) return null;
      const e = map.get(token);
      if (!e) return null;
      if (e.expiresAt < Date.now()) { map.delete(token); return null; }
      return e.data;
    },
    clearCookieSession(res, name) {
      res.append('Set-Cookie', `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    },
  };
}
