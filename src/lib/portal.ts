const DEFAULT_PLAYGROUND_URL = 'https://game.kvlab.cn/';
const PLAYGROUND_IP_PORT = 18080;
const IPV4_HOSTNAME_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/**
 * Resolve the KVLab playground home URL.
 * When accessed directly via IPv4 (e.g. during domain ICP filing), route back to port 18080 on the same host.
 */
export function resolvePlaygroundUrl(
  locationLike: Pick<Location, 'protocol' | 'hostname'> | undefined = typeof window !== 'undefined'
    ? window.location
    : undefined,
): string {
  if (!locationLike) return DEFAULT_PLAYGROUND_URL;
  const { hostname, protocol } = locationLike;
  if (IPV4_HOSTNAME_RE.test(hostname)) {
    const safeProtocol = protocol === 'https:' ? 'https:' : 'http:';
    return `${safeProtocol}//${hostname}:${PLAYGROUND_IP_PORT}/`;
  }
  return DEFAULT_PLAYGROUND_URL;
}
