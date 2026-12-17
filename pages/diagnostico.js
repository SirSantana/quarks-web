import Head from "next/head";
import FooterV2 from "@/src/Components/Footer/FooterV2";
import InicioDiagnostico, { PREGUNTAS_DIAGNOSTICO } from "@/src/Components/Diagnostico/InicioDiagnostico";
import { SITE_URL } from "@/src/Components/HomeV2/utilsTaller";

const TITLE = "Diagnóstico de fallas de carro gratis: causas y costos | Quarks";
const DESCRIPTION =
  "Describe la falla de tu carro y recibe gratis las causas probables, el costo estimado de la reparación en Bogotá y los talleres que pueden ayudarte.";

export default function DiagnosticoInicio({ recientes, total }) {
  const url = `${SITE_URL}/diagnostico`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "Diagnóstico de fallas de carro de Quarks",
        url,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        inLanguage: "es-CO",
        offers: { "@type": "Offer", price: "0", priceCurrency: "COP" },
      },
      {
        "@type": "FAQPage",
        mainEntity: PREGUNTAS_DIAGNOSTICO.map((f) => ({ "@type": "Question", name: f.p, acceptedAnswer: { "@type": "Answer", text: f.r } })),
      },
    ],
  };
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={DESCRIPTION} />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <link rel="canonical" href={url} />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Quarks" />
        <meta property="og:locale" content="es_CO" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={TITLE} key="title" />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </Head>
      <InicioDiagnostico recientes={recientes} total={total} />
      <FooterV2 />
    </>
  );
}

export async function getStaticProps() {
  const { diagnosticosRecientes } = await import("@/src/lib/diagnosticosServer");
  try {
    const { items, total } = await diagnosticosRecientes({ limite: 6 });
    return { props: { recientes: items, total }, revalidate: 1800 };
  } catch (error) {
    console.error("Error cargando diagnósticos recientes:", error);
    return { props: { recientes: [], total: 0 }, revalidate: 60 };
  }
}
