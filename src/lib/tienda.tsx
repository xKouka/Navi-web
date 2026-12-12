"use client";
import type { User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { type Producto } from "./formato";
import { supabase } from "./supabase";

export interface LineaCarrito {
  codigo: string;
  cantidad: number;
}
export interface Aviso {
  id: number;
  texto: string;
  accion?: { texto: string; alHacer: () => void };
}

interface Ctx {
  productos: Producto[] | null;
  errorCarga: string | null;
  tasa: number;
  /** Texto del mensaje de WhatsApp que Navi cambió en Navi Caja (null: el original). */
  plantilla: string | null;
  recargar: () => void;
  producto: (codigo: string) => Producto | undefined;

  usuario: User | null;
  sesionLista: boolean;

  carrito: LineaCarrito[];
  lineas: { producto: Producto; cantidad: number }[];
  piezas: number;
  subtotal: number;
  carritoListo: boolean;
  agregar: (codigo: string, cantidad?: number) => void;
  cambiar: (codigo: string, cantidad: number) => void;
  quitar: (codigo: string) => void;
  vaciar: () => void;

  esFavorito: (codigo: string) => boolean;
  favoritos: string[];
  alternarFavorito: (codigo: string) => void;

  carritoAbierto: boolean;
  abrirCarrito: () => void;
  cerrarCarrito: () => void;

  aviso: Aviso | null;
  avisar: (texto: string, accion?: Aviso["accion"]) => void;
}

const TiendaCtx = createContext<Ctx | null>(null);
const CARRITO = "navi-web:carrito";
const FAVORITOS = "navi-web:favoritos";

function leer<T>(clave: string, base: T): T {
  if (typeof window === "undefined") return base;
  try {
    const v = localStorage.getItem(clave);
    return v ? (JSON.parse(v) as T) : base;
  } catch {
    return base;
  }
}

const sinSuscripcion = () => () => {};

export function Tienda({ children }: { children: ReactNode }) {
  // El carrito y los favoritos viven en este navegador: se muestran solo después de cargar la página.
  const montado = useSyncExternalStore(sinSuscripcion, () => true, () => false);

  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [tasa, setTasa] = useState(0);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<User | null>(null);
  const [sesionLista, setSesionLista] = useState(false);
  const [carrito, setCarrito] = useState<LineaCarrito[]>(() => leer(CARRITO, []));
  const [favs, setFavs] = useState<string[]>(() => leer(FAVORITOS, []));
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [plantilla, setPlantilla] = useState<string | null>(null);
  const recargar = useCallback(() => {
    // Si falla, el mensaje usa el texto original: no detiene la tienda.
    supabase.rpc("mensaje_tienda").then(({ data, error }) => !error && setPlantilla(typeof data === "string" && data.trim() ? data : null));
    Promise.all([supabase.rpc("catalogo"), supabase.rpc("tasa_tienda")]).then(([c, t]) => {
      if (c.error || t.error) {
        setErrorCarga("No pudimos cargar la tienda. Revisa tu conexión y vuelve a intentar.");
        return;
      }
      setErrorCarga(null);
      setProductos(
        (c.data as Producto[]).map((p) => ({ ...p, precio: Number(p.precio), stock: Number(p.stock) })),
      );
      const fila = (t.data as { tasa: number }[])[0];
      setTasa(Number(fila?.tasa) || 0);
    });
  }, []);

  useEffect(() => {
    recargar();
    // El stock cambia cuando alguien compra: se actualiza al volver a la pestaña.
    const alVolver = () => document.visibilityState === "visible" && recargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [recargar]);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUsuario(sesion?.user ?? null);
      setSesionLista(true);
      if (!sesion) setFavs(leer(FAVORITOS, []));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Al entrar, los favoritos guardados en este navegador pasan a la cuenta.
  const usuarioId = usuario?.id;
  useEffect(() => {
    if (!usuarioId) return;
    let vivo = true;
    (async () => {
      const locales = leer<string[]>(FAVORITOS, []);
      const { data } = await supabase.from("favoritos").select("codigo").order("creado_el", { ascending: false });
      const enCuenta = (data ?? []).map((r: { codigo: string }) => r.codigo);
      const faltan = locales.filter((c) => !enCuenta.includes(c));
      for (const codigo of faltan) await supabase.from("favoritos").insert({ codigo });
      if (!vivo) return;
      localStorage.removeItem(FAVORITOS);
      setFavs([...faltan, ...enCuenta]);
    })();
    return () => {
      vivo = false;
    };
  }, [usuarioId]);

  useEffect(() => {
    if (montado) localStorage.setItem(CARRITO, JSON.stringify(carrito));
  }, [carrito, montado]);

  const porCodigo = useMemo(() => new Map((productos ?? []).map((p) => [p.codigo, p])), [productos]);
  const producto = useCallback((codigo: string) => porCodigo.get(codigo), [porCodigo]);

  const avisar = useCallback((texto: string, accion?: Aviso["accion"]) => {
    if (temporizador.current) clearTimeout(temporizador.current);
    setAviso({ id: Date.now(), texto, accion });
    temporizador.current = setTimeout(() => setAviso(null), 3200);
  }, []);

  const agregar = useCallback(
    (codigo: string, cantidad = 1) => {
      const p = porCodigo.get(codigo);
      if (!p || p.stock <= 0) {
        avisar("Esa pieza está agotada.");
        return;
      }
      const ya = carrito.find((l) => l.codigo === codigo)?.cantidad ?? 0;
      const nueva = Math.min(ya + cantidad, p.stock);
      if (nueva === ya) {
        avisar(p.stock === 1 ? "Solo queda 1 y ya está en tu carrito." : `Solo quedan ${p.stock} y ya están en tu carrito.`);
        return;
      }
      setCarrito((c) =>
        c.some((l) => l.codigo === codigo)
          ? c.map((l) => (l.codigo === codigo ? { ...l, cantidad: nueva } : l))
          : [...c, { codigo, cantidad: nueva }],
      );
      avisar(nueva - ya < cantidad ? `Agregamos ${nueva - ya}: es lo que queda.` : "Agregado a tu carrito", {
        texto: "Ver carrito",
        alHacer: () => setCarritoAbierto(true),
      });
    },
    [porCodigo, carrito, avisar],
  );

  const cambiar = useCallback(
    (codigo: string, cantidad: number) => {
      const max = porCodigo.get(codigo)?.stock ?? cantidad;
      const n = Math.max(1, Math.min(cantidad, Math.max(max, 1)));
      setCarrito((c) => c.map((l) => (l.codigo === codigo ? { ...l, cantidad: n } : l)));
    },
    [porCodigo],
  );
  const quitar = useCallback((codigo: string) => setCarrito((c) => c.filter((l) => l.codigo !== codigo)), []);
  const vaciar = useCallback(() => setCarrito([]), []);

  const lineas = useMemo(
    () =>
      carrito
        .map((l) => ({ producto: porCodigo.get(l.codigo), cantidad: l.cantidad }))
        .filter((l): l is { producto: Producto; cantidad: number } => !!l.producto),
    [carrito, porCodigo],
  );
  const piezas = lineas.reduce((s, l) => s + l.cantidad, 0);
  const subtotal = lineas.reduce((s, l) => s + l.cantidad * l.producto.precio, 0);

  const alternarFavorito = useCallback(
    (codigo: string) => {
      const quitarlo = favs.includes(codigo);
      const nuevos = quitarlo ? favs.filter((c) => c !== codigo) : [codigo, ...favs];
      setFavs(nuevos);
      if (usuarioId) {
        const op = quitarlo
          ? supabase.from("favoritos").delete().eq("codigo", codigo)
          : supabase.from("favoritos").insert({ codigo });
        op.then(({ error }) => {
          if (error) {
            setFavs(favs);
            avisar("No pudimos guardar tu favorito. Prueba otra vez.");
          }
        });
      } else {
        localStorage.setItem(FAVORITOS, JSON.stringify(nuevos));
      }
      avisar(quitarlo ? "Quitado de favoritos" : "Guardado en favoritos");
    },
    [favs, usuarioId, avisar],
  );
  const esFavorito = useCallback((codigo: string) => favs.includes(codigo), [favs]);

  const valor: Ctx = {
    productos,
    errorCarga,
    tasa,
    plantilla,
    recargar,
    producto,
    usuario,
    sesionLista,
    carrito,
    lineas,
    piezas,
    subtotal,
    carritoListo: montado,
    agregar,
    cambiar,
    quitar,
    vaciar,
    esFavorito,
    favoritos: favs,
    alternarFavorito,
    carritoAbierto,
    abrirCarrito: () => setCarritoAbierto(true),
    cerrarCarrito: () => setCarritoAbierto(false),
    aviso,
    avisar,
  };

  if (!montado) {
    return (
      <div className="arranque" aria-hidden>
        <span className="marca">Navi</span>
      </div>
    );
  }
  return <TiendaCtx.Provider value={valor}>{children}</TiendaCtx.Provider>;
}

export function useTienda(): Ctx {
  const c = useContext(TiendaCtx);
  if (!c) throw new Error("useTienda fuera de <Tienda>");
  return c;
}
