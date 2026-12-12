import { createClient } from "@supabase/supabase-js";

// Solo la clave publicable: lo que se puede ver o cambiar lo deciden las reglas de Supabase.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const clave = process.env.NEXT_PUBLIC_SUPABASE_KEY || "";

// «Mantener la sesión abierta»: si el cliente lo desmarca, la sesión vive solo mientras la pestaña esté abierta.
const RECORDAR = "navi-web:recordar";
const hayVentana = () => typeof window !== "undefined";
const almacen = {
  getItem: (k: string) => (hayVentana() ? localStorage.getItem(k) ?? sessionStorage.getItem(k) : null),
  setItem: (k: string, v: string) => {
    if (!hayVentana()) return;
    if (localStorage.getItem(RECORDAR) === "no") {
      sessionStorage.setItem(k, v);
      localStorage.removeItem(k);
    } else {
      localStorage.setItem(k, v);
      sessionStorage.removeItem(k);
    }
  },
  removeItem: (k: string) => {
    if (!hayVentana()) return;
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  },
};

export const supabase = createClient(url, clave, {
  auth: {
    storage: almacen,
    storageKey: "navi-web-sesion",
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function recordarSesion(si: boolean) {
  if (hayVentana()) localStorage.setItem(RECORDAR, si ? "si" : "no");
}

/** Mensajes de Supabase traducidos a algo que un cliente entienda. */
export function errorAmigable(e: unknown): string {
  const m = (e as { message?: string })?.message || String(e || "");
  if (/Invalid login credentials/i.test(m)) return "El correo o la contraseña no coinciden.";
  if (/already registered|already been registered|User already/i.test(m)) return "Ese correo ya tiene cuenta. Entra con tu contraseña.";
  if (/Password should be at least/i.test(m)) return "La contraseña debe tener al menos 6 caracteres.";
  if (/valid email|invalid format|Unable to validate email/i.test(m)) return "Revisa el correo, parece que está mal escrito.";
  if (/rate limit|too many|security purposes/i.test(m)) return "Hiciste muchos intentos seguidos. Espera un minuto y prueba otra vez.";
  if (/Failed to fetch|NetworkError|network/i.test(m)) return "No hay conexión. Revisa tu internet y prueba otra vez.";
  if (/same.*password|different from the old/i.test(m)) return "La nueva contraseña tiene que ser distinta a la anterior.";
  return m || "Algo salió mal. Prueba otra vez.";
}
