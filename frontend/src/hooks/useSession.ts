import { useCallback } from 'react';
import type { Participant } from '../api/types';
import { useLocalStorage } from './useLocalStorage';

/** Participantes registrados en este dispositivo (sólo su id y datos de presentación). */
export interface DeviceProfile {
  id: string;
  name: string;
  email?: string | null;
  avatarColor: string;
}

export function useSession() {
  const [profiles, setProfiles] = useLocalStorage<DeviceProfile[]>('adviento.profiles', []);
  const [activeId, setActiveId] = useLocalStorage<string | null>('adviento.activeId', null);

  const signIn = useCallback(
    (p: Participant) => {
      setProfiles((prev) => [
        ...prev.filter((x) => x.id !== p.id),
        { id: p.id, name: p.name, email: p.email, avatarColor: p.avatarColor },
      ]);
      setActiveId(p.id);
    },
    [setProfiles, setActiveId],
  );

  const signOut = useCallback(() => setActiveId(null), [setActiveId]);

  const forget = useCallback(
    (id: string) => {
      setProfiles((prev) => prev.filter((x) => x.id !== id));
      setActiveId((prev) => (prev === id ? null : prev));
    },
    [setProfiles, setActiveId],
  );

  return { profiles, activeId, signIn, signOut, switchTo: setActiveId, forget };
}
