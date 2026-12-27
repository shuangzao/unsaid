/* Service worker Firebase Cloud Messaging Unsaid.
   Config publik diisi saat deploy dari project Firebase Dadan;
   tanpa config, worker ini tidak menampilkan notifikasi apa pun. */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js')

const params = new URL(self.location.href).searchParams
const config = {
  apiKey: params.get('apiKey') || '',
  authDomain: params.get('authDomain') || '',
  projectId: params.get('projectId') || '',
  messagingSenderId: params.get('messagingSenderId') || '',
  appId: params.get('appId') || '',
}
if (config.apiKey && config.messagingSenderId && config.appId) {
  firebase.initializeApp(config)
  const messaging = firebase.messaging()
  messaging.onBackgroundMessage((payload) => {
    self.registration.showNotification(payload.notification?.title || 'Unsaid', {
      body: payload.notification?.body || 'Ada kabar baru di papan.',
      icon: '/icon.svg',
    })
  })
}
