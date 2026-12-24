// El taller responde una solicitud de cotización desde el enlace que le llegó por WhatsApp.
// Página privada: no se indexa y no pasa el enlace a otros sitios.
import Head from "next/head";
import { client } from "@/client";
import { GET_COTIZACION_TALLER } from "@/graphql/queries";
import ResponderCotizacion from "@/src/Components/Cotizar/ResponderCotizacion";
import FooterV2 from "@/src/Components/Footer/FooterV2";

export default function ResponderPage({ token, datos }) {
  return (
    <>
      <Head>
        <title>{`Responder solicitud de ${datos.solicitud.servicio} | Quarks`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <meta name="referrer" content="no-referrer" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </Head>
      <ResponderCotizacion token={token} datos={datos} />
      <FooterV2 />
    </>
  );
}

export async function getServerSideProps({ params, res }) {
  const token = String(params.token || "");
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) return { notFound: true };
  res.setHeader("Cache-Control", "private, no-store");
  const { data } = await client.query({ query: GET_COTIZACION_TALLER, variables: { token }, fetchPolicy: "network-only" });
  if (!data?.getCotizacionTaller) return { notFound: true };
  return { props: { token, datos: JSON.parse(JSON.stringify(data.getCotizacionTaller)) } };
}
