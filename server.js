import http from 'http';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Structured local data paths
const FOTOKU_DATA_DIR = path.resolve(__dirname, 'fotoku-data');
const SESSIONS_DATA_DIR = path.join(FOTOKU_DATA_DIR, 'sessions');
const INDEX_FILE = path.join(FOTOKU_DATA_DIR, 'photos-index.json');
const STORAGE_LEGACY_DIR = path.resolve(__dirname, 'storage', 'photos');
const SESSIONS_LEGACY_FILE = path.resolve(__dirname, 'storage', 'sessions.json');

const DIST_DIR = path.resolve(__dirname, 'dist');
const PUBLIC_DIR = path.resolve(__dirname, 'public');

// Ensure root directories exist
[FOTOKU_DATA_DIR, SESSIONS_DATA_DIR, STORAGE_LEGACY_DIR, path.dirname(SESSIONS_LEGACY_FILE)].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Load / initialize photos index
function loadPhotosIndex() {
  try {
    if (fs.existsSync(INDEX_FILE)) {
      return JSON.parse(fs.readFileSync(INDEX_FILE, 'utf-8'));
    }
  } catch (err) {
    console.warn('[Server] Could not read photos-index.json, starting fresh:', err);
  }
  return {};
}

function savePhotosIndex(indexData) {
  try {
    fs.writeFileSync(INDEX_FILE, JSON.stringify(indexData, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Server] Failed to save photos-index.json:', err);
  }
}

let photosIndex = loadPhotosIndex();

class BoothWebSocketServer {
  constructor(options) {
    this.pairCode = options.pairCode;

    this.state = {
      boothStatus: 'ready',
      cameraReady: true,
      activeSession: null,
      devices: {
        boothConnected: false,
        adminCount: 0,
      },
      lanUrl: `http://${options.lanIp}:${options.httpPort}`,
      pairCode: options.pairCode,
    };

    this.wss = new WebSocketServer({
      port: options.wsPort,
      host: '0.0.0.0',
    });

    this.wss.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`\n[FATAL] WebSocket port ${options.wsPort} is already in use by another process.`);
        console.error(`Please close any existing Fotoku servers and restart.\n`);
        process.exit(1);
      } else {
        console.error('[WebSocket Error]', err);
      }
    });

    this.init();
  }

  init() {
    this.wss.on('connection', (ws) => {
      ws.isAlive = true;

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', (raw) => {
        try {
          if (raw.length > 2 * 1024 * 1024) {
            this.send(ws, { type: 'ERROR', message: 'Payload exceeded 2MB limit.' });
            return;
          }
          const msg = JSON.parse(raw.toString());
          this.handleClientMessage(ws, msg);
        } catch (err) {
          console.error('[WebSocketServer] Error parsing message:', err);
          this.send(ws, { type: 'ERROR', message: 'Malformed JSON message payload.' });
        }
      });

      ws.on('close', () => {
        this.handleClientDisconnect(ws);
      });

      ws.on('error', (err) => {
        console.warn('[WebSocketServer] Client socket warning:', err);
      });
    });

    this.heartbeatInterval = setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (!ws.isAlive) {
          ws.terminate();
          return;
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 15000);

    console.log(`[WebSocketServer] Running on ws://0.0.0.0:${this.wss.options.port}`);
  }

  handleClientMessage(ws, msg) {
    if (!msg || typeof msg !== 'object' || !msg.type) return;

    switch (msg.type) {
      case 'REGISTER': {
        if (msg.device === 'booth') {
          ws.deviceType = 'booth';
          ws.isPaired = true;
          this.state.devices.boothConnected = true;

          this.send(ws, {
            type: 'REGISTER_RESULT',
            success: true,
            device: 'booth',
            state: this.state,
          });

          this.broadcastState();
        } else if (msg.device === 'admin') {
          if (msg.pairCode === this.pairCode) {
            ws.deviceType = 'admin';
            ws.isPaired = true;
            this.state.devices.adminCount = this.getPairedAdminCount();

            this.send(ws, {
              type: 'REGISTER_RESULT',
              success: true,
              device: 'admin',
              state: this.state,
            });

            this.broadcastState();
          } else {
            this.send(ws, {
              type: 'REGISTER_RESULT',
              success: false,
              device: 'admin',
              error: 'Invalid pairing code. Please check the code on the booth.',
            });
          }
        }
        break;
      }

      case 'REQUEST_STATE': {
        if (ws.isPaired) {
          this.send(ws, {
            type: 'SERVER_STATE',
            state: this.state,
          });
        }
        break;
      }

      case 'PING': {
        this.send(ws, { type: 'PONG' });
        break;
      }

      case 'BOOTH_UPDATE': {
        if (ws.deviceType === 'booth' && ws.isPaired) {
          if (msg.status) this.state.boothStatus = msg.status;
          if (typeof msg.cameraReady === 'boolean') this.state.cameraReady = msg.cameraReady;
          if (msg.activeSession !== undefined) this.state.activeSession = msg.activeSession;
          this.broadcastState();
        }
        break;
      }

      case 'SESSION_CREATED': {
        if (ws.deviceType === 'booth' && ws.isPaired) {
          this.state.activeSession = msg.session;
          this.state.boothStatus = 'busy';
          this.broadcastState();
        }
        break;
      }

      case 'SESSION_UPDATED': {
        if (ws.isPaired && this.state.activeSession) {
          this.state.activeSession = {
            ...this.state.activeSession,
            ...msg.session,
          };
          this.broadcastState();
        }
        break;
      }

      case 'PHOTO_CAPTURED': {
        if (ws.deviceType === 'booth' && ws.isPaired && msg.photo) {
          this.recordPhoto(msg.photo);
        }
        break;
      }

      case 'SESSION_COMPLETED': {
        if (ws.deviceType === 'booth' && ws.isPaired) {
          this.state.boothStatus = 'completed';
          if (this.state.activeSession) {
            this.state.activeSession.status = 'completed';
          }
          this.broadcastMessage({
            type: 'SESSION_COMPLETED',
            sessionId: msg.sessionId,
            sessionCode: msg.sessionCode,
          });
          this.broadcastState();
        }
        break;
      }

      case 'RESET_BOOTH': {
        if (ws.deviceType === 'admin' && ws.isPaired) {
          this.state.activeSession = null;
          this.state.boothStatus = 'ready';
          this.broadcastMessage({ type: 'RESET_BOOTH' });
          this.broadcastState();
        }
        break;
      }
    }
  }

  recordPhoto(photo) {
    if (this.state.activeSession && this.state.activeSession.id === photo.sessionId) {
      const existing = this.state.activeSession.photos || [];
      if (!existing.some((p) => p.photoId === photo.photoId)) {
        this.state.activeSession.photos = [...existing, photo];
        this.state.activeSession.photoCount = this.state.activeSession.photos.length;
      }
    }

    this.broadcastMessage({
      type: 'PHOTO_CAPTURED',
      photo,
    });

    this.broadcastState();
  }

  handleClientDisconnect(ws) {
    if (ws.deviceType === 'booth') {
      const anyBooth = Array.from(this.wss.clients).some(
        (c) => c.deviceType === 'booth' && c.isPaired && c !== ws
      );
      this.state.devices.boothConnected = anyBooth;
    } else if (ws.deviceType === 'admin') {
      this.state.devices.adminCount = this.getPairedAdminCount();
    }

    this.broadcastState();
  }

  getPairedAdminCount() {
    let count = 0;
    this.wss.clients.forEach((c) => {
      if (c.deviceType === 'admin' && c.isPaired && c.readyState === WebSocket.OPEN) {
        count++;
      }
    });
    return count;
  }

  send(ws, message) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  broadcastMessage(message) {
    const payload = JSON.stringify(message);
    this.wss.clients.forEach((client) => {
      if (client.isPaired && client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  }

  broadcastState() {
    this.broadcastMessage({
      type: 'STATE_BROADCAST',
      state: this.state,
    });
  }

  getState() {
    return this.state;
  }
}

const HTTP_PORT = 4321;
const WS_PORT = 4322;

function getLocalLanIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const name of Object.keys(interfaces)) {
    const ifaceList = interfaces[name];
    if (!ifaceList) continue;

    for (const iface of ifaceList) {
      if (iface.family === 'IPv4' && !iface.internal) {
        const ip = iface.address;
        if (ip.startsWith('192.168.') || ip.startsWith('10.')) {
          return ip;
        }
        if (ip.startsWith('172.')) {
          const second = parseInt(ip.split('.')[1], 10);
          if (second >= 16 && second <= 31) {
            return ip;
          }
        }
        candidates.push(ip);
      }
    }
  }

  return candidates[0] || '127.0.0.1';
}

function generatePairCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.zip': 'application/zip',
};

function sanitizeId(id) {
  if (typeof id !== 'string') return null;
  const clean = id.trim();
  if (/^[a-zA-Z0-9_-]{1,64}$/.test(clean)) {
    return clean;
  }
  return null;
}

async function startServer() {
  const lanIp = getLocalLanIp();
  const pairCode = generatePairCode();

  // Write pairing info for client initialization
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
    if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    fs.writeFileSync(path.join(PUBLIC_DIR, 'pairing-info.json'), JSON.stringify(pairingInfo, null, 2));

    if (fs.existsSync(DIST_DIR)) {
      fs.writeFileSync(path.join(DIST_DIR, 'pairing-info.json'), JSON.stringify(pairingInfo, null, 2));
    }
  } catch (err) {
    console.warn('[Server] Could not write pairing-info.json:', err);
  }

  // Start WebSocket server
  const wsServer = new BoothWebSocketServer({
    wsPort: WS_PORT,
    httpPort: HTTP_PORT,
    lanIp,
    pairCode,
  });

  // Start HTTP Server
  const server = http.createServer(async (req, res) => {
    // Add CORS headers for LAN communication
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    // -------------------------------------------------------------
    // 1. API: Upload Photo (from Laptop Booth)
    // -------------------------------------------------------------
    if (req.method === 'POST' && pathname === '/api/photos') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 25 * 1024 * 1024) {
          res.writeHead(413, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Payload too large.' }));
          req.destroy();
        }
      });

      req.on('end', () => {
        try {
          const payload = JSON.parse(body);
          const {
            photoId: rawPhotoId,
            sessionId: rawSessionId,
            sessionCode: rawSessionCode,
            index,
            width,
            height,
            filename,
            originalBase64,
            thumbBase64,
          } = payload;

          const photoId = sanitizeId(rawPhotoId);
          if (!photoId) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid or missing photoId.' }));
            return;
          }

          const sessionId = sanitizeId(rawSessionId) || `sess_${Date.now()}`;
          const sessionCode = (rawSessionCode || 'FK-LIVE').replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase();
          const photoIndexNum = Number(index) || 1;
          const photoIndexStr = String(photoIndexNum).padStart(2, '0');

          // Date components for fotoku-data/sessions/YYYY/MM/DD/SESSION-CODE/
          const now = new Date();
          const pad = (n) => String(n).padStart(2, '0');
          const year = String(now.getFullYear());
          const month = pad(now.getMonth() + 1);
          const day = pad(now.getDate());

          const sessionDir = path.join(SESSIONS_DATA_DIR, year, month, day, sessionCode);
          if (!fs.existsSync(sessionDir)) {
            fs.mkdirSync(sessionDir, { recursive: true });
          }

          // Structured file names
          const fullPhotoFilename = `photo-${photoIndexStr}.png`;
          const thumbFilename = `photo-${photoIndexStr}-thumb.webp`;

          const fullFilePath = path.join(sessionDir, fullPhotoFilename);
          const thumbFilePath = path.join(sessionDir, thumbFilename);

          // Save original PNG
          if (originalBase64) {
            const base64Data = originalBase64.replace(/^data:image\/\w+;base64,/, '');
            const buffer = Buffer.from(base64Data, 'base64');
            fs.writeFileSync(fullFilePath, buffer);
            // Also maintain legacy flat copy for backward compatibility
            try {
              fs.writeFileSync(path.join(STORAGE_LEGACY_DIR, `${photoId}.png`), buffer);
            } catch {}
          }

          // Save thumbnail WEBP / JPEG
          if (thumbBase64) {
            const thumbData = thumbBase64.replace(/^data:image\/\w+;base64,/, '');
            const thumbBuffer = Buffer.from(thumbData, 'base64');
            fs.writeFileSync(thumbFilePath, thumbBuffer);
            try {
              fs.writeFileSync(path.join(STORAGE_LEGACY_DIR, `${photoId}_thumb.jpg`), thumbBuffer);
            } catch {}
          }

          const photoMetadata = {
            photoId,
            sessionId,
            sessionCode,
            index: photoIndexNum,
            width: Number(width) || 1600,
            height: Number(height) || 1200,
            createdAt: Date.now(),
            filename: filename || fullPhotoFilename,
            thumbnailUrl: `/api/photos/${photoId}/thumb`,
            fullUrl: `/api/photos/${photoId}`,
          };

          // Update fast lookup index
          photosIndex[photoId] = {
            fullPath: fullFilePath,
            thumbPath: thumbFilePath,
            legacyFull: path.join(STORAGE_LEGACY_DIR, `${photoId}.png`),
            legacyThumb: path.join(STORAGE_LEGACY_DIR, `${photoId}_thumb.jpg`),
            sessionId,
            sessionCode,
            createdAt: photoMetadata.createdAt,
          };
          savePhotosIndex(photosIndex);

          // Update session manifest inside session directory (fotoku-data/.../session.json)
          const sessionManifestPath = path.join(sessionDir, 'session.json');
          try {
            let sessionManifest = {
              id: sessionId,
              code: sessionCode,
              customerName: wsServer.getState().activeSession?.customerName || 'Guest',
              createdAt: Date.now(),
              status: 'taking_photos',
              photos: [],
            };
            if (fs.existsSync(sessionManifestPath)) {
              sessionManifest = JSON.parse(fs.readFileSync(sessionManifestPath, 'utf-8'));
            }
            if (!sessionManifest.photos) sessionManifest.photos = [];
            if (!sessionManifest.photos.some((p) => p.photoId === photoId)) {
              sessionManifest.photos.push(photoMetadata);
            }
            sessionManifest.updatedAt = Date.now();
            fs.writeFileSync(sessionManifestPath, JSON.stringify(sessionManifest, null, 2));
          } catch (mErr) {
            console.warn('[Server] Could not write session manifest in sessionDir:', mErr);
          }

          // Record and broadcast via WebSocket to admin phone
          wsServer.recordPhoto(photoMetadata);

          // Update legacy global storage/sessions.json
          try {
            const sessions = getStoredSessions();
            let sess = sessions.find((s) => s.id === sessionId);
            if (!sess) {
              sess = {
                id: sessionId,
                code: sessionCode,
                customerName: wsServer.getState().activeSession?.customerName || 'Guest',
                createdAt: Date.now(),
                status: 'taking_photos',
                photos: [],
              };
              sessions.unshift(sess);
            }
            if (!sess.photos) sess.photos = [];
            if (!sess.photos.some((p) => p.photoId === photoId)) {
              sess.photos.push(photoMetadata);
            }
            fs.writeFileSync(SESSIONS_LEGACY_FILE, JSON.stringify(sessions, null, 2));
          } catch (e) {
            console.warn('[Server] Could not update sessions.json:', e);
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, photo: photoMetadata }));
        } catch (err) {
          console.error('[Server] Failed to handle /api/photos upload:', err);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Failed to process photo upload.' }));
        }
      });
      return;
    }

    // -------------------------------------------------------------
    // 2. API: Serve Thumbnail (GET /api/photos/:photoId/thumb)
    // -------------------------------------------------------------
    const thumbMatch = pathname.match(/^\/api\/photos\/([a-zA-Z0-9_-]+)\/thumb$/);
    if (thumbMatch && req.method === 'GET') {
      const photoId = sanitizeId(thumbMatch[1]);
      if (!photoId) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid photo ID.' }));
        return;
      }

      // Check index first
      const indexed = photosIndex[photoId];
      let targetFile = null;
      let contentType = 'image/webp';

      if (indexed?.thumbPath && fs.existsSync(indexed.thumbPath)) {
        targetFile = indexed.thumbPath;
        contentType = 'image/webp';
      } else if (indexed?.legacyThumb && fs.existsSync(indexed.legacyThumb)) {
        targetFile = indexed.legacyThumb;
        contentType = 'image/jpeg';
      } else {
        const candidateThumb = path.join(STORAGE_LEGACY_DIR, `${photoId}_thumb.jpg`);
        const candidateFull = path.join(STORAGE_LEGACY_DIR, `${photoId}.png`);
        if (fs.existsSync(candidateThumb)) {
          targetFile = candidateThumb;
          contentType = 'image/jpeg';
        } else if (fs.existsSync(candidateFull)) {
          targetFile = candidateFull;
          contentType = 'image/png';
        }
      }

      if (targetFile && fs.existsSync(targetFile)) {
        const stat = fs.statSync(targetFile);
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': stat.size,
          'Cache-Control': 'public, max-age=86400',
        });
        fs.createReadStream(targetFile).pipe(res);
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Thumbnail file missing or not found.', photoId }));
      return;
    }

    // -------------------------------------------------------------
    // 3. API: Serve Full-Resolution Photo (GET /api/photos/:photoId)
    // -------------------------------------------------------------
    const photoMatch = pathname.match(/^\/api\/photos\/([a-zA-Z0-9_-]+)$/);
    if (photoMatch && req.method === 'GET') {
      const photoId = sanitizeId(photoMatch[1]);
      if (!photoId) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid photo ID.' }));
        return;
      }

      const indexed = photosIndex[photoId];
      let targetFile = null;

      if (indexed?.fullPath && fs.existsSync(indexed.fullPath)) {
        targetFile = indexed.fullPath;
      } else if (indexed?.legacyFull && fs.existsSync(indexed.legacyFull)) {
        targetFile = indexed.legacyFull;
      } else {
        const candidate = path.join(STORAGE_LEGACY_DIR, `${photoId}.png`);
        if (fs.existsSync(candidate)) {
          targetFile = candidate;
        }
      }

      if (targetFile && fs.existsSync(targetFile)) {
        const stat = fs.statSync(targetFile);
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Content-Length': stat.size,
          'Cache-Control': 'public, max-age=86400',
        });
        fs.createReadStream(targetFile).pipe(res);
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Photo file missing or not found.', photoId }));
      return;
    }

    // -------------------------------------------------------------
    // 4. API: Sessions & System State
    // -------------------------------------------------------------
    function getStoredSessions() {
      try {
        if (fs.existsSync(SESSIONS_LEGACY_FILE)) {
          return JSON.parse(fs.readFileSync(SESSIONS_LEGACY_FILE, 'utf-8'));
        }
      } catch {}
      return [];
    }

    if (pathname === '/api/sessions' && req.method === 'GET') {
      const state = wsServer.getState();
      const sessions = getStoredSessions();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ activeSession: state.activeSession, sessions }));
      return;
    }

    const sessMatch = pathname.match(/^\/api\/sessions\/([a-zA-Z0-9_-]+)$/);
    if (sessMatch && req.method === 'GET') {
      const queryId = sanitizeId(sessMatch[1]);
      if (!queryId) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid session ID.' }));
        return;
      }

      const queryUpper = queryId.toUpperCase();
      const state = wsServer.getState();

      // First check active session
      if (
        state.activeSession &&
        (state.activeSession.id === queryId || state.activeSession.code?.toUpperCase() === queryUpper)
      ) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ session: state.activeSession }));
        return;
      }

      // Check stored history
      const sessions = getStoredSessions();
      const found = sessions.find(
        (s) => s.id === queryId || s.code?.toUpperCase() === queryUpper
      );

      if (found) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ session: found }));
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Session not found.' }));
      return;
    }

    if (pathname === '/api/system' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(wsServer.getState()));
      return;
    }

    // -------------------------------------------------------------
    // 5. Static Files Serving (from dist/)
    // -------------------------------------------------------------
    const safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
    let filePath = path.join(DIST_DIR, safePath);

    // Route rewriting for clean URLs
    if (safePath === '/' || safePath === '\\') {
      filePath = path.join(DIST_DIR, 'index.html');
    } else if (safePath === '/booth' || safePath === '/booth/') {
      filePath = path.join(DIST_DIR, 'booth', 'index.html');
    } else if (safePath === '/admin' || safePath === '/admin/') {
      filePath = path.join(DIST_DIR, 'admin', 'index.html');
    } else if (safePath === '/admin/sessions' || safePath === '/admin/sessions/') {
      filePath = path.join(DIST_DIR, 'admin', 'sessions', 'index.html');
    } else if (safePath.startsWith('/admin/sessions/')) {
      filePath = path.join(DIST_DIR, 'admin', 'sessions', 'view', 'index.html');
    } else if (safePath === '/admin/settings' || safePath === '/admin/settings/') {
      filePath = path.join(DIST_DIR, 'admin', 'settings', 'index.html');
    }

    // Directory check
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    // Verify resolved path stays within DIST_DIR
    if (fs.existsSync(filePath) && !fs.statSync(filePath).isDirectory()) {
      const realFilePath = fs.realpathSync(filePath);
      const realDistDir = fs.realpathSync(DIST_DIR);
      if (!realFilePath.startsWith(realDistDir)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const stat = fs.statSync(filePath);

      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': stat.size,
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // Fallback to index.html for client-side routing
    const fallbackIndex = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(fallbackIndex)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(fallbackIndex).pipe(res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found - Please run "npm run build" first.');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error('\n' + '═'.repeat(58));
      console.error(`[PORT CONFLICT] Port ${HTTP_PORT} is already in use.`);
      console.error(`Another instance of Fotoku or an application is listening on port ${HTTP_PORT}.`);
      console.error(`Please close it before restarting.`);
      console.error('═'.repeat(58) + '\n');
      process.exit(1);
    } else {
      console.error('[Server Error]', err);
    }
  });

  server.listen(HTTP_PORT, '0.0.0.0', () => {
    console.log('\n' + '═'.repeat(58));
    console.log('            FOTOKU PHOTO BOOTH SERVER v1.0.0');
    console.log('              Take a photo. Make it yours.');
    console.log('                     by FerikHelix');
    console.log('═'.repeat(58));
    console.log(`  Local (Laptop):  http://localhost:${HTTP_PORT}`);
    console.log(`  LAN URL (Wi-Fi): http://${lanIp}:${HTTP_PORT}`);
    console.log(`  Customer Booth:  http://${lanIp}:${HTTP_PORT}/booth`);
    console.log(`  Admin Mobile:    http://${lanIp}:${HTTP_PORT}/admin`);
    console.log(`  PAIRING CODE:    ${pairCode}`);
    console.log(`  WebSocket Port:  ${WS_PORT}`);
    console.log(`  Data Directory:  ${FOTOKU_DATA_DIR}`);
    console.log('═'.repeat(58) + '\n');
  });
}

startServer().catch((err) => {
  console.error('[Server Startup Failure]:', err);
  process.exit(1);
});
