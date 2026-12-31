// Precios de combustible que publica Terpel para sus estaciones (solo en el servidor).
// La lista de todo el país pesa más de 1 MB: se descarga como mucho cada 30 minutos y se guarda en memoria.

// TERPEL_URL solo se usa en pruebas locales
const URL_TERPEL = process.env.TERPEL_URL || "https://www.terpel.com/api/map_points/eds";
const MEDIA_HORA = 30 * 60 * 1000;

// Ciudades con página propia. "coincide" se compara (sin tildes, en minúscula) con la ciudad o el departamento de Terpel.
export const CIUDADES = [
  { slug: "bogota", nombre: "Bogotá", coincide: ["bogota d.c."], ruta: "/gasolineras" },
  { slug: "medellin", nombre: "Medellín", coincide: ["medellin"] },
  { slug: "barranquilla", nombre: "Barranquilla", coincide: ["barranquilla"] },
  { slug: "bucaramanga", nombre: "Bucaramanga", coincide: ["bucaramanga"] },
  { slug: "cucuta", nombre: "Cúcuta", coincide: ["cucuta"] },
  { slug: "soacha", nombre: "Soacha", coincide: ["soacha"] },
  { slug: "chia", nombre: "Chía", coincide: ["chia"] },
  { slug: "cota", nombre: "Cota", coincide: ["cota"] },
  { slug: "santander", nombre: "Santander", etiqueta: "Santander (departamento)", coincide: ["santander"], departamento: true },
].map((c) => ({ ...c, ruta: c.ruta || `/gasolineras/${c.slug}` }));

const sinTildes = (t = "") => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

// Direcciones viejas: /gasolineras/bogota%20d.c. o /gasolineras/Medell%C3%ADn
export function ciudadPorSlug(slug) {
  const s = sinTildes(decodeURIComponent(slug || "")).replace(/\s+/g, " ");
  return CIUDADES.find((c) => c.slug === s || c.coincide.includes(s)) || null;
}

const PEQUENAS = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "al"]);
const titulo = (texto) =>
  texto
    .toLowerCase()
    .split(" ")
    .map((p, i) => (i > 0 && PEQUENAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");

// "EDS TERPEL PRADERA AV 68 SAS" -> "Terpel Pradera Av 68"
function nombreEstacion(nom = "") {
  const limpio = String(nom)
    .replace(/\u00a0/g, " ")
    .replace(/^\s*eds\s+/i, "")
    .replace(/\bterpel\b/gi, "")
    .replace(/\b(s\.?a\.?s\.?|ltda\.?)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return limpio ? `Terpel ${titulo(limpio)}` : "Terpel";
}

const SERVICIOS = [
  [/tienda/i, "Tienda"],
  [/gopass/i, "Gopass"],
  [/ba[ñn]o/i, "Baños"],
  [/soat/i, "SOAT"],
  [/calibraci/i, "Aire para llantas"],
  [/lubricantes$/i, "Lubricantes"],
  [/cajero/i, "Cajero"],
  [/isla para motos/i, "Isla para motos"],
];
function serviciosEstacion(lista = []) {
  const salida = [];
  for (const s of lista) {
    const hallado = SERVICIOS.find(([re]) => re.test(s?.name || ""));
    if (hallado && !salida.includes(hallado[1])) salida.push(hallado[1]);
  }
  return salida;
}

const precio = (lista, id) => {
  const p = (lista || []).find((e) => String(e.id) === String(id))?.retailPrice;
  return Number.isFinite(p) && p > 0 ? p : null;
};

function normalizar(item, i) {
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  return {
    id: `${i}-${sinTildes(item.nom).replace(/[^a-z0-9]+/g, "-")}`.slice(0, 60),
    nombre: nombreEstacion(item.nom),
    direccion: String(item.dir || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(),
    ciudad: item.ciu || "",
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    precios: { corriente: precio(item.price, 1), extra: precio(item.price, 2), diesel: precio(item.price, 5) },
    servicios: serviciosEstacion(item.services),
  };
}

let cache = { hasta: 0, datos: null, fecha: null };

async function descargar() {
  if (cache.datos && Date.now() < cache.hasta) return cache;
  const control = new AbortController();
  const espera = setTimeout(() => control.abort(), 12000);
  try {
    const r = await fetch(URL_TERPEL, { signal: control.signal, headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`Terpel respondió ${r.status}`);
    const datos = await r.json();
    if (!Array.isArray(datos)) throw new Error("Respuesta inesperada de Terpel");
    cache = { hasta: Date.now() + MEDIA_HORA, datos, fecha: new Date().toISOString() };
    return cache;
  } catch (error) {
    // Si falla pero hay una lista anterior, se usa esa
    if (cache.datos) return cache;
    throw error;
  } finally {
    clearTimeout(espera);
  }
}

// Estaciones de una ciudad, con al menos un precio y coordenadas
export async function estacionesDe(ciudad) {
  const { datos, fecha } = await descargar();
  const estaciones = datos
    .filter((item) => ciudad.coincide.includes(sinTildes(ciudad.departamento ? item.dep : item.ciu)))
    .map(normalizar)
    .filter((e) => e.lat !== null && e.lng !== null && (e.precios.corriente || e.precios.extra || e.precios.diesel));
  return { estaciones, actualizado: fecha };
}
