import { useEffect, useMemo, useState } from 'react';
import type { Reporte } from './api';
import { bs, pct } from './formato';
import { IconoCerrar, IconoDescargar, IconoImprimir } from './iconos';
import { crearPdf, nombreArchivoPdf } from './reportePdf';

type Props = {
  reporte: Reporte;
  opciones: { material?: string; duena?: string };
  onCerrar: () => void;
};

/** ¿El navegador puede mostrar un PDF dentro de la página? (los celulares suelen no poder) */
function puedeMostrarPdf(): boolean {
  const n = navigator as Navigator & { pdfViewerEnabled?: boolean };
  return typeof n.pdfViewerEnabled === 'boolean' ? n.pdfViewerEnabled : true;
}

/**
 * Ventana emergente con la vista previa del PDF tal como se descargará.
 * Arriba a la derecha está el botón para descargarlo.
 */
export default function VistaPreviaPdf({ reporte, opciones, onCerrar }: Props) {
  // El documento se crea una sola vez: lo que se ve es exactamente lo que se descarga.
  const doc = useMemo(() => crearPdf(reporte, opciones), [reporte, opciones]);
  const [url, setUrl] = useState('');
  const verPdf = useMemo(puedeMostrarPdf, []);

  useEffect(() => {
    const direccion = URL.createObjectURL(doc.output('blob'));
    setUrl(direccion);
    return () => URL.revokeObjectURL(direccion);
  }, [doc]);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', alTeclear);
    return () => {
      window.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflow;
    };
  }, [onCerrar]);

  const descargar = () => doc.save(nombreArchivoPdf(reporte));
  const imprimir = () => {
    doc.autoPrint();
    window.open(String(doc.output('bloburl')), '_blank');
  };
  const t = reporte.totales;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 backdrop-blur-sm sm:p-6"
      onClick={onCerrar}
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa del reporte en PDF"
    >
      <div
        className="flex h-full max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior: título a la izquierda, acciones a la derecha */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-emerald-50 px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-extrabold text-emerald-900">Vista previa del reporte</h2>
            <p className="truncate text-xs text-emerald-800">{nombreArchivoPdf(reporte)}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={imprimir}
              className="hidden items-center gap-2 rounded-full border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 sm:flex"
            >
              <IconoImprimir className="h-4 w-4" />
              Imprimir
            </button>
            <button
              onClick={descargar}
              className="flex items-center gap-2 rounded-full bg-linear-to-r from-emerald-500 to-teal-500 px-5 py-2 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <IconoDescargar className="h-4 w-4" />
              Descargar PDF
            </button>
            <button
              onClick={onCerrar}
              aria-label="Cerrar vista previa"
              title="Cerrar"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100"
            >
              <IconoCerrar className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Contenido */}
        <div className="min-h-0 flex-1 bg-slate-200">
          {verPdf ? (
            url ? (
              <iframe
                title="Vista previa del PDF"
                src={`${url}#toolbar=0&navpanes=0&view=FitH`}
                className="h-full w-full border-0"
              />
            ) : (
              <p className="p-6 text-center text-slate-600">Preparando la vista previa...</p>
            )
          ) : (
            <div className="h-full overflow-y-auto p-6">
              <div className="mx-auto max-w-md rounded-xl bg-white p-5 text-center shadow">
                <p className="font-bold text-slate-800">Este dispositivo no muestra PDF dentro de la página.</p>
                <p className="mt-1 text-sm text-slate-600">
                  Pulsa <b>Descargar PDF</b> (arriba a la derecha) para verlo en tu visor de PDF.
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-left text-sm">
                  <dt className="text-slate-500">Ventas</dt>
                  <dd className="text-right font-semibold">{t.ventas}</dd>
                  <dt className="text-slate-500">Invertido</dt>
                  <dd className="text-right font-semibold">{bs(t.costo)}</dd>
                  <dt className="text-slate-500">Vendido</dt>
                  <dd className="text-right font-semibold">{bs(t.ingreso)}</dd>
                  <dt className="text-slate-500">Ganancia</dt>
                  <dd className="text-right font-semibold">{bs(t.ganancia)} ({pct(t.porcentaje)})</dd>
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
