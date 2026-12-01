import { useState } from 'react';

/** `icon` del backend: ruta de imagen (/days/1.png, https://…) o, en datos antiguos, un emoji. */
export function isImageIcon(icon: string | null | undefined): icon is string {
  return !!icon && (icon.startsWith('/') || /^https?:\/\//.test(icon) || /\.(png|jpe?g|webp|gif|svg)$/i.test(icon));
}

interface Props {
  icon: string | null | undefined;
  day: number;
  /** Clases del contenedor (tamaño). La imagen se centra con object-contain. */
  className?: string;
  imgClassName?: string;
  /** Emoji que se muestra si la imagen falta o falla. */
  fallback?: string;
  eager?: boolean;
}

export function DayImage({ icon, day, className = '', imgClassName = '', fallback = '🎁', eager }: Props) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const showImage = isImageIcon(icon) && state !== 'error';

  return (
    <span className={`relative flex items-center justify-center ${className}`} aria-hidden>
      {showImage && state === 'loading' && (
        <span className="absolute inset-[18%] animate-pulse rounded-full bg-white/35" />
      )}
      {showImage ? (
        <img
          src={icon}
          alt=""
          draggable={false}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={`h-full w-full select-none object-contain transition-opacity duration-300 ${state === 'ok' ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
          data-day={day}
        />
      ) : (
        <span className="leading-none">{isImageIcon(icon) ? fallback : icon || fallback}</span>
      )}
    </span>
  );
}
