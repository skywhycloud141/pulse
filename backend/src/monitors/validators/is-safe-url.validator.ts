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
  private isPrivateIp(address: string): boolean {
    const ip = address.toLowerCase().replace(/^::ffff:/, '');

    if (isIP(ip) === 4) {
      const octets = ip.split('.').map(Number);
      const [a, b, c] = octets;

      return (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        a >= 224 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 192 && b === 0 && c === 0) ||
        (a === 192 && b === 0 && c === 2) ||
        (a === 192 && b === 88 && c === 99) ||
        (a === 198 && (b === 18 || b === 19)) ||
        (a === 198 && b === 51 && c === 100) ||
        (a === 203 && b === 0 && c === 113)
      );
    }

    if (isIP(ip) === 6) {
      // Only globally routed IPv6 unicast addresses are allowed. This also
      // blocks loopback, link-local, unique-local, mapped and reserved ranges.
      return !/^2[0-9a-f]{3}:/.test(ip);
    }

    return true;
  }

  async validate(urlString: string) {
    try {
      const parsed = new URL(urlString);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return false;
      }

      const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      if (
        hostname === 'localhost' ||
        hostname.endsWith('.localhost') ||
        hostname.endsWith('.local')
      ) {
        return false;
      }

      const addresses = await lookup(hostname, { all: true });
      return addresses.length > 0 && addresses.every(({ address }) => !this.isPrivateIp(address));
    } catch {
      return false;
    }
  }

  defaultMessage(_args: ValidationArguments) {
    return 'URL must not resolve to a private or local address';
  }
}
