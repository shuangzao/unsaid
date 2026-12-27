// Identitas perangkat persisten: FingerprintJS + sinyal stabil lintas browser.
// Tujuan desain: satu HP satu ID, termasuk ganti browser di HP yang sama.
// Server memetakan beberapa sidik jari ke satu akun (alias + kemiripan sinyal)
// dan menyediakan kode pemulihan. Batas jujur: browser membatasi sinyal demi
// privasi, jadi lintas browser tidak dijamin 100%; kode pemulihan jalur pastinya.
export interface DeviceSignals {
  screenW: number; screenH: number; pixelRatio: number; colorDepth: number
  timezone: string; language: string; platform: string
  cores: number; memory: number; touchPoints: number
}
export function collectSignals(): DeviceSignals {
  const nav = navigator as Navigator & { deviceMemory?: number; userAgentData?: { platform?: string } }
  return {
    screenW: screen.width, screenH: screen.height,
    pixelRatio: window.devicePixelRatio || 1, colorDepth: screen.colorDepth || 24,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    language: navigator.language || '', platform: nav.userAgentData?.platform || navigator.platform || '',
    cores: navigator.hardwareConcurrency || 0, memory: nav.deviceMemory || 0,
    touchPoints: navigator.maxTouchPoints || 0,
  }
}
let fingerprintCache: Promise<string> | null = null
export function fingerprint(): Promise<string> {
  if (!fingerprintCache) {
    fingerprintCache = (async () => {
      try {
        const FingerprintJS = (await import('@fingerprintjs/fingerprintjs')).default
        const agent = await FingerprintJS.load()
        return (await agent.get()).visitorId
      } catch {
        let id = ''
        try { id = localStorage.getItem('unsaid-fingerprint') || '' } catch { /* abaikan */ }
        if (!id) {
          id = Math.random().toString(36).slice(2, 14)
          try { localStorage.setItem('unsaid-fingerprint', id) } catch { /* abaikan */ }
        }
        return id
      }
    })()
  }
  return fingerprintCache
}
let deviceCache: Promise<string> | null = null
export function deviceId(): Promise<string> {
  if (!deviceCache) {
    deviceCache = (async () => {
      const fp = await fingerprint()
      try {
        const res = await fetch('/api/device/resolve', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fingerprint: fp, signals: collectSignals() }),
        })
        const data = await res.json()
        if (data.deviceId) {
          try {
            localStorage.setItem('unsaid-device-id', data.deviceId)
            if (data.recoveryCode) localStorage.setItem('unsaid-recovery-code', data.recoveryCode)
          } catch { /* abaikan */ }
          return data.deviceId as string
        }
      } catch { /* fallback lokal */ }
      let id = ''
      try { id = localStorage.getItem('unsaid-device-id') || '' } catch { /* abaikan */ }
      return id || `fp-${fp}`
    })()
  }
  return deviceCache
}
export async function claimWithCode(code: string): Promise<string | null> {
  const fp = await fingerprint()
  const res = await fetch('/api/device/claim', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, fingerprint: fp, signals: collectSignals() }),
  })
  const data = await res.json().catch(() => ({}))
  if (data.ok && data.deviceId) {
    try {
      localStorage.setItem('unsaid-device-id', data.deviceId)
      localStorage.setItem('unsaid-recovery-code', code.toUpperCase())
    } catch { /* abaikan */ }
    deviceCache = Promise.resolve(data.deviceId)
    return data.deviceId
  }
  return null
}
