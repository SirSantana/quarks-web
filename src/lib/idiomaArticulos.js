// Idioma de cada artículo y su versión en el otro idioma.
// Lo usan las páginas de /posts y /blog, el sitemap de artículos y _document (atributo lang).

export const SITE_URL = "https://www.quarks.com.co";

// Artículos cuyo par en el otro idioma no sigue la regla "slug" ↔ "slug-en".
// Clave: versión en español. Valor: versión en inglés.
export const PARES_POSTS = {
  "carburador-tom-ogle": "carburator-tom-ogle-en",
  "dodge-viper-96-torre": "dodge-viper-96-tower-en",
  "lincoln-kenedy": "lincoln-kennedy-en",
  "oldsmobile-1987": "oldmobile-1987-en",
  "valvulas-desmodromicas-ducati": "desmodromic-valves-en",
  "que-paso-ruedas-sin-aire": "what-happened-airless-tires",
};

export const PARES_BLOG = {
  "guia-tecnica-cremallera-direccion-automotriz": "steering-rack-pinion-diagnostic-repair-guide",
  "guia-luz-check-engine-diagnostico-costos": "check-engine-light-meaning-repair-costs-usa",
  "guia-falla-sensor-cigueñal-ckp": "crankshaft-position-sensor-failure-symptoms-guide",
  "guia-cuerpo-de-aceleracion-automotriz": "throttle-body-guide-symptoms-costs",
  "transmisiones-cvt-guia-completa-fiabilidad": "ultimate-cvt-transmission-reliability-guide",
};

const PALABRAS_EN = ["the", "and", "of", "to", "was", "with", "that", "for", "is", "how", "why", "what", "it", "car", "engine"];
const PALABRAS_ES = ["el", "la", "de", "que", "y", "los", "las", "del", "por", "con", "una", "para", "cómo", "qué", "coche", "carro", "motor"];

/** "es" o "en". Un campo `lang` en el frontmatter manda; si no, el sufijo -en; si no, las palabras del título. */
export function idiomaDe(slug, fm = {}) {
  if (fm.lang === "en" || fm.lang === "es") return fm.lang;
  if (/-en$/.test(slug)) return "en";
  const texto = ` ${fm.title || ""} ${fm.subtitle || fm.description || ""} `
    .toLowerCase()
    .replace(/[^a-záéíóúñü\s]/g, " ");
  const palabras = texto.split(/\s+/);
  const en = palabras.filter((p) => PALABRAS_EN.includes(p)).length;
  const es = palabras.filter((p) => PALABRAS_ES.includes(p)).length;
  return en > es ? "en" : "es";
}

/** Slug de la versión en el otro idioma, o null si no existe. */
export function parDe(slug, idioma, slugsExistentes, paresManuales) {
  const existe = (s) => slugsExistentes.includes(s);
  for (const [es, en] of Object.entries(paresManuales)) {
    if (slug === es && existe(en)) return en;
    if (slug === en && existe(es)) return es;
  }
  if (idioma === "en" && slug.endsWith("-en") && existe(slug.slice(0, -3))) return slug.slice(0, -3);
  if (idioma === "es" && existe(`${slug}-en`)) return `${slug}-en`;
  return null;
}

/** Enlaces hreflang de un artículo y su par. `base` es "/posts" o "/blog". */
export function alternatesDe(base, slug, idioma, par) {
  if (!par) return [];
  const propio = { hreflang: idioma, href: `${SITE_URL}${base}/${slug}` };
  const otro = { hreflang: idioma === "es" ? "en" : "es", href: `${SITE_URL}${base}/${par}` };
  const espanol = idioma === "es" ? propio : otro;
  return [propio, otro, { hreflang: "x-default", href: espanol.href }];
}

// ─── Fechas y datos estructurados ─────────────────────────────────────────────

const MESES = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8,
  septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8,
  september: 9, october: 10, november: 11, december: 12,
};

/** "3 de mayo, 2026", "May 3, 2026", "2026-05-03" o una fecha → "2026-05-03". null si no se entiende. */
export function fechaIso(valor) {
  if (!valor) return null;
  if (valor instanceof Date && !isNaN(valor)) return valor.toISOString().slice(0, 10);
  const s = String(valor).toLowerCase().trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const anio = (s.match(/(\d{4})/) || [])[1];
  const mes = Object.entries(MESES).find(([m]) => new RegExp(`\\b${m}\\b`).test(s))?.[1];
  const dia = (s.replace(/\d{4}/, "").match(/\b(\d{1,2})\b/) || [])[1];
  if (!anio || !mes || !dia) return null;
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

const ORGANIZACION = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organizacion`,
  name: "Quarks",
  url: `${SITE_URL}/`,
  logo: { "@type": "ImageObject", url: `${SITE_URL}/favicon.png` },
};

/**
 * Datos estructurados de un artículo: BlogPosting (imagen, título, fecha, autor) y la ruta de migas.
 * seccion: { nombre: "Historias", url: "/posts" }
 */
export function articuloJsonLd({ url, titulo, descripcion, imagen, fecha, lang = "es", categoria, seccion }) {
  const enlace = `${SITE_URL}${url}`;
  const publicado = fechaIso(fecha);
  const articulo = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${enlace}#articulo`,
    mainEntityOfPage: { "@type": "WebPage", "@id": enlace },
    url: enlace,
    headline: titulo,
    inLanguage: lang === "en" ? "en-US" : "es-CO",
    author: ORGANIZACION,
    publisher: ORGANIZACION,
  };
  if (descripcion) articulo.description = descripcion;
  if (imagen) articulo.image = [imagen];
  if (publicado) {
    articulo.datePublished = publicado;
    articulo.dateModified = publicado;
  }
  if (categoria) articulo.articleSection = categoria;

  const migas = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: lang === "en" ? "Home" : "Inicio", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: seccion.nombre, item: `${SITE_URL}${seccion.url}` },
      { "@type": "ListItem", position: 3, name: titulo, item: enlace },
    ],
  };
  return [articulo, migas];
}
