// Precio de la gasolina en otras ciudades: /gasolineras/medellin, /gasolineras/bucaramanga...
import PaginaGasolineras from "@/src/Components/Gasolineras/PaginaGasolineras";
import { CIUDADES, ciudadPorSlug } from "@/src/lib/gasolineras";
import { propsGasolineras } from "@/src/lib/gasolinerasPagina";

export default function GasolinerasCiudad(props) {
  return <PaginaGasolineras {...props} />;
}

export async function getStaticPaths() {
  // Se generan al primer visitante y luego cada 30 minutos
  return { paths: [], fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  const pedido = params.slug?.[0] || "";
  const ciudad = ciudadPorSlug(pedido);
  if (!ciudad || params.slug.length > 1) return { notFound: true, revalidate: 3600 };
  // Direcciones viejas (/gasolineras/bogota%20d.c., /gasolineras/Medell%C3%ADn) van a la oficial
  if (ciudad.slug === "bogota" || pedido !== ciudad.slug) {
    return { redirect: { destination: ciudad.ruta, permanent: true } };
  }
  return propsGasolineras(ciudad.slug);
}
