// Estado y contenido de un diagnóstico. Lo consulta la página mientras la IA trabaja.
// Usa la llave privada de Supabase: con la pública la tabla responde "no encontrado".
import { datosPaginaDiagnostico } from "@/src/lib/diagnosticosServer";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método no permitido" });
  }

  try {
    const slug = String(req.query.slug || "");
    if (!slug) return res.status(400).json({ error: "Slug requerido" });

    const datos = await datosPaginaDiagnostico(slug);
    if (!datos) return res.status(404).json({ error: "Diagnóstico no encontrado", status: "not_found" });

    res.setHeader("Cache-Control", datos.diagnostico.status === "done" ? "public, s-maxage=3600, stale-while-revalidate" : "no-store");
    return res.status(200).json(datos);
  } catch (err) {
    console.error("Error obteniendo diagnóstico:", err);
    return res.status(500).json({ error: "Error interno" });
  }
}
