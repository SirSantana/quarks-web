// Talleres sugeridos para "Cotiza con varios talleres".
// GET /api/cotizar/talleres?servicio=frenos&localidad=Kennedy&excluir=userName&lat=4.6&lng=-74.1
// Filtra por servicio (solo talleres que lo ofrecen) y ordena por cercanía a la zona elegida
// y luego por calificación en Google.
import { talleresDeServicio } from "@/src/lib/talleresServicio";
import { servicioPorSlug } from "@/src/Components/Servicios/serviciosData";
import { distanciaKm } from "@/src/Components/HomeV2/utilsTaller";
import { todosLosTalleres } from "@/src/lib/talleresTodos";

// Centro aproximado de cada localidad, a partir de los talleres que tenemos en ella
function centros(lista) {
  const suma = {};
  for (const t of lista) {
    const lat = Number(t.lat);
    const lng = Number(t.lng);
    if (!t.localidad || !lat || !lng) continue;
    suma[t.localidad] ||= { lat: 0, lng: 0, n: 0 };
    suma[t.localidad].lat += lat;
    suma[t.localidad].lng += lng;
    suma[t.localidad].n += 1;
  }
  return Object.fromEntries(Object.entries(suma).map(([l, s]) => [l, { lat: s.lat / s.n, lng: s.lng / s.n }]));
}

const numero = (v) => (v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Método no permitido" });

  const servicio = servicioPorSlug(String(req.query.servicio || ""));
  if (!servicio) return res.status(400).json({ error: "Servicio no válido" });

  const localidad = String(req.query.localidad || "");
  const excluir = String(req.query.excluir || "");
  const lat = numero(req.query.lat);
  const lng = numero(req.query.lng);
  const referencia = centros(await todosLosTalleres())[localidad] || (lat && lng ? { lat, lng } : null);

  const lista = await talleresDeServicio(servicio);
  const talleres = lista
    // Sin id real no se puede registrar la solicitud en la API
    .filter((t) => t.id && t.id !== t.userName && t.userName !== excluir)
    .map((t) => ({ ...t, km: referencia ? distanciaKm(referencia, t) : null }))
    .sort((a, b) => {
      const mismaA = localidad && a.localidad === localidad ? 0 : 1;
      const mismaB = localidad && b.localidad === localidad ? 0 : 1;
      if (mismaA !== mismaB) return mismaA - mismaB;
      if ((a.km == null) !== (b.km == null)) return a.km == null ? 1 : -1;
      if (a.km != null && b.km != null && a.km !== b.km) return a.km - b.km;
      return (b.promediocalificacionesmaps || 0) - (a.promediocalificacionesmaps || 0);
    })
    .slice(0, 8);

  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=3600");
  return res.status(200).json({ servicio: { slug: servicio.slug, label: servicio.label }, talleres });
}
