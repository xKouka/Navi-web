"use client";
import { enBs, fmtBs, fmtTasa, fmtUsd, nombrePieza } from "@/lib/formato";
import { useTienda } from "@/lib/tienda";
import { Foto } from "./Foto";

export function Pasos({ actual }: { actual: 1 | 2 | 3 }) {
  const nombres = ["Entrar", "Entrega y pago", "Confirmar por WhatsApp"];
  return (
    <ol className="pasos" aria-label="Pasos del pedido">
      {nombres.map((n, i) => (
        <li key={n} style={{ display: "contents" }}>
          {i > 0 && <span className="paso-sep" aria-hidden />}
          <span className={`paso ${i + 1 === actual ? "actual" : i + 1 < actual ? "hecho" : ""}`} aria-current={i + 1 === actual ? "step" : undefined}>
            <b>{i + 1 < actual ? "✓" : i + 1}</b>
            {n}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** «Tu pedido» al lado del formulario: piezas, total en Bs y en dólares. */
export function Resumen({ children }: { children?: React.ReactNode }) {
  const { lineas, subtotal, tasa, abrirCarrito, piezas } = useTienda();
  return (
    <aside className="tarjeta-blanca resumen" aria-label="Tu pedido">
      <div className="resumen-cabeza">
        <h2 style={{ fontSize: 18 }}>Tu pedido</h2>
        <button type="button" className="enlace" onClick={abrirCarrito}>
          Editar
        </button>
      </div>
      <p className="tenue">{piezas === 1 ? "1 pieza" : `${piezas} piezas`}</p>
      {lineas.map(({ producto: p, cantidad }) => (
        <div key={p.codigo} className="resumen-linea">
          <Foto producto={p} />
          <div>
            <strong>{nombrePieza(p)}</strong>
            <span>
              {cantidad} × {fmtBs(enBs(p.precio, tasa))}
            </span>
          </div>
          <strong>{fmtBs(enBs(p.precio * cantidad, tasa))}</strong>
        </div>
      ))}
      <div className="resumen-total">
        <div className="total-fila">
          <span>Total</span>
          <strong>{fmtBs(enBs(subtotal, tasa))}</strong>
        </div>
        <p className="total-usd">
          {fmtUsd(subtotal)} · tasa BCV {fmtTasa(tasa)} Bs por dólar
        </p>
        <p className="nota" style={{ marginTop: 8 }}>
          La entrega o el envío se cuadran contigo por WhatsApp.
        </p>
      </div>
      {children}
    </aside>
  );
}
