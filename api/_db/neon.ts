import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

let pool: Pool | null = null;

export function getDbPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url || url.trim() === '') return null;
  if (!pool) {
    pool = new Pool({
      connectionString: url,
      max: 5, // Neon Free-tier friendly pool size
      idleTimeoutMillis: 10000,
      ssl: { rejectUnauthorized: false },
    });
  }
  return pool;
}

export async function checkDbHealth(): Promise<{ connected: boolean; error?: string }> {
  const p = getDbPool();
  if (!p) {
    return { connected: false, error: 'DATABASE_URL is not configured' };
  }
  try {
    await p.query('SELECT 1');
    return { connected: true };
  } catch (err: any) {
    return { connected: false, error: err?.message || 'Database connection failed' };
  }
}

export async function runMigrations(): Promise<{ applied: boolean; error?: string }> {
  const p = getDbPool();
  if (!p) {
    return { applied: false, error: 'DATABASE_URL is not configured' };
  }
  const client = await p.connect();
  try {
    await client.query('SELECT pg_advisory_lock(918273645)');
    const migDir = path.join(process.cwd(), 'db', 'migrations');
    const files = fs.readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      const sql = fs.readFileSync(path.join(migDir, file), 'utf8');
      await client.query(sql);
    }
    return { applied: true };
  } catch (err: any) {
    return { applied: false, error: err?.message || 'Migration failed' };
  } finally {
    await client.query('SELECT pg_advisory_unlock(918273645)').catch(() => {});
    client.release();
  }
}
