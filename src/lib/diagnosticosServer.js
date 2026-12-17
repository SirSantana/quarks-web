// Solo servidor: lee los diagnósticos de Supabase con la llave privada.
// (La llave pública no puede leer la tabla "diagnostics" por sus reglas de acceso.)
import { createClient } from "@supabase/supabase-js";
import { SERVICIOS_PAGINA } from "@/src/Components/Servicios/serviciosData";
import { serviciosDeDiagnostico, ocultarDatos } from "@/src/Components/Diagnostico/diagnosticoData";
import { talleresDeServicio } from "@/src/lib/talleresServicio";

let cliente = null;
export function supabaseAdmin() {
  if (!cliente) {
    cliente = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cliente;
}

const CAMPOS = "slug, status, mensaje_usuario, diagnostico, causas, soluciones, faqs, precios, servicios, car_make, car_model, car_year, city, country, fecha";

// Solo lo que la página puede mostrar (nunca el user_id)
const limpio = (d) => ({
  slug: d.slug,
  status: d.status || "pending",
  mensaje_usuario: ocultarDatos(d.mensaje_usuario || ""),
  diagnostico: d.diagnostico || null,
  causas: Array.isArray(d.causas) ? d.causas : [],
  soluciones: Array.isArray(d.soluciones) ? d.soluciones : [],
  faqs: Array.isArray(d.faqs) ? d.faqs.filter((f) => f?.q && f?.a) : [],
  precios: Array.isArray(d.precios) ? d.precios : [],
  servicios: Array.isArray(d.servicios) ? d.servicios : [],
  car_make: d.car_make || null,
  car_model: d.car_model || null,
  car_year: d.car_year ? String(d.car_year) : null,
  city: d.city || null,
  country: d.country || null,
  fecha: d.fecha || null,
});

export async function obtenerDiagnostico(slug) {
  const { data, error } = await supabaseAdmin().from("diagnostics").select(CAMPOS).eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data ? limpio(data) : null;
}

// Diagnóstico + páginas de servicio relacionadas + talleres que pueden atenderlo
export async function datosPaginaDiagnostico(slug) {
  const diagnostico = await obtenerDiagnostico(slug);
  if (!diagnostico) return null;
  if (diagnostico.status !== "done") return { diagnostico, servicios: [], talleres: [] };

  const servicios = serviciosDeDiagnostico(diagnostico.servicios);
  const completos = servicios.map((s) => SERVICIOS_PAGINA.find((x) => x.slug === s.slug)).filter(Boolean);
  // Talleres de los dos servicios principales, sin repetir; primero los mejor calificados
  const listas = await Promise.all(completos.slice(0, 2).map((s) => talleresDeServicio(s)));
  const porId = new Map();
  listas.flat().forEach((t) => !porId.has(t.id) && porId.set(t.id, t));
  const talleres = [...porId.values()]
    .sort((a, b) => (b.promediocalificacionesmaps || 0) - (a.promediocalificacionesmaps || 0) || (b.fotoperfil ? 1 : 0) - (a.fotoperfil ? 1 : 0))
    .slice(0, 6);

  return { diagnostico, servicios, talleres };
}

// Diagnósticos terminados, del más reciente al más antiguo
// (los de muy poco contenido no se listan; por eso se piden algunos de más)
export async function diagnosticosRecientes({ limite = 6, desde = 0 } = {}) {
  const { data, error, count } = await supabaseAdmin()
    .from("diagnostics")
    .select("slug, mensaje_usuario, diagnostico, servicios, car_make, car_model, car_year, fecha", { count: "exact" })
    .eq("status", "done")
    .not("diagnostico", "is", null)
    .order("fecha", { ascending: false })
    .range(desde, desde + limite * 2 - 1);
  if (error) throw error;
  return {
    total: count || 0,
    items: (data || [])
      .filter((d) => (d.diagnostico || "").length >= 150)
      .slice(0, limite)
      .map((d) => ({
      slug: d.slug,
      mensaje_usuario: ocultarDatos(d.mensaje_usuario || ""),
      resumen: (d.diagnostico || "").slice(0, 180),
      servicios: Array.isArray(d.servicios) ? d.servicios.slice(0, 3) : [],
      vehiculo: [d.car_make, d.car_model, d.car_year].filter(Boolean).join(" "),
      fecha: d.fecha || null,
    })),
  };
}
