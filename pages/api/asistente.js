// Recibe el problema del carro y crea el diagnóstico en estado "pending".
// El análisis con IA lo dispara la página del diagnóstico (POST /api/diagnostico/process),
// así la función no se corta en Vercel antes de terminar.
import { supabaseAdmin } from "@/src/lib/diagnosticosServer";
import { ocultarDatos, slugDeTexto } from "@/src/Components/Diagnostico/diagnosticoData";

const MIN_CARACTERES = 15;
const MAX_CARACTERES = 400;

// Límites para cuidar el costo de la IA
const POR_IP_HORA = 5; // por persona (mejor esfuerzo: cada instancia de Vercel lleva su conteo)
const TOTAL_HORA = 60; // para todo el sitio (se cuenta en Supabase)

const usosPorIp = new Map();
function superaLimiteIp(ip) {
  const ahora = Date.now();
  const recientes = (usosPorIp.get(ip) || []).filter((t) => ahora - t < 60 * 60 * 1000);
  if (recientes.length >= POR_IP_HORA) {
    usosPorIp.set(ip, recientes);
    return true;
  }
  recientes.push(ahora);
  usosPorIp.set(ip, recientes);
  if (usosPorIp.size > 5000) usosPorIp.clear();
  return false;
}

const ipDe = (req) => String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método no permitido" });
  }

  try {
    const { mensaje, userId } = req.body || {};
    const texto = ocultarDatos(String(mensaje || "").replace(/\s+/g, " ").trim());

    if (texto.length < MIN_CARACTERES) {
      return res.status(400).json({ error: `Cuéntanos un poco más del problema (mínimo ${MIN_CARACTERES} caracteres).` });
    }
    if (texto.length > MAX_CARACTERES) {
      return res.status(400).json({ error: `El problema puede tener máximo ${MAX_CARACTERES} caracteres.` });
    }

    const slug = slugDeTexto(texto);
    if (!slug) return res.status(400).json({ error: "Describe el problema con palabras." });

    const supabase = supabaseAdmin();

    // Si alguien ya preguntó lo mismo, se reutiliza ese diagnóstico (no cuenta para el límite)
    const { data: existente } = await supabase.from("diagnostics").select("slug, status").eq("slug", slug).maybeSingle();
    if (existente) return res.status(200).json(existente);

    if (superaLimiteIp(ipDe(req))) {
      return res.status(429).json({ error: "Hiciste varios diagnósticos seguidos. Intenta de nuevo en un rato." });
    }

    const haceUnaHora = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await supabase.from("diagnostics").select("id", { count: "exact", head: true }).gte("fecha", haceUnaHora);
    if ((count || 0) >= TOTAL_HORA) {
      return res.status(429).json({ error: "Estamos recibiendo muchos diagnósticos. Intenta de nuevo en unos minutos." });
    }

    const { error } = await supabase.from("diagnostics").insert({
      slug,
      mensaje_usuario: texto,
      user_id: userId || null,
      status: "pending",
    });
    // Si dos personas enviaron lo mismo al mismo tiempo, el segundo insert falla: se usa el que ya existe
    if (error) {
      const { data: otro } = await supabase.from("diagnostics").select("slug, status").eq("slug", slug).maybeSingle();
      if (otro) return res.status(200).json(otro);
      throw error;
    }

    return res.status(202).json({ slug, status: "pending" });
  } catch (err) {
    console.error("Error creando diagnóstico:", err);
    return res.status(500).json({ error: "No pudimos crear el diagnóstico. Intenta de nuevo." });
  }
}
