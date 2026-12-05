import { Fragment } from 'react';

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;
/** Signos que suelen cerrar una frase y no forman parte del enlace. */
const TRAILING = /[.,;:!?)»”]+$/;

/**
 * Muestra un texto convirtiendo las URL (https://…) en enlaces que se abren en otra pestaña.
 * El resto del texto se renderiza tal cual (React lo escapa).
 */
export function LinkifiedText({ text, linkClassName = '' }: { text: string; linkClassName?: string }) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
        const trailing = part.match(TRAILING)?.[0] ?? '';
        const url = trailing ? part.slice(0, -trailing.length) : part;
        return (
          <Fragment key={i}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={`break-all font-extrabold text-magenta underline decoration-gold decoration-2 underline-offset-2 hover:text-plum-700 ${linkClassName}`}
            >
              {url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
              <span aria-hidden> ↗</span>
            </a>
            {trailing}
          </Fragment>
        );
      })}
    </>
  );
}
