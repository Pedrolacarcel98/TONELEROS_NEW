import apiClient from './apiClient';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function detectDeviceLabel() {
  const ua = navigator.userAgent || '';
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true;
  const suffix = isStandalone ? ' (PWA)' : ' (Web)';
  if (/iPhone|iPad|iPod/i.test(ua)) return `iOS${suffix}`;
  if (/Android/i.test(ua)) return `Android${suffix}`;
  if (/Windows/i.test(ua)) return `Windows${suffix}`;
  if (/Mac/i.test(ua)) return `macOS${suffix}`;
  return `Dispositivo${suffix}`;
}

export const pushService = {
  isSupported() {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  },

  async getRegistration() {
    if (!('serviceWorker' in navigator)) return null;
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (existing) return existing;
    return navigator.serviceWorker.register('/sw.js', { scope: '/' });
  },

  async getCurrentSubscription() {
    if (!this.isSupported()) return null;
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription();
  },

  async getVapidPublicKey() {
    const res = await apiClient.get('/push/vapid-public-key');
    return res.data.public_key;
  },

  async subscribe(userId = null) {
    if (!this.isSupported()) {
      throw new Error('Este navegador no soporta notificaciones push.');
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      throw new Error('Permiso de notificaciones denegado.');
    }

    const reg = await this.getRegistration();
    const readyReg = reg || (await navigator.serviceWorker.ready);
    const vapidPublicKey = await this.getVapidPublicKey();

    let sub = await readyReg.pushManager.getSubscription();
    if (!sub) {
      sub = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }

    const jsonSub = sub.toJSON();
    await apiClient.post('/push/subscribe', {
      endpoint: jsonSub.endpoint,
      keys: {
        p256dh: jsonSub.keys.p256dh,
        auth: jsonSub.keys.auth,
      },
      device_label: detectDeviceLabel(),
      user_id: userId,
    });

    return sub;
  },

  async unsubscribe() {
    const sub = await this.getCurrentSubscription();
    if (!sub) return;
    const endpoint = sub.endpoint;
    try {
      await apiClient.delete('/push/subscribe', { data: { endpoint } });
    } catch (_) {
      // Si falla la red, desuscribimos localmente igualmente
    }
    await sub.unsubscribe();
  },

  async sendTest() {
    const sub = await this.getCurrentSubscription();
    const res = await apiClient.post('/push/test', {
      endpoint: sub ? sub.endpoint : null,
    });
    return res.data;
  },
};

export default pushService;
