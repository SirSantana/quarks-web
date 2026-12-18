// Catálogo de repuestos ya ordenado: se usa en getStaticProps (lista, categorías, producto y sitemap).
// El archivo original no se modifica; aquí se corrigen sus problemas:
//  - un grupo de repuestos venía anidado como lista dentro de la lista
//  - repuestos sin URL (titulo) o con URL repetida
//  - categorías partidas por marca ("TIJERAS INFERIORES MAZDA")
//  - nombres en MAYÚSCULAS
import datos from "@/src/data/catalogo_autopartes.json";
import { slugify, nombreLegible, precioNumero } from "./repuestosUtils";

// Nombre visible de cada categoría (clave = categoría del archivo sin " MAZDA")
const CATEGORIAS = {
  AXIALES: { label: "Axiales", servicio: "suspension" },
  "BALANCINES MOTOR": { label: "Balancines de motor", servicio: "motor" },
  "BARRAS DIRECCION": { label: "Barras de dirección", servicio: "suspension" },
  "BENDIX ARRANQUE": { label: "Bendix de arranque", servicio: "electricos" },
  "BIELAS DIRECCION": { label: "Bielas de dirección", servicio: "suspension" },
  "BIELETA CONTROL CAMBIOS": { label: "Bieletas de control de cambios", servicio: "clutch" },
  "BOQUILLAS CADENA": { label: "Boquillas de cadena", servicio: "motor" },
  "BRAZOS OXILANTES": { label: "Brazos oscilantes", servicio: "suspension" },
  "BUJES CONTROL CAMBIOS": { label: "Bujes de control de cambios", servicio: "clutch" },
  "BUJES TIJERAS": { label: "Bujes de tijera", servicio: "suspension" },
  CIGUEÑALES: { label: "Cigüeñales", servicio: "motor" },
  COMPENSADORES: { label: "Compensadores", servicio: "motor" },
  "DADOS COLUMNA DIRECCION": { label: "Dados de columna de dirección", servicio: "suspension" },
  "EJES DE LEVAS": { label: "Ejes de levas", servicio: "motor" },
  "FLAUTAS DE MOTOR": { label: "Flautas de motor", servicio: "motor" },
  "GUAYAS CONTROL DE CAMBIOS": { label: "Guayas de control de cambios", servicio: "clutch" },
  "HORQUILLAS CLUTCH": { label: "Horquillas de clutch", servicio: "clutch" },
  IMPULSADORES: { label: "Impulsadores", servicio: "motor" },
  "KIT REPARTICION": { label: "Kits de repartición", servicio: "motor" },
  "MUÑECOS ESTABILIZADORA": { label: "Muñecos de estabilizadora", servicio: "suspension" },
  "PASTILLAS FRENOS": { label: "Pastillas de freno", servicio: "frenos" },
  "PERA ACEITE": { label: "Peras de aceite", servicio: "motor" },
  "PIÑONES VELOCIMETRO": { label: "Piñones de velocímetro", servicio: "taller-mecanico" },
  "PREFILTROS INYECTORES": { label: "Prefiltros de inyectores", servicio: "inyeccion" },
  "RODILLOS AMORTIGUADOR": { label: "Rodillos de amortiguador", servicio: "suspension" },
  "ROTULAS INFERIORES": { label: "Rótulas inferiores", servicio: "suspension" },
  "ROTULAS SUPERIORES": { label: "Rótulas superiores", servicio: "suspension" },
  "SENSORES CIGUEÑAL": { label: "Sensores de cigüeñal", servicio: "electronica" },
  "SENSORES DE DETONACION": { label: "Sensores de detonación", servicio: "electronica" },
  "SENSORES DE OXIGENO": { label: "Sensores de oxígeno", servicio: "electronica" },
  "SENSORES VELOCÍMETRO": { label: "Sensores de velocímetro", servicio: "electronica" },
  "SILLAS BALANCINES": { label: "Sillas de balancines", servicio: "motor" },
  "SOPORTES DE AMORTIGUADOR": { label: "Soportes de amortiguador", servicio: "suspension" },
  "TAPA REPARTICION": { label: "Tapas de repartición", servicio: "motor" },
  "TAPAS DE RADIADOR": { label: "Tapas de radiador", servicio: "motor" },
  TERMINALES: { label: "Terminales de dirección", servicio: "suspension" },
  TERMOSTATOS: { label: "Termostatos", servicio: "motor" },
  "TIJERAS INFERIORES": { label: "Tijeras inferiores", servicio: "suspension" },
  "TIJERAS SUPERIORES": { label: "Tijeras superiores", servicio: "suspension" },
  "TORNILLOS BALANCIN": { label: "Tornillos de balancín", servicio: "motor" },
  "TUBOS CALEFACCION": { label: "Tubos de calefacción", servicio: "motor" },
  "TUERCA HOUSING": { label: "Tuercas de housing", servicio: "taller-mecanico" },
  "UNION TERMINALES": { label: "Uniones de terminales", servicio: "suspension" },
  "VALVULA DESFOGUE PCV": { label: "Válvulas de desfogue PCV", servicio: "motor" },
  "VARILLAS ACEITE": { label: "Varillas de aceite", servicio: "motor" },
  "TENSORES CORREA ALTERNADOR": { label: "Tensores de correa de alternador", servicio: "motor" },
  "TENSORES CORREA REPARTICION": { label: "Tensores de correa de repartición", servicio: "motor" },
  "BOMBAS DE GASOLINA": { label: "Bombas de gasolina", servicio: "inyeccion" },
  "TORNILLOS CAMBER": { label: "Tornillos de camber", servicio: "suspension" },
  TEMPLETES: { label: "Templetes", servicio: "suspension" },
  "REPARACION PALANCA CAMBIOS": { label: "Kits de reparación de palanca de cambios", servicio: "clutch" },
};

