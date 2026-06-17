import { create } from 'zustand';
import { loadSettings, saveSettings } from '../database/db';
import { AuthService } from '../services/auth';
import { StorageService } from '../services/storage';

interface GlobalConfig {
  userID: string;
  TrPass: string;
  pathName: string;
  fallbackDomain: string;
  dohURL: string;
}

interface HttpConfig {
  panelVersion: string;
  defaultHttpPorts: number[];
  defaultHttpsPorts: number[];
  hostName: string;
  urlOrigin: string;
  subPath: string;
}

interface Settings {
  localDNS: string;
  antiSanctionDNS: string;
  remoteDNS: string;
  enableIPv6: boolean;
  fakeDNS: boolean;
  allowLANConnection: boolean;
  logLevel: string;
  proxyIPMode: string;
  proxyIPs: string[];
  prefixes: string[];
  ports: number[];
  fingerprint: string;
  VLConfigs: boolean;
  TRConfigs: boolean;
  [key: string]: any;
}

interface Store {
  // Config
  globalConfig: GlobalConfig | null;
  httpConfig: HttpConfig | null;
  settings: Settings | null;

  // Auth
  isAuthenticated: boolean;
  jwtToken: string | null;

  // Methods
  initializeApp: () => Promise<void>;
  loadSettings: () => Promise<void>;
  updateSettings: (newSettings: Partial<Settings>) => Promise<void>;
  login: (password: string) => Promise<boolean>;
  logout: () => void;
  setGlobalConfig: (config: GlobalConfig) => void;
  setHttpConfig: (config: HttpConfig) => void;
}

export const useStore = create<Store>((set, get) => ({
  globalConfig: null,
  httpConfig: null,
  settings: null,
  isAuthenticated: false,
  jwtToken: null,

  initializeApp: async () => {
    try {
      const token = await StorageService.getItem('jwtToken');
      const settings = await loadSettings();

      set({
        jwtToken: token,
        isAuthenticated: !!token,
        settings: settings || getDefaultSettings(),
      });

      // Initialize config
      const globalConfig: GlobalConfig = {
        userID: await StorageService.getItem('UUID') || '',
        TrPass: await StorageService.getItem('TR_PASS') || '',
        pathName: '/',
        fallbackDomain: 'www.hcaptcha.com',
        dohURL: 'https://cloudflare-dns.com/dns-query',
      };

      const httpConfig: HttpConfig = {
        panelVersion: '4.2.2',
        defaultHttpPorts: [80, 8080, 2052, 2082, 2086, 2095, 8880],
        defaultHttpsPorts: [443, 8443, 2053, 2083, 2087, 2096],
        hostName: window.location.hostname,
        urlOrigin: window.location.origin,
        subPath: await StorageService.getItem('SUB_PATH') || 'sub',
      };

      set({
        globalConfig,
        httpConfig,
      });
    } catch (error) {
      console.error('Failed to initialize app:', error);
    }
  },

  loadSettings: async () => {
    try {
      const settings = await loadSettings();
      set({ settings: settings || getDefaultSettings() });
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  },

  updateSettings: async (newSettings: Partial<Settings>) => {
    try {
      const currentSettings = get().settings || getDefaultSettings();
      const updatedSettings = { ...currentSettings, ...newSettings };
      await saveSettings(updatedSettings);
      set({ settings: updatedSettings });
    } catch (error) {
      console.error('Failed to update settings:', error);
      throw error;
    }
  },

  login: async (password: string) => {
    try {
      const storedPassword = await StorageService.getItem('TR_PASS');
      if (password !== storedPassword) {
        return false;
      }

      const token = await AuthService.generateJWT();
      await StorageService.setItem('jwtToken', token);

      set({
        isAuthenticated: true,
        jwtToken: token,
      });

      return true;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  },

  logout: async () => {
    try {
      await StorageService.removeItem('jwtToken');
      set({
        isAuthenticated: false,
        jwtToken: null,
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  setGlobalConfig: (config: GlobalConfig) => {
    set({ globalConfig: config });
  },

  setHttpConfig: (config: HttpConfig) => {
    set({ httpConfig: config });
  },
}));

function getDefaultSettings(): Settings {
  return {
    localDNS: '8.8.8.8',
    antiSanctionDNS: '178.22.122.100',
    remoteDNS: 'https://8.8.8.8/dns-query',
    enableIPv6: true,
    fakeDNS: false,
    allowLANConnection: false,
    logLevel: 'warning',
    proxyIPMode: 'proxyip',
    proxyIPs: [],
    prefixes: [],
    ports: [443],
    fingerprint: 'chrome',
    VLConfigs: true,
    TRConfigs: true,
    customBypassRules: [],
    customBlockRules: [],
    customSubs: [],
    customConfigs: [],
    panelVersion: '4.2.2',
  };
}
