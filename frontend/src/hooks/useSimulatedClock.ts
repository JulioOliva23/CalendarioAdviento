import { useEffect } from 'react';
import { setSimulatedNow } from '../api/client';
import { useLocalStorage } from './useLocalStorage';

/**
 * Fecha simulada (ISO) por participante, guardada en el navegador.
 * - `allowed === null`: aún no se sabe si el participante puede simular; se envía la fecha guardada
 *   (el servidor la ignora si no tiene permiso).
 * - `allowed === false`: se borra su fecha guardada y se usa la fecha real.
 */
export function useSimulatedClock(participantId: string | null, allowed: boolean | null) {
  const [byUser, setByUser] = useLocalStorage<Record<string, string>>('adviento.simulatedByUser', {});
  const stored = participantId ? (byUser[participantId] ?? null) : null;
  const simulated = allowed === false ? null : stored;

  setSimulatedNow(simulated); // sincrónico: la primera petición ya lleva la cabecera
  useEffect(() => setSimulatedNow(simulated), [simulated]);

  // Sin permiso: limpia la fecha simulada de ese participante.
  useEffect(() => {
    if (allowed === false && participantId && stored !== null) {
      setByUser(({ [participantId]: _removed, ...rest }) => rest);
    }
  }, [allowed, participantId, stored, setByUser]);

  // Formato anterior (una sola fecha para todo el navegador): ya no se usa.
  useEffect(() => localStorage.removeItem('adviento.simulatedNow'), []);

  const setSimulated = (iso: string | null) => {
    if (!participantId) return;
    setByUser(({ [participantId]: _old, ...rest }) => (iso ? { ...rest, [participantId]: iso } : rest));
  };

  return { simulated, setSimulated };
}
