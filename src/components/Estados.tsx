"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useTienda } from "@/lib/tienda";
import { Foto } from "./Foto";
import { Icono } from "./Icono";
import { Cuadricula } from "./Tarjeta";

export function ErrorCarga() {
  const { recargar } = useTienda();
  return (
    <div className="error-carga">
      <strong>No pudimos cargar la tienda.</strong>
      <p className="tenue">Revisa tu conexión a internet.</p>
      <button type="button" className="btn" onClick={recargar}>
        Intentar otra vez
      </button>
    </div>
  );
}

/** Página no encontrada: la usan las direcciones que no existen y las piezas que ya no están. */
export function NoEncontrada() {
  const { productos } = useTienda();
  const sugeridas = useMemo(() => (productos ? productos.filter((p) => p.stock > 0).slice(0, 4) : null), [productos]);
  const conFoto = productos?.find((p) => p.foto);
  return (
    <div className="contenedor no-encontrada">
      <span className="etiqueta-oro">PÁGINA NO ENCONTRADA</span>
      <div className="numero-404" aria-hidden>
        <span>4</span>
        {conFoto ? <Foto producto={conFoto} /> : <div className="foto sin-foto"><span className="marca">N</span></div>}
        <span>4</span>
      </div>
      <h1>Esta pieza se nos perdió</h1>
      <p>Puede que el enlace esté mal escrito o que la pieza ya no esté disponible. Tu carrito y tus favoritos siguen guardados.</p>
      <div className="portada-botones">
        <Link href="/tienda" className="btn">
          Ir al catálogo
        </Link>
        <Link href="/" className="btn claro">
          Volver al inicio
        </Link>
      </div>
      {sugeridas && sugeridas.length > 0 && (
        <section className="seccion">
          <div className="seccion-cabeza">
            <h2>Quizás buscabas</h2>
            <Link href="/tienda" className="pildora-enlace">
              Ver todo el catálogo <Icono nombre="der" tam={15} />
            </Link>
          </div>
          <Cuadricula productos={sugeridas} />
        </section>
      )}
    </div>
  );
}
