// Datos de la tienda y formatos. Los precios se guardan en dólares y se muestran primero en bolívares a la tasa BCV.

export const WHATSAPP = "584147792548";
export const WHATSAPP_VISIBLE = "+58 414-779 2548";
export const INSTAGRAM = "navi_accs";
export const ZONAS = ["Porlamar", "Pampatar", "Los Robles", "El Valle", "UNIMAR"] as const;
export const METODOS = ["Pago Móvil", "Transferencia", "Binance", "Efectivo"] as const;
export type Metodo = (typeof METODOS)[number];
export type Entrega = "Margarita" | "Nacional";

export interface Producto {
  codigo: string;
  categoria: string;
  descripcion: string;
  color: string | null;
  material: string | null;
  precio: number;
  foto: string | null;
  stock: number;
  creado_el: string | null;
}

export interface ItemPedido {
  codigo: string;
  descripcion: string;
  cantidad: number;
  precio: number;
}

export interface PedidoWeb {
  id: string;
  numero: string;
  nombre: string;
  whatsapp: string;
  entrega: Entrega;
  zona: string;
  direccion: string;
  metodo: Metodo;
  nota: string;
  items: ItemPedido[];
  total: number;
  tasa: number;
  total_bs: number;
  estado: "Esperando" | "Confirmado" | "Cancelado";
  aparta_hasta: string;
  creado_el: string;
}

/** 5635.92 → «5.635,92» */
export function num(n: number, decimales = 2): string {
  const signo = n < 0 ? "-" : "";
  const [entero, dec] = Math.abs(n).toFixed(decimales).split(".");
  return signo + entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (dec ? "," + dec : "");
}
export const redondear = (n: number) => Math.round(n * 100) / 100;
export const enBs = (usd: number, tasa: number) => redondear(usd * tasa);
export const fmtBs = (bs: number) => `${num(bs)} Bs`;
export const fmtUsd = (usd: number) => `$${usd.toFixed(2)}`;
export const fmtTasa = (tasa: number) => num(tasa);

const CATEGORIAS: Record<string, string> = {
  ARETES: "Aretes",
  "EAR CUFF": "Ear cuffs",
  ANILLOS: "Anillos",
  COLLAR: "Collares",
  COLLARES: "Collares",
  JUEGO: "Juegos",
  JUEGOS: "Juegos",
  ARGOLLAS: "Argollas",
  BRAZALETES: "Brazaletes",
  PULSERAS: "Pulseras",
};
export function nombreCategoria(c: string | null | undefined): string {
  if (!c) return "Otros";
  const k = c.trim().toUpperCase();
  return CATEGORIAS[k] ?? k.charAt(0) + k.slice(1).toLowerCase();
}

/** Nombre de la pieza tal como lo escribe Navi Caja, con la primera letra en mayúscula. */
export function nombrePieza(p: Pick<Producto, "descripcion">): string {
  const d = (p.descripcion || "").trim();
  return d ? d.charAt(0).toUpperCase() + d.slice(1) : "Pieza";
}

const NAVI_CAJA = "https://navi-caja.vercel.app";
export function fotoUrl(f: string | null | undefined): string | null {
  if (!f) return null;
  if (f.startsWith("data:image/") || f.startsWith("https://")) return f;
  if (f.startsWith("/")) return NAVI_CAJA + f;
  return null;
}

export function textoStock(stock: number): string {
  if (stock <= 0) return "Agotado";
  if (stock === 1) return "Queda 1";
  return `Quedan ${stock}`;
}

const SEMANA = 7 * 24 * 60 * 60 * 1000;
export const esNuevo = (p: Producto) => !!p.creado_el && Date.now() - new Date(p.creado_el).getTime() < SEMANA;

/** Orden «Más nuevos»: primero lo agregado más reciente; lo más viejo, por código. */
export function porNuevos(a: Producto, b: Producto): number {
  const ta = a.creado_el ? new Date(a.creado_el).getTime() : 0;
  const tb = b.creado_el ? new Date(b.creado_el).getTime() : 0;
  if (ta !== tb) return tb - ta;
  return b.codigo.localeCompare(a.codigo);
}

export function enlaceWhatsApp(texto: string): string {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

export function textoEntrega(p: Pick<PedidoWeb, "entrega" | "zona">): string {
  return p.entrega === "Margarita" ? `Entrega en Margarita${p.zona ? ` (${p.zona})` : ""}` : "Envío nacional por MRW o Zoom";
}

/** Texto original del mensaje; Navi lo puede cambiar en Navi Caja > Ajustes > Textos de WhatsApp. */
export const MENSAJE_ORIGINAL = [
  "¡Hola Navi! Quiero hacer este pedido:",
  "",
  "Pedido {numero}",
  "{piezas}",
  "",
  "Total: {total}",
  "Entrega: {entrega}",
  "",
  "Nombre: {nombre}",
  "WhatsApp: {whatsapp}",
  "Dirección: {direccion}",
  "Pago: {pago}",
  "Nota: {nota}",
].join("\n");

/** Llena los campos {así}. Una línea cuyos campos quedan todos vacíos se quita. */
export function rellenar(plantilla: string, valores: Record<string, string | null | undefined>): string {
  return plantilla
    .replace(/\r/g, "")
    .split("\n")
    .flatMap((l) => {
      const usados = [...l.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => k in valores);
      if (usados.length && usados.every((k) => !(valores[k] ?? "").trim())) return [];
      return [l.replace(/\{(\w+)\}/g, (m, k: string) => (k in valores ? (valores[k] ?? "") : m))];
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** El mensaje que el cliente le manda a Navi por WhatsApp. */
export function mensajePedido(p: PedidoWeb, plantilla?: string | null): string {
  return rellenar(plantilla?.trim() ? plantilla : MENSAJE_ORIGINAL, {
    numero: p.numero,
    piezas: p.items.map((i) => `• ${i.cantidad} × ${i.descripcion} — ${fmtBs(enBs(i.precio * i.cantidad, p.tasa))}`).join("\n"),
    total: `${fmtBs(p.total_bs)} (${fmtUsd(p.total)} a tasa BCV ${fmtTasa(p.tasa)})`,
    entrega:
      p.entrega === "Margarita"
        ? `en Margarita${p.zona ? `, ${p.zona}` : ""} (el costo lo cuadramos por aquí)`
        : "envío nacional por MRW o Zoom (lo pago al retirar)",
    nombre: p.nombre,
    whatsapp: p.whatsapp,
    direccion: p.direccion,
    pago: p.metodo,
    nota: p.nota,
  });
}

export function fechaCorta(iso: string): string {
  return new Date(iso).toLocaleDateString("es-VE", { day: "numeric", month: "short", year: "numeric" });
}
export function horaCorta(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-VE", { hour: "numeric", minute: "2-digit" });
}

/** Estado que ve el cliente: un pedido esperando cuyo apartado venció se muestra como vencido. */
export function estadoCliente(p: Pick<PedidoWeb, "estado" | "aparta_hasta">): { texto: string; tono: "espera" | "ok" | "no" } {
  if (p.estado === "Confirmado") return { texto: "Confirmado", tono: "ok" };
  if (p.estado === "Cancelado") return { texto: "Cancelado", tono: "no" };
  if (new Date(p.aparta_hasta).getTime() < Date.now()) return { texto: "Apartado vencido", tono: "no" };
  return { texto: "Esperando confirmación", tono: "espera" };
}
