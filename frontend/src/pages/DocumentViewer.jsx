import React, { useEffect, useState } from 'react';
import { Header } from '../components/common/Header';
import documentsService from '../services/documentsService';
import styles from './DocumentViewer.module.css';

let viewerPdfJsPromise = null;
const loadPdfJs = () => {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (viewerPdfJsPromise) return viewerPdfJsPromise;
  viewerPdfJsPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.async = true;
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('No se pudo inicializar pdfjsLib'));
      }
    };
    script.onerror = (err) => {
      viewerPdfJsPromise = null;
      reject(err);
    };
    document.head.appendChild(script);
  });
  return viewerPdfJsPromise;
};

/**
 * Visor PDF multipágina universal basado en pdf.js (resuelve los bloqueos de scroll
 * de <iframe> en iOS Safari y Chrome Android).
 */
const MultiPagePdfViewer = ({ doc, url }) => {
  const [pages, setPages] = useState([]);
  const [rendering, setRendering] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setRendering(true);
    setFailed(false);
    setPages([]);

    const renderAllPages = async () => {
      try {
        const [pdfjsLib, arrayBuffer] = await Promise.all([
          loadPdfJs(),
          documentsService.fetchArrayBuffer(doc),
        ]);
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
        const rendered = [];
        const maxWidth = Math.min(window.innerWidth * Math.min(window.devicePixelRatio || 1, 2), 1400);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (!active) return;
          const page = await pdf.getPage(pageNum);
          const baseVp = page.getViewport({ scale: 1 });
          const scale = Math.max(1.2, maxWidth / baseVp.width);
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({ canvasContext: ctx, viewport }).promise;
          rendered.push({ pageNum, dataUrl: canvas.toDataURL('image/jpeg', 0.9) });
        }

        if (active) {
          setPages(rendered);
        }
      } catch (err) {
        console.error('Error renderizando PDF multipágina:', err);
        if (active) setFailed(true);
      } finally {
        if (active) setRendering(false);
      }
    };

    renderAllPages();
    return () => {
      active = false;
    };
  }, [doc]);

  if (rendering) {
    return (
      <div className={styles.pdfStatus}>
        <div className={styles.spinner} />
        <span>Preparando páginas del PDF...</span>
      </div>
    );
  }

  if (failed || pages.length === 0) {
    return (
      <div className={styles.fallback}>
        <div className={styles.fallbackIcon}>📕</div>
        <p>No se pudo previsualizar el PDF en línea.</p>
        <a href={url} target="_blank" rel="noreferrer" className={styles.downloadBtn}>
          Abrir PDF en visor nativo
        </a>
      </div>
    );
  }

  return (
    <div className={styles.pdfPagesStack}>
      {pages.map((p) => (
        <figure key={p.pageNum} className={styles.pdfPageCard}>
          <img src={p.dataUrl} alt={`Página ${p.pageNum}`} className={styles.pdfPageImg} />
          <figcaption className={styles.pdfPageNum}>
            Página {p.pageNum} de {pages.length}
          </figcaption>
        </figure>
      ))}
    </div>
  );
};

const DocumentViewer = () => {
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    const hash = window.location.hash || '';
    const parts = hash.split('/');
    const id = parseInt(parts[parts.length - 1], 10);
    const load = async () => {
      if (Number.isNaN(id)) {
        setDoc(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const found = await documentsService.getById(id);
        setDoc(found || null);
      } catch (e) {
        console.error(e);
        setDoc(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleShare = async () => {
    if (!doc) return;
    const url = documentsService.downloadUrl(doc);
    setSharing(true);
    try {
      if (navigator.share && navigator.canShare) {
        const buf = await documentsService.fetchArrayBuffer(doc);
        const file = new File([buf], doc.original_name || 'documento.pdf', {
          type: doc.mime_type || 'application/pdf',
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: doc.original_name });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: doc.original_name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      alert('Enlace copiado al portapapeles');
    } catch (_) {
      // Cancelado por usuario
    } finally {
      setSharing(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.viewerContainer}>
        <Header title="Documento" backTo="#/documents" />
        <div className="container">
          <div className={styles.pdfStatus}>
            <div className={styles.spinner} />
            <span>Cargando documento...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className={styles.viewerContainer}>
        <Header title="Documento" backTo="#/documents" />
        <div className="container">
          <div className={styles.content}>
            <div className={styles.fallback}>
              <div className={styles.fallbackIcon}>❓</div>
              <h2>Documento no encontrado</h2>
              <button
                className={styles.backLink}
                onClick={() => {
                  window.location.hash = '#/documents';
                }}
              >
                ← Volver a documentos
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const url = documentsService.downloadUrl(doc);
  const isPdf =
    doc.mime_type === 'application/pdf' ||
    (doc.original_name && doc.original_name.toLowerCase().endsWith('.pdf'));

  return (
    <div className={styles.viewerContainer}>
      <Header title="Visor" backTo="#/documents" />
      <div className="container">
        <div className={styles.content}>
          <div className={styles.viewerHeader}>
            <div className={styles.titleRow}>
              <button
                className={styles.backLink}
                onClick={() => {
                  window.location.hash = '#/documents';
                }}
              >
                ← Volver
              </button>
              <h2 title={doc.original_name}>{doc.original_name}</h2>
            </div>

            <div className={styles.viewerActions}>
              <button
                type="button"
                className={styles.shareBtn}
                onClick={handleShare}
                disabled={sharing}
              >
                {sharing ? 'Preparando...' : '📤 Compartir'}
              </button>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className={styles.openBtn}
              >
                📥 Abrir / Guardar
              </a>
            </div>
          </div>

          <div className={styles.mediaContainer}>
            {doc.mime_type?.startsWith('image/') ? (
              <img src={url} alt={doc.original_name} className={styles.previewImage} />
            ) : isPdf ? (
              <MultiPagePdfViewer doc={doc} url={url} />
            ) : (
              <div className={styles.fallback}>
                <div className={styles.fallbackIcon}>📄</div>
                <p>Tipo de archivo: {doc.mime_type || 'desconocido'}</p>
                <a href={url} target="_blank" rel="noreferrer" className={styles.downloadBtn}>
                  Descargar Documento
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentViewer;
