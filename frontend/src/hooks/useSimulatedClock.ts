import { useEffect } from 'react';
import { setSimulatedNow } from '../api/client';
import { useLocalStorage } from './useLocalStorage';

/** Fecha simulada (ISO) o null para usar la fecha real. Se persiste en el navegador. */
export function useSimulatedClock() {
  const [simulated, setSimulated] = useLocalStorage<string | null>('adviento.simulatedNow', null);
  setSimulatedNow(simulated); // sincrónico: la primera petición ya lleva la cabecera
  useEffect(() => setSimulatedNow(simulated), [simulated]);
  return { simulated, setSimulated };
}
