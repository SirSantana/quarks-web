// Cotiza con varios talleres. Se puede abrir desde el perfil de un taller:
// /cotizar?taller=userName&servicio=frenos
import Head from "next/head";
import { client } from "@/client";
import { GET_ONE_NEGOCIOVDOS } from "@/graphql/queries";
import CotizarVarios from "@/src/Components/Cotizar/CotizarVarios";
import FooterV2 from "@/src/Components/Footer/FooterV2";
import { coordenadas } from "@/src/Components/PerfilTaller/perfilData";
import { SITE_URL, localidadesDe } from "@/src/Components/HomeV2/utilsTaller";
import { todosLosTalleres } from "@/src/lib/talleresTodos";

export default function CotizarPage({ actual, servicioInicial, localidades }) {
  const titulo = "Pide precio a varios talleres en Bogotá | Quarks";
  return (
    <>
      <Head>
        <title>{titulo}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Cuenta qué necesita tu carro y pide cotización gratis a hasta 3 talleres de Bogotá que hacen ese trabajo." />
        {/* Es un formulario: no aporta como resultado de búsqueda */}
        <meta name="robots" content="noindex, follow" />
        <link rel="canonical" href={`${SITE_URL}/cotizar`} />
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </Head>
      <CotizarVarios actual={actual} servicioInicial={servicioInicial} localidades={localidades} />
      <FooterV2 />
    </>
  );
}

export async function getServerSideProps({ query }) {
  const userName = typeof query.taller === "string" ? query.taller.slice(0, 80) : "";
  const servicioInicial = typeof query.servicio === "string" ? query.servicio.slice(0, 60) : "";
  let actual = null;

  if (userName) {
    try {
      const { data } = await client.query({ query: GET_ONE_NEGOCIOVDOS, variables: { userName }, fetchPolicy: "network-only" });
      const t = data?.getOneNegocioVDos;
      if (t?.id) {
        const c = coordenadas(t);
        actual = {
          id: t.id,
          userName: t.userName || userName,
          nombre: t.nombre || "",
          fotoperfil: t.fotoperfil || null,
          categorias: t.categorias || [],
          localidad: t.localidad || null,
          whatsapp: t.whatsapp || null,
          telefono: t.telefono || null,
          indicativo: t.indicativo || null,
          lat: c ? c[0] : null,
          lng: c ? c[1] : null,
          km: null,
          promediocalificacionesmaps: Number(t.promediocalificacionesmaps) || null,
        };
      }
    } catch (error) {
      console.error("No se pudo cargar el taller para cotizar:", error?.message);
    }
  }

  const localidades = localidadesDe(await todosLosTalleres());
  return { props: { actual, servicioInicial, localidades } };
}
