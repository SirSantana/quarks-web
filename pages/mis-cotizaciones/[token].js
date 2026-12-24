// La persona ve lo que le respondieron los talleres. Página privada: no se indexa.
import Head from "next/head";
import { client } from "@/client";
import { GET_COTIZACION_CLIENTE } from "@/graphql/queries";
import MisCotizaciones from "@/src/Components/Cotizar/MisCotizaciones";
import FooterV2 from "@/src/Components/Footer/FooterV2";

export default function MisCotizacionesPage({ datos }) {
  return (
    <>
      <Head>
        <title>{`Tus cotizaciones de ${datos.solicitud.servicio} | Quarks`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <meta name="referrer" content="no-referrer" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </Head>
      <MisCotizaciones datos={datos} />
      <FooterV2 />
    </>
  );
}

export async function getServerSideProps({ params, res }) {
  const token = String(params.token || "");
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) return { notFound: true };
  res.setHeader("Cache-Control", "private, no-store");
  const { data } = await client.query({ query: GET_COTIZACION_CLIENTE, variables: { token }, fetchPolicy: "network-only" });
  if (!data?.getCotizacionCliente) return { notFound: true };
  return { props: { datos: JSON.parse(JSON.stringify(data.getCotizacionCliente)) } };
}
