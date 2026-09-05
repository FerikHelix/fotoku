import os from 'os';

/**
 * Determine the local LAN IPv4 address of the laptop.
 * Skips internal loopbacks and prioritizes private Wi-Fi / Ethernet subnets.
 */
export function getLocalLanIp(): string {
  const interfaces = os.networkInterfaces();
  const candidates: string[] = [];

  for (const name of Object.keys(interfaces)) {
    const ifaceList = interfaces[name];
    if (!ifaceList) continue;

    for (const iface of ifaceList) {
      // Must be IPv4 and not an internal loopback (127.0.0.1)
      if (iface.family === 'IPv4' && !iface.internal) {
        const ip = iface.address;

        // Prioritize standard local subnet classes
        if (ip.startsWith('192.168.') || ip.startsWith('10.')) {
          return ip;
        }

        // Check 172.16.0.0 - 172.31.255.255
        if (ip.startsWith('172.')) {
          const secondOctet = parseInt(ip.split('.')[1], 10);
          if (secondOctet >= 16 && secondOctet <= 31) {
            return ip;
          }
        }

        candidates.push(ip);
      }
    }
  }

  // Fallback to first non-internal candidate if any, or localhost
  return candidates[0] || '127.0.0.1';
}

/**
 * Generate a random 6-digit numeric pairing code (e.g. "482731")
 */
export function generatePairCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
