"use client";
import Link from "next/link";
import { enBs, fmtBs, fmtUsd, nombreCategoria, nombrePieza, textoStock, type Producto } from "@/lib/formato";
import { useTienda } from "@/lib/tienda";
import { Foto } from "./Foto";
import { Icono } from "./Icono";

export function Tarjeta({ producto: p, indice = 0 }: { producto: Producto; indice?: number }) {
  const { tasa, agregar, esFavorito, alternarFavorito } = useTienda();
  const fav = esFavorito(p.codigo);
  const agotado = p.stock <= 0;
  const nombre = nombrePieza(p);
  return (
    <article className={`tarjeta ${agotado ? "agotada" : ""}`} style={{ "--i": indice % 12 } as React.CSSProperties}>
      <Link href={`/producto/${encodeURIComponent(p.codigo)}`} className="tarjeta-foto" aria-label={nombre}>
        <Foto producto={p} />
        <span className={`pastilla-stock ${agotado ? "agotado" : p.stock === 1 ? "ultima" : ""}`}>{textoStock(p.stock)}</span>
      </Link>
      <button
        type="button"
        className={`btn-fav ${fav ? "activo" : ""}`}
        onClick={() => alternarFavorito(p.codigo)}
        aria-pressed={fav}
        aria-label={fav ? `Quitar ${nombre} de favoritos` : `Guardar ${nombre} en favoritos`}
        title={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
      >
        <Icono nombre="corazon" tam={17} lleno={fav} />
      </button>
      <div className="tarjeta-cuerpo">
        <Link href={`/producto/${encodeURIComponent(p.codigo)}`} className="tarjeta-nombre">
          {nombre}
        </Link>
        <span className="tarjeta-cat">{nombreCategoria(p.categoria)}</span>
        <div className="tarjeta-pie">
          <div className="precio">
            <strong>{tasa ? fmtBs(enBs(p.precio, tasa)) : "…"}</strong>
            <span>{fmtUsd(p.precio)}</span>
          </div>
          <button
            type="button"
            className="btn-agregar"
            disabled={agotado}
            onClick={() => agregar(p.codigo)}
            aria-label={agotado ? `${nombre} está agotado` : `Agregar ${nombre} al carrito`}
            title={agotado ? "Agotado" : "Agregar al carrito"}
          >
            <Icono nombre="mas" tam={18} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function TarjetaFantasma({ indice = 0 }: { indice?: number }) {
  return (
    <div className="tarjeta fantasma" style={{ "--i": indice } as React.CSSProperties} aria-hidden>
      <div className="tarjeta-foto" />
      <div className="tarjeta-cuerpo">
        <span className="linea-fantasma" style={{ width: "70%" }} />
        <span className="linea-fantasma" style={{ width: "40%" }} />
        <span className="linea-fantasma" style={{ width: "55%", height: 18 }} />
      </div>
    </div>
  );
}

export function Cuadricula({ productos, cargando, cuantos = 8, className = "" }: { productos: Producto[] | null; cargando?: boolean; cuantos?: number; className?: string }) {
  if (!productos || cargando) {
    return (
      <div className={`cuadricula ${className}`}>
        {Array.from({ length: cuantos }, (_, i) => (
          <TarjetaFantasma key={i} indice={i} />
        ))}
      </div>
    );
  }
  return (
    <div className={`cuadricula ${className}`}>
      {productos.map((p, i) => (
        <Tarjeta key={p.codigo} producto={p} indice={i} />
      ))}
    </div>
  );
}
