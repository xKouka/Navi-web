"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icono } from "@/components/Icono";
import { errorAmigable, supabase } from "@/lib/supabase";
import { useTienda } from "@/lib/tienda";

/** Llega aquí desde el enlace del correo: la sesión de recuperación ya viene en la dirección. */
export default function NuevaClave() {
  const router = useRouter();
  const { usuario, sesionLista, avisar } = useTienda();
  const [clave, setClave] = useState("");
  const [otra, setOtra] = useState("");
  const [ver, setVer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (!sesionLista) return null;
  if (!usuario) {
    return (
      <div className="contenedor" style={{ maxWidth: 520, marginTop: 40 }}>
        <div className="tarjeta-blanca">
          <h2>El enlace venció</h2>
          <p className="tenue" style={{ fontSize: 14 }}>
            Ese enlace ya se usó o pasó más de 1 hora. Pide otro y ábrelo en este mismo navegador.
          </p>
          <Link href="/recuperar" className="btn ancho" style={{ marginTop: 18 }}>
            Pedir otro enlace
          </Link>
        </div>
      </div>
    );
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (clave.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    if (clave !== otra) return setError("Las dos contraseñas no coinciden.");
    setEnviando(true);
    const { error } = await supabase.auth.updateUser({ password: clave });
    if (error) {
      setError(errorAmigable(error));
      setEnviando(false);
      return;
    }
    avisar("Listo, ya tienes tu contraseña nueva.");
    router.replace("/cuenta");
  };

  return (
    <div className="contenedor" style={{ maxWidth: 520, marginTop: 40 }}>
      <form className="tarjeta-blanca" onSubmit={guardar} noValidate>
        <h2>Tu contraseña nueva</h2>
        <p className="tenue" style={{ fontSize: 14 }}>
          Para {usuario.email}. Úsala la próxima vez que entres.
        </p>
        <div className="campo">
          <label htmlFor="clave">Contraseña nueva</label>
          <div className="campo-clave">
            <input id="clave" type={ver ? "text" : "password"} autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} placeholder="Mínimo 6 caracteres" />
            <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"} title={ver ? "Ocultar" : "Mostrar"}>
              <Icono nombre={ver ? "ojoNo" : "ojo"} tam={18} />
            </button>
          </div>
        </div>
        <div className="campo">
          <label htmlFor="otra">Repítela</label>
          <input id="otra" type={ver ? "text" : "password"} autoComplete="new-password" value={otra} onChange={(e) => setOtra(e.target.value)} />
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn ancho" style={{ marginTop: 18 }} disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar contraseña"}
        </button>
      </form>
    </div>
  );
}
