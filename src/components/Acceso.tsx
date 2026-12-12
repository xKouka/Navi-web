"use client";
import Link from "next/link";
import { useState } from "react";
import { errorAmigable, recordarSesion, supabase } from "@/lib/supabase";
import { Icono } from "./Icono";

/** Entrar o crear cuenta con correo y contraseña. Sin correo de confirmación: la cuenta sirve al instante. */
export function Acceso({ titulo, texto, botonEntrar = "Entrar", botonCrear = "Crear cuenta" }: { titulo: string; texto: string; botonEntrar?: string; botonCrear?: string }) {
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [recordar, setRecordar] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const email = correo.trim().toLowerCase();
    if (modo === "crear" && nombre.trim().length < 2) return setError("Escribe tu nombre y apellido.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Revisa el correo, parece que está mal escrito.");
    if (clave.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    setEnviando(true);
    recordarSesion(recordar);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: clave });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password: clave, options: { data: { nombre: nombre.trim() } } });
        if (error) throw error;
        // Si el correo ya tenía cuenta, Supabase no da error pero tampoco crea la sesión.
        if (!data.session || (data.user && data.user.identities?.length === 0)) {
          throw new Error("User already registered");
        }
        await supabase.from("clientes_web").upsert({ id: data.user!.id, nombre: nombre.trim() });
      }
    } catch (err) {
      setError(errorAmigable(err));
      setEnviando(false);
    }
  };

  const cambiarModo = (m: "entrar" | "crear") => {
    setModo(m);
    setError(null);
  };

  return (
    <form className="tarjeta-blanca" onSubmit={enviar} noValidate>
      <div className="pestanas" role="tablist">
        <button type="button" role="tab" aria-selected={modo === "entrar"} className={modo === "entrar" ? "activa" : ""} onClick={() => cambiarModo("entrar")}>
          Entrar
        </button>
        <button type="button" role="tab" aria-selected={modo === "crear"} className={modo === "crear" ? "activa" : ""} onClick={() => cambiarModo("crear")}>
          Crear cuenta
        </button>
      </div>
      <h2>{modo === "entrar" ? titulo : "Crea tu cuenta"}</h2>
      <p className="tenue" style={{ fontSize: 14 }}>
        {modo === "entrar" ? texto : "Solo necesitas tu nombre, tu correo y una contraseña. No te mandamos ningún correo para confirmar."}
      </p>

      {modo === "crear" && (
        <div className="campo">
          <label htmlFor="nombre">Nombre y apellido</label>
          <input id="nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Laura Pérez" />
        </div>
      )}
      <div className="campo">
        <label htmlFor="correo">Correo</label>
        <input id="correo" type="email" autoComplete="email" inputMode="email" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="tucorreo@gmail.com" />
      </div>
      <div className="campo">
        <label htmlFor="clave">
          Contraseña
          {modo === "entrar" && (
            <Link className="enlace" style={{ fontSize: 12 }} href={`/recuperar${correo ? `?correo=${encodeURIComponent(correo.trim())}` : ""}`}>
              ¿La olvidaste?
            </Link>
          )}
        </label>
        <div className="campo-clave">
          <input
            id="clave"
            type={verClave ? "text" : "password"}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            placeholder={modo === "crear" ? "Mínimo 6 caracteres" : "••••••••"}
          />
          <button type="button" onClick={() => setVerClave((v) => !v)} aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"} title={verClave ? "Ocultar" : "Mostrar"}>
            <Icono nombre={verClave ? "ojoNo" : "ojo"} tam={18} />
          </button>
        </div>
      </div>
      <label className="casilla">
        <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} />
        Mantener la sesión abierta en este equipo
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn ancho" style={{ marginTop: 18 }} disabled={enviando}>
        {enviando ? "Un momento…" : modo === "entrar" ? botonEntrar : botonCrear}
      </button>
    </form>
  );
}
