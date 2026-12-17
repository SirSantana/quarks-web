// Textos, enlaces y datos estructurados del perfil de un taller.
import { SITE_URL, horarioSemana, limpiarServicio, nombreLocalidad, SERVICIOS, normalizar } from "@/src/Components/HomeV2/utilsTaller";

export const TIPOS = {
  Almacen: { label: "Almacén de repuestos", schema: "AutoPartsStore" },
  "Mecanico a Domicilio": { label: "Mecánico a domicilio", schema: "AutoRepair" },
};
export const tipoTaller = (tipo) => TIPOS[tipo] || { label: "Taller mecánico", schema: "AutoRepair" };

export const serviciosLimpios = (data) => [...new Set((data?.categorias || []).map(limpiarServicio).filter(Boolean))];

// Servicios del taller que tienen página propia en Quarks (para enlazarlos)
export const serviciosConPagina = (data) => {
  const cats = (data?.categorias || []).map(normalizar);
  return SERVICIOS.filter((s) => cats.some((c) => s.claves.some((k) => c.includes(k))));
};

export const enlaceServicio = (s) => `/explore/talleres/carro/${encodeURI(s.slug)}/bogota`;

export const zona = (data) => [nombreLocalidad(data?.localidad), data?.ciudad || "Bogotá"].filter(Boolean).join(", ");

// "Lunes a viernes: 8 a. m. a 6 p. m.; sábado: 8:30 a. m. a 1 p. m.; domingo: cerrado"
export function horarioEnTexto(horario) {
  const semana = horarioSemana(horario);
  if (semana.every((d) => d.tipo === "desconocido")) return "";
  const grupos = [];
  for (const d of semana) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.texto === d.texto) ultimo.dias.push(d.nombre);
    else grupos.push({ texto: d.texto, dias: [d.nombre] });
  }
  return grupos
    .map((g, i) => {
      const dias = g.dias.length > 2 ? `${g.dias[0]} a ${g.dias[g.dias.length - 1].toLowerCase()}` : g.dias.join(" y ").replace(/ y (\w)/, (m, l) => ` y ${l.toLowerCase()}`);
      const etiqueta = i === 0 ? dias : dias.charAt(0).toLowerCase() + dias.slice(1);
      return `${etiqueta}: ${g.texto.charAt(0).toLowerCase() + g.texto.slice(1)}`;
    })
    .join("; ");
}

