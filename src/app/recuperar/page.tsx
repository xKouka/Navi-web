"use client";
import Link from "next/link";
import { useState } from "react";
import { errorAmigable, supabase } from "@/lib/supabase";

export default function Recuperar() {
  // El correo llega en la dirección cuando vienen desde «¿La olvidaste?».
  const [correo, setCorreo] = useState(() =>
    typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("correo") ?? "",
  );
  const [estado, setEstado] = useState<"listo" | "enviando" | "enviado">("listo");
  const [error, setError] = useState<string | null>(null);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const email = correo.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Revisa el correo, parece que está mal escrito.");
    setEstado("enviando");
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/nueva-clave` });
    if (error) {
      setError(errorAmigable(error));
      setEstado("listo");
      return;
    }
    setEstado("enviado");
  };

  return (
    <div className="contenedor" style={{ maxWidth: 520, marginTop: 40 }}>
      <form className="tarjeta-blanca" onSubmit={enviar} noValidate>
        <h2>Crea una contraseña nueva</h2>
        <p className="tenue" style={{ fontSize: 14 }}>
          Escribe el correo de tu cuenta y te mandamos un enlace para cambiarla.
        </p>
        {estado === "enviado" ? (
          <p className="exito" role="status">
            Si ese correo tiene cuenta, ya te llegó el enlace. Revisa también «Spam» o «Promociones». El enlace sirve por 1 hora.
          </p>
        ) : (
          <>
            <div className="campo">
              <label htmlFor="correo">Correo</label>
              <input id="correo" type="email" autoComplete="email" inputMode="email" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="tucorreo@gmail.com" />
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn ancho" style={{ marginTop: 18 }} disabled={estado === "enviando"}>
              {estado === "enviando" ? "Enviando…" : "Mandarme el enlace"}
            </button>
          </>
        )}
        <p className="pequeno">
          <Link href="/cuenta" className="enlace">
            Volver a entrar
          </Link>
        </p>
      </form>
    </div>
  );
}
