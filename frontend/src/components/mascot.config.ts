/**
 * Reemplaza la mascota por tus propios archivos: coloca una imagen, GIF o SVG en
 * `frontend/public/mascot/` y escribe aquí su ruta (p. ej. '/mascot/idle.gif').
 * Con `null` se usa la mascota SVG incluida.
 */
export const MASCOT_ASSETS: Record<MascotState, string | null> = {
  idle: null,
  celebrating: null,
  warning: null,
};

export type MascotState = 'idle' | 'celebrating' | 'warning';
