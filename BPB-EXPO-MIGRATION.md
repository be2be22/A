# BPB Worker Panel → Expo Runtime Migration Guide

## نقشه راه مایگریشن

### مرحله 1: تبدیل Entry Point Worker

#### فایل: `src/worker.ts` (فعلی)
```typescript
import { init, initHttp, initWs } from '@init';
import { fallback, serveIcon, ... } from '@handlers';

export default {
  async fetch(request: Request, env: Env) {
    // Cloudflare Worker format
    try {
      init(request, env);
      const upgradeHeader = request.headers.get('Upgrade');
      
      if (upgradeHeader === 'websocket') {
        initWs(env);
        return await handleWebsocket(request);
      }
      // ...
    }
  }
}
```

#### تبدیل برای Expo Runtime

**فایل جدید: `src/server.ts`**
```typescript
import { init, initHttp, initWs } from '@init';
import { fallback, serveIcon, ... } from '@handlers';

// برای Node.js/Expo Runtime
export async function handleRequest(request: Request, env: Env) {
  try {
    init(request, env);
    const upgradeHeader = request.headers.get('Upgrade');
    
    if (upgradeHeader === 'websocket') {
      initWs(env);
      return await handleWebsocket(request);
    } else {
      initHttp(request, env);
      const { pathName } = globalThis.globalConfig;
      const path = pathName.split('/')[1];
      
      switch (path) {
        case 'panel': return await handlePanel(request, env);
        case 'sub': return await handleSubscriptions(request, env);
        case 'login': return await handleLogin(request, env);
        case 'logout': return logout();
        case 'secrets': return await renderSecrets();
        case 'favicon.ico': return await serveIcon();
        case 'dns-query': return await handleDoH(request);
        case 'proxy-ip': return await handleProxyIPs(request, env);
        default: return await fallback(request);
      }
    }
  } catch (error) {
    return await renderError(error);
  }
}

// برای Expo: استفاده از H3 یا Express
import Fastify from 'fastify';

const fastify = Fastify({ logger: true });

fastify.all('*', async (request, reply) => {
  const req = request.raw as Request;
  const env = globalThis.appEnv; // متغیرهای محیط
  
  const response = await handleRequest(req, env);
  
  reply.type(response.headers.get('content-type') || 'application/json');
  reply.send(await response.text());
});

export async function startServer(port = 3000) {
  await fastify.listen({ port, host: '0.0.0.0' });
}
```

---

### مرحله 2: تغییر Build Process

#### فایل: `scripts/build.js` (تعدیل شده)

```javascript
// اضافه کنید:
const BUILD_TARGET = process.env.BUILD_TARGET || 'cloudflare'; // 'cloudflare' | 'expo' | 'node'

async function buildWorker() {
  const htmls = await processHtmlPages();
  const faviconBuffer = readFileSync('./src/assets/favicon.ico');
  const faviconBase64 = faviconBuffer.toString('base64');

  // تنظیم entry point بر اساس هدف
  const entryPoint = BUILD_TARGET === 'expo' 
    ? join(__dirname, '../src/server.ts')
    : join(__dirname, '../src/worker.ts');

  const code = await build({
    entryPoints: [entryPoint],
    bundle: true,
    format: BUILD_TARGET === 'expo' ? 'esm' : 'esm',
    write: false,
    external: BUILD_TARGET === 'expo' 
      ? ['cloudflare:sockets', 'fastify', 'ws']
      : ['cloudflare:sockets'],
    platform: BUILD_TARGET === 'expo' ? 'node' : 'browser',
    target: 'esnext',
    loader: { '.ts': 'ts' },
    define: {
      __PANEL_HTML_CONTENT__: htmls['panel'] ?? '""',
      __LOGIN_HTML_CONTENT__: htmls['login'] ?? '""',
      __ERROR_HTML_CONTENT__: htmls['error'] ?? '""',
      __SECRETS_HTML_CONTENT__: htmls['secrets'] ?? '""',
      __PROXY_IP_HTML_CONTENT__: htmls['proxy-ip'] ?? '""',
      __ICON__: JSON.stringify(faviconBase64),
      __VERSION__: JSON.stringify(version),
      __BUILD_TARGET__: JSON.stringify(BUILD_TARGET)
    }
  });

  // ساخت برای Expo
  if (BUILD_TARGET === 'expo') {
    const outputDir = join(DIST_PATH, '_expo');
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(join(outputDir, 'server.js'), finalCode, 'utf8');
    mkdirSync(join(outputDir, 'assets'), { recursive: true });
    // کپی assets
  } else {
    // ساخت برای Cloudflare (بدون تغییر)
    writeFileSync('./dist/worker.js', finalCode, 'utf8');
  }
}
```

