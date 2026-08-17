// Multica / BspBuddy 的本地 mock 身份与账户数据。
// 对应真实仓库里 `findOrCreateUser` / `User + 默认 tenant` 的「按 union_id 映射/建户」逻辑。

import { enrichIdentity, resolveBspbuddyTenantId, tenantDisplayName } from './orgTenantMap.js';

export const DEMO_USERS = [
  {
    id: 'alice',
    name: '陈晓露',
    union_id: 'on_6f3c9a1e2b4d5870a9c2e1f4b6d8a3c5',
    open_id: 'ou_4e2b8a6c0f1d3e5b7a9c2d4e6f8a0b1c',
    email: 'chen.xiaolu@acme.example.com',
    // auth-001 P1: two orgs → two tenants
    org_id: 'org_acme',
    tenant_key: 'org_acme',
  },
  {
    id: 'bob',
    name: '张明远',
    union_id: 'on_8a1c3e5b7d9f0a2c4e6b8d0a2c4e6b8d',
    open_id: 'ou_1c3e5b7d9f0a2c4e6b8d0a2c4e6b8d0',
    email: 'zhang.mingyuan@beta.example.com',
    org_id: 'org_beta',
    tenant_key: 'org_beta',
  },
];

export function identityFromDemo(user) {
  return enrichIdentity({
    union_id: user.union_id,
    open_id: user.open_id,
    name: user.name,
    email: user.email,
    org_id: user.org_id || '',
    tenant_key: user.tenant_key || user.org_id || '',
    source: 'feishu (mock)',
  });
}

export const PRODUCTS = {
  multica: {
    id: 'multica',
    name: 'Multica',
    tagline: 'AI 协作看板 · 人与 agent 共用',
    desc: 'Issue → Task → daemon 执行，进度与 diff 挂在同一实体。',
    sessionCookie: 'mock:multica.sid',
    ssoPath: '/mock/multica/auth/sso',
    exchangePath: '/mock/multica/exchange',
    realEndpoint: 'POST /auth/portal',
    realSso: '{Multica}/auth/sso',
  },
  bspbuddy: {
    id: 'bspbuddy',
    name: 'BspBuddy',
    tagline: '企业 AI 工作台 · 治理与专家',
    desc: 'tenant 隔离、专家订阅、skill/rule 分发、客户视图。',
    sessionCookie: 'mock:bspbuddy.sid',
    ssoPath: '/mock/bspbuddy/auth/sso',
    exchangePath: '/mock/bspbuddy/exchange',
    realEndpoint: 'POST /api/auth/portal',
    realSso: '{BspBuddy}/auth/sso',
  },
};

// 按 union_id find-or-create 产品侧账户；两侧是独立账户，不合并业务表。
export function productAccount(store, product, identity) {
  const key = `acct:${product.id}:${identity.union_id}`;
  let acct = store.get(key);
  if (!acct) {
    const shortId = identity.union_id.slice(0, 8);
    acct = {
      user: {
        id: `${product.id}-u-${shortId}`,
        name: identity.name || shortId,
        email: identity.email || '',
      },
      ...(product.id === 'multica'
        ? { workspace: { id: 'ws-demo-01', name: '演示工作区（外发项目）' } }
        : { tenant: { id: '', name: '', roles: ['admin'] } }),
    };
  }
  if (product.id === 'bspbuddy') {
    const tenantId = resolveBspbuddyTenantId(identity);
    acct.tenant = {
      id: tenantId,
      name: tenantDisplayName(tenantId),
      roles: acct.tenant?.roles || ['admin'],
    };
  }
  store.set(key, acct, 30 * 24 * 3600_000);
  return acct;
}
