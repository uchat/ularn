/**
 * Return true only when the game is hosted on the local machine
 * (e.g., localhost, *.localhost, 127.0.0.0/8, ::1, 0.0.0.0, or file:).
 *
 * @param {{ protocol?: string, hostname?: string } | null | undefined} [loc]
 * @returns {boolean}
 */
export function is_debug(loc = globalThis.location) {
  return false; // disable debug for now

  if (!loc) return false;

  const protocol = String(loc.protocol || '').toLowerCase();
  if (protocol === 'file:') return true;

  const rawHost = String(loc.hostname || '').trim().toLowerCase();
  const host = rawHost.endsWith('.') ? rawHost.slice(0, -1) : rawHost;
  if (!host) return false;

  if (
    host === 'localhost' ||
    host === '::1' ||
    host === '[::1]' ||
    host === '0:0:0:0:0:0:0:1' ||
    host === '[0:0:0:0:0:0:0:1]' ||
    host === '0.0.0.0'
  ) {
    return true;
  }

  if (host.endsWith('.localhost') && !host.startsWith('.') && host.length > '.localhost'.length) {
    return true;
  }

  const parts = host.split('.');
  if (
    parts.length === 4 &&
    parts[0] === '127' &&
    parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
  ) {
    return true;
  }

  return false;
}
