import { preview } from 'astro';
import { getLocalLanIp, generatePairCode } from './network.js';
import { BoothWebSocketServer } from './websocket.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HTTP_PORT = 4321;
const WS_PORT = 4322;

export async function startFotokuServer() {
  const lanIp = getLocalLanIp();
  const pairCode = generatePairCode();

  // 1. Write pairing info into public folder so client can fetch local network details
  const publicDir = path.resolve(__dirname, '../../public');
  const pairingInfo = {
    lanIp,
    httpPort: HTTP_PORT,
    wsPort: WS_PORT,
    lanUrl: `http://${lanIp}:${HTTP_PORT}`,
    adminUrl: `http://${lanIp}:${HTTP_PORT}/admin?code=${pairCode}`,
    pairCode,
    updatedAt: Date.now(),
  };

  try {
    fs.writeFileSync(
      path.join(publicDir, 'pairing-info.json'),
      JSON.stringify(pairingInfo, null, 2)
    );
  } catch (err) {
    console.warn('[Server] Could not write pairing-info.json to public:', err);
  }

  // 2. Start WebSocket Server
  const wsServer = new BoothWebSocketServer({
    wsPort: WS_PORT,
    httpPort: HTTP_PORT,
    lanIp,
    pairCode,
  });

  // 3. Start Astro Preview HTTP Server bound to 0.0.0.0 for LAN access
  try {
    await preview({
      server: {
        port: HTTP_PORT,
        host: '0.0.0.0', // Listen on all network interfaces
      },
    });
  } catch (err) {
    console.warn('[Server] Astro preview server init note:', err);
  }

  // 4. Pretty Startup Banner
  console.log('\n' + '═'.repeat(56));
  console.log('            FOTOKU PHOTO BOOTH SERVER');
  console.log('          Take a photo. Make it yours.');
  console.log('                 by FerikHelix');
  console.log('═'.repeat(56));
  console.log(`  Local (Laptop):  http://localhost:${HTTP_PORT}`);
  console.log(`  LAN URL:         http://${lanIp}:${HTTP_PORT}`);
  console.log(`  Customer Booth:  http://${lanIp}:${HTTP_PORT}/booth`);
  console.log(`  Admin Mobile:    http://${lanIp}:${HTTP_PORT}/admin`);
  console.log(`  PAIRING CODE:    ${pairCode}`);
  console.log('═'.repeat(56) + '\n');

  return { wsServer, lanIp, pairCode };
}
