"use client";
import Link from "next/link";
import { useMemo } from "react";
import { ErrorCarga } from "@/components/Estados";
import { Icono } from "@/components/Icono";
import { Cuadricula } from "@/components/Tarjeta";
import { useTienda } from "@/lib/tienda";

export default function Favoritos() {
  const { productos, favoritos, producto, agregar, carrito, errorCarga, usuario } = useTienda();
  const lista = useMemo(
    () => (productos ? favoritos.map((c) => producto(c)).filter((p) => p !== undefined) : null),
    [productos, favoritos, producto],
  );
  const disponibles = (lista ?? []).filter((p) => p.stock > (carrito.find((l) => l.codigo === p.codigo)?.cantidad ?? 0));

  return (
    <div className="contenedor">
      <div className="seccion-cabeza" style={{ marginTop: 32 }}>
        <div>
          <h1>Favoritos</h1>
          <p className="subtitulo">
            {lista ? (lista.length === 1 ? "1 pieza guardada" : `${lista.length} piezas guardadas`) : "…"}
            {!usuario && lista && lista.length > 0 ? " en este navegador · Entra para tenerlas en todos tus equipos" : ""}
          </p>
        </div>
        {disponibles.length > 0 && (
          <button type="button" className="btn" onClick={() => disponibles.forEach((p) => agregar(p.codigo))}>
            <Icono nombre="bolsa" tam={17} /> Agregar las disponibles al carrito
          </button>
        )}
      </div>
      {errorCarga ? (
        <ErrorCarga />
      ) : lista && lista.length === 0 ? (
        <div className="sin-resultados">
          <Icono nombre="corazon" tam={34} />
          <strong style={{ marginTop: 10 }}>Todavía no guardaste piezas</strong>
          Las que marques con el corazón aparecen aquí para que las encuentres rápido.
          <div>
            <Link href="/tienda" className="btn">
              Ir a la tienda
            </Link>
          </div>
        </div>
      ) : (
        <Cuadricula productos={lista} cuantos={4} />
      )}
    </div>
  );
}
