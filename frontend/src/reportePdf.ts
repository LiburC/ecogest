import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Reporte } from './api';
import { bs, cantidadTexto, fechaCorta, pct } from './formato';

const VERDE: [number, number, number] = [4, 120, 87];

const derecha = { halign: 'right' as const };

function finalY(doc: jsPDF) {
  return (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 30;
}

function periodo(r: Reporte) {
  if (r.desde && r.hasta) return `${fechaCorta(r.desde)} al ${fechaCorta(r.hasta)}`;
  if (r.desde) return `Desde el ${fechaCorta(r.desde)}`;
  if (r.hasta) return `Hasta el ${fechaCorta(r.hasta)}`;
  return 'Todas las fechas';
}

export function crearPdf(r: Reporte, opciones: { material?: string; duena?: string } = {}) {
  const doc = new jsPDF({ orientation: 'landscape' });
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();

  doc.setFontSize(18);
  doc.setTextColor(...VERDE);
  doc.text('EcoGest - Reporte de ventas y ganancias', 14, 18);
  doc.setTextColor(60);
  doc.setFontSize(10);
  doc.text(`Periodo: ${periodo(r)}`, 14, 26);
  doc.text(`Material: ${opciones.material ?? 'Todos'}`, 14, 31);
  if (opciones.duena) doc.text(`Responsable: ${opciones.duena}`, 14, 36);
  doc.text(`Generado: ${new Date().toLocaleString()}`, ancho - 14, 26, { align: 'right' });

  const t = r.totales;

  // 1. Resumen general
  autoTable(doc, {
    startY: 42,
    head: [['Ventas', 'Invertido (compra)', 'Vendido', 'Ganancia', '% de ganancia']],
    body: [[String(t.ventas), bs(t.costo), bs(t.ingreso), bs(t.ganancia), pct(t.porcentaje)]],
    headStyles: { fillColor: VERDE },
    styles: { halign: 'center', fontSize: 11 },
  });

  // 2. Por material
  const titulo = (texto: string) => {
    let y = finalY(doc) + 10;
    if (y > alto - 40) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(13);
    doc.setTextColor(...VERDE);
    doc.text(texto, 14, y);
    return y + 3;
  };

  autoTable(doc, {
    startY: titulo('Resumen por material'),
    head: [['Material', 'Cantidad', 'Ventas', 'Invertido', 'Vendido', 'Ganancia', '% ganancia']],
    body: r.porMaterial.map((m) => [
      m.material,
      cantidadTexto(m.cantidad, m.unidad),
      String(m.ventas),
      bs(m.costo),
      bs(m.ingreso),
      bs(m.ganancia),
      pct(m.porcentaje),
    ]),
    foot: [['TOTAL', '', String(t.ventas), bs(t.costo), bs(t.ingreso), bs(t.ganancia), pct(t.porcentaje)]],
    headStyles: { fillColor: VERDE },
    footStyles: { fillColor: [209, 250, 229], textColor: 20, fontStyle: 'bold' },
    columnStyles: { 1: derecha, 2: derecha, 3: derecha, 4: derecha, 5: derecha, 6: derecha },
  });

  // 3. Por día
  if (r.porDia.length > 1) {
    autoTable(doc, {
      startY: titulo('Resumen por día'),
      head: [['Fecha', 'Ventas', 'Invertido', 'Vendido', 'Ganancia']],
      body: r.porDia.map((d) => [
        fechaCorta(d.fecha),
        String(d.ventas),
        bs(d.costo),
        bs(d.ingreso),
        bs(d.ganancia),
      ]),
      headStyles: { fillColor: VERDE },
      columnStyles: { 1: derecha, 2: derecha, 3: derecha, 4: derecha },
    });
  }

  // 4. Detalle
  autoTable(doc, {
    startY: titulo('Detalle de ventas'),
    head: [[
      'Fecha', 'Material', 'Cantidad', 'P. compra', 'P. venta',
      'Invertido', 'Vendido', 'Ganancia', '%', 'Comprador',
    ]],
    body: r.ventas.map((v) => [
      fechaCorta(v.fecha),
      v.material,
      cantidadTexto(v.cantidad, v.unidad),
      bs(v.precioCompra),
      bs(v.precioVenta),
      bs(v.costoTotal),
      bs(v.ventaTotal),
      bs(v.ganancia),
      pct(v.costoTotal > 0 ? (v.ganancia / v.costoTotal) * 100 : 0),
      v.cliente ?? '-',
    ]),
    headStyles: { fillColor: VERDE },
    styles: { fontSize: 8 },
    columnStyles: { 2: derecha, 3: derecha, 4: derecha, 5: derecha, 6: derecha, 7: derecha, 8: derecha },
  });

  // Numeración de páginas
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Página ${i} de ${paginas}`, ancho - 14, alto - 8, { align: 'right' });
    doc.text('EcoGest', 14, alto - 8);
  }

  return doc;
}

export const nombreArchivoPdf = (r: Reporte) =>
  `reporte-ventas-${r.desde ?? 'inicio'}_${r.hasta ?? 'hoy'}.pdf`;

export function descargarPdf(r: Reporte, opciones: { material?: string; duena?: string } = {}) {
  crearPdf(r, opciones).save(nombreArchivoPdf(r));
}

/** Abre el PDF en otra pestaña y lanza el cuadro de impresión. */
export function imprimirPdf(r: Reporte, opciones: { material?: string; duena?: string } = {}) {
  const doc = crearPdf(r, opciones);
  doc.autoPrint();
  window.open(String(doc.output('bloburl')), '_blank');
}