// Categorías del archivo que son la misma con otro nombre
const ALIAS_CATEGORIA = {
  PASTILLAS: "PASTILLAS FRENOS",
  "MUÑECOS ESTABILIZ.": "MUÑECOS ESTABILIZADORA",
  "VALVULAS DESFOGUE PCV": "VALVULA DESFOGUE PCV",
  "TUERCAS CACHO Y HOUSING": "TUERCA HOUSING",
};

const MARCAS_CARRO = Object.fromEntries(
  [
    "Chevrolet", "Mazda", "Renault", "Ford", "Hyundai", "Kia", "Jeep", "Dodge", "Toyota", "Nissan", "Mitsubishi",
    "Volkswagen", "Peugeot", "Suzuki", "Daewoo", "Mercedes-Benz", "BMW", "Audi",
  ].map((m) => [m.toUpperCase(), m])
);

// Mismo cálculo de URL que usaban las páginas de categoría (para no cambiar ninguna URL)
const slugCategoria = (t = "") =>
  String(t)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .trim();

function claveCategoria(tipo = "") {
  let t = String(tipo).trim().toUpperCase();
  const esMazda = / MAZDA$/.test(t);
  t = t.replace(/ MAZDA$/, "");
  t = ALIAS_CATEGORIA[t] || t;
  return { clave: t, esMazda };
}

function marcaCarro(p, esMazda) {
  const m = String(p.Marca || "").trim().toUpperCase();
  if (MARCAS_CARRO[m]) return MARCAS_CARRO[m];
  if (esMazda) return "Mazda";
  const nombre = String(p.Nombre || "").toUpperCase();
  const encontrada = Object.keys(MARCAS_CARRO).find((k) => nombre.includes(k));
  return encontrada ? MARCAS_CARRO[encontrada] : null;
}

