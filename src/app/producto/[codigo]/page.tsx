"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ErrorCarga, NoEncontrada } from "@/components/Estados";
import { Foto } from "@/components/Foto";
import { Icono } from "@/components/Icono";
import { Contador } from "@/components/Marco";
import { Cuadricula } from "@/components/Tarjeta";
import { enBs, fmtBs, fmtUsd, nombreCategoria, nombrePieza, textoStock } from "@/lib/formato";
import { useTienda } from "@/lib/tienda";

export default function PaginaProducto() {
  const { codigo } = useParams<{ codigo: string }>();
  const { productos, producto, tasa, agregar, esFavorito, alternarFavorito, carrito, errorCarga } = useTienda();
  const [cantidad, setCantidad] = useState(1);
  const p = producto(decodeURIComponent(codigo));

  const parecidas = useMemo(() => {
    if (!productos || !p) return [];
    const otras = productos.filter((x) => x.codigo !== p.codigo && x.stock > 0);
    return [...otras.filter((x) => x.categoria === p.categoria), ...otras.filter((x) => x.categoria !== p.categoria)].slice(0, 4);
  }, [productos, p]);

  if (errorCarga) return <div className="contenedor"><ErrorCarga /></div>;
  if (!productos) {
    return (
      <div className="contenedor">
        <div className="producto" style={{ marginTop: 56 }}>
          <div className="producto-foto"><div className="foto tarjeta fantasma" style={{ height: "100%" }} /></div>
          <div className="producto-info">
            <span className="linea-fantasma" style={{ width: "30%" }} />
            <span className="linea-fantasma" style={{ width: "70%", height: 30 }} />
            <span className="linea-fantasma" style={{ width: "40%", height: 26 }} />
          </div>
        </div>
      </div>
    );
  }
  if (!p) return <NoEncontrada />;

  const nombre = nombrePieza(p);
  const agotado = p.stock <= 0;
  const enCarrito = carrito.find((l) => l.codigo === p.codigo)?.cantidad ?? 0;
  const disponibles = Math.max(0, p.stock - enCarrito);
  const fav = esFavorito(p.codigo);
  const cant = Math.min(cantidad, Math.max(disponibles, 1));
  const agregarYa = () => {
    agregar(p.codigo, cant);
    setCantidad(1);
  };

  const botones = (
    <>
      {!agotado && disponibles > 0 && <Contador valor={cant} max={disponibles} alCambiar={setCantidad} />}
      <button type="button" className="btn" onClick={agregarYa} disabled={agotado || disponibles === 0}>
        {agotado ? "Agotado" : disponibles === 0 ? "Ya están todas en tu carrito" : (
          <>
            <Icono nombre="bolsa" tam={18} /> Agregar · {fmtBs(enBs(p.precio * cant, tasa))}
          </>
        )}
      </button>
      <button
        type="button"
        className={`fav-grande ${fav ? "activo" : ""}`}
        onClick={() => alternarFavorito(p.codigo)}
        aria-pressed={fav}
        aria-label={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
        title={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
      >
        <Icono nombre="corazon" lleno={fav} />
      </button>
    </>
  );

  return (
    <div className="contenedor con-barra">
      <nav className="migas" aria-label="Ruta">
        <Link href="/tienda">Catálogo</Link> <Icono nombre="der" tam={12} />
        <Link href={`/tienda?cat=${encodeURIComponent(p.categoria)}`}>{nombreCategoria(p.categoria)}</Link> <Icono nombre="der" tam={12} />
        <strong>{nombre}</strong>
      </nav>
      <div className="producto">
        <div className="producto-foto">
          <Foto producto={p} grande />
        </div>
        <div className="producto-info">
          <div className="etiquetas">
            <Link href={`/tienda?cat=${encodeURIComponent(p.categoria)}`} className="etiqueta">
              {nombreCategoria(p.categoria)}
            </Link>
            <span className={`etiqueta ${agotado ? "arcilla" : "oro"}`}>{textoStock(p.stock)}</span>
          </div>
          <h1>{nombre}</h1>
          <div className="precio-grande">
            <strong>{fmtBs(enBs(p.precio, tasa))}</strong>
            <span>{fmtUsd(p.precio)} · tasa BCV de hoy</span>
          </div>
          <dl className="detalles">
            {p.material && (
              <div>
                <dt>Material</dt>
                <dd>{p.material}</dd>
              </div>
            )}
            {p.color && (
              <div>
                <dt>Color</dt>
                <dd>{p.color}</dd>
              </div>
            )}
            <div>
              <dt>Código</dt>
              <dd>{p.codigo}</dd>
            </div>
          </dl>
          <div className="comprar">{botones}</div>
          <p className="nota-caja">
            <Icono nombre="reloj" tam={16} /> Apartamos tus piezas por 24 horas cuando envías tu pedido por WhatsApp.
          </p>
        </div>
      </div>

      {parecidas.length > 0 && (
        <section className="seccion">
          <div className="seccion-cabeza">
            <h2>También te puede gustar</h2>
            <Link href={`/tienda?cat=${encodeURIComponent(p.categoria)}`} className="pildora-enlace">
              Más {nombreCategoria(p.categoria).toLowerCase()} <Icono nombre="der" tam={15} />
            </Link>
          </div>
          <Cuadricula productos={parecidas} />
        </section>
      )}

      {createPortal(<div className="barra-comprar">{botones}</div>, document.body)}
      <title>{`${nombre} · Navi Accesorios`}</title>
    </div>
  );
}
