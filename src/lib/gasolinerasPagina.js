// Props comunes de las páginas de gasolineras (solo servidor)
import { CIUDADES, estacionesDe } from "@/src/lib/gasolineras";

const fechaBogota = (iso) =>
  new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })
    .format(new Date(iso))
    .replace(",", " a las");

export async function propsGasolineras(slug) {
  const ciudad = CIUDADES.find((c) => c.slug === slug);
  const ciudades = CIUDADES.map(({ slug, nombre, etiqueta, ruta }) => ({ slug, nombre: etiqueta || nombre, ruta }));
  const base = { ciudad: { slug: ciudad.slug, nombre: ciudad.nombre, ruta: ciudad.ruta }, ciudades };
  try {
    const { estaciones, actualizado } = await estacionesDe(ciudad);
    if (!estaciones.length && slug !== "bogota") return { notFound: true, revalidate: 3600 };
    return { props: { ...base, estaciones, actualizado: actualizado ? `el ${fechaBogota(actualizado)}` : null, error: false }, revalidate: 1800 };
  } catch (error) {
    console.error("Gasolineras: no se pudieron traer los precios de Terpel:", error.message);
    // Al regenerar, fallar deja la última página buena publicada. Al compilar no se puede fallar: se muestra el aviso.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    return { props: { ...base, estaciones: [], actualizado: null, error: true }, revalidate: 60 };
  }
}
