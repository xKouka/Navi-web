import type { Metadata, Viewport } from "next";
import { Berkshire_Swash, Montserrat } from "next/font/google";
import { Marco } from "@/components/Marco";
import { Tienda } from "@/lib/tienda";
import "./globals.css";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const berkshire = Berkshire_Swash({ variable: "--font-berkshire", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "Navi Accesorios · Catálogo", template: "%s · Navi Accesorios" },
  description: "Bisutería en Isla de Margarita. Elige tus piezas, arma tu pedido y lo confirmamos contigo por WhatsApp.",
};

export const viewport: Viewport = {
  themeColor: "#404235",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${montserrat.variable} ${berkshire.variable}`}>
      <body>
        <Tienda>
          <Marco>{children}</Marco>
        </Tienda>
      </body>
    </html>
  );
}
