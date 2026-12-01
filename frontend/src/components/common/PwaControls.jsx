import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { usePWA } from '../../hooks/usePWA';
import styles from './PwaControls.module.css';

export const PwaControls = ({ variant = 'card' }) => {
  const { user } = useAuth();
  const {
    platform,
    isStandalone,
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
  } = usePWA(user?.id || null);

  const isIosBrowser = platform === 'ios' && !isStandalone;
  const platformLabel =
    platform === 'ios' ? 'iPhone / iPad' : platform === 'android' ? 'Android' : 'PC / Escritorio';

  const renderInstallGuideModal = () => {
    if (!showInstallGuide) return null;

    return (
      <div
        className={styles.modalOverlay}
        onClick={() => setShowInstallGuide(false)}
        role="dialog"
        aria-modal="true"
        aria-label="Cómo instalar Toneleros"
      >
        <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
          <div className={styles.modalHeader}>
            <div>
              <span className={styles.platformBadge}>{platformLabel}</span>
              <h3 className={styles.modalTitle}>Instalar App Toneleros</h3>
            </div>
            <button
              type="button"
              className={styles.modalClose}
              onClick={() => setShowInstallGuide(false)}
              aria-label="Cerrar guía"
            >
              ×
            </button>
          </div>

          {platform === 'ios' ? (
            <ol className={styles.stepsList}>
              <li>
                <strong>Abre esta web en Safari</strong> y pulsa el botón{' '}
                <span className={styles.kbd}>Compartir ⬆️</span> en la barra inferior.
              </li>
              <li>
                Desliza hacia abajo y toca{' '}
                <span className={styles.kbd}>➕ Añadir a pantalla de inicio</span>.
              </li>
              <li>
                Pulsa <span className={styles.kbd}>Añadir</span>. Luego ábrela desde el nuevo icono
                para entrar a pantalla completa y <strong>activar las notificaciones push</strong>.
              </li>
            </ol>
          ) : platform === 'android' ? (
            <ol className={styles.stepsList}>
              <li>
                Pulsa el menú <span className={styles.kbd}>⋮</span> en la esquina superior derecha
                de Chrome o Edge.
              </li>
              <li>
                Toca <span className={styles.kbd}>📲 Instalar aplicación</span> (o{' '}
                <em>Añadir a pantalla de inicio</em>).
              </li>
              <li>
                Confirma en <span className={styles.kbd}>Instalar</span> y tendrás el icono directo
                de Toneleros en tu móvil.
              </li>
            </ol>
          ) : (
            <ol className={styles.stepsList}>
              <li>
                En <strong>Chrome o Edge</strong>, haz clic en el icono de instalar{' '}
                <span className={styles.kbd}>⊕</span> situado a la derecha de la barra de
                direcciones (o menú <span className={styles.kbd}>⋮ → Instalar Toneleros</span>).
              </li>
              <li>
                En <strong>Safari (macOS)</strong>, ve a{' '}
                <span className={styles.kbd}>Archivo → Añadir al Dock</span>.
              </li>
              <li>
                Así podrás abrir Toneleros como una aplicación independiente en tu ordenador y
                recibir avisos de escritorio.
              </li>
            </ol>
          )}

          <button
            type="button"
            className={styles.modalDoneBtn}
            onClick={() => setShowInstallGuide(false)}
          >
            Entendido
          </button>
        </div>
      </div>
    );
  };

  if (variant === 'menu') {
    return (
      <>
        <div className={styles.menuBlock}>
          {!isStandalone ? (
            <button type="button" className={styles.menuInstallBtn} onClick={triggerInstall}>
              <span>📲</span>
              <span>Instalar App ({platform === 'desktop' ? 'PC' : platform === 'ios' ? 'iOS' : 'Android'})</span>
            </button>
          ) : (
            <div className={styles.installedBadge}>✅ App instalada</div>
          )}

          {isSubscribed ? (
            <div className={styles.menuPushRow}>
              <button
                type="button"
                className={styles.menuTestBtn}
                onClick={sendTestPush}
                disabled={pushLoading}
              >
                🔔 Probar aviso
              </button>
              <button
                type="button"
                className={styles.menuDisableBtn}
                onClick={disablePush}
                disabled={pushLoading}
              >
                Silenciar
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={styles.menuPushBtn}
              onClick={enablePush}
              disabled={pushLoading || (!pushSupported && !isIosBrowser)}
            >
              <span>🔔</span>
              <span>
                {pushLoading
                  ? 'Activando...'
                  : permission === 'denied'
                    ? 'Avisos bloqueados en navegador'
                    : 'Activar notificaciones'}
              </span>
            </button>
          )}

          {statusMsg && <p className={styles.statusMsgSmall}>{statusMsg}</p>}
        </div>
        {renderInstallGuideModal()}
      </>
    );
  }

  return (
    <>
      <section className={styles.pwaCard} aria-label="App móvil y notificaciones">
        <div className={styles.pwaInfo}>
          <div className={styles.pwaHeading}>
            <span className={styles.pwaTitle}>📲 App y Notificaciones Push</span>
            {isStandalone && <span className={styles.installedPill}>Instalada</span>}
          </div>
          <p className={styles.pwaSubtitle}>
            Instala Toneleros en tu móvil o PC y recibe avisos de bolos, ediciones y recordatorios
            automáticos (día anterior y 2h antes).
          </p>
        </div>

        <div className={styles.pwaActions}>
          {!isStandalone && (
            <button type="button" className={styles.installBtn} onClick={triggerInstall}>
              📲 Instalar App
            </button>
          )}

          {isSubscribed ? (
            <>
              <button
                type="button"
                className={styles.pushActiveBtn}
                onClick={sendTestPush}
                disabled={pushLoading}
                title="Enviar notificación de prueba a este dispositivo"
              >
                {pushLoading ? 'Enviando...' : '🔔 Avisos activos · Probar'}
              </button>
              <button
                type="button"
                className={styles.pushOffBtn}
                onClick={disablePush}
                disabled={pushLoading}
              >
                Desactivar
              </button>
            </>
          ) : (
            <button
              type="button"
              className={styles.pushEnableBtn}
              onClick={enablePush}
              disabled={pushLoading || (!pushSupported && !isIosBrowser)}
            >
              {pushLoading
                ? 'Activando...'
                : isIosBrowser
                  ? '🔔 Activar avisos (instalar primero)'
                  : permission === 'denied'
                    ? '🔕 Permiso bloqueado'
                    : '🔔 Activar Notificaciones'}
            </button>
          )}
        </div>

        {statusMsg && <div className={styles.statusBanner}>{statusMsg}</div>}
      </section>
      {renderInstallGuideModal()}
    </>
  );
};

export default PwaControls;
