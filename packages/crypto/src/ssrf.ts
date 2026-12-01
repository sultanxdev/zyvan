// ─────────────────────────────────────────────────────────────
// Zyvan Crypto — Anti-SSRF URL & IP Validator
//
// Blocks requests to internal networks, cloud metadata services,
// loopback addresses, link-local, carrier NAT, and reserved IP ranges.
//
// Protection Matrix:
//   1. Scheme validation (only http/https; https required outside dev/test)
//   2. Embedded credential rejection (user:pass@host)
//   3. Hostname blacklist (localhost, *.local, *.internal, metadata)
//   4. DNS resolution with ALL-addresses check (IPv4 & IPv6)
//   5. Private, loopback, link-local, carrier NAT, cloud metadata block
//   6. IPv4-mapped IPv6 de-encapsulation (::ffff:x.x.x.x)
// ─────────────────────────────────────────────────────────────

import { URL } from 'url';
import dns from 'dns';
import net from 'net';

export interface ValidatedDestination {
  resolvedIp: string;
  isIpv6: boolean;
  parsedUrl: URL;
}

export interface SsrfValidationResult {
  safe: boolean;
  reason?: string;
  resolvedIp?: string;
}

/**
 * Checks if an IPv4 address is within private, loopback, link-local,
 * carrier-grade NAT, or reserved ranges.
 */
export function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => parseInt(p, 10));
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true;
  }

  const [a, b, c] = parts;

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // RFC 1918
  if (a === 127) return true; // Loopback
  if (a === 169 && b === 254) return true; // Link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC 1918
  if (a === 192 && b === 168) return true; // RFC 1918
  if (a === 100 && b >= 64 && b <= 127) return true; // Carrier-grade NAT
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224 && a <= 239) return true; // Multicast
  if (a >= 240) return true; // Reserved

  return false;
}

/**
 * Checks if an IPv6 address is within private, loopback, link-local,
 * documentation, or multicast ranges.
 */
export function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();

  if (normalized === '::1') return true;
  if (normalized === '::') return true;

  if (normalized.startsWith('::ffff:')) {
    const v4Part = normalized.substring(7);
    if (net.isIPv4(v4Part)) {
      return isPrivateIPv4(v4Part);
    }
    return true;
  }

  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;

  if (
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  ) {
    return true;
  }

  if (normalized.startsWith('ff')) return true;
  if (normalized.startsWith('2001:db8') || normalized.startsWith('2001:0db8')) return true;

  return false;
}

/**
 * Validates whether an IP (v4 or v6) is private or reserved.
 */
export function isPrivateOrUnsafeIP(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isPrivateIPv4(ip);
  if (family === 6) return isPrivateIPv6(ip);
  return true;
}

/**
 * Validates a target URL and resolves its DNS hostname.
 * Checks ALL resolved IP addresses. If ANY address is private or reserved,
 * rejects the destination to prevent DNS-rebinding attacks.
 */
function isExplicitTestAllowlistedHost(hostname: string): boolean {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.ALLOW_TEST_LOCALHOST_WEBHOOKS !== 'true'
  ) {
    return false;
  }
  const allowlist = (process.env.ZYVAN_SSRF_ALLOWLIST_HOSTS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(hostname.toLowerCase());
}

export async function validateDestinationUrl(rawUrl: string): Promise<ValidatedDestination> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid webhook URL format: ${rawUrl}`);
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error(`Unsupported URL protocol '${parsedUrl.protocol}'. Only http: and https: are allowed.`);
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new Error('Webhook URLs must not contain embedded user credentials.');
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  if (isExplicitTestAllowlistedHost(hostname)) {
    return {
      resolvedIp: net.isIP(hostname) ? hostname : '127.0.0.1',
      isIpv6: net.isIPv6(hostname),
      parsedUrl,
    };
  }

  if (
    hostname === 'localhost' ||
    hostname === 'localhost.localdomain' ||
    hostname === 'metadata.google' ||
    hostname === 'instance-data' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error(`Forbidden destination hostname: ${hostname}`);
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrUnsafeIP(hostname)) {
      throw new Error(`Forbidden destination IP address: ${hostname}`);
    }
    return {
      resolvedIp: hostname,
      isIpv6: net.isIPv6(hostname),
      parsedUrl,
    };
  }

  let records: dns.LookupAddress[];
  try {
    records = await dns.promises.lookup(hostname, { all: true });
  } catch (err: any) {
    throw new Error(`DNS resolution failed for host '${hostname}': ${err.message}`);
  }

  if (!records || records.length === 0) {
    throw new Error(`No DNS records found for host '${hostname}'`);
  }

  for (const record of records) {
    if (isPrivateOrUnsafeIP(record.address)) {
      throw new Error(
        `SSRF Protection: Host '${hostname}' resolved to prohibited IP address (${record.address})`
      );
    }
  }

  const primary = records[0];
  return {
    resolvedIp: primary.address,
    isIpv6: primary.family === 6,
    parsedUrl,
  };
}

/**
 * Non-throwing SSRF validation helper used during destination registration/update.
 * Enforces HTTPS in production (allows HTTP in development/test).
 */
export async function validateUrl(urlString: string): Promise<SsrfValidationResult> {
  try {
    const validated = await validateDestinationUrl(urlString);
    if (
      validated.parsedUrl.protocol !== 'https:' &&
      process.env.NODE_ENV !== 'development' &&
      process.env.NODE_ENV !== 'test'
    ) {
      return { safe: false, reason: 'URL must use HTTPS' };
    }
    return { safe: true, resolvedIp: validated.resolvedIp };
  } catch (err: any) {
    return { safe: false, reason: err?.message || 'Unsafe destination URL' };
  }
}
