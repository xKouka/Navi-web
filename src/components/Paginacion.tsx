"use client";
import { Icono } from "./Icono";

/** Páginas 1 … 4 5 6 … 12 con flechas. */
export function Paginacion({
  pagina,
  paginas,
  total,
  porPagina,
  alCambiar,
}: {
  pagina: number;
  paginas: number;
  total: number;
  porPagina: number;
  alCambiar: (n: number) => void;
}) {
  if (total === 0) return null;
  const desde = (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);
  const numeros: (number | "…")[] = [];
  for (let n = 1; n <= paginas; n++) {
    if (n === 1 || n === paginas || Math.abs(n - pagina) <= 1) numeros.push(n);
    else if (numeros[numeros.length - 1] !== "…") numeros.push("…");
  }
  return (
    <nav className="paginacion" aria-label="Páginas">
      {paginas > 1 && (
        <>
          <button type="button" onClick={() => alCambiar(pagina - 1)} disabled={pagina <= 1} aria-label="Página anterior" title="Anterior">
            <Icono nombre="izq" tam={16} />
          </button>
          {numeros.map((n, i) =>
            n === "…" ? (
              <span key={`e${i}`} className="tenue" aria-hidden>
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                className={n === pagina ? "activa" : ""}
                onClick={() => alCambiar(n)}
                aria-current={n === pagina ? "page" : undefined}
                aria-label={`Página ${n}`}
              >
                {n}
              </button>
            ),
          )}
          <button type="button" onClick={() => alCambiar(pagina + 1)} disabled={pagina >= paginas} aria-label="Página siguiente" title="Siguiente">
            <Icono nombre="der" tam={16} />
          </button>
        </>
      )}
      <span className="pag-texto">
        Mostrando {desde}–{hasta} de {total} {total === 1 ? "pieza" : "piezas"}
      </span>
    </nav>
  );
}
