# Navi · Tienda web

Catálogo público de Navi Accesorios (Next.js). Lee productos, fotos, precios y stock de Supabase,
el mismo proyecto que usa Navi Caja. Los precios se muestran en bolívares a la tasa BCV del día.

- Los clientes entran con correo y contraseña para pagar.
- El pedido se guarda en Supabase (`crear_pedido_web`), aparta las piezas 24 horas
  y abre WhatsApp con el mensaje listo para Navi.
- Navi Caja muestra el pedido en «Pedidos web» para pasarlo a venta o cancelarlo.

## Desarrollo

1. Copia `.env.example` a `.env.local` y pon la URL y la clave **publicable** de Supabase.
2. `npm install`
3. `npm run dev`
