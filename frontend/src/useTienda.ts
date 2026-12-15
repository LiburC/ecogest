import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import type { Tienda } from './api';

export const EVENTO_TIENDA = 'tienda-actualizada';

export function useTienda() {
  const [tienda, setTienda] = useState<Tienda | null>(null);

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get<Tienda>('/tienda');
      setTienda(data);
    } catch {
      /* si falla, se conserva el último dato */
    }
  }, []);

  useEffect(() => {
    void cargar();
    const intervalo = setInterval(() => void cargar(), 30000);
    window.addEventListener(EVENTO_TIENDA, cargar);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener(EVENTO_TIENDA, cargar);
    };
  }, [cargar]);

  return { tienda };
}