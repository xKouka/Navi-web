import type { Metadata } from "next";
import { Suspense } from "react";
import { VistaTienda } from "./vista";

export const metadata: Metadata = { title: "Catálogo" };

export default function PaginaTienda() {
  return (
    <Suspense fallback={null}>
      <VistaTienda />
    </Suspense>
  );
}
