// Server: satu HP satu akun. Beberapa sidik jari (browser berbeda di HP sama)
// dipetakan ke satu device account lewat alias + kemiripan sinyal stabil.
// Batas jujur: browser membatasi sinyal demi privasi, tidak ada jaminan 100%
// lintas browser; kode pemulihan adalah jalur klaim sah yang pasti.
import { neon } from '@neondatabase/serverless'
import { createHash, randomBytes } from 'crypto'

export interface DeviceSignals {
  screenW: number; screenH: number; pixelRatio: number; colorDepth: number
  timezone: string; language: string; platform: string
  cores: number; memory: number; touchPoints: number
}
const sql = () => neon(process.env.DATABASE_URL as string)
let ready: Promise<void> | null = null
function ensure() {
  if (!ready) ready = (async () => {
    const q = sql()
    await q`create table if not exists unsaid_device_accounts (id text primary key, created_at timestamptz not null default now(), last_seen_at timestamptz not null default now())`
    await q`alter table unsaid_device_accounts add column if not exists recovery_code_hash text`
    await q`create table if not exists unsaid_device_aliases (fingerprint text primary key, device_id text not null references unsaid_device_accounts(id) on delete cascade, signals jsonb not null default '{}', created_at timestamptz not null default now(), last_seen_at timestamptz not null default now())`
  })()
  return ready
}
const hashCode = (code: string) => createHash('sha256').update(code.replace(/[^A-Za-z0-9]/g, '').toUpperCase()).digest('hex')
function newRecoveryCode() {
  const raw = randomBytes(6).toString('hex').toUpperCase()
  return `UNSAID-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`
}
export function similarity(a: DeviceSignals, b: DeviceSignals): number {
  const screenSame = (a.screenW === b.screenW && a.screenH === b.screenH) || (a.screenW === b.screenH && a.screenH === b.screenW)
  if (!screenSame || a.timezone !== b.timezone) return 0
  let score = 0.45
  if (a.language.split('-')[0] === b.language.split('-')[0]) score += 0.12
  if (a.cores === b.cores && a.cores > 0) score += 0.15
  if (a.memory === b.memory && a.memory > 0) score += 0.1
  if (a.touchPoints === b.touchPoints) score += 0.08
  if (a.colorDepth === b.colorDepth) score += 0.05
  if (Math.abs(a.pixelRatio - b.pixelRatio) < 0.01) score += 0.05
  return score
}
async function addAlias(fingerprint: string, deviceId: string, signals: DeviceSignals) {
  await sql()`insert into unsaid_device_aliases (fingerprint, device_id, signals)
    values (${fingerprint}, ${deviceId}, ${JSON.stringify(signals)}::jsonb)
    on conflict (fingerprint) do update set device_id = excluded.device_id, signals = excluded.signals, last_seen_at = now()`
}
export async function resolveDevice(fingerprint: string, signals: DeviceSignals) {
  await ensure()
  const exact = (await sql()`select device_id from unsaid_device_aliases where fingerprint = ${fingerprint}`) as any[]
  if (exact.length) {
    await addAlias(fingerprint, exact[0].device_id, signals)
    return { deviceId: exact[0].device_id as string, matched: 'alias' as const }
  }
  const aliases = (await sql()`select device_id, signals from unsaid_device_aliases order by last_seen_at desc limit 500`) as any[]
  let best: { deviceId: string; score: number } | null = null
  for (const row of aliases) {
    const score = similarity(signals, row.signals as DeviceSignals)
    if (score >= 0.82 && (!best || score > best.score)) best = { deviceId: row.device_id, score }
  }
  if (best) {
    await addAlias(fingerprint, best.deviceId, signals)
    return { deviceId: best.deviceId, matched: 'signals' as const }
  }
  const deviceId = `fp-${fingerprint.replace(/^fp-/, '')}`
  const code = newRecoveryCode()
  await sql()`insert into unsaid_device_accounts (id, recovery_code_hash) values (${deviceId}, ${hashCode(code)})
    on conflict (id) do update set last_seen_at = now()`
  await addAlias(fingerprint, deviceId, signals)
  const hasCode = (await sql()`select recovery_code_hash from unsaid_device_accounts where id = ${deviceId}`) as any[]
  return { deviceId, matched: 'new' as const, recoveryCode: hasCode[0]?.recovery_code_hash === hashCode(code) ? code : undefined }
}
export async function claimDevice(code: string, fingerprint: string, signals: DeviceSignals) {
  await ensure()
  const rows = (await sql()`select id from unsaid_device_accounts where recovery_code_hash = ${hashCode(code)}`) as any[]
  if (!rows.length) return null
  await addAlias(fingerprint, rows[0].id, signals)
  return rows[0].id as string
}
