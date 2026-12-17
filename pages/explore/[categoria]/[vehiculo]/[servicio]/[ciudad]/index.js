import Head from "next/head";
import { gql } from "@apollo/client";
import { client } from "@/client";
import { GET_NEGOCIOSVDOS_BY_SERVICIO } from "@/graphql/queries";
import getSeoCategorias from "@/src/data/SeoCategorias";
import talleresJson from "@/src/data/talleres.json";
import FooterV2 from "@/src/Components/Footer/FooterV2";
import PaginaServicio from "@/src/Components/Servicios/PaginaServicio";
import { servicioPorSlug, slugOficial, urlServicio, ofreceServicio } from "@/src/Components/Servicios/serviciosData";
import { SITE_URL, normalizar } from "@/src/Components/HomeV2/utilsTaller";

export default function ServicioPage({ servicio, talleres, ciudad, ciudadSlug, faqs, intro, title, description, indexar }) {
  const url = `${SITE_URL}${urlServicio(servicio.slug, ciudadSlug)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: `${servicio.titulo} en ${ciudad}`,
        numberOfItems: talleres.length,
        itemListElement: talleres.slice(0, 30).map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "AutoRepair",
            name: t.nombre,
            url: `${SITE_URL}/${t.userName}`,
            ...(t.fotoperfil ? { image: t.fotoperfil } : {}),
            ...(t.direccion ? { address: { "@type": "PostalAddress", streetAddress: t.direccion, addressLocality: ciudad, addressCountry: "CO" } } : {}),
            ...(t.lat && t.lng ? { geo: { "@type": "GeoCoordinates", latitude: t.lat, longitude: t.lng } } : {}),
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: `${servicio.titulo} en ${ciudad}`, item: url },
        ],
      },
      ...(faqs.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.p, acceptedAnswer: { "@type": "Answer", text: f.r } })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={description} />
        <meta name="robots" content={indexar ? "index, follow, max-image-preview:large" : "noindex, follow"} />
        <link rel="canonical" href={url} />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Quarks" />
        <meta property="og:locale" content="es_CO" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title} key="title" />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={`${SITE_URL}/og-image.jpg`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </Head>
      <PaginaServicio servicio={servicio} talleres={talleres} ciudad={ciudad} faqs={faqs} intro={intro} />
      <FooterV2 />
    </>
  );
}

// Misma consulta de siempre, pidiendo además datos útiles para las tarjetas.
// Si la API no acepta algún campo extra, se usa la consulta original.
const GET_TALLERES_SERVICIO_COMPLETO = gql`
  query getNegociosVDosByServicio($tipo: String) {
    getNegociosVDosByServicio(tipo: $tipo) {
      nombre
      direccion
      fotoperfil
      categorias
      ciudad
      pais
      horario
      id
      tipo
      userName
      lat
      lng
      numerocalificacionesmaps
      promediocalificacionesmaps
      localidad
      telefono
      whatsapp
      indicativo
    }
  }
`;

let consultaCompletaFalla = false;
async function buscar(tipo) {
  if (!consultaCompletaFalla) {
    try {
      const { data } = await client.query({ query: GET_TALLERES_SERVICIO_COMPLETO, variables: { tipo }, fetchPolicy: "network-only" });
      return data?.getNegociosVDosByServicio || [];
    } catch (e) {
      consultaCompletaFalla = true;
      console.warn("Consulta completa de talleres no disponible; se usa la básica.", e?.message);
    }
  }
  const { data } = await client.query({ query: GET_NEGOCIOSVDOS_BY_SERVICIO, variables: { tipo }, fetchPolicy: "network-only" });
  return data?.getNegociosVDosByServicio || [];
}

const LOCALIDAD_POR_USUARIO = Object.fromEntries(talleresJson.talleres.map((t) => [t.userName, t.localidad]));
const nombreCiudad = (c = "") => (normalizar(c) === "bogota" ? "Bogotá" : c.charAt(0).toUpperCase() + c.slice(1).replace(/-/g, " "));

function servicioGenerico(slug) {
  const palabras = slug.replace(/-/g, " ").trim();
  const label = palabras.charAt(0).toUpperCase() + palabras.slice(1);
  return {
    slug,
    label,
    titulo: `Talleres de ${palabras}`,
    icono: "/taller-mecanico.webp",
    busquedas: [palabras],
    claves: [normalizar(palabras)],
    senales: [
      "Notas un ruido, olor o vibración que antes no estaba",
      "Se encendió una luz de advertencia en el tablero",
      "Toca el mantenimiento según el kilometraje",
      "Quieres una segunda opinión antes de una reparación",
    ],
  };
}

export async function getStaticProps({ params }) {
  const { categoria, vehiculo, servicio: servicioParam, ciudad: ciudadParam } = params;

  // Una sola URL por servicio: sin tildes y en minúscula (ej. "Suspensión" -> "suspension")
  const oficial = slugOficial(servicioParam);
  const ciudadSlug = normalizar(decodeURIComponent(ciudadParam)).replace(/\s+/g, "-");
  const conocido = servicioPorSlug(oficial);
  if (
    servicioParam !== oficial ||
    ciudadParam !== ciudadSlug ||
    categoria !== normalizar(categoria) ||
    vehiculo !== normalizar(vehiculo)
  ) {
    return {
      redirect: { destination: `/explore/${normalizar(categoria)}/${normalizar(vehiculo)}/${oficial}/${ciudadSlug}`, permanent: true },
    };
  }

  const servicio = conocido || servicioGenerico(oficial);
  const ciudad = nombreCiudad(ciudadSlug);

  // Varias búsquedas por servicio (con y sin tilde) y se unen sin repetir
  let encontrados = [];
  try {
    const listas = await Promise.all(servicio.busquedas.map((b) => buscar(b)));
    const porId = new Map();
    listas.flat().forEach((t) => t?.userName && !porId.has(t.id || t.userName) && porId.set(t.id || t.userName, t));
    encontrados = [...porId.values()];
  } catch (error) {
    console.error("Error cargando talleres del servicio:", error);
  }

  const talleres = encontrados
    .filter((t) => ofreceServicio(t, servicio))
    .map((t) => ({
      id: t.id || t.userName,
      nombre: t.nombre || "",
      userName: t.userName,
      direccion: t.direccion || null,
      fotoperfil: t.fotoperfil || null,
      categorias: t.categorias || [],
      horario: t.horario || null,
      tipo: t.tipo || null,
      lat: t.lat ? Number(t.lat) : null,
      lng: t.lng ? Number(t.lng) : null,
      localidad: t.localidad || LOCALIDAD_POR_USUARIO[t.userName] || null,
      telefono: t.telefono || null,
      whatsapp: t.whatsapp || null,
      indicativo: t.indicativo || null,
      promediocalificacionesmaps: Number(t.promediocalificacionesmaps) || null,
    }));

  // Un servicio que no existe y no tiene talleres: 404 en vez de una página vacía
  if (!conocido && talleres.length === 0) return { notFound: true, revalidate: 3600 };

  const seo = servicio.seo ? getSeoCategorias({ servicio: servicio.seo, ciudad, vehiculo: "carro" }) : null;
  const faqs = [
    ...(seo?.preguntas
      ? ["importancia", "duracion", "frecuencia"].filter((k) => seo.preguntas[k] && seo[k]).map((k) => ({ p: seo.preguntas[k], r: seo[k] }))
      : []),
    {
      p: `¿Cómo elegir un taller de ${servicio.label.toLowerCase()} en ${ciudad}?`,
      r: "Revisa que el taller ofrezca el servicio que necesitas, su horario y qué tan cerca te queda. Lee las opiniones de otros conductores y pide por WhatsApp una cotización antes de ir. Comparar dos o tres opciones te ayuda a decidir.",
    },
  ];

  const n = talleres.length;
  const intro =
    n > 0
      ? `En Quarks hay ${n} ${n === 1 ? "opción" : "opciones"} de ${servicio.label.toLowerCase()} en ${ciudad}. Compara su horario, ubicación y opiniones, y escríbeles por WhatsApp sin costo.`
      : `Estamos sumando talleres de ${servicio.label.toLowerCase()} en ${ciudad}. Mientras tanto, revisa los talleres de mecánica general o escríbenos.`;
  const description = (
    n > 0
      ? `${servicio.titulo} en ${ciudad}: ${n} ${n === 1 ? "opción" : "opciones"} con horario, ubicación y opiniones. Mira quién está abierto ahora y escríbeles por WhatsApp.`
      : seo?.description || intro
  ).slice(0, 160);

  return {
    props: {
      servicio,
      talleres,
      ciudad,
      ciudadSlug,
      faqs,
      intro,
      title: `${servicio.titulo} en ${ciudad}${n > 0 ? ` (${n} ${n === 1 ? "opción" : "opciones"})` : ""} | Quarks`,
      description,
      // Una página sin talleres no aporta en Google: se deja fuera del índice hasta que tenga
      indexar: n > 0,
    },
    revalidate: 3600,
  };
}

export async function getStaticPaths() {
  return { paths: [], fallback: "blocking" };
}
