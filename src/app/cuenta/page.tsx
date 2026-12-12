"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Acceso } from "@/components/Acceso";
import { Icono } from "@/components/Icono";
import { enlaceWhatsApp, estadoCliente, fechaCorta, fmtBs, fmtUsd, mensajePedido, type PedidoWeb, textoEntrega } from "@/lib/formato";
import { supabase } from "@/lib/supabase";
import { useTienda } from "@/lib/tienda";

export default function Cuenta() {
  const { usuario, sesionLista, avisar, plantilla } = useTienda();
  const [pedidos, setPedidos] = useState<PedidoWeb[] | null>(null);

  const usuarioId = usuario?.id;
  useEffect(() => {
    if (!usuarioId) return;
    let vivo = true;
    supabase
      .from("pedidos_web")
      .select("*")
      .order("creado_el", { ascending: false })
      .then(({ data }) => vivo && setPedidos((data as PedidoWeb[]) ?? []));
    return () => {
      vivo = false;
    };
  }, [usuarioId]);

  if (!sesionLista) return null;
  if (!usuario) {
    return (
      <div className="contenedor" style={{ maxWidth: 560, marginTop: 32 }}>
        <Acceso titulo="Entra a tu cuenta" texto="Con tu correo y tu contraseña ves tus pedidos y tus favoritos en cualquier equipo." />
      </div>
    );
  }

  const salir = async () => {
    await supabase.auth.signOut();
    avisar("Cerraste sesión");
  };
  const nombre = (usuario.user_metadata?.nombre as string) || "Tu cuenta";

  return (
    <div className="contenedor">
      <div className="mi-cuenta">
        <div className="tarjeta-blanca">
          <h2>{nombre}</h2>
          <p className="tenue">{usuario.email}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
            <Link href="/favoritos" className="btn claro ancho">
              <Icono nombre="corazon" tam={17} /> Mis favoritos
            </Link>
            <button type="button" className="btn claro ancho" onClick={salir}>
              <Icono nombre="salir" tam={17} /> Cerrar sesión
            </button>
          </div>
        </div>
        <section>
          <div className="seccion-cabeza">
            <div>
              <h1>Mis pedidos</h1>
              <p className="subtitulo">Los pedidos esperando confirmación apartan tus piezas por 24 horas.</p>
            </div>
          </div>
          {pedidos === null ? (
            <div className="pedidos">
              {[0, 1].map((i) => (
                <div key={i} className="pedido">
                  <span className="linea-fantasma" style={{ width: 160 }} />
                </div>
              ))}
            </div>
          ) : pedidos.length === 0 ? (
            <div className="sin-resultados">
              <strong>Todavía no tienes pedidos</strong>
              Cuando envíes uno por WhatsApp, aparece aquí.
              <div>
                <Link href="/tienda" className="btn">
                  Ir al catálogo
                </Link>
              </div>
            </div>
          ) : (
            <div className="pedidos">
              {pedidos.map((p, i) => {
                const e = estadoCliente(p);
                const piezas = p.items.reduce((s, x) => s + x.cantidad, 0);
                return (
                  <article key={p.id} className="pedido" style={{ "--i": i } as React.CSSProperties}>
                    <div>
                      <span className="pedido-num">{p.numero}</span>
                      <p className="tenue">
                        {fechaCorta(p.creado_el)} · {piezas === 1 ? "1 pieza" : `${piezas} piezas`} · {textoEntrega(p)}
                      </p>
                      <p style={{ marginTop: 4 }}>
                        <strong>{fmtBs(p.total_bs)}</strong> <span className="tenue">{fmtUsd(p.total)}</span>
                      </p>
                    </div>
                    <span className={`estado ${e.tono}`}>{e.texto}</span>
                    <div className="pedido-acciones">
                      <Link href={`/pedido/${p.numero}`} className="btn claro chico">
                        Ver pedido
                      </Link>
                      {e.tono === "espera" && (
                        <a href={enlaceWhatsApp(mensajePedido(p, plantilla))} target="_blank" rel="noopener noreferrer" className="btn wa chico">
                          <Icono nombre="whatsapp" tam={16} /> Enviar por WhatsApp
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
