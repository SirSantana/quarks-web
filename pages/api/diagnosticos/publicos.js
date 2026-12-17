// Lista pública de diagnósticos terminados (para /diagnosticos y "Cargar más")
import { diagnosticosRecientes } from "@/src/lib/diagnosticosServer";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método no permitido" });
  }
  try {
    const porPagina = Math.min(Math.max(parseInt(req.query.porPagina || "24", 10) || 24, 1), 48);
    const pagina = Math.max(parseInt(req.query.page || "1", 10) || 1, 1);
    const { items, total } = await diagnosticosRecientes({ limite: porPagina, desde: (pagina - 1) * porPagina });
    res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate");
    return res.status(200).json({
      page: pagina,
      perPage: porPagina,
      total,
      totalPages: Math.max(Math.ceil(total / porPagina), 1),
      data: items,
    });
  } catch (error) {
    console.error("Error al obtener diagnósticos:", error);
    return res.status(500).json({ error: "Error al obtener diagnósticos" });
  }
}
