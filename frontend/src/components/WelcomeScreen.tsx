import { motion } from 'framer-motion';
import { useState } from 'react';
import { api } from '../api/client';
import type { Participant } from '../api/types';
import type { DeviceProfile } from '../hooks/useSession';
import { AVATAR_COLORS } from '../lib/format';
import { Avatar } from './Avatar';
import { Mascot } from './Mascot';
import { Snowfall } from './Snowfall';
import { Title } from './Title';

interface Props {
  profiles: DeviceProfile[];
  onSignedIn: (p: Participant) => void;
  onPick: (id: string) => void;
  onForget: (id: string) => void;
}

export function WelcomeScreen({ profiles, onSignedIn, onPick, onForget }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('Escribe tu nombre o apodo');
    setLoading(true);
    setError(null);
    try {
      const p = await api.createParticipant({ name: name.trim(), email: email.trim() || undefined, avatarColor: color });
      onSignedIn(p);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="snow-bg relative min-h-screen overflow-hidden px-4 py-10">
      <Snowfall />
      <div className="relative mx-auto max-w-md">
        <Title />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 rounded-3xl bg-white/90 p-6 shadow-xl shadow-plum-900/10 ring-1 ring-lilac-200"
        >
          <div className="flex items-center gap-3">
            <Mascot state="idle" size={56} />
            <p className="text-sm font-semibold text-plum-800">
              ¡Bienvenido! Registra a cada participante para guardar sus retos, rachas y luces.
            </p>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block">
              <span className="text-sm font-extrabold text-plum-800">Nombre o apodo</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                className="mt-1 w-full rounded-xl border-2 border-lilac-300 bg-lilac-100/50 px-3 py-2 font-semibold outline-none focus:border-plum-600"
                placeholder="Ej. Ana"
                autoFocus
              />
            </label>
            <label className="block">
              <span className="text-sm font-extrabold text-plum-800">
                Correo <span className="font-semibold text-plum-600">(opcional)</span>
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-lilac-300 bg-lilac-100/50 px-3 py-2 font-semibold outline-none focus:border-plum-600"
                placeholder="tu@correo.com"
              />
            </label>
            <fieldset>
              <legend className="text-sm font-extrabold text-plum-800">Color de avatar</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setColor(c)}
                    aria-label={`Color ${c}`}
                    aria-pressed={c === color}
                    className={`h-9 w-9 rounded-full ring-offset-2 transition ${c === color ? 'scale-110 ring-4 ring-plum-800' : 'ring-2 ring-white'}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </fieldset>
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</p>}
            <button
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-plum-800 to-magenta py-3 font-display text-lg text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? 'Creando…' : 'Comenzar el Adviento'}
            </button>
          </form>

          {profiles.length > 0 && (
            <div className="mt-6 border-t border-lilac-200 pt-4">
              <p className="text-sm font-extrabold text-plum-800">Participantes en este dispositivo</p>
              <ul className="mt-2 space-y-2">
                {profiles.map((p) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <button
                      onClick={() => onPick(p.id)}
                      className="flex flex-1 items-center gap-3 rounded-xl bg-lilac-100 px-3 py-2 text-left font-bold text-plum-900 hover:bg-lilac-200"
                    >
                      <Avatar name={p.name} color={p.avatarColor} size={32} />
                      {p.name}
                    </button>
                    <button
                      onClick={() => onForget(p.id)}
                      className="rounded-lg px-2 py-1 text-xs font-bold text-plum-600 hover:bg-lilac-100"
                      title="Quitar de este dispositivo"
                    >
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
