"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ErrorCarga } from "@/components/Estados";
import { Foto } from "@/components/Foto";
import { Icono } from "@/components/Icono";
import { Cuadricula } from "@/components/Tarjeta";
import { nombreCategoria, porNuevos } from "@/lib/formato";
import { useTienda } from "@/lib/tienda";

export default function Inicio() {
  const { productos, errorCarga } = useTienda();
  const [cat, setCat] = useState<string | null>(null);

  // Categorías con más piezas primero; las cinco más grandes van como filtro rápido.
  const categorias = useMemo(() => {
    const cuenta = new Map<string, number>();
    (productos ?? []).forEach((p) => cuenta.set(p.categoria, (cuenta.get(p.categoria) ?? 0) + 1));
    return [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c]) => c);
  }, [productos]);

  // Lo más nuevo: primero lo que tiene stock, después lo agotado.
  const nuevos = useMemo(() => {
    if (!productos) return null;
    return productos
      .filter((p) => !cat || p.categoria === cat)
      .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || porNuevos(a, b))
      .slice(0, 8);
  }, [productos, cat]);

  const conFoto = useMemo(() => {
    const lista = (productos ?? []).filter((p) => p.foto && p.stock > 0);
    return (lista.length >= 3 ? lista : (productos ?? []).filter((p) => p.foto)).slice(0, 3);
  }, [productos]);

  return (
    <div className="contenedor">
      <section className="portada">
        <div>
          <span className="etiqueta-oro">NUEVA COLECCIÓN</span>
          <h1>Brilla a tu manera</h1>
          <p>Bisutería pensada en Margarita. Elige tus piezas, arma tu pedido y lo confirmamos contigo por WhatsApp.</p>
          <div className="portada-botones">
            <Link href="/tienda" className="btn dorado">
              Ver el catálogo
            </Link>
            <a href="#como-comprar" className="btn fantasma">
              ¿Cómo comprar? <Icono nombre="der" tam={16} />
            </a>
          </div>
        </div>
        <div className="portada-fotos" aria-hidden>
          {conFoto.length === 3
            ? conFoto.map((p) => <Foto key={p.codigo} producto={p} grande />)
            : Array.from({ length: 3 }, (_, i) => <div key={i} className="foto sin-foto"><span className="marca">Navi</span></div>)}
        </div>
      </section>

      {errorCarga ? (
        <ErrorCarga />
      ) : (
        <section className="seccion">
          <div className="seccion-cabeza">
            <div>
              <h2>Lo más nuevo</h2>
              <p className="subtitulo">Recién llegadas · Precios en bolívares a la tasa BCV de hoy</p>
            </div>
            <Link href="/tienda" className="pildora-enlace">
              Ver todo el catálogo <Icono nombre="der" tam={15} />
            </Link>
          </div>
          <div className="chips" style={{ marginBottom: 18 }}>
            <button type="button" className={`chip ${!cat ? "activo" : ""}`} onClick={() => setCat(null)}>
              Todo
            </button>
            {categorias.map((c) => (
              <button key={c} type="button" className={`chip ${cat === c ? "activo" : ""}`} onClick={() => setCat(c)}>
                {nombreCategoria(c)}
              </button>
            ))}
          </div>
          <Cuadricula key={cat ?? "todo"} productos={nuevos} />
        </section>
      )}

      <section className="ventajas">
        <div className="ventaja">
          <span className="ventaja-icono"><Icono nombre="tarjeta" /></span>
          <div>
            <strong>Pagas como prefieras</strong>
            <span>Pago Móvil, transferencia, Binance o efectivo.</span>
          </div>
        </div>
        <div className="ventaja">
          <span className="ventaja-icono"><Icono nombre="pin" /></span>
          <div>
            <strong>Entregas en Margarita</strong>
            <span>Porlamar, Pampatar, Los Robles, El Valle y UNIMAR.</span>
          </div>
        </div>
        <div className="ventaja">
          <span className="ventaja-icono"><Icono nombre="caja" /></span>
          <div>
            <strong>Envíos a toda Venezuela</strong>
            <span>Por MRW o Zoom, con tu número de guía.</span>
          </div>
        </div>
      </section>

      <section className="seccion" id="como-comprar">
        <div className="seccion-cabeza">
          <h2>¿Cómo comprar?</h2>
        </div>
        <div className="pasos-compra">
          <div className="paso-compra">
            <strong>Arma tu carrito</strong>
            <p>Agrega las piezas que te gusten. Los precios salen en bolívares a la tasa BCV del día.</p>
          </div>
          <div className="paso-compra">
            <strong>Envía tu pedido</strong>
            <p>Entra con tu correo, deja tus datos y se abre WhatsApp con el pedido ya escrito. Apartamos tus piezas 24 horas.</p>
          </div>
          <div className="paso-compra">
            <strong>Paga y recíbelo</strong>
            <p>Te respondemos con los datos para pagar y cuadramos la entrega o el envío contigo.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
