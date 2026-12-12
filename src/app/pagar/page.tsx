"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Acceso } from "@/components/Acceso";
import { Icono } from "@/components/Icono";
import { Pasos, Resumen } from "@/components/Resumen";
import {
  enlaceWhatsApp,
  type Entrega,
  mensajePedido,
  METODOS,
  type Metodo,
  type PedidoWeb,
  WHATSAPP_VISIBLE,
  ZONAS,
} from "@/lib/formato";
import { errorAmigable, supabase } from "@/lib/supabase";
import { useTienda } from "@/lib/tienda";

export default function Pagar() {
  const { lineas, usuario, sesionLista } = useTienda();
  const [enviado, setEnviado] = useState(false);

  if (enviado) {
    return (
      <div className="contenedor">
        <Pasos actual={3} />
        <div className="tarjeta-blanca" style={{ minHeight: 260 }}>
          <p className="tenue">Abriendo tu pedido…</p>
        </div>
      </div>
    );
  }
  if (lineas.length === 0) {
    return (
      <div className="contenedor">
        <div className="sin-resultados" style={{ marginTop: 40 }}>
          <strong>Tu carrito está vacío</strong>
          Agrega algunas piezas y vuelve aquí para enviar tu pedido.
          <div>
            <Link href="/tienda" className="btn">
              Ir al catálogo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="contenedor">
      <Pasos actual={usuario ? 2 : 1} />
      <div className="pago">
        {!sesionLista ? (
          <div className="tarjeta-blanca" style={{ minHeight: 300 }} />
        ) : usuario ? (
          <FormEntrega alEnviar={() => setEnviado(true)} />
        ) : (
          <Acceso
            titulo="Entra para pagar"
            texto="Usa tu correo y tu contraseña. Así guardamos tus datos de entrega y tus pedidos."
            botonEntrar="Entrar y seguir"
            botonCrear="Crear cuenta y seguir"
          />
        )}
        <Resumen />
      </div>
    </div>
  );
}

function FormEntrega({ alEnviar }: { alEnviar: () => void }) {
  const router = useRouter();
  const { lineas, usuario, vaciar, recargar, plantilla } = useTienda();
  const [nombre, setNombre] = useState((usuario?.user_metadata?.nombre as string) || "");
  const [whatsapp, setWhatsapp] = useState("");
  const [entrega, setEntrega] = useState<Entrega>("Margarita");
  const [zona, setZona] = useState("");
  const [direccion, setDireccion] = useState("");
  const [metodo, setMetodo] = useState<Metodo | "">("");
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Datos guardados de la compra anterior.
  useEffect(() => {
    let vivo = true;
    supabase
      .from("clientes_web")
      .select("nombre, whatsapp, zona, direccion")
      .maybeSingle()
      .then(({ data }) => {
        if (!vivo || !data) return;
        if (data.nombre) setNombre((n) => n || data.nombre);
        if (data.whatsapp) setWhatsapp((w) => w || data.whatsapp);
        if (data.zona) {
          setZona((z) => z || data.zona);
          setEntrega((ZONAS as readonly string[]).includes(data.zona) ? "Margarita" : "Nacional");
        }
        if (data.direccion) setDireccion((d) => d || data.direccion);
      });
    return () => {
      vivo = false;
    };
  }, []);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digitos = whatsapp.replace(/\D/g, "");
    if (nombre.trim().length < 2) return setError("Escribe tu nombre y apellido.");
    if (digitos.length < 10) return setError("Escribe tu número de WhatsApp completo, con el código (0412, 0414…).");
    if (entrega === "Margarita" && !zona) return setError("Elige tu zona en Margarita.");
    if (!direccion.trim()) return setError(entrega === "Margarita" ? "Escribe tu dirección o un punto de referencia." : "Escribe la agencia de MRW o Zoom y la ciudad.");
    if (!metodo) return setError("Elige cómo vas a pagar.");

    setEnviando(true);
    // La pestaña de WhatsApp se abre ya, con el clic, para que el navegador no la bloquee.
    const ventana = window.open("", "_blank");
    const { data, error: err } = await supabase.rpc("crear_pedido_web", {
      p_items: lineas.map((l) => ({ codigo: l.producto.codigo, cantidad: l.cantidad })),
      p_nombre: nombre.trim(),
      p_whatsapp: whatsapp.trim(),
      p_entrega: entrega,
      p_zona: entrega === "Margarita" ? zona : "",
      p_direccion: direccion.trim(),
      p_metodo: metodo,
      p_nota: nota.trim(),
    });
    if (err || !data?.[0]) {
      ventana?.close();
      setError(errorAmigable(err));
      setEnviando(false);
      recargar();
      return;
    }
    const numero = (data[0] as { numero: string }).numero;
    const { data: pedido } = await supabase.from("pedidos_web").select("*").eq("numero", numero).single();
    if (ventana && pedido) {
      ventana.opener = null;
      ventana.location.href = enlaceWhatsApp(mensajePedido(pedido as PedidoWeb, plantilla));
    } else {
      ventana?.close();
    }
    alEnviar();
    vaciar();
    recargar();
    router.push(`/pedido/${numero}`);
  };

  return (
    <form className="tarjeta-blanca" onSubmit={enviar} noValidate>
      <h2>Tus datos</h2>
      <p className="tenue" style={{ fontSize: 14 }}>
        Los guardamos en tu cuenta para la próxima vez.
      </p>
      <div className="dos">
        <div className="campo">
          <label htmlFor="nombre">Nombre y apellido</label>
          <input id="nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Laura Pérez" />
        </div>
        <div className="campo">
          <label htmlFor="whatsapp">WhatsApp</label>
          <input id="whatsapp" type="tel" autoComplete="tel" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="0412 555 0198" />
        </div>
      </div>

      <h3>¿Cómo lo recibes?</h3>
      <div className="opciones" role="radiogroup" aria-label="Cómo lo recibes">
        <button type="button" role="radio" aria-checked={entrega === "Margarita"} className={`opcion-grande ${entrega === "Margarita" ? "activa" : ""}`} onClick={() => setEntrega("Margarita")}>
          <span className="punto" />
          <span>
            <strong>Entrega en Margarita</strong>
            <span>Porlamar, Pampatar, Los Robles, El Valle y UNIMAR</span>
          </span>
        </button>
        <button type="button" role="radio" aria-checked={entrega === "Nacional"} className={`opcion-grande ${entrega === "Nacional" ? "activa" : ""}`} onClick={() => setEntrega("Nacional")}>
          <span className="punto" />
          <span>
            <strong>Envío nacional</strong>
            <span>MRW o Zoom, pagas el envío al retirar</span>
          </span>
        </button>
      </div>

      {entrega === "Margarita" && (
        <div className="campo aparece">
          <span className="rotulo">Zona</span>
          <div className="chips" role="radiogroup" aria-label="Zona">
            {ZONAS.map((z) => (
              <button key={z} type="button" role="radio" aria-checked={zona === z} className={`chip ${zona === z ? "activo" : ""}`} onClick={() => setZona(z)}>
                {z}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="campo">
        <label htmlFor="direccion">{entrega === "Margarita" ? "Dirección o punto de referencia" : "Agencia de MRW o Zoom y ciudad"}</label>
        <input
          id="direccion"
          autoComplete="street-address"
          value={direccion}
          onChange={(e) => setDireccion(e.target.value)}
          placeholder={entrega === "Margarita" ? "Urb. Jorge Coll, frente a la panadería" : "MRW Av. Bolívar, Valencia"}
        />
      </div>

      <h3>¿Cómo vas a pagar?</h3>
      <p className="tenue">Pagas después de que confirmemos por WhatsApp.</p>
      <div className="opciones cuatro" role="radiogroup" aria-label="Cómo vas a pagar">
        {METODOS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={metodo === m} className={`opcion-grande opcion-centro ${metodo === m ? "activa" : ""}`} onClick={() => setMetodo(m)}>
            {m}
          </button>
        ))}
      </div>

      <div className="campo">
        <label htmlFor="nota">Nota para Navi (opcional)</label>
        <textarea id="nota" maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Es para regalo, ¿lo pueden envolver?" />
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn wa ancho" style={{ marginTop: 20 }} disabled={enviando}>
        <Icono nombre="whatsapp" tam={19} /> {enviando ? "Guardando tu pedido…" : "Enviar pedido por WhatsApp"}
      </button>
      <p className="pequeno">
        Se abre WhatsApp con tu pedido ya escrito para Navi ({WHATSAPP_VISIBLE}). Solo tienes que tocar enviar.
      </p>
    </form>
  );
}
