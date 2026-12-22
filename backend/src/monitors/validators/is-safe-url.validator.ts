import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";
import { lookup } from "dns/promises";

@ValidatorConstraint({
    name: 'isSafeUrl',
    async:true
})
export class IsSafeUrlConstraint implements ValidatorConstraintInterface {

    private isPrivateIp(address: string): boolean {
    const ip = address.toLowerCase().replace(/^::ffff:/, '');
    const privateIpRegex =
      /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.|::1$|::$|f[cd][0-9a-f]{0,2}:|fe80:)/;

    return privateIpRegex.test(ip);
  }

    async validate(urlString: string) {
        try {
            const parsed = new URL(urlString)
            if(!['http:','https:'].includes(parsed.protocol)){
                return false
            }
            const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
            if(hostname === "locahost" || hostname.endsWith('.local')){
                return false
            }
            const addresses = await lookup(hostname,{all:true})
            return addresses.every((value) => !this.isPrivateIp(value.address))
        } catch (error) {
            return false
        }
    }
}