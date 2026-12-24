import Head from "next/head";
import { client } from "@/client";
import { GET_ONE_NEGOCIOVDOS } from "@/graphql/queries";
import PerfilTaller from "@/src/Components/PerfilTaller/PerfilTaller";
import FooterV2 from "@/src/Components/Footer/FooterV2";
import { SITE_URL } from "@/src/Components/HomeV2/homeData";
import { talleresEnCache } from "@/src/lib/talleresTodos";
import { descripcionSeo, jsonLdTaller, tipoTaller, serviciosConPagina } from "@/src/Components/PerfilTaller/perfilData";
import { nombreLocalidad } from "@/src/Components/HomeV2/utilsTaller";

const IMAGEN_DEFECTO = `${SITE_URL}/og-image.jpg`;

export default function PerfilTallerPage({ data, similares }) {
  const url = `${SITE_URL}/${data?.userName}`;
  const lugar = data?.tipo === "Mecanico a Domicilio" ? "Bogotá" : nombreLocalidad(data?.localidad) || data?.ciudad || "Bogotá";
  const title = `${data?.nombre}: ${tipoTaller(data?.tipo).label.toLowerCase()} en ${lugar} | Quarks`;
  const description = descripcionSeo(data);
  const imagen = data?.fotoperfil || IMAGEN_DEFECTO;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={description} />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <link rel="canonical" href={url} />
        <link rel="icon" href="/favicon.ico" sizes="any" />

        <meta property="og:type" content="business.business" />
        <meta property="og:site_name" content="Quarks" />
        <meta property="og:locale" content="es_CO" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title} key="title" />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={imagen} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={imagen} />

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdTaller(data, url)) }} />
      </Head>

      <PerfilTaller data={data} similares={similares} />
      <FooterV2 />
    </>
  );
}

// Talleres parecidos: misma localidad y servicios en común (se calculan en el servidor)
function buscarSimilares(data, TALLERES) {
  const grupos = serviciosConPagina(data).map((s) => s.id);
  const conPuntaje = TALLERES.filter((t) => t.userName !== data?.userName).map((t) => {
    const suyos = serviciosConPagina(t).map((s) => s.id);
    const comunes = suyos.filter((g) => grupos.includes(g)).length;
    const puntaje = comunes + (t.localidad && t.localidad === data?.localidad ? 2 : 0);
    return { t, puntaje };
  });
  return conPuntaje
    .filter((x) => x.puntaje > 0)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, 3)
    .map(({ t }) => ({
      id: t.id,
      nombre: t.nombre,
      userName: t.userName,
      fotoperfil: t.fotoperfil || null,
      horario: t.horario || null,
      localidad: t.localidad || null,
      direccion: t.direccion || null,
      categorias: t.categorias || [],
      telefono: t.telefono || null,
      lat: t.lat ?? null,
      lng: t.lng ?? null,
    }));
}

export async function getStaticPaths() {
  return { paths: [], fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  const parts = params?.id?.replace(/&/g, "");

  if (parts === "s&i_master_paint" || params?.id === "s&i_master_paint") {
    return { redirect: { destination: "/si_master_paint", permanent: false } };
  }

  try {
    const { data } = await client.query({
      query: GET_ONE_NEGOCIOVDOS,
      variables: { userName: parts },
      fetchPolicy: "network-only",
    });

    if (!data?.getOneNegocioVDos) {
      // Se vuelve a intentar más tarde por si el taller se crea después
      return { notFound: true, revalidate: 600 };
    }

    const negocio = data.getOneNegocioVDos;
    return {
      props: { data: negocio, similares: buscarSimilares(negocio, talleresEnCache()) },
      // Antes el perfil se generaba una sola vez y no se actualizaba hasta el siguiente despliegue.
      // Ahora se regenera como máximo cada hora con los datos nuevos del taller.
      revalidate: 3600,
    };
  } catch (error) {
    // Si la API falla (caída, límite de peticiones, etc.) no se marca el perfil como inexistente:
    // al lanzar el error, Vercel sigue mostrando la última versión buena de la página.
    console.error("Error en getStaticProps del perfil:", error?.message || error);
    throw error;
  }
}
