// Catálogo completo de repuestos en formato compacto. La lista /repuestos lo pide después de mostrar los primeros.
import { todosLosRepuestos, resumen } from "@/src/Components/Repuestos/catalogo";
import { compactar } from "@/src/Components/Repuestos/repuestosUtils";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
  res.status(200).json(todosLosRepuestos().map((p) => compactar(resumen(p))));
}