export function descripcionSeo(data) {
  const servicios = serviciosLimpios(data).slice(0, 5).join(", ").toLowerCase();
  const tipo = tipoTaller(data?.tipo).label.toLowerCase();
  const lugar = data?.tipo === "Mecanico a Domicilio" ? "con servicio a domicilio en Bogotá" : `en ${data?.direccion ? data.direccion + ", " : ""}${zona(data)}`;
  return `${data?.nombre}, ${tipo} ${lugar}. ${servicios ? `Servicios: ${servicios}.` : ""} Mira su horario, opiniones y escríbele por WhatsApp.`
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

export const enlaceRed = (valor, red) => {
  if (!valor) return null;
  const v = String(valor).trim();
  if (/^https?:\/\//i.test(v)) return v;
  const usuario = v.replace(/^@/, "");
  return red === "instagram" ? `https://www.instagram.com/${usuario}` : red === "facebook" ? `https://www.facebook.com/${usuario}` : `https://${v}`;
};

export const enlaceComoLlegar = (data) =>
  data?.urltallermaps ||
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data?.nombre} ${data?.direccion || ""} ${data?.ciudad || "Bogotá"}`)}`;

export function coordenadas(data) {
  if (Array.isArray(data?.coordenadas) && data.coordenadas.length === 2) return data.coordenadas.map(Number);
  const m = data?.ubicacionmaps?.match(/!3d(-?\d+\.\d+).*?!2d(-?\d+\.\d+)|!2d(-?\d+\.\d+)!3d(-?\d+\.\d+)/);
  if (m) return m[1] ? [Number(m[1]), Number(m[2])] : [Number(m[4]), Number(m[3])];
  if (data?.lat && data?.lng) return [Number(data.lat), Number(data.lng)];
  return null;
}

export function preguntasFrecuentes(data) {
  const n = data?.nombre;
  const lista = [];
  if (data?.direccion && data?.tipo !== "Mecanico a Domicilio")
    lista.push({ p: `¿Dónde queda ${n}?`, r: `${n} está en ${data.direccion}, ${zona(data)}.` });
  if (data?.tipo === "Mecanico a Domicilio")
    lista.push({ p: `¿${n} atiende a domicilio?`, r: `Sí. ${n} es un mecánico a domicilio que atiende en Bogotá y sus alrededores.` });
  const horario = horarioEnTexto(data?.horario);
  if (horario) lista.push({ p: `¿Cuál es el horario de ${n}?`, r: `${horario}. En festivos confirma por WhatsApp antes de ir.` });
  const servicios = serviciosLimpios(data);
  if (servicios.length) lista.push({ p: `¿Qué servicios ofrece ${n}?`, r: `${servicios.join(", ")}.` });
  if (Number(data?.promediocalificacionesmaps) > 0)
    lista.push({
      p: `¿Qué calificación tiene ${n}?`,
      r: `Tiene una calificación de ${String(data.promediocalificacionesmaps).replace(".", ",")} de 5 en Google Maps${
        data?.numerocalificacionesmaps ? `, con ${data.numerocalificacionesmaps} opiniones` : ""
      }.`,
    });
  lista.push({
    p: `¿Cómo contacto a ${n}?`,
    r: `Escríbele por WhatsApp o llámalo desde los botones de esta página. Si necesitas una cita, usa la opción “Agendar una cita”.`,
  });
  return lista;
}

// ── Datos estructurados (schema.org) ──
const DIA_SCHEMA = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const a24 = (str = "") => {
  const [hora, periodo] = str.trim().split(/\s+/);
  let [h, m] = hora.split(":").map(Number);
  if (/pm/i.test(periodo) && h !== 12) h += 12;
  if (/am/i.test(periodo) && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${String(m || 0).padStart(2, "0")}`;
};

export function jsonLdTaller(data, url) {
  const tipo = tipoTaller(data?.tipo);
  const coords = coordenadas(data);
  const horarios = horarioSemana(data?.horario)
    .filter((d) => d.tipo === "rango")
    .map((d) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DIA_SCHEMA[d.dia], opens: a24(d.abre), closes: a24(d.cierra) }));
  const sameAs = [enlaceRed(data?.facebook, "facebook"), enlaceRed(data?.instagram, "instagram"), enlaceRed(data?.paginaweb, "web")].filter(Boolean);

  const negocio = {
    "@type": tipo.schema,
    "@id": `${url}#negocio`,
    name: data?.nombre,
    url,
    description: descripcionSeo(data),
    ...(data?.fotoperfil ? { image: data.fotoperfil } : {}),
    ...(data?.direccion && data?.tipo !== "Mecanico a Domicilio"
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: data.direccion,
            addressLocality: data?.ciudad || "Bogotá",
            addressRegion: data?.ciudad === "Bogotá" || !data?.ciudad ? "Bogotá D.C." : undefined,
            addressCountry: "CO",
          },
        }
      : {}),
    ...(data?.tipo === "Mecanico a Domicilio" ? { areaServed: { "@type": "City", name: "Bogotá" } } : {}),
    ...(coords ? { geo: { "@type": "GeoCoordinates", latitude: coords[0], longitude: coords[1] } } : {}),
    ...(data?.telefono ? { telephone: `${data?.indicativo || "+57"} ${data.telefono}` } : {}),
    ...(horarios.length ? { openingHoursSpecification: horarios } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(serviciosLimpios(data).length ? { knowsAbout: serviciosLimpios(data) } : {}),
  };

  const principal = serviciosConPagina(data)[0];
  const pasos = [
    { name: "Inicio", item: `${SITE_URL}/` },
    ...(principal ? [{ name: `Talleres de ${principal.label.toLowerCase()}`, item: `${SITE_URL}${enlaceServicio(principal)}` }] : []),
    { name: data?.nombre, item: url },
  ];
  const migas = {
    "@type": "BreadcrumbList",
    itemListElement: pasos.map((p, i) => ({ "@type": "ListItem", position: i + 1, ...p })),
  };

  const faq = {
    "@type": "FAQPage",
    mainEntity: preguntasFrecuentes(data).map((f) => ({ "@type": "Question", name: f.p, acceptedAnswer: { "@type": "Answer", text: f.r } })),
  };

  return { "@context": "https://schema.org", "@graph": [negocio, migas, faq] };
}
