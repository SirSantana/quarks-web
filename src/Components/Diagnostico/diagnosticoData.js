// Datos y utilidades del diagnóstico con IA (se pueden usar en el navegador y en el servidor)
import { SERVICIOS_PAGINA } from "@/src/Components/Servicios/serviciosData";
import { normalizar } from "@/src/Components/HomeV2/utilsTaller";

// Cada categoría que devuelve la IA apunta a una página de servicio de Quarks.
// Las claves van sin tildes y en minúscula (se comparan con normalizar()).
const SERVICIO_POR_CATEGORIA = {
  "mecanica general": ["taller-mecanico"],
  "mantenimiento preventivo": ["taller-mecanico", "cambio-de-aceite"],
  "revision general": ["taller-mecanico"],
  "pre-compra / revision": ["peritaje"],
  tecnicomecanica: ["cda"],
  "diagnostico general (no electronico)": ["taller-mecanico"],
  diagnostico: ["electronica"],
  "lavado y detallado": ["lujos"],
  detailing: ["lujos"],
  motor: ["motor"],
  "motores diesel": ["motor"],
  "vehiculos pesados": ["taller-mecanico"],
  "sistema de combustible": ["inyeccion"],
  "sistema de escape": ["motor"],
  "sistema de enfriamiento": ["motor"],
  "transmision y embrague": ["clutch", "cajas"],
  frenos: ["frenos"],
  suspension: ["suspension"],
  direccion: ["suspension"],
  "sistemas 4x4 / doble traccion": ["cajas"],
  "electricidad automotriz": ["electricos"],
  "iluminacion (luces)": ["electricos"],
  "aire acondicionado / calefaccion": ["aire-acondicionado"],
  compresor: ["aire-acondicionado"],
  refrigeracion: ["aire-acondicionado"],
  "gas refrigerante": ["aire-acondicionado"],
  ventilacion: ["aire-acondicionado"],
  "diagnostico electronico": ["electronica"],
  ecu: ["electronica"],
  reprogramacion: ["electronica"],
  performance: ["electronica"],
  "modificaciones / tuning": ["electronica", "lujos"],
  "sistemas de seguridad (airbags)": ["electronica"],
  "vehiculos hibridos/electricos": ["electronica"],
  "latoneria y pintura": ["latoneria-y-pintura"],
  "vidrios y carroceria menor": ["latoneria-y-pintura"],
  colision: ["latoneria-y-pintura"],
  chasis: ["latoneria-y-pintura"],
  pdr: ["latoneria-y-pintura"],
  "llantas y rines": ["alineacion-y-balanceo"],
  alineacion: ["alineacion-y-balanceo"],
  balanceo: ["alineacion-y-balanceo"],
  "tapiceria e interiores": ["lujos"],
  "audio y alarmas": ["lujos"],
  "polarizado / peliculas de seguridad": ["lujos"],
  "instalacion de accesorios": ["lujos"],
  "restauracion de vehiculos clasicos": ["latoneria-y-pintura"],
  "cerrajeria automotriz": ["electricos"],
};

// Páginas de servicio de Quarks que corresponden a un diagnóstico (en orden, sin repetir)
export function serviciosDeDiagnostico(categorias = [], max = 3) {
  const slugs = [];
  (categorias || []).forEach((c) => {
    (SERVICIO_POR_CATEGORIA[normalizar(c)] || []).forEach((s) => !slugs.includes(s) && slugs.push(s));
  });
  if (!slugs.length) slugs.push("taller-mecanico");
  return slugs
    .map((s) => SERVICIOS_PAGINA.find((x) => x.slug === s))
    .filter(Boolean)
    .slice(0, max)
    .map(({ slug, label, titulo, icono, claves }) => ({ slug, label, titulo, icono, claves }));
}

// Oculta correos y números de teléfono que la gente a veces escribe en el problema
export const ocultarDatos = (texto = "") =>
  String(texto)
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[correo oculto]")
    .replace(/(\+?\d[\d\s().-]{6,}\d)/g, (m) => (m.replace(/\D/g, "").length >= 7 ? "[número oculto]" : m));

// URL del diagnóstico: sin tildes, minúsculas y guiones ("También" -> "tambien")
export const slugDeTexto = (texto = "") =>
  normalizar(texto)
    .replace(/ñ/g, "n")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 160)
    .replace(/-+$/g, "");

const numero = (v) => (v ? parseInt(String(v).replace(/[^\d]/g, ""), 10) || null : null);

// "150,000 - 280,000 COP" -> { min: 150000, max: 280000 }
export function parsearPrecios(precios = []) {
  const items = (Array.isArray(precios) ? precios : [])
    .map((p) => {
      const m = String(p?.precio || "").match(/(\d[\d.,]*)\s*[-–a]\s*(\d[\d.,]*)/);
      const min = m ? numero(m[1]) : numero(p?.precio);
      const max = m ? numero(m[2]) : min;
      return p?.item && min && max ? { item: p.item, min, max } : null;
    })
    .filter(Boolean);
  // No todos los trabajos suelen ser necesarios: el rango va del más barato a hacerlos todos
  return {
    items,
    min: items.length ? Math.min(...items.map((i) => i.min)) : 0,
    max: items.reduce((s, i) => s + i.max, 0),
  };
}

export const pesos = (n) => `$${Math.round(n).toLocaleString("es-CO")}`;

// Solo se muestran a Google los diagnósticos terminados y con contenido suficiente
export const debeIndexar = (d) =>
  d?.status === "done" &&
  (d.diagnostico || "").length >= 150 &&
  ((d.causas || []).length > 0 || (d.precios || []).length > 0);

export const vehiculoDe = (d) => [d?.car_make, d?.car_model, d?.car_year].filter(Boolean).join(" ");

export const primeraMayuscula = (t = "") => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

// Problemas de ejemplo para quien no sabe cómo empezar
export const EJEMPLOS = [
  "Los frenos chillan cuando freno despacio",
  "El motor se apaga cuando el carro está en mínimo",
  "El aire acondicionado no enfría lo suficiente",
  "Se encendió la luz de check engine y el carro tiembla",
];

export const MARCAS = [
  "Chevrolet", "Renault", "Mazda", "Nissan", "Toyota", "Kia", "Hyundai", "Ford", "Volkswagen", "Suzuki",
  "Honda", "Mitsubishi", "Peugeot", "Jeep", "Fiat", "BMW", "Mercedes-Benz", "Audi", "Otra",
];
