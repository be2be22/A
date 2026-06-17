/**
 * Environment Variables Loader
 * Support for both Cloudflare Workers and Node.js/Expo
 */

export interface EnvConfig {
  // Required
  UUID: string;
  TR_PASS: string;
  PROXY_IP: string;

  // Optional
  PREFIX: string;
  SUB_PATH: string;
  FALLBACK: string;
  DOH_URL: string;
  NODE_ENV: 'development' | 'production';
  PORT: number;
}

/**
 * برای Cloudflare Workers
 */
export function getCloudflareEnv(env: any): EnvConfig {
  const cfg: EnvConfig = {
    UUID: env.UUID || '',
    TR_PASS: env.TR_PASS || 'defaultpass',
    PROXY_IP: env.PROXY_IP || '0.0.0.0',
    PREFIX: env.PREFIX || 'v1',
    SUB_PATH: env.SUB_PATH || 'sub',
    FALLBACK: env.FALLBACK || 'https://www.hcaptcha.com',
    DOH_URL: env.DOH_URL || 'https://cloudflare-dns.com/dns-query',
    NODE_ENV: 'production',
    PORT: 0 // N/A for Workers
  };

  validateEnv(cfg);
  return cfg;
}

/**
 * برای Node.js/Expo
 */
export function getNodeEnv(): EnvConfig {
  const requiredVars = ['UUID', 'TR_PASS', 'PROXY_IP'];
  const missing = requiredVars.filter(v => !process.env[v]);

  if (missing.length) {
    throw new Error(
      `❌ Missing required environment variables: ${missing.join(', ')}\n` +
      `📝 Please set them in your .env file or system environment.`
    );
  }

  const cfg: EnvConfig = {
    UUID: process.env.UUID!,
    TR_PASS: process.env.TR_PASS!,
    PROXY_IP: process.env.PROXY_IP!,
    PREFIX: process.env.PREFIX || 'v1',
    SUB_PATH: process.env.SUB_PATH || 'sub',
    FALLBACK: process.env.FALLBACK || 'https://www.hcaptcha.com',
    DOH_URL: process.env.DOH_URL || 'https://cloudflare-dns.com/dns-query',
    NODE_ENV: (process.env.NODE_ENV as any) || 'development',
    PORT: parseInt(process.env.PORT || '3000')
  };

  validateEnv(cfg);
  return cfg;
}

/**
 * Validate environment configuration
 */
function validateEnv(cfg: EnvConfig) {
  // Validate UUID format (basic check)
  if (cfg.UUID && !/^[0-9a-f-]{36}$/.test(cfg.UUID)) {
    console.warn('⚠️ UUID format might be invalid. Expected UUID v4 format.');
  }

  // Validate port
  if (cfg.PORT && (cfg.PORT < 1 || cfg.PORT > 65535)) {
    throw new Error(`Invalid PORT: ${cfg.PORT}. Must be between 1-65535`);
  }
}

/**
 * تشخیص خودکار محیط و بارگذاری environment
 */
export function loadEnv(): EnvConfig {
  // Check if running in Cloudflare Workers
  const isCloudflareWorker =
    typeof globalThis.CLOUDFLARE_WORKER !== 'undefined' ||
    typeof caches !== 'undefined';

  if (isCloudflareWorker) {
    console.log('🔧 Loading Cloudflare Worker environment...');
    return getCloudflareEnv(globalThis.env || {});
  }

  console.log('🔧 Loading Node.js environment...');
  return getNodeEnv();
}

/**
 * Export singleton config
 */
let config: EnvConfig | null = null;

export function getConfig(): EnvConfig {
  if (!config) {
    config = loadEnv();
  }
  return config;
}

/**
 * Reset config (useful for testing)
 */
export function resetConfig() {
  config = null;
}
