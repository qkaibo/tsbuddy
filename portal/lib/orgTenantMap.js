// Feishu org / enterprise → BspBuddy tenant (auth-001 P1).
// Env: FEISHU_ORG_TO_TENANT_JSON={"org_acme":"tenant_demo","org_beta":"tenant_beta"}
// Optional names: FEISHU_TENANT_NAMES_JSON={"tenant_demo":"Demo Enterprise","tenant_beta":"Beta Enterprise"}

const DEFAULT_ORG_MAP = {
  org_acme: 'tenant_demo',
  org_beta: 'tenant_beta',
};

const DEFAULT_TENANT_NAMES = {
  tenant_demo: 'Demo Enterprise',
  tenant_beta: 'Beta Enterprise',
};

function parseJsonMap(raw, fallback) {
  if (!raw || !String(raw).trim()) return { ...fallback };
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ...fallback };
    const out = {};
    for (const [k, v] of Object.entries(data)) {
      const key = String(k).trim();
      const val = v == null ? '' : String(v).trim();
      if (key && val) out[key] = val;
    }
    return Object.keys(out).length ? out : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

export function orgTenantMap() {
  return parseJsonMap(process.env.FEISHU_ORG_TO_TENANT_JSON, DEFAULT_ORG_MAP);
}

export function tenantNames() {
  return parseJsonMap(process.env.FEISHU_TENANT_NAMES_JSON, DEFAULT_TENANT_NAMES);
}

export function defaultTenantId() {
  return (process.env.PORTAL_DEFAULT_TENANT_ID || 'tenant_demo').trim() || 'tenant_demo';
}

/** Resolve bspbuddy_tenant_id from identity org fields or default seed. */
export function resolveBspbuddyTenantId(identity) {
  const map = orgTenantMap();
  const keys = [
    identity?.tenant_key,
    identity?.org_id,
    identity?.enterprise_id,
    identity?.department_id,
  ]
    .filter((v) => typeof v === 'string' && v.trim())
    .map((v) => v.trim());
  for (const key of keys) {
    if (map[key]) return map[key];
  }
  return defaultTenantId();
}

export function tenantDisplayName(tenantId) {
  const names = tenantNames();
  return names[tenantId] || tenantId;
}

/** Attach org + mapped tenant onto Portal identity before code issue / introspect. */
export function enrichIdentity(identity) {
  if (!identity || typeof identity !== 'object') return identity;
  const next = { ...identity };
  const tenantId = resolveBspbuddyTenantId(next);
  next.bspbuddy_tenant_id = tenantId;
  return next;
}
