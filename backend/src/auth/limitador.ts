/**
 * Limita cuántas veces puede hacerse algo en una ventana de tiempo (por IP, por ejemplo).
 * Vive en la memoria del servidor: es una defensa básica contra abuso, no un sistema distribuido.
 */
export class LimitadorVentana {
  private readonly registros = new Map<string, number[]>();

  constructor(
    private readonly maximo: number,
    private readonly ventanaMs: number,
  ) {}

  /** true si todavía puede intentarlo (y lo cuenta); false si ya superó el límite. */
  permitir(clave: string, ahora = Date.now()): boolean {
    const recientes = (this.registros.get(clave) ?? []).filter((t) => ahora - t < this.ventanaMs);
    if (recientes.length >= this.maximo) {
      this.registros.set(clave, recientes);
      return false;
    }
    recientes.push(ahora);
    this.registros.set(clave, recientes);
    if (this.registros.size > 5000) this.limpiar(ahora);
    return true;
  }

  private limpiar(ahora: number) {
    for (const [k, v] of this.registros) {
      if (v.every((t) => ahora - t >= this.ventanaMs)) this.registros.delete(k);
    }
  }
}