// "Sonic / Cobalt / Captiva 2.4" -> ["Sonic", "Cobalt", "Captiva"]
export function modelosDe(texto = "") {
  return String(texto)
    .split(/[\/,]/)
    .map((m) =>
      m
        .replace(/\b\d\.\d+\b(\s*-\s*\d\.\d+)?/g, "")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter((m) => m.length > 1 || /\d/.test(m))
    .map((m) => nombreLegible(m));
}

function construir() {
  const planos = datos.flatMap((x) => (Array.isArray(x) ? x : [x])).filter((x) => x && x.Nombre);
  const usados = new Set();
  const productos = [];

  planos.forEach((p) => {
    const { clave, esMazda } = claveCategoria(p.Tipo);
    const info = CATEGORIAS[clave] || { label: nombreLegible(clave), servicio: "taller-mecanico" };

    // URL: se conserva la que ya existía; si falta o se repite, se crea desde el nombre
    let slug = p.titulo ? String(p.titulo).trim() : "";
    if (!slug || usados.has(slug)) {
      const base = slugify(`${p.Nombre}${p.Codigo ? `-${p.Codigo}` : ""}`);
      slug = base;
      let n = 2;
      while (usados.has(slug)) slug = `${base}-${n++}`;
    }
    usados.add(slug);

    const antes = precioNumero(p.Precio2);
    const descuento = antes ? Number(p.Descuento) || 0 : 0;
    const precio = antes ? Math.round(antes * (1 - descuento / 100)) : null;
    const marca = marcaCarro(p, esMazda);
    const imagen = Array.isArray(p.images) && p.images[0] ? p.images[0] : null;

    productos.push({
      slug,
      nombre: nombreLegible(p.Nombre),
      categoria: { slug: slugCategoria(clave), label: info.label, servicio: info.servicio },
      marca,
      modelo: p.Modelo ? nombreLegible(p.Modelo) : null,
      modelos: modelosDe(p.Modelo),
      fabricante: p.Brand || null,
      codigo: p.Codigo ? String(p.Codigo) : null,
      referencia: p.Referencia ? String(p.Referencia) : null,
      precio,
      precioAntes: descuento > 0 ? antes : null,
      descuento,
      imagen,
      imagenes: Array.isArray(p.images) ? p.images.slice(0, 6) : [],
    });
  });

  productos.sort((a, b) => a.categoria.label.localeCompare(b.categoria.label, "es") || a.nombre.localeCompare(b.nombre, "es"));
  return productos;
}

let cache = null;
export const todosLosRepuestos = () => (cache ||= construir());

export const repuestoPorSlug = (slug) => todosLosRepuestos().find((p) => p.slug === slug) || null;

// Categorías con su número de repuestos
export function categoriasRepuestos() {
  const mapa = new Map();
  todosLosRepuestos().forEach((p) => {
    const c = mapa.get(p.categoria.slug) || { ...p.categoria, total: 0 };
    c.total += 1;
    mapa.set(p.categoria.slug, c);
  });
  return [...mapa.values()].sort((a, b) => a.label.localeCompare(b.label, "es"));
}

// Para URLs viejas como /repuestos/tijeras-inferiores-mazda
export function categoriaDesdeSlugViejo(slug) {
  const m = String(slug).match(/^(.*)-mazda$/);
  if (!m) return null;
  const ALIAS_SLUG = {
    pastillas: "pastillas-frenos",
    "munecos-estabiliz": "munecos-estabilizadora",
    "valvulas-desfogue-pcv": "valvula-desfogue-pcv",
    "tuercas-cacho-y-housing": "tuerca-housing",
  };
  const base = ALIAS_SLUG[m[1]] || m[1];
  const existe = categoriasRepuestos().find((c) => c.slug === base);
  return existe ? { categoria: existe.slug, marca: "mazda" } : null;
}

// Versión liviana para la lista (lo que necesitan la tarjeta, la búsqueda y los filtros)
export const resumen = (p) => ({
  slug: p.slug,
  nombre: p.nombre,
  cat: p.categoria.slug,
  catLabel: p.categoria.label,
  marca: p.marca,
  modelos: p.modelos,
  codigo: p.codigo,
  referencia: p.referencia,
  fabricante: p.fabricante,
  precio: p.precio,
  precioAntes: p.precioAntes,
  descuento: p.descuento,
  imagen: p.imagen,
});