---

### مرحله 3: حذف Cloudflare-only APIs

#### فایل: `src/utils/cache-manager.ts` (جدید)

```typescript
// Wrapper برای caching که برای هر دو محیط کار می‌کند
export class CacheManager {
  private memoryCache: Map<string, { data: any; expires: number }> = new Map();
  private cloudflareCache: Cache | null = null;

  constructor(isCloudflare: boolean = false) {
    if (isCloudflare && typeof caches !== 'undefined') {
      this.cloudflareCache = caches.default;
    }
  }

  async get(key: string): Promise<any | null> {
    // حالت Expo/Node
    if (this.memoryCache.has(key)) {
      const item = this.memoryCache.get(key);
      if (item && item.expires > Date.now()) {
        return item.data;
      }
      this.memoryCache.delete(key);
    }

    // حالت Cloudflare
    if (this.cloudflareCache) {
      try {
        const response = await this.cloudflareCache.match(key);
        return response ? await response.json() : null;
      } catch (e) {
        console.error('Cache get error:', e);
      }
    }

    return null;
  }

  async set(key: string, data: any, ttl: number = 3600000): Promise<void> {
    // حالت Expo/Node
    this.memoryCache.set(key, {
      data,
      expires: Date.now() + ttl
    });

    // حالت Cloudflare
    if (this.cloudflareCache) {
      try {
        const response = new Response(JSON.stringify(data), {
          headers: {
            'Cache-Control': `public, max-age=${Math.floor(ttl / 1000)}`
          }
        });
        await this.cloudflareCache.put(key, response);
      } catch (e) {
        console.error('Cache set error:', e);
      }
    }
  }

  async delete(key: string): Promise<void> {
    this.memoryCache.delete(key);
  }

  clear(): void {
    this.memoryCache.clear();
  }
}
```

**استفاده:**
```typescript
// در سراسر کد
const cacheManager = new CacheManager(isCloudflareWorker);

// جایگزینی caches.default:
// ❌ const cached = await caches.default.match(url);
// ✅ const cached = await cacheManager.get(url);
```

---

### مرحله 4: Environment Variables Management

#### فایل: `src/config/env.ts` (تعدیل شده)

```typescript
interface EnvConfig {
  UUID: string;
  TR_PASS: string;
  PROXY_IP: string;
  PREFIX: string;
  SUB_PATH: string;
  FALLBACK: string;
  DOH_URL: string;
  NODE_ENV: 'development' | 'production';
  PORT: number;
}

// برای Cloudflare Workers
export function getCloudflareEnv(env: any): EnvConfig {
  return {
    UUID: env.UUID || '',
    TR_PASS: env.TR_PASS || 'defaultpass',
    PROXY_IP: env.PROXY_IP || '0.0.0.0',
    PREFIX: env.PREFIX || 'v1',
    SUB_PATH: env.SUB_PATH || 'sub',
    FALLBACK: env.FALLBACK || 'https://example.com',
    DOH_URL: env.DOH_URL || 'https://dns.google/dns-query',
    NODE_ENV: 'production',
    PORT: 0 // N/A for Workers
  };
}

// برای Expo/Node.js
export function getNodeEnv(): EnvConfig {
  const requiredVars = ['UUID', 'TR_PASS', 'PROXY_IP'];
  const missing = requiredVars.filter(v => !process.env[v]);
  
  if (missing.length) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }

  return {
    UUID: process.env.UUID!,
    TR_PASS: process.env.TR_PASS!,
    PROXY_IP: process.env.PROXY_IP!,
    PREFIX: process.env.PREFIX || 'v1',
    SUB_PATH: process.env.SUB_PATH || 'sub',
    FALLBACK: process.env.FALLBACK || 'https://example.com',
    DOH_URL: process.env.DOH_URL || 'https://dns.google/dns-query',
    NODE_ENV: (process.env.NODE_ENV as any) || 'development',
    PORT: parseInt(process.env.PORT || '3000')
  };
}

// تشخیص خودکار محیط
export function loadEnv(): EnvConfig {
  if (typeof globalThis.CLOUDFLARE_WORKER !== 'undefined') {
    return getCloudflareEnv(globalThis.env);
  }
  return getNodeEnv();
}
```

