/** Rewrite loopback service URLs so remote Native clients can reach them. */

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1'])

function stripSlash(url) {
  return String(url || '').replace(/\/+$/, '')
}

function hostnameOf(u) {
  return (u.hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
}

function isLoopbackHost(host) {
  return LOOPBACK_HOSTS.has((host || '').toLowerCase())
}

/**
 * If `serviceUrl` is loopback and `publicBaseUrl` is a LAN/public host,
 * replace only the hostname (keep protocol + port).
 *
 * Example: http://127.0.0.1:52020 + http://10.2.130.9:3100 → http://10.2.130.9:52020
 */
export function rewriteLoopbackHost(serviceUrl, publicBaseUrl) {
  const raw = stripSlash(serviceUrl)
  if (!raw) return ''
  try {
    const service = new URL(raw)
    const pub = new URL(publicBaseUrl || '')
    if (!isLoopbackHost(hostnameOf(service))) return raw
    const pubHost = hostnameOf(pub)
    if (!pubHost || isLoopbackHost(pubHost)) return raw
    service.hostname = pub.hostname
    return stripSlash(service.toString())
  } catch {
    return raw
  }
}

/** Prefer an explicit public override, otherwise rewrite loopback against Portal's public host. */
export function clientFacingUrl(internalUrl, publicBaseUrl, override) {
  const explicit = stripSlash(override)
  if (explicit) return explicit
  return rewriteLoopbackHost(internalUrl, publicBaseUrl) || stripSlash(internalUrl)
}
