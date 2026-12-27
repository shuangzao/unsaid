// Infrastructure (browser): Firebase Cloud Messaging web push.
// Config publik dari env NEXT_PUBLIC_FIREBASE_* + VAPID key.
// Tanpa env itu, fitur nonaktif sopan dan aplikasi tetap jalan penuh.
import { initializeApp, getApps } from 'firebase/app'
import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging'

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}
const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY

export function firebaseConfigured(): boolean {
  return !!(config.apiKey && config.messagingSenderId && config.appId && vapidKey)
}

export async function enableNotifications(deviceId: string): Promise<'aktif' | 'ditolak' | 'belum-dikonfigurasi' | 'tidak-didukung'> {
  if (!firebaseConfigured()) return 'belum-dikonfigurasi'
  if (!(await isSupported().catch(() => false))) return 'tidak-didukung'
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return 'ditolak'
  const app = getApps()[0] || initializeApp(config)
  const messaging = getMessaging(app)
  const swParams = new URLSearchParams({
    apiKey: config.apiKey || '', authDomain: config.authDomain || '',
    projectId: config.projectId || '', messagingSenderId: config.messagingSenderId || '',
    appId: config.appId || '',
  })
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${swParams}`)
  await navigator.serviceWorker.ready
  const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration }).catch(() => '')
  if (!token) return 'tidak-didukung'
  await fetch('/api/notifications/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, deviceId }),
  }).catch(() => undefined)
  onMessage(messaging, (payload) => {
    const title = payload.notification?.title || 'Unsaid'
    const body = payload.notification?.body || 'Ada kabar baru di papan.'
    registration.showNotification(title, { body, icon: '/icon.svg' })
  })
  return 'aktif'
}
