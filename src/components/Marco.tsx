"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  enBs,
  fmtBs,
  fmtTasa,
  fmtUsd,
  INSTAGRAM,
  nombrePieza,
  WHATSAPP,
  WHATSAPP_VISIBLE,
} from "@/lib/formato";
import { useTienda } from "@/lib/tienda";
import { Foto } from "./Foto";
import { Icono } from "./Icono";

export function Marco({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const pago = ruta.startsWith("/pagar") || ruta.startsWith("/pedido");
  return (
    <>
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      {!pago && <div className="franja">Entregas en Margarita y envíos a toda Venezuela · Pagas por Pago Móvil, Binance o efectivo</div>}
      {pago ? <EncabezadoPago /> : <Encabezado ruta={ruta} />}
      <main id="contenido" key={ruta} className="principal aparece">
        {children}
      </main>
      <Pie />
      <PanelCarrito />
      <AvisoFlotante />
      {!pago && !ruta.startsWith("/producto") && <BarraCarritoMovil />}
    </>
  );
}

function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Navi Accesorios, inicio">
      <span className="marca">Navi</span>
      <span className="logo-sub">ACCESORIOS</span>
    </Link>
  );
}

function Encabezado({ ruta }: { ruta: string }) {
  const router = useRouter();
  const { piezas, subtotal, tasa, favoritos, usuario, abrirCarrito } = useTienda();
  const [buscarAbierto, setBuscarAbierto] = useState(false);
  const [q, setQ] = useState("");
  const nombre = (usuario?.user_metadata?.nombre as string | undefined)?.split(" ")[0];

  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    const t = q.trim();
    router.push(t ? `/tienda?q=${encodeURIComponent(t)}` : "/tienda");
    setBuscarAbierto(false);
  };
  const activo = (r: string) => (r === "/" ? ruta === "/" : ruta.startsWith(r));

  return (
    <header className="encabezado">
      <div className="contenedor encabezado-fila">
        <Logo />
        <nav className="nav" aria-label="Secciones">
          <Link href="/" className={activo("/") ? "activo" : ""}>
            Inicio
          </Link>
          <Link href="/tienda" className={activo("/tienda") || activo("/producto") ? "activo" : ""}>
            Tienda
          </Link>
          <Link href="/tienda?orden=nuevos">Nuevos</Link>
          <Link href="/tienda?cat=COLLAR">Collares</Link>
        </nav>
        <form className={`buscador ${buscarAbierto ? "abierto" : ""}`} role="search" onSubmit={buscar}>
          <Icono nombre="buscar" tam={17} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Busca collares, anillos…"
            aria-label="Buscar en la tienda"
            enterKeyHint="search"
          />
        </form>
        <div className="acciones">
          <button type="button" className="icono-btn solo-movil" onClick={() => setBuscarAbierto((v) => !v)} aria-label="Buscar" title="Buscar">
            <Icono nombre={buscarAbierto ? "cerrar" : "buscar"} />
          </button>
          <Link href="/favoritos" className={`accion ${activo("/favoritos") ? "activo" : ""}`} title="Favoritos">
            <Icono nombre="corazon" tam={19} />
            <span className="accion-texto">Favoritos</span>
            {favoritos.length > 0 && <span className="globo">{favoritos.length}</span>}
          </Link>
          <Link href="/cuenta" className={`accion ${activo("/cuenta") ? "activo" : ""}`} title={usuario ? "Mi cuenta" : "Entrar"}>
            <Icono nombre="usuario" tam={19} />
            <span className="accion-texto">{usuario ? nombre || "Mi cuenta" : "Entrar"}</span>
          </Link>
          <button type="button" className="carrito-btn" onClick={abrirCarrito} aria-label={`Abrir carrito, ${piezas} piezas`}>
            <Icono nombre="bolsa" tam={18} />
            <span className="carrito-total">{piezas > 0 && tasa ? fmtBs(enBs(subtotal, tasa)) : "Carrito"}</span>
            {piezas > 0 && <span className="globo dorado">{piezas}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}

function EncabezadoPago() {
  return (
    <header className="encabezado">
      <div className="contenedor encabezado-fila">
        <Logo />
        <Link href="/tienda" className="volver">
          <Icono nombre="izq" tam={16} /> Volver al catálogo
        </Link>
        <span className="seguro">
          <Icono nombre="candado" tam={16} /> Pedido seguro
        </span>
      </div>
    </header>
  );
}

function Pie() {
  return (
    <footer className="pie">
      <div className="contenedor pie-fila">
        <div>
          <span className="marca">Navi</span>
          <p>Accesorios hechos para brillar. Isla de Margarita.</p>
        </div>
        <div className="pie-col">
          <span className="pie-titulo">Síguenos</span>
          <a href={`https://instagram.com/${INSTAGRAM}`} target="_blank" rel="noopener noreferrer">
            <Icono nombre="instagram" tam={16} /> @{INSTAGRAM}
          </a>
        </div>
        <div className="pie-col">
          <span className="pie-titulo">Escríbenos</span>
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
            <Icono nombre="whatsapp" tam={16} /> {WHATSAPP_VISIBLE}
          </a>
        </div>
      </div>
    </footer>
  );
}

export function PanelCarrito() {
  const { carritoAbierto, cerrarCarrito, lineas, piezas, subtotal, tasa, cambiar, quitar, usuario } = useTienda();
  const cerrarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!carritoAbierto) return;
    cerrarRef.current?.focus();
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && cerrarCarrito();
    document.addEventListener("keydown", alTeclear);
    document.body.classList.add("sin-scroll");
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.body.classList.remove("sin-scroll");
    };
  }, [carritoAbierto, cerrarCarrito]);

  const hayExceso = lineas.some((l) => l.cantidad > l.producto.stock);

  return (
    <div className={`capa ${carritoAbierto ? "abierta" : ""}`} aria-hidden={!carritoAbierto} inert={!carritoAbierto}>
      <div className="capa-fondo" onClick={cerrarCarrito} />
      <aside className="panel" role="dialog" aria-modal="true" aria-label="Tu carrito">
        <div className="panel-cabeza">
          <div>
            <h2>Tu carrito</h2>
            <span className="tenue">{piezas === 1 ? "1 pieza" : `${piezas} piezas`}</span>
          </div>
          <button ref={cerrarRef} type="button" className="icono-btn" onClick={cerrarCarrito} aria-label="Cerrar carrito" title="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </div>
        {lineas.length === 0 ? (
          <div className="vacio">
            <Icono nombre="bolsa" tam={36} />
            <p>Tu carrito está vacío.</p>
            <Link href="/tienda" className="btn" onClick={cerrarCarrito}>
              Ir a la tienda
            </Link>
          </div>
        ) : (
          <>
            <ul className="panel-lineas">
              {lineas.map(({ producto: p, cantidad }) => (
                <li key={p.codigo} className="linea">
                  <Link href={`/producto/${encodeURIComponent(p.codigo)}`} onClick={cerrarCarrito} className="linea-foto">
                    <Foto producto={p} />
                  </Link>
                  <div className="linea-info">
                    <Link href={`/producto/${encodeURIComponent(p.codigo)}`} onClick={cerrarCarrito} className="linea-nombre">
                      {nombrePieza(p)}
                    </Link>
                    <span className="tenue">{fmtBs(enBs(p.precio, tasa))} c/u</span>
                    {p.stock <= 0 ? (
                      <span className="alerta">Se agotó. Quítala para seguir.</span>
                    ) : cantidad > p.stock ? (
                      <span className="alerta">Solo quedan {p.stock}.</span>
                    ) : null}
                    <div className="linea-controles">
                      <Contador valor={cantidad} max={p.stock} alCambiar={(n) => cambiar(p.codigo, n)} />
                      <button type="button" className="enlace-quitar" onClick={() => quitar(p.codigo)} title="Quitar del carrito">
                        <Icono nombre="papelera" tam={15} /> Quitar
                      </button>
                    </div>
                  </div>
                  <strong className="linea-total">{fmtBs(enBs(p.precio * cantidad, tasa))}</strong>
                </li>
              ))}
            </ul>
            <div className="panel-pie">
              <div className="total-fila">
                <span>Subtotal</span>
                <strong>{fmtBs(enBs(subtotal, tasa))}</strong>
              </div>
              <p className="total-usd">
                {fmtUsd(subtotal)} · tasa BCV {fmtTasa(tasa)} Bs por dólar
              </p>
              <p className="nota">La entrega se cuadra contigo por WhatsApp.</p>
              {hayExceso ? (
                <button type="button" className="btn ancho" disabled>
                  Ajusta tu carrito para seguir
                </button>
              ) : (
                <Link href="/pagar" className="btn ancho" onClick={cerrarCarrito}>
                  Continuar al pago
                </Link>
              )}
              <button type="button" className="btn claro ancho" onClick={cerrarCarrito}>
                Seguir viendo
              </button>
              {!usuario && <p className="nota centro">Para pagar entras con tu correo y contraseña.</p>}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

export function Contador({ valor, max, alCambiar, min = 1 }: { valor: number; max: number; alCambiar: (n: number) => void; min?: number }) {
  return (
    <div className="contador" role="group" aria-label="Cantidad">
      <button type="button" onClick={() => alCambiar(valor - 1)} disabled={valor <= min} aria-label="Una menos" title="Una menos">
        <Icono nombre="menos" tam={15} />
      </button>
      <span aria-live="polite">{valor}</span>
      <button type="button" onClick={() => alCambiar(valor + 1)} disabled={valor >= max} aria-label="Una más" title={valor >= max ? "No hay más" : "Una más"}>
        <Icono nombre="mas" tam={15} />
      </button>
    </div>
  );
}

function AvisoFlotante() {
  const { aviso } = useTienda();
  return (
    <div className="aviso-zona" aria-live="polite">
      {aviso && (
        <div key={aviso.id} className="aviso">
          <Icono nombre="check" tam={17} />
          <span>{aviso.texto}</span>
          {aviso.accion && (
            <button type="button" onClick={aviso.accion.alHacer}>
              {aviso.accion.texto}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function BarraCarritoMovil() {
  const { piezas, subtotal, tasa, abrirCarrito, carritoAbierto } = useTienda();
  if (piezas === 0 || carritoAbierto) return null;
  return (
    <button type="button" className="barra-carrito" onClick={abrirCarrito}>
      <span className="barra-icono">
        <Icono nombre="bolsa" tam={18} />
        <span className="globo dorado">{piezas}</span>
      </span>
      <span className="barra-texto">
        <strong>{fmtBs(enBs(subtotal, tasa))}</strong>
        <span>{fmtUsd(subtotal)}</span>
      </span>
      <span className="barra-accion">
        Ver carrito <Icono nombre="der" tam={16} />
      </span>
    </button>
  );
}
