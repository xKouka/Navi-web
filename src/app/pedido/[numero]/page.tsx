"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Acceso } from "@/components/Acceso";
import { Icono } from "@/components/Icono";
import { Pasos } from "@/components/Resumen";
import {
  enlaceWhatsApp,
  estadoCliente,
  fmtBs,
  fmtUsd,
  horaCorta,
  mensajePedido,
  type PedidoWeb,
  WHATSAPP_VISIBLE,
} from "@/lib/formato";
import { supabase } from "@/lib/supabase";
import { useTienda } from "@/lib/tienda";

export default function PaginaPedido() {
  const { numero } = useParams<{ numero: string }>();
  const { usuario, sesionLista, avisar, plantilla } = useTienda();
  const [pedido, setPedido] = useState<PedidoWeb | null | undefined>(undefined);

  const usuarioId = usuario?.id;
  useEffect(() => {
    if (!usuarioId) return;
    let vivo = true;
    supabase
      .from("pedidos_web")
      .select("*")
      .eq("numero", decodeURIComponent(numero))
      .maybeSingle()
      .then(({ data }) => vivo && setPedido((data as PedidoWeb) ?? null));
    return () => {
      vivo = false;
    };
  }, [usuarioId, numero]);

  if (!sesionLista) return null;
  if (!usuario) {
    return (
      <div className="contenedor" style={{ maxWidth: 560, marginTop: 32 }}>
        <Acceso titulo="Entra para ver tu pedido" texto="Usa el correo y la contraseña con los que hiciste el pedido." />
      </div>
    );
  }
  if (pedido === undefined) return <div className="contenedor"><Pasos actual={3} /></div>;
  if (pedido === null) {
    return (
      <div className="contenedor">
        <div className="sin-resultados" style={{ marginTop: 40 }}>
          <strong>No encontramos ese pedido</strong>
          Puede que sea de otra cuenta. Tus pedidos están en tu cuenta.
          <div>
            <Link href="/cuenta" className="btn">
              Ver mis pedidos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const mensaje = mensajePedido(pedido, plantilla);
  const estado = estadoCliente(pedido);
  const esperando = estado.tono === "espera";
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(mensaje);
      avisar("Mensaje copiado. Pégalo en el chat de Navi.");
    } catch {
      avisar("No pudimos copiarlo. Selecciona el texto del mensaje y cópialo.");
    }
  };

  return (
    <div className="contenedor">
      <Pasos actual={3} />
      <div className="listo">
        <div className="tarjeta-blanca">
          <span className="listo-icono">
            <Icono nombre={esperando ? "check" : "reloj"} tam={28} />
          </span>
          <h1>{esperando ? "¡Tu pedido está listo!" : `Pedido ${pedido.numero}`}</h1>
          <p>
            Pedido <strong>{pedido.numero}</strong> · {fmtBs(pedido.total_bs)} ({fmtUsd(pedido.total)}).{" "}
            {esperando ? "Ya lo guardamos y apartamos tus piezas por 24 horas." : <span className={`estado ${estado.tono}`}>{estado.texto}</span>}
          </p>
          {esperando && (
            <p className="tenue" style={{ marginTop: 10, fontSize: 14 }}>
              Abrimos WhatsApp con el mensaje escrito. Envíalo y te respondemos con los datos para pagar y la hora de entrega.
            </p>
          )}
          <div className="listo-botones">
            <a href={enlaceWhatsApp(mensaje)} target="_blank" rel="noopener noreferrer" className="btn wa ancho">
              <Icono nombre="whatsapp" tam={19} /> {esperando ? "Abrir WhatsApp y enviar" : "Escribir a Navi por WhatsApp"}
            </a>
            <button type="button" className="btn claro ancho" onClick={copiar}>
              <Icono nombre="copiar" tam={17} /> Copiar mensaje
            </button>
            <Link href="/cuenta" className="btn claro ancho">
              Ver mis pedidos
            </Link>
          </div>
          <p className="pequeno">¿No se abrió WhatsApp? Copia el mensaje y mándalo al {WHATSAPP_VISIBLE}.</p>
        </div>
        <div className="chat" aria-label="Así se ve tu mensaje">
          <div className="chat-cabeza">
            <span className="avatar">N</span>
            <div>
              <strong>Navi Accesorios</strong>
              <span>{WHATSAPP_VISIBLE}</span>
            </div>
          </div>
          <div className="chat-cuerpo">
            <div className="burbuja">
              {mensaje}
              <small>{horaCorta(pedido.creado_el)} ✓✓</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