**برای `.env.example`:**
```bash
# Required
UUID=your-uuid-here
TR_PASS=your-password-here
PROXY_IP=192.168.1.1

# Optional
PREFIX=v1
SUB_PATH=sub
FALLBACK=https://example.com
DOH_URL=https://dns.google/dns-query
NODE_ENV=development
PORT=3000
```

---

### مرحله 5: WebSocket Support

#### فایل: `src/ws-adapter.ts` (جدید)

```typescript
// برای Expo/Node.js استفاده از ws package
import WebSocket from 'ws';

export interface WSAdapter {
  upgrade(request: Request): Promise<Response>;
  broadcast(message: string): void;
  close(): void;
}

// Cloudflare Workers WebSocket
export class CloudflareWSAdapter implements WSAdapter {
  async upgrade(request: Request): Promise<Response> {
    const webSocketPair = new WebSocketPair();
    const client = webSocketPair[1];
    
    // Handle connection
    return new Response(null, { status: 101, webSocket: webSocketPair[0] });
  }

  broadcast(message: string): void {
    // Cloudflare specific
  }

  close(): void {}
}

// Node.js WebSocket (ws package)
export class NodeWSAdapter implements WSAdapter {
  private wss: WebSocket.Server | null = null;
  
  constructor(server?: any) {
    if (server) {
      this.wss = new WebSocket.Server({ server });
    }
  }

  async upgrade(request: Request): Promise<Response> {
    // برای Node.js، req.socket را upgrade کنید
    // بیشتر برای HTTP server (Express/Fastify)
    throw new Error('Use ws middleware for Node.js');
  }

  broadcast(message: string): void {
    if (this.wss) {
      this.wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    }
  }

  close(): void {
    this.wss?.close();
  }
}

export function createWSAdapter(isCloudflare: boolean, server?: any): WSAdapter {
  return isCloudflare ? new CloudflareWSAdapter() : new NodeWSAdapter(server);
}
```

---

### مرحله 6: Package.json Updates

```json
{
  "name": "bpb-panel",
  "version": "4.2.2",
  "type": "module",
  "scripts": {
    "check": "tsc --noEmit",
    "build": "node scripts/build.js",
    "build:expo": "BUILD_TARGET=expo node scripts/build.js",
    "build:cloudflare": "BUILD_TARGET=cloudflare node scripts/build.js",
    "dev:expo": "node --loader tsx src/server.ts",
    "start:expo": "node dist/_expo/server.js"
  },
  "dependencies": {
    "@cloudflare/workers-types": "^4.20260603.1",
    "fastify": "^4.24.0",
    "ws": "^8.14.0",
    "esbuild": "^0.28.0",
    "glob": "^13.0.6",
    "html-minifier": "^4.0.0",
    "javascript-obfuscator": "latest",
    "jose": "^6.2.3",
    "jszip": "^3.10.1",
    "terser": "^5.48.0"
  },
  "devDependencies": {
    "@types/node": "^25.9.1",
    "@types/ws": "^8.5.9",
    "typescript": "^6.0.3",
    "tsx": "^4.7.0"
  }
}
```

---

## خلاصه تغییرات

| بخش | Cloudflare | Expo/Node.js |
|------|-----------|-------------|
| Entry Point | `export default { fetch() }` | `Fastify/Express server` |
| Cache | `caches.default` | `Map<string, CachedData>` |
| WebSocket | `WebSocketPair` | `ws` package |
| Env | Worker env object | `process.env` |
| Build Output | `worker.js` | `_expo/server.js` |
| Runtime | Browser/Worker | Node.js |

---

## مراحل اجرای مایگریشن

```bash
# 1. ایجاد شاخه جدید
git checkout -b feature/expo-support

# 2. اضافه کردن فایل‌های جدید
# - src/server.ts
# - src/utils/cache-manager.ts
# - src/ws-adapter.ts
# - src/config/env.ts
# - .env.example

# 3. تعدیل scripts/build.js

# 4. آپدیت package.json

# 5. تست
npm run build:expo
npm run start:expo

# 6. بررسی که هنوز Cloudflare کار می‌کند
npm run build:cloudflare
```

---

## نکات مهم

⚠️ **Items that need porting:**
- `src/handlers/` - فایل‌های handlers باید هردو محیط را support کنند
- `src/init.ts` - تهیه کننده محیط باید دو حالت را handle کند
- Crypto APIs - `crypto.subtle` برای هر دو کار می‌کند ✅
- DNS queries - ممکن است نیاز به fallback برای Node.js داشته باشد

✅ **Already compatible:**
- Fetch API (هردو محیط support می‌کنند)
- ES modules
- TypeScript

