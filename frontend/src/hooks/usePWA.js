import { useEffect, useState, useCallback } from 'react';
import pushService from '../services/pushService';

// Captura global de beforeinstallprompt para no perderlo al cambiar de página
let globalDeferredPrompt = null;
const promptListeners = new Set();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    globalDeferredPrompt = e;
    promptListeners.forEach((fn) => fn(globalDeferredPrompt));
  });

  window.addEventListener('appinstalled', () => {
    globalDeferredPrompt = null;
    promptListeners.forEach((fn) => fn(null));
  });
}

function detectPlatform() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

function checkIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );
}

export function usePWA(userId = null) {
  const [deferredPrompt, setDeferredPrompt] = useState(() => globalDeferredPrompt);
  const [isStandalone, setIsStandalone] = useState(checkIsStandalone);
  const [platform] = useState(detectPlatform);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const [pushSupported] = useState(() => pushService.isSupported());
  const [permission, setPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  useEffect(() => {
    const listener = (promptEvent) => setDeferredPrompt(promptEvent);
    promptListeners.add(listener);

    const onInstalled = () => {
      setIsStandalone(true);
      setShowInstallGuide(false);
      setStatusMsg('¡App instalada correctamente!');
    };
    window.addEventListener('appinstalled', onInstalled);

    const mq = window.matchMedia?.('(display-mode: standalone)');
    const onMqChange = (e) => setIsStandalone(e.matches || window.navigator.standalone === true);
    mq?.addEventListener?.('change', onMqChange);

    // Verificar si el dispositivo ya está suscrito a Web Push
    if (pushService.isSupported()) {
      pushService
        .getCurrentSubscription()
        .then((sub) => setIsSubscribed(Boolean(sub)))
        .catch(() => setIsSubscribed(false));
    }

    return () => {
      promptListeners.delete(listener);
      window.removeEventListener('appinstalled', onInstalled);
      mq?.removeEventListener?.('change', onMqChange);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isStandalone) return;

    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          globalDeferredPrompt = null;
          setDeferredPrompt(null);
          setStatusMsg('Instalando Toneleros...');
        }
        return;
      } catch (_) {
        // Fallback a guía manual si el navegador rechaza el prompt
      }
    }

    // iOS Safari, Firefox, macOS Safari o navegador sin prompt automático -> mostrar guía visual adaptada
    setShowInstallGuide(true);
  }, [deferredPrompt, isStandalone]);

  const enablePush = useCallback(async () => {
    if (platform === 'ios' && !isStandalone) {
      setShowInstallGuide(true);
      setStatusMsg('En iPhone/iPad primero añade la app a tu pantalla de inicio para activar avisos.');
      return;
    }

    setPushLoading(true);
    setStatusMsg(null);
    try {
      await pushService.subscribe(userId);
      setPermission(typeof Notification !== 'undefined' ? Notification.permission : 'granted');
      setIsSubscribed(true);
      setStatusMsg('🔔 ¡Notificaciones activadas en este dispositivo!');
    } catch (err) {
      setPermission(typeof Notification !== 'undefined' ? Notification.permission : 'default');
      setStatusMsg(err.message || 'No se pudieron activar las notificaciones.');
    } finally {
      setPushLoading(false);
    }
  }, [platform, isStandalone, userId]);

  const disablePush = useCallback(async () => {
    setPushLoading(true);
    setStatusMsg(null);
    try {
      await pushService.unsubscribe();
      setIsSubscribed(false);
      setStatusMsg('Notificaciones desactivadas en este dispositivo.');
    } catch (_) {
      setStatusMsg('No se pudo desactivar la suscripción.');
    } finally {
      setPushLoading(false);
    }
  }, []);

  const sendTestPush = useCallback(async () => {
    setPushLoading(true);
    setStatusMsg(null);
    try {
      await pushService.sendTest();
      setStatusMsg('📩 Aviso de prueba enviado.');
    } catch (_) {
      setStatusMsg('No se pudo enviar el aviso de prueba.');
    } finally {
      setPushLoading(false);
    }
  }, []);

  return {
    platform,
    isStandalone,
    canNativeInstall: Boolean(deferredPrompt),
    showInstallGuide,
    setShowInstallGuide,
    triggerInstall,
    pushSupported,
    permission,
    isSubscribed,
    pushLoading,
    statusMsg,
    enablePush,
    disablePush,
    sendTestPush,
  };
}

export default usePWA;
