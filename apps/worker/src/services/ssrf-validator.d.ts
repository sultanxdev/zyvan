export interface ValidatedDestination {
    resolvedIp: string;
    isIpv6: boolean;
    parsedUrl: URL;
}
/**
 * Checks if an IPv4 address is within private, loopback, link-local,
 * carrier-grade NAT, or reserved ranges.
 */
export declare function isPrivateIPv4(ip: string): boolean;
/**
 * Checks if an IPv6 address is within private, loopback, link-local,
 * documentation, or multicast ranges.
 */
export declare function isPrivateIPv6(ip: string): boolean;
/**
 * Validates whether an IP (v4 or v6) is private or reserved.
 */
export declare function isPrivateOrUnsafeIP(ip: string): boolean;
/**
 * Validates a target URL and resolves its DNS hostname.
 * Checks ALL resolved IP addresses. If ANY address is private or reserved,
 * rejects the destination to prevent DNS-rebinding attacks.
 */
export declare function validateDestinationUrl(rawUrl: string): Promise<ValidatedDestination>;
//# sourceMappingURL=ssrf-validator.d.ts.map