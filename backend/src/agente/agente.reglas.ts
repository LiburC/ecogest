import { AgenteHerramientas, normalizar, type Periodo } from './agente.herramientas.js';
import { Rol } from '../auth/usuario.entity.js';

const bs = (n: number) => `Bs ${n.toFixed(2)}`;

const AYUDA =
  'Puedo ayudarte con:\n' +
  '• Precios: "¿Cuánto pagan por el cartón?" o "lista de precios"\n' +
  '• Cálculo: "¿Cuánto me pagan por 12 kg de aluminio?"\n' +
  '• La tienda: "¿Está abierta?" o "teléfono de contacto"';
const AYUDA_ADMIN = `${AYUDA}\n• Negocio: "¿Cuánto gané este mes?" o "resumen de ventas de hoy"`;

/** Palabras del nombre de un material que sirven para reconocerlo en una frase ("botellas" ~ "botella"). */
function raices(nombre: string): string[] {
  return normalizar(nombre)
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length >= 4)
    .map((p) => p.replace(/(es|s)$/, ''));
}

/**
 * Modo sin inteligencia artificial externa: reconoce la intención de la frase con reglas
 * y usa las mismas herramientas que usaría el modelo. Así el agente funciona siempre,
 * incluso sin clave de API ni internet.
 */
export async function responderPorReglas(
  mensaje: string,
  rol: Rol,
  h: AgenteHerramientas,
): Promise<string> {
  const t = normalizar(mensaje);
  const esAdmin = rol === Rol.ADMIN;

  if (/\b(hola|buenas|buenos dias|buenas tardes|ayuda|que puedes|que sabes)\b/.test(t) && t.length < 40) {
    return `¡Hola! Soy el asistente de EcoGest.\n${esAdmin ? AYUDA_ADMIN : AYUDA}`;
  }

  // Negocio (solo administrador)
  if (/\b(gane|ganancia|ganancias|vendi|ventas|ingresos?|resumen|balance|rentable)\b/.test(t)) {
    if (!esAdmin) return 'Los datos de ventas y ganancias solo los puede consultar la administradora de la tienda.';
    const periodo: Periodo = /\bhoy\b/.test(t) ? 'hoy' : /semana/.test(t) ? 'semana' : /\b(todo|total|siempre)\b/.test(t) ? 'todo' : 'mes';
    const r = (await h.resumenVentas(periodo)) as Awaited<ReturnType<AgenteHerramientas['resumenVentas']>>;
    const nombre = { hoy: 'hoy', semana: 'los últimos 7 días', mes: 'los últimos 30 días', todo: 'todo el tiempo' }[periodo];
    if (r.ventas === 0) return `No hay ventas registradas en ${nombre}.`;
    const top = r.topMateriales.map((m) => `${m.material} (${bs(m.ganancia)})`).join(', ');
    return (
      `Resumen de ${nombre}: ${r.ventas} venta(s), ingresos ${bs(r.ingreso)}, costos ${bs(r.costo)} ` +
      `y ganancia ${bs(r.ganancia)} (${r.porcentajeGanancia.toFixed(1)} % sobre lo invertido).` +
      (top ? ` Lo que más ganancia deja: ${top}.` : '')
    );
  }

  // Estado y contacto de la tienda
  if (/\b(abiert[oa]|cerrad[oa]|abre|abren|abrir|atiend\w*|horario|telefono|contacto|duena|whatsapp|llamar)\b/.test(t)) {
    const s = await h.estadoTienda();
    const estado = s.abierta
      ? 'La tienda está abierta ahora.'
      : `La tienda está cerrada por el momento${s.proximaApertura ? `; vuelve a abrir: ${s.proximaApertura}` : ''}.`;
    return `${estado} Contacto: ${s.duena}, teléfono ${s.telefono}.`;
  }

  // ¿Se menciona algún material?
  const lista = (await h.consultarPrecios('')) as { materiales: { material: string; precio: number; unidad: string }[] };
  const mencionado = lista.materiales.find((m) => {
    const n = normalizar(m.material);
    return t.includes(n) || raices(m.material).some((r) => t.includes(r));
  });
  const numero = t.match(/(\d+(?:[.,]\d+)?)/);

  if (mencionado && numero) {
    const r = (await h.simularPago(mencionado.material, Number(numero[1].replace(',', '.')))) as
      | { error: string }
      | { material: string; unidad: string; precioUnitario: number; cantidad: number; total: number };
    if ('error' in r) return r.error;
    return `Por ${r.cantidad} ${r.unidad} de ${r.material.toLowerCase()} se paga ${bs(r.total)} (a ${bs(r.precioUnitario)} por ${r.unidad}).`;
  }

  if (mencionado) {
    return `${mencionado.material}: ${bs(mencionado.precio)} por ${mencionado.unidad}. Dime cuántos ${mencionado.unidad} tienes y te calculo el total.`;
  }

  if (/\b(precios?|cuanto|pagan|pagais|compran|materiales|lista|cotiza\w*|valen?)\b/.test(t)) {
    if (lista.materiales.length === 0) return 'Por ahora no hay materiales con precio registrado.';
    return 'Precios vigentes:\n' + lista.materiales.map((m) => `• ${m.material}: ${bs(m.precio)} por ${m.unidad}`).join('\n');
  }

  return `No estoy seguro de entender.\n${esAdmin ? AYUDA_ADMIN : AYUDA}`;
}
