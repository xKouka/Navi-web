"use client";
import { useState } from "react";
import { fotoUrl, nombrePieza, type Producto } from "@/lib/formato";

/** Foto de la pieza con aparición suave; si todavía no tiene foto, un fondo con la marca. */
export function Foto({ producto, className = "", grande = false }: { producto: Producto; className?: string; grande?: boolean }) {
  const src = fotoUrl(producto.foto);
  const [cargada, setCargada] = useState(false);
  const [fallo, setFallo] = useState(false);
  if (!src || fallo) {
    return (
      <div className={`foto sin-foto ${className}`}>
        <span className="marca">Navi</span>
        {grande && <span className="sin-foto-texto">Foto en camino</span>}
      </div>
    );
  }
  return (
    <div className={`foto ${cargada ? "cargada" : ""} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- fotos de Navi Caja y de Supabase, ya optimizadas */}
      <img
        src={src}
        alt={nombrePieza(producto)}
        loading={grande ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setCargada(true)}
        onError={() => setFallo(true)}
      />
    </div>
  );
}
