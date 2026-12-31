// Precio de la gasolina en Bogotá (estaciones Terpel). Se regenera cada 30 minutos.
import PaginaGasolineras from "@/src/Components/Gasolineras/PaginaGasolineras";
import { propsGasolineras } from "@/src/lib/gasolinerasPagina";

export default function GasolinerasBogota(props) {
  return <PaginaGasolineras {...props} />;
}

export async function getStaticProps() {
  return propsGasolineras("bogota");
}
