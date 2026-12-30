import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { lookup } from 'dns/promises';
import { isIP } from 'node:net';

@ValidatorConstraint({
  name: 'isSafeUrl',
  async: true,
})
export class IsSafeUrlConstraint implements ValidatorConstraintInterface {
  async validate(urlString: string): Promise<boolean> {
    try {
      const url = new URL(urlString);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return false;
      }

      const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      if (this.isLocalHostname(hostname)) {
        return false;
      }

      const addresses = await lookup(hostname, { all: true });
      return (
        addresses.length > 0 &&
        addresses.every(({ address }) => this.isPublicAddress(address))
      );
    } catch {
      // Invalid URLs and failed DNS lookups must not be accepted.
      return false;
    }
  }

  defaultMessage(_args: ValidationArguments): string {
    return 'URL must not resolve to a private or local address';
  }

  private isLocalHostname(hostname: string): boolean {
    return (
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local')
    );
  }

  private isPublicAddress(address: string): boolean {
    const normalizedAddress = address.toLowerCase().replace(/^::ffff:/, '');

    if (isIP(normalizedAddress) === 4) {
      return this.isPublicIpv4Address(normalizedAddress);
    }

    if (isIP(normalizedAddress) === 6) {
      return this.isPublicIpv6Address(normalizedAddress);
    }

    // Unknown address formats are rejected because they cannot be verified.
    return false;
  }

  private isPublicIpv4Address(address: string): boolean {
    const [first, second, third] = address.split('.').map(Number);

    // Private, loopback, and unspecified IPv4 addresses.
    const isPrivateOrLoopback =
      first === 0 ||
      first === 10 ||
      first === 127 ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168);

    // Link-local addresses, including addresses used by local networks.
    const isLinkLocal = first === 169 && second === 254;

    // These ranges are reserved for internal network use, documentation,
    // or network testing. They are not public destinations for a monitor.
    const isSpecialUse =
      (first === 100 && second >= 64 && second <= 127) ||
      (first === 192 && second === 0) ||
      (first === 192 && second === 88 && third === 99) ||
      (first === 198 && second >= 18 && second <= 19) ||
      (first === 198 && second === 51 && third === 100) ||
      (first === 203 && second === 0 && third === 113);

    // Multicast and reserved IPv4 addresses start at 224.
    const isMulticastOrReserved = first >= 224;

    return !(
      isPrivateOrLoopback ||
      isLinkLocal ||
      isSpecialUse ||
      isMulticastOrReserved
    );
  }

  private isPublicIpv6Address(address: string): boolean {
    // IPv6 addresses use colon-separated hexadecimal segments. Public IPv6
    // addresses start with a first segment from 2000 through 3fff, such as
    // 2001:4860:.... Addresses like ::1 and fe80:... do not, so are rejected.
    const firstSegmentText = address.split(':')[0];
    const firstSegment = firstSegmentText
      ? Number.parseInt(firstSegmentText, 16)
      : 0;

    return firstSegment >= 0x2000 && firstSegment <= 0x3fff;
  }
}
