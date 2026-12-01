// Re-export unified SSRF protection from @zyvan/crypto
export {
  isPrivateIPv4,
  isPrivateIPv6,
  isPrivateOrUnsafeIP,
  validateDestinationUrl,
} from '@zyvan/crypto';
export type { ValidatedDestination } from '@zyvan/crypto';
