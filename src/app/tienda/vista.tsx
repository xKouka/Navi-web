"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ErrorCarga } from "@/components/Estados";
import { Icono } from "@/components/Icono";
import { Paginacion } from "@/components/Paginacion";
import { Cuadricula } from "@/components/Tarjeta";
import { enBs, esNuevo, nombreCategoria, nombrePieza, porNuevos, type Producto } from "@/lib/formato";
import { useTienda } from "@/lib/tienda";

const POR_PAGINA = 12;
const ORDENES = { nuevos: "Más nuevos", menor: "Precio: menor a mayor", mayor: "Precio: mayor a menor", nombre: "Nombre (A–Z)" } as const;
type Orden = keyof typeof ORDENES;

interface Filtros {
  q: string;
  cats: string[];
  orden: Orden;
  stock: boolean;
  nuevos: boolean;
  min: string;
  max: string;
  pagina: number;
}

function leerFiltros(sp: URLSearchParams): Filtros {
  const orden = sp.get("orden") as Orden;
  return {
    q: sp.get("q") ?? "",
    cats: (sp.get("cat") ?? "").split(",").filter(Boolean),
    orden: orden in ORDENES ? orden : "nuevos",
    stock: sp.get("stock") === "1",
    nuevos: sp.get("nuevos") === "1",
    min: sp.get("min") ?? "",
    max: sp.get("max") ?? "",
    pagina: Math.max(1, Number(sp.get("p")) || 1),
  };
}

function aUrl(f: Filtros): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.cats.length) sp.set("cat", f.cats.join(","));
  if (f.orden !== "nuevos") sp.set("orden", f.orden);
  if (f.stock) sp.set("stock", "1");
  if (f.nuevos) sp.set("nuevos", "1");
  if (f.min) sp.set("min", f.min);
  if (f.max) sp.set("max", f.max);
  if (f.pagina > 1) sp.set("p", String(f.pagina));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

const sinAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function VistaTienda() {
  const { productos, tasa, errorCarga } = useTienda();
  const sp = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();
  const f = useMemo(() => leerFiltros(new URLSearchParams(sp.toString())), [sp]);
  const [hoja, setHoja] = useState(false);

  const cambiar = (cambio: Partial<Filtros>, mantenerPagina = false) => {
    const nuevo = { ...f, ...cambio, pagina: mantenerPagina ? cambio.pagina ?? f.pagina : 1 };
    router.replace(`${ruta}${aUrl(nuevo)}`, { scroll: false });
  };
  const limpiar = () => router.replace(`${ruta}${f.q ? `?q=${encodeURIComponent(f.q)}` : ""}`, { scroll: false });

  const categorias = useMemo(() => {
    const m = new Map<string, number>();
    (productos ?? []).forEach((p) => m.set(p.categoria, (m.get(p.categoria) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [productos]);

  const filtrados = useMemo(() => {
    if (!productos) return null;
    const q = sinAcentos(f.q.trim());
    const min = Number(f.min.replace(/\./g, "").replace(",", ".")) || 0;
    const max = Number(f.max.replace(/\./g, "").replace(",", ".")) || Infinity;
    const lista = productos.filter((p) => {
      if (q && !sinAcentos(`${nombrePieza(p)} ${nombreCategoria(p.categoria)} ${p.color ?? ""} ${p.material ?? ""}`).includes(q)) return false;
      if (f.cats.length && !f.cats.includes(p.categoria)) return false;
      if (f.stock && p.stock <= 0) return false;
      if (f.nuevos && !esNuevo(p)) return false;
      const bs = enBs(p.precio, tasa);
      return bs >= min && bs <= max;
    });
    const orden: Record<Orden, (a: Producto, b: Producto) => number> = {
      nuevos: (a, b) => Number(b.stock > 0) - Number(a.stock > 0) || porNuevos(a, b),
      menor: (a, b) => a.precio - b.precio,
      mayor: (a, b) => b.precio - a.precio,
      nombre: (a, b) => nombrePieza(a).localeCompare(nombrePieza(b), "es"),
    };
    return lista.sort(orden[f.orden]);
  }, [productos, f, tasa]);

  const total = filtrados?.length ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const pagina = Math.min(f.pagina, paginas);
  const visibles = filtrados?.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA) ?? null;
  const hayFiltros = f.cats.length > 0 || f.stock || f.nuevos || !!f.min || !!f.max;
  const cuantosFiltros = f.cats.length + Number(f.stock) + Number(f.nuevos) + Number(!!f.min || !!f.max);

  useEffect(() => {
    if (!hoja) return;
    document.body.classList.add("sin-scroll");
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && setHoja(false);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.body.classList.remove("sin-scroll");
      document.removeEventListener("keydown", alTeclear);
    };
  }, [hoja]);

  const irAPagina = (n: number) => {
    cambiar({ pagina: n }, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const panel = (
    <PanelFiltros key={`${f.min}|${f.max}`} f={f} categorias={categorias} cambiar={cambiar} limpiar={limpiar} hayFiltros={hayFiltros} />
  );

  return (
    <div className="contenedor">
      <nav className="migas" aria-label="Ruta">
        <Link href="/">Inicio</Link> <Icono nombre="der" tam={12} /> <strong>Catálogo</strong>
      </nav>
      <div className="tienda">
        {panel}
        <section>
          <div className="seccion-cabeza" style={{ marginBottom: 10 }}>
            <div>
              <h1>{f.q ? `Resultados para «${f.q}»` : f.cats.length === 1 ? nombreCategoria(f.cats[0]) : "Catálogo"}</h1>
              <p className="subtitulo">
                {productos ? `${total === 1 ? "1 pieza" : `${total} piezas`} · ` : ""}Precios en bolívares a la tasa BCV de hoy
              </p>
            </div>
          </div>
          <div className="tienda-barra">
            <div className="filtros-movil">
              <button type="button" className="btn claro chico" onClick={() => setHoja(true)}>
                <Icono nombre="filtro" tam={16} /> Filtros{cuantosFiltros > 0 ? ` (${cuantosFiltros})` : ""}
              </button>
            </div>
            {f.q && (
              <button type="button" className="chip activo" onClick={() => cambiar({ q: "" })} title="Quitar la búsqueda">
                «{f.q}» <Icono nombre="cerrar" tam={12} />
              </button>
            )}
            <label className="ordenar" style={{ marginLeft: "auto" }}>
              <span>Ordenar:</span>
              <span className="selector">
                <select value={f.orden} onChange={(e) => cambiar({ orden: e.target.value as Orden })}>
                  {Object.entries(ORDENES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <Icono nombre="abajo" tam={15} />
              </span>
            </label>
          </div>

          {errorCarga ? (
            <ErrorCarga />
          ) : visibles && visibles.length === 0 ? (
            <div className="sin-resultados">
              <strong>No encontramos piezas con esos filtros</strong>
              Prueba con otra búsqueda o quita algún filtro.
              <div>
                <button type="button" className="btn claro" onClick={() => router.replace(ruta, { scroll: false })}>
                  Ver todas las piezas
                </button>
              </div>
            </div>
          ) : (
            <>
              <Cuadricula key={`${aUrl({ ...f, pagina })}`} productos={visibles} cuantos={9} className="tres" />
              {productos && (
                <Paginacion pagina={pagina} paginas={paginas} total={total} porPagina={POR_PAGINA} alCambiar={irAPagina} />
              )}
            </>
          )}
        </section>
      </div>

      {createPortal(
      <div className={`hoja ${hoja ? "abierta" : ""}`} aria-hidden={!hoja} inert={!hoja}>
        <div className="capa-fondo" onClick={() => setHoja(false)} />
        <div className="hoja-cuerpo" role="dialog" aria-modal="true" aria-label="Filtros">
          <div className="hoja-asa" />
          <div className="seccion-cabeza" style={{ marginBottom: 12 }}>
            <h2>Filtros</h2>
            <button type="button" className="icono-btn" onClick={() => setHoja(false)} aria-label="Cerrar filtros">
              <Icono nombre="cerrar" />
            </button>
          </div>
          {panel}
          <div className="hoja-pie">
            <button type="button" className="btn" onClick={() => setHoja(false)}>
              Ver {total === 1 ? "1 pieza" : `${total} piezas`}
            </button>
          </div>
        </div>
      </div>,
      document.body,
      )}
    </div>
  );
}

function PanelFiltros({
  f,
  categorias,
  cambiar,
  limpiar,
  hayFiltros,
}: {
  f: Filtros;
  categorias: [string, number][];
  cambiar: (c: Partial<Filtros>) => void;
  limpiar: () => void;
  hayFiltros: boolean;
}) {
  const [min, setMin] = useState(f.min);
  const [max, setMax] = useState(f.max);
  const aplicarPrecio = () => (min !== f.min || max !== f.max) && cambiar({ min: min.trim(), max: max.trim() });
  const alternarCat = (c: string) => cambiar({ cats: f.cats.includes(c) ? f.cats.filter((x) => x !== c) : [...f.cats, c] });

  return (
    <aside className="filtros" aria-label="Filtros">
      <div className="filtro">
        <h3>Categoría</h3>
        <button type="button" className={`opcion ${f.cats.length === 0 ? "activa" : ""}`} onClick={() => cambiar({ cats: [] })}>
          <span className="caja">{f.cats.length === 0 && <Icono nombre="check" tam={12} />}</span>
          Todo
          <span className="cuenta">{categorias.reduce((s, [, n]) => s + n, 0)}</span>
        </button>
        {categorias.map(([c, n]) => {
          const activa = f.cats.includes(c);
          return (
            <button key={c} type="button" className={`opcion ${activa ? "activa" : ""}`} onClick={() => alternarCat(c)} aria-pressed={activa}>
              <span className="caja">{activa && <Icono nombre="check" tam={12} />}</span>
              {nombreCategoria(c)}
              <span className="cuenta">{n}</span>
            </button>
          );
        })}
      </div>
      <div className="filtro">
        <h3>Precio en Bs</h3>
        <form
          className="rango"
          onSubmit={(e) => {
            e.preventDefault();
            aplicarPrecio();
          }}
        >
          <input inputMode="numeric" placeholder="Desde" value={min} onChange={(e) => setMin(e.target.value)} onBlur={aplicarPrecio} aria-label="Precio desde, en bolívares" />
          <span className="tenue">–</span>
          <input inputMode="numeric" placeholder="Hasta" value={max} onChange={(e) => setMax(e.target.value)} onBlur={aplicarPrecio} aria-label="Precio hasta, en bolívares" />
          <button type="submit" hidden />
        </form>
      </div>
      <div className="filtro">
        <h3>Disponibilidad</h3>
        <button type="button" className={`opcion ${f.stock ? "activa" : ""}`} onClick={() => cambiar({ stock: !f.stock })} aria-pressed={f.stock}>
          <span className="caja">{f.stock && <Icono nombre="check" tam={12} />}</span>
          Solo con stock
        </button>
        <button type="button" className={`opcion ${f.nuevos ? "activa" : ""}`} onClick={() => cambiar({ nuevos: !f.nuevos })} aria-pressed={f.nuevos}>
          <span className="caja">{f.nuevos && <Icono nombre="check" tam={12} />}</span>
          Nuevos esta semana
        </button>
      </div>
      {hayFiltros && (
        <button
          type="button"
          className="btn claro chico"
          onClick={() => {
            setMin("");
            setMax("");
            limpiar();
          }}
        >
          Limpiar filtros
        </button>
      )}
    </aside>
  );
}
