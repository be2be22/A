import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('bpb-panel.db');

export interface Settings {
  [key: string]: any;
}

export async function initDB() {
  try {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS proxy_configs (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        config TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS warp_accounts (
        id TEXT PRIMARY KEY,
        ipv6 TEXT,
        public_key TEXT,
        private_key TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ Database initialized');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await db.execAsync('BEGIN TRANSACTION');

    for (const [key, value] of Object.entries(settings)) {
      const jsonValue = typeof value === 'string' ? value : JSON.stringify(value);
      await db.runAsync(
        `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
        [key, jsonValue]
      );
    }

    await db.execAsync('COMMIT');
    console.log('✅ Settings saved');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    console.error('Error saving settings:', error);
    throw error;
  }
}

export async function loadSettings(): Promise<Settings | null> {
  try {
    const results = await db.getAllAsync('SELECT key, value FROM settings');

    if (!results || results.length === 0) {
      return null;
    }

    const settings: Settings = {};
    for (const row of results as any[]) {
      try {
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    }

    return settings;
  } catch (error) {
    console.error('Error loading settings:', error);
    return null;
  }
}

export async function getSetting(key: string): Promise<any> {
  try {
    const result = await db.getFirstAsync(
      'SELECT value FROM settings WHERE key = ?',
      [key]
    );

    if (!result) return null;

    try {
      return JSON.parse((result as any).value);
    } catch {
      return (result as any).value;
    }
  } catch (error) {
    console.error('Error getting setting:', error);
    return null;
  }
}

export async function deleteSetting(key: string): Promise<void> {
  try {
    await db.runAsync('DELETE FROM settings WHERE key = ?', [key]);
  } catch (error) {
    console.error('Error deleting setting:', error);
    throw error;
  }
}
