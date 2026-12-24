// Ayudas para las respuestas de los talleres a una cotización.
import { SITE_URL } from "@/src/Components/HomeV2/utilsTaller";
import { urgenciaLabel } from "./cotizarData";

export const DISPONIBILIDAD = [
  { id: "hoy", label: "Hoy" },
  { id: "manana", label: "Mañana" },
  { id: "semana", label: "Esta semana" },
  { id: "proxima", label: "La próxima semana" },
];
export const disponibilidadLabel = (id) => DISPONIBILIDAD.find((d) => d.id === id)?.label || "";

export const enlaceResponder = (token) => `${SITE_URL}/responder/${token}`;
export const rutaMisCotizaciones = (token) => `/mis-cotizaciones/${token}`;
export const enlaceMisCotizaciones = (token) => `${SITE_URL}${rutaMisCotizaciones(token)}`;

// 150000 -> "$150.000" (sin depender del formato del navegador, para que servidor y cliente coincidan)
export function pesos(n) {
  if (n === null || n === undefined || n === "") return "";
  return "$" + String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// "150.000" o "$ 150.000" -> 150000 (o null si está vacío)
export function leerPesos(texto) {
  const d = String(texto || "").replace(/\D/g, "");
  return d ? Number(d) : null;
}

// Muestra lo que el usuario escribe con puntos de miles
export const formatearPesosEscritos = (texto) => {
  const d = String(texto || "").replace(/\D/g, "").slice(0, 9);
  return d ? d.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";
};

// Resumen de una respuesta en una línea
export function resumenRespuesta(r) {
  if (!r) return "";
  if (r.tipo === "precio") return r.precioHasta && r.precioHasta !== r.precioDesde ? `Entre ${pesos(r.precioDesde)} y ${pesos(r.precioHasta)}` : `Desde ${pesos(r.precioDesde)}`;
  return r.valorRevision ? `Revisión: ${pesos(r.valorRevision)}` : "Revisión gratis";
}

export const carroDe = (s) => [s?.marca !== "Otra" && s?.marca, s?.modelo, s?.anio].filter(Boolean).join(" ");
export const urgenciaDe = (s) => urgenciaLabel(s?.urgencia);

// Enlace de WhatsApp a un taller con un texto ya escrito
export function whatsappTaller(taller, texto) {
  const propio = String(taller?.whatsapp || taller?.telefono || "").replace(/\D/g, "");
  if (!propio) return null;
  const indicativo = String(taller?.indicativo || "+57").replace(/\D/g, "") || "57";
  const numero = propio.length > 10 ? propio : `${indicativo}${propio}`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
