import Head from "next/head";
import FooterV2 from "@/src/Components/Footer/FooterV2";
import ResultadoDiagnostico from "@/src/Components/Diagnostico/ResultadoDiagnostico";
import { debeIndexar, vehiculoDe, primeraMayuscula } from "@/src/Components/Diagnostico/diagnosticoData";
import { SITE_URL } from "@/src/Components/HomeV2/utilsTaller";

const recortar = (t = "", n) => (t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : t);

export default function DiagnosticoPage({ datos, slug, relacionados }) {
  const d = datos.diagnostico;
  const listo = d.status === "done";
  const problema = primeraMayuscula(d.mensaje_usuario || "Diagnóstico de tu carro");
  const vehiculo = vehiculoDe(d);
  const url = `${SITE_URL}/diagnostico/${slug}`;
  const title = `${recortar(problema, 62)}: causas y costos | Quarks`;
  const description = recortar(
    listo && d.diagnostico ? d.diagnostico : `${problema}. Causas probables, costos de reparación en Bogotá y talleres que pueden ayudarte.`,
    158
  );
  const indexar = debeIndexar(d);

  const jsonLd = listo && {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: recortar(problema, 110),
        description,
        inLanguage: "es-CO",
        ...(d.fecha ? { datePublished: d.fecha, dateModified: d.fecha } : {}),
        author: { "@type": "Organization", name: "Quarks", url: SITE_URL },
        publisher: { "@type": "Organization", name: "Quarks", logo: { "@type": "ImageObject", url: `${SITE_URL}/favicon.png` } },
        mainEntityOfPage: url,
        ...(vehiculo ? { about: { "@type": "Vehicle", name: vehiculo } } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Diagnósticos", item: `${SITE_URL}/diagnosticos` },
          { "@type": "ListItem", position: 3, name: recortar(problema, 80), item: url },
        ],
      },
      ...(d.faqs.length
        ? [{ "@type": "FAQPage", mainEntity: d.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]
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
        <meta property="og:type" content="article" />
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
        {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      </Head>
      <ResultadoDiagnostico key={slug} datos={datos} slug={slug} relacionados={relacionados} />
      <FooterV2 />
    </>
  );
}

export async function getStaticPaths() {
  return { paths: [], fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  // Solo existe /diagnostico/<slug> (un nivel)
  const partes = params.slug || [];
  if (partes.length !== 1) return { notFound: true };
  const slug = partes[0];
  if (slug !== slug.toLowerCase()) return { redirect: { destination: `/diagnostico/${slug.toLowerCase()}`, permanent: true } };

  // Se importa aquí para que el código del servidor (Supabase con llave privada) nunca llegue al navegador
  const { datosPaginaDiagnostico, diagnosticosRecientes } = await import("@/src/lib/diagnosticosServer");

  let datos;
  try {
    datos = await datosPaginaDiagnostico(slug);
  } catch (error) {
    console.error("Error cargando diagnóstico:", error);
    // Falla momentánea de Supabase: se reintenta pronto sin guardar un 404 largo
    return { notFound: true, revalidate: 30 };
  }
  if (!datos) return { notFound: true, revalidate: 600 };

  const listo = datos.diagnostico.status === "done";
  let relacionados = [];
  if (listo) {
    try {
      const { items } = await diagnosticosRecientes({ limite: 6 });
      relacionados = items.filter((r) => r.slug !== slug).slice(0, 4);
    } catch {}
  }

  return {
    props: { datos, slug, relacionados },
    // Un diagnóstico terminado casi no cambia; uno pendiente se vuelve a generar pronto
    revalidate: listo ? 86400 : 5,
  };
}
