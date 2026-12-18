// Etiquetas SEO compartidas de las páginas de lista de repuestos
import Head from "next/head";
import { SITE_URL } from "@/src/Components/HomeV2/utilsTaller";
import { expandir } from "./repuestosUtils";
import { PREGUNTAS_REPUESTOS } from "./RepuestoUI";

export default function SeoRepuestos({ title, description, ruta, migas = [], lista = [], conPreguntas = false }) {
  const url = `${SITE_URL}${ruta}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: title,
        url,
        inLanguage: "es-CO",
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: lista.length,
          itemListElement: lista.slice(0, 30).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/repuesto/${expandir(a).slug}` })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [{ name: "Inicio", ruta: "/" }, ...migas].map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.name, item: `${SITE_URL}${m.ruta}` })),
      },
      ...(conPreguntas
        ? [{ "@type": "FAQPage", mainEntity: PREGUNTAS_REPUESTOS.map((f) => ({ "@type": "Question", name: f.p, acceptedAnswer: { "@type": "Answer", text: f.r } })) }]
        : []),
    ],
  };
  return (
    <Head>
      <title>{title}</title>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="description" content={description} />
      <meta name="robots" content="index, follow, max-image-preview:large" />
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </Head>
  );
}
