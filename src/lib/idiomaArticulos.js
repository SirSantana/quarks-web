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
